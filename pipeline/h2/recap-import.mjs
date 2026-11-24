// H2-E033 engine pass R (2026-11-11) — the sequel's "Previously" shots, RE-STAGED from the previous episode (docs/series-sequel.md §5,
// guide/set-pieces.md "Sequel opening"). Never cut from the old MP4: the old stage JSON is replayed on this episode's engine.
//
//   node pipeline/h2/recap-import.mjs <ep> [--file h2/parts/p01.json] [--prev H2-E032] [--dry] [--add-cast]
//
// In the part file (default h2/parts/p01.json; a demo file works too) every shot with `src: "<prev ID>:<shot id>"` gets:
//   stage      = the source shot's stage ("%" times resolved against the SOURCE length, `say` → `chat`: the old dialogue mouths
//                must not follow this episode's narrator), + `time: { offset: window[0], speed | ramp, hold?, dur: source length }`,
//                `look: "recap"`, `recap: { caption, tag }`, then the shot's own `override` (deep-merged: cam, recap, objects …)
//   sfx        = the source shot's sound cues inside the window, re-timed through the time warp, each marked `recap: true`
//                (build: low-passed ≈ 3 kHz + reverb, pulled down) — unless the shot sets its own `sfx` with `keep_sfx: true`
// Shot fields the planner writes: src, window: [t0, t1] (seconds of the source shot, default the whole shot), speed (default: the
// window fitted to this shot's length) or ramp: [[t, speed], …] (shot-local times), hold (s: the still before it moves; default
// 0.25 on the shot right after the series_open card), caption (default: the source scene's bar without the clock time), tag,
// override, share (relative length when one line has several pictures).
// Several pictures for one recap line: give the part file ids `<line shot id>_1`, `_2` … — the line's shot in shots.json is split
// into those pieces (lengths by `share`, else equal; the locked cut keeps the count when the voice re-times). The line's
// "Previously." shot takes `layout: "series_open"` (written to shots.json).
// Also: inherits every plate the copied stages use (plates.json `reuse` + plates_meta + h2/fg + the jpg / __ext / __iron files;
// a plate id taken by a different painting here is renamed `<id>__<prev>`), copies the inserts they show, and reports characters /
// variants missing from this cast (`--add-cast` copies them from the previous cast as `from_prev`). Re-runnable: each run
// rebuilds the stages from the source.
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, writeJson, parseArgs, log, CHANNEL_DIR } from "../lib/common.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const ep = readJson(path.join(dir, "episode.json"));
const prevId = String(args.prev || ep.story?.series?.prev || ep.front?.series?.prev || "");
if (!prevId) { console.error("no previous episode: episode.json → story.series.prev (or --prev H2-E###)"); process.exit(2); }
const pdir = episodeDir(prevId);
const DRY = !!args.dry;
const fileRel = String(args.file || "h2/parts/p01.json");
const fileP = path.resolve(dir, fileRel);
const part = readJson(fileP);
const prevPlan = readJson(path.join(pdir, "shots.json"));
const prevById = Object.fromEntries(prevPlan.shots.map((s) => [s.id, s]));
const planP = path.join(dir, "shots.json");
const plan = readJson(planP, { shots: [] });
const lib = readJson(path.join(CHANNEL_DIR, "audio", "library.json"), { items: [] });
const libItem = (n) => lib.items.find((x) => x.id === n);
const problems = [], notes = [];
const shortPrev = prevId.replace(/^H\d-/, "").toLowerCase(); // e032

// ---------- the time warp (same maths as stage.js H2R.warp) ----------
function integ(K, a, b) {
  if (b <= a) return 0;
  const sp = (u) => { if (u <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (u <= K[i][0]) { const [t0, s0] = K[i - 1], [t1, s1] = K[i]; return s0 + (s1 - s0) * (u - t0) / Math.max(1e-6, t1 - t0); } return K[K.length - 1][1]; };
  const pts = [a, ...K.map((k) => k[0]).filter((u) => u > a && u < b), b];
  let s = 0; for (let i = 1; i < pts.length; i++) s += (sp(pts[i - 1]) + sp(pts[i])) * 0.5 * (pts[i] - pts[i - 1]);
  return s;
}
const warp = (T, t) => { const off = +T.offset || 0, hold = +T.hold || 0; if (t <= hold) return off; if (Array.isArray(T.ramp) && T.ramp.length) return off + integ([...T.ramp].sort((p, q) => p[0] - q[0]), hold, t); return off + (t - hold) * (T.speed ?? 1); };
const unwarp = (T, a, D) => { if (a <= warp(T, 0)) return 0; if (a >= warp(T, D)) return null; let lo = 0, hi = D; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (warp(T, m) < a) lo = m; else hi = m; } return hi; };

// ---------- helpers ----------
const clone = (x) => JSON.parse(JSON.stringify(x));
const pct = (node, dur) => { if (Array.isArray(node)) return node.map((v) => pct(v, dur)); if (node && typeof node === "object") { const o = {}; for (const k in node) o[k] = pct(node[k], dur); return o; } if (typeof node === "string" && /^-?[\d.]+%$/.test(node)) return +((parseFloat(node) / 100) * dur).toFixed(3); return node; };
const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);
const deepMerge = (a, b) => { if (!isObj(a) || !isObj(b)) return clone(b); const o = { ...a }; for (const k of Object.keys(b)) o[k] = isObj(a[k]) && isObj(b[k]) ? deepMerge(a[k], b[k]) : clone(b[k]); return o; };
function walk(node, fn, key = null, parent = null) { if (Array.isArray(node)) node.forEach((v, i) => walk(v, fn, i, node)); else if (isObj(node)) { fn(node, key, parent); for (const k of Object.keys(node)) walk(node[k], fn, k, node); } }
// `say` (lip-synced to the old narration's voice envelope) → `chat` (a talking mouth with no sync)
function sayToChat(stage) { walk(stage, (o) => { if (typeof o.say === "number" && o.t != null) { o.chat = o.say; delete o.say; } }); }
const captionOf = (src) => { const bar = src.bar || prevPlan.scenes?.[String(src.scene)]?.bar || ""; return bar.split("·").map((x) => x.trim()).filter((x) => x && !/^\d{1,2}:\d{2}$/.test(x)).join(" · "); };
const durOf = (s) => Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4;

// ---------- plates + inserts the copied stages use ----------
const platesP = path.join(dir, "h2", "plates.json"), metaP = path.join(dir, "h2", "plates_meta.json");
const prevPlates = readJson(path.join(pdir, "h2", "plates.json"), { plates: {} }).plates || {};
const prevMeta = readJson(path.join(pdir, "h2", "plates_meta.json"), {});
const rename = {}; // prev plate id → id here
const plateAdds = new Set(), insertAdds = new Set(), insertRename = {};
const PLATE_KEYS = new Set(["plate", "insidePlate", "reveal_plate", "twin", "cover", "land"]); // twin: H2-E033 pass 2C hinge `twin` (a string; the object form names `plate`)
const INSERT_KEYS = new Set(["insert", "clip", "photo"]);
function plateIdHere(id) {
  if (rename[id]) return rename[id];
  const pj = readJson(platesP, { plates: {} }).plates || {};
  const mine = pj[id];
  const here = mine && mine.inherited_from !== prevId && !(mine.reuse || "").includes(path.basename(pdir)) ? `${id}__${shortPrev}` : id;
  rename[id] = here; plateAdds.add(id);
  return here;
}
function retarget(stage) {
  walk(stage, (o) => {
    for (const k of Object.keys(o)) {
      if (PLATE_KEYS.has(k) && typeof o[k] === "string" && (prevPlates[o[k]] || fs.existsSync(path.join(pdir, "h2", "plates", `${o[k]}.jpg`)))) o[k] = plateIdHere(o[k]);
      if (INSERT_KEYS.has(k) && typeof o[k] === "string" && fs.existsSync(path.join(pdir, "h2", "inserts", `${o[k]}.jpg`))) {
        const id = o[k], dst = path.join(dir, "h2", "inserts", `${id}.jpg`), src = path.join(pdir, "h2", "inserts", `${id}.jpg`);
        const clash = fs.existsSync(dst) && fs.statSync(dst).size !== fs.statSync(src).size && !insertRename[id];
        if (clash) insertRename[id] = `${id}__${shortPrev}`;
        o[k] = insertRename[id] || id; insertAdds.add(id);
      }
    }
  });
}
function inheritPlates() {
  if (!plateAdds.size) return [];
  const pj = readJson(platesP, { note: "", plates: {} }); pj.plates ||= {};
  const meta = readJson(metaP, {});
  const relPrev = path.relative(path.join(dir), pdir).replace(/\\/g, "/");
  const done = [];
  for (const id of plateAdds) {
    const here = rename[id];
    if (!pj.plates[here]) { pj.plates[here] = { ...(prevPlates[id] || {}), reuse: `${relPrev}/h2/plates/${id}.jpg`, inherited_from: prevId, recap: true }; done.push(here); }
    if (prevMeta[id] && !meta[here]) meta[here] = prevMeta[id];
    for (const sfx of ["", "__ext", "__iron"]) for (const ext of [".jpg", ".png"]) {
      const s = path.join(pdir, "h2", "plates", `${id}${sfx}${ext}`), d = path.join(dir, "h2", "plates", `${here}${sfx}${ext}`);
      if (fs.existsSync(s) && !fs.existsSync(d) && !DRY) { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(s, d); }
    }
    const fg1 = path.join(pdir, "h2", "fg", `${id}.json`), fg = path.join(dir, "h2", "fg", `${here}.json`);
    if (fs.existsSync(fg1) && !fs.existsSync(fg) && !DRY) { fs.mkdirSync(path.dirname(fg), { recursive: true }); fs.copyFileSync(fg1, fg); }
  }
  if (!DRY) { writeJson(platesP, pj); writeJson(metaP, meta); }
  for (const id of insertAdds) {
    const s = path.join(pdir, "h2", "inserts", `${id}.jpg`), d = path.join(dir, "h2", "inserts", `${insertRename[id] || id}.jpg`);
    if (!fs.existsSync(d) && !DRY) { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(s, d); }
  }
  return done;
}

// ---------- cast check ----------
const castP = path.join(dir, "h2", "cast.json"), cast = readJson(castP, { characters: {} }), prevCast = readJson(path.join(pdir, "h2", "cast.json"), { characters: {} });
const missing = new Map(); // "who" → shot ids
function castCheck(stage, sid) {
  walk(stage, (o) => {
    if (typeof o.who !== "string") return;
    const who = o.who; if (who === "generic" || /^g\d+$/.test(who)) return;
    const [id, v] = who.split("@");
    const c = cast.characters?.[id];
    const ok = c ? (!v || v.split("+").every((q) => c.variants && c.variants[q])) : false; // H2-E033 pass 2C: "id@a+b"
    // world zombies / crowd kinds resolve through the world kit, not the cast
    if (!ok && !prevCast.characters?.[id]) return;
    if (!ok) { if (!missing.has(who)) missing.set(who, new Set()); missing.get(who).add(sid); }
  });
}

// ---------- split a recap line's shot into its pictures (ids <line shot>_1, _2 …) ----------
const planById = Object.fromEntries((plan.shots || []).map((s) => [s.id, s]));
let planChanged = false;
{
  const groups = {};
  for (const s of part.shots || []) { const m = /^(sh_.+)_(\d+)$/.exec(s.id || ""); if (s.src && m && !planById[s.id] && planById[m[1]]) (groups[m[1]] ||= []).push(s); }
  for (const [base, pieces] of Object.entries(groups)) {
    const b = planById[base], k = plan.shots.indexOf(b);
    pieces.sort((x, y) => +x.id.split("_").pop() - +y.id.split("_").pop());
    const w = pieces.map((p) => +p.share || 1), W = w.reduce((a, c) => a + c, 0), D = b.end - b.start;
    let t = b.start;
    const out = pieces.map((p, i) => { const a = t, e = i === pieces.length - 1 ? b.end : +(t + (D * w[i]) / W).toFixed(3); t = e; return { ...b, id: p.id, start: +a.toFixed(3), end: e, dur: +(e - a).toFixed(2), part: i + 1, parts: pieces.length, bar: i === 0 ? b.bar : null, day_card: i === 0 ? b.day_card : undefined }; });
    plan.shots.splice(k, 1, ...out);
    for (const o of out) planById[o.id] = o;
    delete planById[base];
    planChanged = true;
    notes.push(`split ${base} into ${out.map((o) => `${o.id} ${o.dur}s`).join(", ")}`);
  }
  // pieces already split earlier: re-fit their lengths to the shares (the voice re-timed the line)
  const fam = {};
  for (const s of part.shots || []) { const m = /^(sh_.+)_(\d+)$/.exec(s.id || ""); if (s.src && m && planById[s.id]) (fam[m[1]] ||= []).push(s); }
  for (const pieces of Object.values(fam)) {
    if (pieces.length < 2 || !pieces.some((p) => p.share)) continue;
    const ps = pieces.map((p) => planById[p.id]).sort((x, y) => x.start - y.start), a0 = ps[0].start, a1 = ps[ps.length - 1].end;
    const w = ps.map((x) => +(pieces.find((p) => p.id === x.id).share) || 1), W = w.reduce((a, c) => a + c, 0);
    let t = a0; ps.forEach((x, i) => { const e = i === ps.length - 1 ? a1 : +(t + ((a1 - a0) * w[i]) / W).toFixed(3); if (Math.abs(x.start - t) > 0.001 || Math.abs(x.end - e) > 0.001) planChanged = true; x.start = +t.toFixed(3); x.end = e; x.dur = +(e - t).toFixed(2); t = e; });
  }
}

// ---------- the import ----------
let n = 0;
const shotsOut = [];
const list = part.shots || [];
for (let i = 0; i < list.length; i++) {
  const s = list[i];
  if (s.layout === "series_open" && planById[s.id] && planById[s.id].layout !== "series_open") { planById[s.id].layout = "series_open"; if (s.series_open) planById[s.id].series_open = s.series_open; planChanged = true; notes.push(`${s.id}: layout series_open`); }
  if (!s.src) continue;
  const [pe, sidSrc] = String(s.src).includes(":") ? String(s.src).split(":") : [prevId, String(s.src)];
  const srcDir = pe === prevId ? pdir : episodeDir(pe);
  const src = pe === prevId ? prevById[sidSrc] : readJson(path.join(srcDir, "shots.json")).shots.find((x) => x.id === sidSrc);
  if (!src || !src.stage) { problems.push(`${s.id}: source ${s.src} has no stage`); continue; }
  const sDur = durOf(src);
  const D = planById[s.id] ? durOf(planById[s.id]) : durOf(s);
  const win = Array.isArray(s.window) ? s.window.map(Number) : [0, sDur];
  if (win[0] < 0 || win[1] > sDur + 0.01 || win[1] <= win[0]) problems.push(`${s.id}: window [${win}] outside ${s.src} (0–${sDur.toFixed(2)} s)`);
  const prevShot = i > 0 ? list[i - 1] : null;
  const hold = s.hold ?? ((prevShot && (prevShot.layout === "series_open" || planById[prevShot.id]?.layout === "series_open")) ? 0.25 : 0);
  const time = { offset: +win[0].toFixed(3), hold, dur: +sDur.toFixed(3) };
  if (Array.isArray(s.ramp) && s.ramp.length) time.ramp = s.ramp;
  else time.speed = +(s.speed ?? Math.max(0.2, Math.min(3, (win[1] - win[0]) / Math.max(0.2, D - hold)))).toFixed(4);
  const endClock = warp(time, D);
  if (endClock > sDur + 0.05) problems.push(`${s.id}: the stage clock reaches ${endClock.toFixed(2)} s, past ${s.src}'s end (${sDur.toFixed(2)} s) — lower speed / move the window`);
  else if (Math.abs(endClock - win[1]) > 0.35) notes.push(`${s.id}: plays ${s.src} ${win[0].toFixed(2)}→${endClock.toFixed(2)} s (window end ${win[1]})`);
  let stage = pct(clone(src.stage), sDur);
  sayToChat(stage);
  retarget(stage);
  stage.time = time;
  // H2-E037 pass C4: seed the engine's variety / rest / blink by the SOURCE shot (the same blows and falls as the previous episode drew)
  // — on for an episode at motion ≥ 15 or with --vseed; an older sequel re-imported without it keeps its rendered recap shots
  if (args.vseed || (cast.motion || 1) >= 15) stage.vseed = (src.stage && src.stage.vseed) || src.id;
  stage.look = "recap";
  stage.recap = { caption: s.caption ?? captionOf(src), ...(s.tag !== undefined ? { tag: s.tag } : {}) };
  if (s.override) stage = deepMerge(stage, s.override);
  castCheck(stage, s.id);
  s.stage = stage;
  if (!(s.keep_sfx && s.sfx)) {
    const cues = [];
    for (const c0 of src.sfx || []) {
      const c = typeof c0 === "string" ? { name: c0, at: 0 } : { ...c0 };
      const a = +(pct(c.at ?? 0, sDur)) || 0, item = libItem(c.name);
      let at = a >= win[0] ? unwarp(time, a, D) : item && item.loop ? 0 : null; // a bed already running at the window start restarts at 0
      if (at == null) continue;
      cues.push({ ...c, at: +at.toFixed(3), ...(c.dur != null ? { dur: +Math.min(+pct(c.dur, sDur) || D, D - at).toFixed(3) } : {}), vol: +((c.vol ?? 1) * 0.8).toFixed(3), recap: true });
    }
    s.sfx = cues;
  }
  shotsOut.push(`${s.id} ← ${s.src} [${win[0]}–${win[1]}] ${time.ramp ? `ramp ${JSON.stringify(time.ramp)}` : `×${time.speed}`}${hold ? ` hold ${hold}` : ""} · ${D.toFixed(2)} s · "${stage.recap.caption}" · ${s.sfx.length} sfx`);
  n++;
}
if (!n) { console.error(`no shot with "src" in ${fileRel}`); process.exit(1); }
const added = inheritPlates();
// --add-cast: the missing people come over from the previous cast (approved there), marked from_prev
if (missing.size && args["add-cast"]) {
  for (const who of missing.keys()) {
    const [id, v] = who.split("@"), pc = prevCast.characters[id];
    if (!pc) continue;
    if (!cast.characters[id]) cast.characters[id] = { ...clone(pc), from_prev: true, inherited_from: `${prevId}:${id}` };
    else if (v) for (const q of v.split("+")) if (pc.variants?.[q] && !cast.characters[id].variants?.[q]) (cast.characters[id].variants ||= {})[q] = clone(pc.variants[q]); // "id@a+b": each part
    missing.delete(who);
  }
  if (!DRY) writeJson(castP, cast);
  notes.push("cast: missing people / variants copied from the previous cast (--add-cast)");
}
if (!DRY) { writeJson(fileP, part); if (planChanged && fs.existsSync(planP)) writeJson(planP, plan); }
for (const l of shotsOut) log(`  ${l}`);
for (const l of notes) log(`  · ${l}`);
log(`recap-import: ${n} shot(s) re-staged from ${prevId} into ${fileRel}${DRY ? " (dry run)" : ""}; plates ${added.length ? `inherited ${added.join(", ")}` : "already here"}${Object.keys(rename).some((k) => rename[k] !== k) ? ` (renamed: ${Object.entries(rename).filter(([a, b]) => a !== b).map(([a, b]) => `${a}→${b}`).join(", ")})` : ""}${insertAdds.size ? `; inserts ${[...insertAdds].join(", ")}` : ""}`);
if (missing.size) log(`  ! characters missing from this cast: ${[...missing].map(([w, ids]) => `${w} (${[...ids].join(", ")})`).join("; ")} → re-run with --add-cast, or design them`);
const mPrev = prevCast.motion || 1, mHere = cast.motion || 1;
if (mPrev !== mHere) log(`  ! motion level ${mHere} here vs ${mPrev} in ${prevId}: the recap moves a little differently from the original`);
for (const p of problems) log(`  ! ${p}`);
if (problems.length) process.exitCode = 1;
