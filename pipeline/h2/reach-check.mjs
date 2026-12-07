// H2 — does every blow actually reach what it hits? (owner 2026-10-31: some blows landed from out of reach)
//   node pipeline/h2/reach-check.mjs <episode dir> [--file h2/_demo/fight_demos.json] [--shots a,b] [--gap 6] [--all] [--json out.json]
// Runs the engine (rig.js + stage.js) in node, renders each `strike` / `combo` contact frame and measures the gap between the
// striking hand / foot / elbow / knee / held-tool tip (crowbar 33 units, a pose's `reachTip` — staff, sword along its blade —, else the strike's smear `tip`) (whichever reaches furthest toward the target, as the engine's step-in does) and the struck
// point on the target (head surface, chest, knee). Prints the blows whose gap is over --gap rig units (--all: every blow).
// Exit 1 when any blow misses.
// --json out.json (gate-fix pass 2026-12-04, for unreach.mjs): also writes every printed row as an object (id, T, by, target, pose, pt,
// gap, n, dx, dy, side, face, ax/ay/bx/by_ feet, hsA/hsB px per unit, kind blow|drone|hold|burn|gun, miss) — the printed output is unchanged.
// H2-E029 CQB kit: a blow with a `hand` (or a CQB pose: its striking hand) is measured from THAT hand and its own blade — the held
// knife's real length (short ≈ 10 units, long 12.6), the club along the gun — combo hits may name their own `target` / `hand`; and
// every `gunfire` with `turn: false` prints its bore: the angle at each round, the target point and how far the bore line passes
// from it (a miss over --gap is counted like a blow out of reach).
// H2-E038 A (flame weeder): a BURN strike (combat-tiers.mjs isBurnStrike; `target` or `targets`) is measured per target at its catch
// time (T + 0.08 + i × burst / n): the horizontal distance from the attacker's hand nearest the target to the nearest point of the
// target's body must be ≤ 228 rig units (≈ 4 m) × the attacker's figure scale, and the target in front of it (the facing at T); the
// height / depth difference is printed, not judged (the engine picks wand_aim / _low / _up by the head). `wand_club` (any blow with a
// weeder_wand in hand) reaches 40 units past the fist; a `pole_hold` step (catch_pole) is measured like a blow with an 86-unit tip at
// the neck, 0.25 s after the loop closes (the hold settled).
// H2-SP01 pass C: a strike's `cleave: [keys]` adds one contact per named dead one at T + i × cleaveGap (0.05), measured with the whole blade
// (fist → tip) against its head; a strike whose target is a DRONE's id is measured blade-segment vs the drone's body at its live position.
// Motion 19 laser cut (2026-11-20): a contact the engine turned into a cut (victim `_lc19.cuts`) is measured with the whole laser blade
// against the engine's cut line of that kind (guide/fights-combat.md "Laser cut (motion 19)") — the blade goes through, so the tip is not it.
// H2-E018 v12 E6 (2026-11-22): contacts / rounds are written on the STAGE clock; each is rendered at the shot time where the MOUNTED
// stage's clock (stage.time — mountShot compiles `stage.slowmo` into it) reaches it, so a slow window no longer shifts the frame. A
// contact / round after the stage clock ends (the slow window's lag) is never on screen and is skipped.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { CHANNEL_DIR, readJson, parseArgs } from "../lib/common.mjs";
import { loadPlatesMeta } from "./data.mjs";
import { isBurnStrike, burnSchedule, BURN_REACH } from "./combat-tiers.mjs";
import { expandTakes, collapseTakes } from "./takes.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0]);
const ep = readJson(path.join(dir, "episode.json"));
const plan = readJson(path.join(dir, "shots.json"));
const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
let shots = args.file ? expandTakes(readJson(path.resolve(dir, args.file)).shots, byId).map((s) => ({ ...byId[s.id], ...s })) : plan.shots;
if (args.shots) { const w = new Set(String(args.shots).split(",")); shots = shots.filter((s) => w.has(s.id)); }
shots = collapseTakes(shots).filter((s) => s.stage && s.stage.look !== "recap" && (JSON.stringify(s.stage).match(/"(strike|combo|pole_hold|fend|pin|trip|takedown|clinch)"/) || (s.stage.objects || []).some((o) => o.type === "gunfire" && (o.turn === false || (args.guns && o.target)))));
const MAXGAP = Number(args.gap ?? 6);
const TIP = { halligan: 34, fire_axe: 34, ice_axe: 30, felling_axe: 36, pickaxe: 44, bread_knife: 19, cake_knife: 20.2, pruning_shears: 7.4, pry_bar: 33, crowbar: 33, wheel_brace: 32, wheel_brace_l: 26, light_clamp: 26, light_pole: 150, boat_hook: 150, ranging_pole: 105, sling_shackle: 33, weeder_wand: 40, catch_pole: 86, hedge_slasher: 46, spade: 46, bike_chain: 36 }; // + H2-E020 v05 (pole poses name their own reachTip) // rig units a held tool reaches past the fist (H2_SHOT_GUIDE crowbar)
const HEAD_R = 9.5;
let blows = 0;

class E {
  constructor(tag) { this.tagName = tag; this.attrs = {}; this.children = []; this.parentNode = null; this.style = {}; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); const i = this.children.indexOf(ref); c.parentNode = this; this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; }
  get firstChild() { return this.children[0] || null; }
  set textContent(v) { this._text = v; }
  get textContent() { return this._text; }
  querySelector(sel) { const cls = sel.replace(/^\./, ""); const st = [...this.children]; while (st.length) { const n = st.shift(); if ((n.attrs.class || "").split(/\s+/).includes(cls)) return n; st.push(...n.children); } return null; }
}
const ctx = { window: {}, document: { createElementNS: (ns, t) => new E(t), createElement: (t) => new E(t), querySelector: () => null }, console, Math, JSON };
ctx.window = ctx;
vm.createContext(ctx);
ctx.H2_DATA = {
  cast: readJson(path.join(dir, "h2", "cast.json")),
  world: readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${ep.front.world.id}.json`)),
  plates: loadPlatesMeta(dir),
  env: null,
};
for (const f of ["rig.js", "stage.js"]) vm.runInContext(fs.readFileSync(path.join(CHANNEL_DIR, "h2", f), "utf8"), ctx, { filename: f });
const { H2Stage } = ctx;

const pct = (v, dur) => (typeof v === "string" && v.endsWith("%") ? (parseFloat(v) / 100) * dur : Number(v));
// the contacts as the engine schedules them (a combo = one contact per hit, `gap` apart)
let WB = new Set(); // H2-E038 A: the burn strikes as written (key@t) — the engine may resolve a written "auto" into another pose name
function contacts(st, dur) {
  const out = [];
  for (const A of st.actors || []) for (const s of A.do || []) {
    const T = pct(s.t, dur);
    if (s.strike && !s.strike._miss && (WB.has(`${A.key || String(A.who).split("@")[0]}@${T}`) || isBurnStrike(A, s.strike, T, dur) || s.strike._burn)) { for (const b of burnSchedule(s.strike, T)) out.push({ by: A.key || String(A.who).split("@")[0], T: b.catch, target: b.key, pose: s.strike.pose, pt: "body", burn: true }); continue; } // H2-E038 A
    if (s.pole_hold && s.pole_hold.target) out.push({ by: A.key || String(A.who).split("@")[0], T: T + 0.25, target: s.pole_hold.target, pose: ctx.H2 && ctx.H2.POSE && ctx.H2.POSE.catch_hold ? "catch_hold" : "pole_hold", pt: "neck", tip: 86, hold: true });
    if (s.strike && s.strike.target && !s.strike._miss) out.push({ by: A.key || String(A.who).split("@")[0], T, target: s.strike.target, pose: s.strike.pose, pt: s.strike.pt || "chest", tip: s.strike.tool ?? (s.strike.smear && s.strike.smear.tip), clash: !!s.strike.clash, hand: s.strike.hand, blade: Array.isArray(s.strike.cleave) && s.strike.cleave.length > 0 });
    // H2-SP01 pass C: a cleave = one stroke through several — each named one is measured at the moment the blade passes it (T + i × gap),
    // with the WHOLE blade (fist → tip) against its head: the nearer ones sit along the blade, not at its point
    if (s.strike && Array.isArray(s.strike.cleave) && !s.strike._miss) s.strike.cleave.forEach((key, i) => out.push({ by: A.key || String(A.who).split("@")[0], T: T + (i + 1) * (s.strike.cleaveGap ?? 0.05), target: key, pose: s.strike.pose, pt: "head", tip: s.strike.tool ?? (s.strike.smear && s.strike.smear.tip), hand: s.strike.hand, blade: true, cleave: true }));
    if (s.combo && (s.combo.target || (s.combo.hits || []).some((h) => h && h.target))) {
      let t = T;
      (s.combo.hits || []).forEach((h, i) => { const H = typeof h === "string" ? { pose: h } : h; if (i) t += H.gap ?? s.combo.gap ?? 0.3; const tg = H.target ?? s.combo.target; if (tg) out.push({ by: A.key || String(A.who).split("@")[0], T: t, target: tg, pose: H.pose, pt: H.pt || s.combo.pt || "chest", tip: (H.smear || s.combo.smear || {}).tip, hand: H.hand ?? s.combo.hand }); });
    }
  }
  return out.sort((a, b) => a.T - b.T);
}
const world = (A, p) => { const c = A.cur, hs = (c.rideS || c.sNow) * (A.spec.height || 1); return [c.x + c.face * p[0] * hs, c.y + p[1] * hs, hs]; };
// motion 19 (laser cut): the engine's cut at this contact (victim B, by A, at T) — its kind, the cut line in B's snapped contact joints
// (stage.js "motion 19 pass: laser cut": cutAt19 / geo19, same formulas) and the laser blade of A as drawn (rig.js PROPS.laser_blade:
// from SWG past the fist, SWB × len long, along the sword frame J.sw or the forearm). null = not a laser cut.
function laserCut19(A, B, T) {
  const L = B && B._lc19; if (!L || !Array.isArray(L.cuts) || !A || !A.J) return null;
  const c = L.cuts.filter((q) => Math.abs(q.t - T) < 0.03 && (!q._A || q._A === A)).sort((p, q) => Math.abs(p.t - T) - Math.abs(q.t - T))[0];
  if (!c || !c.sn || !c.g) return null;
  const pr = A.cur.prop, prO = pr && typeof pr === "object" ? pr : {}, prT = pr && (typeof pr === "string" ? pr : pr.type);
  if (prT !== "laser_blade") return null;
  const J = c.sn.J, g = c.g, sub = (a, b) => [a[0] - b[0], a[1] - b[1]], nrm = (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; }, lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  let C, u, w;
  if (g.arm != null) { const d = nrm(sub(J.elbow[g.arm], J.sh)); C = lerp(J.sh, J.elbow[g.arm], 0.35); u = [-d[1], d[0]]; w = g.halfW; }
  else { const up = nrm(sub(J.neck, J.hip)), p = [-up[1] * g.sg, up[0] * g.sg]; C = lerp(J.hip, J.neck, g.frac); u = [up[0] * g.ua + p[0] * g.ub, up[1] * g.ua + p[1] * g.ub]; w = g.halfW / Math.max(0.3, Math.abs(g.ub)); }
  const SW = (ctx.H2 && ctx.H2.SWORD) || {}, SWG = SW.SWG ?? 3, SWB = SW.SWB ?? 47, aJ = A.J, hand = aJ.sw ? aJ.sw.hand ?? 1 : prO.hand ?? 1;
  const len = SWB * (prO.len ?? 1) * (aJ.sw ? aJ.sw.len ?? 1 : 1) * (aJ.sw ? aJ.sw.out ?? 1 : 1);
  return { kind: c.kind, sn: c.sn, a: [C[0] - u[0] * w, C[1] - u[1] * w], b: [C[0] + u[0] * w, C[1] + u[1] * w], root: ctx.H2.toolTip(aJ, SWG, hand), tip: ctx.H2.toolTip(aJ, SWG + len, hand) };
}

let bad = 0;
const JROWS = []; // --json
for (const s of shots) {
  const dur = Math.max(0.5, (s.end ?? 0) - (s.start ?? 0)) || 4;
  const root = new E("div"), cam = root.appendChild(new E("div")); cam.setAttribute("class", "h2cam");
  const svg = cam.appendChild(new E("svg")); svg.setAttribute("class", "h2svg");
  cam.appendChild(new E("div")).setAttribute("class", "h2tint");
  root.appendChild(new E("div")).setAttribute("class", "h2flash");
  WB = new Set(); for (const a of s.stage.actors || []) for (const q of a.do || []) { const T = pct(q.t, dur); if (q.strike && isBurnStrike(a, q.strike, T, dur)) WB.add(`${a.key || String(a.who).split("@")[0]}@${T}`); }
  let S; try { S = H2Stage.mountShot(root, { id: s.id, stage: s.stage }, dur); } catch (e) { bad++; console.log(`${s.id}: ! mount failed (${e.message})`); continue; }
  S.dur = dur;
  // H2-E037 pass C4: a warped stage plays its steps on its own clock — render the SHOT time at which that clock reaches the contact.
  // H2-E018 v12 E6: the clock is the MOUNTED stage's (S.shot.stage.time): mountShot compiles `stage.slowmo` into it (motion 28), so a
  // slow window is mapped too (before, only a written `stage.time` was: a strike inside / after a slow window was rendered at another
  // frame of the fight → a false "out of reach"). null = not on screen (outside the window / after the stage clock ends).
  const TM = S.shot && S.shot.stage && S.shot.stage.time;
  const shotT = (T) => {
    if (!TM || !H2Stage.warp) return T + 0.0005;
    const W = (u) => H2Stage.warp(TM, u);
    if (T < W(0) - 1e-3 || T > W(dur) + 1e-3) return null;
    let lo = 0, hi = dur; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (W(m) < T + 0.0005) lo = m; else hi = m; } return hi;
  };
  const rows = [];
  for (const K of contacts({ actors: S.list }, dur)) { // the engine's own steps: set-up blows / varied blows (motion 8) included; // the mounted shot: `pose: "auto"` strikes are resolved there (fight matrix)
    const t = shotT(K.T); if (t == null) continue;
    H2Stage.renderShot(S, t, (s.start || 0) + t);
    const A = S.actors[K.by], B = S.actors[K.target];
    // H2-SP01 pass C: a blade strike at a DRONE (an object id): the blade segment (fist → tip) against the drone's body (≈ 9 drone units
    // round its centre, at the drone's own scale) at the contact
    if (A && A.J && !B && ctx.H2Stage.OBJ.drone) {
      const ob = (S.objs || []).find((q) => q.o.type === "drone" && q.o.id === K.target);
      if (ob) {
        const P = ctx.H2Stage.OBJ.drone.pos(ob.o, K.T, S), hsA = world(A, [0, 0])[2], prop = A.cur.prop && (typeof A.cur.prop === "string" ? A.cur.prop : A.cur.prop.type);
        const P0 = K.pose && ctx.H2.POSE[K.pose] ? ctx.H2.POSE[K.pose]() : null, len = (P0 && P0.reachTip) ?? TIP[prop] ?? 50;
        const fist = world(A, A.J.hand[1]), tip = world(A, ctx.H2.toolTip(A.J, len, 1));
        let m = Infinity; for (let k = 0; k <= 24; k++) { const u = k / 24, x = fist[0] + (tip[0] - fist[0]) * u, y = fist[1] + (tip[1] - fist[1]) * u; m = Math.min(m, Math.hypot(x - P.x, y - P.y)); }
        const d = Math.max(0, (m - 9 * P.s) / hsA), miss = d > MAXGAP; if (miss) bad++;
        if (miss || args.all) JROWS.push({ id: s.id, T: K.T, t, by: K.by, target: K.target, pose: K.pose, kind: "drone", gap: d, miss });
        if (miss || args.all) rows.push(`${miss ? "!" : " "} ${K.T.toFixed(2).padStart(6)}s ${K.by}→${K.target} ${String(K.pose).padEnd(16)} drone gap ${d.toFixed(1).padStart(5)} u (the blade vs the drone's body)`);
        continue;
      }
    }
    if (!A || !B || !A.J || !B.J) continue;
    if (K.hold && ctx.H2 && ctx.H2.gunMuzzle) { // H2-E038 A (engine pass): the cable loop (catch_pole muzzle) vs the held dead one's neck — the engine walks it into the loop
      const m = ctx.H2.gunMuzzle(A.J, { type: "catch_pole", hand: 1 }), hsA = world(A, [0, 0])[2];
      if (m) { const L = world(A, m.p), N = world(B, B.J.neck), d = Math.hypot(L[0] - N[0], L[1] - N[1]) / hsA, miss = d > 14; if (miss) bad++; if (miss || args.all) JROWS.push({ id: s.id, T: K.T, t, by: K.by, target: K.target, pose: K.pose, kind: "hold", gap: d, miss }); if (miss || args.all) rows.push(`${miss ? "!" : " "} ${K.T.toFixed(2).padStart(6)}s ${K.by}→${K.target} pole_hold · loop ${d.toFixed(1)} u from the neck`); continue; }
    }
    if (K.burn) { // H2-E038 A: the flame reaches ≈ 4 m — horizontal distance hand → body, the target in front
      const hsA = world(A, [0, 0])[2], ax = A.cur.x, side = Math.sign(B.cur.x - ax) || A.cur.face;
      const hx = Math.max(...A.J.hand.map((h) => (world(A, h)[0] - ax) * side)) + ax * side;
      const bx = [B.J.head.c, B.J.neck, B.J.hip, ...B.J.foot, ...B.J.hand].map((p) => world(B, p)[0] * side), near = Math.min(...bx);
      const d = Math.max(0, near - hx) / hsA, behind = side !== A.cur.face && Math.abs(B.cur.x - ax) / hsA > 10, dy = (B.cur.y - A.cur.y) / hsA;
      const miss = d > BURN_REACH || behind;
      if (miss) bad++;
      if (miss || args.all) JROWS.push({ id: s.id, T: K.T, t, by: K.by, target: K.target, pose: K.pose, kind: "burn", gap: d, behind, side, face: A.cur.face, ax, ay: A.cur.y, bx: B.cur.x, by_: B.cur.y, hsA, miss });
      if (miss || args.all) rows.push(`${miss ? "!" : " "} ${K.T.toFixed(2).padStart(6)}s ${K.by}→${K.target} burn (${String(K.pose)}) catch · flame ${d.toFixed(0)} u of ${BURN_REACH} from the hand${behind ? " · BEHIND the attacker (facing away)" : ""} · feet ${Math.abs(dy).toFixed(0)} u ${dy >= 0 ? "lower" : "higher"}`);
      continue;
    }
    // the striking point: the hand / foot / tool tip furthest toward the target
    const side = Math.sign(B.cur.x - A.cur.x) || A.cur.face, prop = A.cur.prop && (typeof A.cur.prop === "string" ? A.cur.prop : A.cur.prop.type);
    const pts = [...A.J.hand.map((h, i) => ["hand" + i, h]), ...A.J.foot.map((f, i) => ["foot" + i, f]), ...(/elbow/.test(K.pose) ? A.J.elbow.map((e, i) => ["elbow" + i, e]) : []), ...(/knee/.test(K.pose) ? A.J.knee.map((k, i) => ["knee" + i, k]) : []), ...(/headbutt/.test(K.pose) ? [["head", [A.J.head.c[0] - (/rear_/.test(K.pose) ? 1 : -1) * (A.J.head.r || 9), A.J.head.c[1]]]] : [])];
    // a held tool: its known length, else the smear `tip` the shot gives the swing
    // H2-E023 (2026-10-31): a staff_* pose names its striking end itself (`reachTip`, − = the back end)
    const P0 = K.pose && ctx.H2.POSE[K.pose] ? ctx.H2.POSE[K.pose]() : null, rt = P0 ? P0.reachTip : null;
    const hkE4 = (prop === "boat_hook" || prop === "ranging_pole") && ctx.H2.MATRIX && ctx.H2.MATRIX.hookLen ? ctx.H2.MATRIX.hookLen(A.cur.prop) : null; // H2-E043 pass E4 / E044A: `boat_hook` len & `ranging_pole` (105 / short 68)
    const tl = rt ?? hkE4 ?? TIP[prop] ?? (prop ? K.tip : null);
    // H2-E029 CQB kit: a blow by one hand (strike / hit `hand`, or a CQB pose's striking hand) reaches only with THAT hand and its own
    // tool: a held combat_knife's real point (short / long), else the pose's reachTip (the club along the gun)
    const sh = K.hand ?? (P0 && P0.cqb ? P0.cqb.hand : null);
    if (sh != null && ctx.H2.CQB) {
      const held = sh === 0 ? A.cur.prop2 : A.cur.prop, ht = held && (typeof held === "string" ? held : held.type);
      // H2-E045 pass C: hand 0 measures ITS tool (prop2), not hand 1's — a left-hand bar was measured at the bare fist
      const len = ht === "combat_knife" || ht === "kunai" ? ctx.H2.CQB.knifeLen(typeof held === "object" ? held : {}) : sh === 0 && ht ? rt ?? TIP[ht] ?? K.tip ?? tl : tl;
      pts.length = 0; pts.push(["hand" + sh, A.J.hand[sh]]);
      if (len) pts.push([ht === "combat_knife" || ht === "kunai" ? "blade" + sh : "tip", ctx.H2.toolTip(A.J, len, sh)]);
    } else
    // H2-E026: a sword pose reaches along its blade (H2.toolTip reads J.sw), every other tool on along the prop forearm
    if (tl) pts.push(["tip", ctx.H2.toolTip(A.J, tl)]);
    // motion 33 (2026-11-22, E038 A21): a FEND shoves with the weapon's haft, not its end — the whole weapon (fist → end) is measured
    // against the chest (the motion-26 fend / pin / trip / takedown / clinch steps are counted at all since the same day: they are
    // strikes only after the mount, so the shot filter above missed them)
    if (/_fend$/.test(String(K.pose)) && tl && !/knife/.test(String(K.pose))) { const hi = sh ?? 1; K._gun = { n: "haft", a: A.J.hand[hi], b: ctx.H2.toolTip(A.J, tl, hi) }; }
    // H2-E018 v12 E6 add-on (2026-11-22): a THRUST with a long gun in hand (an aim / stab / thrust / jab / lunge pose, not a butt
    // stroke) reaches with the gun as the engine draws it — from its muzzle, and with `bayonet: true` from the blade's point (rig.js
    // PROPS.carbine bayonet: point at x 40.4 in the gun frame) — not along the forearm (E018 p03 sh_s3_025_1: Cass's bayonet thrust
    // landing from ~225 px read "out of reach").
    if (K.pose && /aim|stab|thrust|bayonet|jab|lunge|poke/.test(K.pose) && !/butt|stock|club|bash/.test(K.pose) && ctx.H2.gunMuzzle) {
      for (const hi of sh != null ? [sh] : [1, 0]) {
        const held = hi === 0 ? A.cur.prop2 : A.cur.prop, ht = held && (typeof held === "string" ? held : held.type);
        if (!ht || !ctx.H2.isGun(ht) || !/carbine|rifle|marksman|shotgun|smg|ak|lmg|belt_mg/.test(ht)) continue;
        const ho = { ...(typeof held === "object" ? held : { type: ht }), hand: (typeof held === "object" && held.hand) ?? hi };
        const m = ctx.H2.gunMuzzle(A.J, ho); if (!m) continue;
        let tipG = m.p, nm = "muzzle";
        if (ho.bayonet) {
          const G = (ctx.H2.GUN || {})[ht], mx = G && G.muzzle ? G.muzzle[0] : 26, ext = Math.max(0, 40.4 - mx) * (ho.scale || 1), r = (m.ang * Math.PI) / 180;
          tipG = [m.p[0] + ext * Math.cos(r), m.p[1] + ext * Math.sin(r)]; nm = "bayonet";
        }
        pts.push([nm, tipG]);
        K._gun = { n: nm, a: A.J.hand[ho.hand], b: tipG }; // the whole gun (fist → point) is measured below: a thrust that runs through counts
        break;
      }
    }
    // motion 40 (2026-11-23): a riot shield in hand 0 strikes with its FACE ≈ 12 units past the fist (shield_take / shield_bash / a shove
    // by a shielded fighter — the engine's step-in stops there too: strike `_sh40`)
    { const p2 = A.cur.prop2, t2 = p2 && (typeof p2 === "string" ? p2 : p2.type);
      if (t2 === "riot_shield" && /shield_take|shield_bash|shove/.test(String(K.pose))) { const h0 = A.J.hand[0]; pts.push(["shield", [h0[0] + 13, h0[1]]]); } } // the drawn face: 13 past the handle
    const W = pts.map(([n, p]) => [n, world(A, p)]);
    // the struck part of the target: the head circle, the trunk (neck → hip) or the leg nearest the attacker (hip → knee → foot)
    const J = B.J, hsB = world(B, [0, 0])[2];
    const segs = [];
    let r = 0;
    if (K.clash && J.sw) segs.push([J.hand[J.sw.hand], ctx.H2.toolTip(J, 50)]); // H2-E026: a clash meets the other blade
    else if (K.blade && K.pt === "head") { segs.push([J.neck, J.head.c]); r = 4; } // H2-SP01 pass C: a cleave's level blade through the neck or the head
    else if (K.pt === "head") { segs.push([J.head.c, J.head.c]); r = HEAD_R; }
    else if (K.pt === "knee") J.knee.forEach((k, i) => { segs.push([J.hip, k], [k, J.foot[i]]); });
    else segs.push([J.neck, J.hip]);
    const segW = segs.map(([a, b]) => [world(B, a), world(B, b)]);
    const near = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1e-9, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l2)); return [a[0] + u * vx, a[1] + u * vy]; };
    let best = null;
    for (const [n, p] of W) for (const [a, b] of segW) {
      const q = near(p, a, b), d = Math.hypot(p[0] - q[0], p[1] - q[1]) / hsB - r;
      if (!best || d < best.d) best = { n, d, dx: (q[0] - p[0]) * side / hsB, dy: (q[1] - p[1]) / hsB };
    }
    // E6 add-on: a long-gun thrust — the gun segment (fist → muzzle / bayonet point) against the struck part (the point may run through)
    if (K._gun) {
      const a0 = world(A, K._gun.a), a1 = world(A, K._gun.b);
      for (const [c, e] of segW) { let m = Infinity; for (let k = 0; k <= 32; k++) { const u = k / 32, x = [a0[0] + (a1[0] - a0[0]) * u, a0[1] + (a1[1] - a0[1]) * u], z = near(x, c, e); m = Math.min(m, Math.hypot(x[0] - z[0], x[1] - z[1])); }
        const d = Math.max(0, m / hsB - r), q = near(a1, c, e); if (!best || d < best.d) best = { n: K._gun.n, d, dx: (q[0] - a1[0]) * side / hsB, dy: (q[1] - a1[1]) / hsB }; }
    }
    // H2-SP01 pass C: a cleave — the blade segment (fist → tip) through the head circle
    if (K.blade && tl) {
      const fist = W.find(([n]) => n === "hand" + (K.hand ?? 1)) || W.find(([n]) => /^hand/.test(n)), tip = W.find(([n]) => n === "tip");
      if (fist && tip) for (const [c, e] of segW) { let m = Infinity; for (let k = 0; k <= 24; k++) { const u = k / 24, x = [fist[1][0] + (tip[1][0] - fist[1][0]) * u, fist[1][1] + (tip[1][1] - fist[1][1]) * u], z = near(x, c, e); m = Math.min(m, Math.hypot(x[0] - z[0], x[1] - z[1])); } const d = Math.max(0, m / hsB - r); if (!best || d < best.d) best = { n: "blade", d, dx: 0, dy: 0 }; }
    }
    // H2-SP01 pass B: a blade (tool tip) at a white security robot (a thick shell) cuts THROUGH it — the blade segment (fist → tip) crossing
    // the struck part counts as contact (distance segment-to-segment, less the shell radius ≈ 4.5); other targets are measured as before
    if (tl && ((B.spec && B.spec.body) || []).some((b) => b && b.type === "security_robot")) {
      const fist = W.find(([n]) => /^hand/.test(n)), tip = W.find(([n]) => n === "tip");
      if (fist && tip) { const a0 = fist[1], a1 = tip[1], segD = (p, q, c, e) => { let m = Infinity; for (let k = 0; k <= 24; k++) { const u = k / 24, x = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], z = near(x, c, e); m = Math.min(m, Math.hypot(x[0] - z[0], x[1] - z[1])); } return m; };
        for (const [c, e] of segW) { const d = Math.max(0, segD(a0, a1, c, e) / hsB - r - 4.5); if (!best || d < best.d) best = { n: "blade", d, dx: 0, dy: 0 }; } }
    }
    // motion 19 (laser cut, 2026-11-20): a laser_blade blow that the engine turned into a CUT (the victim's `_lc19.cuts` entry at this
    // contact) goes THROUGH the body — no recoil, no hit-stop — so the tip runs on past the head / chest by design. Measured instead:
    // the whole visible blade (3 units past the fist → its drawn end) against the engine's own cut line at the contact (its kind: waist /
    // diag / neck / chest across the torso at the cut height, arm across the upper arm), from the joints the engine snapped there
    const LC = laserCut19(A, B, K.T);
    if (LC) {
      const P = (q) => [LC.sn.x + LC.sn.f * LC.sn.hs * q[0], LC.sn.y + LC.sn.hs * q[1]];
      const c0 = P(LC.a), c1 = P(LC.b), b0 = world(A, LC.root), b1 = world(A, LC.tip);
      const segSeg = (p, q, c, e) => { let m = Infinity; for (let k = 0; k <= 32; k++) { const u = k / 32, x = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], z = near(x, c, e); m = Math.min(m, Math.hypot(x[0] - z[0], x[1] - z[1])); } return m; };
      const mid = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2], tq = near(mid, b0, b1);
      best = { n: `blade→${LC.kind} cut`, d: segSeg(b0, b1, c0, c1) / hsB, dx: (mid[0] - tq[0]) * side / hsB, dy: (mid[1] - tq[1]) / hsB };
      K.pt = `${LC.kind}`;
    }
    if (args.debug) console.log("   ", K.T, K.by, A.cur.x.toFixed(1), A.cur.face, K.target, B.cur.x.toFixed(1), B.cur.face, B.cur.pose, (B.cur.jolts || []).length, "hand0", world(A, A.J.hand[0]).map(v=>v.toFixed(0)).join(","), "head", world(B, B.J.head.c).map(v=>v.toFixed(0)).join(","), "grip", JSON.stringify(A.cur.grip), JSON.stringify(A.cur.gripOff), "aj", (A.cur.jolts||[]).length, A.cur.slides && A.cur.slides.length, "hip", A.J.hip.map(v=>v.toFixed(1)).join(","), "sh", A.J.sh.map(v=>v.toFixed(1)).join(","), "aPose", JSON.stringify(A.cur.pose), A.cur.prevPose, (t - A.cur.poseT).toFixed(3));
    // ground-fight kit: a body lying on the floor (head and hips far apart across the screen) — a foot of the attacker inside its
    // length (hips → feet side, the head excluded) = standing on it: put the dead with its head toward the attacker
    let onBody = "";
    if (Math.abs(J.head.c[0] - J.hip[0]) > 25 && Math.abs(J.head.c[1] - J.hip[1]) < 30) {
      const hx = world(B, J.head.c)[0], fx = world(B, J.foot[0])[0], lo = Math.min(hx, fx), hi = Math.max(hx, fx), hr = HEAD_R * hsB * 1.2;
      const inside = A.J.foot.some((f) => { const x = world(A, f)[0]; return x > lo && x < hi && Math.abs(x - hx) > hr; });
      if (inside) onBody = " · STANDS ON THE BODY (turn the dead: head toward the attacker)";
    }
    const miss = best.d > MAXGAP || !!onBody;
    let skewer = "";
    {
      const isLiving = (X) => X && X.J && !X.cur.hidden && !X.cur.down && !X.cur.turned && !/^z_|^dead\b|zombie/.test(String(X.spec?.who || X.key || ""));
      if (isLiving(A) && !isLiving(B)) {
        const ax0 = A.cur.x, bx0 = B.cur.x, loX = Math.min(ax0, bx0), hiX = Math.max(ax0, bx0);
        const shW = world(A, A.J.sh), tipW = W.find(([n]) => n === best.n)?.[1] || world(A, A.J.hand[1]);
        for (const C of S.list) {
          if (C === A || C === B || !isLiving(C)) continue;
          if (C.cur.x <= loX + 12 || C.cur.x >= hiX - 12) continue;
          const hsC = world(C, [0, 0])[2];
          if (Math.abs(C.cur.y - A.cur.y) > 45 * hsC) continue;
          const cPt = world(C, C.J.neck);
          const q = near(cPt, shW, tipW);
          if (Math.hypot(cPt[0] - q[0], cPt[1] - q[1]) <= 26 * hsC) {
            skewer = ` · ALLY_SKEWER (${C.key} stands inside melee line)`;
            break;
          }
        }
      }
    }
    if (miss || skewer) bad++;
    if (miss || skewer || args.all) JROWS.push({ id: s.id, T: K.T, t, by: K.by, target: K.target, pose: K.pose, pt: K.pt, kind: "blow", gap: best.d, n: best.n, dx: best.dx, dy: best.dy, onBody: !!onBody, skewer: !!skewer, side, face: A.cur.face, ax: A.cur.x, ay: A.cur.y, bx: B.cur.x, by_: B.cur.y, hsA: world(A, [0, 0])[2], hsB, miss: miss || !!skewer });
    if (miss || skewer || args.all) rows.push(`${(miss || skewer) ? "!" : " "} ${K.T.toFixed(2).padStart(6)}s ${K.by}→${K.target} ${String(K.pose).padEnd(16)} ${K.pt.padEnd(5)}${onBody}${skewer} gap ${best.d.toFixed(1).padStart(5)} u (${best.n}; target ${Math.abs(best.dx).toFixed(1)} u ${best.dx >= 0 ? "beyond" : "behind"} it, ${Math.abs(best.dy).toFixed(1)} u ${best.dy >= 0 ? "below" : "above"})`);
  }
  // H2-E029 CQB kit: gunfire turn:false — the bore at each round (angle in the shooter's frame: 0 forward, 180 back), the target
  // point and the miss (rig units between the bore line and the point; a round that misses by more than --gap counts as a miss)
  for (const o of (s.stage.objects || []).filter((q) => q.type === "gunfire" && (q.turn === false || args.guns) && q.actor)) { // --guns: every aimed round (the fight matrix), not only turn:false
    const ts = [...(o.shots || [])], tg = o.targets || [];
    for (const [t0, n, gap] of o.bursts || []) for (let i = 0; i < n; i++) ts.push(t0 + i * (gap ?? 0.25));
    ts.sort((a, b) => a - b);
    let cur = o.target ?? null;
    ts.forEach((T, i) => {
      if (tg[i] != null) cur = tg[i];
      { const eo = (S.objs || []).map((ob) => ob.o).find((q) => q === o || (q.type === "gunfire" && q.actor === o.actor && JSON.stringify(q.shots) === JSON.stringify(o.shots)));
        if (eo && eo._missAt && eo._missAt.includes(i)) return; } // motion 10: an ORDINARY shooter's round meant to miss (the engine's copy says which)
      const t = shotT(T); if (t == null) return; // E6: a round after the stage clock ends (slow motion's lag) is never fired
      H2Stage.renderShot(S, t, (s.start || 0) + t);
      const A = S.actors[o.actor];
      if (!A || !A.J || !A.cur) return;
      const p1 = A.cur.prop, p2 = A.cur.prop2, ty = (p) => p && (typeof p === "string" ? p : p.type), gun = (p) => ctx.H2.isGun(ty(p));
      const hand = o.hand ?? (gun(p1) ? 1 : gun(p2) ? 0 : 1), held = hand === 0 ? p2 : p1;
      const m = ctx.H2.gunMuzzle(A.J, held ? { ...(typeof held === "string" ? { type: held } : held), hand } : null);
      if (!m) { bad++; JROWS.push({ id: s.id, T, t, by: o.actor, kind: "gun", miss: true }); rows.push(`! ${T.toFixed(2).padStart(6)}s ${o.actor} gunfire turn:false: no gun in hand ${hand}`); return; }
      const [mx, my, hs] = world(A, m.p), ang = m.ang;
      let px, py, name;
      if (typeof cur === "string" && S.actors[cur] && S.actors[cur].J) { const B = S.actors[cur]; [px, py] = world(B, (B.J.head && o.pt !== "chest") ? B.J.head.c : B.J.sh); name = cur; }
      else if (Array.isArray(cur)) { [px, py] = cur; name = `[${cur.join(",")}]`; }
      else return;
      const a = (A.cur.face > 0 ? ang : 180 - ang) * Math.PI / 180, dx = px - mx, dy = py - my, along = dx * Math.cos(a) + dy * Math.sin(a), off = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) / hs;
      const miss = along < 0 || off > MAXGAP;
      let ffire = "";
      {
        const isLiving = (X) => X && X.J && !X.cur.hidden && !X.cur.down && !X.cur.turned && !/^z_|^dead\b|zombie/.test(String(X.spec?.who || X.key || ""));
        const vx = px - mx, vy = py - my, l2 = vx * vx + vy * vy || 1;
        for (const C of S.list) {
          if (C === A || !isLiving(C)) continue;
          const pn = typeof C.cur.pose === "string" ? C.cur.pose : String(C.cur.pose?.base || C.cur.pose?.legs || "");
          if (/crouch|duck|kneel|lie|sit|prone|crawl|tuck/.test(pn)) continue;
          const hsC = world(C, [0, 0])[2];
          for (const ptC of [C.J.head.c, C.J.neck]) {
            const cW = world(C, ptC), u = ((cW[0] - mx) * vx + (cW[1] - my) * vy) / l2;
            if (u <= 0.08 || u >= 0.96) continue;
            const qx = mx + u * vx, qy = my + u * vy;
            if (Math.hypot(cW[0] - qx, cW[1] - qy) <= 18 * hsC) { ffire = ` · FRIENDLY_FIRE (${C.key} upright in line of fire)`; break; }
          }
          if (ffire) break;
        }
      }
      if (miss || ffire) bad++;
      if (miss || ffire || args.all) JROWS.push({ id: s.id, T, t, by: o.actor, target: name, kind: "gun", gap: off, ffire: !!ffire, miss: miss || !!ffire });
      if (miss || ffire || args.all) rows.push(`${(miss || ffire) ? "!" : " "} ${T.toFixed(2).padStart(6)}s ${o.actor}→${name} gunfire turn:false hand ${hand} bore ${ang.toFixed(1)}° (shooter frame) · target point (${px.toFixed(0)}, ${py.toFixed(0)}) · bore passes ${off.toFixed(1)} u from it${along < 0 ? " · BEHIND the muzzle" : ""}${ffire}`);
    });
  }
  const nb = contacts({ actors: S.list }, dur).length; // the mounted steps (fend / pin / trip … are strikes only there)
  blows += nb;
  // only shots with something to show (a miss, or --all) print, so a long fight part stays a few lines
  if (rows.length || args.verbose) { console.log(`${s.id}: ${nb} blows`); rows.forEach((r) => console.log("  " + r)); }
}
if (args.json && args.json !== true) fs.writeFileSync(path.resolve(args.json), JSON.stringify(JROWS));
console.log(bad ? `${bad} blow(s) out of reach (gap > ${MAXGAP} rig units) · ${blows} blows in ${shots.length} shots checked` : `every blow reaches its target (${blows} blows in ${shots.length} shots)`);
process.exit(bad ? 1 : 0);
