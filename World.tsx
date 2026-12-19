import { memo, useEffect, useRef } from "react";
const colors = [
  [50, 158, 255],
  [162, 84, 255],
  [244, 154, 70],
  [44, 214, 160],
  [108, 216, 248],
  [215, 108, 217],
  [251, 76, 92],
];
const cache = new Map<number, string>();
function texture(id: number) {
  if (cache.has(id)) return cache.get(id)!;
  const image = document.createElement("canvas");
  image.width = image.height = 192;
  const g = image.getContext("2d")!,
    data = g.createImageData(192, 192);
  let seed = 53 + id * 13;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const field = Float32Array.from({ length: 65536 }, random);
  function noise(x: number, y: number) {
    const ix = Math.floor(x),
      iy = Math.floor(y);
    let a = x - ix,
      b = y - iy;
    a *= a * (3 - 2 * a);
    b *= b * (3 - 2 * b);
    const at = (i: number, j: number) =>
      field[((iy + j) & 255) * 256 + ((ix + i) & 255)];
    return (
      (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) +
      (at(0, 1) * (1 - a) + at(1, 1) * a) * b
    );
  }
  function cloud(x: number, y: number) {
    let sum = 0,
      f = 0.5;
    for (let k = 0; k < 7; k++) {
      sum += noise(x, y) * f;
      f *= 0.52;
      x *= 2.06;
      y *= 2.06;
    }
    return sum;
  }
  for (let i = 0; i < 192 * 192; i++) {
    const x = ((i % 192) - 95.5) / 96,
      y = (Math.floor(i / 192) - 95.5) / 96,
      z = Math.sqrt(1 - x * x - y * y);
    if (!z) continue;
    const u = Math.atan2(x, z) * 2 + 7,
      v = Math.asin(y) * 2 + u * 0.32;
    const n = cloud(u * 1.8 + id, v * 2),
      m = cloud(u + n * 2, v * 6 + 4 * n);
    let t = 0.42 + 0.85 * m,
      white = 0;
    if ([1, 2, 5].includes(id)) {
      t += 0.18 * Math.sin(v * 19 + n * 4) + 0.12 * Math.sin(v * 44 + n * 7);
      white = Math.max(0, m - 0.52);
    } else {
      t += 0.22 * Math.sin(n * 18);
      white = Math.max(0, cloud(u * 3 + m * 3, v * 4 + n) - 0.47) * 1.8;
    }
    const day = Math.max(0, -0.54 * x - 0.56 * y + 0.6 * z),
      light = 0.14 + 0.96 * Math.pow(day, 0.68);
    const rim = Math.pow(1 - z, 2.3);
    for (let k = 0; k < 3; k++) {
      const c = colors[id][k];
      data.data[i * 4 + k] =
        (c * t * (1 - white) + white * 255) * light +
        rim * (c * 0.74 + 55) +
        Math.pow(day, 6) * 59 +
        random() * 6;
    }
    data.data[i * 4 + 3] = 255;
  }
  g.putImageData(data, 0, 0);
  const src = image.toDataURL();
  cache.set(id, src);
  return src;
}
export default memo(function World({ id }: { id: number }) {
  const el = useRef<HTMLImageElement>(null);
  useEffect(() => {
    el.current!.src = texture(id);
  }, [id]);
  return (
    <div
      className={"planet planet" + id}
      style={{ color: "rgb(" + colors[id].join(",") + ")" }}
      aria-hidden
    >
      <img ref={el} alt="" />
      {[1, 2, 5].includes(id) && <div />}
    </div>
  );
});
