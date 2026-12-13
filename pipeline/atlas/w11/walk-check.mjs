import assert from 'node:assert/strict';
import { buildModel } from '../../../channel/atlas/kit/kit.mjs';
import * as shop from '../../../channel/atlas/kit/models/shopfront_walkup.mjs';
import * as tower from '../../../channel/atlas/kit/models/office_tower.mjs';
import * as midrise from '../../../channel/atlas/kit/models/office_midrise.mjs';
import { offsetPoint, station, widthAt, walkProfile } from '../../../channel/h3/engine/street-section.js';

// Depth occupied at pedestrian height. A café parasol is overhead.
const depth = {
  cafe_set: 0.4,
  planter: 0.35,
  bike_rack: 0.75,
  bench: 0.28,
  bin: 0.43,
  mailbox: 0.27,
  hydrant: 0.15,
  lamp: 0.2,
  bollards: 0.11,
  newsstand: 1.1,
  bus_stop: 0.85,
};

function checkStrip(layout, road, side, ground, index) {
  const q = road.section;
  const band = walkProfile(q.walk, side);
  const first = q.lanes === 6 ? 14 : 18;
  const inside = widthAt(road, 0).half + band.furniture;
  const outside = inside + band.clear;
  for (const dir of [-1, 1]) {
    for (let s = first; s <= q.plateau[dir < 0 ? 0 : 1]; s += 0.5) {
      for (const u of [inside + 0.05, (inside + outside) / 2, outside - 0.05]) {
        const p = offsetPoint(q, dir * s, side * u);
        assert.ok(ground.onWalk(...p) && index.onWalk(...p) && !index.inRoad(...p), 'broken path at ' + p);
      }
    }
    const cross = dir * ((q.lanes === 6 ? 7 : 10) + 7.6);
    const ramp = (d) => ground.walkHeight(...offsetPoint(q, cross, side * (widthAt(road, 0).half + d)));
    assert.ok(ramp(0.1) < 0.035 && ramp(0.1) < ramp(0.8) && ramp(0.8) < ramp(1.5));
  }
  for (const p of layout.place) {
    if (p.m !== 'street_kit') continue;
    const s = station(q, p.at);
    if (Math.abs(s) < first || s < -q.plateau[0] || s > q.plateau[1]) continue;
    const u = side * ((p.at[1] - q.origin[1]) * q.axis[0] - (p.at[0] - q.origin[0]) * q.axis[1]);
    if (u < inside - band.furniture || u > widthAt(road, 0, side).edge) continue;
    const radius = p.p.piece === 'tree' ? (p.treeGrate ? 0.56 : 0.82) : depth[p.p.piece];
    assert.ok(
      u + radius <= inside + 0.01 || u - radius >= outside - 0.01,
      'blocked strip ' + p.p.piece + ' at ' + p.at,
    );
    for (const [dx, dz] of [
      [0.6, 0],
      [-0.6, 0],
      [0, 0.6],
      [0, -0.6],
    ]) {
      assert.ok(!ground.inRoad(p.at[0] + dx, p.at[1] + dz), 'loader would drop ' + p.at);
    }
  }
}

export function verifyWalks(layout, ground, index) {
  for (const road of layout.roads.filter((r) => r.section)) {
    for (const side of [-1, 1]) checkStrip(layout, road, side, ground, index);
  }
  const r = layout.roads.find((r) => r.section?.lanes === 6);
  for (const [seed, mod] of [
    [8527, shop],
    [76689, shop],
    [84668, tower],
    [26066, midrise],
  ]) {
    const building = layout.place.find((p) => p.p.seed === seed && p.m === mod.meta.id);
    const door = buildModel(mod, { ...building.p, city: 'BEL' }).anchors.find((a) => a.name === 'entrance');
    const t = (building.rot * Math.PI) / 180;
    const [x, , z] = door.pos;
    const at = [building.at[0] + x * Math.cos(t) + z * Math.sin(t), building.at[1] + z * Math.cos(t) - x * Math.sin(t)];
    assert.ok(ground.onWalk(...at), 'unconnected entrance ' + seed);
    for (const p of layout.place.filter(
      (p) => p.m === 'street_kit' && Math.hypot(p.at[0] - at[0], p.at[1] - at[1]) < 5,
    )) {
      const half = p.p.piece === 'cafe_set' ? 2.1 : 1.1;
      assert.ok(
        Math.abs(station(r.section, p.at) - station(r.section, at)) > door.door[0] / 2 + half,
        'blocked door ' + seed + ' by ' + p.p.piece,
      );
    }
  }
}
