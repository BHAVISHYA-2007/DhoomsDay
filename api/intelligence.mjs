import { readFileSync } from "node:fs";

const model = JSON.parse(readFileSync(new URL("../ml/forest.json", import.meta.url), "utf8"));
const engine = "Isolation Forest + Z";
const signals = ["Traffic", "Connections/s", "Transfer volume", "Authentication failures",
  "CPU usage", "Access bursts", "Peer changes", "Behavior drift"];

function score(row) {
  const z = row.map((v, i) => (v - model.mean[i]) / model.std[i]);
  let depth = 0;
  for (const tree of model.trees) {
    let node = tree[0];
    while (node.length > 1) {
      const [feature, threshold, left, right] = node;
      node = tree[Math.fround(z[feature]) <= threshold ? left : right];
      depth++;
    }
    depth += node[0];
  }
  const abnormal = 2 ** (-depth / (model.trees.length * model.normalizer));
  const peak = Math.max(...z);
  const signal = signals[z.indexOf(peak)];
  return { score: Math.min(.99, peak * .065 + abnormal * .5), abnormal, signal, engine };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.json({engine, trees:model.trees.length,
    assistant: process.env.GEMINI_API_KEY ? "Gemini with local fallback" : "Model-based explanations"});
  if (req.method !== "POST") return res.status(405).end();
  const { rows, explain } = req.body || {};
  if (!Array.isArray(rows) || !rows.length || rows.length > 63 ||
      !rows.every(row => Array.isArray(row) && row.length === 8 &&
        row.every(v => Number.isFinite(v) && Math.abs(v) <= 1e9))) {
    return res.status(400).json({error:"Expected 1–63 rows of eight finite measurements."});
  }
  const results = rows.map(score);
  if (!explain) return res.json({results});
  const first = results[0];
  let insight = first.signal + " shows the largest increase. Isolation Forest anomaly score: " +
    first.abnormal.toFixed(3) + ". Combined score: " + first.score.toFixed(3) + ".";
  let provider = "Isolation Forest";
  // Only derived simulation facts are sent to the optional text model.
  if (process.env.GEMINI_API_KEY) {
    try {
      const name = encodeURIComponent(process.env.GEMINI_MODEL || "gemini-2.5-flash");
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + name + ":generateContent", {
        method: "POST", signal: AbortSignal.timeout(4500),
        headers: {"Content-Type":"application/json","x-goog-api-key":process.env.GEMINI_API_KEY},
        body: JSON.stringify({contents:[{parts:[{text:"Explain these simulated anomaly scores in two short sentences. Do not infer an attack or claim actions. "+insight}]}]})
      });
      if (response.ok) {
        const text = (await response.json()).candidates?.[0]?.content?.parts?.[0]?.text;
        if (text?.trim()) { insight = text.slice(0,650); provider = "Gemini"; }
      }
    } catch { /* preserve the numeric explanation */ }
  }
  return res.json({ results, insight, provider });
}
