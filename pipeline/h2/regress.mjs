// H2 — engine regression check (H2-E029 Part 0, 2026-11-06; the standard first step of every engine pass).
// Engine changes must be ADDITIVE: every shot already built renders the same SVG frame for frame. This tool proves it without a
// browser: it mounts the engine in node (same tiny DOM as pipeline/h2/engine-node.mjs), renders a deterministic sample of stage
// shots, serialises the whole shot DOM (svg + camera / tint / flash styles) per frame and stores a hash per (shot, frame).
//
//   node pipeline/h2/regress.mjs baseline [--set <name>] [--eps H2-E021,H2-E023,H2-E026,H2-E027,H2-E028] [--per 40] [--frames 7] [--no-demos] [--demo a.json,b.json] [--shots id,id]
//   node pipeline/h2/regress.mjs compare  [--set <name>] [--verbose] [--max 40] [--dump <dir>]  (--dump: old + new SVG of each shot's first changed frame)
//   node pipeline/h2/regress.mjs rebase   --set <name> [--src A,B]  (accept the current engine for that set / those sources, from its stored inputs)
//   node pipeline/h2/regress.mjs list                        (the stored sets)
//   --engine <dir> (baseline / compare): use the rig.js + stage.js in <dir> (a backup copy) instead of channel/h2
//
// baseline: BEFORE the first engine edit. It snapshots the INPUTS too (each source's cast / world / plates_meta / env and every
// sampled shot's stage), so `compare` re-renders exactly the same shots against the current rig.js + stage.js — later edits to an
// episode's files never show up as engine diffs. Stored in ~/.cache/sbp/regress/<set>.json (+ <set>.inputs.json.gz, <set>.svg.gz
// = every frame's SVG, for the first-difference preview).
// compare: one summary line + every changed (shot, frame) with the first differing characters (old | new). Exit 1 on any change.
// Sample: per episode `--per` shots from shots.json, half from the fight / gun / prop shots (strike, combo, gunfire, grip, down,
// prop2, arm0 …) and half from the rest, picked by a hash of the shot id (stable across runs) + every `h2/_demo/*.json` shot file of
// those episodes (data from `_demo/stage_ep` when it exists — the E026 demo cast —, else the episode). Frames: `--frames` evenly
// spaced (mid-interval) + each strike / combo contact time (+0.0005 s), rendered in time order on one mounted shot like the build.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { CHANNEL_DIR, EPISODES_DIR, readJson, parseArgs } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";
import { El } from "./engine-node.mjs";

const args = parseArgs();
const cmd = args._[0] || "compare";
const SET = String(args.set || "default").replace(/[^\w.-]/g, "_");
const STORE = path.join(os.homedir(), ".cache", "sbp", "regress");
const P = { main: path.join(STORE, `${SET}.json`), inputs: path.join(STORE, `${SET}.inputs.json.gz`), svg: path.join(STORE, `${SET}.svg.gz` ) };
// --engine <dir>: render with the rig.js + stage.js of another folder (e.g. a backup) instead of channel/h2
const ENGINE_DIR = args.engine ? path.resolve(String(args.engine)) : path.join(CHANNEL_DIR, "h2");
const sha1 = (s) => crypto.createHash("sha1").update(s).digest("hex");
const FIGHTY = /"(strike|combo|gunfire|grip|down|hit|prop2|arm0|arm1|draw_\w+|holster_pistol|sheathe\w*|fall_off|throw_over|tumble|drag|pump|dry_fire|on|attach|struggle|rise|kill|bullet_hit|impact)"/;

if (cmd === "list") {
  if (!fs.existsSync(STORE)) { console.log("no sets"); process.exit(0); }
  for (const f of fs.readdirSync(STORE).filter((x) => /^[^.]+(\.[^.]+)*\.json$/.test(x) && !x.includes(".inputs."))) {
    const j = readJson(path.join(STORE, f));
    console.log(`${f.replace(/\.json$/, "")}  ${j.created}  ${j.items.length} shots · ${j.items.reduce((a, i) => a + i.times.length, 0)} frames  (${j.sources.map((s) => s.name).join(", ")})`);
  }
  process.exit(0);
}

// ---------- engine in a fresh vm per source (H2_DATA is read at load / mount time) ----------
function loadEngine(data) {
  const ctx = { window: {}, document: { createElementNS: (ns, t) => new El(t), createElement: (t) => new El(t), querySelector: () => null }, console, Math, JSON };
  ctx.window = ctx;
  vm.createContext(ctx);
  ctx.H2_DATA = JSON.parse(JSON.stringify(data));
  for (const f of ["rig.js", "stage.js"]) vm.runInContext(fs.readFileSync(path.join(ENGINE_DIR, f), "utf8"), ctx, { filename: f });
  return ctx.H2Stage;
}
function ser(n, out) {
  out.push("<", n.tagName);
  for (const k in n.attrs) out.push(" ", k, '="', n.attrs[k], '"');
  for (const k in n.style) { const v = n.style[k]; if (v !== "" && v != null) out.push(" style:", k, '="', String(v), '"'); }
  out.push(">");
  if (n._text != null) out.push(String(n._text));
  for (const c of n.children) ser(c, out);
  out.push("</", n.tagName, ">");
}
function renderShot(H2Stage, item) {
  const root = new El("div"), cam = root.appendChild(new El("div")); cam.setAttribute("class", "h2cam");
  const svg = cam.appendChild(new El("svg")); svg.setAttribute("class", "h2svg");
  cam.appendChild(new El("div")).setAttribute("class", "h2tint");
  root.appendChild(new El("div")).setAttribute("class", "h2flash");
  const frames = [];
  let S;
  try { S = H2Stage.mountShot(root, { id: item.id, stage: item.stage }, item.dur); S.dur = item.dur; }
  catch (e) { return item.times.map(() => `ERR mount: ${String(e && e.message).slice(0, 200)}`); }
  for (const t of item.times) {
    try { H2Stage.renderShot(S, t, item.start + t); const o = []; ser(root, o); frames.push(o.join("")); }
    catch (e) { frames.push(`ERR render: ${String(e && e.message).slice(0, 200)}`); }
  }
  return frames;
}

// ---------- sampling ----------
const pct = (v, dur) => (typeof v === "string" && v.endsWith("%") ? (parseFloat(v) / 100) * dur : Number(v));
function contactTimes(st, dur) {
  const out = [];
  for (const A of st.actors || []) for (const s of A.do || []) {
    const T = pct(s.t, dur);
    if (s.strike && Number.isFinite(T)) out.push(T);
    if (s.combo && Number.isFinite(T)) { let t = T; (s.combo.hits || []).forEach((h, i) => { if (i) t += (h && h.gap) ?? s.combo.gap ?? 0.3; out.push(t); }); }
  }
  return out.filter((t) => t >= 0 && t < dur).sort((a, b) => a - b).slice(0, 4);
}
function itemOf(src, file, s, nFrames) {
  const dur = Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4;
  const times = [];
  for (let k = 0; k < nFrames; k++) times.push(+(dur * (k + 0.5) / nFrames).toFixed(4));
  for (const c of contactTimes(s.stage, dur)) times.push(+(c + 0.0005).toFixed(4));
  return { src, file, id: s.id, start: s.start || 0, dur, times: [...new Set(times)].sort((a, b) => a - b), stage: s.stage };
}
function sourceData(dir) {
  const ep = readJson(path.join(dir, "episode.json"));
  return {
    cast: readJson(path.join(dir, "h2", "cast.json")),
    world: readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${ep.front.world.id}.json`)),
    plates: loadPlatesMeta(dir),
    env: readJson(path.join(dir, "h2", "env.json"), null),
  };
}
function epDir(id) {
  const d = fs.readdirSync(EPISODES_DIR).find((x) => x === id || x.startsWith(id + "_"));
  if (!d) throw new Error(`no episode folder for ${id}`);
  return path.join(EPISODES_DIR, d);
}

// ---------- baseline ----------
if (cmd === "baseline") {
  const eps = String(args.eps || "H2-E021,H2-E023,H2-E026,H2-E027,H2-E028").split(",").filter(Boolean);
  const per = Number(args.per ?? 40), nFrames = Number(args.frames ?? 7);
  const sources = [], items = [];
  for (const id of eps) {
    const dir = epDir(id);
    sources.push({ name: id, dir: path.relative(EPISODES_DIR, dir), data: sourceData(dir) });
    const shots = readJson(path.join(dir, "shots.json")).shots.filter((s) => s.stage);
    const rank = (s) => sha1(`${id}|${s.id}`);
    const fight = shots.filter((s) => FIGHTY.test(JSON.stringify(s.stage))).sort((a, b) => (rank(a) < rank(b) ? -1 : 1));
    const rest = shots.filter((s) => !fight.includes(s)).sort((a, b) => (rank(a) < rank(b) ? -1 : 1));
    const nf = Math.min(fight.length, Math.ceil(per / 2)), pick = fight.slice(0, nf).concat(rest.slice(0, per - nf));
    if (pick.length < per) pick.push(...fight.slice(nf, nf + per - pick.length));
    // --shots id,id,… (motion 13 pass, 2026-11-16): these shots of the episode are always in the set (the shots an engine pass fixes)
    for (const sid of String(args.shots || "").split(",").filter(Boolean)) { const s = shots.find((q) => q.id === sid); if (s && !pick.includes(s)) pick.push(s); }
    pick.sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
    for (const s of pick) items.push(itemOf(id, "shots.json", s, nFrames));
    // demo shot files
    const demo = path.join(dir, "h2", "_demo");
    if (!args["no-demos"] && fs.existsSync(demo)) {
      // demo data: _demo/stage_ep when it exists (E026), else the episode; + the demo stand-ins of _demo/cast_demo.json and the
      // demo plates of _demo/plates_meta_demo.json for every key the base lacks (E026 / E027 set-piece demos)
      const stageEp = path.join(demo, "stage_ep");
      const base = fs.existsSync(path.join(stageEp, "h2", "cast.json")) && fs.existsSync(path.join(stageEp, "episode.json")) ? stageEp : dir;
      const data = sourceData(base);
      const cd = readJson(path.join(demo, "cast_demo.json"), null), pd = readJson(path.join(demo, "plates_meta_demo.json"), null);
      if (cd) for (const k of ["characters", "generic_humans"]) if (cd[k] && typeof cd[k] === "object" && !Array.isArray(cd[k])) data.cast[k] = { ...cd[k], ...(data.cast[k] || {}) };
      if (pd) data.plates = { ...pd, ...data.plates };
      const dsrc = `${id}/_demo`;
      sources.push({ name: dsrc, dir: path.relative(EPISODES_DIR, base), data });
      // --demo a.json,b.json (motion 18 B, 2026-11-19): only these demo files (a pass's own demo set, not every demo of the episode)
      for (const f of fs.readdirSync(demo).filter((x) => x.endsWith(".json") && (!args.demo || String(args.demo).split(",").includes(x))).sort()) {
        let j; try { j = readJson(path.join(demo, f)); } catch { continue; }
        if (!j || !Array.isArray(j.shots)) continue;
        for (const s of j.shots.filter((x) => x && x.stage && x.id)) items.push(itemOf(dsrc, `_demo/${f}`, s, nFrames));
      }
    }
  }
  const svgs = {};
  const t0 = Date.now();
  for (const src of sources) {
    const H2Stage = loadEngine(src.data);
    for (const it of items.filter((x) => x.src === src.name)) {
      const fr = renderShot(H2Stage, it);
      it.hash = fr.map((s) => sha1(s));
      it.err = fr.filter((s) => s.startsWith("ERR")).length || undefined;
      fr.forEach((s, k) => { svgs[`${it.src}|${it.file}|${it.id}|${k}`] = s; });
    }
  }
  fs.mkdirSync(STORE, { recursive: true });
  const inputs = { sources: Object.fromEntries(sources.map((s) => [s.name, s.data])), stages: Object.fromEntries(items.map((i) => [`${i.src}|${i.file}|${i.id}`, i.stage])) };
  fs.writeFileSync(P.inputs, zlib.gzipSync(JSON.stringify(inputs)));
  fs.writeFileSync(P.svg, zlib.gzipSync(JSON.stringify(svgs)));
  const engine = Object.fromEntries(["rig.js", "stage.js"].map((f) => [f, sha1(fs.readFileSync(path.join(ENGINE_DIR, f), "utf8")).slice(0, 12)]));
  const main = { set: SET, created: new Date().toISOString(), engine, per, frames: nFrames, sources: sources.map(({ name, dir }) => ({ name, dir })), items: items.map(({ stage, ...i }) => i) };
  fs.writeFileSync(P.main, JSON.stringify(main, null, 1));
  const nfr = items.reduce((a, i) => a + i.times.length, 0), nerr = items.reduce((a, i) => a + (i.err || 0), 0);
  console.log(`baseline ${SET}: ${items.length} shots · ${nfr} frames from ${sources.map((s) => `${s.name} ${items.filter((i) => i.src === s.name).length}`).join(", ")} · ${((Date.now() - t0) / 1000).toFixed(1)} s${nerr ? ` · ${nerr} frames throw (stored as errors)` : ""}`);
  console.log(P.main);
  process.exit(0);
}

// ---------- compare ----------
if (cmd === "compare") {
  if (!fs.existsSync(P.main)) { console.error(`no baseline set "${SET}" (${P.main}) — run: node pipeline/h2/regress.mjs baseline --set ${SET}`); process.exit(2); }
  const main = readJson(P.main);
  const inputs = JSON.parse(zlib.gunzipSync(fs.readFileSync(P.inputs)).toString("utf8"));
  let oldSvg = null; // loaded lazily (only when something changed)
  const getOld = (k) => { if (!oldSvg) oldSvg = fs.existsSync(P.svg) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(P.svg)).toString("utf8")) : {}; return oldSvg[k]; };
  const t0 = Date.now();
  const changed = [];
  let nfr = 0;
  for (const src of main.sources) {
    const H2Stage = loadEngine(inputs.sources[src.name]);
    for (const it of main.items.filter((x) => x.src === src.name)) {
      const stage = inputs.stages[`${it.src}|${it.file}|${it.id}`];
      const fr = renderShot(H2Stage, { ...it, stage });
      const bad = [];
      fr.forEach((s, k) => { nfr++; if (sha1(s) !== it.hash[k]) bad.push(k); });
      if (bad.length) changed.push({ it, bad, fr });
    }
  }
  const nframes = changed.reduce((a, c) => a + c.bad.length, 0);
  console.log(`regress ${main.set}: ${main.items.length} shots · ${nfr} frames · ${nframes ? `${nframes} frames CHANGED in ${changed.length} shots` : "all identical"} · ${((Date.now() - t0) / 1000).toFixed(1)} s (baseline ${main.created.slice(0, 16)})`);
  const MAX = args.verbose ? Infinity : Number(args.max ?? 40);
  for (const c of changed.slice(0, MAX)) {
    const k = c.bad[0], key = `${c.it.src}|${c.it.file}|${c.it.id}|${k}`;
    const a = getOld(key) || "", b = c.fr[k];
    let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
    const el = a.lastIndexOf("<", i), ctxStart = Math.max(el >= 0 && i - el < 160 ? el : i - 60, 0);
    const show = (s) => s.slice(ctxStart, i + 90).replace(/\s+/g, " ");
    console.log(`- ${c.it.src} ${c.it.file === "shots.json" ? "" : c.it.file + " "}${c.it.id} frames ${c.bad.map((j) => `${j}@${c.it.times[j]}s`).join(",")}`);
    console.log(`    old @${i}: ${show(a)}`);
    console.log(`    new @${i}: ${show(b)}`);
    // --dump <dir> (2026-11-23): the first changed frame of each shot, old + new, for a full look (tag diff / a browser)
    if (args.dump) { const d = path.resolve(String(args.dump)), nm = `${c.it.src.replace(/[\/]/g, "_")}_${c.it.id}_f${k}`; fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, nm + ".old.svg"), a); fs.writeFileSync(path.join(d, nm + ".new.svg"), b); }
  }
  if (changed.length > MAX) console.log(`… ${changed.length - MAX} more shots (--verbose lists all)`);
  process.exit(nframes ? 1 : 0);
}

// ---------- rebase ----------
// rebase --set <name>: accept the CURRENT engine for a set after an intended change — re-renders its stored inputs (the same
// shots, the same data; the source folders may be gone) and overwrites the hashes + SVGs. Run compare first and read every diff.
if (cmd === "rebase") {
  if (!fs.existsSync(P.main)) { console.error(`no baseline set "${SET}"`); process.exit(2); }
  const main = readJson(P.main);
  const inputs = JSON.parse(zlib.gunzipSync(fs.readFileSync(P.inputs)).toString("utf8"));
  // --src A,B: accept only those sources (the rest keep their stored frames — a diff from someone else's change stays visible)
  const only = args.src ? new Set(String(args.src).split(",")) : null;
  const svgs = only ? JSON.parse(zlib.gunzipSync(fs.readFileSync(P.svg)).toString("utf8")) : {};
  let n = 0;
  for (const src of main.sources.filter((x) => !only || only.has(x.name))) {
    const H2Stage = loadEngine(inputs.sources[src.name]);
    for (const it of main.items.filter((x) => x.src === src.name)) {
      const fr = renderShot(H2Stage, { ...it, stage: inputs.stages[`${it.src}|${it.file}|${it.id}`] }), h = fr.map((s) => sha1(s));
      n += h.filter((x, k) => x !== it.hash[k]).length;
      it.hash = h; fr.forEach((s, k) => { svgs[`${it.src}|${it.file}|${it.id}|${k}`] = s; });
    }
  }
  main.engine = Object.fromEntries(["rig.js", "stage.js"].map((f) => [f, sha1(fs.readFileSync(path.join(ENGINE_DIR, f), "utf8")).slice(0, 12)]));
  main.rebased = [...(main.rebased || []), new Date().toISOString()];
  fs.writeFileSync(P.svg, zlib.gzipSync(JSON.stringify(svgs)));
  fs.writeFileSync(P.main, JSON.stringify(main, null, 1));
  console.log(`rebase ${SET}: ${n} frames accepted${only ? ` (${[...only].join(", ")} only)` : ""} (created ${main.created.slice(0, 16)})`);
  process.exit(0);
}

console.error(`unknown command "${cmd}" (baseline | compare | rebase | list)`);
process.exit(2);
