import { MathUtils } from "../vendor/three.module.js";
import { closeHand } from "./human-hand.js";

export const FIST = { R: [.012, -.071, 0], L: [-.012, -.071, 0] };

// Wrist-local grip_r centres in metres, authored on the left hand. The
// independent thumb lets the pad curl under a bottle's shoulder or phone edge.
const fixed = new Map([
  ["flashlight:handheld", { shape:"grip", pos:[-.0361,-.0545,0], pad:.95, thumb:.95, roll:0 }],
  ["bottle:water", { shape:"grip", pos:[-.055,-.0565,-.051], pad:.604, thumb:.198, roll:0 }],
  ["phone:phone", { shape:"grip", pos:[-.0334,-.0822,0], pad:.30, thumb:.598, roll:163.56 }],
  ["keys:key_ring", { shape:"pinch", pos:[-.0673,-.1101,.020], pad:1, thumb:.894, roll:-145.65 }],
]);

// Cross sections of the kit models (mm). Paperwork is held at the near
// edge, a card at its side. A dented can or an unfolded map has a different
// contour. Never assume an unrecognised object is a cylinder by its name.
const sections = new Map([
  ["paperwork:pen", { radius:6.4, axial:15 }],
  ["paperwork:chalk", { radius:6.2, axial:10 }],
  ["paperwork:marker", { radius:8.6, axial:12 }],
  ["flashlight:glow_stick", { radius:7.5 }],
  ["first_aid:bandage", { radius:29, closed:true }],
  ["food_can:can", { radius:37.95 }],
  ["food_can:can_tall", { radius:37.95 }],
  ["food_can:jar", { radius:39.7, axial:16 }],
  ["bottle:steel", { radius:39.5 }],
  ["bottle:glass", { radius:39.5, axial:12 }],
  ["paperwork:notebook", { thickness:20, center:0, edge:20, closed:true }],
  ["paperwork:map", { thickness:14.6, center:0, edge:20, closed:true }],
  ["paperwork:clipboard", { thickness:9, center:-4.5, edge:20 }],
  ["keys:key_card", { thickness:3.6, center:0, edge:27, lateral:true }],
]);

// Interpolate between opposed contacts sampled on the two deformed meshes.
// Each row is [radius or thickness, x, y, pad curl, thumb curl, roll in degrees].
// The kit stays at physical size while the hand scales with the actor.
const pinch = [
  [4,-63.1,-107.4,.978,.852,0], [5,-61,-108.7,.907,.896,0],
  [6,-61.13,-109.33,.880,.98,0], [10,-60.95,-113.53,.745,.994,0],
];
const wrap = [
  [24,-45.94,-72.36,.484,1,0], [28,-52.76,-79.89,.392,1,0],
  [32,-57.63,-85.05,.319,1,0], [38,-65.24,-91.71,.252,1,0],
  [46,-71.58,-99.35,.140,1,0],
];
const edge = [
  [3,-50.63,-96.32,.990,.908,-44.10], [10,-49.89,-97.04,.887,1,-44.03],
  [17,-47.51,-99.26,.728,1,-42.73], [24,-45.06,-101.46,.559,1,-41.64],
];

function fitSection(section,scale,side) {
  const { radius, thickness, center, axial=0, lateral } = section;
  const size=(thickness ?? radius)/scale;
  const curve=thickness ? edge : radius<12 ? pinch : wrap;
  if (!Number.isFinite(size) || size<curve[0][0] || size>curve.at(-1)[0]) return null;
  const i=curve.findIndex((row,j)=>j>0 && size<=row[0]);
  const a=curve[i-1], b=curve[i], u=(size-a[0])/(b[0]-a[0]);
  let [,x,y,pad,thumb,roll]=a.map((v,k)=>MathUtils.lerp(v,b[k],u));
  if (thickness) {
    // Keep the long edge pointing away from both wrists. Mirroring the
    // hand alone would direct the right-hand notebook through the forearm.
    const flip=side==="R" && !lateral;
    const r=MathUtils.degToRad(roll), offset=flip ? -center : center;
    x+=(section.edge*Math.sin(r)+offset*Math.cos(r))/scale;
    y+=(-section.edge*Math.cos(r)+offset*Math.sin(r))/scale;
    if (flip) roll-=180;
  }
  return { shape:curve===wrap?"grip":"pinch",pos:[x*.001,y*.001,axial*.001/scale],pad,thumb,roll };
}

// Unsupported variants, body-oriented aim/hang and authored poses retain
// their existing attachment. A ring and a key card have different contact.
export function itemGrip(fig, side, item, state = {}) {
  if (state.aim || state.hang || (state.grip && state.grip !== "grip_r")
    || !fig.handShape?.(side,"rest")?.parent?.visible) return null;
  const key=item?.meta?.id + ":" + item?.params?.variant;
  const section=sections.get(key);
  if (section && (item.params.state==="dented" || (section.closed && item.params.state!=="closed"))) return null;
  const profile = section ? fitSection(section,fig.root.scale.x,side) : fixed.get(key);
  if (!profile || (profile.roll && state.roll)
    || (state.shape !== undefined && state.shape !== profile.shape)) return null;
  if (side === "L") return profile;
  const [x,y,z] = profile.pos;
  return { ...profile, pos:[-x,y,z], roll:-profile.roll };
}

export function closeItemHand(fig, side, grip, weight = 1) {
  closeHand(fig, side, grip.shape, grip.pad * weight);
  const thumb = fig.handShape(side, grip.shape).getObjectByName("thumb");
  thumb.morphTargetInfluences[0] = 1 - grip.thumb * weight;
}

const holding = s => s?.actor && (!s.mode || s.mode === "hand");
const sameHand = (a,b) => holding(a) && holding(b) && a.actor === b.actor && (a.hand ?? "R") === (b.hand ?? "R");

// Evaluate on the ownership timeline, including the releasing hand while
// scene.items interpolates to a surface or recipient. Wave 7 switches at the
// clip marker. No remembered frame or dependence on playback direction.
export function poseItemHands(entry, figures, occupied, t) {
  const { active, states, item } = entry;
  if (!active || !entry.wrapper.visible) return false;
  const key=item.meta.id + ":" + item.params.variant;
  if (!fixed.has(key) && !sections.has(key)) return false;
  const s = active.state, i = states.indexOf(s);
  const prev = states[i-1], next = states[i+1];
  const blend = active.blendK ?? 1;
  if (blend < 1 && holding(prev) && !sameHand(prev,s)) {
    const side = prev.hand ?? "R", fig = figures.get(prev.actor);
    if (fig?.root.visible && !occupied?.get(prev.actor)?.has(side)) {
      const grip = itemGrip(fig,side,item,prev);
      if (grip) closeItemHand(fig,side,grip,1-MathUtils.smoothstep(blend,0,.65));
    }
  }
  if (!holding(s)) return false;
  const fig = figures.get(s.actor), side = s.hand ?? "R";
  const grip = fig?.root.visible && itemGrip(fig,side,item,s);
  if (!grip) return false;
  const take = !prev || sameHand(prev,s) ? 1 : s.blend > 0
    ? MathUtils.smoothstep(blend,.35,1) : MathUtils.smoothstep(t-s.t,0,.13);
  const release = !next || next.blend > 0 || sameHand(s,next) ? 1 : MathUtils.smoothstep(next.t-t,0,.12);
  closeItemHand(fig,side,grip,Math.min(take,release));
  return true;
}
