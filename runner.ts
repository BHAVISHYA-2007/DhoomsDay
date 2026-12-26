import * as T from "three";
const layer = document.querySelector<HTMLElement>("#startup")!;
const runner = document.getElementById("runner")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Each letter defines a column of voxels, front to back.
const palette: Record<string, string> = {
  g: "#169153",
  d: "#064338",
  l: "#55d78c",
  k: "#101a25",
  w: "#dde8f1",
  s: "#96afbe",
  b: "#475673",
  e: "#91ff45",
  a: "#ffc35c",
  c: "#08734e",
};
const hood = [
  "...llllll...",
  "..lggggggg..",
  ".lggggggggg.",
  ".gggkkkkggg.",
  "lggksssskkcg",
  "ggkswwsssbkg",
  "ggkkeekkeekg",
  "cgkbsbwsbbkg",
  "cgksswwwsbkg",
  ".ckbskkksbk.",
  "..dkbsssbd..",
  "...dkkkkd...",
];
const armor = [
  "dassssad",
  "gswwsssg",
  "gcsssscg",
  "dgcccggd",
  "kkkaakkk",
  "dggggggd",
  "cggggggc",
];
let paint: (t: number, progress: number) => void = () => {};
try {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: false,
    canvas: document.querySelector("canvas")!,
  });
  renderer.setSize(116, 116, false);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-16, 16, 16, -16, 0.1, 160);
  camera.position.set(0, 16.5, 70);
  camera.lookAt(0, 11, 0);
  scene.add(new T.HemisphereLight(0xffffff, 0x9dc0ec, 1.9));
  const sun = new T.DirectionalLight(0xfff9da, 2.25);
  sun.position.set(3, 9, 6);
  scene.add(sun);
  const rim = new T.DirectionalLight(0x80ffac, 2);
  rim.position.set(-5, 2, -5);
  scene.add(rim);
  const figure = new T.Group();
  scene.add(figure);
  const cube = new T.BoxGeometry(1.005, 1.005, 1.005),
    mat = new T.MeshLambertMaterial();
  function part(
    pattern: string[],
    depth: number,
    x: number,
    y: number,
    z: number,
    back?: string,
  ) {
    const group = new T.Group();
    figure.add(group);
    group.position.set(x, y, z);
    const cells = new T.InstancedMesh(
      cube,
      mat,
      pattern.length * pattern[0].length * depth,
    );
    let n = 0;
    pattern.forEach((line, row) =>
      [...line].forEach((key, col) => {
        if (key === ".") return;
        for (let d = 0; d < depth; d++) {
          if (
            d > depth - 3 &&
            (row === 0 || col === 0 || col === line.length - 1)
          )
            continue;
          // Keep the visible shell, including the edges around the cutouts.
          if (d > 0 && d < depth - 3 &&
              pattern[row - 1]?.[col] && pattern[row + 1]?.[col] &&
              line[col - 1] && line[col + 1] &&
              ![pattern[row - 1][col], pattern[row + 1][col],
                line[col - 1], line[col + 1]].includes(".")) continue;
          const tint = d === 0 ? key : back || key;
          cells.setMatrixAt(
            n,
            new T.Matrix4().makeTranslation(
              col - (line.length - 1) / 2,
              -row - 0.5,
              (depth - 1) / 2 - d,
            ),
          );
          cells.setColorAt(
            n++,
            new T.Color(palette[tint]).multiplyScalar(
              d === 0 ? 1 : 1 - d * 0.043,
            ),
          );
        }
      }),
    );
    cells.count = n;
    group.add(cells);
    return group;
  }
  const head = part(hood, 9, 0, 24, 0, "g");
  part(armor, 5, 0, 13, 0, "c");
  const limbs = [-1, 1].map((sign) => ({
    sign,
    arm: part(
      ["sss", "wss", "bbb", "ccc", "ssb", "wws", "sbb"],
      3,
      sign * 5.2,
      12.5,
      0,
    ),
    leg: part(["bbb", "sss", "bbb", "sss", "kkk", "bbb"], 4, sign * 2, 6, 0),
  }));
  const cloak = Array.from({ length: 10 }, (_, i) =>
    part([i < 4 ? "dggccgcggd" : "dgccggccgcgd"], 1, 0, 12 - i, -3),
  );
  paint = (t, p) => {
    const step = t * 11,
      run = reduced || p >= 1 ? 0 : 1;
    figure.rotation.y = 0.23 + run * 0.6 + 0.07 * Math.cos(t * 3);
    figure.position.y = run * 0.64 * Math.abs(Math.sin(step));
    head.rotation.y = -0.22 + 0.07 * Math.sin(step * 0.5);
    head.rotation.z = 0.035 * Math.sin(step);
    for (const { sign, arm, leg } of limbs) {
      arm.rotation.x = sign * 0.85 * Math.sin(step) * run - 0.12;
      arm.rotation.z = sign * 0.13;
      leg.rotation.x = -sign * 0.83 * Math.sin(step) * run;
      leg.position.y = 6 + run * Math.max(0, sign * Math.cos(step)) * 0.6;
    }
    cloak.forEach((block, i) => {
      block.position.z =
        -3.1 - i * (0.1 + run * 0.53) + 0.37 * Math.sin(t * 6 - i * 0.6);
      block.rotation.z = 0.025 * i * Math.sin(t * 4 - i * 0.3);
    });
    renderer.render(scene, camera);
  };
  const dispose = () => {
    scene.traverse((m) => {
      if (m instanceof T.InstancedMesh) m.dispose();
    });
    cube.dispose();
    mat.dispose();
    renderer.dispose();
  };
  new MutationObserver((_, obs) => {
    if (!layer.isConnected) {
      dispose();
      obs.disconnect();
    }
  }).observe(document.body, { childList: true });
} catch {
  const fallback = document.createElement("canvas");
  fallback.width = 32;
  fallback.height = 32;
  runner.replaceChildren(fallback);
  const g = fallback.getContext("2d")!;
  paint = (t, p) => {
    g.clearRect(0, 0, 32, 32);
    const stride = p === 1 || reduced ? 0 : Math.round(Math.sin(t * 10) * 2);
    const draw = (rows: string[], x: number, y: number) =>
      rows.forEach((row, i) =>
        [...row].forEach((k, j) => {
          if (k !== ".") {
            g.fillStyle = palette[k];
            g.fillRect(x + j, y + i, 1, 1);
          }
        }),
      );
    draw(hood, 10, 4);
    draw(armor, 12, 16);
    for (const sign of [-1, 1]) {
      draw(
        ["sss", "bbb", "sss", "ggg", "bbb", "sss"],
        14 + sign * 5 - sign * stride,
        16,
      );
      draw(
        ["bbb", "sss", "bbb", "kkk", "sss"],
        14 + sign * 2 + sign * stride,
        23,
      );
    }
  };
}
let progress = 0,
  last = performance.now(),
  start = last;
const track = runner.parentElement!;
let span = track.clientWidth;
const resize = new ResizeObserver(() => { span = track.clientWidth; });
resize.observe(track);
const fill = document.getElementById("charge")!,
  value = document.getElementById("stage")!;
function frame(now: number) {
  if (!layer.isConnected || layer.classList.contains("away")) {
    resize.disconnect();
    return;
  }
  const goal = Number(layer.dataset.target || 0.18);
  progress = reduced
    ? goal
    : Math.min(goal, progress + Math.max(0, Math.min(64, now - last)) / 3150);
  last = now;
  // Ease the ends without changing the 18%, 54% and 82% readiness gates.
  const edge = 0.18;
  const ease = (x: number) => x * x * (2 - x);
  const position = reduced ? progress
    : progress < edge ? edge * ease(progress / edge)
    : progress > 1 - edge ? 1 - edge * ease((1 - progress) / edge)
    : progress;
  runner.style.transform = `translate3d(${span * position}px,0,0) translateX(-50%)`;
  fill.style.transform = `scaleX(${position})`;
  const label = Math.floor(position * 100) + "%";
  if (value.textContent !== label) value.textContent = label;
  paint(reduced ? 0 : (now - start) / 1000, progress);
  if (progress === 1) {
    resize.disconnect();
    layer.dispatchEvent(new Event("arrived"));
    return;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
