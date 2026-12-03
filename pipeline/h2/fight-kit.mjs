// H2 fight kit (token pass 2026-12-01) — the helpers every per-scene fight generator `episodes/<ep>/h2/fights/<ID>_gen.mjs` used to
// re-write by hand (H2-E040: 25 generators, each with its own copy of settle / at / here / cam / S / gait steps / the write block).
// A generator now starts:
//
//   import { fightKit, r, r2, cam, run, walk, sneak, shamble, sprint, headKill, gunfire } from "../../../../pipeline/h2/fight-kit.mjs";
//   const K = fightKit(import.meta.url, { id: "F03", stage: { framing: "full" } });
//   const { EP, DUR, ST, shots, S, settle, at, here, fc } = K;
//   const Z = K.roster({ d1: { who: "zcl_office", x: 890, y: 700, face: 1 }, … });   // the dead: Z(k, steps, o), Z.DOWN, Z.KEYS …
//   { const sh = S("sh_s1_046", { plate, cam: cam([960, 600, 0.8], [945, 610, 0.84]), actors: […] }, [sfx…]); settle(sh); }
//   K.write({ part: 1, note: "…", scenes: {…} });          // → h2/parts/_fight_F03.json = { part, note, shots, scenes }
//   K.endState(["you", "mercer", ...Z.KEYS]);              // prints where everyone ends (for the handoff)
//
// Generator → JSON is ONE way (gate-fix pass 2026-12-03): write() keeps the sha of what it wrote in h2/fights/<ID>.gen_sha and refuses
// (exit 3) to overwrite a fragment that changed since — `part-gates --fix` or a hand edit; edit the JSON then. A real re-block:
// `node h2/fights/<ID>_gen.mjs --reblock`, then `part-gates … --fix` again.
//
// Voice re-time (2026-12-02, H2-E041): when the episode has h2/retime_table.json (plans written on the estimated timeline, voice
// recorded faster), DUR / SHOT keep the PLANNED clock the generator was written against and write() compresses every shot onto its
// voiced length (pipeline/h2/retime.mjs, shots marked `retimed: f`) — re-running a generator after the voice stays consistent.
//
// Everything here reproduces the E040 helpers byte for byte (F03 / F07 ported and diffed, 2026-12-01). Scene-specific things —
// the cast factories (YOU / MER …), loadouts, plate constants, crowd / gun-post builders, idle loops — stay in the generator.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { loadEngine } from "./engine-node.mjs";
import { compactJson } from "../lib/common.mjs";
import { loadTable, factorFor, retimeShot } from "./retime.mjs";

// ---------------------------------------------------------------- numbers, camera, steps (pure)
export const r = (v) => Math.round(v);
export const r2 = (v) => Math.round(v * 100) / 100;           // 13 of the E040 generators; a few used +v.toFixed(2) (differs on x.xx5)
export const cam = (a, b = a, ease = "inOut") => ({ from: a, to: b, ease });
/** a `go` step: gait(t, to, dur, o) → { t, go: { to, gait, dur, ...o } } */
export const gait = (name) => (t, to, dur, o = {}) => ({ t, go: { to, gait: name, dur, ...o } });
export const run = gait("run"), walk = gait("walk"), sneak = gait("sneak"), shamble = gait("shamble"), sprint = gait("sprint"), crawl = gait("crawl");
/** a head-kill blow: strike { target, pose: "auto", weight: "kill", pt: "head", finisher: false, tempo: "fierce", ...o } */
export const headKill = (t, target, o = {}) => ({ t, strike: { target, pose: "auto", weight: "kill", pt: "head", finisher: false, tempo: "fierce", ...o } });
/** aimed killing rounds: { type: "gunfire", actor, shots, targets, pt: "head", kill: true, ...o } */
export const gunfire = (actor, shots, targets, o = {}) => ({ type: "gunfire", actor, shots, targets, pt: "head", kill: true, ...o });
/** a body that already lies where it fell (killed in an earlier shot) */
export const lying = (who, key, pos, style = "crumple", o = {}) => ({ who, key, ...pos, expr: "eyes_closed", ...o, do: [{ t: 0, down: { style, dur: 0 } }] });

/**
 * fightKit(import.meta.url, opts) — binds the helpers to the generator's episode (<ep>/h2/fights/<file> → EP = <ep>).
 * opts:
 *   id         "F03" → OUT = <ep>/h2/parts/_fight_F03.json (or opts.out = a path relative to EP)
 *   stage      defaults merged under every shot's stage ({ framing: "full" } / { motion: 49, day: 23 } …)
 *   topFirst   legacy key order { id, ...top, stage, sfx } (F04 / F10); default { id, stage, sfx, ...top }
 *   strict     S() throws on a shot id that shots.json does not have (default true)
 *   settle     { merge, skip(a), round, extra(a, A, prev), after(k, A, a) } — see settle()
 */
export function fightKit(metaUrl, opts = {}) {
  const HERE = path.dirname(fileURLToPath(metaUrl));
  const EP = opts.ep ? path.resolve(opts.ep) : path.resolve(HERE, "../..");
  const OUT = opts.out ? path.resolve(EP, opts.out) : path.join(EP, "h2/parts", `_fight_${opts.id}.json`);
  const SHOTS = JSON.parse(fs.readFileSync(path.join(EP, "shots.json"), "utf8")).shots;
  // re-timed to the voice (retime.mjs, 2026-12-02): with h2/retime_table.json the generator keeps working on the PLANNED clock it was
  // written for — DUR = the planned length, SHOT[id].start / end = a planned clock (voiced gaps kept, planned lengths: the differences a
  // generator takes between two shots are planned differences); write() then compresses every shot × voiced / planned and marks it
  // `retimed`. No table = no change. (opts.retime === false switches it off.)
  const RT = opts.retime === false ? null : loadTable(EP);
  if (RT) {
    let clock = null, prevEnd = null;
    for (const s of SHOTS.slice().sort((a, b) => a.start - b.start)) {
      const e = RT[s.id], len = e && e.planned > 0 ? e.planned : s.end - s.start;
      clock = clock == null ? s.start : clock + Math.max(0, s.start - prevEnd);
      prevEnd = s.end;
      Object.assign(s, { vstart: s.start, vend: s.end, start: +clock.toFixed(3), end: +(clock + len).toFixed(3) });
      clock += len;
    }
  }
  const SHOT = Object.fromEntries(SHOTS.map((s) => [s.id, s]));
  const DUR = Object.fromEntries(SHOTS.map((s) => [s.id, +(s.end - s.start).toFixed(3)]));
  const stage0 = opts.stage || {};
  const strict = opts.strict !== false;
  const shots = [];
  const ST = {};                 // where every actor ends the last settled shot: { x, y, face, … } (engine numbers, unrounded)
  let E = null;
  const engine = () => (E ||= loadEngine(EP));

  /** S(id, stage, sfx = [], top = {}) → pushes and returns the shot */
  const S = (id, stage, sfx = [], top = {}) => {
    if (strict && !(id in DUR)) throw new Error(`fight-kit: no shot ${id} in shots.json`);
    const sf = sfx && sfx.length ? { sfx } : {};
    const sh = opts.topFirst ? { id, ...top, stage: { ...stage0, ...stage }, ...sf } : { id, stage: { ...stage0, ...stage }, ...sf, ...top };
    shots.push(sh);
    return sh;
  };

  /**
   * settle(shot) — mounts the shot in the node engine, renders its last frame and records where every actor stands (ST).
   * Defaults = the E040 standard. opts.settle (or the 2nd argument) changes it:
   *   merge: true      keep earlier ST fields ({ ...ST[k], x, y, face })
   *   skip(a)          ignore an actor (e.g. (a) => a.ride || a.on — riders keep their own spot)
   *   round: true      store r(x), r(y)
   *   extra(a, A, prev) extra fields to store (e.g. (a) => ({ ground: a.ground }))
   *   after(k, A, a)   called per recorded actor (keep a side table in step)
   */
  const settle = (shot, o = opts.settle || {}) => {
    const d = DUR[shot.id];
    const Ex = engine();
    const Sx = Ex.mountShot(shot, d);
    Ex.render(Sx, d - 1 / 30, d - 1 / 30);
    for (const a of shot.stage.actors || []) {
      const k = a.key || a.who, A = Sx.actors[k];
      if (!A || !A.cur || (o.skip && o.skip(a))) continue;
      const prev = ST[k];
      const x = o.round ? r(A.cur.x) : A.cur.x, y = o.round ? r(A.cur.y) : A.cur.y;
      ST[k] = { ...(o.merge ? prev || {} : {}), x, y, face: A.cur.face ?? a.face, ...(o.extra ? o.extra(a, A, prev) : {}) };
      if (o.after) o.after(k, A, a);
    }
    return Sx;
  };
  const at = (k) => [r(ST[k].x), r(ST[k].y)];
  const here = (k) => ({ x: r(ST[k].x), y: r(ST[k].y), face: ST[k].face });
  const fc = (k, dflt = 1) => (ST[k] && ST[k].face) || dflt;
  /** pos(k) → { x, y, face: ±1 } (rounded; the face as a sign) */
  const pos = (k) => ({ x: r(ST[k].x), y: r(ST[k].y), face: ST[k].face < 0 ? -1 : 1 });

  /**
   * roster(DEAD, o) — the scene's dead: DEAD = { key: { who, x, y, face, offWalk?, … } }. Returns Z(k, steps = [], extra = {}):
   *   a key in Z.DOWN → lying where it fell (style Z.STYLE[k] || o.style || "crumple");
   *   otherwise the live figure at its settled spot (ST) or its start, + offWalk when the entry has it, + extra, do: steps.
   * Z.KEYS, Z.DOWN (Set), Z.GONE (Set), Z.STYLE, Z.alive() = keys neither down nor gone, Z.down(k, style?) marks one down.
   */
  const roster = (DEAD, o = {}) => {
    const KEYS = Object.keys(DEAD), DOWN = new Set(), GONE = new Set(), STYLE = {};
    const Z = (k, steps = [], extra = {}) => {
      const d = DEAD[k];
      if (DOWN.has(k)) return lying(d.who, k, here(k), STYLE[k] || o.style || "crumple");
      const p = ST[k] ? here(k) : { x: d.x, y: d.y, face: d.face };
      return { who: d.who, key: k, ...p, ...(d.offWalk ? { offWalk: true } : {}), ...extra, do: steps };
    };
    return Object.assign(Z, { KEYS, DOWN, GONE, STYLE, DEAD,
      alive: () => KEYS.filter((k) => !DOWN.has(k) && !GONE.has(k)),
      down: (k, style) => { DOWN.add(k); if (style) STYLE[k] = style; } });
  };

  /**
   * write(out, { clean = true, log = true }) — writes { part, note?, shots, ...rest } to OUT (JSON, indent 1).
   * clean: drops empty `do: []` (and undefined props) from every actor first (take stubs without a stage are passed through).
   */
  const write = (out = {}, w = {}) => {
    // (a take stub — { id, take } — has no stage: skipped; E041 KIT GAP, the clean pass crashed on it)
    if (w.clean !== false) for (const sh of shots) for (const a of (sh.stage && sh.stage.actors) || []) { if (a.prop === undefined) delete a.prop; if (a.do && !a.do.length) delete a.do; }
    const { part, note, ...rest } = out;
    let outShots = shots, nrt = 0;
    if (RT) { // compress each shot onto its voiced length (a take master: piece by piece); `shots` itself stays on the planned clock
      const vstart = (id) => (SHOT[id] ? SHOT[id].vstart : null);
      outShots = shots.map((sh) => { if (sh.retimed != null) return sh; const f = factorFor(sh, RT, vstart); if (f == null) return sh; nrt++; return retimeShot(sh, f); });
    }
    const doc = { part, ...(note !== undefined ? { note } : {}), shots: outShots, ...rest };
    // generator → JSON is one way (gate-fix pass 2026-12-03): once `part-gates --fix` (or a hand edit) changed the fragment after this
    // generator last wrote it, a re-run would wipe those fixes — refuse unless the agent re-blocks on purpose (`node <gen> --reblock`).
    // The sha of what the generator wrote sits beside it (h2/fights/<ID>.gen_sha); a fragment with no sha (older episodes) is written.
    const SHA = opts.id ? path.join(EP, "h2/fights", `${opts.id}.gen_sha`) : `${OUT}.gen_sha`;
    const sha1 = (s) => crypto.createHash("sha1").update(s).digest("hex");
    if (fs.existsSync(OUT) && fs.existsSync(SHA) && !process.argv.includes("--reblock") && sha1(fs.readFileSync(OUT, "utf8")) !== fs.readFileSync(SHA, "utf8").trim()) {
      console.error(`${path.relative(EP, OUT)} changed after this generator last wrote it (part-gates --fix or a hand edit) — NOT overwritten:\n` +
        `  edit the JSON instead (shot-inspect.mjs … --file); a real re-block: node <this generator> --reblock, then part-gates … --fix again`);
      process.exit(3);
    }
    const text = compactJson(doc);
    fs.writeFileSync(OUT, text);
    fs.mkdirSync(path.dirname(SHA), { recursive: true }); fs.writeFileSync(SHA, sha1(text) + "\n");
    if (w.log !== false) console.log(`${opts.id || path.basename(OUT)}: ${shots.length} shots → ${path.relative(EP, OUT)}${RT ? ` (${nrt} re-timed to the voice)` : ""}`);
    return doc;
  };

  /** endState(keys, { pad = 8, tag(k) → " (down)" … }) — prints where each settled key ends (for the handoff) */
  const endState = (keys, o = {}) => {
    for (const k of keys) if (ST[k]) console.log(`  ${k.padEnd(o.pad || 8)} ${at(k).join(",")} face ${ST[k].face}${o.tag ? o.tag(k) : ""}`);
  };

  return { EP, OUT, SHOTS, SHOT, DUR, ST, shots, get E() { return engine(); }, S, settle, at, here, fc, pos, roster, write, endState };
}
