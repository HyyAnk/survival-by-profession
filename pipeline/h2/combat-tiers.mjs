// combat-tiers.mjs — how many dead a fighter may take in one shot / fight passage and how close its kills may follow, by combat
// level (motion 10, guide/fight-levels.md) × the WEAPON in hand (owner 2026-11-09: "weapons help a lot; many guns can put down
// very large numbers"). Shared by fight-level.mjs (gate) and fight-gen.mjs (warnings). Gates only — the render never reads it.
//   bare      empty hands, improvised things (chair, extinguisher, tray, mic stand, laptop…)
//   melee     a real hand weapon (knife, axe, crowbar / bars, bat, hammer, baton, machete, sword, spear…)
//   pistol    pistol / revolver; bows and crossbows (slow reload: their own gun gap stays in the engine)
//   long      carbine, rifle, marksman, shotgun, SMG; the flame weeder `weeder_wand` (H2-E038 A: a burst takes 1–4 dead at
//             ≈ 4 m; owner's cap for that story is 40 dead per FIGHT passage — the per-shot row stays: SKILLED 20 / 0.45 s)
//   heavy     a mounted / vehicle machine gun (hmg, coax), LMG, minigun
// max = dead fought in one shot (null = no limit: a heavy gun is a mass-kill tool), gap = min s between two kills of THAT weapon
// (a melee kill next to a gun kill keeps the level's melee gap). A shot's tier = the strongest weapon the fighter uses in it.
export const TIERS = ["bare", "melee", "pistol", "long", "heavy"];
export const LIMITS = {
  ELITE:    { bare: { max: 12, gap: 0.45 }, melee: { max: 16, gap: 0.45 }, pistol: { max: 20, gap: 0.4 }, long: { max: 30, gap: 0.3 },  heavy: { max: null, gap: 0.15 } },
  SKILLED:  { bare: { max: 7,  gap: 0.7 },  melee: { max: 10, gap: 0.7 },  pistol: { max: 12, gap: 0.6 }, long: { max: 20, gap: 0.45 }, heavy: { max: null, gap: 0.2 } },
  ORDINARY: { bare: { max: 4,  gap: 1.2 },  melee: { max: 6,  gap: 1.2 },  pistol: { max: 8,  gap: 1.0 }, long: { max: 12, gap: 0.8 },  heavy: { max: 40, gap: 0.3 } },
  // SPECIAL (H2-SP01 only, "beyond ELITE": a combat machine; the laser blade takes two or three to a stroke; script caps ≈ 200 per
  // [FIGHT] to Day 30, ≈ 150 after — spread over several shots)
  SPECIAL:  { bare: { max: 20, gap: 0.3 },  melee: { max: 40, gap: 0.22 }, pistol: { max: 30, gap: 0.3 }, long: { max: 45, gap: 0.22 }, heavy: { max: null, gap: 0.12 } },
};
const HEAVY = /hmg|coax|machine_?gun|\blmg|minigun|gatling|mounted_gun|belt_mg/; // H2-E036 A: belt_mg = the belt-fed gun on its tripod
const LONG = /carbine|rifle|marksman|shotgun|sniper|smg|assault|musket|weeder_wand|flame_?weeder|flamethrower/;
const PISTOL = /pistol|revolver|handgun|crossbow|longbow|\bbow\b|^bow$|flare_gun|nail_gun|taser/;
import { MELEE } from "./weapon-kinds.mjs"; // the one list (weapon-check.mjs checks it against the engine)
// one prop type / gunfire kind → tier ("" / unknown = bare)
export const tierOf = (name) => {
  const s = String(name || "").toLowerCase();
  if (!s) return "bare";
  if (HEAVY.test(s)) return "heavy";
  if (LONG.test(s) || s === "silenced") return "long";
  if (PISTOL.test(s) || s === "bolt") return "pistol";
  if (MELEE.test(s)) return "melee";
  if (/coupling_pin|^mace$|^gavel$|scaffold_tube/.test(s)) return "melee"; // H2-E016 A: Exhibit Four, the city mace, the gavel, a scaffold tube
  return "bare";
};
export const isGunTier = (t) => t === "pistol" || t === "long" || t === "heavy";
export const maxTier = (list) => list.reduce((a, t) => (TIERS.indexOf(t) > TIERS.indexOf(a) ? t : a), "bare");
// a gunfire object → tier (vehicle guns are heavy; else its kind, else the shooter's prop)
export const gunfireTier = (o, propType) => (o.vehicle || o.weapon === "coax" ? "heavy" : o.kind ? tierOf(o.kind) : propType ? (isGunTier(tierOf(propType)) ? tierOf(propType) : "long") : "long");
export const limitFor = (level, tier) => (LIMITS[level] ? LIMITS[level][tier] || LIMITS[level].bare : null);
export const fmtMax = (m) => (m == null ? "no limit" : String(m));

// H2-E038 A — the flame weeder (prop `weeder_wand`) and the catch pole (prop `catch_pole`, hand-weapon tier, never a kill weapon).
// A BURN strike: pose "burn" | "wand_aim" | "wand_aim_low" | "wand_aim_up" | "wand_sweep", or "auto" while the striking hand holds a
// weeder_wand (unless `club: true`), on `target` or `targets`. Target i catches at T + 0.08 + i × burst / n (burst default
// 0.5 + 0.25 × (n − 1)) and FALLS (the kill) at `burn.fall` (absolute s) or, "auto", catch + 1.2–2.6 s (the gates take 1.9).
export const BURN_POSES = new Set(["burn", "wand_aim", "wand_aim_low", "wand_aim_up", "wand_sweep"]);
export const isBurner = (name) => /weeder_wand|flame_?weeder|flamethrower/.test(String(name || "").toLowerCase());
export const NOKILL = /catch_pole/; // a holding tool: never counted as a kill weapon
export const BURN_REACH = 228; // rig units (× the attacker's figure scale) ≈ 4 m
const tyOf = (p) => (p ? (typeof p === "string" ? p : p.type || "") : "");
const tAt = (v, dur) => (typeof v === "string" && /%$/.test(v) ? (parseFloat(v) / 100) * dur : +v);
// motion 21 (guide/cast-items.md "Loadout, slings, swaps"): the loadout steps change what a hand holds without a `prop` step.
// loadoutSlots(castEntry, actor) = { slot: item } from the cast's / variant's / the shot's body_add `loadout`; withLoadout(A, slots) =
// A.do + the prop / prop2 steps that draw / swap / stow / sling_front / drop / toss / pick_up ({ item }) imply (times ≈ the grab).
export const loadoutSlots = (c, A) => {
  const v = String((A && A.who) || "").split("@")[1], body = [...((c && c.body) || []), ...((c && v && c.variants && c.variants[v] && c.variants[v].body) || []), ...((A && A.body_add) || [])];
  const out = {}; for (const b of body) if (b && b.type === "loadout") for (const s of b.slots || []) if (s.item && !s.empty) out[s.slot] = s.item; return out; };
export const withLoadout = (A, slots = {}) => {
  const ex = [], k = (h) => (h === 0 ? "prop2" : "prop");
  for (const d of A.do || []) {
    if (typeof d.t !== "number") continue;
    const D = (v) => (v === true ? {} : typeof v === "string" ? { slot: v, item: v, to: v } : v || {});
    if (d.draw) { const o = D(d.draw), it = o.item && !slots[o.item] ? o.item : slots[o.slot || o.item]; if (it) ex.push({ t: d.t + 0.3, [k(o.hand ?? 1)]: it }); }
    if (d.swap) { const o = D(d.swap), it = slots[o.to] || o.to; if (it) ex.push({ t: d.t + 0.5, [k(o.hand ?? 1)]: it }); }
    if (d.stow || d.sling_front || d.drop || d.toss) { const o = D(d.stow || d.sling_front || d.drop || d.toss); ex.push({ t: d.t + 0.3, [k(o.hand ?? 1)]: null }); }
    if (d.pick_up && d.pick_up.item) ex.push({ t: d.t + 0.4, [k(d.pick_up.hand ?? 1)]: d.pick_up.item });
  }
  return ex.length ? [...(A.do || []), ...ex].sort((a, b) => (+a.t || 0) - (+b.t || 0)) : A.do || [];
};
// the prop type in hand 1 / hand 0 of a written actor at t (its prop / prop2, then every prop / prop2 step before t)
export const heldAt = (A, t, dur = 4) => { let p1 = tyOf(A.prop), p0 = tyOf(A.prop2);
  for (const d of [...(A.do || [])].sort((a, b) => tAt(a.t, dur) - tAt(b.t, dur))) { if (tAt(d.t, dur) > t + 1e-6) break; if (d.prop !== undefined) p1 = tyOf(d.prop); if (d.prop2 !== undefined) p0 = tyOf(d.prop2); }
  return { 1: p1, 0: p0 }; };
// is this strike a burn (A = the written attacker, K = the strike, T = its time)
export const isBurnStrike = (A, K, T, dur = 4) => {
  if (!K || typeof K !== "object") return false;
  const pose = typeof K.pose === "string" ? K.pose : "";
  if (BURN_POSES.has(pose)) return true;
  if (pose === "auto" && !K.club) { const h = heldAt(A || {}, T, dur), hand = K.hand ?? (isBurner(h[1]) ? 1 : isBurner(h[0]) ? 0 : 1); return isBurner(h[hand]); }
  return false;
};
export const burnTargets = (K) => (Array.isArray(K.targets) ? K.targets.filter((x) => typeof x === "string") : typeof K.target === "string" ? [K.target] : []);
// [{ key, catch, fall }] of a burn strike at T (fall "auto" → catch + 1.9, the middle of the engine's 1.2–2.6 s)
export const burnSchedule = (K, T) => { const tg = burnTargets(K), n = Math.max(1, tg.length), burst = +(K.burst ?? 0.5 + 0.25 * (n - 1)), f = K.burn && K.burn.fall;
  return tg.map((key, i) => { const c = T + 0.08 + (i * burst) / n; return { key, catch: c, fall: typeof f === "number" ? Math.max(c, f) : c + 1.9 }; }); };
export const burnBurst = (K) => { const n = Math.max(1, burnTargets(K).length); return +(K.burst ?? 0.5 + 0.25 * (n - 1)); };
// a written dead's own `burn` field → { at, fall } (fall "auto" → at + 1.9)
export const actorBurn = (A, dur = 4) => { const b = A && A.burn; if (!b || typeof b !== "object" || b.at == null) return null; const at = tAt(b.at, dur); return { at, fall: typeof b.fall === "number" ? Math.max(at, b.fall) : at + 1.9, style: b.style }; };
// a flame_jet object's bursts → [[t0, t1]]
export const jetBursts = (o, dur = 4) => { const out = []; for (const b of o.bursts || []) if (Array.isArray(b)) out.push([tAt(b[0], dur), tAt(b[1] ?? b[0] + 0.5, dur)]); if (!out.length && o.at != null) out.push([tAt(o.at, dur), tAt(o.until ?? tAt(o.at, dur) + 0.5, dur)]); return out; };

// motion 26 melee pass (2026-11-21): the macro steps fend / pin / trip / takedown / clinch read as the strikes the engine makes of them
// (stage.js pre26), so the fight gates (tempo, variety, level, action detail) count them. Pure JSON; returns a copy of the shot.
// motion 27 fix pass (2026-11-21): a rider's `ride_shoot` macro becomes the engine's gunfire object (actor, shots, targets) for the gates
// (kill counts, ARMED, tempo), as stage.js pre27 makes it
// saddle combat (motion 52, 2026-12-01): a rider's `ride_strike` reads as the `strike` step(s) the engine plans from it (one per target of a
// `targets` list, `every` (1.25 s) apart — the engine finds each one's REAL contact as the machine passes it, and saddle-check.mjs judges the
// real kill spacing against the level: FAST); a plain `strike` on a rider is one already
export function m27Shot(s) {
  const st0 = s && s.stage;
  if (st0 && Array.isArray(st0.actors) && st0.actors.some((a) => (a.do || []).some((q) => q.ride_strike))) {
    const actors = st0.actors.map((a) => {
      if (!(a.do || []).some((q) => q.ride_strike)) return a;
      const out = [];
      for (const q of a.do) {
        if (!q.ride_strike || (q.ride_strike.crowd != null && q.ride_strike.crowd !== false && q.ride_strike.target == null && !q.ride_strike.targets)) { out.push(q); continue; } // a crowd row: its members are found in the engine (saddle-check)
        const { ride_strike: K, ...rest } = q, list = Array.isArray(K.targets) && K.targets.length ? K.targets : [K.target];
        const { targets, ...K1 } = K;
        list.forEach((g, i) => out.push({ ...(i ? {} : rest), t: +(q.t + i * (K.every ?? 1.25)).toFixed(3), strike: { weight: /^(head|face|neck)$/.test(K.pt || "head") && K.kill !== false ? "kill" : "heavy", ...K1, target: g, ...(list.length > 1 ? { window: 4 } : {}), _saddle: true } }));
      }
      return { ...a, do: out.sort((x, y) => x.t - y.t) };
    });
    s = { ...s, stage: { ...st0, actors } };
  }
  const st = s && s.stage; if (!st || !Array.isArray(st.actors) || !st.actors.some((a) => (a.do || []).some((q) => q.ride_shoot))) return s;
  const objects = [...(st.objects || [])];
  for (const a of st.actors) for (const q of a.do || []) {
    const R = q.ride_shoot; if (!R) continue;
    const tg = [].concat(R.targets || R.target || []); if (!tg.length) continue;
    const shots = R.shots || tg.map((_, i) => +(q.t + i * (R.every ?? 0.5)).toFixed(3));
    objects.push({ type: "gunfire", actor: a.key || (a.who || "").split("@")[0], shots, targets: shots.map((_, i) => tg[Math.min(i, tg.length - 1)]), turn: false, _m27: "ride_shoot" });
  }
  return { ...s, stage: { ...st, objects } };
}
// archery pass 2026-11-23: for the JSON gates (fight-tempo, fight-level) a `shoot` step (bow / crossbow) and an `arrow` object shot by an
// actor read as one round of gunfire at its target (a kill = a head / neck shot or kill: true; an arrow in the body does not stop the dead),
// and the archer is busy from the nock to the release (pose steps). Never fed to the engine (action-detail mounts the real steps).
const HEAD_ARCH = new Set(["head", "face", "neck"]);
export function archShot(s) {
  const st = s && s.stage; if (!st || !Array.isArray(st.actors)) return s;
  const has = st.actors.some((a) => (a.do || []).some((q) => q && (q.shoot || q.span || q.pull_arrow || q.pick_arrow))) || (st.objects || []).some((o) => o && o.type === "arrow" && typeof o.from === "string");
  if (!has) return s;
  const extra = [];
  const round = (key, t, to, kill) => { const tgt = to && !Array.isArray(to) && to.actor ? to.actor : Array.isArray(to) ? to : null;
    const k = kill === true || (kill !== false && !!to && !Array.isArray(to) && HEAD_ARCH.has(to.pt || "head"));
    extra.push({ type: "gunfire", actor: key, shots: [t], ...(tgt != null ? { target: tgt } : {}), pt: (to && to.pt) || "head", ...(k ? {} : { kill: false }), kind: "bolt", _arch: true }); };
  const actors = st.actors.map((a) => {
    const sh = (a.do || []).filter((q) => q && q.shoot), busy = (a.do || []).filter((q) => q && typeof q.t === "number" && (q.span || q.pull_arrow || q.pick_arrow));
    if (!sh.length && !busy.length) return a;
    const key = a.key || String(a.who || "").split("@")[0], add = [];
    for (const q of busy) { const d = q.span ? Math.max(1.4, (q.span && q.span.dur) || 2.4) : 1.1; for (let u = 0; u <= d + 1e-6; u += 0.4) add.push({ t: +(q.t + u).toFixed(3), pose: q.span ? "xbow_span" : "bow_reach_low", _arch: true }); } // cranking / pulling = busy
    for (const q of sh) {
      const K = q.shoot; round(key, q.t, K.to, K.kill);
      if (typeof q.t === "number") { const hold = K.hold ?? (K.quick ? 0.12 : 0.5), qk = K.quick ? 0.62 : 1; add.push({ t: +(q.t - hold - 0.95 * qk).toFixed(3), pose: "bow_nock", _arch: true }, { t: +(q.t - hold - 0.22 * qk).toFixed(3), pose: "bow_draw", _arch: true }); }
    }
    return { ...a, do: [...(a.do || []), ...add].sort((p, r) => (+p.t || 0) - (+r.t || 0)) };
  });
  for (const o of st.objects || []) if (o && o.type === "arrow" && typeof o.from === "string") round(o.from, o.t ?? o.at ?? 0, o.to, o.kill);
  return { ...s, stage: { ...st, actors, objects: [...(st.objects || []), ...extra] } };
}
export function m26Shot(s) {
  s = m27Shot(s);
  const st = s && s.stage; if (!st || !Array.isArray(st.actors) || !st.actors.some((a) => (a.do || []).some((q) => q.fend || q.pin || q.trip || q.takedown || q.clinch))) return s;
  const byKey = {}; for (const a of st.actors) byKey[a.key || (a.who || "").split("@")[0]] = a;
  const actors = st.actors.map((a) => ({ ...a, do: [...(a.do || [])] })), map = {}; actors.forEach((a) => { map[a.key || (a.who || "").split("@")[0]] = a; });
  for (const a of actors) {
    const out = [];
    for (const q of a.do) {
      if (!(q.fend || q.pin || q.trip || q.takedown || q.clinch)) { out.push(q); continue; }
      const { fend, pin, trip, takedown, clinch, ...rest } = q, t = q.t;
      if (Object.keys(rest).length > 1) out.push(rest);
      const S = (target, extra) => ({ t, strike: { target, pose: "auto", tempo: "fierce", ...extra } });
      if (fend) out.push(S(fend.target, { weight: "heavy", pt: "chest", down: false, _m26: "fend" }));
      if (trip) { out.push(S(trip.target, { weight: "heavy", pt: "knee", down: "back", hit: { getup: trip.getup ?? 1.6, lie: true }, _m26: "trip" })); if (trip.finish !== false) out.push({ t: t + (trip.gap ?? 1.0), strike: { target: trip.target, pose: "auto", weight: "kill", pt: "head", tempo: "fierce" } }); }
      if (pin) { out.push(S(pin.target, { weight: "heavy", pt: "chest", down: false, _m26: "pin" })); const k = pin.kill ?? true, K = { t: t + (pin.hold ?? 0.9), strike: { target: pin.target, pose: "auto", weight: "kill", pt: "head", tempo: "fierce" } }; if (k === true) out.push(K); else if (typeof k === "string" && map[k]) map[k].do.push(K); }
      if (takedown) { // the engine's slow sneak: from his last step before it (or the shot start), at most 3 s, ending 0.35 s before the stab
        const T = map[takedown.target];
        if (T && typeof t === "number" && T.x != null) { const last = a.do.filter((r) => typeof r.t === "number" && r.t < t - 0.4 && r !== q && !(r.fend || r.pin || r.trip || r.takedown || r.clinch)).reduce((m, r) => Math.max(m, r.t + ((r.go && r.go.dur) || 0)), 0), t0 = Math.max(last, t - 3.35); out.push({ t: t0, go: { to: [T.x, T.y], dur: Math.max(0.3, t - 0.35 - t0), gait: "sneak", _m26: "sneak in" } }); }
        out.push(S(takedown.target, { weight: "kill", pt: "head", down: "knees", _m26: "takedown" })); }
      if (clinch) out.push(S(clinch.target, { weight: "kill", pt: "head", down: "crumple", _m26: "clinch" }));
    }
    a.do = out;
  }
  for (const a of actors) a.do.sort((p, q) => (typeof p.t === "number" ? p.t : 0) - (typeof q.t === "number" ? q.t : 0));
  return { ...s, stage: { ...st, actors } };
}
