/// <reference types="vite/client" />
import { createPagesSession } from "./pages";
import Select from "./Select";
import Mission from "./Mission";
import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { backgroundAudio } from "./backgroundAudio";
import { consoleMode, cue } from "./consoleAudio";
import { io } from "socket.io-client";
import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import Atlas from "./Atlas";

import {
  LayoutDashboard,
  Orbit,
  Activity,
  Crosshair,
  FlaskConical,
  ShieldCheck,
  ChartNoAxesCombined,
  Files,
  Bot,
  Flag,
  FileText,
  Settings,
  Bell,
  Menu,
  X,
  Globe2,
  TriangleAlert,
  RadioTower,
  ChevronRight,
  Play,
  ArrowUpRight,
  AudioLines,
  ScanLine,
  Volume2,
  VolumeX,
  Network,
  ShieldAlert,
} from "lucide-react";
import "@fontsource/rajdhani/700.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import Globe from "./Globe";
import {
  stats,
  worlds,
  types,
  nid,
  uid,
  universe,
  roles,
  stages,
  scenarios,
  brief,
  actions,
  links,
  metrics,
  base,
  severity,
  type Incident,
  type State,
} from "./model";
import "./style.css";
import "./glass.css";
import "@fontsource/inter/latin-900.css";
import "./neo.css";
import "./controls.css";
declare global {
  interface Window {
    startupStage: (stage: number, label: string) => void;
  }
}
window.startupStage(2, "Loading Security Intelligence...");
const pages = [
  "Command Center",
  "Multiverse Map",
  "Anomaly Detection",
  "Threat Intelligence",
  "Attack Simulator",
  "Defense Protocols",
  "Predictive Analytics",
  "Incident Response",
  "RAKSHA-X AI",
  "Mission Control",
  "Reports",
  "System Settings",
  "Notifications",
];
const icons = [
  LayoutDashboard,
  Orbit,
  Activity,
  Crosshair,
  FlaskConical,
  ShieldCheck,
  ChartNoAxesCombined,
  Files,
  Bot,
  Flag,
  FileText,
  Settings,
  Bell,
];
const time = (t: number) => new Date(t).toTimeString().slice(0, 8);
const pagesSession = import.meta.env.MODE === "pages" ? createPagesSession() : null;
const socket = pagesSession ? null : io(location.port === "4689" ? { transports: ["polling"] } : {});
async function api(p: string, b?: any) {
  if (pagesSession) return pagesSession.api(p, b);
  const r = await fetch(
    "/api/" + p,
    b
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(b),
        }
      : {},
  );
  const data = await r.json();
  if (!r.ok) throw Error(data.error);
  return data;
}
function BackgroundAudioControl() {
  const state = useSyncExternalStore(
    backgroundAudio.subscribe,
    backgroundAudio.getSnapshot,
  );
  const unavailable =
    state.status === "unavailable" || state.status === "error";
  const label = unavailable
    ? "Audio unavailable"
    : state.status === "playing" && !state.muted
      ? "Mute"
      : state.muted
        ? "Unmute"
        : "Enable sound";
  const active = state.status === "playing" && !state.muted;

  return (
    <button
      type="button"
      className="boot-audio"
      onClick={() => backgroundAudio.toggle()}
      disabled={unavailable}
      title={state.message}
      aria-label={label}
    >
      {active ? <Volume2 /> : <VolumeX />}
      {label}
    </button>
  );
}

const IntroGlobe = React.memo(function IntroGlobe() {
  return <Globe bad={[1, 2, 2, 1, 0, 0, 3]} />;
});
function Boot({ enter }: { enter: () => void }) {
  const [frame, set] = useState(() =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ? 66 : 0,
  );
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    const timer = setInterval(() => {
      const tick = Math.min(66, Math.floor((performance.now() - start) / 100));
      set(tick);
      if (tick === 66) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, []);
  const scenes = [
    "YEAR 2099",
    "THE MULTIVERSE IS COLLAPSING",
    "UNKNOWN ENTITY DETECTED",
    "DEFENSE NETWORK COMPROMISED · INTEGRITY 12%",
    "RAKSHA-X AI ONLINE",
    "INITIALIZING AUTONOMOUS CYBER DEFENSE",
    "RAKSHA-X",
  ];
  return (
    <div className="boot">
      <IntroGlobe />
      <section>
        <small>RAKSHA-X / AUTONOMOUS CYBER DEFENSE SYSTEM</small>
        <h1 key={Math.floor(frame / 11)}>{scenes[Math.floor(frame / 11)]}</h1>
        {frame < 66 ? (
          <>
            <div className="intro-progress" role="progressbar" aria-label="Intro"
              aria-valuenow={frame} aria-valuemax={66} />
            <p>
              {
                [
                  "Connecting to dimensional network",
                  "Establishing secure communication",
                  "Mapping parallel timelines",
                  "Scanning network anomalies",
                  "Activating defense protocols",
                ][Math.floor(frame / 14)]
              }{" "}
              · {Math.floor((frame / 66) * 100)}%
            </p>
          </>
        ) : (
          <p>100% · AUTHORIZATION REQUIRED</p>
        )}
        <button onClick={enter} className="primary">
          {frame < 66 ? "Skip intro" : "Enter Command Center"} <ChevronRight />
        </button>{" "}
        <BackgroundAudioControl />
      </section>
    </div>
  );
}
function Card({ title, children, right, icon: Icon = Activity }: any) {
  return (
    <article>
      <header>
        <Icon />
        {title}
        <span />
        {right}
      </header>
      {children}
    </article>
  );
}
function Chart({ s }: { s: State }) {
  const [k, set] = useState(0),
    keys = ["Traffic", "Anomalies", "Risk", "Compromised", "Integrity"];
  return (
    <Card
      title="System telemetry"
      right={<Select items={keys} v={k} set={set} />}
    >
      <div className="chart">
        <b>{Object.values(s.samples.at(-1)!)[k + 1]}</b>{" "}
        {["Mbps", "events / 2 min", "/ 100", "nodes", "%"][k]}
        <ResponsiveContainer height={170}>
          <AreaChart
            data={s.samples.slice(-35)}
            margin={{ right: 16, top: 12 }}
          >
            <defs>
              <linearGradient id="a" x2="0" y2="1">
                <stop stopColor="#37d3fa" stopOpacity=".35" />
                <stop offset="100%" stopColor="#37d3fa" stopOpacity="0" />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke="#242f40"
              strokeDasharray="4 4"
            />
            <XAxis dataKey="time" minTickGap={38} />
            <YAxis width={39} domain={["auto", "auto"]} />
            <Tooltip contentStyle={{ background: "#111925" }} />
            <Area
              isAnimationActive={false}
              dataKey={keys[k]}
              stroke="#36d9f5"
              strokeWidth={2}
              fill="url(#a)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
function Face({ id }: { id: number }) {
  return (
    <svg
      width="78"
      height="90"
      viewBox="0 0 80 90"
      style={{ color: ["#ff4949", "#55d8ff", "#b691ff", "#43ddae"][id] }}
    >
      <path
        fill="currentColor"
        opacity=".3"
        d="M0 90L8 73 24 65 8 55 9 20 40 0 71 20 72 55 56 65 72 73 80 90Z"
      />
      <g fill="#101723" stroke="currentColor">
        <path
          d={
            [
              "M10 45L24 10 40 3 56 10 70 45 54 72 26 72Z",
              "M40 4L66 24 61 54 40 74 19 54 14 24Z",
              "M17 36L14 17 30 4 56 8 68 27 57 58 40 71 20 56Z",
              "M12 23L25 8 55 8 68 23 66 57 40 75 14 57Z",
            ][id]
          }
        />
        <path d="M17 28L40 45 63 28M22 52L40 45 58 52M40 45V68M24 90L16 67 40 80 64 67 56 90" />
        <path fill="currentColor" d="M22 37L36 43 24 41ZM58 37L44 43 56 41Z" />
      </g>
    </svg>
  );
}
function App() {
  const [state, S] = useState<State>(),
    [online, O] = useState(false),
    [notice, N] = useState(""),
    [boot, B] = useState(!sessionStorage.entered);
  const sound = !useSyncExternalStore(backgroundAudio.subscribe, backgroundAudio.getSnapshot).muted;
  const [alertSound, setAlerts] = useState(false);
  const [page, P] = useState(
      Math.max(0, pages.indexOf(decodeURIComponent(location.hash.slice(1)))),
    ),
    [menu, H] = useState(false),
    [zone, Z] = useState(0),
    [node, D] = useState<number | null>(null),
    [caseId, C] = useState(0);
  const [sev, V] = useState(0),
    [cat, A] = useState(0),
    [status, L] = useState(0),
    [period, W] = useState(0);
  const [idx, I] = useState(0),
    [target, T] = useState(6),
    [difficulty, J] = useState(1),
    [speed, Y] = useState(0),
    [report, E] = useState(5);
  const [history, G] = useState<string[]>([]),
    [q, U] = useState(""),
    [note, Note] = useState(""),
    [tour, Tour] = useState(-1),
    [paused, Pause] = useState(false);
  const prev = useRef(0);
  function go(p: number) {
    location.hash = pages[p];
    P(p);
    H(false);
    D(null);

    window.scrollTo(0, 0);
  }
  function enter() {
    backgroundAudio.stop();
    consoleMode(true);
    cue("enter");
    B(false);
    sessionStorage.entered = 1;
  }
  function toggleEffects() {
    backgroundAudio.setMuted(sound);
    if (!sound) cue("tab");
  }
  useEffect(() => {
    function sync(data: State) {
      if (!prev.current) window.startupStage(3, "Mapping universes");
      S(data);
      O(true);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        H(false);
        D(null);
      }
    }
    window.addEventListener("keydown", escape);
    function hash() {
      P(Math.max(0, pages.indexOf(decodeURIComponent(location.hash.slice(1)))));
      D(null);
    }
    const unsubscribe = pagesSession?.subscribe(sync);
    socket?.on("telemetry:update", sync);
    socket?.on("disconnect", () => O(false));
    window.addEventListener("hashchange", hash);
    api("state")
      .then(sync)
      .catch(() => N("Waiting for API"));
    return () => {
      unsubscribe?.();
      socket?.off("telemetry:update");
      socket?.off("disconnect");
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("keydown", escape);
    };
  }, []);
  useEffect(() => {
    if (!state) return;
    const l = state.log[0];
    if (prev.current && l.time !== prev.current) {
      N(l.text);
      if (alertSound) cue("alert");
    }
    prev.current = l.time;
  }, [state]);
  useEffect(() => {
    const t = setTimeout(() => N(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);
  const steps = [
    "Open command center",
    "Review RAKSHA-X AI warning",
    "Inspect multiverse map",
    "Launch The Architect Breach",
    "Observe compromised nodes",
    "Examine abnormal behavior",
    "Ask RAKSHA-X AI for analysis",
    "Isolate the latest breach",
    "Contain remaining signals",
    "Inspect recovery",
    "Generate situation report",
    "Zero Hour prevented",
  ];
  useEffect(() => {
    if (tour < 0 || tour >= 11 || paused) return;
    const timer = setTimeout(
      () => advance(tour + 1),
      tour === 0 ? 8000 : 18000,
    );
    return () => clearTimeout(timer);
  }, [tour, paused]);
  const [ready, markReady] = useState(false);
  useEffect(() => {
    if (!state) return;
    const layer = document.getElementById("startup");
    if (!layer) {
      markReady(true);
      return;
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    const finish = async () => {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 1800)),
      ]);
      if (cancelled) return;
      window.startupStage(4, "Command center ready");
      const delay = reduced ? 0 : 4250;
      const exitLoader = () => {
        layer.classList.add("away");
        markReady(true);
        if (!boot) {
          backgroundAudio.stop();
          consoleMode(true);
        }
        setTimeout(() => layer.remove(), 330);
      };
      const timer = setTimeout(exitLoader, delay);
      layer.addEventListener(
        "arrived",
        () => {
          clearTimeout(timer);
          setTimeout(exitLoader, 360);
        },
        { once: true },
      );
      const skip = document.getElementById("dismiss")!;
      skip.hidden = false;
      skip.onclick = () => {
        clearTimeout(timer);
        exitLoader();
      };
    };
    finish();
    return () => {
      cancelled = true;
    };
  }, [!!state]);
  if (!state || !ready) return null;
  // Guided demo step zero uses the tour controls over the intro.
  if (boot && tour < 0) return <Boot enter={enter} />;
  const s = state,
    m = s.sim,
    {
      open,
      live,
      risk: score,
      integrity,
      level,
      zones,
      top,
      worst,
      path,
      probability,
    } = stats(s);
  const incident = (n: number) => open.find((i) => i.n === n);
  const selected =
    node === null
      ? undefined
      : s.cases.find((i) => (caseId ? i.id === caseId : i.n === node));
  const xp = s.achievements.reduce((a, i) => a + (i + 1) * 100, 0),
    rank = xp >= 1000 ? "Guardian" : xp >= 300 ? "Captain" : "Operator";
  const running = ["Running", "Paused"].includes(m.phase);
  async function send(p: string, b: any = {}) {
    try {
      const data = await api(p, b);
      S(data);
      return data as State;
    } catch (e) {
      N(String(e));
      throw e;
    }
  }
  function show(n: number, id = 0) {
    D(n);
    C(id);
    Note("");
  }
  function map(u: number) {
    go(1);
    Z(u + 1);
  }
  async function defend(a: number, n: number) {
    if (
      !confirm(
        actions[a] +
          " · " +
          (a === 8 ? "all active simulated breaches" : nid(n)) +
          "?",
      )
    )
      return;
    const result = await send("defense/execute", { a, n });
    D(null);
    const msg =
      result.log[0].text +
      " · " +
      stats(result).live.length +
      " compromised remaining";
    N(msg);
    G((h) => [...h, "SENTINEL / " + msg]);
  }
  async function ask(question: string) {
    if (!question.trim()) return;
    U("");
    G((h) => [...h, "YOU / " + question]);
    try {
      const data = await api("ai/command", { q: question });
      G((h) => [...h, "RAKSHA-X AI / " + data.reply]);
      if (data.report) go(10);
      if (data.action !== undefined) await defend(data.action, data.n);
    } catch (e) {
      N(String(e));
    }
  }
  async function advance(k: number) {
    if (k === 0) {
      V(0);
      A(0);
      L(0);
      W(0);

      if (!confirm("Reset simulated data and start the guided demonstration?"))
        return;
      await send("reset");
      G([]);
      Z(0);
      B(true);
      Pause(false);
      I(0);
      T(6);
      J(1);
      Y(0);
    }
    enterIfNeeded();
    function enterIfNeeded() {
      if (k > 0) enter();
    }
    go([0, 0, 1, 4, 1, 2, 8, 5, 5, 0, 10, 9][k]);
    if (k === 3)
      await send("simulations/start", {
        index: 0,
        target: 6,
        difficulty: 1,
        speed: 1,
      });
    if (k === 5) {
      if (m.phase === "Running") await send("simulations/pause");
      setTimeout(() => show(s.cases[0].n), 150);
    }
    if (k === 6) await ask("Analyze Universe-07 and predict the next breach");
    if (k === 7) await send("defense/execute", { a: 0, n: s.cases[0].n });
    if (k === 8) await send("defense/execute", { a: 8, n: 0 });
    if (k === 10) {
      E(5);
      await exportFile(false, 5);
    }
    Tour(k);
  }
  const reports = [
    "Threat intelligence",
    "Universe security",
    "Incident response",
    "Network health",
    "Mission performance",
    "Complete situation",
  ];
  async function exportFile(pdf: boolean, index = report) {
    const label = reports[index],
      summary = {
        label,
        generated: new Date().toISOString(),
        level,
        integrity,
        affected: live.map((i) => nid(i.n)),
        open: open.length,
        anomalies: s.cases.length,
        recommendation: top ? "Isolate " + nid(top.n) : "Monitor recovery",
        xp,
        rank,
      };
    if (!pdf) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify({ summary, zones, ...s }, null, 2)], {
          type: "application/json",
        }),
      );
      a.download = label + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } else {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF();
      let y = 20;
      function line(t: string) {
        for (const l of doc.splitTextToSize(t, 170)) {
          if (y > 275) {
            doc.addPage();
            y = 20;
          }
          doc.text(l, 18, y);
          y += 7;
        }
      }
      line("RAKSHA-X / " + label + " / SIMULATION");
      doc.setFontSize(10);
      Object.entries(summary).forEach(([k, v]) => line(k + "  " + v));
      const sections = [
        s.cases.map(
          (i) =>
            i.id + " " + types[i.type] + " " + severity(i) + " " + nid(i.n),
        ),
        zones.map((z) => z.name + " stability " + z.stability + "%"),
        s.cases.map(
          (i) => i.id + " " + stages[i.stage] + " " + i.history.join(" / "),
        ),
        s.samples
          .slice(-10)
          .map(
            (j) =>
              j.time +
              " " +
              j.Traffic +
              " Mbps / integrity " +
              j.Integrity +
              "%",
          ),
        s.runs.concat(
          s.achievements.map((a) => "Mission " + (a + 1) + " completed"),
        ),
      ];
      [...new Set([index, 0, 1, 2, 3, 4])].forEach((i) => {
        if (sections[i]) {
          line(reports[i].toUpperCase());
          sections[i].forEach(line);
        }
      });
      s.log.forEach((l) => line(time(l.time) + " " + l.text));
      doc.save(label + ".pdf");
    }
    N(label + " exported");
  }
  const severityOptions = [
    "All severities",
    "Critical",
    "High",
    "Elevated",
    "Recovery",
    "Info",
  ];
  const filtered = s.cases.filter(
    (i) =>
      (!zone || universe(i.n) === zone - 1) &&
      (sev > 3 || !sev || severity(i) === severityOptions[sev]) &&
      (!cat || i.type === cat - 1) &&
      (!status ||
        (status === stages.length + 1
          ? i.stage < 5
          : i.stage === status - 1)) &&
      (!period || Date.now() - i.time < [0, 300000, 900000][period]),
  );
  function rows(items: Incident[]) {
    return (
      <div className="incidentList">
        {items.map((i) => (
          <button className="row" key={i.id} onClick={() => show(i.n, i.id)}>
            <span className={"eventIcon " + severity(i)}>
              {React.createElement(
                [
                  Bot,
                  Orbit,
                  Network,
                  RadioTower,
                  Files,
                  ShieldAlert,
                  Crosshair,
                  ScanLine,
                  Activity,
                ][i.type],
              )}
            </span>
            <div>
              <strong>{types[i.type]}</strong>
              <small>
                INC-{i.id} · {uid(universe(i.n))} · {nid(i.n)}
              </small>
            </div>
            <span />
            <em className={severity(i)}>
              <i />
              {severity(i)}
            </em>
            <small>{time(i.time)}</small>
            <ChevronRight />
          </button>
        ))}
        {!items.length && <p className="pad">No matching incidents</p>}
      </div>
    );
  }
  const dashboard = (
    <>
      <div className="metrics">
        {[
          "Global threat",
          "Active universes",
          "Compromised nodes",
          "Active incidents",
        ].map((x, i) => {
          const Icon = [TriangleAlert, Globe2, Network, RadioTower][i];
          return (
            <button key={x} onClick={() => go([6, 1, 5, 7][i])}>
              <Icon />
              <div>
                <small>{x}</small>
                <b>{[level, 7, live.length, open.length][i]}</b>{" "}
                {["", "/ 7", "/ 63", ""][i]}
              </div>
              {!i ? (
                <div
                  className="meter"
                  style={{
                    background:
                      "linear-gradient(90deg,currentColor " +
                      score +
                      "%,#31232c 0)",
                  }}
                />
              ) : (
                <ArrowUpRight />
              )}
            </button>
          );
        })}
      </div>
      <div className="split">
        <Card
          title="Multiverse overview"
          icon={Orbit}
          right={
            <button className="link" onClick={() => map(-1)}>
              Open map <ArrowUpRight />
            </button>
          }
        >
          <Globe bad={zones.map((z) => z.bad.length)} on={map} />
          <div className="legend">
            {["Secure", "Elevated", "Critical", "Anomaly"].map((v, i) => (
              <small key={v}>
                <i className={["green", "orange", "red", "purple"][i]} />
                {v}
              </small>
            ))}
          </div>
        </Card>
        <Card
          title="Universe stability"
          icon={ScanLine}
          right={<small className="green">● LIVE</small>}
        >
          {zones.map((z) => (
            <button key={z.u} className="zone" onClick={() => map(z.u)}>
              <small>{uid(z.u)}</small>
              <strong>{z.name}</strong>
              <span />
              <div
                className={
                  z.stability < 65
                    ? "red"
                    : z.stability < 90
                      ? "orange"
                      : "green"
                }
              >
                <meter min="0" max="100" value={z.stability} />
                {z.stability}%
              </div>
              <ChevronRight />
            </button>
          ))}
        </Card>
      </div>
      <div className="half">
        <Chart s={s} />
        <Card
          title={
            <div className="incidentTitle">
              Active incidents <b>{open.length}</b>
            </div>
          }
          icon={ShieldAlert}
          right={
            <button
              className="link"
              onClick={() => {
                Z(0);
                V(0);
                A(0);
                L(stages.length + 1);
                W(0);
                go(7);
              }}
            >
              View all <ChevronRight />
            </button>
          }
        >
          {rows(open.slice(0, 4))}
        </Card>
      </div>
    </>
  );
  const neighbors = (n: number) =>
    links.filter((l) => l.includes(n)).map((l) => l.find((x) => x !== n)!);
  const alerts = (
    <Card
      title="Event log"
      icon={Bell}
      right={<button onClick={() => send("read")}>Mark all read</button>}
    >
      <div className="scroll">
        {s.log
          .filter(
            (l) => page !== 12 || !sev || severityOptions[sev] === l.level,
          )
          .map((l, i) => (
            <p className="pad" key={i}>
              <small>
                {time(l.time)} · {l.level} {l.read ? "" : "●"}
              </small>{" "}
              {l.text}
            </p>
          ))}
      </div>
    </Card>
  );
  const emergency = (
    <button className="primary" onClick={() => defend(8, 0)}>
      Initiate RAKSHA-X Containment Protocol
    </button>
  );
  const ai = (
    <Card title="RAKSHA-X AI intelligence" icon={Bot}>
      <div className="bar">
        <Face id={1} />
        <strong>
          {top
            ? level +
              " alert · Investigate " +
              nid(top.n) +
              " in " +
              uid(universe(top.n))
            : "No active breach detected"}
        </strong>
      </div>
      <div className="pad">
        {history.map((h, i) => (
          <p key={i}>{h}</p>
        ))}
      </div>
      <div className="bar">
        {[
          "Scan all universes",
          "Predict the next breach",
          "Analyze Universe-07",
          "Activate emergency containment",
          "Generate report",
        ].map((t) => (
          <button key={t} onClick={() => ask(t)}>
            {t}
          </button>
        ))}
      </div>
      <form
        className="bar"
        onSubmit={(e) => {
          e.preventDefault();
          ask(q);
        }}
      >
        <input
          style={{ flex: 1 }}
          placeholder="Ask RAKSHA-X AI or isolate NODE-07"
          value={q}
          onChange={(e) => U(e.target.value)}
        />
        <button className="primary">Send</button>
      </form>
    </Card>
  );
  const content = [
    dashboard,
    <Atlas s={s} zone={zone} goZone={Z} show={show} online={online} />,
    null,
    null,
    <div className="half">
      <Card title="Simulation laboratory" icon={FlaskConical}>
        <div className="pad stack">
          <Select items={scenarios} v={idx} set={I} />
          <div className="bar">
            <Face id={0} />
            {brief[idx]}
          </div>
          <label>
            Target <Select items={worlds} v={target} set={T} />
          </label>
          <label>
            Difficulty{" "}
            <Select
              items={["Easy", "Standard", "Extreme"]}
              v={difficulty}
              set={J}
            />
          </label>
          <label>
            Speed <Select items={["1×", "2×", "4×"]} v={speed} set={Y} />
          </label>
          <button
            disabled={running}
            className="primary"
            onClick={() =>
              send("simulations/start", {
                index: idx,
                target,
                difficulty,
                speed: [1, 2, 4][speed],
              })
            }
          >
            Launch simulation
          </button>
          <p>
            {scenarios[m.index]} · {m.phase} · {m.count} / {m.total} detected
          </p>
          <progress value={m.count} max={m.total} />
          <div className="bar">
            <button
              disabled={!running}
              onClick={() =>
                send(
                  "simulations/" + (m.phase === "Paused" ? "resume" : "pause"),
                )
              }
            >
              {m.phase === "Paused" ? "Resume" : "Pause"}
            </button>
            <button
              disabled={!running}
              onClick={() => send("simulations/stop")}
            >
              Stop
            </button>
            <button onClick={() => go(5)}>Defend</button>
          </div>
        </div>
      </Card>
      {alerts}
    </div>,
    <>
      <Card title="Sentinel response">
        <div className="bar">
          <Face id={3} />
          {live.length} compromised · {open.length - live.length} contained ·{" "}
          {integrity}% integrity {emergency}
        </div>
        {rows(open)}
      </Card>
      {alerts}
    </>,
    <>
      <Card title="Cascade forecast">
        <div className="pad stack">
          <h2>{probability}% estimated spread risk</h2>
          <progress value={probability} max="100" />
          <p>
            {live.length
              ? worst.name +
                " is most exposed. " +
                nid(top.n) +
                " → " +
                (path.map(nid).join(" / ") || "no open routes")
              : "No active paths"}
          </p>
          <p>
            Estimated integrity after spread to direct peers{" "}
            {Math.max(0, integrity - Math.round((path.length * 100) / 63))}%.
            Simulation estimate based on peak anomaly score, outgoing links,
            active breaches, past incidents and traffic direction.
          </p>
          <button onClick={() => go(5)}>Review containment</button>
        </div>
      </Card>
      <Chart s={s} />
    </>,
    null,
    ai,
    <Mission
      s={s}
      xp={xp}
      rank={rank}
      launch={(i) => {
        V(0);
        Z(0);
        A(0);
        W(0);
        L(0);
        go([4, 7, 7, 5, 4][i]);
        if (i === 4) I(4);
      }}
    />,
    <Card title="Situation reports" icon={FileText}>
      <div className="bar">
        <Select items={reports} v={report} set={E} />
        <button className="primary" onClick={() => exportFile(true)}>
          Export PDF
        </button>
        <button onClick={() => exportFile(false)}>Export JSON</button>
      </div>
      <p className="pad">
        {level} alert · {integrity}% integrity · {xp} XP · {s.cases.length}{" "}
        observations
      </p>
      {rows(s.cases)}
    </Card>,
    <Card title="System preferences" icon={Settings}>
      <div className="bar">
        <button data-audio-control onClick={toggleEffects}>
          Interface sound: {sound ? "On" : "Off"}
        </button>
        <button disabled={!sound} onClick={() => setAlerts(!alertSound)}>
          Notification sounds: {sound && alertSound ? "On" : "Off"}
        </button>
        <button
          onClick={() => {
            consoleMode(false);
            backgroundAudio.resumeForIntro();
            B(true);
          }}
        >
          Replay intro
        </button>
        <button onClick={() => location.reload()}>Reload interface</button>
        <button
          onClick={async () => {
            if (
              confirm("Replace simulated history with the initial dataset?")
            ) {
              await send("reset");
              G([]);
              Tour(-1);
              go(0);
            }
          }}
        >
          Reset demo data
        </button>
      </div>
      <p className="pad">
        {pagesSession ? "Browser simulation · Local progress" : "Local simulation"} · Uptime{" "}
        {Math.max(0, Math.round((Date.now() - s.start) / 1000))}s · Last sync{" "}
        {s.samples.at(-1)?.time} · Latest detector {s.cases[0].engine}
      </p>
    </Card>,
    <>
      <Select items={severityOptions} v={sev} set={V} />
      {alerts}
    </>,
  ][page] ?? (
    <>
      <Card title={pages[page]}>
        <div className="bar">
          <Select
            items={severityOptions.slice(0, 4)}
            v={sev > 3 ? 0 : sev}
            set={V}
          />
          <Select items={["All categories", ...types]} v={cat} set={A} />
          <Select
            items={["All stages", ...stages, "All active"]}
            v={status}
            set={L}
          />
          <Select
            items={["All time", "5 minutes", "15 minutes"]}
            v={period}
            set={W}
          />
        </div>
        {rows(filtered)}
      </Card>
      {page === 3 && (
        <Card title="Behavioral signatures">
          {types.map((t, i) => (
            <p className="pad" key={t}>
              {t} · {metrics[[7, 6, 1, 0, 2, 5, 3, 6, 4][i]]} above baseline ·{" "}
              {s.cases.filter((j) => j.type === i).length} events
            </p>
          ))}
        </Card>
      )}
    </>
  );
  return (
    <>
      {menu && <div className="menuShade" onClick={() => H(false)} />}
      <aside inert={!ready || boot} className={menu ? "show" : ""}>
        <div className="brand">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M24 3 42 10v12c0 11-7.5 18.5-18 23C13.5 40.5 6 33 6 22V10L24 3Z" />
            <path d="m17 16 14 16M31 16 17 32" />
          </svg>
          <div>
            <b>RAKSHA-X</b>
            <small>AUTONOMOUS CYBER DEFENSE</small>
          </div>
        </div>
        {pages.slice(0, 12).map((name, i) => {
          const Icon = icons[i];
          return (
            <React.Fragment key={name}>
              {[0, 4, 8].includes(i) && (
                <small>
                  {["Overview", "Operations", "Intelligence"][i / 4]}
                </small>
              )}
              <button
                title={name}
                aria-current={page === i ? "page" : undefined}
                aria-label={name}
                className={page === i ? "active" : ""}
                onClick={() => go(i)}
              >
                <Icon />
                {name}
                {i === 7 && <em>{open.length}</em>}
              </button>
            </React.Fragment>
          );
        })}
        <span />
        <button className="profile" onClick={() => go(9)}>
          <ShieldCheck />
          <div>
            Commander
            <small>
              {rank} · {xp} XP
            </small>
          </div>
          <ChevronRight />
        </button>
      </aside>
      <main inert={!ready || boot} data-page={page} data-threat={level}>
        <nav>
          <button
            aria-label="Toggle navigation"
            aria-expanded={menu}
            className="mobile"
            onClick={() => H(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <Select
            items={["All universes", ...worlds]}
            v={zone}
            set={(v: number) => {
              Z(v);

              if (![1, 2, 3, 7].includes(page)) go(1);
            }}
          />
          <span />
          <small className={online ? "green" : "red"}>
            ● {online ? "Network online" : "Disconnected"}
          </small>
          <button className="cyan" onClick={() => go(8)}>
            <AudioLines /> RAKSHA-X AI {online ? "online" : "offline"}
          </button>
          <button className="red" onClick={() => go(6)}>
            <TriangleAlert />
            {level}
          </button>
          <button data-audio-control aria-label="Interface sound" aria-pressed={sound} title={sound ? "Mute all sound" : "Enable sound"} onClick={toggleEffects}>
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button aria-label="Notifications" onClick={() => go(12)}>
            <Bell />
            {s.log.some((l) => !l.read) && <i className="red" />}
          </button>
        </nav>
        <motion.section
          key={page}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="heading">
            <div aria-hidden="true" className="pageStamp">
              {String(page + 1).padStart(2, "0")}
            </div>
            <h1>{pages[page]}</h1>
            <em>Demo mode</em>
            <span />
            <button onClick={() => advance(0)}>
              <Play /> Guided demo
            </button>
            {page !== 4 && (
              <button className="primary" onClick={() => go(4)}>
                <FlaskConical />
                Attack simulator
              </button>
            )}
          </div>
          {content}
        </motion.section>
      </main>
      {node !== null && (
        <div className="shade" onClick={() => D(null)}>
          <div className="drawer stack" onClick={(e) => e.stopPropagation()}>
            <div className="bar">
              <h2>{nid(node)}</h2>
              <span />
              <button aria-label="Close" onClick={() => D(null)}>
                <X />
              </button>
            </div>
            <p>
              {roles[node % 9]} · 192.0.2.{node + 1} · {worlds[universe(node)]}
            </p>
            <p>
              {incident(node) ? stages[incident(node)!.stage] : "Secure"} ·
              Controls {s.controls[node].join(", ") || "default"}
            </p>
            <div className="bar">
              {neighbors(node).map((j) => (
                <button key={j} onClick={() => show(j)}>
                  {nid(j)}
                </button>
              ))}
            </div>
            {selected && (
              <>
                <h2>{types[selected.type]}</h2>
                <p>
                  INC-{selected.id} · {severity(selected)} ·{" "}
                  {stages[selected.stage]} · RAKSHA-X / {selected.source} ·{" "}
                  {time(selected.time)}
                </p>
                <p>
                  {selected.engine} · Score {selected.score.toFixed(2)} ·
                  Estimated confidence {Math.round(selected.score * 95)}%
                </p>
                {metrics.map((x, i) => (
                  <div className="reading" key={x}>
                    {x}
                    <progress max={base[i] * 3} value={selected.values[i]} />
                    {selected.values[i]} / {base[i]}
                  </div>
                ))}
                <p>
                  Observed / baseline ·{" "}
                  {
                    metrics[
                      selected.values.findIndex(
                        (v, i) => v > base[i] + devLocal(i) * 4,
                      )
                    ]
                  }{" "}
                  exceeded four standard deviations.{" "}
                  {selected.stage < 2
                    ? "Isolate to prevent peer exposure. High priority, immediate effect, service interrupted until restoration."
                    : "Review recovery history."}
                </p>
                <div className="bar">
                  <Select
                    items={["P1", "P2", "P3"]}
                    v={+selected.priority[1] - 1}
                    set={(i: number) =>
                      send("incident", {
                        id: selected.id,
                        priority: "P" + (i + 1),
                      })
                    }
                  />
                  {selected.stage < 5 && (
                    <button
                      className="primary"
                      onClick={() => {
                        if (
                          selected.stage !== 1 ||
                          confirm("Contain this simulated incident?")
                        )
                          send("incident", {
                            id: selected.id,
                            stage: selected.stage + 1,
                          });
                      }}
                    >
                      Move to {stages[selected.stage + 1]}
                    </button>
                  )}
                </div>
                {selected.stage < 5 && (
                  <div className="bar">
                    {actions.slice(0, 8).map((a, i) => (
                      <button key={a} onClick={() => defend(i, node)}>
                        {a}
                      </button>
                    ))}
                  </div>
                )}
                <div className="bar">
                  <input
                    placeholder="Resolution note"
                    value={note}
                    onChange={(e) => Note(e.target.value)}
                  />
                  <button
                    disabled={!note.trim()}
                    onClick={() => {
                      send("incident", { id: selected.id, note });
                      Note("");
                    }}
                  >
                    Add note
                  </button>
                </div>
                {selected.history.map((h, i) => (
                  <p key={i}>{h}</p>
                ))}
              </>
            )}
            <small>Node history</small>
            {rows(s.cases.filter((i) => i.n === node))}
          </div>
        </div>
      )}
      {notice && <div className="toast">{notice}</div>}
      {boot && <Boot enter={enter} />}
      {tour >= 0 && (
        <div className="tour bar">
          {tour + 1}/12 ·{" "}
          {tour === 11 && live.length
            ? "Review remaining breaches"
            : steps[tour]}{" "}
          {tour === 11 && !live.length && " · The multiverse survives"}
          <button
            onClick={() => {
              Pause(!paused);
              if (m.phase === "Running" && !paused) send("simulations/pause");
              if (m.phase === "Paused" && paused && tour < 5)
                send("simulations/resume");
            }}
          >
            {paused ? "Continue" : "Pause"}
          </button>
          {tour < 11 && <button onClick={() => advance(tour + 1)}>Next</button>}
          <button onClick={() => Tour(-1)}>Exit</button>
        </div>
      )}
    </>
  );
}
function devLocal(i: number) {
  return [10, 4, 2, 1, 6, 1, 1, 1][i];
}
createRoot(document.getElementById("root")!).render(<App />);
