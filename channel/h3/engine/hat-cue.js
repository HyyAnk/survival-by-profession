import { HEADWEAR } from "./wardrobe-accessories.js";
import { presentAt } from "./actor-presence.js";

export const REACH = .52, LIFT = .56, RELEASE = .42;
export const settleTime = cue => cue.at + (cue.mode === "remove" ? LIFT+1.14 : 1.28);
const pair = v => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);

const overlaps = (e,a,b) => (e.t0 ?? 0) < b && (e.t1 ?? Infinity) > a;

export function freeHands(scene, cfg, id, at) {
  const a = at-REACH, b = at+LIFT+RELEASE;
  const busy = new Set();
  const mark = side => {
    if (side === "L" || side === "R") busy.add(side);
    else { busy.add("L"); busy.add("R"); }
  };
  if (cfg.shield) mark("L");
  if (cfg.pistol || cfg.melee) mark("R");
  if (cfg.longGun || cfg.heavyGun || cfg.crossbow) mark();
  for (const item of cfg.items ?? []) mark(item.twoHand || item.id === "crate" ? null : item.hand);
  for (const item of scene.items ?? []) {
    const states = item.attach ?? [item.at].filter(Boolean);
    states.forEach((s,i) => {
      const next = states[i+1];
      if (s.actor !== id || (s.t ?? 0) >= b || (next && next.t+(next.blend ?? .2) <= a)) return;
      if (s.mode && !["hand","wrists"].includes(s.mode)) return;
      mark(s.twoHand || item.twoHand || item.id === "crate" || s.mode === "wrists" ? null : s.hand);
    });
  }
  for (const e of [...(scene.ik ?? []), ...(scene.contacts ?? []), ...(scene.rehearsal ?? [])]) {
    if (overlaps(e,a,b) && [e.actor,e.by,e.on,e.from,e.to,e.other].includes(id)) mark(e.side);
  }
  const motion = scene.actors[id].motion;
  for (const e of motion?.reach ?? []) if (overlaps(e,a,b)) mark(e.side);
  if (motion?.actions?.some(e => overlaps(e,a,b)) || motion?.items?.length ||
      motion?.upper?.some(e => e.clip && overlaps(e,a,b))) mark();
  return ["R","L"].filter(side => !busy.has(side));
}

export function hatErrors(scene, cast) {
  if (scene.hatMotions == null) return [];
  if (!Array.isArray(scene.hatMotions)) return ["Expected an array of hat motions"];
  const errors = [], ids = new Set(), actors = new Set();
  for (const cue of scene.hatMotions) {
    const id = cue?.id;
    if (!id || typeof id !== "string" || ids.has(id) || !HEADWEAR.includes(cue.key) ||
        !["remove","fall"].includes(cue.mode) || !["L","R"].includes(cue.side) ||
        !pair(cue.land) || !Number.isFinite(cue.yaw) || (cue.floor != null && !Number.isFinite(cue.floor)) ||
        !cue.look?.[cue.key] || !(Number.isFinite(cue.look.height) && cue.look.height > 0) ||
        Object.keys(cue.look).some(k => ![cue.key,"height","visor","goggles","bobble","capThumbprints"].includes(k)) ||
        (cue.resting != null && typeof cue.resting !== "boolean")) {
      errors.push("Invalid or duplicate hat motion "+id);
      continue;
    }
    ids.add(id);
    if (cue.resting === true) {
      if (cue.at != null || cue.actor != null) errors.push("Resting hat still has a release or actor for "+id);
      continue;
    }
    const cfg = cast.get(cue.actor);
    if (!scene.actors?.[cue.actor] || !cfg || actors.has(cue.actor) || cfg[cue.key] !== cue.look[cue.key] ||
        (cfg.height ?? 1) !== cue.look.height || !Number.isFinite(cue.at) ||
        cue.at < (cue.mode === "remove" ? REACH : .001) || settleTime(cue) > scene.duration ||
        !presentAt(scene.actors[cue.actor],cue.at) || cfg.zombie ||
        !Array.isArray(cfg.wardrobeEvents) || !matchesLoss(cfg.wardrobeEvents,cue))
      errors.push("Missing actor, time or matching wardrobe loss for "+id);
    else if (cue.mode === "remove" && (!presentAt(scene.actors[cue.actor],cue.at-REACH) ||
        !presentAt(scene.actors[cue.actor],cue.at+LIFT) || !freeHands(scene,cfg,cue.actor,cue.at).includes(cue.side)))
      errors.push("Unavailable hand for "+id);
    actors.add(cue.actor);
  }
  return errors;
}

function matchesLoss(events, cue) {
  const same = events.filter(e => Array.isArray(e?.lose) && e.lose.includes(cue.key));
  return same.length === 1 && same[0].at === cue.at;
}
