export const worlds = [
  "Prime Reality",
  "Dark Matter",
  "Quantum Nexus",
  "Cyber Earth",
  "Frozen Timeline",
  "Lost Dimension",
  "Rogue Timeline",
];
export const roles = [
  "Defense server",
  "Government server",
  "Satellite",
  "AI core",
  "Finance",
  "Relay",
  "Data center",
  "Power grid",
  "Unknown entity",
];
export const types = [
  "Rogue AI",
  "Dimensional anomaly",
  "Lateral movement",
  "Traffic flood",
  "Data exfiltration",
  "Privilege escalation",
  "Credential compromise",
  "Supply chain",
  "Malware behavior",
];
export const metrics = [
  "Traffic Mbps",
  "Connections/s",
  "Transfer MB",
  "Auth failures",
  "CPU %",
  "Access bursts",
  "Peer changes",
  "Behavior drift",
];
export const base = [60, 20, 8, 1, 35, 5, 4, 3],
  dev = [10, 4, 2, 1, 6, 1, 1, 1];
export const scenarios = [
  "The Architect Breach",
  "Timeline Collapse",
  "Ghost Protocol",
  "Dark Matter Injection",
  "Zero Hour",
  "Rogue AI Awakening",
];
export const brief = [
  "A rogue AI infiltrates defense servers",
  "Parallel timelines fracture across sectors",
  "Suspicious signals spread between neighbors",
  "Traffic surges through the relay grid",
  "Coordinated failures across every reality",
  "An AI core exceeds its operating limits",
];
export const stages = [
  "Detected",
  "Investigating",
  "Containment",
  "Mitigation",
  "Recovery",
  "Resolved",
];
export const actions = [
  "Isolate node",
  "Quarantine link",
  "Block traffic",
  "Revoke token",
  "Enhanced monitoring",
  "Restore node",
  "Reconnect network",
  "Backup recovery",
  "Emergency containment",
];
export const pad = (n: number) => String(n).padStart(2, "0"),
  uid = (n: number) => "U-" + pad(n + 1),
  nid = (n: number) => "NODE-" + pad(n + 1);
export const universe = (n: number) => Math.floor(n / 9);
export const links = Array.from({ length: 63 }, (_, i) =>
  [1, 9].map((d) => [i, (i + d) % 63]),
).flat();
export type Incident = {
  id: number;
  n: number;
  type: number;
  time: number;
  source: string;
  values: number[];
  score: number;
  engine: string;
  stage: number;
  priority: string;
  history: string[];
};
export type State = {
  cases: Incident[];
  log: { text: string; time: number; level: string; read: boolean }[];
  samples: {
    time: string;
    Traffic: number;
    Anomalies: number;
    Risk: number;
    Compromised: number;
    Integrity: number;
  }[];
  sim: {
    phase: string;
    index: number;
    target: number;
    total: number;
    count: number;
    speed: number;
  };
  controls: string[][];
  achievements: number[];
  runs: string[];
  start: number;
};
export const severity = (i: Incident) =>
  i.score >= 0.9 ? "Critical" : i.score >= 0.75 ? "High" : "Elevated";
export function stats(s: State) {
  const open = s.cases.filter((i) => i.stage < 5),
    live = open.filter((i) => i.stage < 2),
    risk = Math.min(
      100,
      Math.round(live.reduce((a, i) => a + i.score * 16, 0)),
    );
  const zones = worlds.map((name, u) => {
    const bad = live.filter((i) => universe(i.n) == u),
      loss = bad.reduce((a, i) => a + i.score * 24, 0);
    return {
      name,
      u,
      bad,
      integrity: Math.round(100 - (100 * bad.length) / 9),
      stability: Math.max(0, 100 - Math.round(loss)),
      last: s.cases.find((i) => universe(i.n) == u)?.time,
    };
  });
  const top = [...live].sort((a, b) => b.score - a.score)[0];
  const level = ["Low", "Guarded", "Elevated", "High", "Critical", "Catastrophic"][
    risk >= 95
      ? 5
      : risk >= 75
        ? 4
        : risk >= 50
          ? 3
          : risk >= 25
            ? 2
            : risk
              ? 1
              : 0
  ];
  const worst = [...zones].sort((a, b) => a.stability - b.stability)[0];
  const path = links
    .filter(
      ([a, b]) =>
        a === top?.n &&
        !open.some((i) => i.n === b) &&
        !s.controls[a].includes(actions[1]),
    )
    .map((l) => l[1]);
  const trend =
    (s.samples.at(-1)?.Traffic || 0) - (s.samples.at(-6)?.Traffic || 0) || 0;
  const probability = top
    ? Math.min(
        99,
        Math.round(
          top.score * 45 +
            path.length * 7 +
            live.length * 3 +
            Math.sign(trend) * 5 +
            Math.min(10, s.cases.filter((i) => i.n === top.n).length),
        ),
      )
    : 0;
  return {
    open,
    live,
    risk,
    level,
    zones,
    top,
    worst,
    path,
    probability,
    integrity: 100 - Math.round((live.length * 100) / 63),
  };
}
