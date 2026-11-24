// push-lib.mjs — shared helpers of the crowd-push pass (motion 48, 2026-11-24; guide/crowd-push.md) for build.mjs / preview.mjs /
// push-check.mjs / carry.mjs.
// The engine side lives in channel/h2/src/stage/99v_crowdpush.js (H2Stage.PUSH).

// object types that are pushables by themselves (the 3-D kit) — any other object takes `pushable: true | {…}`
export const PUSH_KIT = new Set(["crowd_barrier", "road_barrier", "cone", "bin", "cart", "street_sign", "stall", "shop_shelf", "scaffold_tower", "glass_pane", "camp_tent"]);
export const isPushable = (o) => !!o && (o.type === "pushable" || PUSH_KIT.has(o.type) || (o.pushable != null && o.pushable !== false));
// the identity of a pushable across the shots of one scene: its id, else its plates_meta name
export const pushKey = (o) => (o && (o.id || (o.type === "pushable" && o.name))) || null;

// the twin plates a shot needs shipped (build / preview): every `twin` written on a pushable object + every twin of the pushables measured on
// the shot's plate (plates_meta[plate].pushables[name].twin — at motion 48 they are live without being named; shipping one more jpg is harmless)
export function pushTwins(stage, platesMeta) {
  const out = new Set();
  if (!stage) return [];
  for (const o of stage.objects || []) if (o && o.type === "pushable" && typeof o.twin === "string") out.add(o.twin);
  const P = ((platesMeta || {})[stage.plate] || {}).pushables || {};
  for (const k of Object.keys(P)) if (P[k] && typeof P[k].twin === "string") out.add(P[k].twin);
  return [...out];
}
