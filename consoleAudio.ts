import { backgroundAudio } from "./backgroundAudio";

const room = new Audio();
room.preload = "none";
room.src = import.meta.env.BASE_URL + "audio/control-room.mp3";
room.loop = true;
room.volume = 0.23;
let context: AudioContext | undefined;
let active = false;
let lastCue = -Infinity;

function allowed() {
  return active && !document.hidden && !backgroundAudio.getSnapshot().muted;
}

function sync() {
  if (!allowed()) {
    room.pause();
    if (context?.state === "running") void context.suspend();
    return;
  }
  if (room.paused) void room.play().catch(() => {
    // Autoplay may be blocked until the next user gesture.
  });
  if (context?.state === "suspended") void context.resume().catch(() => {});
}

export function consoleMode(enabled: boolean) {
  active = enabled;
  sync();
}

export function cue(kind: "tab" | "action" | "alert" | "enter") {
  if (!allowed() || !window.AudioContext) return;
  const now = performance.now();
  if (kind !== "enter" && now - lastCue < 75) return;
  lastCue = now;
  const ctx = context ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  const [from, to, duration, volume] = {
    tab: [460, 760, 0.115, 0.044],
    action: [820, 580, 0.065, 0.032],
    alert: [195, 130, 0.34, 0.064],
    enter: [220, 660, 0.37, 0.055],
  }[kind];
  const t = ctx.currentTime;
  const tone = ctx.createOscillator();
  const gain = ctx.createGain();
  tone.frequency.setValueAtTime(from, t);
  tone.frequency.exponentialRampToValueAtTime(to, t + duration);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  tone.connect(gain).connect(ctx.destination);
  tone.start(t);
  tone.stop(t + duration);
}

backgroundAudio.subscribe(sync);
document.addEventListener("visibilitychange", sync);
window.addEventListener("pagehide", () => room.pause());
window.addEventListener("pageshow", sync);
document.addEventListener("click", (event) => {
  if (!allowed() || !(event.target instanceof Element)) return;
  const control = event.target.closest("button, a, [role=tab], [role=option], [role=button]");
  if (control?.closest("[data-audio-control], [inert], :disabled")) return;
  sync();
  if (control) cue(control.closest("aside, [role=tab], nav") ? "tab" : "action");
}, true);
