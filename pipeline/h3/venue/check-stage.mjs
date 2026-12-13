import { clearReviewViews } from "./check-views.mjs";
import { previewVenue, environmentOptions } from "../../../channel/h3/engine/venue-environment.js";
import { roomPatch } from "./continuity.mjs";
import fs from "node:fs";
import path from "node:path";
import { hash32 } from "../../../channel/atlas/kit/kit.mjs";
import { ROOT, readJson, writeJson } from "../../lib/common.mjs";
import { buildSet } from "../compile/set.mjs";
import { dressStage, dressingApi } from "../compile/dressing.mjs";
import { makePlan, planLayout, shellFrom } from "../compile/building-plan.mjs";
import { resolveAtlasSite } from "../compile/templates.mjs";
import { resolveCityAnchor } from "../compile/city-anchor.mjs";
import { createCatalog, testSite } from "./catalog.mjs";
import { venues, catalog } from "./registry.mjs";

const atlas = createCatalog(catalog.units, readJson(path.join(ROOT, "channel/atlas/atlas.json")));

export async function checkTarget(id, requestedSite) {
  const unit = catalog.units.find(u => u.id === id);
  if (!unit) throw new Error("Unknown unit " + id);
  const venue = venues.resolve({ venueId: id });
  const category = venue.meta.types[0] || id;
  const sites = atlas.sitesOf(unit);
  if (requestedSite && !sites.includes(requestedSite) && !atlas.places.some(p => p.id === requestedSite && unit.types?.includes(p.type) && !unit.sites?.length))
    throw new Error("Unknown or incompatible atlas site " + requestedSite);
  for (const site of requestedSite ? [requestedSite] : sites) {
    const atlasSite = resolveAtlasSite({ site });
    if (!atlasSite.cityLayout) continue;
    const anchor = await resolveCityAnchor({ atlasSite, category });
    if (!anchor) continue;
    const shell = shellFrom(anchor, readJson(path.join(ROOT, "channel/atlas/build/layout", anchor.layout + ".json")), venue.program);
    if (shell) return { site, anchor, shell, category, source: "atlas", unit, venue };
  }
  if (venue.program.vessel && !venue.program.site) return {
    site:requestedSite || sites[0] || "test-"+id, shell:null, source:"vessel", category, unit, venue,
  };
  if (requestedSite) throw new Error("No built atlas entrance and shell for " + requestedSite + ". Build its city layout first.");
  const fallback = testSite(unit);
  return { site: fallback.id, shell: fallback.shell, source: "fixture", category, unit, venue };
}

export function checkPlan({ site, category, unit, shell }) {
  return makePlan({ site, category, seed: hash32(site + ":plan"), shell, venueId: unit.id });
}

function cameras(room, world) {
  const [a, b, c, d] = room.rect;
  const x = (a + c) / 2, z = (b + d) / 2;
  const sign = room.row === "back" ? 1 : -1;
  const dz = sign * ((d - b) / 2 - 0.5);
  const dx = Math.min((c - a) * 0.36, 6);
  const aim = [x, 1.1, z];
  const obstacles = dressingApi.footprints(world.prefabs).filter(o => o.y + o.h >= 1.2);
  const wide = side => {
    const camera = [x + side*dx, 1.75, z + side*dz];
    for (const t of [1,0.88,0.76,0.64,0.52]) {
      camera[0] = x + side*dx*t;
      camera[2] = z + side*dz*t;
      if (dressingApi.floorFree(camera[0], camera[2], 0.35, obstacles, [], [])) break;
    }
    return camera;
  };
  const detailX = x + Math.min(1.35, (c-a) * 0.17);
  return [
    [wide(-1), aim, 68],
    [wide(1), aim, 68],
    [[x + dx, 2.85, z - dz], [x, 0.6, z], 70],
    [[detailX, 1.6, z + dz - sign * Math.min(3, (d - b) * 0.65)], [detailX, 1.4, z + dz], 52],
  ].map(([pos, look, fov], i) => ({ t0: i * 2, t1: (i + 1) * 2, pos0: pos, pos1: pos, look0: look, look1: look, fov }));
}

function scaleSpot(world, room) {
  const [a, b, c, d] = room.rect;
  const feet = dressingApi.footprints(world.prefabs);
  if (room.kind === "cabin" && world.vessel?.kind === "aircraft") {
    const x = (a+c)/2, z = (b+d)/2;
    if (dressingApi.floorFree(x,z,0.32,feet.filter(f=>f.type !== "aircraft_cabin"),[],[])) return [x,z];
  }
  const points = [];
  const openings = world.storey?.voids.filter(v => v.room === room.id && v.floor) || [];
  const clearOfVoid = (x,z) => openings.every(({rect:[x0,z0,x1,z1]}) =>
    x < x0-0.37 || x > x1+0.37 || z < z0-0.37 || z > z1+0.37);
  for (let x = a + 0.65; x < c - 0.6; x += 0.45) for (let z = b + 0.65; z < d - 0.6; z += 0.45)
    if (clearOfVoid(x,z) && dressingApi.floorFree(x, z, 0.4, feet, [], [])) points.push([x, z]);
  const distance = ([x, z]) => Math.hypot(x - (a + c) / 2, z - (b + d) / 2);
  if (!points.length) throw new Error("No clear scale position in " + room.id);
  return points.sort((p, q) => distance(p) - distance(q))[0];
}

export function compileCheckStage(target, plan, room, state, dir, options = {}) {
  const env = environmentOptions({ ...options, state });
  const { site, anchor, venue } = target;
  const layout = planLayout(plan, { roomId: room.id });
  if (!layout) throw new Error("No plan layout for " + room.id);
  const { world, zones, disaster } = buildSet(layout, {
    name: room.id, site: anchor ? site : null, place: room.name, cityAnchor: anchor, seed: hash32(site + ":set"),
  });
  if (world.city) Object.assign(world.city, { terrainShade: false, far: false });
  const shots = cameras(room, world);
  const pos = scaleSpot(world, room);
  const cast = { actors: { you: { height: 1.83 / 1.834, shirt: "#b56139", trousers: "#293342", shoes: "#312820" } } };
  const scene = {
    title: room.id, duration: 8, camera: { fov: 62, shots }, audio: {},
    actors: { you: { motion: { start: { pos, yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }] } } },
  };
  fs.mkdirSync(dir, { recursive: true });
  world.venueId = venue.meta.id;
  const stateFile = path.join(dir, "appearance.json");
  writeJson(stateFile, roomPatch(venue,room,world,state));
  dressStage({ world, stateFile, roomFile: key => path.join(dir, "pools", key + ".json"), zones, disaster, fresh: true,
    views: shots.map(s => ({ pos: s.pos0, look: s.look0, fov: s.fov })), seed: hash32(site + ":rooms"), avoid: [[...pos, 0.5]],
  });
  const result = { world:previewVenue(world,env), cast, scene };
  scene.camera.shots = clearReviewViews(shots, result.world, room, pos);
  for (const [key, data] of Object.entries(result)) writeJson(path.join(dir, key + ".json"), data);
  return result;
}
