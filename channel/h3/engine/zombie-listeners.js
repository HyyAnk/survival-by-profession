import { presentAt } from "./actor-presence.js";
import { segmentHitsSolid } from "./motion-obstacles.js";
import { paceMps } from "./pace.js";
import { soundJourney } from "./zombie-door.js";

// Leave the threshold and the scratching actor's central mark clear. Listen
// beside the jamb, even if the door will open before the approach finishes.
function listeningPlaces(door,root) {
  const {cx,cz,nx,nz} = door;
  const side = Math.sign((root.x-cx)*nx+(root.z-cz)*nz) || 1;
  const near = Math.sign((root.x-cx)*nz-(root.z-cz)*nx) || 1;
  const depth = side*(side === door.swingSide ? door.swingReach+.43 : .94);
  const places = [];
  for (const row of [0,.76,1.52]) for (const sign of [near,-near]) {
    const along = sign*.75, back = depth+side*row;
    places.push([cx+nx*back+nz*along,cz+nz*back-nx*along]);
  }
  return places;
}

// A more distant listener may already be heading for this mark. Check its
// future landing as well as its position when the new arrival gets there.
function occupied(track,stop,arrival,{tracks,rootAt}) {
  for (const [id,other] of tracks) {
    if (id === track.id) continue;
    const overlaps = t => {
      if (!presentAt(other.presence,t)) return false;
      const p = rootAt(other,t);
      return Math.hypot(p.x-stop[0],p.z-stop[1]) < .65;
    };
    // The idle landing exists even when motion.search is disabled.
    if (overlaps(arrival) || other.segs.some(s => s.clip?.name === "z_idle" &&
      s.t0 > arrival && s.t0 < track.duration && overlaps(s.t0))) return true;
  }
  return false;
}

// Earlier listeners in stable ID order own their actual stopping positions.
export function scratchDestination(track,event,root,space,context) {
  const door = space.doors.get(event.door);
  if (!door) return null;
  const start = [root.x,root.z], speed = paceMps("z_chase",track.dims);
  for (const stop of listeningPlaces(door,root)) {
    const distance = Math.hypot(stop[0]-root.x,stop[1]-root.z);
    if (distance < .35) return null;
    if (segmentHitsSolid(...stop,...stop,space.solids,.34,0)) continue;
    const {bends,gate} = soundJourney(start,stop,space,event.t,speed);
    if (!bends || gate || (track.spec.detour === false && bends.length)) continue;
    const plan = context.plan({bends,stop});
    if (!plan) continue;
    if (!occupied(track,plan.at(-2).to,plan.at(-1).t0,context)) return plan;
  }
  return null;
}
