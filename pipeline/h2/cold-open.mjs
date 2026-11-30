// Cold open (owner 2026-11-18, docs/script-agent-opening-hook-prompt.md, guide/set-pieces.md "Cold open") — Part 1's first scene
// ("> COLD OPEN · DAY 30 · …", [COLD] lines) RE-STAGES shots of the later scene it borrows, in this same episode, so the viewer sees the
// same pictures again when the story gets there.
//
//   node pipeline/h2/cold-open.mjs <ep> [--file h2/parts/p01.json] [--dry]
//
// Order: plan the later part (the full scene) → h2-merge → give each cold shot in p01.json `src: "<shot id>"` → this tool → h2-merge.
// Re-runnable: each run rebuilds the cold stages from their sources (re-run it whenever the source part changes).
// Shot fields (same as the sequel's recap-import): src, window: [t0, t1] (seconds of the source shot, default all of it), speed
// (default: the window fitted to this shot) or ramp: [[t, speed], …], hold (s still before it moves), override (deep-merged onto the
// copied stage: a closer cam, a crowd nearer …), keep_sfx (with your own `sfx`), share (relative length when one line has several
// pictures: ids `<line shot id>_1`, `_2` … split the line's shot in shots.json).
// What it writes: stage = the source stage ("%" times resolved against the SOURCE length, `say` → `chat`: the mouths must not follow
// the source line's voice) + `time: { offset, speed | ramp, hold?, dur }`, then `override`; sfx = the source cues inside the window,
// re-timed; `vseed: <source shot id>` (the engine's variety / rest / blink seeds = the source's: the same blows, falls and reach).
// The look (pass CO, owner 2026-11-20): every cold shot gets stage.look "cold_open" (letterbox 2.2:1, punchier grade, grain), the first
// opens out of black, the last freezes after the last cold line and runs backwards into the "N DAYS EARLIER" card; a "climax" music
// cue stops dead at the freeze (part.music_cues, cold: true). A part shot's `cold: {…}` tunes it, `cold: false` drops it.
// H2-E037 pass D2 (2026-11-30): the FLASH exit instead of freeze + rewind (h2/cast.json `cold_open_out: "flash"` and/or the last cold
// shot's `cold: { out: { flash: { t?, word?, at?, … } } }`): stage.cold.flash = { t (shot s, default the last cold line's last word), … }.
// It is still this story's own picture (no recap grade, no PREVIOUSLY tag).
// Checks: the source is on the cold open's day, the window stays inside the source, the cold open stops before the source scene's
// last shot (the outcome stays unseen), cold shots without `src` (staged by hand) are listed.
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, writeJson, parseArgs, log, CHANNEL_DIR } from "../lib/common.mjs";
import { srcSig } from "./cold-sig.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const DRY = !!args.dry;
const fileRel = String(args.file || "h2/parts/p01.json");
const fileP = path.resolve(dir, fileRel);
if (!fs.existsSync(fileP)) { console.error(`no ${fileRel}`); process.exit(2); }
const part = readJson(fileP);
const planP = path.join(dir, "shots.json");
const plan = readJson(planP, { shots: [] });
const epId = readJson(path.join(dir, "episode.json")).episode_id || path.basename(dir).split("_")[0];
const problems = [], notes = [];
const lib = readJson(path.join(CHANNEL_DIR, "audio", "library.json"), { items: [] });
const libItem = (name) => lib.items.find((x) => x.id === name);

// ---------- the time warp (same maths as stage.js H2R.warp and recap-import.mjs) ----------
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
function walk(node, fn) { if (Array.isArray(node)) node.forEach((v) => walk(v, fn)); else if (isObj(node)) { fn(node); for (const k of Object.keys(node)) walk(node[k], fn); } }
function sayToChat(stage) { walk(stage, (o) => { if (typeof o.say === "number" && o.t != null) { o.chat = o.say; delete o.say; } }); }
const durOf = (s) => Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4;
const dayOfBar = (bar) => { const m = /\bDAY\s+(\d+)/i.exec(String(bar || "")); return m ? +m[1] : null; };

// ---------- the cold scene ----------
const coldK = Object.keys(plan.scenes || {}).find((k) => /^\s*cold\s+open\b/i.test(String(plan.scenes[k].bar || "")));
if (!coldK) { console.error(`no "COLD OPEN" scene in shots.json (scenes[].bar) — ingest a script with a "> COLD OPEN · DAY N · …" bar, then run cut`); process.exit(2); }
const coldDay = dayOfBar(plan.scenes[coldK].bar);
const sceneOf = (s) => String(s.scene);
const planById = Object.fromEntries((plan.shots || []).map((s) => [s.id, s]));

// ---------- split a cold line's shot into its pictures (ids <line shot>_1, _2 …), as recap-import does ----------
let planChanged = false;
{
  const groups = {};
  for (const s of part.shots || []) { const m = /^(sh_.+)_(\d+)$/.exec(s.id || ""); if (s.src && m && !planById[s.id] && planById[m[1]]) (groups[m[1]] ||= []).push(s); }
  for (const [base, pieces] of Object.entries(groups)) {
    const b = planById[base], k = plan.shots.indexOf(b);
    if (sceneOf(b) !== String(coldK)) continue;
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
}

// ---------- the import ----------
let n = 0;
const lines = [];
const usedSrc = [];
for (const s of part.shots || []) {
  const here = planById[s.id];
  if (!here || sceneOf(here) !== String(coldK)) continue;
  if (!s.src) { if (s.stage) notes.push(`${s.id}: staged by hand (no src)`); else problems.push(`${s.id}: cold-open shot with neither src nor stage`); continue; }
  const [pe, sidSrc] = String(s.src).includes(":") ? String(s.src).split(":") : [epId, String(s.src)];
  if (pe !== epId) { problems.push(`${s.id}: src ${s.src} is another episode — a cold open borrows from this story (a sequel's recap uses recap-import)`); continue; }
  const src = planById[sidSrc];
  if (!src || !src.stage) { problems.push(`${s.id}: source ${sidSrc} has no stage in shots.json — plan its part and run h2-merge first`); continue; }
  if (sceneOf(src) === String(coldK)) { problems.push(`${s.id}: source ${sidSrc} is itself a cold-open shot`); continue; }
  const srcDay = dayOfBar(plan.scenes?.[sceneOf(src)]?.bar);
  if (coldDay != null && srcDay !== coldDay) problems.push(`${s.id}: source ${sidSrc} is on Day ${srcDay ?? "?"}, the cold open borrows Day ${coldDay}`);
  const sDur = durOf(src), D = s.reverse ? Math.max(0.05, (here.end ?? 0) - (here.start ?? 0)) : durOf(here); // reverse pieces are short (≈ 0.22 s): their real length
  const win = Array.isArray(s.window) ? s.window.map(Number) : [0, sDur];
  if (win[0] < 0 || win[1] > sDur + 0.01 || win[1] <= win[0]) problems.push(`${s.id}: window [${win}] outside ${sidSrc} (0–${sDur.toFixed(2)} s)`);
  const hold = +s.hold || 0;
  const time = { offset: +win[0].toFixed(3), hold, dur: +sDur.toFixed(3) };
  // owner 2026-11-20 (H2-E038): `reverse: true` = this piece plays its window BACKWARDS (the rewind montage after the freeze runs the
  // whole cold open back to its first picture): the clock starts at the window's END and runs down to its start; no sound of its own
  if (s.reverse) { time.offset = +win[1].toFixed(3); time.speed = -+((win[1] - win[0]) / Math.max(0.05, D - hold)).toFixed(4); }
  else if (Array.isArray(s.ramp) && s.ramp.length) time.ramp = s.ramp;
  else time.speed = +(s.speed ?? Math.max(0.2, Math.min(3, (win[1] - win[0]) / Math.max(0.2, D - hold)))).toFixed(4);
  if (!s.reverse && !time.ramp && time.speed < 1.0) notes.push(`${s.id}: plays ${sidSrc} SLOWER than it happened (×${time.speed}) — a cold open runs ×1.1–1.3: a shorter window, or split the line into two pictures`);
  const endClock = s.reverse ? win[0] : warp(time, D);
  if (endClock > sDur + 0.05) problems.push(`${s.id}: the stage clock reaches ${endClock.toFixed(2)} s, past ${sidSrc}'s end (${sDur.toFixed(2)} s) — lower speed / move the window`);
  else if (Math.abs(endClock - win[1]) > 0.35) notes.push(`${s.id}: plays ${sidSrc} ${win[0].toFixed(2)}→${endClock.toFixed(2)} s (window end ${win[1]})`);
  let stage = pct(clone(src.stage), sDur);
  sayToChat(stage);
  delete stage.transition; // the source's own way in (a wipe, a fade) does not belong to the cold cut
  stage.time = time;
  stage.vseed = (src.stage && src.stage.vseed) || src.id; // H2-E037 pass C4: the engine seeds variants by the SOURCE shot → the same fight
  if (s.override) stage = deepMerge(stage, s.override);
  s.stage = stage;
  s.src_sig = srcSig(src); // h2-merge warns when the source shot changed after this import (re-run cold-open)
  if (s.reverse) s.sfx = []; // the rewind sound covers it (build.mjs)
  else if (!(s.keep_sfx && s.sfx)) {
    const cues = [];
    for (const c0 of src.sfx || []) {
      const c = typeof c0 === "string" ? { name: c0, at: 0 } : { ...c0 };
      const a = +(pct(c.at ?? 0, sDur)) || 0;
      const item = libItem(c.name);
      const at = a >= win[0] ? unwarp(time, a, D) : item && item.loop ? 0 : null; // a bed already running at the window start restarts at 0
      if (at == null) continue;
      cues.push({ ...c, at: +at.toFixed(3), ...(c.dur != null ? { dur: +Math.min(+pct(c.dur, sDur) || D, D - at).toFixed(3) } : {}) });
    }
    s.sfx = cues;
  }
  usedSrc.push(src);
  lines.push(`${s.id} ← ${sidSrc} [${+win[0].toFixed(2)}–${+win[1].toFixed(2)}]${s.reverse ? " REVERSED" : ""} ${time.ramp ? `ramp ${JSON.stringify(time.ramp)}` : `×${time.speed}`}${hold ? ` hold ${hold}` : ""} · ${D.toFixed(2)} s · ${s.sfx.length} sfx`);
  n++;
}
// ---------- pass CO (owner 2026-11-20): the cold open's own look — letterbox, grade, freeze + rewind, a climax cue that stops dead ----------
// Every cold shot gets stage.look "cold_open"; the first stage.cold.in = "open" (the letterbox opens out of black), the last
// stage.cold.out = { freeze } (the picture freezes just after the last cold line, then runs backwards to the "N DAYS EARLIER" card).
// A part shot's own `cold: { … }` merges over this (aspect, grade, grain, out: { hold, rate } …); `cold: false` = no look on that shot.
// The music: part.music_cues gets { cold: true, mood "climax", from the first cold line, to the last, lead 0, stopping at the freeze };
// part.cold_music = { mood?, vol?, offset? } tunes it, false = no cue.
{
  const tlP = path.join(dir, "timeline.json");
  const tl = readJson(tlP, { entries: [] });
  const lineAt = Object.fromEntries((tl.entries || []).filter((e) => e.kind === "narration").map((e) => [e.id, e]));
  const coldPlan = plan.shots.filter((x) => sceneOf(x) === String(coldK) && x.layout !== "card").sort((a, b) => a.start - b.start);
  const partById = Object.fromEntries((part.shots || []).map((p) => [p.id, p]));
  const on = coldPlan.filter((x) => partById[x.id] && partById[x.id].stage && partById[x.id].cold !== false);
  const fwd = on.filter((x) => !partById[x.id].reverse), lastFwd = fwd[fwd.length - 1];
  // H2-E037 pass D2 (2026-11-30): the FLASH exit — the last cold shot blows out to full white (an arc flash) instead of freeze + rewind.
  // Opt-in: h2/cast.json → cold_open_out: "flash" | { flash: {…} } (also re-times the voice: tts.py voice.cold_open_flash_s) and/or the
  // last cold shot's `cold: { out: { flash: { t?, word?, at?, screen?, dur?, pre?, streak?, tint? } } }` (or `cold: { flash: … }`).
  const castOut = readJson(path.join(dir, "h2", "cast.json"), {}).cold_open_out;
  const castFlash = castOut === "flash" ? {} : castOut && typeof castOut === "object" && castOut.flash ? (castOut.flash === true ? {} : castOut.flash) : null;
  const ownFlashOf = (p) => { const o = p && p.cold && typeof p.cold === "object" ? p.cold : {}; const f = (o.out && typeof o.out === "object" && o.out.flash) || o.flash; return f ? (f === true ? {} : f) : null; };
  const lastFlash = lastFwd ? ownFlashOf(partById[lastFwd.id]) : null;
  const FLASH = castFlash || lastFlash ? { ...(castFlash || {}), ...(lastFlash || {}) } : null;
  // the moment a word is said inside a line (no word timings: by its place in the text — Chatterbox reads evenly enough for a cut)
  const escRe = (w) => String(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const wordAt = (L, w) => {
    const txt = String(L.text || ""), n = Math.max(1, txt.length);
    let i = null;
    if (w) { const m = [...txt.matchAll(new RegExp(`\\b${escRe(w)}\\b`, "gi"))]; i = m.length ? m[m.length - 1].index : null; if (i == null) notes.push(`flash word "${w}" not in "${txt}" — the last word is used`); }
    if (i == null) { const m = [...txt.matchAll(/[A-Za-z0-9'’]+/g)]; i = m.length ? m[m.length - 1].index : n - 1; }
    return L.start + (L.end - L.start) * (i / n);
  };
  on.forEach((x, i) => {
    const p = partById[x.id], st = p.stage;
    const own = p.cold && typeof p.cold === "object" ? p.cold : {};
    st.look = "cold_open";
    const c = {};
    if (i === 0) c.in = "open";
    if (p.reverse) { c.rw = true; if (i === on.length - 1) c.end = true; } // the rewind montage (engine: drained, tracking lines, ◀◀; the last one ends on a white frame)
    if (x === lastFwd && FLASH) { // pass D2: the flash exit — no freeze, no rewind; the music stops on the white
      const lastLine = [...(x.lines || [])].reverse().map((id) => lineAt[id]).find(Boolean);
      const D = x.end - x.start, dur = Math.max(0.05, +FLASH.dur || 0.25);
      let ft = FLASH.t != null ? +FLASH.t : lastLine && lastLine.end != null ? wordAt(lastLine, FLASH.word) - x.start : D - 0.9;
      ft = Math.max(0.3, Math.min(ft, D - dur - 0.05));
      const { t: _t, word: _w, ...rest } = FLASH;
      c.flash = { ...rest, t: +ft.toFixed(3) };
      const hold = D - ft - dur;
      if (hold < 0.15) problems.push(`${x.id}: the flash reaches full white only ${hold.toFixed(2)} s before the card — an earlier flash.t / word`);
      else if (hold > 1.8) notes.push(`${x.id}: ${hold.toFixed(2)} s of plain white before the card — set h2/cast.json cold_open_out: "flash" and re-time the voice (tts.py: voice.cold_open_flash_s instead of cold_open_rewind_s), or a later flash`);
      const rev = on.filter((q) => partById[q.id].reverse);
      if (rev.length) problems.push(`a flash exit has no rewind montage — drop the reversed pieces ${rev.map((q) => q.id).join(", ")}`);
      const fwAbs = x.start + ft + dur;
      const firstLine = (on[0].lines || [])[0], lastId = lastLine && lastLine.id;
      const cm = part.cold_music;
      part.music_cues = (part.music_cues || []).filter((m) => !m.cold);
      const clash = part.music_cues.find((m) => [m.from, m.to].some((id) => coldPlan.some((q) => q.id === id || (q.lines || []).includes(id))));
      if (cm === false) notes.push("cold_music: false — no music under the cold open");
      else if (clash) notes.push(`a music cue of your own already covers the cold open (${clash.from} → ${clash.to}) — no cold cue added`);
      else if (firstLine && lastId) {
        const o = cm && typeof cm === "object" ? cm : {};
        part.music_cues.unshift({ cold: true, from: firstLine, to: lastId, mood: o.mood || "climax", lead: 0, tail: +(fwAbs - lastLine.end).toFixed(3), fade_in: 0.05, fade_out: 0.08, ...(o.vol != null ? { vol: o.vol } : {}), ...(o.offset != null ? { offset: o.offset } : {}) });
      }
      lines.push(`look cold_open on ${on.length} shot(s): letterbox opens on ${on[0].id}; ${x.id} FLASHES to white at ${ft.toFixed(2)} s (full white at ${(ft + dur).toFixed(2)} s, ${hold.toFixed(2)} s of white → the card on white)${FLASH.at ? ` from [${FLASH.at}]` : ""}`);
    } else if (x === lastFwd) {
      const lastLine = [...(x.lines || [])].reverse().map((id) => lineAt[id]).find(Boolean);
      const D = x.end - x.start;
      let fz = lastLine && lastLine.end != null ? lastLine.end + 0.12 - x.start : D - 1.1;
      fz = Math.max(0.5, Math.min(fz, D - 0.6));
      if (D - fz < 0.8) problems.push(`${x.id}: only ${(D - fz).toFixed(2)} s after the last cold line for the freeze + rewind (want ≥ 0.8 s) — a longer gap before the Day ${"0"} card (voice.segment_gap_s) or cold: { out: { freeze } }`);
      c.out = { freeze: +fz.toFixed(3) };
      const fzAbs = x.start + fz;
      const firstLine = (on[0].lines || [])[0], lastId = lastLine && lastLine.id;
      const cm = part.cold_music;
      part.music_cues = (part.music_cues || []).filter((m) => !m.cold);
      const clash = part.music_cues.find((m) => [m.from, m.to].some((id) => coldPlan.some((q) => q.id === id || (q.lines || []).includes(id))));
      if (cm === false) notes.push("cold_music: false — no music under the cold open");
      else if (clash) notes.push(`a music cue of your own already covers the cold open (${clash.from} → ${clash.to}) — no cold cue added`);
      else if (firstLine && lastId) {
        const o = cm && typeof cm === "object" ? cm : {};
        part.music_cues.unshift({ cold: true, from: firstLine, to: lastId, mood: o.mood || "climax", lead: 0, tail: +(fzAbs - lastLine.end).toFixed(3), fade_in: 0.05, fade_out: 0.08, ...(o.vol != null ? { vol: o.vol } : {}), ...(o.offset != null ? { offset: o.offset } : {}) });
      }
      const rev = on.filter((q) => partById[q.id].reverse), revS = rev.reduce((a2, q) => a2 + (q.end - q.start), 0);
      if (rev.length) c.out.tail = true; // the rewind goes on in the reverse pieces: no white frame at this shot's end
      lines.push(`look cold_open on ${on.length} shot(s): letterbox opens on ${on[0].id}; ${x.id} freezes at ${fz.toFixed(2)} s, runs backwards ${(D - fz).toFixed(2)} s${rev.length ? ` + ${rev.length} reversed pictures ${revS.toFixed(2)} s back to ${rev[rev.length - 1].id}` : ""}`);
    }
    if (c.flash) { const { out: _o, flash: _f, ...o2 } = own; st.cold = { ...c, ...o2 }; } // pass D2: the flash replaces the freeze (no `out`)
    else st.cold = { ...c, ...own, ...(own.out && c.out ? { out: { ...c.out, ...own.out } } : {}) };
  });
}
// the outcome stays unseen: the cold open must not reach the source scene's last shot
if (usedSrc.length) {
  const srcScenes = [...new Set(usedSrc.map(sceneOf))];
  const lastOfScenes = plan.shots.filter((x) => srcScenes.includes(sceneOf(x))).sort((a, b) => a.start - b.start).pop();
  if (lastOfScenes && usedSrc.some((x) => x.id === lastOfScenes.id)) problems.push(`the cold open re-stages ${lastOfScenes.id}, the LAST shot of its source scene — stop before the outcome (cold_open.cut)`);
}
const coldShots = plan.shots.filter((x) => sceneOf(x) === String(coldK));
const missing = coldShots.filter((x) => x.layout === "full" && !(part.shots || []).some((p) => p.id === x.id));
if (missing.length) problems.push(`cold-open shots missing from ${fileRel}: ${missing.map((x) => x.id).join(", ")}`);
if (!n && !problems.length) { console.error(`no cold-open shot with "src" in ${fileRel}`); process.exit(1); }
if (!DRY) { writeJson(fileP, part); if (planChanged) writeJson(planP, plan); }
for (const l of lines) log(`  ${l}`);
for (const l of notes) log(`  · ${l}`);
log(`cold-open: ${n} shot(s) re-staged from Day ${coldDay} into ${fileRel}${DRY ? " (dry run)" : ""} → now h2-merge`);
for (const p of problems) log(`  ! ${p}`);
if (problems.length) process.exitCode = 1;
