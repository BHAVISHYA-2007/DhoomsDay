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
  severity,
} from "./model";

// Each tab runs its own simulation. Only the cloud build calls remote inference.
const cloud = import.meta.env.MODE === "cloud";
async function analyze(cases: Incident[], explain = false) {
  const response = await fetch("/api/intelligence", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rows: cases.map(i => i.values), explain }),
    signal: AbortSignal.timeout(explain ? 7500 : 5000),
  });
  if (!response.ok) throw Error("Inference unavailable");
  return response.json();
}
const key = "RAKSHA-X:simulation:v1";
const legacyKey = "DhoomsDay:simulation:v1";

export function createPagesSession() {
  let s: State;
  let tick = 0;
  let notify: ((state: State) => void) | undefined;
  async function rescore(cases: Incident[]) {
    if (!cloud || !cases.length) return;
    const session = s;
    try {
      const { results } = await analyze(cases);
      if (session !== s || results?.length !== cases.length) return;
      cases.forEach((entry, index) => {
        const result = results[index];
        if (!Number.isFinite(result?.score) || result.engine !== "Isolation Forest + Z") return;
        entry.score = result.score;
        entry.engine = result.engine;
        if (entry.history.length === 1 && entry.stage === 0)
          entry.priority = entry.score >= .9 ? "P1" : "P2";
        entry.history.push("Verified by " + result.engine + " · " + result.score.toFixed(3));
      });
      save();
      notify?.(structuredClone(s));
    } catch { /* The existing Z-score remains visible when offline. */ }
  }

  function log(text: string, level = "Info", time = Date.now()) {
    s.log.unshift({ text, level, time, read: false });
    s.log.length = Math.min(500, s.log.length);
  }
  function award(n: number) {
    if (!s.achievements.includes(n)) s.achievements.push(n);
  }
  function detect(n: number, type: number, seed = 0) {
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
    const score = Math.min(
        0.99,
        Math.max(...values.map((v, i) => (v - base[i]) / dev[i])) * 0.08,
      ),
      engine = "Z-score";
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
    if (!seed) void rescore([i]);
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
  function reset() {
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
      detect([0, 56, 22, 58, 12, 38, 30][j] ?? j + 15, (j - 1) % 9, j);
    for (let j = 39; j >= 0; j--) sample(j);
    log("RAKSHA-X AI online · archived incidents loaded");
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
    if (cloud && i) {
      try {
        const { insight, provider } = await analyze([i], true);
        if (insight) reply += " " + provider + " · " + insight;
      } catch { reply += " Server analysis unavailable. Using local rules."; }
    }
    return { reply };
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {
      // Private browsing and storage quota limits can prevent persistence.
    }
  }

  try {
    let saved = localStorage.getItem(key);
    const migrated = saved === null;
    if (saved === null) {
      saved = localStorage.getItem(legacyKey);
      if (saved !== null) {
        localStorage.setItem(key, saved);
        localStorage.removeItem(legacyKey);
      }
    }
    const stored = JSON.parse(saved || "null");
    if (!stored?.sim || stored.controls?.length !== 63 ||
        !stored.cases?.length || !stored.samples?.length || !stored.log?.length ||
        !Array.isArray(stored.achievements) || !Array.isArray(stored.runs)) {
      reset();
      save();
    } else {
      s = stored;
      for (const entry of s.log) {
        if (entry.text === "AEGIS online · archived incidents loaded")
          entry.text = "RAKSHA-X AI online · archived incidents loaded";
      }
      stats(s);
      if (migrated) save();
    }
  } catch {
    reset();
  }

  async function api(p: string, b?: any) {
    if (p === "state") return structuredClone(s);
    if (p === "ai/command") return command(String(b?.q ?? "").slice(0, 500));
    const m = s.sim;
    if (p === "reset") {
      reset();
      void rescore(stats(s).live);
    }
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
    save();
    return structuredClone(s);
  }

  function subscribe(sync: (data: State) => void) {
    notify = sync;
    void rescore(stats(s).live.filter(i => i.engine === "Z-score"));
    const timer = window.setInterval(() => {
      const running = s.sim.phase === "Running";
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
          detect(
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
      if (running) save();
      sync(structuredClone(s));
    }, 2000);
    return () => { notify = undefined; window.clearInterval(timer); };
  }

  return { api, subscribe };
}
