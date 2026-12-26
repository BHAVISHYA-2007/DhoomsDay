import { useEffect, useRef } from "react";
import * as T from "three";
import { feature } from "topojson-client";
import land from "world-atlas/land-110m.json";
import { uid } from "./model";
const positions = [
  [18, 30],
  [82, 23],
  [67, 49],
  [16, 65],
  [74, 81],
  [39, 80],
  [45, 29],
];
const colors = ["#33dea5", "#ff943c", "#ff5258", "#b682ff"];
function earthTexture() {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#071324";
  g.fillRect(0, 0, 2048, 1024);
  const polygon: any = feature(land as any, land.objects.land as any);
  g.fillStyle = "#245279";
  g.strokeStyle = "#62bce7";
  g.lineWidth = 1.4;
  for (const poly of polygon.features[0].geometry.coordinates) {
    g.beginPath();
    for (const ring of poly)
      ring.forEach(([x, y]: number[], i: number) =>
        g[i ? "lineTo" : "moveTo"](
          ((x + 180) * 2048) / 360,
          ((90 - y) * 1024) / 180,
        ),
      );
    g.fill("evenodd");
    g.stroke();
  }
  const pixels = g.getImageData(0, 0, c.width, c.height).data;
  g.fillStyle = "#6ccdff";
  for (let x = 1; x < 2048; x += 5)
    for (let y = 1; y < 1024; y += 5) {
      if (pixels[(y * c.width + x) * 4] > 20) {
        g.globalAlpha = Math.random();
        g.fillRect(x, y, 2.6, 2.6);
      }
    }
  g.globalAlpha = 1;
  g.strokeStyle = "#519bd44a";
  g.lineWidth = 1;
  for (let i = 0; i < 24; i++)
    g.strokeRect((i * 2048) / 24, 0, 2048 / 24, 1024);
  for (let i = 0; i < 12; i++)
    g.strokeRect(0, (i * 1024) / 12, 2048, 1024 / 12);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
let tex: T.CanvasTexture;
export default function Globe({
  bad,
  on,
}: {
  bad: number[];
  on?: (n: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let r: T.WebGLRenderer;
    try {
      r = new T.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      tex ??= earthTexture();
      const canvas = document.createElement("canvas");
      canvas.width = 900;
      canvas.height = 450;
      canvas
        .getContext("2d", { willReadFrequently: true })!
        .drawImage(tex.image as HTMLCanvasElement, 0, 0, 900, 450);
      canvas.style.cssText =
        "width:100%;height:100%;opacity:.75;mask-image:radial-gradient(ellipse,black 40%,transparent 77%)";
      el.appendChild(canvas);
      return () => canvas.remove();
    }
    el.appendChild(r.domElement);
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(42, 1, 0.1, 100);
    cam.position.z = 3.16;
    tex ??= earthTexture();
    const geo = new T.SphereGeometry(1, 96, 64),
      mat = new T.MeshBasicMaterial({ map: tex });
    const ball = new T.Mesh(geo, mat);
    scene.add(ball);
    const glow = new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader:
        "varying float v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}",
      fragmentShader:
        "varying float v;void main(){gl_FragColor=vec4(.14,.62,1.,pow(v,2.4));}",
    });
    ball.add(new T.Mesh(geo, glow));
    const ob = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = el;
      if (h) {
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
        r.setSize(w, h);
      }
    });
    ob.observe(el);
    r.setAnimationLoop((t) => {
      ball.rotation.set(0.29, -2.2 + t * 0.000023, -0.15);
      r.render(scene, cam);
    });
    return () => {
      ob.disconnect();
      r.setAnimationLoop(null);
      el.replaceChildren();
      r.dispose();
      geo.dispose();
      mat.dispose();
      glow.dispose();
    };
  }, []);
  const color = (i: number) =>
    colors[bad[i] > 1 ? 2 : bad[i] ? (i === 4 ? 3 : 1) : 0];
  return (
    <div className="space">
      <div className="orb" ref={ref} />
      <svg viewBox="0 0 1000 500" preserveAspectRatio="none" className="arcs">
        {positions.map(([x, y], i) => {
          const [a, b] = positions[[6, 2, 6, 6, 2, 3, 1][i]];
          const d =
            "M" +
            x * 10 +
            " " +
            y * 5 +
            " Q" +
            (a + x) * 5 +
            " " +
            ((b + y) * 2.5 - 110) +
            " " +
            a * 10 +
            " " +
            b * 5;
          return (
            <g key={i} stroke={color(i)} fill="none">
              <path d={d} opacity=".6" strokeWidth="1.5" />
              <path d={d} strokeWidth="3" strokeDasharray="10 600">
                <animate
                  attributeName="stroke-dashoffset"
                  from="610"
                  to="0"
                  dur="3s"
                  repeatCount="indefinite"
                />
              </path>
            </g>
          );
        })}
      </svg>
      {positions.map(([x, y], i) => (
        <button
          key={i}
          disabled={!on}
          className="marker"
          style={{ left: x + "%", top: y + "%", color: color(i) }}
          onClick={() => on?.(i)}
        >
          <i />
          {uid(i)}
        </button>
      ))}
    </div>
  );
}
