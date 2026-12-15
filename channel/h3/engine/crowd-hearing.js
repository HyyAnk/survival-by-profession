import { clearSight, heardAt } from "./zombie-hearing.js";
import { bearingAt, fixedRoute } from "./zombie-acting.js";
import { interruptSearch, searchAt, searchCue, withSearch } from "./zombie-search.js";
import { soundJourney } from "./zombie-door.js";
import { passageStart } from "./motion-doors.js";

function resetAttention(state, t) {
  if (state.stirCue) (state.previousCues ??= []).push(state.stirCue);
  if (state.search) interruptSearch(state.searches,t);
  state.stirCue = state.stirAt = state.sound = state.search = state.lastStep = null;
  state.gate = state.soundBends = null;
}

function pursue(member,state,point,space,t) {
  resetAttention(state,t);
  state.sound = point;
  if (point && member.crowdSpec.detour !== false) {
    const journey = soundJourney([state.x,state.z],point,space,t,member.chaseSpeed);
    state.soundBends = journey.bends;
    state.gate = journey.gate;
    // A scripted pressure break still needs physical contact with the leaf.
    const door = state.gate?.door;
    if (door?.breakThreshold != null) state.gate.point = [door.cx,door.cz];
  }
  return state.gate?.point ?? point;
}

// A blocked listener can investigate at the barrier. Measure actual displacement,
// so a detour through an opening doesn't time out while moving away from the sound.
function investigate(member, state, t) {
  if (!state.sound || (!state.gate && member.crowdSpec.search === false)) return state.sound;
  const { x,z,lastStep } = state;
  const sound = state.gate?.point ?? state.sound;
  if (!state.search) {
    if (!lastStep || Math.hypot(x-lastStep.x,z-lastStep.z) > .16) state.lastStep = {x,z,t};
    if (Math.hypot(sound[0]-x,sound[1]-z) > .46 && t-state.lastStep.t < 1.6) return sound;
    state.search = searchCue(t,member.seed,state.gate,state.yaw);
    if (member.crowdSpec.search !== false) (state.searches ??= []).push(state.search);
  }
  return [x,z];
}

// Only the simulation writes this state. Keep completed cues for random-access playback.
export function listen(member, state, t, sounds, space, route, livingTarget) {
  const spec = member.crowdSpec;
  if (member.living || spec.stir === false || spec.hearing === false || fixedRoute(member) ||
      (!sounds.length && !state.sound && !state.pendingSound)) return null;
  if (state.search && t >= state.search.end) resetAttention(state,t);
  const {x,z} = state;
  const visible = livingTarget && route && Math.hypot(route[0]-x,route[1]-z) <= (spec.noticeR ?? 18)
    && clearSight(x,z,route,space,t);
  // A new sound at the listener's feet can reopen an expired investigation.
  const nearby = !state.sound && state.searches?.length;
  let heard = visible ? null : heardAt(sounds, x, z, space, null, nearby ? 0 : undefined);
  if (visible) state.pendingSound = null;
  else if (state.sound && state.stirAt != null && t < state.stirAt + .4) {
    if (heard && Math.hypot(heard.point[0]-state.sound[0],heard.point[1]-state.sound[1]) >= .7)
      state.pendingSound = heard;
    return state.gate?.point ?? state.sound;
  } else if (state.pendingSound) {
    heard ??= state.pendingSound;
    state.pendingSound = null;
  }
  if (visible && !state.sound) return null;
  // Repeated knocks at one spot must not restart the turn or stall a pursuit.
  const repeat = heard && state.sound && Math.hypot(heard.point[0]-state.sound[0],heard.point[1]-state.sound[1]) < .7;
  if (visible || (heard && !repeat)) return pursue(member,state,heard?.point ?? null,space,t);
  const gate = state.gate;
  if (gate && (state.search || gate.door.breakThreshold != null) && passageStart(gate.door,t,gate.hold) != null)
    return pursue(member,state,state.sound,space,t);
  return investigate(member,state,t);
}

export function attentionAt(state, t, yaw) {
  const cue = state.stirCue && state.stirCue.start <= t
    ? state.stirCue : state.previousCues?.findLast(c => c.start <= t);
  return withSearch(bearingAt(cue,t,yaw),searchAt(state.searches,t));
}
