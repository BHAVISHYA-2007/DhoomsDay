import { mkdirSync } from "node:fs";
mkdirSync("test-results", { recursive: true });
import { chromium } from "playwright";
import assert from "node:assert/strict";
process.env.PORT = "4689";
process.env.STATE_FILE = "test-results/teststate.json";
delete process.env.MONGO_URI;
await import("./server.ts");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(11000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 140));
  });
  page.on("dialog", (d) => d.accept());
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  let resume;
  const hold = new Promise((resolve) => {
    resume = resolve;
  });
  await page.route("http://127.0.0.1:4689/**", async (route) => {
    const r = route.request();
    if (r.url().includes("/api/state") || r.url().includes("/socket.io/"))
      await hold;
    const a = await fetch(r.url(), {
      method: r.method(),
      headers: { "Content-Type": "application/json" },
      body: r.postData() || undefined,
    });
    await route.fulfill({
      status: a.status,
      contentType: a.headers.get("content-type") || "text/plain",
      body: Buffer.from(await a.arrayBuffer()),
    });
  });
  await fetch("http://127.0.0.1:4689/api/reset", { method: "POST" });
  await page.goto("http://127.0.0.1:4689", { waitUntil: "domcontentloaded" });
  await page.locator("#startup").waitFor({ state: "visible" });
  await page.locator("#runner canvas").waitFor();
  await page.waitForTimeout(1150);
  assert.ok(
    await page.evaluate(() => {
      const r = document.querySelector("#runner").getBoundingClientRect();
      return (
        Math.abs(
          r.left +
            r.width / 2 -
            document.querySelector("#charge").getBoundingClientRect().right,
        ) < 1
      );
    }),
  );
  await page.screenshot({ path: "test-results/loading.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/raksha-x-phone.png" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForFunction(
    () => document.querySelector("#stage").textContent === "54%",
  );
  resume();
  await page
    .locator("#stage")
    .getByText("100%")
    .or(page.getByText("100%", { exact: true }))
    .first()
    .waitFor();
  await page.locator("#startup").waitFor({ state: "detached" });
  await page.locator(".boot .primary").click();
  await page.waitForTimeout(1300);
  await page.screenshot({ path: "test-results/dashboard.png" });
  const picker = page.locator("nav .picker");
  await picker.click();
  await page.getByRole("listbox").waitFor();
  await page.waitForTimeout(300);
  await page.screenshot({ path: "test-results/picker.png" });
  await picker.press("Escape");
  await page.locator("header .picker").first().click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  assert.equal(
    await page.locator("header .picker").first().innerText(),
    "Anomalies",
  );
  for (let i = 0; i < 12; i++) {
    await page.locator("aside button").nth(i).click();
    await page.waitForTimeout(240);
    console.log(await page.locator("h1").innerText());
    if (i === 1) {
      assert.equal(await page.locator(".worldPin").count(), 7);
      await page.mouse.move(1, 1);
      await page.waitForTimeout(600);
      await page.screenshot({ path: "test-results/map.png" });
      await click("Explore Rogue Timeline");
      assert.equal(await page.locator(".nodePin").count(), 9);
      await page.waitForTimeout(450);
      await page.screenshot({ path: "test-results/nodes.png" });
      await click("Trace NODE-55");
      await page.waitForTimeout(440);
      await page.screenshot({ path: "test-results/trace.png" });
      assert.equal(await page.locator(".nodePin").count(), 5);
      await click("Inspect NODE-55 Defense server");
      await page.locator(".drawer").waitFor();
      await page.keyboard.press("Escape");
      await click("Back to network");
      await click("Back to network");
      await click("Zoom in");
      await click("Fit network");
      await page.getByLabel("Search network").fill("NODE-17");
      assert.equal(await page.locator(".nodeItem").count(), 1);
      await click("Clear search");
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: "test-results/map-phone.png" });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await click("Explore Rogue Timeline");
      await page.waitForTimeout(450);
      await page.screenshot({ path: "test-results/node-phone.png" });
      await click("Back to network");
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    if (i === 9) {
      await click("Open");
      const openCount = await page.locator(".task").count();
      await click("Completed");
      assert.equal(openCount + (await page.locator(".task").count()), 5);
      await click("All");
      await page.mouse.move(5, 5);
      await page.screenshot({ path: "test-results/mission.png" });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: "test-results/phone.png", fullPage: true });
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    assert.ok(await page.locator("article").count());
  }
  await click("Reset demo data");
  await click("Attack simulator");
  await click("Launch simulation");
  await page.waitForTimeout(3300);
  await click("Pause");
  await page.locator("aside button").nth(2).click();
  await page.locator(".row").first().click();
  console.log((await page.locator(".drawer").innerText()).slice(0, 220));
  await click("Move to Investigating");
  await click("Isolate node");
  await page.locator(".drawer").waitFor({ state: "hidden" });
  await page.locator("aside button").nth(8).click();
  await click("Scan all universes");
  await page.getByText(/RAKSHA-X AI \/ /).waitFor();
  await page.locator("aside button").nth(10).click();
  for (const f of ["PDF", "JSON"]) {
    const [d] = await Promise.all([
      page.waitForEvent("download"),
      click("Export " + f),
    ]);
    console.log(d.suggestedFilename());
  }
  await page.locator("aside button").nth(11).click();
  await click("Reset demo data");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(450);
  await page.screenshot({ path: "test-results/mobile.png" });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Toggle navigation");
  await page
    .getByRole("button", { name: "Incident Response", exact: true })
    .click();
  await page.locator("main[data-page='7']").waitFor();
  await page.locator(".bar .picker").first().click();
  await page.getByRole("option", { name: "Critical", exact: true }).click();
  await page.locator(".incidentList .row").first().waitFor();
  assert.ok(
    await page
      .locator(".incidentList em")
      .evaluateAll((items) =>
        items.every((item) => item.textContent.trim() === "Critical"),
      ),
  );
  await page.setViewportSize({ width: 1280, height: 820 });
  await click("Guided demo");
  await page.locator(".tour").waitFor();
  for (let k = 1; k <= 11; k++) {
    await click("Next");
    await page
      .locator(".tour")
      .filter({ hasText: new RegExp("^" + (k + 1) + "/12") })
      .waitFor();
    if (k === 3) await page.waitForTimeout(3000);
  }
  assert.match(await page.locator(".tour").innerText(), /multiverse survives/i);
  const current = await (
    await fetch("http://127.0.0.1:4689/api/dashboard/overview")
  ).json();
  assert.equal(current.live.length, 0);
  assert.equal(current.integrity, 100);
  console.log("Guided demo complete, integrity 100%");
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await browser.close();
  process.exit();
}
