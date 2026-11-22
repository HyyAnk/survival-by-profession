// H2-E032 engine pass 2 (2026-11-09) — camera-feed tiles that show REAL nested stage scenes (tablet_ui / screen app "cams").
// A feed `{ label, shot: "<shot id>" }` reuses another shot's stage: the engine only sees `scene`, so the build tools resolve it here
// (h2/merge.mjs → shots.json, preview.mjs, build.mjs): the referenced shot's stage (shots.json or any h2/parts/p*.json) is copied
// into `scene` and its length into `dur` (the feed plays it on the tablet shot's clock, + `offset`). Also lists the plates the
// nested scenes need, so the builders place them next to the shot plates. Guide: pipeline/h2/guide/set-pieces.md "Real scenes".
import fs from "node:fs";
import path from "node:path";

const isCams = (o) => o && (o.type === "tablet_ui" || o.type === "screen") && (o.app || (o.type === "tablet_ui" ? "cams" : null)) === "cams" && Array.isArray(o.feeds);

// every stage shot of the episode by id: shots.json first, then the part files (a part file wins: it is the newer plan)
export function stageIndex(dir) {
  const idx = {};
  try { for (const s of JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8")).shots || []) if (s.stage) idx[s.id] = { stage: s.stage, dur: Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4 }; } catch { /* no plan yet */ }
  const pd = path.join(dir, "h2", "parts");
  let durs = {};
  try { durs = Object.fromEntries((JSON.parse(fs.readFileSync(path.join(dir, "shots.json"), "utf8")).shots || []).map((s) => [s.id, Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4])); } catch { /* none */ }
  if (fs.existsSync(pd)) for (const f of fs.readdirSync(pd).filter((x) => /^p\d+\.json$/.test(x)).sort()) {
    try { for (const s of JSON.parse(fs.readFileSync(path.join(pd, f), "utf8")).shots || []) if (s.stage && s.id) idx[s.id] = { stage: s.stage, dur: durs[s.id] ?? (Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4) }; } catch { /* a broken part file is validate's job */ }
  }
  return idx;
}

// resolve `shot` feeds in one stage (in place on a copy). Returns { stage, problems: [text] }.
export function resolveFeeds(stage, idx, selfId) {
  const problems = [];
  if (!stage || !Array.isArray(stage.objects) || !stage.objects.some(isCams)) return { stage, problems };
  const out = { ...stage, objects: stage.objects.map((o) => {
    if (!isCams(o)) return o;
    return { ...o, feeds: o.feeds.map((f, i) => {
      if (!f || typeof f !== "object" || !f.shot || f.scene) return f;
      const ref = idx[f.shot];
      if (!ref) { problems.push(`feed ${i}: shot "${f.shot}" not found (shows static)`); return f; }
      if (f.shot === selfId) { problems.push(`feed ${i}: a feed cannot show its own shot`); return f; }
      // the nested scene itself never carries tablets (a camera grid inside a camera grid): drop them
      const st = { ...ref.stage, objects: (ref.stage.objects || []).filter((x) => !isCams(x) && x.type !== "cctv") };
      return { ...f, scene: st, dur: f.dur ?? ref.dur };
    }) };
  }) };
  return { stage: out, problems };
}

// the plates every nested scene of a stage needs
export function feedPlates(stage) {
  const out = new Set();
  for (const o of (stage && stage.objects) || []) if (isCams(o)) for (const f of o.feeds) if (f && typeof f === "object" && f.scene && f.scene.plate) out.add(f.scene.plate);
  return [...out];
}
