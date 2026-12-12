import { resolveKitCamera } from "../../../channel/h3/engine/camera-kit.js";
import { lensFov } from "../../../channel/h3/engine/cutaway.js";

// A lens is fixed for the entire shot. Prefer perspective from farther back when space permits.
const choices = {
  geography: [28,24], action: [35,28,24], travel: [35,28,24], observe: [35,28,24],
  dialogue: [50,40,35,28], reaction: [65,50,40,35], detail: [85,65,50,35],
};
const distance = (span, mm) => span / (2*Math.tan(lensFov(mm)*Math.PI/360));

export function lensFor(intent, span, room) {
  const options = choices[intent] ?? choices.observe;
  return options.find(mm => distance(span,mm) <= room) ?? options.at(-1);
}

export function fitOptics(shot, position, zones) {
  if (!shot.frame || shot.frame.vehicle || shot.fov != null || shot.lens != null) return shot;
  const at = (id,t) => {
    const p = position(id,t);
    return p && {x:p[0], z:p[1], hx:p[0], hz:p[1], hy:1.5};
  };
  const candidate = resolveKitCamera({...shot,lens:35,follow:"still"},shot.t0,at);
  if (!candidate) return shot;
  const [x,,z] = candidate.look;
  const dx = candidate.pos[0]-x, dz = candidate.pos[2]-z, d = Math.hypot(dx,dz) || 1;
  const inside = r => zones.some(b => x+r*dx/d >= b.x0 && x+r*dx/d <= b.x1 &&
    z+r*dz/d >= b.z0 && z+r*dz/d <= b.z1);
  let room = Infinity;
  if (inside(0)) {
    room = 0;
    while (room < 30 && inside(room+.35)) room += .1;
  }
  // A pan has a fixed tripod. Keep the nearest body in frame even as it advances.
  let advance = 0;
  for (let i=0; i<=8; i++) for (const id of shot.subjects) {
    const p = position(id,shot.t0+(shot.t1-shot.t0)*i/8);
    if (p) advance = Math.max(advance, ((p[0]-x)*dx+(p[1]-z)*dz)/d);
  }
  if (shot.emphasis === "face") return {...shot,lens:lensFor("reaction",.89,room-advance)};
  const minimum = shot.intent === "dialogue" || shot.intent === "reaction" ? 1.6 : 2.12;
  const lens = lensFor(shot.intent, shot.frame.size, room-advance);
  const size = Math.max(shot.frame.size, minimum + advance / distance(1,lens));
  return { ...shot, lens, frame: {...shot.frame, size:+size.toFixed(3)} };
}
