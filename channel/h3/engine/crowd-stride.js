import { plantCrowdFeet } from "./zombie-footing.js";
import { CS_CHASE, CS_SHAMBLE } from "./crowd-sim.js";

// In steady locomotion the legs depend only on phase. Share support solves,
// never the upper body, gaze, gestures, blend frames or special actions.
export function createStrideSampler(evaluate) {
  const steps = 128, tables = new Map();
  const keys = ["pelvisY", "ankleL", "ankleR", "ankleRollL", "ankleRollR"];
  return function support(pose, ev) {
    if (ev.state !== CS_CHASE && ev.state !== CS_SHAMBLE) return plantCrowdFeet(pose);
    let table = tables.get(ev.state);
    if (!table) {
      table = Array.from({ length: steps }, (_, i) =>
        plantCrowdFeet(evaluate({state:ev.state, phase:i/steps}, {seed:.5}, 0)));
      tables.set(ev.state, table);
    }
    const x = (ev.phase - Math.floor(ev.phase)) * steps, i = Math.floor(x);
    const a = table[i], b = table[(i+1)%steps];
    for (const key of keys) pose[key] = a[key] + (b[key] - a[key]) * (x - i);
    return pose;
  };
}
