#!/usr/bin/env node
// H2 — AUTO FOLEY (2026-11-22, owner: "sounds placed by hand drift off the picture or go missing").
// Runs every stage shot in the node engine at 30 fps and turns what it draws into one-shot sounds at the exact frame:
//   step  — an actor's foot coming down (walk / run by its speed; the kit's surface of the plate)
//   fall  — any person (actor or crowd member) dropping fast to the floor: a knockdown (sits) or a kill (lies flat)
//   hit   — every contact the engine gives a body (blow → by weapon: fist / blunt / blade; a kill hits harder) + the swing's
//           whoosh before it; a miss = the whoosh alone. Rounds (kind bullet) are heard as the shot, not as a hit.
//   gun   — every round of every `gunfire` (kind by the gun: pistol / rifle / shotgun; indoor plates echo; silenced = none)
//   door  — `hinge` / `rolldoor` opening (creak / rattle), closing (latch) and slamming (a fast shut)
//   animal — (2026-11-23) hooves while a horse moves (walk / trot / gallop by its speed, about one cue a second), the horse's whinny on
//           `rear` / `spook`, a snort on `buck`; a dog's barks through a bark / woof cycle, a growl on a bite, a yelp when knocked
//   water — (motion 43, 2026-11-23) a step in water from the ankles up is a wade (walk / run), a surface swimmer's strokes (crawl: each
//           arm, breaststroke / tow: each kick), a body dropping in (`plunge`), the dead / a body breaking the surface (step surface), climbing
//           out (climb_out), boats on screen lapping (every ≈ 3.2 s); in the rain (or on a wet plate) steps take the wet set
//   blast — (motion 45, 2026-11-23) every explosion (near / indoors / far, debris after), fires catching, a molotov thrown + smashing, the
//           crackle / roar of a fire on screen (one bed cue every 2.7 s), a smoke grenade hissing, coughs in room smoke
//   bow   — archery (2026-11-23): every arrow / bolt released (bow / crossbow), its flight (a whoosh when it flies > 0.22 s), where it lands
//           (body / wood / ground: k "hit"), the crossbow crank (step span), an arrow pulled out / picked up, drawn from the quiver
//   weather — (2026-11-24, FOLEY_V 17) H2Stage.WX.events: rain / wind / sand / blizzard / whirl / hail beds (a cue every ≈ 3.2 s while it lasts,
//           muffled / on the roof under cover), gusts, thunder near / far, hail on metal, blown debris, a sign / shutter banging, cloth flapping,
//           a tree split by lightning, rain on a fire, an umbrella turned inside out; beds and thunder are heard whatever is on screen
//   board — (boarding pass 2026-11-24) vehicle doors opened / shut by board / alight steps (car, truck, sliding, bus, train + chime, ramp), the
//           threshold (cab step, tailgate, hatch, stair / ramp treads), landings / rolls, rotor wash, the winch, the escape slide, bangs on a shut door
// Volume follows the size on screen (a figure of ≈ 35 % of the frame = 1), nothing off-frame is heard except rounds.
// Writes h2/foley.json { v, engine, shots: { <id>: { sig, cues: [{ name, at, vol, k, why }] } } } — a shot is redone only when
// its stage / length / plate surface or the engine changes. build.mjs places the cues (cast.json `foley: 1` or `--foley`), minus
// those a planned SFX of the same kind already covers (foley-lib foleyFor); a shot's `foley: false` (part file) = none.
//   node pipeline/h2/foley.mjs <ep dir> [--shots a,b] [--file h2/parts/pNN.json] [--force] [--report] [--json out]
// Guide: pipeline/h2/guide/foley.md. Kit: node pipeline/foley-kit.mjs.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { CHANNEL_DIR, readJson, writeJson, parseArgs } from "../lib/common.mjs";
import { loadEngine, camRect } from "./engine-node.mjs";
import { BLADE } from "./weapon-kinds.mjs"; // the weapon class of a blow (blade / blunt): the one list
import { FOLEY_V, plateInfo, stepGroup, fallGroup, pick, kit, foleySig, foleySigMap, hash01, weatherClass } from "./foley-lib.mjs";
import { collapseTakes } from "./takes.mjs"; // Master Take (round 3, 2026-11-27): one engine run per take, cues split per shot

// injury pass (motion 47): a woman's voice for a pained grunt / wince — her hair is one of the women's styles the channel has used
// (channel/h2/hair_registry.json), or the cast entry says `voice: "f"` / `"m"`
const WOMEN47 = (() => { try { const r = JSON.parse(fs.readFileSync(path.join(CHANNEL_DIR, "h2", "hair_registry.json"), "utf8")); return new Set(Object.values(r.stories || {}).flatMap((s) => Object.values(s || {}).map((w) => w && w.style)).filter(Boolean)); } catch { return new Set(); } })();
const female47 = (A) => { const sp = (A && A.spec) || {}; if (sp.voice === "f") return true; if (sp.voice === "m") return false; return WOMEN47.has(sp.hair && sp.hair.style); };

const args = parseArgs();
const dir = path.resolve(args._[0] || "");
if (!args._[0]) { console.error("usage: foley.mjs <ep dir> [--shots a,b] [--file h2/parts/pNN.json] [--force] [--report]"); process.exit(2); }
if (!Object.keys(kit()).length) { console.error("foley: no kit — run node pipeline/foley-kit.mjs first"); process.exit(2); }
const FPS = 30, DT = 1 / FPS;
const plan = readJson(path.join(dir, "shots.json"));
const outP = path.join(dir, "h2", "foley.json");
const prev = readJson(outP, { shots: {} });
const engineSig = crypto.createHash("sha1").update(["rig.js", "stage.js"].map((f) => fs.readFileSync(path.join(CHANNEL_DIR, "h2", f))).join("")).digest("hex").slice(0, 12);
const kitMap = kit();
const kitSig = crypto.createHash("sha1").update(JSON.stringify(kitMap)).digest("hex").slice(0, 8);
const kitGroupSigs = Object.fromEntries(Object.entries(kitMap).map(([g, ids]) => [g, crypto.createHash("sha1").update(JSON.stringify(ids)).digest("hex").slice(0, 8)]));
const kitValidItems = new Set(Object.values(kitMap).flat());
const kitItemGroup = new Map();
for (const [g, ids] of Object.entries(kitMap)) for (const id of ids) kitItemGroup.set(id, g);
const castChars = readJson(path.join(dir, "h2", "cast.json"), {}).characters || {};
const NEW_ANIMAL_SP = new Set(["cat", "goat", "pig", "chicken", "wolf"]);
const shotUsesNewAnimals = (s) => {
  const st = s && s.stage;
  if (!st) return false;
  for (const a of st.actors || []) {
    const w = String(a && a.who || "");
    if (w.startsWith("animal:") && NEW_ANIMAL_SP.has(w.slice(7).split("@")[0])) return true;
    const sp = castChars[w.split("@")[0]] && castChars[w.split("@")[0]].species;
    if (sp && NEW_ANIMAL_SP.has(sp)) return true;
  }
  return false;
};
const changedKitGroups = prev.kit_groups
  ? new Set(Object.keys({ ...prev.kit_groups, ...kitGroupSigs }).filter((g) => prev.kit_groups[g] !== kitGroupSigs[g]))
  : null;
const shotKitValid = (s, prevShot) => {
  if (!prevShot) return false;
  if (prev.kit === kitSig) return true;
  // Purely additive kit additions (e.g. new animal groups without bumping FOLEY_V) must NOT wipe or recompute unaffected shots.
  if (shotUsesNewAnimals(s)) return false;
  for (const c of prevShot.cues || []) {
    if (!kitValidItems.has(c.name)) return false;
    const g = kitItemGroup.get(c.name);
    if (changedKitGroups && g && changedKitGroups.has(g)) return false;
  }
  return true;
};
const hardFresh = args.force || prev.v !== FOLEY_V || prev.engine !== engineSig;
const fresh = hardFresh || (prev.kit !== kitSig && !Object.keys(prev.shots || {}).length);
let shots = (plan.shots || []).filter((s) => s.stage && (!s.layout || s.layout === "full"));
// --demo <file>: the shots of a demo file (their own start / end); written only to --json, never to h2/foley.json
if (args.demo) shots = readJson(path.resolve(args.demo)).shots.filter((s) => s.stage);
if (args.file) { const w = new Set(readJson(path.resolve(dir, args.file)).shots.map((s) => s.id)); shots = shots.filter((s) => w.has(s.id)); }
if (args.shots) { const w = new Set(String(args.shots).split(",")); shots = shots.filter((s) => w.has(s.id)); }
const plates = plateInfo(dir);

// every human figure the engine draws this frame (the shot's own: actors + crowd members), copied out of the rig
const drawn = [];
const E = loadEngine(dir, { beforeStage(ctx) {
  const d0 = ctx.H2.draw;
  ctx.H2.draw = function (F, st) {
    const r = d0(F, st);
    if (!F.animal && F.J && F._xy && F.J.foot && F.J.head) {
      const [x, y, f, s] = F._xy, J = F.J;
      drawn.push({ F, x, y, f, s, a: st.alpha == null ? 1 : +st.alpha, z: st.expr === "zombie",
        ft: [0, 1].map((i) => [x + f * s * J.foot[i][0], y + s * J.foot[i][1]]), hd: [x + f * s * J.head.c[0], y + s * J.head.c[1]] });
    }
    return r;
  };
} });
const { H2Stage } = E;
const r3 = (v) => +v.toFixed(3);
const r2 = (v) => +v.toFixed(2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const shotSig = (s) => foleySig(s, plates);
// the weapon class an attacker hits with at stage time T
const KICK = /kick|knee|stomp|heel|sweep|shin/;
function propAt(A, T, hand) {
  const key = hand === 0 ? "prop2" : "prop";
  let p = A[key] ?? null;
  for (const q of [...(A.do || [])].sort((a, b) => a.t - b.t)) { if (q.t > T + 1e-3) break; if (q[key] !== undefined) p = q[key]; }
  if (!p) return null;
  if (typeof p === "string") return p;
  // a carbine with a bayonet is a blade on a thrust (2026-11-22, E018: Cass's bayonet was heard as a fist / blunt blow)
  return p.bayonet ? `${p.type || "gun"}+bayonet` : p.type || null;
}
function blowClass(A, K, T) {
  const pose = String((K && K.pose) || "");
  const pr = propAt(A, T, K && K.hand);
  if (KICK.test(pose)) return { g: "hit-fist", swish: "swish-light", w: "kick" };
  if (!pr) return { g: "hit-fist", swish: "swish-light", w: "fist" };
  if (/\+bayonet$/.test(pr) && !/stab|thrust|lunge|bayonet/.test(pose)) return { g: "hit-blunt", swish: "swish-heavy", w: pr.replace(/\+bayonet$/, "") };
  if (BLADE.test(pr)) return { g: "hit-blade", swish: "swish-light", w: pr };
  return { g: "hit-blunt", swish: "swish-heavy", w: pr };
}

function runShot(s) {
  const dur = Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4;
  const pl = plates[s.stage.plate] || { surface: "concrete", indoor: false };
  const surface = s.stage.surface || pl.surface, indoor = s.stage.indoor ?? pl.indoor;
  const S = E.mountShot(s, dur);
  const st = S.shot.stage;
  // the stage clock → the shot clock (slow motion / stage.time warps): invert the engine's own warp
  const W = st.time ? (t) => H2Stage.warp(st.time, t) : (t) => t;
  // a clock running backwards or held (a cold-open rewind piece, a freeze) is silent; a stage time outside the shot's = none (NaN)
  if (st.time && !(W(dur) > W(0) + 0.05)) return { cues: [], surface, indoor, note: "reversed / held clock" };
  const toShot = (T) => { if (!st.time) return T; if (T < W(0) - 1e-3 || T > W(dur) + 1e-3) return NaN; let lo = 0, hi = dur; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (W(m) < T) lo = m; else hi = m; } return (lo + hi) / 2; };
  const who = new Map();
  for (const A of S.list) who.set(A.F, { kind: "actor", key: A.key, A });
  for (const cw of S.crowds || []) for (const m of Array.isArray(cw.m) ? cw.m : []) if (m && m.F) who.set(m.F, { kind: "crowd" });
  const cues = [], last = {};
  // spatial cues (v4): pan (-0.52..+0.52 from screen X), dist (0..1 from figure height on screen), room (indoor non-gun cues)
  const panOf = (px, C) => { if (!C || !C.r || !Number.isFinite(px)) return 0; const p = clamp((((px - C.r[0]) / Math.max(1, C.r[2] - C.r[0])) * 2 - 1) * 0.52, -0.52, 0.52); return Math.abs(p) >= 0.04 ? r2(p) : 0; };
  const distOf = (sPx, z) => { if (!Number.isFinite(sPx) || !Number.isFinite(z)) return 0; const d = clamp((0.24 - (100 * sPx * z) / 1080) / 0.2, 0, 1); return d >= 0.2 ? r2(d) : 0; };
  const add = (k, group, at, vol, why, seed, sp = null) => {
    if (!Number.isFinite(at)) return;
    const name = pick(group, `${s.id}:${k}:${seed}:${at.toFixed(2)}`, last);
    if (!name) return;
    const cue = { name, at: r3(Math.max(0, at)), vol: r3(clamp(vol, 0.05, 1.2)), k, why };
    if (sp) {
      if (sp.pan && Math.abs(sp.pan) >= 0.04) cue.pan = r2(clamp(sp.pan, -0.65, 0.65));
      if (sp.dist && sp.dist >= 0.2) cue.dist = r2(clamp(sp.dist, 0, 1));
      if (sp.room) cue.room = true;
    }
    cues.push(cue);
  };
  // figure height / frame height (35 % = 1), eased (√): a far figure is quieter, never inaudible against the ambience bed
  const sizeK = (sPx, z) => clamp(Math.sqrt((100 * sPx * z) / 1080 / 0.35), 0.45, 1.15);
  const onFrame = (p, R, m = 40) => p[0] > R[0] - m && p[0] < R[2] + m && p[1] > R[1] - m && p[1] < R[3] + m;
  // ---- per-frame tracks
  const T = new Map(); // F → track
  const cams = [];
  const frames = Math.ceil(dur * FPS);
  const t0 = Date.now(), LIMIT_MS = Math.max(60000, dur * 5000); // a Master Take runs its whole length once
  const W43 = S.m43 && H2Stage.W43 ? H2Stage.W43 : null; // motion 43: the water pass (wade steps, strokes, splashes, laps)
  const strokeTr = new Map(), wadeNow = new Map();
  const climb43 = W43 ? W43.climbs(S) : [], inClimb = (key, t) => climb43.some((G) => G.key === key && t >= G.T && t < G.T + G.dur);
  const hang37 = H2Stage.HANG37 && H2Stage.HANG37.quiet ? (w, t) => !!(w.A && H2Stage.HANG37.quiet(S, w.A, t)) : () => false; // H2-E037 pass D1: hanging / leaning / falling off the lift = its own cues (no footfalls / falls read off those limbs)
  const hoofTr = new Map(); // animals pass 1 (2026-11-23): a hoofed animal's track → hoof cues while it moves
  for (let k = 0; k <= frames; k++) {
    const t = Math.min(dur - 1e-3, k * DT), tS = W(t); // t = the shot clock (cues), tS = the stage clock (the engine's state helpers)
    drawn.length = 0;
    try { E.render(S, t); } catch (e) { return { err: `render t=${t.toFixed(2)}: ${e.message}` }; }
    for (const A of S.list) {
      if (!A.spec || A.spec.kind !== "animal" || !A.cur || A.cur.hidden || !["horse", "cow", "bullock", "calf", "deer_hind"].includes(A.spec.species)) continue;
      const tr = hoofTr.get(A) || { x: A.cur.x, y: A.cur.y, last: -9 }; hoofTr.set(A, tr);
      const hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1), v = Math.hypot(A.cur.x - tr.x, A.cur.y - tr.y) / DT / hs; tr.x = A.cur.x; tr.y = A.cur.y;
      if (k === 0 || v < 20) continue;
      const mg = A.cur.moving && A.cur.moving.gait, g = mg === "run" || mg === "sprint" ? "hoof-gallop" : mg === "trot" ? "hoof-trot" : mg === "walk" ? "hoof-walk" : v < 140 ? "hoof-walk" : v < 330 ? "hoof-trot" : "hoof-gallop", gap = g === "hoof-walk" ? 1.15 : 0.95;
      if (t - tr.last < gap) continue;
      const at = t; // round 3: t is already the shot clock (toShot(t) was NaN on a warped / take clock)
      const C = camRect(S), vis = A.headPx ? onFrame(A.headPx, C.r, 80) : true; if (!vis) continue;
      tr.last = t; add("hoof", g, at, 0.7 * clamp(sizeK(hs, C.z), 0.5, 1.1), `${A.key} ${g.slice(5)}`, A.key + Math.round(t * 10), { pan: panOf(A.cur.x, C), dist: distOf(hs, C.z) });
    }
    if (W43) for (const A of S.list) { // motion 43: how deep each actor stands now; a swimmer's strokes
      if (!A.cur || A.cur.hidden || !A.spec || A.spec.kind === "animal") continue;
      let dep = 0; try { dep = W43.surfNow(A) ? 1 : W43.wadeDepth(S, A, tS); } catch (e) { dep = 0; }
      wadeNow.set(A, dep);
      const sk = W43.strokeNow(A, tS); if (!sk) { strokeTr.delete(A); continue; }
      const per = sk.kind === "crawl" ? 2 : 1, n = Math.floor(sk.ph * per + (sk.kind === "breast" ? 0.38 : 0)), tr = strokeTr.get(A);
      strokeTr.set(A, n);
      if (tr == null || n <= tr) continue;
      const at = t;
      const C = camRect(S), hs = (A.cur.sNow || 1) * (A.spec.height || 1);
      if (A.headPx && !onFrame(A.headPx, C.r, 80)) continue;
      add("swim", "swim-stroke", at, (sk.kind === "tow" ? 0.55 : 0.72) * clamp(sizeK(hs, C.z), 0.5, 1.1), `${A.key} ${sk.kind} stroke`, A.key + n, { pan: panOf(A.cur.x, C), dist: distOf(hs, C.z) });
    }
    if (Date.now() - t0 > LIMIT_MS) return { err: `over ${Math.round(LIMIT_MS / 1000)} s in the engine — skipped` };
    const C = camRect(S);
    cams.push({ t, C });
    const seen = new Set();
    for (const d of drawn) {
      const w = who.get(d.F); if (!w || seen.has(d.F)) continue; seen.add(d.F);
      let tr = T.get(d.F);
      if (!tr) T.set(d.F, (tr = { w, ft: [null, null], peak: [0, 0], swing: [false, false], hh: [], lastStep: [-9, -9], fell: -9, root: [] }));
      const vis = d.a > 0.2 && onFrame(d.hd, C.r, 60);
      const base = Math.max(d.ft[0][1], d.ft[1][1]);
      const hh = (base - d.hd[1]) / d.s; // head height over the feet, figure units (standing ≈ 80)
      tr.hh.push({ t, hh, vis, s: d.s, z: C.z, p: d.hd, zb: d.z, C });
      tr.root.push([t, d.x, d.y, d.s]);
      // ---- footfalls (actors only, upright): a foot that swung fast (and faster than the other one: not a slide / a jump of the
      // whole body) comes to a near stop = planted. The speed is the foot's own on the stage (side walks, depth walks, stairs alike).
      const onHorse = w.kind === "actor" && w.A && w.A._mt39 && w.A._mt39.wins.some(([a, b]) => tS >= a - 0.05 && tS < b + 0.1); // animals pass 1: a rider's legs are not steps
      if (w.kind === "actor" && hh > 55 && !onHorse && !hang37(w, tS)) {
        const sp2 = [0, 1].map((i) => (tr.ft[i] ? Math.hypot(d.ft[i][0] - tr.ft[i][0], d.ft[i][1] - tr.ft[i][1]) / d.s / DT : 0));
        for (let i = 0; i < 2; i++) {
          const sp = sp2[i], other = sp2[1 - i];
          if (tr.ft[i]) {
            if (sp > 85 && sp > 1.8 * other) { tr.swing[i] = true; tr.peak[i] = Math.max(tr.peak[i] || 0, sp); }
            else if (tr.swing[i] && sp < Math.min(260, 0.4 * tr.peak[i])) { // a run's stance foot still slides back a little: relative to its swing
              if (t - tr.lastStep[i] > 0.24 && vis && onFrame(d.ft[i], C.r)) {
                const rs = tr.root, a = rs[Math.max(0, rs.length - 8)], b = rs[rs.length - 1];
                const rsp = rs.length > 1 ? Math.hypot(b[1] - a[1], b[2] - a[2]) / b[3] / Math.max(DT, b[0] - a[0]) : 0;
                if (rsp > 28) {
                  const run = rsp > 150 || tr.peak[i] > 420;
                  const surfK = surface === "metal" ? 0.62 : 1;
                  const whoK = d.z ? 0.42 : w.key === "you" ? 1 : 0.72;
                  const vol = (run ? 0.85 : 0.68 * clamp(tr.peak[i] / 240, 0.55, 1)) * sizeK(d.s, C.z) * surfK * whoK;
                  const wd = W43 && w.A ? wadeNow.get(w.A) || 0 : 0; if (wd >= 0.6 || (W43 && inClimb(w.key, tS))) { tr.lastStep[i] = t; tr.swing[i] = false; tr.peak[i] = 0; continue; } // motion 43: chest-deep — no footfall heard
                  const sg = wd >= 0.1 ? (run ? "wade-run" : "wade-walk") : W43 && surface !== "wet" && (W43.groundWet(S, tS) > 0.3) ? stepGroup("wet", run) : stepGroup(surface, run);
                  add(wd >= 0.1 ? "wade" : "step", sg, t - DT * 0.5, wd >= 0.1 ? vol * 1.15 : vol, `${w.key} ${run ? "run" : "walk"} ${wd >= 0.1 ? "in water" : surface}`, `${w.key}${i}`, { pan: panOf(d.ft[i][0], C), dist: distOf(d.s, C.z), room: indoor });
                  tr.lastStep[i] = t;
                }
              }
              tr.swing[i] = false; tr.peak[i] = 0;
            }
          }
        }
        tr.ft = [d.ft[0], d.ft[1]];
      } else { tr.ft = [d.ft[0], d.ft[1]]; tr.swing = [false, false]; tr.peak = [0, 0]; }
      // ---- falls: the head drops fast from standing / kneeling to the floor and stops
      const H = tr.hh, n = H.length;
      if (n > 3 && t - tr.fell > 0.8 && !(W43 && w.A && (wadeNow.get(w.A) || 0) >= 0.6) && !hang37(w, tS)) { // motion 43: a swimmer / floating body lying down in the water is no fall
        const cur = H[n - 1], pv = H[n - 2], rate = (pv.hh - cur.hh) / DT;
        if (rate < 25 && cur.hh < 46) { // settled low: look back ≤ 1 s for a fast drop from high
          let top = null, peak = 0;
          for (let j = n - 2; j >= 0 && H[j].t >= t - 1.0; j--) { const r = (H[j].hh - H[j + 1].hh) / DT; if (r > peak) peak = r; if (H[j].hh > 58) { top = H[j]; break; } }
          if (top && peak > 110 && cur.vis) {
            const flat = cur.hh < 24;
            const vol = (flat ? 0.85 : 0.65) * clamp(sizeK(cur.s, cur.z), 0.4, 1.2) * (w.kind === "crowd" ? 0.8 : 1);
            add("fall", fallGroup(surface), t - DT, vol, `${w.kind === "actor" ? w.key : "crowd"} ${flat ? "lies flat" : "sits down"}`, w.key || "c", { pan: panOf(cur.p[0], cur.C), dist: distOf(cur.s, cur.z), room: indoor });
            tr.fell = t;
          }
          // already down (sitting / kneeling after a knock-down) and now dropped flat: a smaller thud
          if (!top && cur.hh < 24 && cur.vis) {
            let from = null, pk2 = 0;
            for (let j = n - 2; j >= 0 && H[j].t >= t - 0.8; j--) { const r = (H[j].hh - H[j + 1].hh) / DT; if (r > pk2) pk2 = r; if (H[j].hh > 30) { from = H[j]; break; } }
            if (from && pk2 > 60) { add("fall", fallGroup(surface), t - DT, 0.5 * clamp(sizeK(cur.s, cur.z), 0.4, 1.2), `${w.kind === "actor" ? w.key : "crowd"} drops flat from the floor`, (w.key || "c") + "f", { pan: panOf(cur.p[0], cur.C), dist: distOf(cur.s, cur.z), room: indoor }); tr.fell = t; }
          }
        }
      }
    }
  }
  const camAt = (tt) => (cams.length ? cams.reduce((b, x) => (Math.abs(x.t - tt) < Math.abs(b.t - tt) ? x : b), cams[0]).C : null);
  // ---- blows: every contact the engine wrote on a body (after mount the victims' `do` carries `hit` steps: by = the attacker)
  const blows = [];
  for (const B of S.list) for (const q of B.do || []) {
    if (!q.hit || typeof q.t !== "number" || q.hit.kind === "bullet" || q.hit.fx === false && q.hit.kind) continue;
    const A = S.actors[q.hit.by];
    if (!A) continue;
    const K = (A.do || []).filter((r) => r.strike && typeof r.t === "number" && Math.abs(r.t - q.t) < 0.06).map((r) => r.strike)[0] || null;
    blows.push({ T: q.t, A, B, K, kill: q.hit.weight === "kill", heavy: q.hit.weight !== "light" });
  }
  // saddle combat (motion 52): a blow from the seat at one of a CROWD (no `hit` step: the crowd draws it by its events), and a saddle blow that missed
  if (H2Stage.SADDLE && H2Stage.SADDLE.events) { let ev = []; try { ev = H2Stage.SADDLE.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) { if (e.kind === "span" || e.kind === "round" || e.T == null || !(e.crowd || e.miss)) continue; const A = S.actors[e.by]; if (A) blows.push({ T: e.T, A, B: null, K: null, kill: !!e.kill, heavy: true, miss: !!e.miss, crowd: !!e.crowd }); } }
  // misses: a strike the engine marked as a miss (no hit) — the whoosh alone
  for (const A of S.list) for (const q of A.do || []) if (q.strike && typeof q.t === "number" && (q.strike._miss || q.strike.miss)) blows.push({ T: q.t, A, B: null, K: q.strike, miss: true });
  const sizeOf = (A, t) => { const tr = A && T.get(A.F); if (!tr || !tr.hh.length) return { k: 0.8, vis: true, pan: 0, dist: 0 }; const h = tr.hh.reduce((b, x) => (Math.abs(x.t - t) < Math.abs(b.t - t) ? x : b), tr.hh[0]); return { k: sizeK(h.s, h.z), vis: h.vis, pan: panOf(h.p[0], h.C), dist: distOf(h.s, h.z) }; };
  for (const b of blows.sort((x, y) => x.T - y.T)) {
    const at = toShot(b.T), c0 = blowClass(b.A, b.K, b.T), c = S.m32 && c0.w === "fire_extinguisher" ? { ...c0, g: "hit-ext" } : c0; // motion 32: the bottle's own clang
    if (!Number.isFinite(at)) continue;
    const sz = sizeOf(b.A, at);
    if (!sz.vis) continue;
    const spSw = { pan: sz.pan, dist: sz.dist };
    const spHit = { pan: sz.pan, dist: sz.dist, room: indoor };
    if (c.w !== "fist" && c.w !== "kick") add("swish", c.swish, Math.max(0, at - 0.11), (b.miss ? 0.75 : 0.45) * sz.k, `${b.A.key} swing (${c.w})`, b.A.key, spSw);
    else if (b.miss) add("swish", "swish-light", Math.max(0, at - 0.08), 0.6 * sz.k, `${b.A.key} swing (${c.w})`, b.A.key, spSw);
    if (!b.miss) add("hit", c.g, at, (b.kill ? 1 : b.heavy ? 0.85 : 0.65) * clamp(sz.k, 0.6, 1.2), `${b.A.key} → ${b.B ? b.B.key : "one of the crowd"} ${b.kill ? "kill" : "blow"} (${c.w})`, b.A.key, spHit);
  }
  // ---- motion 32: the extinguisher's discharge (a burst every ≈ 0.95 s of an ext_blast spray) and the pin pulled (pose ext_pin_out)
  if (S.m32) {
    for (const ob of S.objs || []) {
      const o = ob.o; if (!o || o.type !== "ext_blast") continue;
      const A = o.follow ? S.actors[o.follow] : null;
      for (const [a, b] of o.spray || [[o.at ?? 0, (o.at ?? 0) + 1.2]]) {
        for (let T0 = a; T0 < b - 0.25; T0 += 0.95) {
          const at = toShot(T0); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
          const sz = A ? sizeOf(A, at) : { k: 0.8, pan: 0, dist: 0 };
          add("spray", "spray-ext", at, 0.8 * clamp(sz.k, 0.6, 1.1), `${o.follow || "extinguisher"} sprays`, (o.follow || "x") + T0.toFixed(2), { pan: sz.pan, dist: sz.dist, room: indoor });
        }
      }
    }
    for (const A of S.list) for (const q of A.do || []) {
      if (q.pose !== "ext_pin_out" || typeof q.t !== "number") continue;
      const at = toShot(q.t); if (!Number.isFinite(at)) continue;
      const sz = sizeOf(A, at); if (!sz.vis) continue;
      add("pin", "pin-ext", Math.max(0, at - 0.05), 0.7 * sz.k, `${A.key} pulls the pin`, A.key, { pan: sz.pan, dist: sz.dist });
    }
  }
  // ---- motion 43: water — a body dropping in, breaking the surface, climbing out; boats lapping
  if (W43) {
    for (const ob of S.objs || []) {
      const o = ob.o; if (!o) continue;
      if (o.type === "plunge") for (const T0 of [].concat(o.at ?? 0)) { const at = toShot(T0); if (!Number.isFinite(at) || at < 0 || at > dur) continue; const C = camAt(at); if (C && Number.isFinite(o.x) && !onFrame([o.x, o.y], C.r, 120)) continue; add("splash", "splash-body", at, 0.95 * clamp(o.size ?? 1, 0.5, 1.2), "a body drops into the water", "pl" + T0, { pan: Number.isFinite(o.x) ? panOf(o.x, C) : 0 }); }
      if (o.type === "boat" && (o.bob ?? 1) > 0) for (let T0 = 0.4; T0 < dur - 0.6; T0 += 3.2) { const at = toShot(T0); if (!Number.isFinite(at)) continue; const C = camAt(at); if (C && Number.isFinite(o.x) && !onFrame([o.x, o.y], C.r, 200)) continue; add("lap", "water-lap", at, 0.5, `${o.kind || "boat"} lapping`, "lap" + (o.id || "") + T0.toFixed(1), { pan: Number.isFinite(o.x) ? panOf(o.x, C) : 0 }); }
    }
    for (const R of W43.rises(S)) { const A = S.actors[R.key], at = toShot(R.T + 0.12 * R.dur); if (!Number.isFinite(at)) continue; const sz = sizeOf(A, at); if (!sz.vis) continue; add("splash", "splash-small", at, 0.8 * sz.k, `${R.key} breaks the surface`, R.key + "rise", { pan: sz.pan, dist: sz.dist }); }
    for (const G of W43.climbs(S)) { const A = S.actors[G.key], at = toShot(G.T + 0.3 * G.dur); if (!Number.isFinite(at)) continue; const sz = sizeOf(A, at); if (!sz.vis) continue; add("splash", "water-climb", at, 0.75 * sz.k, `${G.key} climbs out of the water`, G.key + "climb", { pan: sz.pan, dist: sz.dist }); }
  }
  // ---- barricade pass (motion 46, 2026-11-23): nails, assault bangs, boards cracking / springing off, furniture toppling, chops — the
  // engine's own events (H2Stage.B46.events); gated on motion 46 (S.m46), like the water foley on 43
  if (S.m46 && H2Stage.B46) {
    let ev = []; try { ev = H2Stage.B46.events(S); } catch (e) { ev = []; }
    const G46 = { nail: ["hit-blunt", 0.55], bang: ["door-slam", 0.95], crack: ["fall-wood", 0.45], board_off: ["fall-wood", 0.7], topple: ["fall-wood", 1.0], crash: ["fall-wood", 1.0], chop: ["hit-blade", 0.85], hit_arm: ["hit-blunt", 0.7] };
    for (const e of ev) {
      const g = G46[e.kind]; if (!g) continue;
      const at = toShot(e.t); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const grp = e.kind === "bang" && e.metal ? "door-slam-metal" : (e.kind === "topple" || e.kind === "crash") && e.metal ? "fall-metal" : g[0]; // a steel piece (gun_rack) toppling = a clang
      add("b46", grp, at, g[1], `barricade ${e.kind}`, e.kind + (e.by || "") + e.t, { pan: Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0, room: indoor });
    }
  }
  // ---- injury pass (motion 47, 2026-11-24): a pained grunt / cry on a hurt (bad / a fall / a blast: the cry), a sharp breath through the
  // teeth on a wince (a tourniquet pulled, a stitch, the ribs after a fight, a head that aches), cloth torn for a dressing, a strap
  // pulled tight, pills shaken out, a gulp — the engine's own events (H2Stage.INJ47.events); a woman's voice for the women of the cast
  // (channel/h2/hair_registry.json styles, or cast `voice: "f"`); winces at most one per 2.5 s per actor
  if (S.m47 && H2Stage.INJ47) {
    let ev = []; try { ev = H2Stage.INJ47.events(S); } catch (e) { ev = []; }
    const lastW = {};
    for (const e of ev) {
      const A = S.actors[e.key]; if (!A) continue;
      const at = toShot(e.t); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const sz = sizeOf(A, at); if (!sz.vis) continue;
      const fem = female47(A), voice = e.kind === "hurt" || e.kind === "hurt_bad" || e.kind === "wince";
      if (e.kind === "wince") { if (at - (lastW[e.key] ?? -9) < 2.5) continue; lastW[e.key] = at; }
      const g = { hurt: fem ? "hurt-f" : "hurt-m", hurt_bad: fem ? "hurt-bad-f" : "hurt-bad-m", wince: fem ? "wince-f" : "wince-m", tear: "dress-tear", strap: "dress-strap", pills: "pills", drink: "drink-gulp" }[e.kind];
      if (!g) continue;
      const vol = (e.kind === "hurt_bad" ? 0.85 : e.kind === "hurt" ? 0.7 : e.kind === "wince" ? (e.soft ? 0.38 : 0.5) : 0.5) * clamp(sz.k, 0.6, 1.1);
      add(voice ? "inj47v" : "inj47", g, at, vol, `${e.key} ${e.kind.replace("_", " ")}${e.at ? " (" + e.at + ")" : ""}`, e.key + e.kind + e.t, { pan: sz.pan, dist: sz.dist, room: indoor });
    }
  }
  // ---- locks pass (2026-11-24, no motion level: only shots with a lock have events): keys, the key turning / missing, bolts, padlocks,
  // a locked door / chained gate rattling under a strain, a round off a padlock, the jamb splintering, a crowbar, picks, a keypad, a bar
  if (H2Stage.LOCKS) {
    let ev = []; try { ev = H2Stage.LOCKS.events(S); } catch (e) { ev = []; }
    const GL = { jingle: ["lk-jingle", 0.55], turn: ["lk-turn", 0.6], fumble: ["lk-fumble", 0.55], keys_drop: ["lk-keys-drop", 0.7], bolt: ["lk-bolt", 0.7], snap: ["lk-snap", 0.65],
      unsnap: ["lk-unsnap", 0.55], chain: ["chain-rattle", 0.6], rattle: ["lk-rattle", 0.75], ricochet: ["lk-ricochet", 0.9], splinter: ["lk-splinter", 0.95], pry: ["lk-pry", 0.75],
      pick: ["lk-pick", 0.45], beep: ["lk-beep", 0.45], ok: ["lk-ok", 0.55], bad: ["lk-bad", 0.6], maglock: ["lk-maglock", 0.5], bar: ["lk-bar", 0.8], fall: ["lk-fall", 0.6],
      cut: ["chain-cut", 0.9], snip: ["lk-snap", 0.55], bang: ["door-slam", 0.95] };
    for (const e of ev) {
      const g = GL[e.kind]; if (!g) continue;
      const at = toShot(e.t); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      let grp = g[0];
      if (e.kind === "rattle" && e.chain) grp = "lk-gate-rattle";
      if (e.kind === "bang" && e.metal) grp = "door-slam-metal";
      if (e.kind === "fall" && e.chain) grp = "chain-release";
      const vol = g[1] * (e.soft ? 0.6 : 1) * (e.kind === "rattle" ? Math.min(1.2, 0.8 + 0.25 * (e.force || 1)) : 1);
      add("lock", grp, at, vol, `lock ${e.kind}${e.door ? ` (${e.door})` : ""}`, "lk" + e.kind + e.t, { pan: Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0, room: indoor });
    }
  }
  // ---- restraints pass (2026-11-24, no motion level: only shots with bound actors / restraint steps have events): cuffs clicking on and
  // off, zip ties, rope knots / creaks, chains rattling / clanking taut at their end, padlocks, picks, keys, cuts (H2Stage.RST.events)
  if (H2Stage.RST) {
    let ev = []; try { ev = H2Stage.RST.events(S); } catch (e) { ev = []; }
    const GR = { cuff_click: ["rs-cuff-click", 0.7], cuff_open: ["rs-cuff-click", 0.6], cuff_ratchet: ["rs-cuff-ratchet", 0.5], zip: ["rs-zip", 0.6], zip_pull: ["rs-zip", 0.5],
      zip_snap: ["rs-rope-cut", 0.55], rope_creak: ["rs-rope-creak", 0.45], rope_knot: ["rope-tie", 0.55], rope_cut: ["rs-rope-cut", 0.7], rope_snap: ["rs-rope-cut", 0.7],
      chain_rattle: ["chain-rattle", 0.5], chain_clank: ["rs-chain-clank", 0.8], padlock: ["rs-padlock", 0.7], lock_pick: ["rs-lock-pick", 0.5], key_jingle: ["rs-key", 0.5], bolt_cut: ["chain-cut", 0.9] };
    for (const e of ev) {
      const g = GR[e.kind]; if (!g) continue;
      const at = toShot(e.t); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const A = S.actors[e.key], sz = A ? sizeOf(A, at) : { pan: Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0, dist: 0, vis: true };
      add("rst", g[0], at, g[1] * (e.soft ? 0.7 : 1), `restraint ${e.kind} (${e.key})`, e.kind + e.key + e.t.toFixed(2), { pan: sz.pan, dist: sz.dist, room: indoor });
    }
  }
  // ---- crowd-push pass (motion 48, 2026-11-24): things knocked over by a crowd / the dead / a shove / a vehicle — the engine's own events
  // (H2Stage.PUSH.events): a rattle / creak as it starts to give, the scrape of a skid, the crash where it lands (by material: metal clang,
  // wood crash, a shelf of tins, a scaffold), glass cracking then bursting, cans rolling, a cart rattling away, a tent folding. Not gated: only
  // shots with pushables have events (all new objects / keys).
  if (H2Stage.PUSH) {
    let ev = []; try { ev = H2Stage.PUSH.events(S); } catch (e) { ev = []; }
    const MAT = (e, by) => by[e.mat] || by.def;
    for (const e of ev) {
      let g = null, v = 0.6;
      if (e.kind === "wobble") [g, v] = MAT(e, { metal: ["cp-rattle-metal", 0.45], wood: ["cp-creak", 0.4], cloth: ["cp-cloth", 0.3], def: [null, 0] });
      else if (e.kind === "scrape") [g, v] = MAT(e, { wood: ["cp-creak", 0.55], def: ["cp-scrape-metal", 0.7] });
      else if (e.kind === "tip") [g, v] = MAT(e, { metal: ["cp-creak", 0.45], wood: ["cp-creak", 0.6], def: [null, 0] });
      else if (e.kind === "land") [g, v] = /shelf/.test(e.kindOf) ? ["cp-crash-shelf", 1] : /scaffold/.test(e.kindOf) ? ["cp-crash-scaffold", 1] : MAT(e, { metal: ["cp-clang", e.big ? 1 : 0.85], wood: ["cp-crash-wood", e.big ? 1 : 0.85], plastic: ["cp-plastic", 0.75], cloth: ["cp-cloth", 0.55], concrete: ["fall-concrete", 0.9], def: ["cp-crash-wood", 0.8] });
      else if (e.kind === "kick") [g, v] = MAT(e, { metal: ["cp-clang", 0.55], wood: ["cp-crash-wood", 0.45], def: ["cp-plastic", 0.6] });
      else if (e.kind === "shoved") [g, v] = ["cp-scrape-metal", 0.9];
      else if (e.kind === "crack") [g, v] = ["cp-glass-crack", 0.8];
      else if (e.kind === "burst") [g, v] = ["cp-glass-burst", 1];
      else if (e.kind === "collapse") [g, v] = ["cp-cloth", 0.7];
      else if (e.kind === "buckle") [g, v] = ["cp-clang", 0.9];
      else if (e.kind === "cart") [g, v] = ["cp-cart-rattle", 0.7];
      else if (e.kind === "vehicle_hit") [g, v] = MAT(e, { glass: ["cp-glass-burst", 1], cloth: ["cp-cloth", 0.7], def: ["cp-clang", 1] });
      else if (e.kind === "spill") [g, v] = /cans|bottles|fruit/.test(e.spill || "") ? ["cp-cans-roll", 0.6] : /tubes/.test(e.spill || "") ? ["cp-clang", 0.6] : /rubbish|boxes/.test(e.spill || "") ? ["cp-plastic", 0.4] : [null, 0];
      if (!g) continue;
      const at = toShot(e.t); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const C = camAt(at); if (C && Number.isFinite(e.x) && !onFrame([e.x, e.y], C.r, 160)) v *= 0.6;
      add("cp48", g, at, v, `${e.obj} ${e.kind}`, `${e.obj}${e.kind}${e.t}`, { pan: Number.isFinite(e.x) ? panOf(e.x, C) : 0, room: indoor });
    }
  }
  // ---- stealth pass (2026-11-24, no motion level: only shots with stealth steps / aware dead have events): a thrown thing whooshing off
  // and landing (stone / can clatter, bottle smash), a misstep (glass crunch, a can kicked, a board creak, a twig), the dead growling as they
  // hear, sniffing as they search / pass a hider, snarling as they spot; a held breath's heartbeat (every 2.8 s) and the breath out after it;
  // hush windows (the ambience ducked a touch while the breath is held) go to the shot's `hush` for pipeline/duck_fx.py
  let hush49 = [];
  if (H2Stage.STEALTH && H2Stage.STEALTH.on(S)) {
    let ev = []; try { ev = H2Stage.STEALTH.events(S); hush49 = H2Stage.STEALTH.hush(S); } catch (e) { ev = []; }
    const LAND = { stone: ["sl-clatter-stone", 0.8], can: ["sl-clatter-can", 0.85], bottle: ["sl-bottle-smash", 1] };
    const MISS = { glass: ["sl-glass-crunch", 0.85], bottle: ["sl-glass-crunch", 0.85], can: ["sl-clatter-can", 0.8], board: ["sl-board-creak", 0.75], branch: ["sl-twig", 0.8], gravel: ["sl-glass-crunch", 0.5] };
    for (const e of ev) {
      let g = null;
      if (e.kind === "throw") g = ["sl-throw", 0.55];
      else if (e.kind === "land") g = LAND[e.sub] || LAND.stone;
      else if (e.kind === "misstep") g = MISS[e.sub] || MISS.glass;
      else if (e.kind === "growl") g = ["sl-growl", 0.6];
      else if (e.kind === "sniff") g = ["sl-sniff", 0.55];
      else if (e.kind === "snarl") g = ["sl-snarl", 0.95];
      else if (e.kind === "heartbeat") g = ["sl-heartbeat", 0.7];
      else if (e.kind === "breath_out") g = ["sl-breath-out", 0.6];
      if (!g) continue;
      const at = toShot(e.t); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const C = camAt(at), A = S.actors[e.key];
      let v = g[1], pan = 0;
      if (Number.isFinite(e.x)) { pan = panOf(e.x, C); if (C && !onFrame([e.x, e.y], C.r, 160)) v *= e.kind === "land" || e.kind === "snarl" ? 0.8 : 0.5; }
      else if (A) { const sz = sizeOf(A, at); pan = sz.pan; }
      add("st49", g[0], at, v, `stealth ${e.kind}${e.sub ? " " + e.sub : ""} (${e.key})`, e.kind + e.key + e.t.toFixed(2), { pan, room: indoor });
    }
  }
  // ---- weather pass (2026-11-24, FOLEY_V 17; no motion level: only shots with weather make events): beds every ≈ 3.2 s (rain light / steady /
  // heavy / on the roof / muffled, wind breeze / strong / gale / muffled, sand, blizzard, whirlwind, hail), gusts, thunder near / far, hail on
  // metal, debris skipping / skittering, a loose sign / shutter banging, cloth flapping, a tree split by lightning, rain hissing on a fire, an
  // umbrella snapping inside out. The cue's class = its kit group's (foley-lib weatherClass: rain / wind / thunder … — a planned SFX of that
  // class covers it). Beds and thunder are heard whatever is on screen; a one-shot placed off frame is softer.
  if (H2Stage.WX && H2Stage.WX.events) {
    let ev = []; try { ev = H2Stage.WX.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      if (!e || !e.g) continue;
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const C = camAt(at), k = weatherClass(e.g), bed = /^(rain|wind|sandst|blizzard|whirl|hail)$/.test(k) && e.g !== "wx-hail-metal";
      let vol = e.vol ?? 0.6;
      if (!bed && k !== "thunder" && C && Number.isFinite(e.x) && Number.isFinite(e.y) && !onFrame([e.x, e.y], C.r, 160)) vol *= 0.6;
      add(k, e.g, at, vol, e.why || e.g, e.key || `${e.g}${e.T}`, { pan: Number.isFinite(e.x) ? panOf(e.x, C) : 0, dist: 0, room: e.room ?? indoor });
    }
  }
  // ---- rounds
  for (const ob of S.objs || []) {
    const o = ob.o; if (!o || o.type !== "gunfire") continue;
    let kind = "rifle"; try { kind = H2Stage.fireKind(o); } catch (e) { /* default */ }
    if (kind === "silenced" || kind === "bolt") continue;
    const g = `gun-${kind === "hmg" ? "rifle" : kind}${indoor ? "-in" : ""}`;
    let ts = []; try { ts = H2Stage.shotTimes(o); } catch (e) { ts = o.shots || []; }
    ts = ts.map((x) => (typeof x === "number" ? x : x && x.t)).filter((x) => typeof x === "number");
    const shooter = o.actor ? S.actors[o.actor] : null;
    let lastAt = -9;
    for (const T0 of ts) {
      const at = toShot(T0);
      if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const vol = kind === "hmg" ? 0.9 : 1;
      const sz = shooter ? sizeOf(shooter, at) : { pan: Number.isFinite(o.x) ? panOf(o.x, camAt(at)) : 0, dist: 0 };
      const spG = { pan: sz.pan, dist: sz.dist * 0.5 }; // gunshots carry far: half distance rolloff
      // a fast burst (rounds < 0.09 s apart) is heard as every other round, the rest under it
      if (at - lastAt < 0.09) { add("gun", g, at, vol * 0.6, `${o.actor || o.vehicle} ${kind} (burst)`, o.actor || "v", spG); lastAt = at; continue; }
      add("gun", g, at, vol, `${o.actor || o.vehicle || "gun"} ${kind}${indoor ? " indoors" : ""}`, o.actor || "v", spG); lastAt = at;
    }
  }
  // ---- motion 45 (2026-11-23): blasts (near / indoors / far by the fireball's size on screen, debris after a big one), fires catching,
  // a molotov thrown (whoosh) and smashing, the crackle / roar bed of a fire on screen, a smoke grenade's hiss, coughs in room smoke
  const B45 = S.m45 && H2Stage.B45 ? H2Stage.B45 : null;
  if (B45) {
    const inDur = (at) => Number.isFinite(at) && at >= 0 && at <= dur;
    for (const b of B45.bangs(S)) {
      const at = toShot(b.t); if (!inDur(at)) continue;
      const C = camAt(at), big = (b.R * (C ? C.z : 1)) / 1080, g = indoor ? "bang-in" : big < 0.045 ? "bang-far" : "bang-near";
      add("bang", g, at, g === "bang-far" ? 0.8 : clamp(0.8 + big * 2.5, 0.8, 1.15), `${b.kind} bang${indoor ? " indoors" : big < 0.045 ? " (far)" : ""}`, `bg${b.t}`, { pan: panOf(b.x, C) });
      if (!indoor && big >= 0.08 && b.kind !== "door" && inDur(at + 0.9)) add("debris", "debris-fall", at + 0.9, 0.55, "debris pattering down", `db${b.t}`, { pan: panOf(b.x, C) });
    }
    for (const q of B45.ignitions(S)) {
      const at = toShot(q.t); if (!inDur(at)) continue;
      const A = q.actor ? S.actors[q.actor] : null, sz = A ? sizeOf(A, at) : { k: 0.8, vis: true, pan: q.x != null ? panOf(q.x, camAt(at)) : 0, dist: 0 };
      if (A && !sz.vis) continue;
      const small = q.kind === "rag" || q.kind === "jet";
      add("ignite", small ? "ignite-small" : "ignite", at, small ? 0.6 * clamp(sz.k, 0.6, 1.1) : q.w > 300 ? 1 : 0.8, `${q.kind === "rag" ? `${q.actor} lights the rag` : q.kind === "jet" ? `${q.actor || "jet"} fires` : `${q.kind === "molotov" ? "the molotov's fuel" : "the fuel"} catches`}`, `ig${q.t}`, { pan: sz.pan, dist: sz.dist, room: indoor });
    }
    for (const q of B45.throws(S)) { const at = toShot(q.t); if (inDur(at) && q.lit) add("throwb", "throw-burn", at, 0.6, "a burning bottle thrown", `th${q.t}`, { pan: panOf(q.x, camAt(at)) }); }
    for (const q of B45.smashes(S)) { const at = toShot(q.t); if (inDur(at)) add("smash", "glass-smash", at, 0.85, "the bottle smashes", `sm${q.t}`, { pan: panOf(q.x, camAt(at)), room: indoor }); }
    for (const q of B45.smokes(S)) for (let T0 = q.t, n = 0; T0 < q.t + q.dur && n < 8; T0 += 2.4, n++) { const at = toShot(T0); if (inDur(at)) add("hiss", "smoke-hiss", at, n ? 0.45 : 0.65, "the smoke grenade hisses", `sh${T0.toFixed(1)}`, { pan: panOf(q.x, camAt(at)), room: indoor }); }
    const fires = B45.fires(S, dur);
    if (fires.length) for (let at = 0.15; at < dur - 0.4; at += 2.7) {
      const T0 = W(at), C = camAt(at); if (!C) continue;
      let best = 0, px = 960;
      for (const f of fires) { if (T0 < f.t0 || T0 > f.t1 || !onFrame([f.x, f.y], C.r, 160)) continue; const w = (f.w * C.z) / 1920; if (w > best) { best = w; px = f.x; } }
      if (best < 0.05) continue;
      add("firebed", best > 0.25 ? "fire-roar" : "fire-bed", at, clamp(0.4 + best, 0.4, 0.85), `a fire on screen (${Math.round(best * 100)} % of the width)`, `fb${at.toFixed(1)}`, { pan: panOf(px, C), room: indoor });
    }
    const coughN = {};
    for (const q of B45.coughs(S)) {
      const A = S.actors[q.key]; if (!A) continue;
      for (let T0 = q.t + (q.k === "cover" ? 0.35 : 0.2); T0 < dur && (coughN[q.key] || 0) < 4; T0 += 2.6 + hash01(q.key + T0) * 1.2) {
        const at = toShot(T0); if (!inDur(at)) break; const sz = sizeOf(A, at); if (!sz.vis) continue;
        coughN[q.key] = (coughN[q.key] || 0) + 1; add("cough", "cough", at, 0.6 * clamp(sz.k, 0.6, 1.1), `${q.key} coughs in the smoke`, `co${q.key}${T0.toFixed(1)}`, { pan: sz.pan, dist: sz.dist, room: indoor });
        if (q.k === "cover") break; // the crouch (if any) coughs on
      }
    }
  }
  // ---- archery (2026-11-23): releases, flights, landings, the crank, arrows pulled / drawn
  for (const ob of S.objs || []) {
    const o = ob.o; if (!o || o.type !== "arrow") continue;
    const T0 = o.t ?? o.at ?? 0, F = o.flight ?? 0.3, bolt = o.style === "bolt", byK = typeof o.from === "string" ? o.from : o._by || null, A = byK ? S.actors[byK] : null; // _by: a bolt from a two-wheeler's seat leaves a computed muzzle point (saddle combat, motion 52)
    const at0 = toShot(T0);
    if (Number.isFinite(at0) && at0 >= 0 && at0 <= dur) {
      const sz = A ? sizeOf(A, at0) : { k: 0.7, vis: true, pan: Array.isArray(o.from) ? panOf(o.from[0], camAt(at0)) : 0, dist: 0 };
      if (A && sz.vis) add("bow", bolt ? "xbow-shot" : "bow-release", at0, 0.85 * clamp(sz.k, 0.6, 1.1), `${byK} ${bolt ? "crossbow" : "bow"} release`, `${byK}${T0}`, { pan: sz.pan, dist: sz.dist });
      if (F > 0.22) add("whoosh", "arrow-flight", at0 + 0.04, 0.45, `${bolt ? "bolt" : "arrow"} in flight`, `fl${T0}`, { pan: sz.pan, dist: sz.dist });
    }
    const stick = o.stick || (o.to && !Array.isArray(o.to) && o.to.actor ? "body" : "wood");
    const g = stick === "body" ? "arrow-body" : stick === "ground" ? "arrow-ground" : stick === "wood" ? "arrow-wood" : null;
    const at1 = toShot(T0 + F);
    if (!g || !Number.isFinite(at1) || at1 < 0 || at1 > dur) continue;
    const B = o.to && !Array.isArray(o.to) && o.to.actor ? S.actors[o.to.actor] : null;
    const sz = B ? sizeOf(B, at1) : { k: 0.7, vis: true, pan: Array.isArray(o.to) ? panOf(o.to[0], camAt(at1)) : 0, dist: 0 };
    if (sz.vis) add("hit", g, at1, 0.85 * clamp(sz.k, 0.6, 1.1), `${bolt ? "bolt" : "arrow"} into ${stick}${B ? " (" + B.key + ")" : ""}`, `ah${T0}`, { pan: sz.pan, dist: sz.dist, room: indoor });
  }
  for (const ob of S.objs || []) { // crowd kill waves with arrows: every other landing
    const o = ob.o; if (!o || o.type !== "arrow_volley" || !Array.isArray(o._runs)) continue;
    o._runs.forEach((R, i) => { if (i % 2) return; const at = toShot(R.T1); if (Number.isFinite(at) && at >= 0 && at <= dur) add("hit", "arrow-body", at, 0.6, "arrow volley lands", `av${i}`, { pan: panOf(R.P0[0] + R.dx, camAt(at)), room: indoor }); });
  }
  for (const A of S.list) for (const q of A.do || []) {
    if (typeof q.t !== "number") continue;
    let k = null, g = null, T = q.t, why = "";
    if (q.span && q.span.by === "hand") { // spanned by hand: the string creaks back, clicks onto the latch
      const dh = Math.max(2.0, q.span.dur ?? 2.6), atL = toShot(q.t + dh - 1.0);
      if (Number.isFinite(atL) && atL >= 0 && atL <= dur) { const sz = sizeOf(A, atL); if (sz.vis) add("crank", "xbow-latch", atL, 0.6 * clamp(sz.k, 0.6, 1.1), `${A.key} latches the string`, `${A.key}latch${q.t}`, { pan: sz.pan, dist: sz.dist }); }
      k = "crank"; g = "xbow-hand"; T = q.t + 0.6; why = "pulls the crossbow string back";
    }
    else if (q.span) { k = "crank"; g = "xbow-span"; T = q.t + 0.4; why = "cranks the crossbow"; }
    else if (q.pull_arrow || q.pick_arrow) { k = "apull"; g = "arrow-pull"; why = q.pull_arrow ? "pulls an arrow out" : "picks an arrow up"; }
    else if (q._nockDec && typeof q.pose === "string" && /^bow_nock/.test(q.pose)) { k = "apull"; g = "quiver-draw"; T = q.t + 0.12; why = "draws an arrow from the quiver"; }
    if (!k) continue;
    const at = toShot(T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
    const sz = sizeOf(A, at); if (!sz.vis) continue;
    add(k, g, at, 0.6 * clamp(sz.k, 0.6, 1.1), `${A.key} ${why}`, `${A.key}${k}${T}`, { pan: sz.pan, dist: sz.dist });
  }
  // ---- saddle combat (motion 52, guide/saddle-combat.md): the crossbow cranked in the saddle (its blows, rounds and bolts are heard from the
  // hits, the gunfire and the arrows above)
  if (H2Stage.SADDLE && H2Stage.SADDLE.events) {
    let ev = []; try { ev = H2Stage.SADDLE.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      if (e.kind !== "span") continue;
      const A = S.actors[e.by], at = toShot(e.T + 0.1); if (!A || !Number.isFinite(at) || at < 0 || at > dur) continue;
      const sz = sizeOf(A, at); if (sz.vis) add("crank", "xbow-span", at, 0.6 * clamp(sz.k, 0.6, 1.1), `${A.key} cranks the crossbow in the saddle`, `${A.key}sdspan${e.T}`, { pan: sz.pan, dist: sz.dist });
    }
  }
  // ---- animals (2026-11-23 + P1-5 2026-11-30): voices from the animals' own steps (after the mount: bite / bark_at / knocked are steps now)
  for (const A of S.list) {
    if (!A.spec || A.spec.kind !== "animal") continue;
    const sp = A.spec.species || "";
    const steps = (A.do || []).filter((q) => typeof q.t === "number").sort((a, b) => a.t - b.t), small = ["terrier", "spaniel"].includes(sp);
    const lastSay = {};
    const say = (g, T, why, vol = 0.8, minGap = 0) => {
      const at = toShot(T); if (!Number.isFinite(at) || at < 0 || at > dur) return;
      if (minGap > 0 && at - (lastSay[g] ?? -9) < minGap) return;
      lastSay[g] = at;
      const sz = sizeOf(A, at); add("animal", g, at, vol * clamp(sz.k, 0.55, 1.1), `${A.key} ${why}`, A.key + g + T.toFixed(2), { pan: sz.pan, dist: sz.dist, room: indoor });
    };
    const emitVoice = (q, i) => {
      const nm = q.cycle && typeof q.cycle === "object" ? q.cycle.name : null;
      const nextT = (steps.slice(i + 1).find((r) => r.cycle !== undefined || r.pose) || { t: dur }).t;
      if (sp === "cat") {
        if (q.pose === "hiss" || q.pose === "snarl" || nm === "snarl" || q.pose === "lunge" || q.knocked) say("cat-hiss", q.t + 0.04, "hisses", 0.78, 0.7);
        else if (nm === "call" || nm === "bark") { const rate = (q.cycle && q.cycle.rate) || 0.7; for (let T = q.t + 0.08, n = 0; T < nextT && n < 4; T += 1 / rate, n++) say("cat-meow", T, "meows", 0.72, 0.7); }
        else if (q.pose === "call" || q.pose === "bawl" || q.pose === "bark" || q.meow) say("cat-meow", q.t + 0.08, "meows", 0.72, 0.7);
        return;
      }
      if (sp === "goat") {
        if (q.pose === "butt" || q.pose === "slam" || nm === "slam") say("goat-butt", q.t + 0.08, "butts", 0.82, 0.7);
        else if (nm === "bawl" || nm === "call") { const rate = (q.cycle && q.cycle.rate) || 0.6; for (let T = q.t + 0.08, n = 0; T < nextT && n < 4; T += 1 / rate, n++) say("goat-bleat", T, "bleats", 0.8, 0.8); }
        else if (q.pose === "bawl" || q.pose === "call" || q.pose === "bark" || q.bleat) say("goat-bleat", q.t + 0.08, "bleats", 0.8, 0.8);
        return;
      }
      if (sp === "pig") {
        if (q.knocked || q.pose === "spook" || q.pose === "lunge" || q.squeal || (q.go && /run|sprint/.test(q.go.gait || ""))) say("pig-squeal", q.t + 0.05, "squeals", 0.85, 0.9);
        else if (nm === "bawl" || nm === "call") { const rate = (q.cycle && q.cycle.rate) || 0.65; for (let T = q.t + 0.08, n = 0; T < nextT && n < 4; T += 1 / rate, n++) say("pig-oink", T, "oinks", 0.68, 0.8); }
        else if (q.pose === "graze" || q.pose === "bawl" || q.pose === "call" || q.oink) say("pig-oink", q.t + 0.08, q.pose === "graze" ? "roots, oinks" : "oinks", q.pose === "graze" ? 0.55 : 0.68, 1.2);
        return;
      }
      if (sp === "chicken") {
        if (q.pose === "flap" || nm === "flap" || q.pose === "fly" || q.knocked || (q.go && /fly|run/.test(q.go.gait || ""))) say("chicken-squawk", q.t + 0.05, "squawks", 0.8, 0.9);
        else if (nm === "call") { const rate = (q.cycle && q.cycle.rate) || 0.75; for (let T = q.t + 0.08, n = 0; T < nextT && n < 4; T += 1 / rate, n++) say("chicken-cluck", T, "clucks", 0.62, 0.7); }
        else if (q.pose === "call" || q.pose === "peck" || q.cluck) say("chicken-cluck", q.t + 0.08, q.pose === "peck" ? "pecks, clucks" : "clucks", q.pose === "peck" ? 0.5 : 0.62, 1.1);
        return;
      }
      if (sp === "wolf") {
        if (q.pose === "howl" || nm === "howl" || q.howl) say("wolf-howl", q.t + 0.08, "howls", 0.88, 2.0);
        if (q.pose === "bite_pull" || q.pose === "bite_high" || q.pose === "snarl" || nm === "snarl" || q.pose === "lunge") say("wolf-growl", q.t + 0.05, "growls", 0.84, 1.2);
        if (nm === "woof" || nm === "bark") { const rate = q.cycle.rate || 1.6; let n = 0; for (let T = q.t + 0.1; T < nextT && n < 6; T += 1 / rate, n++) say("dog-bark", T, "barks"); }
        if (q.knocked) say("dog-yelp", q.t + 0.04, "yelps");
        return;
      }
      if (nm === "woof" || nm === "bark") { const rate = q.cycle.rate || 1.6; let n = 0; for (let T = q.t + 0.1; T < nextT && n < 6; T += 1 / rate, n++) say(small || nm === "bark" ? "dog-bark-small" : "dog-bark", T, "barks"); }
      if (q.pose === "bite_pull" || q.pose === "bite_high") say("dog-growl", q.t + 0.05, "growls, jaws shut");
      if (q.knocked) say("dog-yelp", q.t + 0.04, "yelps");
      if (q.pose === "rear" || q.pose === "spook") say("horse-whinny", q.t + 0.1, "whinnies");
      if (q.pose === "buck") say("horse-snort", q.t + 0.05, "snorts", 0.6);
    };
    if (NEW_ANIMAL_SP.has(sp) && A.pose && !steps.some((q) => q.t < 0.2 && q.pose)) emitVoice({ t: 0, pose: A.pose }, -1);
    steps.forEach((q, i) => emitVoice(q, i));
  }
  // ---- H2-E039 prison kit (2026-11-23): fence arcs / zaps, the generator's switch / start / stop, tear gas (roll, hiss, coughs), a grate
  // clanging down, chains (rattle, cut), the noise trap's cans, the yard camera's motor, cell doors, the roof gun's dry clack + belt feed,
  // taps on a pipe / duct — the engine lists them (H2Stage.E039.events: only these new object types / steps, so older shots hear nothing new)
  if (H2Stage.E039 && H2Stage.E039.events) {
    let ev = []; try { ev = H2Stage.E039.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const A = e.actor ? S.actors[e.actor] : null, sz = A ? sizeOf(A, at) : null;
      if (sz && !sz.vis) continue;
      const pan = sz ? sz.pan : Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e039", e.g, at, (e.vol ?? 0.8) * (sz ? clamp(sz.k, 0.6, 1.1) : 1), e.why, e.key, { pan, dist: sz ? sz.dist : 0, room: indoor && e.g !== "gun-dry" });
    }
  }
  // ---- H2-E039 pass B (2026-11-23): car stacks groaning / crashing / dust, the cabin crushed, the crane's release + slew, the forklift's
  // hydraulics + engine, the cage rattled / opened, a rung snapping, hands tied, boosts, a calendar turned, a tin boiling (H2Stage.E039B.events)
  if (H2Stage.E039B && H2Stage.E039B.events) {
    let ev = []; try { ev = H2Stage.E039B.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const A = e.actor ? S.actors[e.actor] : null, sz = A ? sizeOf(A, at) : null;
      if (sz && !sz.vis) continue;
      const pan = sz ? sz.pan : Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e039b", e.g, at, (e.vol ?? 0.8) * (sz ? clamp(sz.k, 0.6, 1.1) : 1), e.why, e.key, { pan, dist: sz ? sz.dist : 0, room: indoor && !/crash|rumble/.test(e.g) });
    }
  }
  // ---- H2-E040 pass A (2026-11-25, no motion level: only its new object types / steps make events): the tandem helicopter (rotor beat,
  // spin-up / wind-down, ramp, wash, strain, tail strike, crash, fall), containers (doors, slam, tip), machine guns (bursts, dry, feed), PA
  // horn speakers, the horde pouring over a wall, the canopy (flap, cut away), the plank, the pole shove (H2Stage.E040A.events)
  if (H2Stage.E040A && H2Stage.E040A.events) {
    let ev = []; try { ev = H2Stage.E040A.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const pan = Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e040a", e.g, at, e.vol ?? 0.8, e.why, e.key, { pan, dist: 0, room: indoor && !/heli|mg-burst|horde/.test(e.g) });
    }
  }
  // ---- H2-E037 pass A (2026-11-29, no motion level: only its new object types / the switch step on a big_switch / breaker make events): the
  // scissor lift (motor, stop, jolt, rail rattle), the bale wall (drag, thud, wiring, creak, collapse, catching), the baler, the garden-center
  // lights blazing, the switch throw + the arcs + the power dying, the sprinklers bursting, the tyre cage, the floor chain, a pallet jack
  // cracking, the singing toy, the heater (H2Stage.E037A.events)
  if (H2Stage.E037A && H2Stage.E037A.events) {
    let ev = []; try { ev = H2Stage.E037A.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const pan = Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e037a", e.g, at, e.vol ?? 0.8, e.why, e.key, { pan, dist: 0, room: indoor && !/collapse|arc-crackle/.test(e.g) });
    }
  }
  // ---- H2-E037 pass B (2026-11-29, no motion level: only its new object types / steps make events): the code knocked on a door + bolts,
  // the line truck (starter, catch, boom hydraulics, rattle, bonnet, bins, outriggers), the arc flash (crackle, boom, glass, fires), the
  // switchyard hum, cables clamped on, streetlights buzzing on, a live line crackling (H2Stage.E037B.events)
  if (H2Stage.E037B && H2Stage.E037B.events) {
    let ev = []; try { ev = H2Stage.E037B.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const pan = Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e037b", e.g, at, e.vol ?? 0.7, e.why, e.key, { pan, dist: 0, room: indoor && !/arc-flash|engine/.test(e.g) });
    }
  }
  // ---- H2-E037 pass C (2026-11-29, no motion level): a scissor-lift rider knocked against the rail / folding over it, a shock_stiff body
  // crackling (H2Stage.E037C.events; the bucket climbs ride the boarding events, the bale haul pass A's)
  if (H2Stage.E037C && H2Stage.E037C.events) {
    let ev = []; try { ev = H2Stage.E037C.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const pan = Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e037c", e.g, at, e.vol ?? 0.7, e.why, e.key, { pan, dist: 0, room: indoor && !/arc-crackle/.test(e.g) });
    }
  }  // ---- H2-E041 pass B (2026-12-01, no motion level: only its new object types / steps make events): the double-deck jet outside (touchdown,
  // reverse thrust, an engine start, the flame-out, the nose gear, the belly scrape, the hangar wall, the fence), evacuation slides (bang, down,
  // claw, release), runway edge lamps (H2Stage.E041B.events)
  if (H2Stage.E041B && H2Stage.E041B.events) {
    let ev = []; try { ev = H2Stage.E041B.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const A = e.actor ? S.actors[e.actor] : null, sz = A ? sizeOf(A, at) : null;
      if (sz && !sz.vis) continue;
      const pan = sz ? sz.pan : Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e041b", e.g, at, (e.vol ?? 0.8) * (sz ? clamp(sz.k, 0.6, 1.1) : 1), e.why, e.key, { pan, dist: sz ? sz.dist : 0, room: indoor && !/jet-|fence-burst/.test(e.g) });
    }
  }
  // ---- H2-E041 pass A (2026-12-01, no motion level: only its new furniture kinds / object types / steps / stage.turbulence make events):
  // meal carts (brake clack / squeal, roll, rattle, chain, cargo net), turbulence (rumble, drops, slams, lurches, bodies on the ceiling,
  // luggage slides, everyone dropping into their seats), the cabin kit (lights rows, blinds, interphone, PA chime, AED, extinguisher bracket,
  // floor hatch + panel + bolts + straps, bunk curtain, throttles, parking brake, side window, rope reel) and the smoke-crawl steps
  // (H2Stage.E041A.events)
  if (H2Stage.E041A && H2Stage.E041A.events) {
    let ev = []; try { ev = H2Stage.E041A.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const pan = Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e041a", e.g, at, e.vol ?? 0.7, e.why, e.key, { pan, dist: 0, room: indoor && !/turbulence-rumble|cabin-drop|cabin-lurch/.test(e.g) });
    }
  }

  // ---- H2-E042 passes A, B & C (2026-12-02, no motion level): bolt_cam, crossbow_ecu, weld_arc, ricochet, cruiser wobble, iron_beast plow / horn / axle_snap, bridge plunges
  for (const [tag42, mod42] of [["e042a", H2Stage.E042A], ["e042b", H2Stage.E042B], ["e042c", H2Stage.E042C]]) {
    if (mod42 && mod42.events) {
      let ev = []; try { ev = mod42.events(S) || []; } catch (e) { ev = []; }
      for (const e of ev) {
        const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
        const pan = Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
        add(tag42, e.g, at, e.vol ?? 0.75, e.why, e.key, { pan, dist: 0, room: indoor && !/horn|splash|arrow-flight/.test(e.g) });
      }
    }
  }
  // ---- H2-E043 pass A (2026-12-04, no motion level): rope coils jolt / shoved, clamber over / landing, davit swing / falls / splash-down, a glass
  // wall falling in one sheet, a hinge shearing, the dead off the hull door (splashes), a rope loop thrown / yanked / a gun wrenched off, the rescue
  // pole's hook, a boat searchlight switched on (H2Stage.E043A.events — existing groups only)
  if (H2Stage.E043A && H2Stage.E043A.events) {
    let ev = []; try { ev = H2Stage.E043A.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const pan = Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e043a", e.g, at, e.vol ?? 0.7, e.why, e.key || `e043a_${e.g}_${e.T.toFixed(2)}`, { pan, dist: 0, room: indoor && !/splash|gun-/.test(e.g) });
    }
  }
  // ---- H2-E045 pass A (2026-12-05, no motion level): church_bell strokes, the anoint oil-stock cap, a bite, rope_free / strap_lace creak /
  // tie / snap, wheelchair roll / rattle, a crowd_barrier heaved, candles dropped (H2Stage.E045A.events — new kit groups e45-*)
  if (H2Stage.E045A && H2Stage.E045A.events) {
    let ev = []; try { ev = H2Stage.E045A.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const pan = Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e045a", e.g, at, e.vol ?? 0.7, e.why, e.key || `e045a_${e.g}_${e.T.toFixed(2)}`, { pan, dist: 0, room: indoor && e.g !== "e45-bell-toll" });
    }
  }
  // ---- engine pass G (2026-11-30, no motion level: only OBJ loupe makes events): the zoom bubble pops open (soft paper), its page turns,
  // its lines write on (a pen), it closes (H2Stage.LOUPE.events)
  if (H2Stage.LOUPE && H2Stage.LOUPE.events) {
    let ev = []; try { ev = H2Stage.LOUPE.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      add("loupe", e.g, at, e.vol ?? 0.5, e.why, e.key, { pan: Number.isFinite(e.x) ? panOf(e.x, camAt(at)) * 0.5 : 0, dist: 0, room: false });
    }
  }
  // ---- H2-E045 pass G (2026-12-07, no motion level): swing_leaf — a grate / iron / plank leaf swung open (creak, the stop clang), shut /
  // slammed, rattling locked against its latch, shaken (H2Stage.E045G.events; existing kit groups door-* / grate-clang / lk-* / cp-*)
  if (H2Stage.E045G && H2Stage.E045G.events) {
    let ev = []; try { ev = H2Stage.E045G.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      add("door", e.g, at, e.vol ?? 0.6, e.why, e.key || `e045g_${e.g}_${e.T.toFixed(2)}`, { pan: Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0, room: indoor });
    }
  }
  // ---- H2-E044 pass A (2026-12-06, no motion level): planted ranging-pole catch & drop, mattress drill jabs, stairwell/ash drops,
  // brick-hole step, hand bandage unwind, escalator stair_slide & end-over-end shaft tumbles (H2Stage.E044A.events)
  if (H2Stage.E044A && H2Stage.E044A.events) {
    let ev = []; try { ev = H2Stage.E044A.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const pan = Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e044a", e.g, at, e.vol ?? 0.6, e.why, e.key || `e044a_${e.g}_${e.T.toFixed(2)}`, { pan, dist: 0, room: indoor });
    }
  }
  // ---- turn pass (motion 53, 2026-12-02, guide/turning.md): a living actor turning into one of the dead — the choking cry at the bite /
  // the convulsions (hurt-bad-m / -f by voice), the first growl of a waking body, the first snarl at the rise / the lurch (H2Stage.TURN53.events);
  // the collapse and the rise's thuds come from the ordinary down / footfall events
  if (H2Stage.TURN53 && H2Stage.TURN53.events) {
    let ev = []; try { ev = H2Stage.TURN53.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const A = e.actor ? S.actors[e.actor] : null, sz = A ? sizeOf(A, at) : null;
      if (sz && !sz.vis) continue;
      const g = e.kind === "choke" ? (female47(A) ? "hurt-bad-f" : "hurt-bad-m") : e.kind === "growl" ? "sl-growl" : "sl-snarl";
      const pan = sz ? sz.pan : Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("turn53", g, at, (e.vol ?? 0.8) * (sz ? clamp(sz.k, 0.6, 1.1) : 1), e.why, e.actor, { pan, dist: sz ? sz.dist : 0, room: indoor });
    }
  }
  // ---- trap kit (2026-11-29, no motion level: only trap objects + set_trap make events): a trap set (rope tie), a tripwire's cans / bells,
  // the dead pounding on stakes, a pit cover giving way + the drop (H2Stage.TRAPS.events)
  if (H2Stage.TRAPS && H2Stage.TRAPS.events) {
    let ev = []; try { ev = H2Stage.TRAPS.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const A = e.actor ? S.actors[e.actor] : null, sz = A ? sizeOf(A, at) : null;
      const pan = sz ? sz.pan : Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("trap", e.g, at, (e.vol ?? 0.7) * (sz ? clamp(sz.k, 0.6, 1.1) : 1), e.why, e.key, { pan, dist: sz ? sz.dist : 0, room: indoor });
    }
  }
  // ---- scavenge kit (2026-11-28, no motion level: only stash objects + rummage / unpack / count_items make events): a thing picked up, into a
  // bag / the pack (cloth), laid on a table, tossed / knocked off and landing (can clatter, plastic, glass) — H2Stage.SCAV.events
  if (H2Stage.SCAV && H2Stage.SCAV.events) {
    let ev = []; try { ev = H2Stage.SCAV.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const A = e.actor ? S.actors[e.actor] : null, sz = A ? sizeOf(A, at) : null;
      if (sz && !sz.vis) continue;
      const pan = sz ? sz.pan : Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("scav", e.g, at, (e.vol ?? 0.6) * (sz ? clamp(sz.k, 0.6, 1.1) : 1), e.why, e.key, { pan, dist: sz ? sz.dist : 0, room: indoor });
    }
  }
  // ---- small fire / cooking (2026-11-24, no motion level: only the new object types / steps make events): a match struck, a lighter flicked, a
  // ferro rod scraped, sticks laid / dropped on, sparks poked up, a blow, the crackle bed by the fire's size, gas burners, boiling, a lid
  // rattling, a kettle whistling, a pan sizzling, the hiss of a doused fire, dirt thrown, embers stamped, a candle out, stirring, pots lifted /
  // set down, hot water poured, paper catching / burning (H2Stage.SF.events)
  if (H2Stage.SF && H2Stage.SF.events) {
    let ev = []; try { ev = H2Stage.SF.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const A = e.actor ? S.actors[e.actor] : null, sz = A ? sizeOf(A, at) : null;
      if (sz && !sz.vis) continue;
      const pan = sz ? sz.pan : Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add(e.k || "smallfire", e.g, at, (e.vol ?? 0.6) * (sz ? clamp(sz.k, 0.6, 1.1) : 1), e.why, e.key, { pan, dist: sz ? sz.dist : 0, room: indoor });
    }
  }
  // ---- climb / cross pass (2026-11-24): hands and boots on a fence / bars / a wall / a rope, a grunt on the pull, the landing, a chain-link
  // fence rattling under a climber, the dead hitting / straining it, a fence going down (H2Stage.CLIMB.events; nothing unless a shot crosses)
  if (H2Stage.CLIMB && H2Stage.CLIMB.events) {
    let ev = []; try { ev = H2Stage.CLIMB.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const A = e.actor ? S.actors[e.actor] : null, sz = A ? sizeOf(A, at) : null;
      if (sz && !sz.vis) continue;
      const pan = sz ? sz.pan : Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("climb", e.g, at, (e.vol ?? 0.7) * (sz ? clamp(sz.k, 0.6, 1.1) : 1), e.why, e.key, { pan, dist: sz ? sz.dist : 0, room: indoor && !/collapse|strain/.test(e.g) });
    }
  }
  // ---- boats 3-D pass (motion 49, 2026-11-24; FOLEY_V 15): outboard / inboard / ship / jet-ski engines by throttle (a cue per ≈ 2.4 s of a run),
  // the pull cord + the catch, hull slams in a sea, slaps at rest in a chop, oar / paddle strokes, the anchor chain out / in, horns, thuds against a
  // dock / a body run down, splashes (the dead struck off, a lifebuoy landing), a sinking boat gurgling, a mooring line creaking (H2Stage.B49.events;
  // only 3-D boats — motion 49 or the new kinds — and mooring / buoy_throw objects make events)
  if (H2Stage.B49 && H2Stage.B49.events) {
    let ev = []; try { ev = H2Stage.B49.events(S, dur) || []; } catch (e) { ev = []; }
    const ENG = { outboard: "boat-outboard", inboard: "boat-inboard", ship: "boat-ship", jetski: "boat-jetski" };
    for (const e of ev) {
      const at = toShot(e.t); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      let g = null, v = 0.6;
      if (e.kind === "motor") { g = ENG[e.engine] || "boat-inboard"; v = 0.35 + 0.5 * clamp(e.k || 0, 0, 1); }
      else if (e.kind === "catch" || e.kind === "start") { g = e.engine === "outboard" || e.kind === "catch" ? "boat-start" : ENG[e.engine] || "boat-inboard"; v = 0.75; }
      else if (e.kind === "cord") { g = "boat-cord"; v = 0.7; }
      else if (e.kind === "slam") { g = "boat-slam"; v = 0.6 + 0.35 * clamp(e.k || 1, 0, 1.2); }
      else if (e.kind === "slap") { g = "boat-slap"; v = 0.35; }
      else if (e.kind === "oar") { g = "boat-oar"; v = 0.45; }
      else if (e.kind === "paddle") { g = "boat-paddle"; v = 0.4; }
      else if (e.kind === "anchor_drop") { g = "boat-anchor-drop"; v = 0.85; }
      else if (e.kind === "anchor_haul") { g = "boat-anchor-haul"; v = 0.75; }
      else if (e.kind === "horn") { g = "boat-horn"; v = 0.9; }
      else if (e.kind === "ship_horn") { g = "boat-ship-horn"; v = 1; }
      else if (e.kind === "thud" || e.kind === "land_deck") { g = "boat-thud"; v = e.kind === "thud" ? 0.8 : 0.5; }
      else if (e.kind === "land_shore") { g = "step-wood-walk"; v = 0.6; }
      else if (e.kind === "splash") { g = (e.size ?? 0.6) >= 0.75 ? "splash-body" : "splash-small"; v = 0.5 + 0.4 * (e.size ?? 0.6); }
      else if (e.kind === "grab") { g = "splash-small"; v = 0.4; }
      else if (e.kind === "gurgle") { g = "boat-gurgle"; v = 0.75; }
      else if (e.kind === "rope" || e.kind === "rope_throw") { g = "rs-rope-creak"; v = e.kind === "rope" ? 0.3 : 0.5; }
      if (!g) continue;
      const C = camAt(at), off = C && Number.isFinite(e.x) && Number.isFinite(e.y) && !onFrame([e.x, e.y], C.r, 260);
      const far = Number.isFinite(e.s) ? clamp(Math.sqrt(e.s / 0.9), 0.45, 1.1) : 1;
      add("boat49", g, at, v * far * (off ? 0.6 : 1), `${e.boat || e.obj || "boat"} ${e.kind}`, `${e.boat || e.obj}${e.kind}${e.t.toFixed(2)}`, { pan: Number.isFinite(e.x) && C ? panOf(e.x, C) : 0, dist: Number.isFinite(e.s) ? clamp((0.5 - e.s) / 0.45, 0, 1) : 0 });
    }
  }
  // ---- H2-E040 engine pass B (2026-11-25): tide gates (brake clunks, leaves groaning open, the stop, the river roaring out), the herd swept, a
  // brake wheel's ratchet, rope creaks (a rope walk, a rope ladder), bodies going under, the oar float knocking, flares, tunnel scrapes, a
  // hatch grate, the hospital ship's horn, radio static (H2Stage.E040B.events; nothing unless a shot uses those names)
  if (H2Stage.E040B && H2Stage.E040B.events) {
    let ev = []; try { ev = H2Stage.E040B.events(S) || []; } catch (e) { ev = []; }
    for (const e of ev) {
      const at = toShot(e.T); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const A = e.actor ? S.actors[e.actor] : null, sz = A ? sizeOf(A, at) : null;
      if (sz && !sz.vis) continue;
      const pan = sz ? sz.pan : Number.isFinite(e.x) ? panOf(e.x, camAt(at)) : 0;
      add("e040b", e.g, at, (e.vol ?? 0.6) * (sz ? clamp(sz.k, 0.6, 1.1) : 1), e.why, e.key, { pan, dist: sz ? sz.dist : 0, room: indoor });
    }
  }
  // ---- boarding pass (2026-11-24, FOLEY_V 17): the doors a board / alight step opens and shuts (car / truck hinged doors, sliding doors, the bus's
  // folding door, a train's doors + their chime, a helicopter's ramp), the threshold (a cab step, a tailgate, a hatch, airstair / ramp treads), a
  // landing / a roll, the rotor wash at a helicopter's door, the winch, the escape slide, the dead banging a door that just shut, a haul grunt
  // (H2Stage.BOARD.events; nothing unless a shot boards / alights)
  if (H2Stage.BOARD && H2Stage.BOARD.events) {
    let ev = []; try { ev = H2Stage.BOARD.events(S) || []; } catch (e) { ev = []; }
    const TRUCK = /^(box_truck|lorry|army_truck|humvee|fire_engine|apc|ambulance|riot_van|swat_truck|security_truck|tow_truck|tractor|tank)$/;
    for (const e of ev) {
      const at = toShot(e.t); if (!Number.isFinite(at) || at < 0 || at > dur) continue;
      const truck = TRUCK.test(e.vk || ""), slideD = e.et === "slide" || e.door === "side" || e.fam === "train";
      let g = null, v = 0.6;
      if (e.kind === "open" || e.kind === "close" || e.kind === "slam") {
        if (e.door === "ramp") { g = "bd-ramp"; v = 0.75; }
        else if (e.fam === "train") { g = "bd-train-door"; v = 0.65; if (e.kind === "open") { const ca = at - 0.25; if (ca >= 0) add("board", "bd-train-chime", ca, 0.45, `${e.ob} door chime`, `${e.ob}chime${e.t.toFixed(2)}`, { pan: 0 }); } }
        else if (e.et === "fold") { g = "bd-bus-door"; v = 0.7; }
        else if (slideD) { g = "bd-slide-door"; v = e.kind === "slam" ? 0.9 : 0.65; }
        else if (e.kind === "open") { g = truck ? "bd-truck-open" : "bd-car-open"; v = 0.6; }
        else if (e.kind === "slam") { g = truck ? "bd-truck-slam" : "bd-car-slam"; v = 0.95; }
        else { g = truck ? "bd-truck-slam" : "bd-car-close"; v = truck ? 0.55 : 0.65; }
      }
      else if (e.kind === "climb") { g = "climb-metal"; v = 0.5; }
      else if (e.kind === "tailgate") { g = "bd-tailgate"; v = 0.65; }
      else if (e.kind === "hatch") { g = "bd-hatch"; v = 0.65; }
      else if (e.kind === "stair_step" || e.kind === "ramp_step") { g = "step-metal-walk"; v = 0.45; }
      else if (e.kind === "land") { g = "land-feet"; v = 0.7; }
      else if (e.kind === "land_on") { g = "bd-land-metal"; v = 0.75; }
      else if (e.kind === "roll" || e.kind === "dive") { g = "bd-roll"; v = e.kind === "dive" ? 0.55 : 0.75; }
      else if (e.kind === "rotor") { g = "bd-rotor"; v = 0.6; }
      else if (e.kind === "winch") { g = "bd-winch"; v = 0.6; }
      else if (e.kind === "slide_inflate") { g = "bd-slide"; v = 0.9; }
      else if (e.kind === "slide_down") { g = "bd-slide-down"; v = 0.6; }
      else if (e.kind === "bang") { g = "bd-bang"; v = 0.55; }
      else if (e.kind === "grunt") { g = "boost-grunt"; v = 0.5; }
      if (!g) continue;
      const C = camAt(at), off = C && Number.isFinite(e.x) && Number.isFinite(e.y) && !onFrame([e.x, e.y], C.r, 200);
      const far = Number.isFinite(e.s) ? clamp(Math.sqrt(e.s / 1.4), 0.45, 1.1) : 1;
      add("board", g, at, v * far * (off ? 0.6 : 1), `${e.key || e.ob} ${e.kind}${e.door ? " " + e.door : ""}`, `${e.ob}${e.key || ""}${e.kind}${e.t.toFixed(2)}`, { pan: Number.isFinite(e.x) && C ? panOf(e.x, C) : 0, dist: Number.isFinite(e.s) ? clamp((1.0 - e.s) / 0.8, 0, 1) : 0, room: indoor && /door|slam|bang/.test(e.kind) });
    }
  }
  // ---- doors: `hinge` / `rolldoor` keys
  const pm = E.plates[s.stage.plate] || {};
  for (const ob of S.objs || []) {
    const o = ob.o; if (!o || !(o.type === "hinge" || o.type === "rolldoor") || !Array.isArray(o.open)) continue;
    const K = o.open.filter((k) => Array.isArray(k) && typeof k[0] === "number").sort((a, b) => a[0] - b[0]);
    const metal = o.type === "rolldoor" || /steel|metal|iron|shutter|gate/.test(String(o.door || "") + String(o.material || ""));
    const dq = o.door && pm.doors && pm.doors[o.door] && pm.doors[o.door].quad;
    const dx = dq ? dq.reduce((a, p) => a + p[0], 0) / dq.length : Number.isFinite(o.x) ? o.x : null;
    for (let i = 1; i < K.length; i++) {
      const [ta, va] = K[i - 1], [tb, vb] = K[i];
      if (vb - va > 0.15 && va < 0.1) { const at = toShot(ta); add("door", metal ? "door-open-metal" : "door-open", at, 0.7, `${o.door || o.type} opens`, o.door || "d", { pan: panOf(dx, camAt(at)), room: indoor }); }
      if (va - vb > 0.15 && vb < 0.05) {
        const fast = tb - ta < 0.35, at = toShot(fast ? tb : tb - 0.05);
        add("door", fast ? (metal ? "door-slam-metal" : "door-slam") : "door-close", at, fast ? 0.85 : 0.6, `${o.door || o.type} ${fast ? "slams" : "shuts"}`, o.door || "d", { pan: panOf(dx, camAt(at)), room: indoor });
      }
    }
  }
  // thin out: steps closer than 180 ms (two feet / two actors) keep the louder; falls closer than 120 ms merge (louder)
  cues.sort((a, b) => a.at - b.at);
  const out = [];
  // any other cue: the same sound twice within 80 ms = one (H2-E041: a Master Take keeps each member's copy of an object — a
  // defib / cart wall / hatch — and every copy sent its event: 5–16 identical cues on one frame, seg1 stem clipped at +1.6 dBFS)
  const base = (n) => String(n || "").replace(/-\d+$/, "");
  for (const c of cues) {
    const gap = c.k === "step" ? 0.18 : c.k === "fall" ? 0.12 : 0;
    const p = gap ? [...out].reverse().find((x) => x.k === c.k && c.at - x.at < gap)
      : [...out].reverse().find((x) => x.k === c.k && base(x.name) === base(c.name) && c.at - x.at < 0.08);
    if (!gap && p) { if (c.vol > p.vol) Object.assign(p, c); continue; }
    if (p) { if (c.vol > p.vol) Object.assign(p, c); else if (c.k === "fall") p.vol = r3(Math.min(1.2, p.vol + 0.15)); continue; }
    out.push(c);
  }
  // a group running together is a patter, not a drum roll: ≤ 2 steps in any 1 s (the loudest = the nearest kept)
  const steps = out.filter((c) => c.k === "step"), drop = new Set();
  for (const c of steps) {
    const win = steps.filter((x) => !drop.has(x) && x.at >= c.at - 0.5 && x.at < c.at + 0.5);
    if (win.length > 2) for (const x of win.sort((a, b) => a.vol - b.vol).slice(0, win.length - 2)) drop.add(x);
  }
  const hush = (hush49 || []).map((h) => ({ at: r3(Math.max(0, toShot(h.t0))), dur: r3(Math.max(0.1, toShot(h.t1) - toShot(h.t0))), db: h.db })).filter((h) => Number.isFinite(h.at) && Number.isFinite(h.dur));
  return { cues: out.filter((c) => !drop.has(c)), surface, indoor, ...(hush.length ? { hush } : {}) };
}

// --force with --file / --shots redoes only the selection: the other shots' cache stays (2026-11-22: a filtered --force that matched
// nothing wiped the whole episode's foley.json). Additive kit groups (no FOLEY_V bump) preserve unaffected shots via shotKitValid.
const onlyForced = args.force && (args.file || args.shots) && prev.v === FOLEY_V && prev.engine === engineSig;
const res = { v: FOLEY_V, engine: engineSig, kit: kitSig, kit_groups: kitGroupSigs, shots: (fresh && !onlyForced) || args.demo ? {} : { ...prev.shots } };
let done = 0, kept = 0;
const errs = [], t0 = Date.now();
// Master Take (round 3, 2026-11-27): the shots of one take share ONE continuous stage. Each follower used to mount the whole take and
// sample only its own window, with stage-clock helpers fed the shot clock (hooves / strokes / wade depth / fires / coughs / barks / boat
// events went silent past the first shot) and the take mounted once per shot. Now: the collapsed take runs once on its own clock and
// its cues are dealt out to the shots by their window [offset, offset + dur).
const takeOf = (s) => s.stage && s.stage.take && s.stage.take.master ? s.stage.take.master : null;
const allTake = new Map(); // master → every shot of the take in the plan (a --shots / --file selection still runs the whole take)
for (const s of (plan.shots || [])) { const m = takeOf(s); if (m) { if (!allTake.has(m)) allTake.set(m, []); allTake.get(m).push(s); } }
const doneTakes = new Set();
for (const s of shots) {
  const tm = args.demo ? null : takeOf(s);
  if (tm && allTake.has(tm)) {
    if (doneTakes.has(tm)) continue;
    doneTakes.add(tm);
    const members = allTake.get(tm).slice().sort((a, b) => a.stage.take.idx - b.stage.take.idx);
    const whole = collapseTakes(members)[0];
    const sigs = foleySigMap(members, plates), sigOf = (x) => sigs.get(x.id); // the one signature build.mjs checks
    if (!hardFresh && members.every((x) => prev.shots[x.id] && prev.shots[x.id].sig === sigOf(x) && shotKitValid(x, prev.shots[x.id]))) { kept += members.length; continue; }
    let r;
    try { r = runShot(whole); } catch (e) { r = { err: `mount: ${e.message}` }; }
    members.forEach((x, k) => {
      if (r.err) { if (k === 0) errs.push(`${tm} (take of ${members.length}): ${r.err}`); res.shots[x.id] = { sig: sigOf(x), cues: [], err: r.err }; return; }
      const a = x.stage.take.offset, b = k === members.length - 1 ? Infinity : members[k + 1].stage.take.offset;
      const cues = r.cues.filter((c) => c.at >= a - 1e-4 && c.at < b - 1e-4).map((c) => ({ ...c, at: r3(Math.max(0, c.at - a)) }));
      const hush = (r.hush || []).filter((h) => h.at < b && h.at + h.dur > a).map((h) => { const h0 = Math.max(a, h.at), h1 = Math.min(b, h.at + h.dur); return { ...h, at: r3(h0 - a), dur: r3(Math.max(0.1, h1 - h0)) }; });
      res.shots[x.id] = { sig: sigOf(x), surface: r.surface, ...(r.indoor ? { indoor: true } : {}), cues, ...(hush.length ? { hush } : {}), take: tm };
      done++;
    });
    continue;
  }
  const sig = shotSig(s);
  if (!hardFresh && !args.demo && prev.shots[s.id] && prev.shots[s.id].sig === sig && shotKitValid(s, prev.shots[s.id])) { kept++; continue; }
  let r;
  try { r = runShot(s); } catch (e) { r = { err: `mount: ${e.message}` }; }
  if (r.err) { errs.push(`${s.id}: ${r.err}`); res.shots[s.id] = { sig, cues: [], err: r.err }; continue; }
  res.shots[s.id] = { sig, surface: r.surface, ...(r.indoor ? { indoor: true } : {}), cues: r.cues, ...(r.hush ? { hush: r.hush } : {}) };
  done++;
}
// shots no longer in the plan go
const ids = new Set((plan.shots || []).map((s) => s.id));
if (!args.demo) { for (const id of Object.keys(res.shots)) if (!ids.has(id)) delete res.shots[id]; writeJson(outP, res); }
const all = Object.values(res.shots).flatMap((x) => x.cues || []);
const by = {}; for (const c of all) by[c.k] = (by[c.k] || 0) + 1;
console.log(`foley: ${done} shot(s) run, ${kept} unchanged (${((Date.now() - t0) / 1000).toFixed(0)} s) · ${all.length} cues — ${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(", ")} → ${args.demo ? (args.json || "(demo: --json for the cues)") : path.relative(dir, outP)}`);
for (const e of errs.slice(0, 20)) console.log(`  ! ${e}`);
if (args.report) {
  const surf = {}; for (const s of shots) { const p = plates[s.stage.plate]; if (p) surf[s.stage.plate] = `${p.surface}${p.indoor ? " indoor" : ""} (${p.why})`; }
  console.log("plates → surface:"); for (const [k, v] of Object.entries(surf)) console.log(`  ${k}: ${v}`);
  for (const s of shots) { const x = res.shots[s.id]; if (x && x.cues.length) console.log(`${s.id}: ${x.cues.map((c) => `${c.at.toFixed(2)} ${c.k} ${c.name.replace(/^fol-/, "")} ${c.vol} [${c.why}]`).join(" | ")}`); }
}
if (args.json) writeJson(path.resolve(args.json), res);
