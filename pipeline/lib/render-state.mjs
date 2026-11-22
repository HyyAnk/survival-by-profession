// Render state: a fingerprint of the BUILT HyperFrames project (video/ or video_clean/) taken when a full render starts,
// saved in renders/.render_state.json after it finishes. render-patch.mjs compares the current build against it to find
// the time ranges that changed and re-renders only those (owner 2026-10-30).
//
// What is fingerprinted (all from the build, which is exactly what the renderer sees):
//   timing   main duration, segment hosts (start/duration), timeline.json entries — any move = full render
//   global   index.html outside hosts/audio, engine scripts (rig.js, stage.js), data.js cast/world → every shot
//   segment  each composition's frame (styles, template, script lines no clip owns) → the whole segment
//   clips    every element with class "clip": its HTML, the GSAP lines that target it, its H2Stage entry, the files it
//            references and the plates (data.js → plates[id] + the plate image) its stage names → its own time range
//   env      data.js env.v (per-frame narration level that drives talking mouths) hashed per second → that second
//   audio    every <audio>: attributes + file hash → re-mix the soundtrack (picture untouched)
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";

export const STATE_FILE = ".render_state.json";
const EPS = 0.0005;

const sha = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 16);
const fileHashes = new Map();
function hashFile(p) {
  if (!fs.existsSync(p)) return "missing";
  const st = fs.statSync(p);
  const k = `${p}|${st.size}|${st.mtimeMs}`;
  if (!fileHashes.has(k)) {
    const h = crypto.createHash("sha1");
    const fd = fs.openSync(p, "r");
    const buf = Buffer.allocUnsafe(1 << 22);
    let n;
    while ((n = fs.readSync(fd, buf, 0, buf.length)) > 0) h.update(n === buf.length ? buf : buf.subarray(0, n));
    fs.closeSync(fd);
    fileHashes.set(k, h.digest("hex").slice(0, 16));
  }
  return fileHashes.get(k);
}

const attrs = (tag) => {
  const o = {};
  for (const m of tag.matchAll(/([\w:-]+)=(?:"([^"]*)"|'([^']*)')/g)) o[m[1]] = m[2] ?? m[3];
  return o;
};
const num = (v) => (v == null || v === "" ? null : Number(v));
const ASSET = /assets\/[^"'\s)\\]+?\.(?:jpe?g|png|webp|svg|gif|mp4|webm|mov|wav|mp3|m4a|json|woff2?|ttf|otf)/gi;

/** Outer HTML of every <div class="… clip …"> (balanced <div> counting) → [{id, cls, a, html, from, to}] */
function clipElements(html) {
  const out = [];
  const re = /<div\b[^>]*>/g;
  let m;
  while ((m = re.exec(html))) {
    const a = attrs(m[0]);
    if (!a.id || !(a.class || "").split(/\s+/).includes("clip")) continue;
    let depth = 0, i = m.index;
    const tag = /<\/?div\b[^>]*>/g;
    tag.lastIndex = i;
    let t;
    while ((t = tag.exec(html))) {
      if (t[0].startsWith("</")) depth--;
      else if (!t[0].endsWith("/>")) depth++;
      if (depth === 0) break;
    }
    const to = t ? tag.lastIndex : html.length;
    out.push({ id: a.id, cls: a.class, a, html: html.slice(m.index, to), from: m.index, to });
    re.lastIndex = to; // nested clips belong to their outer clip
  }
  return out;
}

/** The H2Stage.segment(tl, "#segN", [ … ]) entries of a script line → array, or null */
function stageEntries(line) {
  const i = line.indexOf("H2Stage.segment(");
  if (i < 0) return null;
  const a = line.indexOf("[", i), b = line.lastIndexOf("]");
  try { return JSON.parse(line.slice(a, b + 1)); } catch { return null; }
}

/** Every string anywhere in a JSON value (plate ids, file names) */
function strings(v, out = new Set()) {
  if (typeof v === "string") out.add(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => strings(x, out));
  return out;
}

/**
 * Fingerprint of a built project directory. `epDir` gives timeline.json (timing check).
 * → { version, src, fps, duration, frames, hosts, timeline, global, segments, plates, env, audio }
 */
export function fingerprint(src, epDir) {
  const index = fs.readFileSync(path.join(src, "index.html"), "utf8");
  const mainTag = index.match(/<div\b[^>]*data-composition-id="main"[^>]*>/)?.[0];
  if (!mainTag) throw new Error(`no main composition in ${src}/index.html`);
  const ma = attrs(mainTag);
  const fps = Number(ma["data-fps"] || 30);
  const duration = Number(ma["data-duration"]);
  const fileHash = (rel) => hashFile(path.join(src, rel));

  // audio: every <audio> tag (main + compositions) — attributes and the file it plays
  const audioTags = [];
  // hosts: sub-compositions placed on the main timeline
  const hosts = [];
  let rest = index;
  for (const m of index.matchAll(/<audio\b[^>]*>(?:\s*<\/audio>)?/g)) {
    audioTags.push(m[0]);
    rest = rest.replace(m[0], "");
  }
  for (const m of index.matchAll(/<div\b[^>]*data-composition-src="[^"]*"[^>]*>(?:\s*<\/div>)?/g)) {
    const a = attrs(m[0]);
    hosts.push({ id: a["data-composition-id"], file: a["data-composition-src"], start: num(a["data-start"]), dur: num(a["data-duration"]) });
    rest = rest.replace(m[0], "");
  }

  // data.js (H2): global keys, per-plate entries, the mouth envelope
  const global = { main: sha(rest) };
  for (const m of index.matchAll(/<script\b[^>]*src="(assets\/[^"]+)"/g)) if (!/\/data\.js$/.test(m[1])) global[m[1]] = fileHash(m[1]);
  let plates = {}, env = null;
  const dataRel = index.match(/<script\b[^>]*src="(assets\/[^"]*data\.js)"/)?.[1];
  if (dataRel) {
    const ctx = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(src, dataRel), "utf8"), ctx);
    const D = Object.values(ctx.window)[0] || {};
    for (const [k, v] of Object.entries(D)) {
      if (k === "plates") plates = Object.fromEntries(Object.entries(v).map(([id, p]) => [id, sha(JSON.stringify(p))]));
      else if (k === "env" && Array.isArray(v?.v)) {
        const f = Math.round(v.fps || fps);
        env = { fps: f, blocks: [] };
        for (let i = 0; i < v.v.length; i += f) env.blocks.push(sha(JSON.stringify(v.v.slice(i, i + f))));
      } else global[`data.${k}`] = sha(JSON.stringify(v));
    }
  }
  const plateFile = (id) => {
    const rel = `assets/img/h2/${id}.jpg`;
    return fs.existsSync(path.join(src, rel)) ? fileHash(rel) : "";
  };

  const segments = {};
  for (const h of hosts) {
    const html = fs.readFileSync(path.join(src, h.file), "utf8");
    for (const m of html.matchAll(/<audio\b[^>]*>/g)) audioTags.push(m[0]);
    const si = html.lastIndexOf("<script");
    const body = si >= 0 ? html.slice(0, si) : html;
    const script = si >= 0 ? html.slice(si) : "";
    const clips = clipElements(body);
    const ids = clips.map((c) => c.id).sort((a, b) => b.length - a.length); // longest first: "#x-bar" before "#x"
    const owned = new Map(clips.map((c) => [c.id, []]));
    const frame = [];
    let cut = body;
    for (const c of [...clips].reverse()) cut = cut.slice(0, c.from) + cut.slice(c.to);
    frame.push(cut);
    for (const line of script.split("\n")) {
      const entries = stageEntries(line);
      if (entries) {
        for (const e of entries) {
          const id = String(e.sel || "").replace(/^#/, "");
          if (owned.has(id)) owned.get(id).push(JSON.stringify(e));
          else frame.push(JSON.stringify(e));
        }
        frame.push(line.slice(0, line.indexOf("[")) + line.slice(line.lastIndexOf("]") + 1));
        continue;
      }
      const hit = new Set();
      for (const sel of line.matchAll(/#([A-Za-z][\w-]*)/g)) {
        const id = ids.find((x) => sel[1] === x || (sel[1].startsWith(x) && !/[\w-]/.test(sel[1][x.length] || "")));
        if (id) hit.add(id);
      }
      if (hit.size) for (const id of hit) owned.get(id).push(line.trim());
      else frame.push(line.trim());
    }
    const recs = {};
    for (const c of clips) {
      const own = owned.get(c.id);
      const text = c.html + "\n" + own.join("\n");
      const files = [...new Set(text.match(ASSET) || [])].sort();
      const plateRefs = [...strings(own.map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean))].filter((s) => plates[s]).sort();
      const shot = own.map((x) => { try { return JSON.parse(x).shot?.id; } catch { return null; } }).find(Boolean);
      recs[c.id] = {
        s: +(h.start + Number(c.a["data-start"] || 0)).toFixed(4),
        d: +Number(c.a["data-duration"] || 0).toFixed(4),
        h: sha(text + "\n" + files.map((f) => `${f}=${fileHash(f)}`).join("\n") + "\n" + plateRefs.map((p) => `${p}=${plates[p]}|${plateFile(p)}`).join("\n")),
        ...((c.cls || "").split(/\s+/).includes("shot") ? { shot: shot || c.id } : {}),
        ...(plateRefs.length ? { plates: plateRefs } : {}),
      };
    }
    segments[h.id] = { start: h.start, dur: h.dur, frame: sha(frame.join("\n")), clips: recs };
  }

  const audio = sha(
    audioTags
      .map((t) => {
        const a = attrs(t);
        return JSON.stringify(Object.entries(a).sort()) + "=" + (a.src ? fileHash(a.src) : "");
      })
      .sort()
      .join("\n"),
  );

  const tlp = path.join(epDir, "timeline.json");
  const tl = fs.existsSync(tlp) ? JSON.parse(fs.readFileSync(tlp, "utf8")) : null;
  const timeline = tl ? { duration: tl.duration, entries: tl.entries.map((e) => [e.id, e.start, e.end ?? null]) } : null;

  return { version: 1, created: new Date().toISOString(), src: path.basename(src), fps, duration, frames: frameCount(duration, fps), hosts, timeline, global, segments, plates, env, audio };
}

/** HyperFrames' own rule (durationToFrameCount): nearest frame when within epsilon, else ceil */
export function frameCount(duration, fps) {
  const raw = duration * fps, r = Math.round(raw);
  return Math.abs(raw - r) <= 1e-6 ? r : Math.ceil(raw);
}

export function readState(rendersDir, kind) {
  const p = path.join(rendersDir, STATE_FILE);
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, "utf8"))[kind] || null;
}

export function writeState(rendersDir, kind, state, outputFile, extra = {}) {
  const p = path.join(rendersDir, STATE_FILE);
  const all = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : {};
  const st = fs.statSync(outputFile);
  all[kind] = { ...state, ...extra, output: { file: path.basename(outputFile), size: st.size, mtimeMs: st.mtimeMs } };
  fs.writeFileSync(p + ".tmp", JSON.stringify(all) + "\n");
  fs.renameSync(p + ".tmp", p);
}

const mmss = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}`;
export { mmss };

/**
 * Compare a saved state with the current one.
 * → { moved: [reasons], global: [names], ranges: [{start, end, why: Set, shots: Set}], audio: bool }
 */
export function diffStates(old, cur, { shots: forced = [] } = {}) {
  const moved = [];
  if (Math.abs(old.duration - cur.duration) > EPS) moved.push(`length ${mmss(old.duration)} → ${mmss(cur.duration)}`);
  if (old.fps !== cur.fps) moved.push(`fps ${old.fps} → ${cur.fps}`);
  const oh = Object.fromEntries(old.hosts.map((h) => [h.id, h]));
  for (const h of cur.hosts) {
    const o = oh[h.id];
    if (!o) moved.push(`new segment ${h.id}`);
    else if (Math.abs(o.start - h.start) > EPS || Math.abs(o.dur - h.dur) > EPS) moved.push(`segment ${h.id} ${mmss(o.start)}+${o.dur.toFixed(2)} → ${mmss(h.start)}+${h.dur.toFixed(2)}`);
  }
  if (old.hosts.length !== cur.hosts.length) moved.push(`segments ${old.hosts.length} → ${cur.hosts.length}`);
  if (old.timeline && cur.timeline) {
    const prev = new Map(old.timeline.entries.map((e) => [e[0], e]));
    let n = 0, first = null, big = 0;
    for (const e of cur.timeline.entries) {
      const o = prev.get(e[0]);
      const d = !o ? Infinity : Math.max(Math.abs(o[1] - e[1]), Math.abs((o[2] ?? o[1]) - (e[2] ?? e[1])));
      if (d > EPS) {
        n++;
        first ??= e;
        if (Number.isFinite(d)) big = Math.max(big, d);
      }
    }
    if (n || old.timeline.entries.length !== cur.timeline.entries.length)
      moved.push(`timeline.json: ${n} entries moved${first ? ` from ${first[0]} at ${mmss(first[1])}` : ""} (max ${big.toFixed(2)} s)`);
  }

  const global = Object.keys({ ...old.global, ...cur.global }).filter((k) => old.global[k] !== cur.global[k]);

  const spans = []; // [start, end, why, shot]
  const add = (s, d, why, shot) => d > 0 && spans.push([s, s + d, why, shot]);
  // --shots: a shot id (sh_s3_010) matches every clip built for it (seg3-sh-s3-010, …-bar, …-card) or a clip id
  const hits = new Set();
  const isForced = (f, id, c) => {
    const bare = id.replace(/^seg\d+-/, ""), n = String(f).replace(/_/g, "-");
    return f === c.shot || f === id || bare === n || bare.startsWith(n + "-");
  };
  const changedPlates = new Set(Object.keys({ ...old.plates, ...cur.plates }).filter((p) => old.plates[p] !== cur.plates[p]));
  for (const [sid, seg] of Object.entries(cur.segments)) {
    const os = old.segments[sid];
    if (!os || os.frame !== seg.frame) {
      add(seg.start, seg.dur, `${sid} frame (styles/template/script) changed`);
      for (const [id, c] of Object.entries(seg.clips)) for (const f of forced) if (isForced(f, id, c)) hits.add(f);
      continue;
    }
    for (const [id, c] of Object.entries(seg.clips)) {
      const o = os.clips[id];
      if (!o) add(c.s, c.d, `new ${id}`, c.shot);
      else if (o.h !== c.h || Math.abs(o.s - c.s) > EPS || Math.abs(o.d - c.d) > EPS) {
        add(o.s, o.d, `changed ${id}`, c.shot);
        add(c.s, c.d, `changed ${id}`, c.shot);
      } else {
        const pl = (c.plates || []).filter((p) => changedPlates.has(p));
        if (pl.length) add(c.s, c.d, `plate ${pl.join(", ")} (data.js) changed`, c.shot);
      }
      for (const f of forced)
        if (isForced(f, id, c)) {
          add(c.s, c.d, "--shots", c.shot || f);
          hits.add(f);
        }
    }
    for (const [id, o] of Object.entries(os.clips)) if (!seg.clips[id]) add(o.s, o.d, `removed ${id}`, o.shot);
  }
  if (old.env && cur.env) {
    const n = Math.max(old.env.blocks.length, cur.env.blocks.length);
    for (let i = 0; i < n; i++) if (old.env.blocks[i] !== cur.env.blocks[i]) add(i, 1, "narration level (talking mouths)");
  } else if (!!old.env !== !!cur.env) add(0, cur.duration, "narration level (talking mouths)");

  return { moved, global, spans, audio: old.audio !== cur.audio, unknownShots: forced.filter((f) => !hits.has(f)) };
}

/**
 * Turn changed spans into render ranges: each span grows to the shot cuts around it (the shot clips of the current
 * build), then ranges closer than `mergeGap` s are joined. → [{start, end, why: [..], shots: [..]}]
 */
export function rangesFromSpans(spans, cur, { mergeGap = 2 } = {}) {
  const shots = [];
  for (const seg of Object.values(cur.segments)) for (const c of Object.values(seg.clips)) if (c.shot) shots.push([c.s, c.s + c.d, c.shot]);
  shots.sort((a, b) => a[0] - b[0]);
  const grown = spans.map(([s, e, why, shot]) => {
    let a = Math.max(0, s), b = Math.min(cur.duration, e);
    const ids = new Set(shot ? [shot] : []);
    // a shot that only touches the span (rounded clip times, < 10 ms) does not pull its neighbour in
    const TOL = 0.01;
    for (const [x, y] of shots) {
      if (x <= a + TOL && y > a + TOL) a = Math.min(a, x);
      if (x < b - TOL && y >= b - TOL) b = Math.max(b, y);
    }
    for (const [x, y, id] of shots) if (x < b - TOL && y > a + TOL) ids.add(id);
    return { start: a, end: Math.min(b, cur.duration), why: new Set([why]), shots: ids };
  });
  grown.sort((x, y) => x.start - y.start);
  const out = [];
  for (const r of grown) {
    const last = out[out.length - 1];
    if (last && r.start <= last.end + mergeGap) {
      last.end = Math.max(last.end, r.end);
      r.why.forEach((w) => last.why.add(w));
      r.shots.forEach((s) => last.shots.add(s));
    } else out.push(r);
  }
  return out.map((r) => ({ ...r, why: [...r.why], shots: [...r.shots] }));
}
