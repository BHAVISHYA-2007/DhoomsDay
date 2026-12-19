import { useState, useRef, useEffect } from "react";
import {
  Search,
  ArrowLeft,
  Server,
  Landmark,
  Satellite,
  Cpu,
  Wallet,
  Radio,
  Database,
  Zap,
  HelpCircle,
  Plus,
  Minus,
  Maximize,
  Route,
  X,
  RotateCcw,
} from "lucide-react";
import {
  stats,
  worlds,
  links,
  actions,
  roles,
  types,
  uid,
  nid,
  universe,
  severity,
  type State,
} from "./model";
import Select from "./Select";
import World from "./World";
import "./atlas.css";

const icons = [
  Server,
  Landmark,
  Satellite,
  Cpu,
  Wallet,
  Radio,
  Database,
  Zap,
  HelpCircle,
];
const chart = [
  [50, 11],
  [79, 24],
  [85, 58],
  [66, 80],
  [34, 80],
  [15, 58],
  [21, 24],
];
const detail = [
  [50, 11],
  [77, 15],
  [86, 40],
  [83, 64],
  [62, 82],
  [38, 82],
  [17, 64],
  [14, 40],
  [23, 15],
];
const statuses = ["Secure", "Compromised", "Investigating", "Contained"];
const clamp = (v: number, max: number) => Math.min(max, Math.max(-max, v));
export default function Atlas({
  s,
  zone,
  goZone,
  show,
  online,
}: {
  s: State;
  zone: number;
  goZone: (zone: number) => void;
  show: (n: number) => void;
  online: boolean;
}) {
  const { open, zones, integrity } = stats(s);
  const [query, search] = useState(""),
    [role, filter] = useState(0),
    [risk, limit] = useState(0),
    [hover, hoverAt] = useState<number | null>(null),
    [trace, follow] = useState<number | null>(null);
  const [zoom, scale] = useState(1),
    [offset, pan] = useState([0, 0]);
  const field = useRef<HTMLDivElement>(null);
  const drag = useRef<number[] | null>(null);
  const world = zones[zone - 1],
    overview = !world && trace === null;
  const incident = (n: number) => open.find((i) => i.n === n);
  const state = (n: number) => {
    const item = incident(n);
    return !item ? 0 : item.stage >= 2 ? 3 : item.stage === 1 ? 2 : 1;
  };
  const enabled = (n: number) =>
    state(n) !== 3 && !s.controls[n].includes(actions[1]);
  const connected = links.filter((pair) => pair.every(enabled));
  const near = (n: number) =>
    links.filter((pair) => pair.includes(n)).map(([a, b]) => (a === n ? b : a));
  const ids =
    trace !== null
      ? [trace, ...near(trace)]
      : s.controls
          .map((_, n) => n)
          .filter((n) => !world || universe(n) === zone - 1);
  const active = ids.filter((n) => [1, 2].includes(state(n)));
  const matches = ids
    .filter((n) => {
      const i = incident(n);
      return (
        (!role || role === (n % 9) + 1) &&
        (!risk ||
          [
            true,
            state(n) === 0,
            state(n) === 1,
            state(n) === 2,
            state(n) === 3,
            !!i && i.stage < 2 && severity(i) === "Critical",
          ][risk]) &&
        [
          nid(n),
          uid(universe(n)),
          roles[n % 9],
          worlds[universe(n)],
          i ? types[i.type] : "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase())
      );
    })
    .sort(
      (a, b) =>
        (state(b) === 3 ? 0 : incident(b)?.score || 0) -
          (state(a) === 3 ? 0 : incident(a)?.score || 0) || a - b,
    );
  const filtering = !!(query || role || risk);
  const points =
    trace !== null
      ? [
          [50, 45],
          [50, 11],
          [81, 45],
          [50, 79],
          [19, 45],
        ]
      : overview
        ? chart
        : detail;
  const keys = overview ? worlds.map((_, i) => i) : ids;
  const onMap = (key: number) =>
    overview ? matches.some((n) => universe(n) === key) : matches.includes(key);
  const toKey = (n: number) => (overview ? universe(n) : n);
  const paths = new Map<
    string,
    { a: number; b: number; hot: boolean; count: number }
  >();
  connected.forEach(([n, m]) => {
    const a = toKey(n),
      b = toKey(m);
    if (a === b || !keys.includes(a) || !keys.includes(b)) return;
    const key = a + "-" + b,
      old = paths.get(key);
    paths.set(key, {
      a,
      b,
      hot: !!old?.hot || active.includes(n),
      count: (old?.count || 0) + 1,
    });
  });
  function center() {
    scale(1);
    pan([0, 0]);
    hoverAt(null);
  }
  function reset() {
    center();
    filter(0);
    limit(0);
    search("");
  }
  function jump(next: number) {
    reset();
    follow(null);
    goZone(next);
  }
  function route(n: number) {
    reset();
    follow(n);
    if (innerWidth <= 930) field.current?.scrollIntoView({ block: "center" });
  }
  useEffect(() => {
    reset();
    follow(null);
  }, [zone]);
  const hint = overview
    ? "Select a universe to explore its nine nodes."
    : trace !== null
      ? "Select a node to inspect it. Dashed lines show disconnected links."
      : "Select a node to inspect it, or double-click to trace its neighbors.";
  const header =
    trace !== null
      ? nid(trace) + " connections"
      : world
        ? world.name
        : "Universe network";
  const edges = [...paths.values()];
  const isolated = ids.filter((n) => !enabled(n));
  const peek = overview && hover !== null ? zones[hover] : undefined;
  const health = peek?.stability ?? world?.integrity ?? integrity;
  const clickTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(clickTimer.current), []);
  return (
    <article className="atlas">
      <div className="mapTools">
        <div className="findNode">
          <Search />
          <input
            aria-label="Search network"
            placeholder="Find a universe or node"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches.length) show(matches[0]);
            }}
          />
          {query && (
            <button aria-label="Clear search" onClick={() => search("")}>
              <X />
            </button>
          )}
        </div>
        <Select items={["All types", ...roles]} v={role} set={filter} />
        <Select
          items={["All statuses", ...statuses, "Critical risk"]}
          v={risk}
          set={limit}
        />
        <button className="resetMap" onClick={() => jump(0)}>
          <RotateCcw />
          Reset
        </button>
        <small className={online ? "green" : "red"}>
          <i />
          {online ? "Live network" : "Offline"}
        </small>
      </div>
      <div className="mapLayout">
        <div className="mapArea">
          <div className="mapCaption">
            {!overview && (
              <button
                aria-label="Back to network"
                onClick={() => (trace !== null ? jump(zone) : jump(0))}
              >
                <ArrowLeft />
              </button>
            )}
            <div>
              <h2>{header}</h2>
              <p>
                {peek
                  ? uid(peek.u) +
                    " · " +
                    peek.name +
                    " · " +
                    peek.bad.length +
                    " of 9 nodes at risk"
                  : hint}
              </p>
            </div>
          </div>
          <div
            className="starField"
            ref={field}
            style={{ touchAction: zoom > 1 ? "none" : "pan-y" }}
            onPointerDown={(e) => {
              if (zoom <= 1 || (e.target as HTMLElement).closest("button"))
                return;
              drag.current = [e.clientX - offset[0], e.clientY - offset[1]];
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (drag.current) {
                const el = e.currentTarget;
                pan([
                  clamp(
                    e.clientX - drag.current[0],
                    (el.clientWidth * (zoom - 1)) / 2,
                  ),
                  clamp(
                    e.clientY - drag.current[1],
                    (el.clientHeight * (zoom - 1)) / 2,
                  ),
                ]);
              }
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          >
            <div
              className="cosmos"
              key={header}
              style={{
                transform:
                  "translate(" +
                  offset[0] +
                  "px," +
                  offset[1] +
                  "px) scale(" +
                  zoom +
                  ")",
              }}
            >
              <svg
                className="routes"
                viewBox="0 0 1000 600"
                preserveAspectRatio="none"
                aria-hidden
              >
                {keys.map((key, i) => {
                  const pair =
                    trace !== null ? [0, i] : [i, (i + 1) % keys.length];
                  if (
                    (trace !== null && i === 0) ||
                    (!overview && trace === null && i === 8)
                  )
                    return null;
                  const [a, b] = pair.map((j) => keys[j]);
                  const link = edges.find(
                    (edge) =>
                      (edge.a === a && edge.b === b) ||
                      (edge.b === a && edge.a === b),
                  );
                  const [[x, y], [xx, yy]] = (
                    link?.a === b ? [pair[1], pair[0]] : pair
                  ).map((j) => [points[j][0] * 10, points[j][1] * 6]);
                  const curve = trace !== null ? 0 : 0.19;
                  const d =
                    "M" +
                    x +
                    " " +
                    y +
                    " Q" +
                    ((x + xx) / 2 + curve * (yy - y)) +
                    " " +
                    ((y + yy) / 2 - curve * (xx - x)) +
                    " " +
                    xx +
                    " " +
                    yy;
                  return (
                    <g
                      key={key}
                      className={!link ? "cut" : link.hot ? "unsafe" : "normal"}
                      opacity={
                        (hover !== null && hover !== a && hover !== b) ||
                        (!onMap(a) && !onMap(b))
                          ? 0.17
                          : 1
                      }
                    >
                      <path
                        d={d}
                        strokeWidth={hover === a || hover === b ? 2.8 : 1.6}
                      />
                      {link && (
                        <path className="packet" d={d} pathLength={100} />
                      )}
                    </g>
                  );
                })}
              </svg>
              {trace === null && (
                <div
                  className="core"
                  style={{ "--score": health + "%" } as React.CSSProperties}
                >
                  <div>
                    <strong>{health}%</strong>
                    <small>{peek ? "Stability" : "Integrity"}</small>
                  </div>
                </div>
              )}
              {keys.map((key, i) => {
                const z = zones[key],
                  status = overview ? (z.bad.length ? 1 : 0) : state(key),
                  Icon = icons[key % 9];
                const label = overview ? z.name : roles[key % 9];
                const [x, y] = points[i];
                const lit = hover === key;
                return (
                  <button
                    key={key}
                    className={
                      "mapPin " +
                      (overview ? "worldPin" : "nodePin") +
                      (lit ? " lit" : "") +
                      (onMap(key) ? "" : " dim")
                    }
                    data-condition={status}
                    style={{ left: x + "%", top: y + "%" }}
                    aria-label={
                      overview
                        ? "Explore " + label
                        : "Inspect " + nid(key) + " " + label
                    }
                    onMouseEnter={() => hoverAt(key)}
                    onMouseLeave={() => hoverAt(null)}
                    onFocus={() => hoverAt(key)}
                    onBlur={() => hoverAt(null)}
                    onClick={(e) => {
                      if (overview) {
                        jump(key + 1);
                        return;
                      }
                      if (
                        e.detail === 0 ||
                        (e.nativeEvent as PointerEvent).pointerType === "touch"
                      ) {
                        show(key);
                        return;
                      }
                      window.clearTimeout(clickTimer.current);
                      clickTimer.current = window.setTimeout(
                        () => show(key),
                        240,
                      );
                    }}
                    onDoubleClick={() => {
                      if (!overview) {
                        clearTimeout(clickTimer.current);
                        route(key);
                      }
                    }}
                  >
                    {overview ? (
                      <World id={key} />
                    ) : (
                      <div className="nodeOrb">
                        <Icon />
                      </div>
                    )}
                    <div className="pinText">
                      <strong>{overview ? label : nid(key)}</strong>
                      <span>
                        <i />
                        {overview
                          ? z.bad.length
                            ? z.bad.length + " at risk"
                            : "Secure"
                          : label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="mapZoom">
              <button
                aria-label="Zoom out"
                disabled={zoom === 1}
                onClick={() => {
                  scale(zoom - 0.25);
                  pan([0, 0]);
                }}
              >
                <Minus />
              </button>
              <button aria-label="Fit network" onClick={center}>
                <Maximize />
              </button>
              <button
                aria-label="Zoom in"
                disabled={zoom >= 2.5}
                onClick={() => scale(zoom + 0.25)}
              >
                <Plus />
              </button>
            </div>
          </div>
          <div className="mapLegend">
            {overview ? (
              <>
                <span data-condition="0">
                  <i />
                  Secure
                </span>
                <span data-condition="1">
                  <i />
                  At risk
                </span>
              </>
            ) : (
              statuses.map((x, i) => (
                <span key={x} data-condition={i}>
                  <i />
                  {x}
                </span>
              ))
            )}
            <span className="lineKey">Active link</span>
            <span className="lineKey danger">Exposed link</span>
          </div>
        </div>
        <div className="mapPanel">
          <div className="summary">
            <h3>
              {trace !== null
                ? "Local connections"
                : world
                  ? "Universe status"
                  : "Network status"}
            </h3>
            <div className="totals">
              <div>
                <strong>{ids.length}</strong>Nodes
              </div>
              <div>
                <strong>
                  {
                    connected.filter(
                      ([a, b]) => ids.includes(a) && ids.includes(b),
                    ).length
                  }
                </strong>
                Links
              </div>
              <div>
                <strong className={active.length ? "red" : "green"}>
                  {active.length}
                </strong>
                At risk
              </div>
            </div>
            {world && trace === null && (
              <p>
                {world.stability}% stable · Last anomaly{" "}
                {world.last
                  ? new Date(world.last).toLocaleTimeString()
                  : "none"}
              </p>
            )}
            {trace !== null && (
              <p>
                {nid(trace)} has{" "}
                {near(trace).filter((m) => enabled(m) && enabled(trace)).length}{" "}
                of 4 links online.
              </p>
            )}
          </div>
          <div className="directory">
            <h3>
              {filtering ? "Results" : overview ? "All nodes" : "Nodes"}{" "}
              <small>{matches.length}</small>
            </h3>
            <p>
              {filtering
                ? "Matching nodes are highlighted."
                : overview
                  ? "Highest risk first. Select a node to investigate."
                  : "Use the route icon to see connected nodes."}
            </p>
          </div>
          <div className="nodeScroll">
            {matches.map((n) => {
              const Icon = icons[n % 9],
                st = state(n),
                i = incident(n);
              return (
                <div
                  className="nodeItem"
                  key={n}
                  data-condition={st}
                  onMouseEnter={() => hoverAt(toKey(n))}
                  onMouseLeave={() => hoverAt(null)}
                >
                  <button onClick={() => show(n)}>
                    <div>
                      <Icon />
                    </div>
                    <span>
                      <strong>{nid(n)}</strong>
                      <small>
                        {worlds[universe(n)]} · {roles[n % 9]}
                      </small>
                      <small>
                        {isolated.includes(n) && st !== 3
                          ? "Quarantined"
                          : statuses[st]}
                        {i && st < 3 ? " · " + types[i.type] : ""}
                      </small>
                    </span>
                  </button>
                  <button
                    title="Trace connections"
                    aria-label={"Trace " + nid(n)}
                    onClick={() => route(n)}
                  >
                    <Route />
                  </button>
                </div>
              );
            })}
            {!matches.length && (
              <div className="emptyMap">
                <p>No nodes match these filters.</p>
                <button onClick={reset}>Clear filters</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
