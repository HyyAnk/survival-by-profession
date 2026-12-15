// H3 dialogue timing (owner 2026-12-10, gaps 17 / 19 of docs/h3-slice-e046-p1.md): writes a stage's scene.speech — who
// speaks when, to whom, and the mouth opening per frame read from the voice — for the engine's speech.js.
// Doc: docs/h3-architecture.md "Dialogue".
//
//   node pipeline/h3/speech.mjs <stageDir> [--from <episodeDir|id>] [--offset <s>] [--map voice=actor,…] [--dry-run]
//
//   --from     the episode whose voice the stage plays: its timeline.json (line start / end), episode.json lines (H3
//              dialogue lines `NAME (to X): "…"` → speaker + listener) and voice/voice.json (a line read in several
//              voices: `voices` + `spans`, else the line file is split at its longest pauses). Entries it writes carry
//              `auto: true` and are rewritten on every run; hand entries (no `auto`) are kept. A hand-added `to`, `turn`
//              or `listen` on an auto entry is carried over when the same speaker speaks there again.
//   --offset   episode time at the stage's 0 s (default 0)
//   --map      voice name → actor id when they differ (custody_sergeant=pruitt)
//   (always)   every entry gets `env` (digits 0–3, 30 fps) from the stage's narration (scene.audio.narration, audio/),
//              re-read on every run unless the entry says `envHand: true`
//
// The narrator never gets a mouth; "you" speaks only through dialogue lines (YOU: "…").
import { addVisemes } from "./viseme-reference.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, readJson } from "../lib/common.mjs";
import { readWav, linePauses } from "../lib/pauses.mjs";

const FPS = 30;

/** Mouth levels 0–3 per 1/30 s over [t0, t1] of a mono signal, normalised to the line's own loudness. */
export function envelope(wav, t0, t1) {
  const n = Math.max(1, Math.round((t1 - t0) * FPS)), half = Math.round(wav.sr * 0.025);
  const rms = [];
  for (let i = 0; i < n; i++) {
    const c = Math.round((t0 + (i + 0.5) / FPS) * wav.sr);
    let s = 0, k = 0;
    for (let j = Math.max(0, c - half); j < Math.min(wav.x.length, c + half); j++) { s += wav.x[j] * wav.x[j]; k++; }
    rms.push(k ? Math.sqrt(s / k) : 0);
  }
  const loud = [...rms].sort((a, b) => a - b)[Math.floor(n * 0.92)] || 0;
  if (loud < 1e-4) return "0".repeat(n);
  // how loud (against the whole line) sets how wide; the dip between syllables (against the loudest frame within
  // ±120 ms) closes it again — a shouted line still moves instead of gaping
  const lv = rms.map((r, i) => {
    const q = r / loud;
    if (q < 0.14) return 0;
    const peak = q < 0.4 ? 1 : q < 0.72 ? 2 : 3;
    let m = 0;
    for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++) m = Math.max(m, rms[j]);
    const dip = m > 0 ? r / m : 1;
    return dip < 0.5 ? Math.max(0, peak - 2) : dip < 0.78 ? Math.max(1, peak - 1) : peak;
  });
  // a lone shut frame between two open ones reads as a flicker: keep it a little open
  for (let i = 1; i + 1 < n; i++) if (lv[i] === 0 && lv[i - 1] > 0 && lv[i + 1] > 0) lv[i] = 1;
  return lv.join("");
}

/** Each part of a several-voice line: [start, end, voice] in seconds from the line's start. */
function lineSpans(epDir, id, meta, dur, says) {
  const voices = meta?.voices || [];
  if (Array.isArray(meta?.spans) && meta.spans.length === voices.length) return meta.spans;
  if (voices.length <= 1) return [[0, dur, voices[0] || "narrator"]];
  // no spans recorded (a voice made before 2026-12-10): tts_chatterbox puts `gap` s of exact digital silence between the
  // parts — find those first
  const file = path.join(epDir, "voice", "lines", `${id}.wav`);
  const w = fs.existsSync(file) ? readWav(file) : null;
  if (w) {
    const zeros = [];
    let r = -1;
    for (let i = 0; i <= w.x.length; i++) {
      const z = i < w.x.length && Math.abs(w.x[i]) < 1e-7;
      if (z && r < 0) r = i;
      if (!z && r >= 0) { if (i - r >= w.sr * 0.08 && r > 0 && i < w.x.length) zeros.push([r / w.sr, i / w.sr]); r = -1; }
    }
    if (zeros.length === voices.length - 1) {
      const k = dur / (w.x.length / w.sr);   // the timeline length vs the file (normally 1)
      const cuts = [0, ...zeros.flat(), w.x.length / w.sr].map((x) => +(x * k).toFixed(3));
      return voices.map((v, j) => [cuts[2 * j], cuts[2 * j + 1], v]);
    }
  }
  // else cut the line at the pauses that give each part a length in step with its words (direction.json parts[].say),
  // longer pauses preferred
  const all = linePauses(path.join(epDir, "voice", "lines", `${id}.wav`), { minGap: 0.08 }).sort((a, b) => a.at - b.at);
  const need = voices.length - 1;
  if (all.length < need) return null;
  const words = voices.map((_, k) => Math.max(1, String(says?.[k] || "").split(/\s+/).filter(Boolean).length));
  const W = words.reduce((s, w) => s + w, 0);
  let best = null;
  const pick = (from, chosen) => {
    if (chosen.length === need) {
      const cuts = [0, ...chosen.flatMap((g) => [g.at - g.len / 2, g.at + g.len / 2]), dur];
      const talk = voices.reduce((s, _, k) => s + (cuts[2 * k + 1] - cuts[2 * k]), 0);
      const score = voices.reduce((s, _, k) => s + Math.abs(cuts[2 * k + 1] - cuts[2 * k] - (talk * words[k]) / W), 0) - 0.5 * chosen.reduce((s, g) => s + g.len, 0);
      if (!best || score < best.score) best = { score, cuts };
      return;
    }
    for (let i = from; i <= all.length - (need - chosen.length); i++) pick(i + 1, [...chosen, all[i]]);
  };
  pick(0, []);
  return voices.map((v, k) => [+best.cuts[2 * k].toFixed(3), +best.cuts[2 * k + 1].toFixed(3), v]);
}

/** Speech entries of the episode lines that fall in [offset, offset + duration). */
export function speechFromEpisode(epDir, { offset = 0, duration, actors, map = {} }) {
  const tl = readJson(path.join(epDir, "timeline.json"));
  const ep = readJson(path.join(epDir, "episode.json"), {}) || {};
  const vj = readJson(path.join(epDir, "voice", "voice.json"), {}) || {};
  const dj = readJson(path.join(epDir, "voice", "direction.json"), {}) || {};
  const byId = new Map((ep.lines || []).map((l) => [l.id, l]));
  const out = [], notes = [];
  for (const e of tl?.entries || []) {
    if (!(e.end > offset && e.start < offset + duration)) continue;
    const line = byId.get(e.id) || {}, meta = vj.lines?.[e.id];
    let parts;
    if (line.dialogue && line.speaker) parts = [[0, e.end - e.start, line.speaker]];
    else if ((meta?.voices || []).some((v) => v !== "narrator")) {
      const dl = dj.lines?.[e.id] || dj[e.id];
      parts = lineSpans(epDir, e.id, meta, e.end - e.start, (dl?.parts || []).map((p) => p.say));
      if (!parts) { notes.push(`${e.id}: ${meta.voices.join("+")} — no pause to split the line at; add its speech by hand`); continue; }
    } else continue;
    for (const [index, [a, b, voice]] of parts.entries()) {
      if (voice === "narrator") continue;
      const actor = map[voice] || voice;
      const t0 = +(e.start + a - offset).toFixed(3), t1 = +(e.start + b - offset).toFixed(3);
      if (t1 <= 0 || t0 >= duration) continue;
      if (!actors.has(actor)) { notes.push(`${e.id} ${t0}s: "${voice}" speaks but the stage has no actor "${actor}" (--map ${voice}=<actor>)`); continue; }
      const direction = dj.lines?.[e.id] || dj[e.id];
      const text = line.dialogue ? line.text : direction?.parts?.[index]?.say;
      const whole = t0 >= 0 && t1 <= duration && typeof text === "string";
      const listener = line.dialogue && line.to ? map[line.to] || line.to : null;
      const present = listener && actors.has(listener);
      if (listener && !present) notes.push(`${e.id}: listener "${listener}" off stage, no facing target`);
      out.push({ actor, ...(whole ? { text, manner: line.manner } : {}), t0: Math.max(0, t0), t1: Math.min(duration, t1),
        ...(present ? { to: listener } : {}), line: e.id, auto: true });
    }
  }
  return { list: out, notes };
}

export function timeDialogue(speech, wav, warn = message => console.warn("[H3 SPEECH] " + message)) {
  if (!wav || !speech?.length) return;
  for (const line of speech) {
    if (line.envHand) continue;
    line.env = envelope(wav, line.t0, line.t1);
    if (!line.visemesHand) delete line.visemes;
  }
  addVisemes(speech, wav, warn);
}

function log(level, message) {
  const color = { INFO: "36", STEP: "1;34", WARN: "33", OK: "32", ERROR: "1;31" }[level];
  const stamp = new Date().toTimeString().slice(0,8);
  const line = `[${level}] [T:1] [STEP:speech] ${message}`;
  const out = ["WARN", "ERROR"].includes(level) ? process.stderr : process.stdout;
  out.write(out.isTTY ? `\x1b[2m${stamp}\x1b[0m \x1b[${color}m${line}\x1b[0m\n` : `${stamp} ${line}\n`);
}

async function main() {
  const start = performance.now();
  const args = process.argv.slice(2);
  const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
  const stage = args.find((a, i) => !a.startsWith("--") && !["--from", "--offset", "--map"].includes(args[i - 1]));
  if (!stage) { console.error("Usage: node pipeline/h3/speech.mjs <stageDir> [--from <episodeDir|id>] [--offset s] [--map voice=actor,…] [--dry-run]"); process.exit(1); }
  const dir = path.resolve(stage), sceneFile = path.join(dir, "scene.json");
  const scene = readJson(sceneFile);
  if (!scene) { console.error(`no scene.json in ${dir}`); process.exit(1); }
  const actors = new Set(Object.keys(scene.actors || {}));
  let speech = Array.isArray(scene.speech) ? scene.speech : [];

  const dry = args.includes("--dry-run");
  log("INFO", `stage=${stage} mode=${dry ? "preview" : "write"} actors=${actors.size} profiles=0 workers=1 method=local WAV + SAPI`);
  const from = opt("--from");
  if (from) {
    const epDir = fs.existsSync(path.resolve(from)) ? path.resolve(from)
      : path.join(ROOT, "episodes", fs.readdirSync(path.join(ROOT, "episodes")).find((d) => d === from || d.startsWith(`${from}_`)) || from);
    const map = Object.fromEntries(String(opt("--map") || "").split(",").filter(Boolean).map((p) => p.split("=").map((s) => s.trim())));
    const { list, notes } = speechFromEpisode(epDir, { offset: Number(opt("--offset") || 0), duration: Number(scene.duration), actors, map });
    const old = speech.filter((s) => s.auto);
    for (const s of list) {   // carry a hand-set listener / turn over to the rewritten entry
      const o = old.find(x => x.actor === s.actor && x.line === s.line && x.t0 < s.t1 && s.t0 < x.t1);
      if (o?.visemesHand || o?.envHand) {
        if (Math.abs(o.t0-s.t0) > .001 || Math.abs(o.t1-s.t1) > .001) {
          throw new Error(`${s.line} timing changed. Re-time the manual mouth track before refreshing.`);
        }
        if (o.visemesHand) Object.assign(s, { visemesHand: true, visemes: o.visemes });
        if (o.envHand) Object.assign(s, { envHand: true, env: o.env });
      }
      for (const k of ["to", "turn", "listen", "acting", "emotion", "reaction", "manner"]) {
        if (k === "to" && !actors.has(o?.to)) continue;
        if (o && o[k] !== undefined && s[k] === undefined) s[k] = o[k];
      }
    }
    speech = [...speech.filter((s) => !s.auto), ...list].sort((a, b) => a.t0 - b.t0);
    for (const n of notes) log("WARN", n);
  }

  const narr = scene.audio?.narration ? path.join(dir, "audio", scene.audio.narration) : null;
  const wav = narr && fs.existsSync(narr) ? readWav(narr) : null;
  if (!wav) log("WARN", `No narration at ${narr || "scene.audio.narration"}. Keeping existing timing or fallback beat.`);
  timeDialogue(speech, wav, message => log("WARN",message));

  for (const [i, s] of speech.entries()) {
    const open = s.env ? [...s.env].filter((c) => c !== "0").length / s.env.length : null;
    log("STEP", `${i+1}/${speech.length} ${s.visemes ? "visemes" : "envelope"} ${String(s.t0.toFixed(2)).padStart(7)}–${s.t1.toFixed(2).padEnd(7)} ${s.actor.padEnd(12)}${s.to ? ` → ${s.to.padEnd(10)}` : "".padEnd(13)}${open != null ? ` mouth open ${Math.round(open * 100)} %` : " (beat)"}${s.line ? `  ${s.line}` : ""}${s.auto ? "" : "  (hand)"}`);
  }
  if (!dry) {
    scene.speech = speech;
    fs.writeFileSync(sceneFile, JSON.stringify(scene, null, 2) + "\n");
  }
  const elapsed = ((performance.now()-start)/1000).toFixed(2);
  log("OK", `total=${speech.length} success=${speech.length} failed=0 skipped=0 retries=0 elapsed=${elapsed}s visemes=${speech.filter(s=>s.visemes).length} ${dry ? "preview only" : path.relative(ROOT,sceneFile)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch(error => {
    log("ERROR", `${process.argv[2]} · ${error.message}`);
    process.exitCode = 1;
  });
}
