import { presentAt } from "./actor-presence.js";
import { extractObstacles, segmentHitsSolid } from "./motion-obstacles.js";
import { paceMps } from "./pace.js";
import { closedDoorBetween, heardAt, scratchEvents, soundEvents } from "./zombie-hearing.js";
import { scratchDestination } from "./zombie-listeners.js";
import { reactionDuration } from "./zombie-reaction.js";
import { interruptSearch, searchCue } from "./zombie-search.js";
import { soundJourney } from "./zombie-door.js";
import { nextPassage } from "./motion-doors.js";
import { canScratch, planScratch } from "./zombie-scratch.js";

// A foreground role can spend its free tail investigating. Reserve scripted
// approaches, handoffs, physical interactions and inactive bodies in advance.
function available(track, scene, reserved) {
  const { spec, id } = track, last = track.segs.at(-1);
  if (reserved.has(id) || spec.stir === false || spec.hearing === false || track.terrain ||
      track.rides || spec.carryActor || last.face || last.rootPlan ||
      last.stir === false || last.drop || last.treadmill || last.y0 || last.arrive != null || last.toActor ||
      !/^(z_idle|z_wander|z_shamble)$/.test(last.clip.name)) return false;
  if ([spec.ride,spec.board,spec.alight,spec.actions,track.hits,track.reach,track.bite,track.layers,
    track.adds,track.look].some(list => list?.length)) return false;
  return !scene.actors[id].exprTracks?.some(e => e.expr === "dead_closed" && (e.t1 ?? Infinity) > last.t0);
}

// Stop short of the sound or, if unreachable, at the first obstruction.
function approachPoint(root, event, space) {
  const {x,z} = root, dx = event.point[0]-x, dz = event.point[1]-z;
  const distance = Math.hypot(dx,dz);
  const point = d => [x + dx*d/distance, z + dz*d/distance];
  const blocked = p => segmentHitsSolid(x,z,...p,space.solids,.34,0) ||
    closedDoorBetween(x,z,p,space.doors,event.t,.25);
  let lo = 0, hi = distance;
  if (blocked(event.point)) {
    for (let i=0; i<12; i++) {
      const d = (lo+hi)/2;
      if (blocked(point(d))) hi = d;
      else lo = d;
    }
    hi = lo;
  }
  return hi > .85 ? point(hi-.48) : null;
}

function approach(track, event, root, space, journey) {
  const start = [root.x,root.z];
  const {bends,gate} = journey;
  const [x,z] = bends?.at(-1) ?? start;
  const stop = journey.stop ?? gate?.point ?? approachPoint({x,z},event,space);
  const path = [...(bends ?? [])];
  if (stop && Math.hypot(stop[0]-x,stop[1]-z) > .34) path.push(stop);
  if (!path.length) return null;
  const heading = (a,b) => Math.atan2(b[0]-a[0],b[1]-a[1]);
  let t0 = event.t + reactionDuration(heading(start,path[0])-root.yaw);
  if (t0 >= track.duration) return null;
  const smooth = .2, speed = paceMps("z_chase",track.dims);
  const segs = path.map((to,i) => {
    const from = path[i-1] ?? start;
    // Consecutive cycles share one stride. Only ease out of rest and into the final stop.
    const ease = .7*smooth*(Number(i===0)+Number(i===path.length-1));
    const arrive = t0 + Math.hypot(to[0]-from[0],to[1]-from[1])/speed + ease;
    const seg = {t0,clip:"z_chase",to,arrive,smooth,fade:.18};
    t0 = arrive;
    return seg;
  });
  if (bends?.length || gate || event.door) segs[0].soundYaw = heading(start,event.point);
  segs.push({t0,clip:"z_idle",yaw:heading(path.at(-2) ?? start,path.at(-1)),fade:.22});
  return segs;
}

function interruptAt(track, root, t) {
  const segs = track.spec.segs.filter(s => s.t0 <= t).sort((a,b) => a.t0-b.t0);
  const last = segs.at(-1);
  if (last.clip === "z_idle") return segs;
  // End the old gait at its sampled position. Never rescale the entire route
  // to a different speed just because a sound occurred later in the scene.
  const run = track.segs.findLast(s => s.t0 <= t);
  if (run.move && t > run.move.t0) {
    const stop = Math.min(t,run.move.t1) + .7*run.smooth;
    segs[segs.length-1] = {...last, to:[root.x,root.z], arrive:stop, smooth:run.smooth};
  }
  if (last.t0 === t) segs.pop();
  segs.push({t0:t,clip:"z_idle",yaw:root.yaw,fade:.12});
  return segs;
}

function remember(track, searches, event, t, plan, gate, yaw, freeHands, space) {
  const arrival = plan?.at(-1).t0 ?? t;
  const listening = event.door ? {door:space.doors.get(event.door),point:plan.at(-2).to} : gate;
  const cue = searchCue(arrival,track.seed,listening,plan?.at(-1).yaw ?? yaw);
  if (gate && plan && freeHands) planScratch(cue,gate,track.dims.scale,plan.at(-1).yaw);
  if (track.spec.search !== false) searches.push(cue);
  const until = (gate || track.spec.search !== false) ? cue.end : Infinity;
  const open = gate ? nextPassage(gate.door,arrival+.25,gate.hold) : Infinity;
  return { point:event.point, ready:plan ? plan[0].t0+.4 : t, until,
    resume:open < until && open < track.duration ? open : Infinity };
}

function respond(track, events, context) {
  const {scene,space,rootAt,rebuild,cast,tracks} = context;
  const actor = scene.actors[track.id];
  // Only the first pass can originate scratches. A listener may still
  // change direction or wait at a gate when a later direct sound arrives.
  const freeHands = !context.secondary && canScratch(track,scene,cast.get(track.id));
  const searches = [];
  let current = track, previous = null, heardScratch = false;
  for (let i=0; i<events.length || Number.isFinite(previous?.resume);) {
    const emitted = Math.min(events[i]?.t ?? Infinity,previous?.resume ?? Infinity), first = i;
    // A second noise during a pivot waits for the first planted step. Keep
    // its original coordinates, and coalesce the pending burst into one turn.
    const t = Math.max(emitted, previous?.ready ?? 0);
    while (i < events.length && events[i].t <= t) i++;
    const resume = previous && previous.resume <= t;
    if (resume) previous.resume = Infinity;
    if (emitted < track.segs.at(-1).t0 || !presentAt(actor,emitted) || !presentAt(actor,t)) continue;
    const root = rootAt(current,t);
    const pending = events.slice(first,i).filter(e => !previous || t >= previous.until ||
      Math.hypot(e.point[0]-previous.point[0],e.point[1]-previous.point[1]) >= .7);
    const settled = previous && t >= previous.until;
    // A fresh audible cue wins a tie. Opening the door does not emit a noise
    // or update the remembered location of an actor who has moved away.
    const direct = context.secondary ? pending.filter(e=>!e.door) : pending;
    const event = heardAt(direct,root.x,root.z,space,track.id,settled ? 0 : undefined)
      ?? (resume ? {point:previous.point} : null)
      ?? (context.secondary && (!previous || settled) && heardAt(pending,root.x,root.z,space,track.id));
    if (!event) continue;
    const journey = event.door || track.spec.detour === false ? {} :
      soundJourney([root.x,root.z],event.point,space,t,paceMps("z_chase",track.dims));
    const planFor = route => approach(current,{...event,t},root,space,route);
    const plan = event.door ? scratchDestination(track,{...event,t},root,space,{tracks,rootAt,plan:planFor})
      : planFor(journey);
    if (event.door && !plan) continue;
    if (plan || journey.gate) {
      if (plan && plan[0].t0 >= (actor.hideAt ?? Infinity)) continue;
      const segs = interruptAt(current,root,t);
      current = rebuild(track.id,{...current.spec,segs:segs.concat(plan ?? [])});
      if (event.door) heardScratch = true;
    } else {
      // A fresh knock at the old spot or behind the same barrier needs no stride.
      if (!settled || Math.hypot(event.point[0]-previous.point[0],event.point[1]-previous.point[1]) >= .7) continue;
    }
    interruptSearch(searches,t);
    previous = remember(track,searches,event,t,plan,journey.gate,root.yaw,freeHands,space);
  }
  if (context.secondary && !heardScratch) return null;
  if (searches.length) current.searches = searches;
  return current;
}

export function stageSoundApproaches({scene,world,fx,tracks,position,rootAt,reserved,rebuild,cast}) {
  for (const c of scene.contacts ?? []) { reserved.add(c.by); reserved.add(c.on); }
  for (const group of scene.crowds ?? []) for (const h of group.handoffs ?? []) reserved.add(h.actor);
  for (const tr of tracks.values()) for (const s of tr.spec.segs) {
    if (s.to?.actor) reserved.add(s.to.actor);
    if (s.face?.actor) reserved.add(s.face.actor);
  }
  const listeners = [...tracks.values()].filter(tr => tr.zombie && available(tr,scene,reserved));
  if (!listeners.length) return;
  const events = soundEvents(scene,world,fx,position);
  if (!events.length) return;
  const space = extractObstacles(world ?? {});
  space.walls = space.solids.filter(s => s.wall);
  const context = {scene,space,rootAt,rebuild,cast,tracks};
  for (const tr of listeners) tracks.set(tr.id,respond(tr,events,context));
  if (!listeners.some(tr=>tr.spec.scratchRadius>0)) return;
  // Defer until contact IK has confirmed the strokes. Replan from the
  // original free tail, never from a track already extended by this pass.
  return install => {
    const scratches = scratchEvents(tracks,world);
    if (!scratches.length) return;
    const cues = events.concat(scratches).sort((a,b)=>a.t-b.t);
    for (const tr of listeners.sort((a,b)=>a.id<b.id ? -1 : a.id>b.id ? 1 : 0)) {
      const direct = tracks.get(tr.id);
      if (tr.spec.hearScratches === false || direct.searches?.some(c=>c.scratch)) continue;
      const next = respond(tr,cues,{...context,secondary:true});
      if (next) install(next);
    }
  };
}
