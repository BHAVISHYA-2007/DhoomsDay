import { useState, memo } from "react";
import {
  Check,
  ChevronRight,
  Crosshair,
  Fingerprint,
  Network,
  Orbit,
  ShieldCheck,
  Trophy,
  Flag,
} from "lucide-react";
import type { State } from "./model";

const missions = [
  ["First Contact", "Detect a new anomaly in the simulator"],
  ["Ghost in the Network", "Investigate three distinct nodes"],
  ["The Architect’s Trace", "Investigate an incident to trace its origin"],
  ["Timeline Breach", "Contain one breach"],
  ["Zero Hour", "Use emergency containment during a Zero Hour wave"],
];
const symbols = [Crosshair, Network, Fingerprint, ShieldCheck, Orbit];
const hues = ["#68ddff", "#bc9bff", "#ffbf77", "#4ae2bd", "#ff7a96"];
const Landscape = memo(function Landscape() {
  let seed = 51;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  return (
    <svg
      className="vista"
      viewBox="0 0 1280 300"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden
    >
      <defs>
        <radialGradient id="sky" cx=".74" cy=".79" r=".62">
          <stop stopColor="#ffb4c7" />
          <stop offset=".16" stopColor="#a26df4" />
          <stop offset=".42" stopColor="#464596" />
          <stop offset=".76" stopColor="#17295a" />
          <stop offset="1" stopColor="#07172d" />
        </radialGradient>
        <radialGradient id="planet" cx=".3" cy=".22" r=".81">
          <stop stopColor="#151437" />
          <stop offset=".57" stopColor="#2e2a6d" />
          <stop offset=".86" stopColor="#7463d6" />
          <stop offset=".98" stopColor="#e29dff" />
          <stop offset="1" stopColor="#fff2fb" />
        </radialGradient>
        <linearGradient id="veil">
          <stop stopColor="#071328" />
          <stop offset=".45" stopColor="#0c1832" stopOpacity=".84" />
          <stop offset=".8" stopColor="#0b1230" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="bands" x2="0" y2="1">
          <stop stopColor="#9ac7ff" />
          <stop offset=".6" stopColor="#dae3ff" stopOpacity=".03" />
          <stop offset="1" stopColor="#ffeaff" />
        </linearGradient>
        <clipPath id="disc">
          <circle cx="925" cy="129" r="105" />
        </clipPath>
      </defs>
      <path fill="url(#sky)" d="M0 0h1280v300H0z" />
      {Array.from({ length: 480 }, (_, i) => (
        <circle
          key={i}
          cx={random() * 1280}
          cy={random() * 245}
          r={random() ** 4 * 1.5 + 0.28}
          fill="white"
          opacity={random() * 0.8 + 0.2}
        />
      ))}
      <circle cx="1120" cy="53" r="17" fill="url(#planet)" />
      <g transform="rotate(-19 925 129)" stroke="url(#bands)" fill="none">
        {[209, 216, 232, 249, 253, 286].map((r, i) => (
          <ellipse
            key={r}
            cx="925"
            cy="129"
            rx={r}
            ry={r * 0.154}
            opacity={i === 2 ? 0.48 : 0.72}
            strokeWidth={[2, 5, 21, 2, 1, 1][i]}
          />
        ))}
      </g>
      <circle
        cx="925"
        cy="129"
        r="105"
        fill="url(#planet)"
        stroke="#938cfe"
        strokeWidth="1.5"
      />
      <g clipPath="url(#disc)">
        {Array.from({ length: 100 }, (_, i) => (
          <path
            key={i}
            d={"M760 " + (i * 2.6 + 36) + "q160 23 310 -116"}
            fill="none"
            stroke="#bab5ff"
            strokeWidth={random() * 7}
            opacity={random() * 0.065}
          />
        ))}
      </g>
      <g transform="rotate(-19 925 129)" stroke="url(#bands)" fill="none">
        {[209, 216, 232, 249, 253, 286].map((r, i) => (
          <path
            key={r}
            d={
              "M" +
              (925 - r) +
              " 129a" +
              r +
              " " +
              r * 0.154 +
              " 0 0 0 " +
              r * 2 +
              " 0"
            }
            opacity={i === 2 ? 0.55 : 0.85}
            strokeWidth={[2, 5, 21, 2, 1, 1][i]}
          />
        ))}
      </g>
      {["#555096", "#3a3978", "#202452", "#101938", "#090f23"].map(
        (fill, j) => {
          const ridge = Array.from({ length: 321 }, (_, i) => [
            i * 4,
            225 +
              j * 17 -
              Math.abs(i - 237) *
                0.85 *
                (1 +
                  Math.sin(i * 0.1 + j) * 0.36 +
                  Math.cos(i * 0.23 - j) * 0.18) -
              random() * 9,
          ]);
          return (
            <polygon
              key={j}
              fill={fill}
              points={
                ridge.map((p) => p.join(",")).join(" ") + " 1280,300 0,300"
              }
            />
          );
        },
      )}
      <path fill="url(#veil)" d="M0 0h1280v300H0z" />
    </svg>
  );
});
export default function Mission({
  s,
  rank,
  xp,
  launch,
}: {
  s: State;
  rank: string;
  xp: number;
  launch: (i: number) => void;
}) {
  const [filter, set] = useState(0);
  const count = s.achievements.length;
  const next = missions.findIndex((_, i) => !s.achievements.includes(i));
  const efficiency = Math.round(
    (100 * s.cases.filter((i) => i.stage >= 2).length) / s.cases.length,
  );
  const goal = xp < 300 ? 300 : xp < 1000 ? 1000 : 1500;
  return (
    <>
      <article className="missionHero">
        <Landscape />
        <div className="heroContent">
          <small>
            <i /> {next < 0 ? "Campaign complete" : "Active campaign"}
          </small>
          <h2>Operation Zero Hour</h2>
          <p>
            {next < 0
              ? "All five objectives complete. The multiverse survives."
              : "Complete five missions to stop the Architect before the timelines collapse."}
          </p>
          <button
            className="primary"
            onClick={() => launch(next < 0 ? 4 : next)}
          >
            {next < 0
              ? "Replay Zero Hour"
              : count
                ? "Continue mission"
                : "Start mission"}{" "}
            <ChevronRight />
          </button>
        </div>
      </article>
      <div className="missionGrid">
        <article className="objectives">
          <header>
            <Flag />
            Missions
            <span />
            <div className="tabs">
              {["All", "Open", "Completed"].map((f, i) => (
                <button
                  aria-pressed={filter === i}
                  key={f}
                  onClick={() => set(i)}
                >
                  {f}
                </button>
              ))}
            </div>
          </header>
          {missions.map(([name, task], i) => {
            const done = s.achievements.includes(i),
              Icon = done ? Check : symbols[i];
            if (filter && filter !== (done ? 2 : 1)) return null;
            return (
              <button className="task" key={i} onClick={() => launch(i)}>
                <span
                  className="sigil"
                  style={{ color: done ? "#4ae2bd" : hues[i] }}
                >
                  <Icon />
                </span>
                <div>
                  <strong>{name}</strong>
                  <p>{task}</p>
                </div>
                <span className="reward">
                  {done ? <Check /> : "+"}
                  {100 * (i + 1)} XP
                </span>
                <ChevronRight />
              </button>
            );
          })}
          {((filter === 2 && !count) || (filter === 1 && count === 5)) && (
            <p className="pad">
              {count
                ? "All missions completed."
                : "Completed missions will appear here."}
            </p>
          )}
        </article>
        <article className="rank">
          <header>
            <Trophy />
            Operator progress
          </header>
          <div className="rankBody">
            <div className="medal">
              <ShieldCheck />
            </div>
            <h2>{rank}</h2>
            <p>
              {xp.toLocaleString()} / {goal.toLocaleString()} XP
            </p>
            <progress value={xp} max={goal} />
            <small>
              {xp === 1500
                ? "Maximum XP earned"
                : goal -
                  xp +
                  " XP to " +
                  (goal === 300
                    ? "Captain"
                    : goal === 1000
                      ? "Guardian"
                      : "maximum XP")}
            </small>
            <div>
              Completed missions <strong>{count} / 5</strong>
            </div>
            <div>
              Defense efficiency{" "}
              <strong className="green">{efficiency}%</strong>
            </div>
          </div>
        </article>
      </div>
    </>
  );
}
