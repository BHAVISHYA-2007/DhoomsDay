// Run after the Pages build with --base /DhoomsDay/ --outDir dist-pages.
import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const server = await preview({ base: "/DhoomsDay/", build: { outDir: "dist-pages" },
  preview: { host: "127.0.0.1", port: 4193, strictPort: true } });
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"] });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(() => {
    window.played = [];
    document.addEventListener("playing", e => window.played.push(e.target.src), true);
    const Audio = window.Audio;
    window.tracks = [];
    window.Audio = class extends Audio {
      constructor(...args) { super(...args); window.tracks.push(this); }
    };
    window.cues = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.cues++;
      return start.apply(this, args);
    };
  });
  await page.goto("http://127.0.0.1:4193/DhoomsDay/");
  assert.ok(await page.locator("#enable-audio").isHidden());
  await page.waitForFunction(() => window.tracks.some(t => t.src.includes("intro_full") && t.currentTime > 0));
  await page.getByText("Enter Command Center", { exact: true }).waitFor();
  await page.waitForFunction(() => window.tracks.some(t => t.src.includes("intro_full") && t.ended));
  assert.ok(await page.evaluate(() => window.tracks.every(t => t.paused)));
  assert.ok(await page.locator("#enable-audio").isHidden());
  await page.locator(".boot .primary").click();
  await page.waitForFunction(() => window.tracks.some(t => t.src.includes("control-room") && t.currentTime > 0));
  const count = () => page.evaluate(() => window.cues);
  const n = await count();
  await page.locator("aside button").nth(1).click();
  await page.waitForFunction(n => window.cues > n, n);
  await page.waitForTimeout(150);
  const before = await count();
  await page.locator("nav .picker").click();
  assert.ok(await count() > before);
  await page.keyboard.press("Escape");
  await page.locator("nav [data-audio-control]").click();
  const muted = await count();
  await page.locator("aside button").first().click();
  assert.equal(await count(), muted);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.locator("#startup").waitFor({ state: "detached" });
  assert.ok(await page.evaluate(() => window.tracks.some(t => t.src.includes("loading-theme"))));
  assert.ok(await page.evaluate(() => window.tracks.every(t => t.paused)));
  await page.locator("nav [data-audio-control]").click();
  await page.waitForFunction(() => window.tracks.some(t => t.src.includes("control-room") && !t.paused));
  await page.getByRole("button", { name: "System Settings", exact: true }).first().click();
  await page.getByText("Replay intro", { exact: true }).click();
  await page.waitForFunction(() => window.tracks.some(t => t.src.includes("intro_full") && !t.paused));
  assert.ok(await page.evaluate(() => window.tracks.filter(t => !t.paused).length === 1));
  assert.deepEqual(errors, []);
  console.log("Passed intro, dashboard, navigation, feature clicks, mute persistence, reduced motion and replay.");
} finally {
  await browser.close();
}
const restricted = await chromium.launch({ channel: "chrome", args: ["--autoplay-policy=document-user-activation-required"] });
try {
  for (const mobile of [false, true]) {
    const page = await restricted.newPage(mobile ? { viewport: {width: 390, height: 844}, hasTouch: true } : {});
    await page.addInitScript(() => {
      const original = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.intro = this;
        return original.call(this);
      };
    });
    await page.goto("http://127.0.0.1:4193/DhoomsDay/");
    const prompt = page.getByRole("button", { name: "Enable Audio" });
    await prompt.waitFor({ timeout: 10000 });
    if (mobile) {
      await page.locator(".boot").waitFor();
      assert.ok(await prompt.isVisible());
      await page.touchscreen.tap(30, 100);
    } else await prompt.click();
    await page.waitForFunction(() => window.intro.currentTime > 0 && !window.intro.paused);
    await page.locator("#enable-audio").waitFor({ state: "hidden" });
    await page.close();
  }
  console.log("Passed blocked autoplay, prompt click, mobile tap and fade-out.");
} finally {
  await restricted.close();
  await server.close();
}
