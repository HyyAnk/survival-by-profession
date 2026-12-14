import fs from 'node:fs';
import path from 'node:path';
import { ATLAS_DIR } from '../lib.mjs';
import { createCity } from '../../../channel/h3/engine/city.js';
import { samples } from './survey.mjs';

export async function loadCity(l, options = {}) {
  const LIB = {};
  for (const id of new Set([...l.place.map((p) => p.m), 'bridge_kit']))
    LIB[id] = await import('../../../channel/atlas/kit/models/' + id + '.mjs');
  const palette = JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, 'kit/palette.json'), 'utf8'));
  return createCity({
    layout: l,
    kit: { LIB, palette },
    toonGrad: null,
    signs: false,
    horizon: null,
    landTrees: false,
    terrainShade: false,
    waterReflect: false,
    ...options,
  });
}
export function trace(city, line) {
  let prev,
    maxGrade = 0,
    worst = null,
    missing = 0,
    count = 0;
  const obstacles = new Map();
  for (const [x, z] of samples(line)) {
    const y = city.surfaceAt(x, z),
      w = city.waterAt(x, z);
    if (!Number.isFinite(y)) throw Error('Invalid surface ' + [x, z]);
    if (w && y < w.level) missing++;
    if (prev) {
      const d = Math.hypot(x - prev.x, z - prev.z);
      const grade = Math.abs(y - prev.y) / d;
      if (grade > maxGrade) {
        maxGrade = grade;
        worst = [x, z];
      }
    }
    const hit = city.blocked(x, z, 0.3);
    if (hit && !obstacles.has(hit.id))
      obstacles.set(hit.id, { id: hit.id, kind: hit.kind, at: [x, z], y, top: hit.y0 + hit.h });
    prev = { x, z, y };
    count++;
  }
  return { count, maxGrade, worst, missing, obstacles: [...obstacles.values()] };
}
export function approach(l, c) {
  const { road, join } = l.bridgeApproach,
    r = l.roads.find((r) => r.id === road);
  const line = [...r.line.slice(-7), join, [join[0], join[1] + 244]];
  return {
    ...trace(c, line),
    joint: Math.abs(c.surfaceAt(join[0], join[1] + 0.01) - c.surfaceAt(join[0], join[1] - 0.01)),
  };
}
