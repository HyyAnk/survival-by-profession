// H2 — quick visual check of stage shots without building the episode.
//   node pipeline/h2/preview.mjs <episode dir> --shots sh_a,sh_b [--file h2/parts/p03.json] [--tag p03] [--at 0.15,0.5,0.9]
//   --times sh_a@1.84,sh_a@2.0,sh_b@0.5 : exact frames instead of --at (seconds inside the named shot) — a blow's contact frame, a release
// Shots come from --file (a part file: { shots: [...] }) or from shots.json; timings from shots.json.
// BUILD VIEW (2026-12-04): a --file in h2/parts/ (pNN.json, _fight_*.json, a fix fragment) is drawn as h2-merge will build it — fused
// Master Takes as one clip (tags "take k/n"), carried shots opening on the previous shot's last frame. --raw = each shot as written.
// --cards: also draw each shot's day card (shots.json day_card) — e.g. the cold open's "N DAYS EARLIER" join (H2-E037 pass D2).
// Writes <ep>/h2/preview/<tag>/ and snapshots each shot at the given fractions → prints the contact sheet path.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { CHANNEL_DIR, readJson, ensureDir, parseArgs, log, HF_SNAP } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";
import { stageIndex, resolveFeeds, feedPlates } from "./feeds.mjs"; // H2-E032 engine pass 2
import { SEGMENT_CSS, seriesOpenCard, dayCard } from "../lib/overlays.mjs"; // H2-E033 engine pass R: the sequel opening card
import { seriesOf, prevFileCard, seriesOpenTimes } from "../lib/sequel.mjs";
import { castHasInjury, dayOfBar } from "./injury-lib.mjs"; // injury pass (motion 47)
import { pushTwins } from "./push-lib.mjs"; // crowd-push pass (motion 48)
import { loadConfig } from "../lib/common.mjs";
import { expandTakes, collapseTakes } from "./takes.mjs";
import { checkPlan } from "./pop-lib.mjs"; // build view: the plan as h2-merge makes it (fuse + carry), in memory

const args = parseArgs();
const dir = path.resolve(args._[0]);
const ep = readJson(path.join(dir, "episode.json"));
const plan = readJson(path.join(dir, "shots.json"));
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
let shots = [];
// build view (2026-12-04, default with --file): the shots are drawn the way h2-merge builds them — the part files' CURRENT stages over
// shots.json, a fragment (_fight_*.json, fix files) laid on last, then the Master Take compiler (cast.json `fuse_takes`) and the carry pass
// (pop-lib checkPlan, in memory; nothing is written). A fused take is ONE continuous clip as build.mjs mounts it, its shots tagged in turn.
// Before, --file drew each shot on its own, so agents fixed a fragment that looked clean and H2-E041 then needed 5 look-fix rounds after
// the merge. Only for a file in h2/parts/ (pNN.json, _fight_*.json, fix fragments): an engine demo (h2/_demo/…) stays as written.
// --raw = the old per-shot view of the file as written; --build = the build view for a file elsewhere.
const buildView = !!args.file && !args.raw && (args.build || path.dirname(path.resolve(dir, String(args.file))) === path.join(dir, "h2", "parts"));
if (buildView) {
  const fileAbs = path.resolve(dir, args.file), doc = readJson(fileAbs);
  const fileShots = expandTakes(Array.isArray(doc) ? doc : doc.shots || [], byId);
  const inParts = path.dirname(fileAbs) === path.join(dir, "h2", "parts") && /^p\d+\.json$/.test(path.basename(fileAbs));
  const pick = args.shots ? new Set(String(args.shots).split(",")) : null;
  const want = new Set(fileShots.map((s) => s.id).filter((id) => !pick || pick.has(id)));
  const B = await checkPlan(dir, { scope: [...want], ...(inParts ? {} : { frag: { file: args.file, doc: Array.isArray(doc) ? { shots: doc } : doc } }) });
  const bById = Object.fromEntries(B.shots.map((s) => [s.id, s]));
  const masters = new Set([...want].map((id) => bById[id]?.stage?.take?.master).filter(Boolean));
  const sel = B.shots.filter((s) => want.has(s.id) || (s.stage && s.stage.take && masters.has(s.stage.take.master)));
  shots = collapseTakes(sel).filter((s) => s.stage || s.layout === "series_open");
  for (const s of fileShots) if (want.has(s.id) && !bById[s.id] && (s.stage || s.layout === "series_open")) shots.push(s); // not in shots.json yet
  for (const s of shots) if (s.takeShots) s.takeShots = s.takeShots.map((x) => ({ ...x, want: want.has(x.id) }));
  const nTake = shots.filter((s) => s.takeShots && s.takeShots.length > 1).length, nCarry = sel.filter((s) => s.stage && s.stage.carry).length;
  log(`build view: ${want.size} shot(s) of ${args.file}${nTake ? `, ${nTake} fused take(s) drawn as one clip` : ""}${nCarry ? `, ${nCarry} carried` : ""} (--raw = as written)`);
} else if (args.file) {
  const part = readJson(path.resolve(dir, args.file));
  shots = expandTakes(part.shots, byId).filter((s) => s.stage || s.layout === "series_open").map((s) => ({ ...byId[s.id], ...s })); // H2-E033 R + Master Take
}
if (args.shots && !buildView) {
  const want = String(args.shots).split(",");
  shots = want.map((id) => shots.find((s) => s.id === id) || byId[id]).filter((s) => s && (s.stage || s.layout === "series_open"));
}
if (!shots.length) { console.error("no stage shots to preview"); process.exit(1); }
// injury pass (motion 47, guide/injuries.md): a part-file shot carries no stage.day (h2-merge writes it) — give it its scene's day so
// the cast's injuries (from / heal days) show in the preview as they will in the build
{ const c47 = readJson(path.join(dir, "h2", "cast.json"), { characters: {} });
  if (castHasInjury(c47)) shots = shots.map((s) => { if (!s.stage || s.stage.day != null) return s; const d = dayOfBar(s.bar || ((plan.scenes || {})[s.scene] || {}).bar); return d == null ? s : { ...s, stage: { ...s.stage, day: d } }; }); }
// H2-E032 engine pass 2: camera feeds `{ shot: "<id>" }` → that shot's stage (the episode's shots / part files, and this --file's own)
{ const idx = stageIndex(dir);
  if (args.file) for (const s of readJson(path.resolve(dir, args.file)).shots || []) if (s.stage && s.id) idx[s.id] = { stage: s.stage, dur: Math.max(0.5, ((byId[s.id] || s).end ?? 0) - ((byId[s.id] || s).start ?? 0)) || 4 };
  shots = shots.map((s) => { if (!s.stage) return s; const r = resolveFeeds(s.stage, idx, s.id); for (const q of r.problems) console.warn(`  ! ${s.id}: ${q}`); return r.stage === s.stage ? s : { ...s, stage: r.stage }; }); }
const tag = String(args.tag || "quick");
const P = ensureDir(path.join(dir, "h2", "preview", tag));
ensureDir(path.join(P, "assets", "plates"));
for (const f of ["rig.js", "stage.js"]) fs.copyFileSync(path.join(CHANNEL_DIR, "h2", f), path.join(P, "assets", f));
const gsapLocal = path.join(CHANNEL_DIR, "vendor", "gsap.min.js");
const GSAP_SRC = fs.existsSync(gsapLocal) ? (fs.copyFileSync(gsapLocal, path.join(P, "assets", "gsap.min.js")), "assets/gsap.min.js") : "https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js";
const data = {
  cast: readJson(path.join(dir, "h2", "cast.json")),
  world: readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${ep.front.world.id}.json`)),
  plates: loadPlatesMeta(dir, { depth: true }), // motion 28: depth maps for plate parallax (used only by motion-28 shots)
  env: readJson(path.join(dir, "h2", "env.json"), null),
};
data.plateUrl = "assets/plates/{id}.jpg";
data.insertUrl = "assets/inserts/{id}.jpg";
{ const ins = path.join(dir, "h2", "inserts"); if (fs.existsSync(ins)) { ensureDir(path.join(P, "assets", "inserts")); for (const f of fs.readdirSync(ins)) fs.copyFileSync(path.join(ins, f), path.join(P, "assets", "inserts", f)); } }
fs.writeFileSync(path.join(P, "assets", "data.js"), `window.H2_DATA = ${JSON.stringify(data)};\n`);
// owner 2026-11-01 (framing): a plate with a painted margin (plates_meta.ext = [l, t, r, b]) is drawn from h2/plates/<id>__ext.jpg
const plateTag = (id) => plateTag0(id) + kmapTag(id);
// motion 28 plate parallax: the plate's depth map as a static (invisible) img the renderer waits for; the engine reads it
const kmapTag = (id) => { const km = path.join(dir, "h2", "plates", `${id}__kmap.png`); if (!(data.plates[id] || {}).depth || !fs.existsSync(km)) return ""; fs.copyFileSync(km, path.join(P, "assets", "plates", `${id}__kmap.png`)); return `<img class="h2kmap" src="assets/plates/${id}__kmap.png" alt="" style="position:absolute;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none">`; };
const plateTag0 = (id) => {
  const m = (data.plates[id] || {}).ext, ext = path.join(dir, "h2", "plates", `${id}__ext.jpg`);
  const e = Array.isArray(m) ? m : [m, m, m, m];
  if (!(Math.max(...e) > 0) || !fs.existsSync(ext)) return `<img class="h2plate" src="assets/plates/${id}.jpg" alt="">`;
  fs.copyFileSync(ext, path.join(P, "assets", "plates", `${id}__ext.jpg`));
  return `<img class="h2plate" src="assets/plates/${id}__ext.jpg" alt="" style="left:${(-7.5 - 1935 * e[0]).toFixed(2)}px;top:${(-1080 * e[1]).toFixed(2)}px;width:${(1935 * (1 + e[0] + e[2])).toFixed(2)}px;height:${(1080 * (1 + e[1] + e[3])).toFixed(2)}px">`;
};
// H2-E033 engine pass R: a series_open shot → the previous episode's case file reopened (images: its portrait / polaroids; the dive still =
// the shot's `dive_still` (path from the episode dir) or images/<id>__dive.jpg; the stamp bars = channel/style/ending/<W##>/stamp_x1/2.png)
function seriesOpenPreview(s, t0, dur) {
  const ser = seriesOf(ep);
  if (!ser) throw new Error(`${s.id}: series_open needs a sequel (episode.json → story.series.prev)`);
  const PC = prevFileCard(ser.prev, loadConfig().edit?.end_fade_s ?? 3.4);
  const cp = (src, name) => { if (!src || !fs.existsSync(src)) return ""; ensureDir(path.join(P, "assets", "so")); fs.copyFileSync(src, path.join(P, "assets", "so", name)); return `assets/so/${name}`; };
  const W = path.join(CHANNEL_DIR, "style", "ending", PC.world);
  const kit = Object.fromEntries(["desk", "inside", "stamp", "cover"].map((k) => [k, cp(path.join(W, `${k}.${k === "stamp" || k === "cover" ? "png" : "jpg"}`), `${k}.${k === "stamp" || k === "cover" ? "png" : "jpg"}`)]));
  const dv = s.dive_still ? path.resolve(dir, s.dive_still) : path.join(dir, "images", `${s.id}__dive.jpg`);
  const prev = { ...PC, kit, portrait: cp(PC.portrait, "portrait.jpg"), photos: PC.photos.map((p, k) => cp(p, `pol${k}.jpg`)) };
  const times = seriesOpenTimes(dur, s.type_at, s.series_open || {});
  return seriesOpenCard(`so-${s.id.replace(/_/g, "-")}`, prev, t0, dur, { times, x1: cp(path.join(W, "stamp_x1.png"), "x1.png"), x2: cp(path.join(W, "stamp_x2.png"), "x2.png"), dive: cp(dv, "dive.jpg"), tag: (s.series_open || {}).tag });
}
let t = 0;
const list = [], html = [], cardJs = [], tagJs = [], t0Of = {};
let at = [];
const fr = String(args.at || "0.15,0.5,0.9").split(",").map(Number);
for (const s of shots) {
  const dur = Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4;
  t0Of[s.id] = [t, dur];
  const TK = s.takeShots && s.takeShots.length > 1 ? s.takeShots : null; // build view: a fused take, one clip
  if (TK) for (const x of TK) t0Of[x.id] = [t + x.off, Math.max(0.2, (x.end ?? 0) - (x.start ?? 0))];
  if (s.layout === "series_open") { // H2-E033 engine pass R: the sequel opening card (docs/series-sequel.md), as build.mjs draws it
    const o = seriesOpenPreview(s, t, dur);
    html.push(o.html); cardJs.push(o.js);
    for (const f of fr) at.push((t + dur * f).toFixed(2));
    t += dur;
    continue;
  }
  const plate = s.stage.plate;
  const src = path.join(dir, "h2", "plates", `${plate}.jpg`);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(P, "assets", "plates", `${plate}.jpg`));
  const iron = path.join(dir, "h2", "plates", `${plate}__iron.png`); // H2-E015 see-through gate leaves
  if (fs.existsSync(iron)) fs.copyFileSync(iron, path.join(P, "assets", "plates", `${plate}__iron.png`));
  for (const o of s.stage.objects || []) if (o.type === "hinge" && o.interior && o.interior.plate) { const ip = path.join(dir, "h2", "plates", `${o.interior.plate}.jpg`); if (fs.existsSync(ip)) fs.copyFileSync(ip, path.join(P, "assets", "plates", `${o.interior.plate}.jpg`)); } // H2-E037 pass C: hinge `interior.plate`
  for (const o of s.stage.objects || []) if (o.type === "drag_chain" && o.cover) { const C = typeof o.cover === "string" ? { heap: o.cover } : o.cover, h = C.heap ? (((data.plates[s.stage.plate] || {}).kit || {}).heaps || {})[C.heap] : null, tp = C.plate || (h && h.cover), ip = tp && path.join(dir, "h2", "plates", `${tp}.jpg`); if (ip && fs.existsSync(ip)) fs.copyFileSync(ip, path.join(P, "assets", "plates", `${tp}.jpg`)); } // H2-E043 pass C: drag_chain `cover` (a heap-free twin)
  for (const o of s.stage.objects || []) if (o.type === "plate_tip" || o.type === "plate_piece") for (const tp of [o.plate, o.cover, o.land]) { const ip = tp && path.join(dir, "h2", "plates", `${tp}.jpg`); if (ip && fs.existsSync(ip)) fs.copyFileSync(ip, path.join(P, "assets", "plates", `${tp}.jpg`)); } // H2-E039 pass C: painted falls ship their source + clean twin
  for (const o of s.stage.objects || []) for (const tp of [o.type === "bigjet" && o.art ? o.art.plate : null, o.type === "fence_burst" || o.type === "evac_slide" ? o.cover : null]) { const ip = tp && path.join(dir, "h2", "plates", `${tp}.jpg`); if (ip && fs.existsSync(ip)) fs.copyFileSync(ip, path.join(P, "assets", "plates", `${tp}.jpg`)); } // H2-E041 pass B: the painted jet (bigjet `art.plate`), a fence_burst's broken twin
  for (const o of s.stage.objects || []) if (o.type === "suspension_bridge" && o.cover) { const tp = typeof o.cover === "string" ? o.cover : o.cover.plate, ip = tp && path.join(dir, "h2", "plates", `${tp}.jpg`); if (ip && fs.existsSync(ip)) fs.copyFileSync(ip, path.join(P, "assets", "plates", `${tp}.jpg`)); } // H2-E045 pass B: the bridge's empty-gorge twin
  for (const o of s.stage.objects || []) if (o.type === "church_bell") for (const tp of [o.cover && !Array.isArray(o.cover) ? (typeof o.cover === "string" ? o.cover : o.cover.plate) : null, o.art && o.art.plate]) { const ip = tp && path.join(dir, "h2", "plates", `${tp}.jpg`); if (ip && fs.existsSync(ip)) fs.copyFileSync(ip, path.join(P, "assets", "plates", `${tp}.jpg`)); } // H2-E045 pass D: the bell's twin / art plate
  for (const o of s.stage.objects || []) for (const v of [o.type === "roof_fold" || o.type === "bunk_gate" ? o.cover : null, o.type === "roof_fold" ? o.settle : null, o.type === "trench_fire" ? o.twin : null, o.type === "brick_breach" ? o.holePlate : null]) { const tp = v && (typeof v === "string" ? v : v.plate), ip = tp && path.join(dir, "h2", "plates", `${tp}.jpg`); if (ip && fs.existsSync(ip)) fs.copyFileSync(ip, path.join(P, "assets", "plates", `${tp}.jpg`)); } // H2-E044 pass B: set-piece twins
  for (const tp of pushTwins(s.stage, data.plates)) { const ip = path.join(dir, "h2", "plates", `${tp}.jpg`); if (fs.existsSync(ip)) fs.copyFileSync(ip, path.join(P, "assets", "plates", `${tp}.jpg`)); } // crowd-push pass: a painted pushable's twin (the gap it leaves)
  for (const o of s.stage.objects || []) if (o.insidePlate) { const ip = path.join(dir, "h2", "plates", `${o.insidePlate}.jpg`); if (fs.existsSync(ip)) fs.copyFileSync(ip, path.join(P, "assets", "plates", `${o.insidePlate}.jpg`)); }
  for (const o of s.stage.objects || []) if (o.type === "hinge" && o.twin) { const tp = typeof o.twin === "string" ? o.twin : o.twin.plate, ip = tp && path.join(dir, "h2", "plates", `${tp}.jpg`); if (ip && fs.existsSync(ip)) fs.copyFileSync(ip, path.join(P, "assets", "plates", `${tp}.jpg`)); const ir = tp && path.join(dir, "h2", "plates", `${tp}__iron.png`); if (ir && fs.existsSync(ir)) fs.copyFileSync(ir, path.join(P, "assets", "plates", `${tp}__iron.png`)); } // H2-E033 pass 2C: hinge `twin` ships its twin plate (+ __iron.png)
  for (const o0 of [...(s.stage.objects || []).filter((x) => x.type === "plate_fade" || x.type === "cabin_lights" || x.reveal_plate), ...Object.values((s.stage.timelapse && s.stage.timelapse.plates) || {}).filter(Boolean).map((id) => ({ type: "plate_fade", plate: id }))]) { /* timelapse: its light variants ship too (2026-11-28) */ const o = { plate: (o0.type === "plate_fade" || o0.type === "cabin_lights") ? o0.plate : o0.reveal_plate }; const fs3 = path.join(dir, "h2", "plates", `${o.plate}.jpg`); if (fs.existsSync(fs3)) fs.copyFileSync(fs3, path.join(P, "assets", "plates", `${o.plate}.jpg`)); const fx3 = path.join(dir, "h2", "plates", `${o.plate}__ext.jpg`); if (fs.existsSync(fx3)) fs.copyFileSync(fx3, path.join(P, "assets", "plates", `${o.plate}__ext.jpg`)); } // rack_fold reveal_plate ships its twin too (2026-11-10); H2-E034 B2: + the twin's painted margin
  for (const f of s.stage.flash || []) { const fs2 = path.join(dir, "h2", "plates", `${f.plate}.jpg`); if (fs.existsSync(fs2)) fs.copyFileSync(fs2, path.join(P, "assets", "plates", `${f.plate}.jpg`)); }
  for (const fp of feedPlates(s.stage)) for (const sfx of ["", "__ext"]) { const q = path.join(dir, "h2", "plates", `${fp}${sfx}.jpg`); if (fs.existsSync(q)) fs.copyFileSync(q, path.join(P, "assets", "plates", `${fp}${sfx}.jpg`)); } // H2-E032 engine pass 2: the camera-feed scenes' plates
  const sid = "p-" + s.id.replace(/_/g, "-");
  html.push(`<div id="${sid}" class="clip shot h2shot" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="0"><div class="h2cam">${plateTag(plate)}<div class="h2tint"></div><svg class="h2svg" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg"></svg></div><div class="h2flash"></div>${(s.stage.flash || []).map((f, k) => `<div class="h2flashwrap" data-k="${k}" style="position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden;opacity:0;${f.look === "memory" ? "filter:sepia(0.62) saturate(0.55) contrast(0.94) brightness(1.06);" : ""}"><img class="h2flashplate" src="assets/plates/${f.plate}.jpg" alt="" data-layout-allow-overflow style="position:absolute;left:-7.5px;top:0;width:1935px;height:1080px;transform-origin:0 0">${f.look === "memory" ? `<div style="position:absolute;inset:0;box-shadow:inset 0 0 260px 90px rgba(40,24,8,0.78), inset 0 0 0 14px rgba(239,230,210,0.85)"></div>` : ""}</div>`).join("")}${args.notag ? "" : TK ? TK.map((x, k) => `<div class="tag" id="${sid}-tg${k}" style="opacity:0">${x.id} · ${t0Of[x.id][1].toFixed(1)}s · take ${k + 1}/${TK.length}</div>`).join("") : `<div class="tag">${s.id} · ${dur.toFixed(1)}s</div>`}</div>`);
  if (TK && !args.notag) TK.forEach((x, k) => tagJs.push(`tl.set("#${sid}-tg${k}", { opacity: 1 }, ${t0Of[x.id][0].toFixed(3)}); tl.set("#${sid}-tg${k}", { opacity: 0 }, ${(t0Of[x.id][0] + t0Of[x.id][1]).toFixed(3)});`));
  list.push({ sel: `#${sid}`, t0: +t.toFixed(3), dur: +dur.toFixed(3), g0: +(s.start ?? 0).toFixed(3), shot: { id: s.id, stage: s.stage } });
  // --cards (H2-E037 pass D2, 2026-11-30): draw a shot's day card over it as build.mjs does (the "N DAYS EARLIER" card after a cold open —
  // on white after a flash exit), to check a cold open's join; off by default (a card hides the shot's first seconds)
  if (args.cards && s.day_card) {
    const fl = shots.map((q) => q.stage && q.stage.look === "cold_open" && q.stage.cold && typeof q.stage.cold === "object" ? q.stage : null).find((st) => st && (st.cold.flash || (st.cold.out && st.cold.out.flash)));
    const kickEarlier = s.day_card.earlier ? (s.day_card.card || ep.front?.cold_open?.card || s.day_card.earlier) : null;
    const o = dayCard(`${sid}-day`, s.day_card.day, t, Math.min(dur, (s.day_card.dur ?? 1.1) + 0.2), null, kickEarlier, s.day_card.earlier && fl ? { flash: true, aspect: fl.cold.aspect, dissolve: (fl.cold.flash || fl.cold.out.flash).dissolve } : null);
    html.push(o.html); cardJs.push(o.js);
  }
  if (TK) { for (const x of TK) if (x.want !== false) for (const f of fr) at.push((t0Of[x.id][0] + t0Of[x.id][1] * f).toFixed(2)); }
  else for (const f of fr) at.push((t + dur * f).toFixed(2));
  t += dur;
}
fs.writeFileSync(path.join(P, "hyperframes.json"), JSON.stringify({ paths: { assets: "assets" } }));
fs.writeFileSync(path.join(P, "package.json"), JSON.stringify({ name: "h2-preview", private: true, type: "module" }));
fs.writeFileSync(path.join(P, "index.html"), `<!doctype html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1920, height=1080" /><title>H2 Preview</title>
<script src="${GSAP_SRC}"></script>
<script src="assets/rig.js"></script><script src="assets/stage.js"></script><script src="assets/data.js"></script>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; } html, body { width: 1920px; height: 1080px; overflow: hidden; background: #000; }
#main { position: relative; width: 100%; height: 100%; overflow: hidden; }
.shot { position: absolute; inset: 0; overflow: hidden; background: #000; }
.h2shot .h2cam { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0; }
.h2shot .h2plate { position: absolute; left: -7.5px; top: 0; width: 1935px; height: 1080px; }
.h2shot .h2tint { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; opacity: 0; }
.h2shot .h2svg { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; overflow: visible; }
.h2shot .h2flash { position: absolute; inset: 0; opacity: 0; }
.tag { position: absolute; left: 16px; bottom: 12px; font: 700 26px monospace; color: #fff; background: rgba(0,0,0,.55); padding: 4px 10px; }
${cardJs.length ? SEGMENT_CSS.replace(/#root/g, "#main") : ""}
</style></head><body>
<div id="main" data-composition-id="main" data-start="0" data-duration="${t.toFixed(3)}" data-width="1920" data-height="1080" data-fps="30">
${html.join("\n")}
</div>
<script>
const tl = gsap.timeline({ paused: true });
${list.length ? `H2Stage.segment(tl, "#main", ${JSON.stringify(list)});` : ""}
${cardJs.join(String.fromCharCode(10))}
${tagJs.join(String.fromCharCode(10))}
window.__timelines["main"] = tl;
</script></body></html>
`);
if (args.times) { // exact frames: "<shot id>@<seconds in that shot>"
  at = String(args.times).split(",").map((q) => { const i = q.lastIndexOf("@"), id = q.slice(0, i), z = t0Of[id]; if (i < 0 || !z) { console.error(`--times: unknown shot in "${q}"`); process.exit(1); } return (z[0] + Math.max(0, Math.min(z[1] - 0.01, +q.slice(i + 1)))).toFixed(3); });
}
const outRel = "snaps";
// token pass 3 (2026-12-01): clear the last run's frames + sheets first — a shorter re-run used to leave stale contact-sheet-N.jpg
// files behind that agents then opened as if they were new
{ const sd = path.join(P, outRel); if (fs.existsSync(sd)) for (const f of fs.readdirSync(sd)) if (/^(frame-.*\.png|contact-sheet.*\.jpg)$/.test(f)) fs.rmSync(path.join(sd, f), { force: true }); }
// the snapshot's progress output stays out of the console (planner agents read every line); only a failure prints its tail
try {
  execFileSync("npx", ["--yes", HF_SNAP, "snapshot", "--at", at.join(","), "--no-end", "-o", outRel], { cwd: P, encoding: "utf8", shell: true, stdio: ["ignore", "pipe", "pipe"] });
} catch (e) {
  console.error(`${e.stdout || ""}${e.stderr || ""}`.trim().split("\n").slice(-15).join("\n"));
  console.error(`snapshot failed (exit ${e.status}) in ${P}`);
  process.exit(1);
}
// the snapshot tool packs 9 frames (3 × 3) per sheet (the last one cropped to its rows): print the real sheet paths — there is no
// "contact-sheet.jpg", and agents used to list the folder to find them
const sd = path.join(P, outRel);
const sheets = fs.readdirSync(sd).filter((f) => /^contact-sheet(-\d+)?\.jpg$/.test(f)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
const nFrames = fs.readdirSync(sd).filter((f) => /^frame-.*\.png$/.test(f)).length;
const nTk = shots.filter((s) => s.takeShots && s.takeShots.length > 1);
log(`${shots.length + nTk.reduce((n, s) => n + s.takeShots.length - 1, 0)} shots${nTk.length ? ` (${shots.length} clips)` : ""}, ${nFrames} frames → ${sheets.map((f) => path.join(P, outRel, f)).join(" ") || "(no contact sheet)"}`);
