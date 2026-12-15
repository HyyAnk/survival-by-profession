import { doorCrossing, passageStart } from "./motion-doors.js";
import { soundDetour } from "./zombie-route.js";

// Allow time for the planted turn, the approach and the trailing foot.
// Use the same estimate when testing an upcoming opening at the waiting mark.
const crossingTime = (distance,speed) => 1.6 + distance/speed;

function firstBarrier(start, path, doors, t, speed) {
  let from=start, travelled=0;
  for (const to of path) {
    const length=Math.hypot(to[0]-from[0],to[1]-from[1]);
    let nearest=null;
    for (const door of doors.values()) {
      const u=doorCrossing(door,...from,to,.34);
      if (u == null || (nearest && u >= nearest.u)) continue;
      const hold=crossingTime(travelled+u*length,speed);
      if (passageStart(door,t,hold) == null) nearest={door,u,from};
    }
    if (nearest) return nearest;
    travelled+=length;
    from=to;
  }
  return null;
}

// Prefer a usable detour now. A path with the leaves removed is only used
// to identify the first barrier. No one follows it through a closed leaf.
export function soundJourney(start, goal, space, t, speed) {
  const bends=soundDetour(start,goal,space,t);
  if (!space.doors.size) return {bends};
  const potential=bends ?? soundDetour(start,goal,{...space,doors:new Map()},t);
  if (!potential) return {bends};
  const gate=firstBarrier(start,[...potential,goal],space.doors,t,speed);
  if (!gate) return {bends};
  const {door,from}=gate;
  if (bends) {
    // The shortest route is open now but closes before the crossing.
    // Try a second doorway before committing to a wait.
    const doors=new Map(space.doors);
    doors.set(door.id,{...door,windows:[],openAt:null,brokenAt:null});
    const alternate=soundDetour(start,goal,{...space,doors},t);
    if (alternate && !firstBarrier(start,[...alternate,goal],space.doors,t,speed))
      return {bends:alternate};
  }
  // A knock on the door itself is already at its destination.
  if (Math.hypot(door.cx-goal[0],door.cz-goal[1]) < .35) return {bends};
  const side=Math.sign((from[0]-door.cx)*door.nx+(from[1]-door.cz)*door.nz) || 1;
  const setback=side===door.swingSide ? door.swingReach+.38 : .8;
  const point=[door.cx+side*door.nx*setback,door.cz+side*door.nz*setback];
  const approach=soundDetour(start,point,space,t);
  if (!approach || firstBarrier(start,[...approach,point],space.doors,t,speed)) return {bends:null};
  return {bends:approach,gate:{door,point,hold:crossingTime(setback,speed)}};
}
