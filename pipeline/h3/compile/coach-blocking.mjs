// The editorial package remains immutable. Physical positions belong to the local cut.
export function stagingFor(ep, plan) {
  if (!plan) return {};
  if (!ep.bridge?.sha256 || ep.bridge.sha256 !== plan.bridge || !Array.isArray(plan.scenes))
    throw new Error("staging.json needs the matching locked bridge and an ordered scene list");
  const entries = new Map();
  for (const item of plan.scenes) {
    const bar = ep.lines.find((l) => l.kind === "bar" && l.id === item.bar);
    if (!bar || entries.has(bar.scene)) throw new Error("Unknown or duplicate staging bar " + item.bar);
    if (item.exterior != null && typeof item.exterior !== "boolean")
      throw new Error("Invalid exterior flag at " + item.bar);
    if (item.clearRoadside != null && (typeof item.clearRoadside !== "boolean" || !item.exterior))
      throw new Error("Roadside clearance needs exterior at " + item.bar);
    if (item.pavement != null && (typeof item.pavement !== "boolean" || !item.exterior))
      throw new Error("Pavement needs exterior at " + item.bar);
    if (item.sounds != null && !Array.isArray(item.sounds)) throw new Error("Invalid sound list at " + item.bar);
    if (item.coaches != null && !Array.isArray(item.coaches)) throw new Error("Invalid coach list at " + item.bar);
    if (item.background != null && !Array.isArray(item.background))
      throw new Error("Invalid background at " + item.bar);
    if (item.camera != null && !Array.isArray(item.camera)) throw new Error("Invalid camera list at " + item.bar);
    entries.set(bar.scene, item);
  }
  return Object.fromEntries(entries);
}

// Reframe an existing cut before the camera gate. Never shift its time or
// silently transfer a correction to a different shot after a voice retake.
export function reframeCuts(scene, corrections = []) {
  const used = new Set();
  for (const { at, on, from, size, height } of corrections) {
    const shot = scene.camera.shots.find((s) => s.t0 === at);
    const subjects = Array.isArray(on) ? on : [on];
    if (!shot || used.has(at) || !Number.isFinite(at)) throw new Error("Unknown or duplicate camera cut " + at);
    if (!subjects.length || subjects.some((id) => typeof id !== "string" || !Object.hasOwn(scene.actors, id)))
      throw new Error("Unknown camera subject at " + at);
    if (![from, size, height].every(Number.isFinite) || size <= 0 || height <= 0)
      throw new Error("Invalid framing at " + at);
    used.add(at);
    shot.frame = { on, from, size, height };
    shot.subjects = [...subjects];
    shot.follow = "still";
    if (shot.intent === "vehicle") shot.intent = "observe";
    delete shot.move;
  }
}

export function coachPath(keys, lines, duration) {
  if (!Array.isArray(keys) || !keys.length) throw new Error("A coach needs a position");
  let last = -1;
  return keys.map(({ pos, at, stop }, i) => {
    const t = at === "end" ? duration : at == null ? 0 : lines.find((l) => l.id === at)?.a;
    if (!Number.isFinite(t) || (i === 0 && t !== 0) || t <= last || t > duration)
      throw new Error("Invalid or out-of-order coach cue " + at);
    if (!Array.isArray(pos) || pos.length !== 2 || !pos.every(Number.isFinite))
      throw new Error("Expected coach [x,z]");
    last = t;
    return { t, pos, ...(stop ? { stop: true } : {}) };
  });
}

// A local street can stand in for an open crossing. Remove only the auto
// street dressing, consistently across views. Never prune an Atlas set.
export function clearRoadside(world) {
  if (world.city || !world.prefabs.some((p) => p.id === "street_asphalt"))
    throw new Error("Roadside clearance requires a local street");
  world.prefabs = world.prefabs.filter((p) => !/^(?:st_(?:trunk|leaf)|lamp_(?:pole|arm|glow))_-?\d+$/.test(p.id));
}

// Extend only the ground plane of a local street. Moving layout bounds would
// also move the actors, lights and kerbs after the director placed the vehicles.
export function fitCoachGround(world, coaches) {
  if (world.city || !coaches?.length) return;
  const ground = world.prefabs.find((p) => p.id === "street_asphalt" && p.type === "floor_plane");
  if (!ground) return;
  const points = coaches.flatMap((coach) => coach.path);
  for (const axis of [0, 1]) {
    const center = ground.pos[axis * 2];
    const half = ground.size[axis] / 2;
    // A turning 12 m coach needs its half diagonal plus clearance on either side.
    const lo = Math.min(center - half, ...points.map(({ pos }) => pos[axis] - 7));
    const hi = Math.max(center + half, ...points.map(({ pos }) => pos[axis] + 7));
    ground.pos[axis * 2] = (hi + lo) / 2;
    ground.size[axis] = hi - lo;
  }
}

export async function blockCoaches({ coaches, L, D, people, tr, at, prepare, point, onVehicles }) {
  const vehicles = coaches.map(({ path, yaw = 0, lights = false }, i) => {
    if (!Number.isFinite(yaw) || typeof lights !== "boolean") throw new Error("Invalid coach heading or lights");
    return {
      id: "bus" + (i + 1),
      model: { id: "bus", variant: "coach", state: "clean" },
      yaw,
      lights,
      ease: "smooth",
      path: coachPath(path, L, D),
    };
  });
  const riders = new Map();
  if (vehicles.length) await prepare(vehicles);
  onVehicles(vehicles);
  for (const [i, { driver }] of coaches.entries()) {
    if (!driver) continue;
    const person = people.find((p) => p.id === driver && !p.zombie);
    if (!person || riders.has(driver)) throw new Error("Unknown or duplicate coach driver " + driver);
    const bus = vehicles[i];
    const seat = point(bus, "seat_driver", 0);
    if (!seat) throw new Error("Missing driver seat on " + bus.id);
    person.pos = [seat.x, seat.z];
    person.yaw = bus.yaw;
    at.set(driver, [...person.pos]);
    const motion = tr.get(driver);
    const ride = { t0: 0, t1: D + 1, vehicle: bus.id, seat: "seat_driver", sway: 1 };
    motion.ride = [ride];
    motion.segs = [{ t0: 0, clip: "sit_drive" }];
    riders.set(driver, [ride]);
  }
  return { vehicles, riders, primaryId: vehicles[0]?.id, brakeTimes: [], stalledIds: [], fx: [], roadLine: null };
}
