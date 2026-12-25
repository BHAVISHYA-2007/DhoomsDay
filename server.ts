import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import mongoose from "mongoose";
import fs from "node:fs";
import {
  type State,
  type Incident,
  stats,
  actions,
  stages,
  types,
  base,
  dev,
  nid,
  uid,
  universe,
  metrics,
  scenarios,
  links,
  roles,
  severity,
} from "./model";
const app = express(),
  http = createServer(app),
  io = new Server(http);
app.use(express.json());
app.use(express.static("dist"));
const file = process.env.STATE_FILE || "state.json";
const Snapshot = mongoose.model(
  "Session",
  new mongoose.Schema({ key: String, data: Object }),
);
if (process.env.MONGO_URI)
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 2000,
    });
  } catch {
    console.warn("Using local storage");
  }
const mongo = mongoose.connection.readyState === 1;
let s: State = mongo
  ? (await Snapshot.findOne({ key: "demo" }))?.data
  : fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, "utf8"))
    : null;
let tick = 0,
  busy = false;
function log(text: string, level = "Info", time = Date.now()) {
  s.log.unshift({ text, level, time, read: false });
  s.log.length = Math.min(500, s.log.length);
}
function award(n: number) {
  if (!s.achievements.includes(n)) s.achievements.push(n);
}
async function detect(n: number, type: number, seed = 0) {
  const k = [7, 6, 1, 0, 2, 5, 3, 6, 4][type],
    values = base.map(
      (v, i) =>
        +(
          v +
          dev[i] *
            (i === k
              ? seed
                ? 8 + (seed % 6)
                : 12 + (s.sim.count % 3)
              : Math.sin(i + n))
        ).toFixed(1),
    );
  let score = Math.min(
      0.99,
      Math.max(...values.map((v, i) => (v - base[i]) / dev[i])) * 0.08,
    ),
    engine = "Z-score";
  if (!seed)
    try {
      const r = await fetch("http://127.0.0.1:8070/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values }),
        signal: AbortSignal.timeout(900),
      });
      const data = await r.json();
      if (r.ok && Number.isFinite(data.score)) {
        score = data.score;
        engine = data.engine;
      }
    } catch {}
  if (score < 0.6) return;
  const time = Date.now() - seed * 73000;
  const i: Incident = {
    id: 1001 + s.cases.length,
    n,
    type,
    values,
    time,
    source: seed ? "Archive" : scenarios[s.sim.index],
    score,
    engine,
    stage: seed > 6 ? 5 : 0,
    priority: score >= 0.9 ? "P1" : "P2",
    history: ["Detected by " + engine],
  };
  if (i.stage === 5) i.history.push("Archived recovery");
  s.cases.unshift(i);
  log(
    types[type] + " · " + uid(universe(n)) + " / " + nid(n),
    severity(i),
    time,
  );
  if (!seed) award(0);
}
function sample(offset = 0) {
  const { risk, integrity, live } = stats(s);
  const Traffic = Math.round(
    280 + Math.random() * 85 + live.reduce((a, i) => a + i.values[0], 0),
  );
  s.samples.push({
    time: new Date(Date.now() - offset * 2000).toTimeString().slice(0, 8),
    Traffic,
    Anomalies: s.cases.filter(
      (i) => Math.abs(Date.now() - offset * 2000 - i.time) < 120000,
    ).length,
    Risk: risk,
    Compromised: live.length,
    Integrity: integrity,
  });
  if (s.samples.length > 60) s.samples.shift();
}
async function reset() {
  s = {
    start: Date.now(),
    cases: [],
    samples: [],
    controls: Array.from({ length: 63 }, () => []),
    log: [],
    runs: ["Ghost Protocol · archived", "Dark Matter Injection · archived"],
    achievements: [],
    sim: { index: 0, target: 6, phase: "Ready", count: 0, total: 9, speed: 1 },
  };
  for (let j = 18; j; j--)
    await detect([0, 56, 22, 58, 12, 38, 30][j] ?? j + 15, (j - 1) % 9, j);
  for (let j = 39; j >= 0; j--) sample(j);
  log("RAKSHA-X AI online · archived incidents loaded");
}
if (!s) await reset();
async function publish() {
  if (mongo)
    await Snapshot.updateOne({ key: "demo" }, { data: s }, { upsert: true });
  else {
    fs.writeFileSync(file + ".tmp", JSON.stringify(s));
    fs.renameSync(file + ".tmp", file);
  }
  io.emit("telemetry:update", s);
}
function change(i: Incident, stage: number) {
  i.stage = stage;
  i.history.push(new Date().toTimeString().slice(0, 8) + " " + stages[stage]);
  log(nid(i.n) + " · " + stages[stage]);
  if (stage === 1) {
    award(2);
    if (
      new Set(
        s.cases
          .filter((x) => x.history.some((h) => h.includes("Investigating")))
          .map((x) => x.n),
      ).size >= 3
    )
      award(1);
  }
  if (stage === 2) award(3);
}
function defense(a: number, n: number) {
  const { live, open } = stats(s);
  if (a === 8) {
    for (const i of live) change(i, 2);
    if (
      s.sim.index === 4 &&
      s.sim.count &&
      live.some((i) => i.source === scenarios[4])
    )
      award(4);
    s.sim.phase = "Contained";
    log(
      "SENTINEL · " + live.length + " nodes isolated · spread halted",
      "Recovery",
    );
    return;
  }
  const i = open.find((x) => x.n === n);
  if (!i) throw Error("Select an open incident");
  if (!s.controls[n].includes(actions[a])) s.controls[n].push(actions[a]);
  if (a === 0 || a === 2 || a === 3) change(i, Math.max(2, i.stage));
  if (a === 1 || a === 4) change(i, Math.max(1, i.stage));
  if (a >= 5) {
    for (let st = i.stage + 1; st <= 5; st++) change(i, st);
    s.controls[n] = [];
  }
  i.history.push(actions[a]);
  log(actions[a] + " · " + nid(n), "Recovery");
}
function number(v: number, max: number) {
  if (!Number.isInteger(v) || v < 0 || v > max)
    throw Error("Invalid selection");
  return v;
}
async function command(q: string) {
  const { live, worst, level, top, path, probability } = stats(s);
  const u = q.match(/(?:universe|u)[ -]?0?([1-7])/i),
    n = q.match(/node[ -]?(\d+)/i);
  const list = live.filter(
    (i) =>
      (!u || universe(i.n) === +u[1] - 1) &&
      (!n || i.n === +n[1] - 1) &&
      (!/all critical/i.test(q) || severity(i) === "Critical"),
  );
  const i = u || n ? list[0] : top;
  let reply =
    level +
    " alert. " +
    list.length +
    " matching compromised nodes. " +
    (live.length
      ? worst.name + " has the lowest stability at " + worst.stability + "%. "
      : "");
  if (i) {
    const k = i.values.findIndex((v, j) => v > base[j] + dev[j] * 4);
    reply +=
      nid(i.n) +
      " in " +
      uid(universe(i.n)) +
      " · " +
      types[i.type] +
      ". " +
      metrics[k] +
      " reached " +
      i.values[k] +
      " against " +
      base[k] +
      ". Isolate this node to interrupt spread. ";
  }
  if (/predict|next|continue/i.test(q))
    reply +=
      "Estimated spread " +
      probability +
      "% toward " +
      (path.map(nid).join(", ") || "no exposed peers") +
      ".";
  if (/scan|all critical/i.test(q))
    reply += " " + list.map((x) => nid(x.n)).join(", ");
  if (/report/i.test(q))
    return { reply: "Select the export format in Reports.", report: true };
  if (/emergency|containment/i.test(q))
    return {
      reply: "Confirm isolation of " + live.length + " nodes.",
      action: 8,
      n: 0,
    };
  if (/isolate/i.test(q) && i) return { reply, action: 0, n: i.n };
  if (process.env.GEMINI_API_KEY)
    try {
      const res = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/" +
          (process.env.GEMINI_MODEL || "gemini-2.5-flash") +
          ":generateContent",
        {
          method: "POST",
          headers: {
            "x-goog-api-key": process.env.GEMINI_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text:
                      "Summarize only these simulated facts. No actions taken. " +
                      reply,
                  },
                ],
              },
            ],
          }),
          signal: AbortSignal.timeout(4500),
        },
      );
      reply = (await res.json()).candidates[0].content.parts[0].text;
    } catch {}
  return { reply };
}
app.get("/api/*path", (req, res) => {
  const data: Record<string, unknown> = {
    state: s,
    "dashboard/overview": stats(s),
    universes: stats(s).zones,
    "network/nodes": s.controls.map((controls, n) => ({
      id: nid(n),
      role: roles[n % 9],
      controls,
      incident: stats(s).open.find((i) => i.n === n),
    })),
    "network/connections": links,
    anomalies: s.cases,
    threats: s.cases,
    incidents: s.cases,
    reports: s,
    "audit-logs": s.log,
    missions: s.achievements,
  };
  const key = req.path.slice(5);
  if (Object.hasOwn(data, key)) res.json(data[key]);
  else res.sendStatus(404);
});
app.post("/api/*path", async (req, res) => {
  const p = req.path.slice(5),
    b = req.body || {};
  if (p === "ai/command") {
    res.json(await command(String(b.q).slice(0, 500)));
    return;
  }
  if (busy) {
    res.status(409).json({ error: "Update in progress. Retry." });
    return;
  }
  busy = true;
  try {
    const m = s.sim;
    if (p === "reset") await reset();
    else if (p === "read") s.log.forEach((l) => (l.read = true));
    else if (p === "simulations/start") {
      const index = number(b.index, 5),
        target = number(b.target, 6),
        speed = number(b.speed, 4);
      s.sim = {
        index,
        target,
        speed: Math.max(speed, 1),
        phase: "Running",
        count: 0,
        total: [3, 6, 9][number(b.difficulty, 2)] * (index === 4 ? 3 : 1),
      };
      tick = 0;
      s.runs.unshift(scenarios[index] + " · " + new Date().toISOString());
      log(scenarios[index] + " launched", "Critical");
    } else if (
      ["simulations/pause", "simulations/resume", "simulations/stop"].includes(
        p,
      )
    ) {
      if (!["Running", "Paused"].includes(m.phase))
        throw Error("No running simulation");
      m.phase = p.endsWith("stop")
        ? "Stopped"
        : p.endsWith("pause")
          ? "Paused"
          : "Running";
      log(m.phase);
    } else if (p.startsWith("defense/"))
      defense(number(b.a, 8), number(b.n, 62));
    else if (p === "incident") {
      const i = s.cases.find((x) => x.id === b.id);
      if (!i) throw Error("Unknown incident");
      if (b.stage !== undefined) {
        if (b.stage !== i.stage + 1)
          throw Error("Follow the next response stage");
        change(i, number(b.stage, 5));
      }
      if (["P1", "P2", "P3"].includes(b.priority)) i.priority = b.priority;
      if (typeof b.note === "string" && b.note.trim())
        i.history.push(b.note.slice(0, 500));
      log("Updated INC-" + i.id + " · " + i.priority);
    } else throw Error("Unknown command");
    sample();
    await publish();
    res.json(s);
  } catch (e) {
    res.status(400).json({ error: String(e) });
  } finally {
    busy = false;
  }
});
setInterval(async () => {
  if (busy) return;
  busy = true;
  try {
    const m = s.sim;
    if (m.phase === "Running" && tick++ % Math.ceil(4 / m.speed) === 0) {
      const { open } = stats(s);
      const spread = [1, 4].includes(m.index);
      const start = m.target * 9 + (m.index === 5 ? 3 : 0);
      const n = Array.from({ length: 63 }, (_, j) =>
        spread
          ? (start + (j % 7) * 9 + Math.floor(j / 7)) % 63
          : m.target * 9 + ((start + j) % 9),
      ).find((n) => !open.some((i) => i.n === n));
      if (n !== undefined) {
        await detect(
          n,
          m.index === 4 ? m.count % 9 : [0, 1, 2, 3, 4, 0][m.index],
        );
        m.count++;
      }
      if (n === undefined || m.count >= m.total) {
        m.phase = "Complete";
        log("Wave ended · " + m.count + " anomalies detected");
      }
    }
    sample();
    await publish();
  } catch (e) {
    console.error(e);
  } finally {
    busy = false;
  }
}, 2000);
http.listen(Number(process.env.PORT || 4080), "127.0.0.1", () =>
  console.log(http.address()),
);
