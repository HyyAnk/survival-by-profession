import { digest, hash, readEntry, publish } from "./store.mjs";
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../../lib/common.mjs";
import { resolveFilmLook } from "../../../channel/h3/engine/film-look.js";
import { connected, prepareGeometry, roomInputs } from "./geometry.mjs";

// Bump when the patch representation, clipping policy or dependency radius changes.
const VERSION = 1;
function textureLookup(world, dir, files) {
  return name => {
    const raw = world.textures?.[name];
    const spec = typeof raw === "string" ? { file: raw } : raw;
    if (!spec?.file || !dir) return spec;
    const file = path.resolve(dir, spec.file);
    const relative = path.relative(dir, file);
    if (relative.startsWith("..") || path.isAbsolute(relative)) throw new Error("Texture outside staged textures");
    if (!files.has(file)) files.set(file, digest(fs.readFileSync(file)));
    return { ...spec, digest: files.get(file) };
  };
}

function loadRoom(dir, room, local, neighbors) {
  const signature = local.get(room.id);
  const key = hash([signature, neighbors.map(id => local.get(id))]);
  const file = path.join(dir, key + ".json");
  const { status, value: geometry } = readEntry(file, key, VERSION, "geometry", g => Array.isArray(g?.faces));
  if (geometry) return { id: room.id, key, signature, neighbors, status, geometry };
  const prepared = prepareGeometry(JSON.parse(JSON.stringify(room)));
  publish(file, key, VERSION, "geometry", prepared);
  return { id: room.id, key, signature, neighbors, status, geometry: prepared };
}

function locationOf(world) {
  const { giLocation, campus, storey, city } = world;
  return {
    world: giLocation?.world ?? "W01",
    site: giLocation?.site ?? campus?.lot ?? world.site ?? world.name ?? "anonymous",
    venue: world.venueId, level: storey?.level, elevation: storey?.elevation,
    layout: city?.layout, origin: city?.origin, yaw: city?.yaw,
  };
}

const failure = error => ({ status: "fallback", reason: error.code ?? error.message });

// Geometry is intentionally independent of time, direct lighting and render
// state. Only immediate open neighbours contribute, never a recursive hash.
export function prepareGiRooms(world, { cacheDir = path.join(ROOT, "scratchpad", "h3-gi"), textureDir, files = new Map() } = {}) {
  const film = resolveFilmLook(world);
  if (!film || film.outdoor || !world.prefabs?.length || !world.rooms) return [];
  try {
    const location = locationOf(world);
    const dir = path.join(cacheDir, "v" + VERSION, hash(location).slice(0, 16));
    const rooms = roomInputs(world, textureLookup(world, textureDir, files));
    const local = new Map(rooms.map(room => [room.id, hash([VERSION, location, room])]));
    return rooms.map(room => {
      const neighbors = rooms.filter(other => other !== room && connected(room, other)).map(other => other.id);
      try {
        return loadRoom(dir, room, local, neighbors);
      } catch (error) {
        return { id: room.id, ...failure(error) };
      }
    });
  } catch (error) {
    return [failure(error)];
  }
}
