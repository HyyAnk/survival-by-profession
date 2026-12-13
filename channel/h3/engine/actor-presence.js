// A cut or an occluder changes visibility only. Membership of the physical
// scene changes at the inclusive entrance and exclusive exit, in scene time.
export function presentAt(actor,t) {
  return !!actor && t >= (actor.showAt ?? -Infinity) && t < (actor.hideAt ?? Infinity);
}
