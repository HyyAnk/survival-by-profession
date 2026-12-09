// Rounds that land (owner 2026-12-09): what a body does when it is shot = the GUN x the ZONE x where the round came from.
//
//                  head                          torso / shoulder / arm                      leg
//   pistol         drops onto its seat where     only a jolt: the shoulder / chest is        the leg goes from under it:
//                  it stands, then tips over     knocked back, it walks on                   down TOWARD where the round
//                  (seeded: back / left /                                                    came from, face down. The dead never
//                  right / forward) — a kill                                                 get up again: they crawl by the arms
//   long           thrown AWAY from the round    it reels to the SIDE that was hit and       as the pistol
//                  — a kill                      goes down (side "C" / zone "belly": folds
//                                                and goes over backward) — it gets up
//   heavy          the head comes off, the       an arm comes off, thrown — a kill           the leg comes off, down toward
//                  body is thrown hard — a kill                                              the round — a kill
//                  (`sever: false` keeps it on)
//
// Cartoon, never gory: a limb comes off like a doll's — no blood, no wound, a puff of dust (engine/sever.js draws it).
// Opt-in: the general fall system (motion-track.js `goDown`) asks here only when the scene names the gun on the
// contact (`gun`) or sets `scene.ballistics` (then the gun is the shooter's: `gunOf`). Pure: the only chance is a
// hash of the actor and the time.
import { getClip, hash01 } from "./motion.js";

export const GUNS = ["pistol", "long", "heavy"];

/** The gun class of a cast entry: `gun: "pistol" | "long" | "heavy"`, else by the prop it carries. */
export const gunOf = (cfg) => (!cfg ? null : GUNS.includes(cfg.gun) ? cfg.gun : cfg.heavyGun ? "heavy" : cfg.longGun ? "long" : cfg.pistol ? "pistol" : null);

const SIT = { back: "z_head_sit_back", left: "z_head_sit_l", right: "z_head_sit_r", front: "z_head_sit_front" };
const AWAY = { front: "back", back: "front", left: "right", right: "left" };

/**
 * shotPlan({ gun, zone, side, at, sever, topple, from: { x, z } | null, root: { x, z, yaw }, zombie, seed, t, last, pick })
 *   zone    "head" | "torso" | "belly" | "shoulder" | "arm" | "leg"      side  "L" | "R" | "C" (where on the body)
 *   last    the fall clip used last (not twice in a row), pick = the general picker ({ zombie, cause, zone, dir }) -> name
 * ->  { nudge: { strength, side } }                                 it only jolts and walks on
 *   | { fall, yaw, scale, zone, sever: { part, at } | null }        the clip, the heading it takes (undefined = it keeps
 *                                                                   its own), its throw, the general zone, what comes off
 *   | null                                                          not a gun this table knows
 */
export function shotPlan(q) {
  const { gun, root, zombie } = q;
  if (!GUNS.includes(gun)) return null;
  const dice = (k) => hash01((q.seed ?? 1) * 7.13 + (q.t ?? 0) * 31.7 + k * 3.31);
  const spot = q.zone ?? "torso";
  const zone = spot === "head" || spot === "leg" ? spot : "torso";
  // where the round comes FROM: in the world (sx, sz) and in the body's own frame (th: 0 = from its front, + = from its left)
  let th = null, sx = 0, sz = 0;
  if (q.from) {
    const dx = q.from.x - root.x, dz = q.from.z - root.z, len = Math.hypot(dx, dz);
    if (len > 1e-4) {
      const c = Math.cos(root.yaw), s = Math.sin(root.yaw);
      th = Math.atan2(dx * c - dz * s, dx * s + dz * c);
      sx = dx / len;
      sz = dz / len;
    }
  }
  const has = th != null;
  const quarter = !has || Math.abs(th) < 0.87 ? "front" : Math.abs(th) > 2.27 ? "back" : th > 0 ? "left" : "right";
  // the heading that points this axis of the body AT where the round came from
  const yawTo = (ax) => (!has ? undefined : ax === "front" ? Math.atan2(sx, sz) : ax === "back" ? Math.atan2(-sx, -sz) : ax === "left" ? Math.atan2(-sz, sx) : Math.atan2(sz, -sx));
  const side = q.side === "L" || q.side === "R" ? q.side : dice(1) < 0.5 ? "L" : "R";
  const said = q.side === "L" || q.side === "R";
  const nm = (z) => {
    const n = zombie ? z : z.replace(/^z_dead_/, "fall_").replace(/^z_/, "");
    return getClip(n) ? n : null;
  };
  // thrown AWAY from the round: the quarter it comes from is turned at it, the clip falls along the opposite one
  const away = (cause, prefer = []) => ({
    fall: prefer.map(nm).find((n) => n && n !== q.last) ?? q.pick({ zombie, cause, zone, dir: AWAY[quarter] }),
    yaw: yawTo(quarter), zone,
  });
  // a leg from under it: down TOWARD the round, forward over that leg — wherever the round came from it turns that way
  // as the leg gives (owner 2026-12-09: it never gets up again, it crawls by its arms — so it always ends face down,
  // head toward what shot it)
  const legDown = () => ({ fall: nm(`z_leg_out_${side.toLowerCase()}`), yaw: yawTo("front"), zone });
  const cut = q.sever === false ? null : (part, at) => ({ part, at });

  if (zone === "leg") {
    if (gun !== "heavy") return legDown();
    return { ...legDown(), sever: cut && cut(`leg${side}`, q.at === "hip" ? "hip" : "knee") };
  }
  if (zone === "head") {
    if (gun === "pistol") {
      // in place: onto its seat, then over — whichever way the dice say
      const r = dice(2), way = SIT[q.topple] ? q.topple : r < 0.3 ? "back" : r < 0.55 ? "left" : r < 0.8 ? "right" : "front";
      return { fall: nm(SIT[way]), yaw: undefined, zone };
    }
    if (gun === "long") return { ...away("shot", quarter === "front" ? ["z_dead_thrown", "z_dead_back", "z_dead_spin"] : []), scale: 1.2 };
    // (owner 2026-12-09: the head comes off too — `sever: false` on the contact / `scene.dismember: false` keep it on)
    return { ...away("shot", quarter === "front" ? ["z_dead_thrown"] : []), scale: 1.9, sever: cut && cut("head", "neck") };
  }
  // --- the body
  if (gun === "pistol") {
    // no fall: the round shoves what it hits. A shoulder that is hit goes BACK — the trunk turns about its own axis
    // (hit on its left from the front: it turns to its left).
    const off = said ? (side === "L" ? 1 : -1) : spot === "torso" || spot === "belly" ? (dice(3) - 0.5) * 0.8 : side === "L" ? 1 : -1;
    const twist = off * (has ? Math.cos(th) : 1);
    return { nudge: { strength: spot === "torso" || spot === "belly" ? 1.5 : 1.3, side: twist * 1.7 } };
  }
  if (gun === "long") {
    if (q.side === "C" || spot === "belly") return quarter === "front" ? { fall: nm("z_gut_fold"), yaw: yawTo("front"), zone } : away("shot");
    // (a round from its flank and no side said: it goes over away from it)
    if (!said && (quarter === "left" || quarter === "right")) return away("shot");
    return { fall: nm(`z_knockdown_side_${side === "R" ? "r" : "l"}`), yaw: undefined, zone };
  }
  // heavy: the arm on that side comes off, the body is thrown
  const thrown = spot === "arm" ? { ...away("shot", quarter === "front" ? ["z_dead_spin"] : []), scale: 1.4 } : away("blast");
  if (thrown.scale == null) {
    const meta = thrown.fall && getClip(thrown.fall) ? getClip(thrown.fall).fall || {} : {};
    thrown.scale = meta.causes && meta.causes.includes("vehicle") ? 0.45 : 1.5; // (the vehicle throws are 4 m long: a round throws it 2)
  }
  return { ...thrown, sever: cut && cut(`arm${side}`, q.at === "elbow" || q.at === "shoulder" ? q.at : spot === "arm" ? "elbow" : "shoulder") };
}
