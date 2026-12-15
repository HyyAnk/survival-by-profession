// H3 block render cache — the model of one built H3 episode composition (pipeline/h3/episode.mjs → <chunk>/video/), its
// blocks, their content hashes and the block compositions (docs/render-patch-cache.md "H3").
//
// A block = a time window of the composition, edges at the places' first frames (+ opaque card windows), long places split.
// Its hash covers EVERYTHING its frames read, taken from the built video/ folder (exactly what the renderer sees):
//   global   engine + vendor (assets/h3, assets/vendor), textures, the composition template (index.html without its clips,
//            audio, timing constants and tweens), any file no place or overlay owns            → every block
//   place    every file of assets/places/<id>/ (scene / world / cast JSON, city layout + terrain shade + far city), the
//            rig models that cast loads (engine rigAssetsFor), the City Kit (video/atlas/kit) if the place uses it,
//            its start / length / fades RELATIVE to the block                                    → the blocks it is in
//   overlay  every clip element (situation bar, card, scorecard, file-closed…) in the window: its HTML, its tweens, its
//            overlay window, the images it shows, the places a capture binding photographs — times relative to the block
//   shows, master fades, frame size / rate / count
// Every time is relative to the block's first frame, so a block whose content only MOVED (a line earlier got longer; places
// start on whole frames since 2026-12-11) has the same hash and is reused. Anything the parse does not understand only goes
// into the global hash (a needless re-render), never makes two different blocks equal.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

export const fix = (v) => (Math.abs(v) < 5e-10 ? 0 : v).toFixed(9).replace(/\.?0+$/, "");
const sha = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 16);

// ---------------------------------------------------------------- file hashes (memo per path|size|mtime|ctime, persisted)
let FH = null, FH_FILE = null, FH_DIRTY = false;
export function useHashCache(file, { refresh = false } = {}) {
  FH_FILE = file;
  FH_DIRTY = false;
  FH = {};
  if (refresh) return;
  try {
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    if (saved && typeof saved === "object" && !Array.isArray(saved)) FH = saved;
  } catch (error) { if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error; }
}
export function saveHashCache() {
  if (FH_FILE && FH_DIRTY) { try { fs.writeFileSync(FH_FILE, JSON.stringify(FH)); } catch { /* only a speed-up */ } FH_DIRTY = false; }
}
export function hashFile(p) {
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) return "missing";
  FH = FH || {};
  const st = fs.statSync(p), k = `${p}|${st.size}|${st.mtimeMs}|${st.ctimeMs}`;
  if (!/^[a-f0-9]{16}$/.test(FH[k])) {
    const h = crypto.createHash("sha1"), fd = fs.openSync(p, "r"), buf = Buffer.allocUnsafe(1 << 22);
    let n;
    try {
      while ((n = fs.readSync(fd, buf, 0, buf.length)) > 0) h.update(buf.subarray(0, n));
    } finally { fs.closeSync(fd); }
    FH[k] = h.digest("hex").slice(0, 16);
    FH_DIRTY = true;
  }
  return FH[k];
}
function walk(dir, rel = "", out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) walk(path.join(dir, e.name), r, out);
    else out.push(r);
  }
  return out;
}
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];

// ---------------------------------------------------------------- the model of one built composition
/** Parse <chunk>/video (built by pipeline/h3/episode.mjs). Throws on a composition this module does not know. */
export async function loadModel(videoDir) {
  const entry = path.join(videoDir, "index.html");
  const sourceStamp = (p) => {
    const stat = fs.statSync(p);
    return `${stat.size}/${stat.mtimeMs}/${stat.ctimeMs}`;
  };
  const stamps = new Map([[entry, sourceStamp(entry)]]);
  function assertCurrent() {
    for (const [p, stamp] of stamps) {
      if (stamp !== sourceStamp(p)) throw new Error(`Built input changed during render: ${p}. Finish the build and retry.`);
    }
  }
  const html = fs.readFileSync(path.join(videoDir, "index.html"), "utf8");
  const mainOpen = html.match(/<div\b[^>]*data-composition-id="main"[^>]*>/);
  if (!mainOpen) throw new Error(`${videoDir}/index.html: no main composition`);
  const cst = (name) => {
    const m = html.match(new RegExp(`^\\s*const ${name} = (.*);\\s*$`, "m"));
    if (!m) throw new Error(`${videoDir}/index.html: no \`const ${name}\` — not an H3 episode composition (pipeline/h3/episode.mjs)`);
    return { value: JSON.parse(m[1]), line: m[0] };
  };
  const C = Object.fromEntries(["DURATION", "PLACES", "SHOWS", "OVERLAY_WINDOWS", "CAPTURE_BINDINGS", "MASTER_FADE_IN", "MASTER_FADE_OUT"].map((n) => [n, cst(n)]));
  const fps = Number(attr(mainOpen[0], "data-fps")) || 30, W = Number(attr(mainOpen[0], "data-width")) || 1920, H = Number(attr(mainOpen[0], "data-height")) || 1080;
  const duration = Number(C.DURATION.value);
  const raw = duration * fps, rr = Math.round(raw);
  const frames = Math.abs(raw - rr) <= 1e-6 ? rr : Math.ceil(raw); // = HyperFrames' frame count (lib/render-state.mjs frameCount)

  // top-level children of main: <div …data-start…> clips (balanced), <audio> tags; everything else stays in the template
  const elems = [], audios = [];
  const body0 = mainOpen.index + mainOpen[0].length;
  const tok = /<div\b[^>]*>|<\/div>|<audio\b[^>]*>(?:\s*<\/audio>)?/g;
  tok.lastIndex = body0;
  let depth = 0, cur = null, m, mainEnd = -1;
  while ((m = tok.exec(html))) {
    const t = m[0];
    if (t.startsWith("<audio")) { if (depth === 0) audios.push({ a: m.index, b: m.index + t.length, tag: t }); continue; }
    if (t === "</div>") {
      if (depth === 0) { mainEnd = m.index; break; }
      depth--;
      if (depth === 0 && cur) { cur.b = m.index + t.length; cur.html = html.slice(cur.a, cur.b); elems.push(cur); cur = null; }
      continue;
    }
    if (depth === 0 && /\bdata-start="/.test(t)) cur = { a: m.index, tag: t, id: attr(t, "id"), s: Number(attr(t, "data-start")), d: Number(attr(t, "data-duration") ?? duration) };
    depth++;
  }
  if (mainEnd < 0) throw new Error(`${videoDir}/index.html: main composition not closed`);
  const placeIds = new Set(C.PLACES.value.map((p) => p.id));
  for (const e of elems) {
    e.place = e.id?.startsWith("clip-") && placeIds.has(e.id.slice(5)) ? e.id.slice(5) : null;
    e.ids = [...e.html.matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]);
    e.win = C.OVERLAY_WINDOWS.value.find((w) => w.id === e.id) || null;
  }
  const rootOf = new Map();
  for (const e of elems) for (const id of e.ids) if (!rootOf.has(id)) rootOf.set(id, e);

  // the overlay timeline: single-line tl.<method>("#id…", …, POS); lines → their root element; the rest stays template
  const tl0 = html.indexOf("const tl = gsap.timeline({ paused: true });"), tl1 = html.indexOf("let lastT", tl0);
  const tweens = [];
  let tplJs = "";
  if (tl0 > 0 && tl1 > tl0) {
    for (const line of html.slice(tl0, tl1).split("\n")) {
      const mm = line.match(/^(\s*tl\.\w+\(\s*"#([\w-]+)[^\n]*,\s*)([-\d.]+)(\s*\);\s*)$/);
      const root = mm ? rootOf.get(mm[2]) : null;
      if (mm && root && !root.place) tweens.push({ root: root.id, pos: Number(mm[3]), pre: mm[1].trim(), post: mm[4].trim() });
      else tplJs += line + "\n";
    }
  }
  // template = index.html without the clips, audio tags, timing constants and the attributed tweens
  const cuts = [...elems, ...audios].sort((x, y) => x.a - y.a);
  let tpl = "", at = 0;
  for (const c of cuts) { tpl += html.slice(at, c.a); at = c.b; }
  tpl += html.slice(at);
  if (tl0 > 0 && tl1 > tl0) tpl = tpl.replace(html.slice(tl0, tl1), tplJs);
  for (const c of Object.values(C)) tpl = tpl.replace(c.line, "");
  // the total length only matters to the last block (its `end@` / `mfo` lines), not to the template every block shares
  tpl = tpl.replace(mainOpen[0], mainOpen[0].replace(/data-duration="[^"]*"/, "data-duration"));

  // the files: global / per place / models / kit / city / images / audio
  const files = walk(videoDir).filter((r) => !/^(\.hyperframes|renders|node_modules)\//.test(r) && !/(^|\/)_blk_/.test(r) && !["index.html", "hyperframes.json", "package.json"].includes(r));
  const placeFiles = {}, models = {}, city = {}, imgs = new Set(), kit = [], global = {};
  for (const r of files) {
    let q;
    if (/^assets\/(audio|sfx)\//.test(r)) continue;
    if ((q = r.match(/^assets\/places\/([^/]+)\//))) { (placeFiles[q[1]] = placeFiles[q[1]] || []).push(r); continue; }
    if ((q = r.match(/^assets\/models\/([^/]+)\.glb$/))) { models[q[1]] = r; continue; }
    if ((q = r.match(/^assets\/city\/([^.]+)\./))) { (city[q[1]] = city[q[1]] || []).push(r); continue; }
    if (/^atlas\/kit\//.test(r)) { kit.push(r); continue; }
    if (/^assets\/img\//.test(r)) { imgs.add(r); continue; }
    global[r] = null;
  }
  const H_ = (r) => {
    const file = path.join(videoDir, r);
    if (!stamps.has(file) && fs.existsSync(file)) stamps.set(file, sourceStamp(file));
    return hashFile(file);
  };
  const refs = (txt) => [...new Set([...txt.matchAll(/\bassets\/[^"')\s]+/g)].map((x) => decodeURI(x[0])))];

  // per place: its files, its rig models, the kit if it uses it
  let rigAssetsFor = null;
  try { ({ rigAssetsFor } = await import(pathToFileURL(path.join(videoDir, "assets", "h3", "assets.js")).href)); } catch { /* models → global */ }
  const usedModels = new Set(), usedCity = new Set();
  const kitHash = kit.length ? sha(kit.sort().map((r) => `${r} ${H_(r)}`).join("\n")) : null;
  const places = {};
  for (const p of C.PLACES.value) {
    const pf = (placeFiles[p.id] || []).sort();
    const rd = (n) => { try { return JSON.parse(fs.readFileSync(path.join(videoDir, "assets", "places", p.id, n), "utf8")); } catch { return null; } };
    const world = rd("world.json") || {}, cast = rd("cast.json") || {}, scene = rd("scene.json") || {};
    const entries = Array.isArray(cast.actors) ? cast.actors.map((a) => [a.id, a]) : Object.entries(cast.actors || {});
    let mods = null;
    if (rigAssetsFor && entries.length) { try { mods = [...rigAssetsFor(entries, scene)].sort(); } catch { mods = null; } }
    if (mods) for (const n of mods) usedModels.add(n);
    const usesKit = Boolean(world.city?.layout) || entries.some(([, a]) => a.items?.length) || (world.prefabs || []).some((x) => x?.type === "kit_item") || (scene.items || []).length > 0 || (scene.vehicles || []).some((v) => v.model);
    if (world.city?.layout) usedCity.add(world.city.layout);
    const cityFiles = world.city?.layout ? (city[world.city.layout] || []).sort() : [];
    places[p.id] = {
      ...p,
      layout: world.city?.layout || null,
      files: Object.fromEntries(pf.map((r) => [r.slice(`assets/places/${p.id}/`.length), H_(r)])),
      hash: sha([
        ...pf.map((r) => `${r.slice(`assets/places/${p.id}/`.length)} ${H_(r)}`),
        `models ${mods ? mods.map((n) => `${n}:${models[n] ? H_(models[n]) : "missing"}`).join(",") : "all"}`,
        `city ${cityFiles.map((r) => `${r}:${H_(r)}`).join(",")}`,
        `kit ${usesKit ? kitHash || "none" : "-"}`,
      ].join("\n")),
      kit: usesKit,
    };
  }
  // what nobody claims is global: models no cast loads (or all of them when the engine list is unknown), unused city files,
  // the kit when no place declares it, images no clip shows (the template's own images are hashed with it)
  const elemRefs = new Set(elems.flatMap((e) => refs(e.html)));
  for (const [n, r] of Object.entries(models)) if (!rigAssetsFor || !usedModels.has(n)) global[r] = null;
  for (const [l, rs] of Object.entries(city)) if (!usedCity.has(l)) for (const r of rs) global[r] = null;
  if (kit.length && !Object.values(places).some((p) => p.kit)) for (const r of kit) global[r] = null;
  for (const r of imgs) if (!elemRefs.has(r)) global[r] = null;
  for (const r of refs(tpl)) if (fs.existsSync(path.join(videoDir, r)) && fs.statSync(path.join(videoDir, r)).isFile()) global[r] = null;
  for (const r of Object.keys(global)) global[r] = H_(r);
  const globalFiles = { "index.html (template)": sha(tpl), ...global };
  const globalHash = sha(Object.keys(globalFiles).sort().map((k) => `${k} ${globalFiles[k]}`).join("\n"));

  // the soundtrack: every <audio> tag + its file (picture blocks never carry sound)
  const audioSig = sha(audios.map((x) => `${x.tag} ${H_(attr(x.tag, "src") || "")}`).join("\n") + `\n${frames}`);

  return {
    videoDir, html, fps, W, H, duration, frames, C, elems, audios, tweens, places, globalHash, globalFiles, audioSig, assertCurrent,
    imgHash: (r) => H_(r), refs, mainOpen: mainOpen[0],
  };
}

// ---------------------------------------------------------------- blocks
/** Block edges (frames): 0, every place's first frame, opaque card windows; < min s merged into the one before, > max s split. */
export function planBlocks(M, { min = 8, max = 150, target = 90 } = {}) {
  const fps = M.fps, total = M.frames, F = (t) => Math.round(t * fps);
  let edges = [0];
  for (const p of M.C.PLACES.value) edges.push(F(p.start));
  for (const w of M.C.OVERLAY_WINDOWS.value) if (w.opaque) edges.push(F(w.start), F(w.end));
  edges = [...new Set(edges.filter((f) => f >= 0 && f < total))].sort((a, b) => a - b);
  // a card window (opaque: scorecard, file-closed, series-open) stays a block of its own however short: its capture bindings
  // mount every place they photograph, the place under it then renders alone (owner-visible: fewer places in one page)
  const cards = M.C.OVERLAY_WINDOWS.value.filter((w) => w.opaque).map((w) => [F(w.start), F(w.end)]);
  const isCard = (f0, f1) => cards.some(([a, b]) => f0 >= a && f1 <= b);
  const out = [];
  for (let i = 0; i < edges.length; i++) {
    const f0 = edges[i], f1 = edges[i + 1] ?? total, card = isCard(f0, f1);
    if (out.length && !card && !out[out.length - 1].card && f1 - f0 < min * fps) { out[out.length - 1].f1 = f1; continue; }
    out.push({ f0, f1, card });
  }
  if (out.length > 1 && !out[0].card && !out[1].card && out[0].f1 - out[0].f0 < min * fps) { out[1].f0 = out[0].f0; out.shift(); }
  const res = [];
  for (const b of out) {
    const n = Math.max(1, Math.ceil((b.f1 - b.f0) / (max * fps)) > 1 ? Math.round((b.f1 - b.f0) / (target * fps)) : 1);
    for (let k = 0; k < n; k++) res.push({ f0: b.f0 + Math.round(((b.f1 - b.f0) * k) / n), f1: b.f0 + Math.round(((b.f1 - b.f0) * (k + 1)) / n), card: b.card });
  }
  return res;
}

const inWin = (s, e, T0, T1) => s < T1 - 1e-9 && e > T0 + 1e-9;

/** The block's signature lines + hash, and the places its composition mounts. `global` overrides M.globalHash (--ignore-global). */
export function blockSig(M, f0, f1, { global = M.globalHash, barRenderer } = {}) {
  const fps = M.fps, T0 = f0 / fps, T1 = f1 / fps;
  const r = (t) => ((t - T0) * fps).toFixed(3); // time → frames from the block's first frame
  const span = (s, e) => `${s <= T0 + 1e-9 ? "<" : r(s)}..${e >= T1 - 1e-9 ? ">" : r(e)}`;
  const lines = [`frame ${fps} ${M.W}x${M.H} n=${f1 - f0}`, `global ${global}`];
  const mount = new Set(), placesIn = [];
  // the places SHOWN on a frame of the window — the page's own placeAt (the later place wins an overlap)
  const PL = M.C.PLACES.value, shown = new Set();
  for (let f = f0; f < f1; f++) {
    const t = f / fps;
    for (let i = PL.length - 1; i >= 0; i--) if (t >= PL[i].start - 1e-6) { if (t <= PL[i].start + PL[i].duration + 1e-6) shown.add(PL[i].id); break; }
  }
  for (const p of PL) {
    if (!shown.has(p.id)) continue;
    const P = M.places[p.id];
    lines.push(`place ${p.id} start@${r(p.start)} dur=${Number(p.duration).toFixed(4)} fade=${p.fadeIn ?? 0}/${p.fadeOut ?? 0} ${P.hash}`);
    mount.add(p.id);
    placesIn.push(p.id);
  }
  const roots = new Set();
  // an overlay counts when it is up on a FRAME of the block (the page shows it for start − 1e-4 ≤ t < end − 1e-4): a card that
  // starts 1 ms before the block's first frame is not in the block before it
  const onFrame = (s, e) => Math.max(f0, Math.ceil((s - 1e-4) * fps - 1e-9)) < Math.min(f1, Math.ceil((e - 1e-4) * fps - 1e-9));
  for (const e of M.elems) {
    if (e.place) continue;
    const s = e.win ? Math.min(e.s, e.win.start) : e.s, end = e.win ? Math.max(e.s + e.d, e.win.end) : e.s + e.d;
    if (!onFrame(s, end)) continue;
    roots.add(e.id);
    const canon = e.html.replace(/data-start="[^"]*"/, "data-start").replace(/data-duration="[^"]*"/, "data-duration");
    const imgs = M.refs(e.html).map((x) => `${x}:${M.imgHash(x)}`).join(",");
    lines.push(`el ${e.id} ${span(e.s, e.s + e.d)} win=${e.win ? `${span(e.win.start, e.win.end)}${e.win.opaque ? "!" : ""}` : "-"} ${sha(canon)} img=${imgs || "-"}`);
    for (const t of M.tweens) if (t.root === e.id) lines.push(`tw ${t.pre}@${r(t.pos)}${t.post}`);
  }
  // Invalidate old crops only where the score panel is actually visible.
  if (roots.has("h3-scorecard")) lines.push("scorecard full-frame-v1");
  if (barRenderer && [...roots].some((id) => /^h3-bar-\d+$/.test(id))) {
    lines.push(`sitbar ${barRenderer}`);
  }
  for (const c of M.C.CAPTURE_BINDINGS.value) {
    const root = M.elems.find((e) => e.ids.includes((c.selector.match(/#([\w-]+)/) || [])[1]));
    if (!root || !roots.has(root.id)) continue;
    lines.push(`cap ${c.selector} ${c.placeId}@${c.at}${c.recapGrade ? " recap" : ""} ${M.places[c.placeId]?.hash || "missing"}`);
    mount.add(c.placeId);
  }
  for (const s of M.C.SHOWS.value) {
    const a = s.t0 ?? s.t ?? 0, b = s.t1 ?? s.end ?? 1e9;
    if (!onFrame(a, b)) continue;
    const o = { ...s };
    for (const k of ["t0", "t1", "t", "end"]) if (o[k] != null) o[k] = `@${r(o[k])}`;
    lines.push(`show ${JSON.stringify(o)}`);
  }
  const mfi = Number(M.C.MASTER_FADE_IN.value), mfo = Number(M.C.MASTER_FADE_OUT.value), D = M.duration;
  if (mfi > 0 && T0 < mfi) lines.push(`mfi ${r(mfi)}`);
  if (mfo > 0 && T1 > D - mfo) lines.push(`mfo ${r(D - mfo)} end@${r(D)}`);
  if (T1 >= D - 1e-9) lines.push(`end@${r(D)}`);
  return { lines, hash: sha(lines.join("\n")), mount: [...mount], places: placesIn, roots: [...roots] };
}

/** The block as its own composition: the same document, played from T0 for (f1 − f0) frames — the H3 clock is shifted
 *  (no time inside the page is rewritten), clips shifted / parked for HyperFrames, only the places it shows (+ the places a
 *  card in it photographs) mounted, no <audio>. */
export function blockHtml(M, f0, f1, mount) {
  const fps = M.fps, T0 = f0 / fps, len = (f1 - f0) / fps;
  let h = "", at = 0;
  const cuts = [...M.elems.map((e) => ({ ...e, kind: "el" })), ...M.audios.map((a) => ({ ...a, kind: "audio" }))].sort((x, y) => x.a - y.a);
  for (const c of cuts) {
    h += M.html.slice(at, c.a);
    at = c.b;
    if (c.kind === "audio") continue;
    const s = c.s, e = c.s + c.d;
    let tag = c.tag;
    if (!inWin(s, e, T0, T0 + len) || (c.place && !mount.includes(c.place))) tag = tag.replace(/data-start="[^"]*"/, `data-start="${fix(len + 10)}"`);
    else if (s < T0) tag = tag.replace(/data-start="[^"]*"/, 'data-start="0"').replace(/data-duration="[^"]*"/, `data-duration="${fix(Math.min(e, T0 + len) - T0)}"`);
    else tag = tag.replace(/data-start="[^"]*"/, `data-start="${fix(s - T0)}"`).replace(/data-duration="[^"]*"/, `data-duration="${fix(Math.min(e, T0 + len) - s)}"`);
    h += tag + c.html.slice(c.tag.length);
  }
  h += M.html.slice(at);
  const must = (from, to) => { if (!h.includes(from)) throw new Error(`block composition: no \`${from.trim().slice(0, 60)}\` in index.html — episode.mjs template changed, update pipeline/h3/blocks.mjs`); h = h.replace(from, to); };
  must(M.mainOpen, M.mainOpen.replace(/data-duration="[^"]*"/, `data-duration="${fix(len)}"`));
  must(M.C.PLACES.line, M.C.PLACES.line.replace(/= .*;/, `= ${JSON.stringify(M.C.PLACES.value.filter((p) => mount.includes(p.id)))};`));
  must(M.C.CAPTURE_BINDINGS.line, M.C.CAPTURE_BINDINGS.line.replace(/= .*;/, `= ${JSON.stringify(M.C.CAPTURE_BINDINGS.value.filter((c) => mount.includes(c.placeId)))};`) + `\n      const __T0 = ${fix(T0)}; // H3 block render (pipeline/h3/blocks.mjs): this composition is [${fix(T0)}, ${fix(T0 + len)}) of the episode`);
  must("renderDeterministic(0);", "renderDeterministic(__T0);");
  must("const t = Math.max(0, Math.min(DURATION, e.detail.time));", "const t = Math.max(0, Math.min(DURATION, e.detail.time + __T0));");
  must('window.__timelines["main"] = tl;', `const __blk = gsap.timeline({ paused: true });\n        __blk.add(tl.tweenFromTo(__T0, ${fix(T0 + len)}, { ease: "none" }), 0);\n        window.__timelines["main"] = __blk;`);
  return h;
}
