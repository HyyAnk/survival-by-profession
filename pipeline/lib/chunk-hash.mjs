// Content hash of a time block of a built HyperFrames project (render-chunks.mjs). The hash covers everything that decides
// the pixels of the block, with every time RELATIVE to the block start, so a block whose content only moved in time (a pause
// or a line added earlier in the video) keeps its hash and its rendered file is reused.
//   global   engine scripts (rig.js, stage.js…), data.js globals (cast, world), the static part of every composition
//   elements every timed <div data-start> (clips, bars, cards, main-level fades) overlapping the block: html without its
//            timing attributes + (start − block start, duration) + the files it references
//   tweens   GSAP lines `tl.x("#id…", …, POS)` targeting an element that overlaps the block, or positioned in the 60 s
//            before / inside the block: the line without its position + (POS − block start)
//   stage    H2Stage entries (shots) overlapping the block: the shot JSON without its absolute times + its plates
//   env      the narration level (talking mouths) of the block's frames
// Anything the parse does not understand only makes hashes differ (a needless re-render), never makes two blocks equal.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { frameCount } from "./render-state.mjs";

const sha = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 20);
const fileHashes = new Map();
function hashFile(p) {
  if (!fs.existsSync(p)) return "missing";
  const st = fs.statSync(p), k = `${p}|${st.size}|${st.mtimeMs}`;
  if (!fileHashes.has(k)) fileHashes.set(k, crypto.createHash("sha1").update(fs.readFileSync(p)).digest("hex").slice(0, 16));
  return fileHashes.get(k);
}
const attr = (tag, k) => tag.match(new RegExp(`\\b${k}="([^"]*)"`))?.[1];
const ASSET = /assets\/[^"'\s)\\]+?\.(?:jpe?g|png|webp|svg|gif|mp4|webm|mov|wav|mp3|m4a|json|woff2?|ttf|otf)/gi;
// timing attributes (a shift) and check-only hints (data-layout-allow-overflow, build.mjs 2026-11-01) never change a pixel
const NOHASH = /\s+data-(?:start|duration|layout-allow-overflow)(?:="[^"]*")?/g;
const POS = /,\s*(-?\d+(?:\.\d+)?)\s*\)\s*;\s*$/;

/** Outer HTML of every <div data-start> (balanced div counting; nested ones belong to their outer element) */
function timedElements(html, skip) {
  const out = [];
  const re = /<div\b[^>]*>/g;
  let m;
  while ((m = re.exec(html))) {
    if (!/\bdata-start="/.test(m[0]) || skip(m[0])) continue;
    let depth = 0, t;
    const tag = /<\/?div\b[^>]*>/g;
    tag.lastIndex = m.index;
    while ((t = tag.exec(html))) {
      if (t[0].startsWith("</")) depth--;
      else if (!t[0].endsWith("/>")) depth++;
      if (depth === 0) break;
    }
    const to = t ? tag.lastIndex : html.length;
    out.push({ tag: m[0], html: html.slice(m.index, to), from: m.index, to });
    re.lastIndex = to;
  }
  return out;
}

function parseComp(html, start, dur, file, skipTag) {
  const si = html.lastIndexOf("<script");
  const body = si >= 0 ? html.slice(0, si) : html, script = si >= 0 ? html.slice(si) : "";
  const els = timedElements(body, skipTag);
  let rest = body;
  for (const e of [...els].reverse()) rest = rest.slice(0, e.from) + rest.slice(e.to);
  const elems = els.map((e) => {
    const s = Number(attr(e.tag, "data-start") || 0), d = Number(attr(e.tag, "data-duration") || 0);
    const text = e.html.replace(/\s+data-(?:start|duration)="[^"]*"/g, "");
    return { id: attr(e.tag, "id") || "", s: start + s, d, text, files: [...new Set(text.match(ASSET) || [])] };
  });
  const lines = [], stage = [];
  for (const raw of script.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const i = line.indexOf("H2Stage.segment(");
    if (i >= 0) {
      const a = line.indexOf("[", i), b = line.lastIndexOf("]");
      let entries = null;
      try { entries = JSON.parse(line.slice(a, b + 1)); } catch { /* unparsed: the whole line as static */ }
      if (entries) {
        for (const e of entries) { const { t0, g0, dur: _dur, ...rest2 } = e; /* dur is in the `st` line (fuzzy-matched): ±1 ms re-timing must not change the json hash */ const s0 = start + Number(t0 || 0), d0 = Number(e.dur || 0); stage.push({ s: s0, d: d0, json: JSON.stringify(rest2), sel: String(e.sel || "").replace(/^#/, ""), say: sayWindows(e, s0, d0) }); }
        lines.push({ p: null, text: line.slice(0, a) + line.slice(b + 1), sel: null });
        continue;
      }
    }
    const pm = line.match(POS), sel = line.match(/#([A-Za-z][\w-]*)/)?.[1] || null;
    lines.push(pm ? { p: start + Number(pm[1]), text: line.replace(POS, ", @);"), sel, files: line.match(ASSET) || [], ...twDur(line.replace(POS, ", @);")) } : { p: null, text: line, sel, files: line.match(ASSET) || [] });
  }
  // static: the composition minus its timed elements and timing attributes (a segment's length changes with any shift)
  const statText = rest.replace(/\s+data-(?:start|duration)="[^"]*"/g, "") + "\n" + lines.filter((l) => l.p == null).map((l) => l.text).join("\n");
  if (process.env.CHUNK_STAT) fs.writeFileSync(path.join(process.env.CHUNK_STAT, file.replace(/[\\/]/g, "_") + ".txt"), statText);
  const stat = sha(statText.replace(/\s+/g, " ")); // whitespace left by a removed timed element never moves a pixel
  return { file, start, dur, stat, elems, lines: lines.filter((l) => l.p != null), stage };
}

// 2026-11-22 (the "known leak" of docs/render-patch-cache.md): a tween's `duration: N` is part of its hashed text, so a ±1 ms
// re-time of a long tween missed its block. The hash stays as it was (old caches keep matching exactly); the signature gets one
// sig-only line per such tween (`twd <n> <sha of the text with every duration blanked> <durations…>`) and sigMatch accepts two
// `tw` lines that differ only there when their durations agree within the tolerance.
const DUR = /(duration\s*:\s*)(-?\d+(?:\.\d+)?)/g;
function twDur(text) {
  const durs = [...text.matchAll(DUR)].map((m) => Number(m[2]));
  return durs.length ? { durs, dn: sha(text.replace(DUR, "$1#")) } : {};
}

// H2-E027 2026-11-05: the narration envelope (normalised to the WHOLE narration's 95th percentile, envelope.py) only moves
// pixels where an actor talks (`say` steps: stage.js `sayOn` → env(gt)). Hashing it for every frame made one re-voiced line
// re-render every block. Only the frames inside `say` windows (+0.2 s) are hashed now; null = unparsed → hash the whole block.
function sayWindows(e, s0, d0) {
  const out = [];
  const tm = (t) => (typeof t === "string" && t.trim().endsWith("%") ? (parseFloat(t) / 100) * d0 : Number(t) || 0);
  try {
    const walk = (x) => {
      if (Array.isArray(x)) { x.forEach(walk); return; }
      if (!x || typeof x !== "object") return;
      if (x.say != null && x.say !== false) {
        const a = tm(x.t ?? 0), len = typeof x.say === "number" ? x.say : (x.say && x.say.dur) || d0;
        out.push([s0 + a - 0.2, s0 + a + len + 0.2]);
      }
      for (const v of Object.values(x)) if (v && typeof v === "object") walk(v);
    };
    walk(e);
  } catch { return null; }
  return out;
}

/** Parse a built project once → model for blockHash() */
export function buildModel(src) {
  const index = fs.readFileSync(path.join(src, "index.html"), "utf8");
  const mainTag = index.match(/<div\b[^>]*data-composition-id="main"[^>]*>/)[0];
  const fps = Number(attr(mainTag, "data-fps") || 30), duration = Number(attr(mainTag, "data-duration"));
  const fh = (rel) => hashFile(path.join(src, rel));
  const global = [];
  for (const m of index.matchAll(/<script\b[^>]*src="(assets\/[^"]+)"/g)) if (!/\/data\.js$/.test(m[1])) global.push(`${m[1]}=${fh(m[1])}`);
  let plates = {}, env = null;
  const dataRel = index.match(/<script\b[^>]*src="(assets\/[^"]*data\.js)"/)?.[1];
  if (dataRel) {
    const ctx = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(src, dataRel), "utf8"), ctx);
    const D = Object.values(ctx.window)[0] || {};
    for (const [k, v] of Object.entries(D)) {
      if (k === "plates") plates = Object.fromEntries(Object.entries(v).map(([id, p]) => [id, sha(JSON.stringify(p)) + "|" + (fs.existsSync(path.join(src, `assets/img/h2/${id}.jpg`)) ? fh(`assets/img/h2/${id}.jpg`) : "")]));
      else if (k === "env" && Array.isArray(v?.v)) env = { fps: Math.round(v.fps || fps), v: v.v, norm: v.norm || null };
      else global.push(`data.${k}=${sha(JSON.stringify(v))}`);
    }
  }
  const noAudio = index.replace(/<audio\b[^>]*>(?:\s*<\/audio>)?/g, "");
  const comps = [parseComp(noAudio.replace(/(<div\b[^>]*data-composition-id="main"[^>]*?)\s+data-duration="[^"]*"/, "$1"), 0, duration, "index.html", (t) => /data-composition-(?:id="main"|src=)/.test(t))];
  const hosts = [];
  for (const m of index.matchAll(/<div\b[^>]*data-composition-src="([^"]*)"[^>]*>/g)) {
    const s = Number(attr(m[0], "data-start")), d = Number(attr(m[0], "data-duration"));
    hosts.push({ s, d, file: m[1] });
    const html = fs.readFileSync(path.join(src, m[1]), "utf8").replace(/<audio\b[^>]*>(?:\s*<\/audio>)?/g, "");
    comps.push(parseComp(html, s, d, m[1], () => false));
  }
  const mainElems = comps[0].elems.map((e) => [e.s, e.s + e.d]);
  // sound: every <audio> tag (attributes + file) — the soundtrack is cached apart from the picture
  const tags = [...index.matchAll(/<audio\b[^>]*>/g)].map((m) => m[0]);
  for (const h of hosts) for (const m of fs.readFileSync(path.join(src, h.file), "utf8").matchAll(/<audio\b[^>]*>/g)) tags.push(m[0]);
  const audio = sha(tags.map((t) => t + "=" + (attr(t, "src") ? fh(attr(t, "src")) : "")).sort().join("\n") + "|" + duration);
  // env5 (2026-11-13, owner: "why re-render everything for a fix in the first block?"): with a STORED normalisation (env.json
  // `norm`, envelope.py), the mouths of a block follow from (a) the voice lines spoken in its shots, (b) where each line sits
  // relative to its shot, (c) the say windows and (d) the norm — so the block is keyed by those instead of the per-frame values.
  // A block moved by a fraction of a frame (any re-voiced line earlier) samples the same voice ≤ ½ frame apart (invisible) and
  // now keeps its hash; a re-voiced line INSIDE the block changes its wav hash and still re-renders. Builds without `norm` (every
  // episode rendered before this date) keep env3, so their caches stay valid.
  let voice = null;
  if (env?.norm) {
    try {
      const ep = path.dirname(src);
      const sj = JSON.parse(fs.readFileSync(path.join(ep, "shots.json"), "utf8"));
      const tl = JSON.parse(fs.readFileSync(path.join(ep, "timeline.json"), "utf8"));
      const at = new Map((tl.entries || []).map((e) => [e.id, e]));
      const shotLines = new Map(sj.shots.map((s) => [s.id, (s.lines || []).map((id) => {
        const e = at.get(id), wav = path.join(ep, "voice", "lines", `${id}.wav`);
        return { id, start: e ? e.start : null, end: e ? e.end : null, wav: fs.existsSync(wav) ? hashFile(wav) : "" };
      })]));
      voice = { shotLines, norm: sha(JSON.stringify(env.norm)) };
    } catch { voice = null; }
  }
  return { src, fps, duration, frames: frameCount(duration, fps), global: sha(global.sort().join("\n")), plates, env, voice, comps, mainElems, audio, fh };
}

/** Hash of frames [f0, f1); `out` (array) receives the signature lines (render-chunks keeps them as <hash>.sig.txt) */
// t0 (H2-E027 2026-11-05): the block's EXACT start = its anchor shot's start + offset. A shift by a non-whole number of frames
// (every re-voiced line) moved every element 0–½ frame against the rounded f0 / fps and no moved block matched; relative to
// the anchor the times are shift-invariant. Default f0 / fps (block 0 and the seed: anchorOf(f0) gives exactly that).
export function blockHash(M, f0, f1, t0, out) {
  const T0 = t0 ?? f0 / M.fps, T1 = T0 + (f1 - f0) / M.fps, rel = (x) => (x - T0).toFixed(3);
  const parts = [`v2|${M.global}|${f1 - f0}`], twd = []; // twd: sig-only lines (never hashed)
  for (const c of M.comps) {
    if (c.start >= T1 || c.start + c.dur <= T0) continue;
    parts.push(`comp ${c.file === "index.html" ? "main" : "seg"} ${c.stat}`);
    const ids = new Set();
    for (const e of c.elems) {
      if (e.s >= T1 || e.s + e.d <= T0) continue;
      ids.add(e.id);
      parts.push(`el ${rel(e.s)} ${e.d.toFixed(3)} ${sha(e.text)} ${e.files.map((f) => M.fh(f)).join(",")}`);
    }
    for (const l of c.lines) {
      const mine = l.sel && [...ids].some((id) => id && (l.sel === id || l.sel.startsWith(id + "-") || l.sel.startsWith(id + " ")));
      if (!mine && !(l.p >= T0 - 60 && l.p < T1)) continue;
      parts.push(`tw ${rel(l.p)} ${sha(l.text)} ${(l.files || []).map((f) => M.fh(f)).join(",")}`);
      if (l.durs) twd.push(`twd ${parts.length - 1} ${l.dn} ${l.durs.map((d) => d.toFixed(3)).join(" ")}`);
    }
    for (const s of c.stage) {
      if (s.s >= T1 || s.s + s.d <= T0) continue;
      const refs = [...new Set(s.json.match(/"[\w-]+"/g) || [])].map((x) => x.slice(1, -1)).filter((x) => M.plates[x]).sort();
      parts.push(`st ${rel(s.s)} ${s.d.toFixed(3)} ${sha(s.json)} ${refs.map((p) => `${p}=${M.plates[p]}`).join(",")}`);
    }
  }
  if (M.env && M.voice) {
    // env5: the say windows (relative times, fuzzy-matched like every other time) + per talking shot its lines (relative start,
    // end, wav hash) + the stored norm. An unparsed stage entry falls back to env3 below.
    const toks = [], seen = new Set();
    let unparsed = false;
    for (const c of M.comps) for (const s of c.stage) {
      if (s.s >= T1 || s.s + s.d <= T0) continue;
      if (s.say == null) { unparsed = true; continue; }
      if (!s.say.length) continue;
      for (const [w0, w1] of s.say) toks.push("w", rel(Math.max(w0, T0)), rel(Math.min(w1, T1)));
      const id = s.json.match(/"id":"([^"]+)"/)?.[1];
      if (id && !seen.has(id)) {
        seen.add(id);
        for (const l of M.voice.shotLines.get(id) || []) toks.push("L", l.id, l.start == null ? "x" : rel(l.start), l.end == null ? "x" : rel(l.end), l.wav || "x");
      }
    }
    if (!unparsed) parts.push(`env5 ${M.voice.norm} ${toks.join(" ")}`);
  }
  if (M.env && !(M.voice && parts.some((p) => p.startsWith("env5 ")))) {
    // only the talking frames (sayWindows); an unparsed stage entry (say null) hashes the whole block as before
    const wins = [];
    let all = false;
    for (const c of M.comps) for (const s of c.stage) {
      if (s.s >= T1 || s.s + s.d <= T0) continue;
      if (s.say == null) all = true; else wins.push(...s.say);
    }
    const ef = M.env.fps, a = Math.floor(T0 * ef), b = Math.ceil(T1 * ef);
    if (all) parts.push(`env ${sha(JSON.stringify(M.env.v.slice(a, b)))}`);
    else {
      const keep = [];
      for (const [w0, w1] of wins) {
        const i0 = Math.max(a, Math.floor(w0 * ef)), i1 = Math.min(b, Math.ceil(w1 * ef));
        if (i1 > i0) keep.push(`${i0 - a}:${M.env.v.slice(i0, i1).join(",")}`);
      }
      parts.push(`env3 ${sha(keep.join("|"))}`);
    }
  }
  if (Array.isArray(out)) out.push(...parts, ...twd);
  if (process.env.CHUNK_DEBUG) fs.appendFileSync(process.env.CHUNK_DEBUG, `== ${f0}-${f1}\n${parts.join("\n")}\n`);
  return sha(parts.join("\n"));
}

// Two block signatures that differ only by timeline rounding (a re-voiced line re-times every later shot by ±1 ms; pixels
// unchanged) — H2-E027 2026-11-05. Same lines, same tokens; numeric tokens may differ by `tol` seconds.
export function sigMatch(a0, b0, tol = 0.004) {
  // `twd` lines (2026-11-22) are kept apart: a signature without them (a block cached before) compares exactly as before
  const isD = (l) => l.startsWith("twd "), a = a0.filter((l) => !isD(l)), b = b0.filter((l) => !isD(l));
  const dmap = (L) => new Map(L.filter(isD).map((l) => { const t = l.split(" "); return [Number(t[1]), t.slice(2)]; }));
  const da = dmap(a0), db = dmap(b0);
  const num = (x, y) => x === y || (/^-?\d+\.\d+$/.test(x) && /^-?\d+\.\d+$/.test(y) && Math.abs(Number(x) - Number(y)) <= tol + 1e-9);
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    const x = a[i].split(" "), y = b[i].split(" ");
    if (x.length !== y.length) return false;
    // a tween whose text differs only by its durations (each within tol): the blanked texts' hashes are equal
    const twOk = x[0] === "tw" && y[0] === "tw" && da.has(i) && db.has(i) && da.get(i).length === db.get(i).length && da.get(i)[0] === db.get(i)[0] && da.get(i).slice(1).every((d, k) => num(d, db.get(i)[k + 1]));
    for (let j = 0; j < x.length; j++) {
      if (x[j] === y[j]) continue;
      if (twOk && j === 2) continue; // the text hash
      if (!num(x[j], y[j])) return false;
    }
  }
  return true;
}
