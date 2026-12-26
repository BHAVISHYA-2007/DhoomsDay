/// <reference types="vite/client" />

const audioRoot = `${import.meta.env.BASE_URL}audio/`;
const fullIntro = audioRoot + "intro_full.mp3";
const soundtrackPath = sessionStorage.entered
  ? audioRoot + "raksha-x-loading-theme.mp3"
  : fullIntro;
const preferenceKey = "RAKSHA-X:background-audio-muted";
const legacyPreferenceKey = "DhoomsDay:background-audio-muted";
const targetVolume = 0.4;
const rampVolume = 0.08;

export type BackgroundAudioStatus =
  | "loading"
  | "playing"
  | "paused"
  | "blocked"
  | "unavailable"
  | "error";

export type BackgroundAudioSnapshot = {
  status: BackgroundAudioStatus;
  muted: boolean;
  message: string;
};

function readMutedPreference() {
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved !== null) return saved === "true";
    const legacy = localStorage.getItem(legacyPreferenceKey);
    if (legacy !== null) {
      localStorage.setItem(preferenceKey, legacy);
      localStorage.removeItem(legacyPreferenceKey);
    }
    return legacy === "true";
  } catch {
    return false;
  }
}

function saveMutedPreference(muted: boolean) {
  try {
    localStorage.setItem(preferenceKey, String(muted));
  } catch {
    // Playback remains available when browser storage is disabled.
  }
}

class BackgroundAudioManager {
  private readonly prompt = document.querySelector<HTMLButtonElement>("#enable-audio")!;
  private readonly audio = new Audio(soundtrackPath);
  private readonly listeners = new Set<() => void>();
  private muted = readMutedPreference();
  private snapshot: BackgroundAudioSnapshot = {
    status: "loading",
    muted: this.muted,
    message: "",
  };
  private initialized = false;
  private shouldPlay = false;
  private resumeAfterVisibility = false;
  private resumeAfterPageShow = false;
  private playRequest: Promise<void> | null = null;
  private requestId = 0;
  private fadeFrame = 0;

  constructor() {
    this.audio.preload = "auto";
    this.audio.loop = false;
    this.audio.volume = rampVolume;
    for (const event of ["pointerdown", "touchend", "keydown", "click"])
      window.addEventListener(event, this.retryBlocked, { capture: true, passive: true });
    this.audio.addEventListener("playing", this.onPlaying);
    this.audio.addEventListener("pause", this.onPause);
    this.audio.addEventListener("error", this.onError);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    window.addEventListener("pagehide", this.onPageHide);
    window.addEventListener("pageshow", this.onPageShow);
  }

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly getSnapshot = () => this.snapshot;

  initialize(autoplay = true) {
    if (this.initialized) return;
    this.initialized = true;
    this.audio.load();
    if (autoplay) this.startPlayback();
  }

  // Dashboard mute is independent of the one-shot startup track.
  private readonly retryBlocked = (event: Event) => {
    // Let the button complete its native click before fading it out.
    if (event.type !== "click" && this.prompt.contains(event.target as Node)) return;
    if (this.shouldPlay && !this.playRequest && !document.hidden && this.snapshot.status === "blocked")
      this.startPlayback(true);
  };

  resumeForIntro() {
    this.cancelFade();
    if (this.audio.getAttribute("src") !== fullIntro) this.audio.src = fullIntro;
    this.audio.currentTime = 0;
    this.startPlayback(true);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    saveMutedPreference(muted);
    this.updateSnapshot();
  }

  stop() {
    this.shouldPlay = false;
    this.resumeAfterVisibility = false;
    const pending = this.playRequest !== null;
    this.requestId++;
    this.playRequest = null;
    this.cancelFade();
    if (pending || this.audio.paused) {
      this.audio.pause();
      this.audio.volume = rampVolume;
      this.setSnapshot("paused");
      return;
    }
    this.fadeTo(0, 500, () => {
      this.audio.pause();
      this.audio.volume = rampVolume;
      this.setSnapshot("paused");
    });
  }

  private readonly startPlayback = (userInitiated = false) => {
    if (this.audio.error) {
      if (this.audio.error) this.onError();
      return;
    }
    this.shouldPlay = true;
    if (this.playRequest && !userInitiated) return;
    if (this.playRequest) {
      this.requestId++;
      this.playRequest = null;
    }
    if (!this.audio.paused && !userInitiated) {
      this.cancelFade();
      this.fadeTo(targetVolume, 700);
      this.setSnapshot("playing");
      return;
    }

    const requestId = ++this.requestId;
    if (this.audio.paused) this.audio.volume = rampVolume;
    if (this.snapshot.status !== "blocked") this.setSnapshot("loading");
    const request = this.audio.play();
    this.playRequest = request;
    request
      .then(() => {
        if (requestId !== this.requestId || this.audio.paused) return;
        this.setSnapshot("playing");
        this.fadeTo(targetVolume, 900);
      })
      .catch((error: unknown) => {
        if (requestId !== this.requestId) return;
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          this.setSnapshot(
            "blocked",
            "Waiting for a browser interaction.",
          );
        } else if (
          error instanceof DOMException &&
          error.name === "NotSupportedError"
        ) {
          this.setSnapshot(
            "unavailable",
            "The soundtrack is missing or this browser cannot play its format.",
          );
        } else if (error instanceof DOMException && error.name === "AbortError") {
          this.setSnapshot("paused");
        } else {
          this.setSnapshot(
            "error",
            error instanceof Error ? error.message : "The soundtrack could not start.",
          );
        }
      })
      .finally(() => {
        if (this.playRequest === request) this.playRequest = null;
      });
  };

  private readonly onPlaying = () => {
    this.setSnapshot("playing");
    this.fadeTo(targetVolume, 900);
  };

  private readonly onPause = () => {
    if (
      this.snapshot.status !== "unavailable" &&
      this.snapshot.status !== "error"
    )
      this.setSnapshot("paused");
  };

  private readonly onError = () => {
    const code = this.audio.error?.code;
    if (code === MediaError.MEDIA_ERR_DECODE) {
      this.setSnapshot("error", "The soundtrack file could not be decoded.");
    } else if (code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) {
      this.setSnapshot(
        "unavailable",
        "The selected intro track is unavailable.",
      );
    } else if (code === MediaError.MEDIA_ERR_NETWORK) {
      this.setSnapshot(
        "error",
        "The soundtrack could not be loaded due to a network error.",
      );
    } else {
      this.setSnapshot("error", "The soundtrack could not be loaded.");
    }
  };

  private readonly onVisibilityChange = () => {
    if (document.hidden) {
      const active = this.playRequest !== null || !this.audio.paused;
      this.resumeAfterVisibility =
        this.shouldPlay && !this.audio.paused;
      if (active) {
        this.cancelFade();
        this.requestId++;
        this.playRequest = null;
        this.audio.pause();
      }
      return;
    }

    if (this.resumeAfterVisibility && this.shouldPlay) {
      this.resumeAfterVisibility = false;
      this.startPlayback();
    }
  };

  private readonly onPageHide = () => {
    this.resumeAfterPageShow =
      this.shouldPlay && !this.audio.paused;
    this.dispose();
  };

  private readonly onPageShow = (event: PageTransitionEvent) => {
    if (!event.persisted) return;
    this.initialize(false);
    if (this.resumeAfterPageShow) {
      this.resumeAfterPageShow = false;
      this.startPlayback();
    }
  };

  private setSnapshot(status: BackgroundAudioStatus, message = "") {
    this.prompt.disabled = status !== "blocked" || !this.shouldPlay;
    this.snapshot = { status, muted: this.muted, message };
    this.listeners.forEach((listener) => listener());
  }

  private updateSnapshot() {
    this.setSnapshot(this.snapshot.status, this.snapshot.message);
  }

  private fadeTo(target: number, duration: number, complete?: () => void) {
    this.cancelFade();
    const start = this.audio.volume;
    const startedAt = performance.now();
    const step = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - startedAt) / duration));
      this.audio.volume = start + (target - start) * progress;
      if (progress < 1) {
        this.fadeFrame = requestAnimationFrame(step);
      } else {
        this.fadeFrame = 0;
        complete?.();
      }
    };
    this.fadeFrame = requestAnimationFrame(step);
  }

  private cancelFade() {
    if (this.fadeFrame) cancelAnimationFrame(this.fadeFrame);
    this.fadeFrame = 0;
  }

  private dispose() {
    this.initialized = false;
    this.requestId++;
    this.playRequest = null;
    this.cancelFade();
    this.audio.pause();
    this.audio.removeEventListener("playing", this.onPlaying);
    this.audio.removeEventListener("pause", this.onPause);
    this.audio.removeEventListener("error", this.onError);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);

  }
}

export const backgroundAudio = new BackgroundAudioManager();
backgroundAudio.initialize();
