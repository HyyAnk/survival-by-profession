import { segmentHitsSolid } from "./motion-obstacles.js";
import { closedDoorBetween } from "./zombie-hearing.js";

// Metres, in the same ground plane as the collision solver. Leave space for
// the gait smoothing at a corner. Never trim the ends of a visibility edge.
const clearance = .34;
const corner = .51;
const distance = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
const blocked = (a,b,space,t) => segmentHitsSolid(...a,...b,space.solids,clearance,0) ||
  closedDoorBetween(...a,b,space.doors,t,clearance);

// Glass, knocks and other surface sounds may originate inside a collider.
// Only the final leg may end short of contact. Never shorten a crossing.
function approachClear(from, goal, space, t) {
  const d = distance(from,goal);
  if (d <= .85) return true;
  const end = goal.map((v,i)=>v+(from[i]-v)*.85/d);
  return !blocked(from,end,space,t);
}

function localSpace(from,goal,space,budget) {
  // The entire path lies inside the ellipse with these foci and major axis.
  const x=(from[0]+goal[0])/2, z=(from[1]+goal[1])/2, r=budget/2+corner;
  const solids = space.solids.filter(b=>b.minX<=x+r && b.maxX>=x-r && b.minZ<=z+r && b.maxZ>=z-r);
  return {...space,solids};
}

function candidates(from, goal, space, budget) {
  const points = new Map();
  function add(x,z) {
    const p = [x,z], bound = distance(from,p) + distance(p,goal);
    if (bound <= budget && distance(from,p) > .34 && distance(p,goal) > .48)
      points.set(x+","+z,{p,bound});
  }
  for (const op of space.openings) {
    if (op.w < 2*clearance) continue;
    for (const d of [-.65,.65]) add(op.x + (op.alongX ? 0 : d),op.z + (op.alongX ? d : 0));
  }
  for (const box of space.solids) {
    for (const x of [box.minX-corner,box.maxX+corner])
      for (const z of [box.minZ-corner,box.maxZ+corner]) add(x,z);
  }
  // Bound the cost in large sets. An incomplete graph can only reject a path.
  return [...points.values()].sort((a,b)=>a.bound-b.bound).slice(0,64)
    .filter(({p})=>!segmentHitsSolid(...p,...p,space.solids,clearance,0)).map(({p})=>p);
}

// A* over visible corners and paired doorway approaches. Only run on acquisition,
// never per rendered frame. Return intermediate bends, leaving the stop distance
// and fallback at an unreachable wall to the owning motion system.
export function soundDetour(from, goal, space, t) {
  if (!blocked(from,goal,space,t)) return [];
  const surface = segmentHitsSolid(...goal,...goal,space.solids,clearance,0);
  if (surface && approachClear(from,goal,space,t)) return [];
  const budget = distance(from,goal) + 6;
  space = localSpace(from,goal,space,budget);
  const points = [from,goal,...candidates(from,goal,space,budget)];
  const cost = points.map(()=>Infinity), estimate = points.map(p=>distance(p,goal));
  const parent = [], done = new Set();
  cost[0] = 0;
  while (true) {
    let best = budget, i = -1;
    for (let j=0;j<points.length;j++) {
      const score = cost[j]+estimate[j];
      if (!done.has(j) && score < best) { best=score; i=j; }
    }
    if (i < 0) return null;
    if (i === 1) {
      const bends = [];
      for (let j=parent[1];j!==0;j=parent[j]) bends.push(points[j]);
      return bends.reverse();
    }
    done.add(i);
    for (let j=1;j<points.length;j++) {
      if (done.has(j)) continue;
      const step = distance(points[i],points[j]), next = cost[i]+step;
      if (step < .32 || next >= cost[j] || next+estimate[j] > budget) continue;
      if (j===1 && surface ? !approachClear(points[i],goal,space,t) : blocked(points[i],points[j],space,t)) continue;
      cost[j]=next;
      parent[j]=i;
    }
  }
}

// Crowd members keep their own separation physics. Advance once a bend is
// reached or the next leg is clear, even if a neighbour pushed us sideways.
export function soundWaypoint(state, space, t) {
  const bends = state.soundBends;
  if (!bends?.length) return null;
  const pos = [state.x,state.z];
  while (bends.length && (distance(pos,bends[0]) < .29 ||
      !blocked(pos,bends[1] ?? state.gate?.point ?? state.sound,space,t))) bends.shift();
  return bends[0] ?? state.gate?.point ?? state.sound;
}
