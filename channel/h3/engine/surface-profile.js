// Positions are in the local stage, in metres. Keep fixed sources independent
// of the shot, the number of props visible and the random stream used for decor.
import { isDoor } from "./venue-route.js";

const wetRoom = /(^|[_ -])(bath(room)?s?|washrooms?|restrooms?|toilets?|wc|showers?|wash|locker(s|_room)?|laundry|pool|decon)([_ -]|$)/i;
const busyRoom = /(^|[_ -])(hall|lobby|corridor|stair|entrance|reception)([_ -]|$)/i;
const plumbing = new Set(["toilet", "basin", "sink", "shower", "bathtub", "washer", "drain"]);
const clamp = x => Math.max(0, Math.min(1, x));
const finite = x => Number.isFinite(x) ? x : 0;

export function surfaceClock(world) {
  const state = world.surfaceState;
  const day = Math.max(0, finite(state?.day));
  // Distressed gallery previews use day zero. A positive story day takes precedence.
  const condition = { abandoned: 0.70, looted: 0.36, overrun: 0.58, barricaded: 0.12 };
  const preview = Object.hasOwn(condition, world.venueEnvironment?.state) ? condition[world.venueEnvironment.state] : 0;
  const decay = state?.disabled ? 0 : day > 0 ? clamp(finite(state?.decay)) : preview;
  const moisture = day > 0 ? Math.sqrt(clamp((day - 2) / 45)) : preview;
  const seed = finite(state?.seed) >>> 0;
  return { wear: decay, damp: decay * moisture, phase: [(seed & 65535) / 8192, (seed >>> 16) / 8192] };
}

function roomsFor(world) {
  return Object.entries(world.rooms ?? {}).flatMap(([id, room]) => {
    if (!room.box || room.outdoor) return [];
    const [[x, y, z], [X, , Z]] = room.box;
    const kind = id + " " + (world.surfaceState?.kinds?.[id] ?? "");
    const fixtures = (world.components ?? []).filter(c => c.room === id && plumbing.has(c.kind) && c.at);
    const ceramic = wetRoom.test(kind) || fixtures.some(c => c.kind === "toilet" || c.kind === "shower");
    const humidity = ceramic ? 1 : /kitchen|garage|basement/i.test(kind) || fixtures.length ? 0.68 : 0.3;
    return [{ id, x, y, z, X, Z, fixtures, ceramic, humidity, busy: busyRoom.test(kind) }];
  });
}

function near(room, pos, pad = 0.25) {
  return pos[0] >= room.x - pad && pos[0] <= room.X + pad && pos[2] >= room.z - pad && pos[2] <= room.Z + pad;
}

// Both faces of a shared partition can have different finishes. Test a point
// slightly inside the room, not the partition centre, and keep both profiles.
function atWall(rooms, p, axis, sign) {
  const point = [...p.pos];
  point[axis] += sign * (p.size[axis] * 0.5 + 0.03);
  return rooms.find(r => near(r, point, 0));
}

function profile(room) {
  return room ? [room.ceramic ? 1 : 0, room.humidity, room.busy ? 1 : 0, room.y] : [0, 0.3, 0, 0];
}

function sources(room, entries) {
  const center = [(room.x + room.X) / 2, (room.z + room.Z) / 2];
  const dist = a => (a[0] - center[0]) ** 2 + (a[1] - center[1]) ** 2;
  return entries.sort((a, b) => dist(a) - dist(b) || a[0] - b[0] || a[1] - b[1]).slice(0, 4);
}

export function surfaceProfiles(world) {
  const rooms = roomsFor(world);
  const openings = world.prefabs.filter(p => p.pos && (isDoor(p) || p.type === "window_frame"));
  // Interior glazing or an opening shared with another room admits no outdoor rain.
  const exposed = openings.filter(o => o.type === "window_frame" && o.glass === false &&
    rooms.filter(room => near(room, o.pos)).length === 1);
  return p => {
    if (!p.pos || !p.size || !p.tex || p.unlit) return null;
    if (p.type === "floor_plane") {
      const room = rooms.find(r => p.id === "floor_" + r.id) ?? rooms.find(r => near(r, p.pos, 0));
      if (!room || !["concreteFloor", "linoleum", "woodFloor"].includes(p.tex)) return null;
      const points = openings.filter(o => near(room, o.pos));
      const doors = points.filter(isDoor).map(o => [o.pos[0], o.pos[2], o.width ?? 1, 1]);
      const water = room.fixtures.map(c => [c.at[0], c.at[2], 1, 1]);
      const rain = exposed.filter(o => near(room, o.pos)).map(o => [o.pos[0], o.pos[2], 1.4, 1]);
      return { kind: "floor", finish: p.tex, face: profile(room), limits: [room.x, room.z, room.X, room.Z],
        marks: sources(room, doors), water: sources(room, water), rain: sources(room, rain) };
    }
    if (p.type !== "wall_box" || !["plaster", "concreteWall", "brickWall", "woodPanel"].includes(p.tex)) return null;
    const axis = p.size[0] >= p.size[2] ? 2 : 0;
    const a = atWall(rooms, p, axis, 1), b = atWall(rooms, p, axis, -1);
    if (!a && !b) return null;
    const sills = openings.filter(o => o.type === "window_frame" &&
      (o.on ? o.on === p.id : Math.abs(o.pos[axis] - p.pos[axis]) < 0.18));
    return { kind: "wall", finish: p.tex, face: profile(a), back: profile(b),
      marks: sources(a ?? b, sills.map(o => [o.pos[0], o.pos[2], (o.width ?? 1.6) / 2,
        o.pos[1] - (o.height ?? 1.25) / 2])) };
  };
}
