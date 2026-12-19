import { mkdirSync } from "node:fs";
import { io } from "socket.io-client";
import assert from "node:assert/strict";
mkdirSync("test-results", { recursive: true });
process.env.STATE_FILE = "test-results/scenarios.json";
process.env.PORT = "4690";
delete process.env.MONGO_URI;
await import("./server.ts");
const url = "http://127.0.0.1:4690";
const socket = io(url, { transports: ["websocket"] });
let updates = 0;
socket.on("telemetry:update", () => updates++);
async function send(path, body = {}) {
  const r = await fetch(url + "/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const s = await r.json();
  assert.ok(r.ok, s.error);
  return s;
}
try {
  for (let index = 0; index < 6; index++) {
    await send("reset");
    await send("simulations/start", {
      index,
      target: 0,
      difficulty: 0,
      speed: 4,
    });
    await new Promise((resolve) => setTimeout(resolve, 3200));
    const s = await send("simulations/pause");
    assert.ok(s.sim.count > 0);
    console.log(s.cases[0].source, s.cases[0].engine);
    await send("simulations/resume");
    await send("defense/execute", { a: 8, n: 0 });
    const restored = await send("defense/execute", { a: 5, n: s.cases[0].n });
    assert.ok(restored.cases.every((i) => i.stage >= 2));
    assert.equal(restored.cases[0].stage, 5);
  }
  assert.ok(updates > 6);
  console.log("WebSocket snapshots", updates);
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  socket.close();
  process.exit();
}
