// Live contact sheets for the animation dashboard. Each marker seeks to an individual performance.
import { SWIMMING_CLIPS } from "../../channel/h3/engine/clips/swimming.js";
import { CABIN_CLIPS, CONTEXT_CLIPS } from "../../channel/h3/engine/clips/performances.js";
import { AIRBORNE_CLIPS } from "../../channel/h3/engine/clips/airborne.js";

function schedule(clips) {
  let elapsed = 0;
  const cues = clips.map(({ name, dur }) => {
    const t0 = elapsed;
    elapsed += dur + 0.42;
    return { t0, t1: t0 + dur, clip: name };
  });
  return { cues, elapsed };
}
function inspect(title, actor, duration, prefabs, pos, look, vehicles = []) {
  const cameras = [{ t0: 0, t1: duration, pos0: pos, pos1: pos, look0: look, look1: look, fov: 42 }];
  return { title, duration, actors: { you: { motion: { start: { pos: [0, 0], yaw: 0 }, ...actor } } }, cameras, vehicles, prefabs };
}
function seated(clips, seat, floor, bike) {
  const { cues, elapsed } = schedule(clips);
  const model = bike ? { id: "motorbike", variant: "cruiser" } : { id: "car", variant: "sedan" };
  const vehicle = "review";
  const car = { id: vehicle, model, path: [{ t: 0, pos: [0, 0] }, { t: elapsed, pos: [0, 0] }] };
  const driver = seat === "seat_driver";
  const clip = bike ? "bike_ride" : driver ? "sit_drive" : "sit_ride";
  const window = { t0: 0, t1: elapsed, fade: 0, fadeOut: 0 };
  const reach = [];
  if (driver) for (const side of ["L", "R"]) {
    const suffix = side.toLowerCase();
    reach.push({ ...window, limb: "hand" + side, target: { vehicle, point: (bike ? "grip_bar_" : "wheel_") + suffix }, hand: "grip" });
    if (bike) reach.push({ ...window, limb: "foot" + side, target: { vehicle, point: "foot_" + suffix } });
  }
  const motion = { segs: [{ t0: 0, clip }], actions: cues, reach, ride: [{ ...window, vehicle, seat,
    ...(bike ? { point: "pelvis", offset: [0, 0.05, 0.05] } : {}) }] };
  const stage = inspect("Review · " + clip, motion, elapsed, [floor], [2.4, 1.67, 2.6], [0, 1, 0], [car]);
  if (!bike) stage.cameras = [{ t0: 0, t1: elapsed, fov: 78, beat: "Inspect hand and head motion",
    frame: { vehicle, rig: "dash", offset: [driver ? -0.1 : 0.1, 0, 0.08],
      lookAt: driver ? "driver" : "passenger", aimOffset: [0, -0.12, 0] } }];
  return stage;
}
export function reviewStages({ floor, pool }) {
  const swim = schedule(SWIMMING_CLIPS), air = schedule(AIRBORNE_CLIPS), context = schedule(CONTEXT_CLIPS);
  return {
    strokes: () => inspect("Review · strokes", { segs: swim.cues.map(({ t0, clip }) =>
      ({ t0, clip, treadmill: true, water: 0, fade: clip === "swim_tread" ? 0.92 : 0.35 })) }, swim.elapsed, [pool], [2.95, 0.9, 2.1], [0, -0.35, 0]),
    gestures: () => inspect("Review · gestures", { segs: [{ t0: 0, clip: "idle_alert" }], actions: context.cues },
      context.elapsed, [floor], [1.55, 1.48, 2.8], [0, 1.08, 0]),
    poses: () => inspect("Review · airborne poses", { segs: air.cues.map(({ t0, clip }) => ({ t0, clip, fade: 0.21 })) },
      air.elapsed, [floor], [2, 1.36, 2.66], [0, 0.94, 0]),
    driver: () => seated(CABIN_CLIPS.filter(c => c.name.startsWith("drive_")), "seat_driver", floor, false),
    passenger: () => seated(CABIN_CLIPS.filter(c => c.name.startsWith("ride_")), "seat_front", floor, false),
    bike: () => seated(CABIN_CLIPS.filter(c => c.name.startsWith("bike_")), "seat_driver", floor, true),
  };
}
