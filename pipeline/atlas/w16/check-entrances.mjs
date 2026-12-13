import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ATLAS_DIR } from '../lib.mjs';
import { createCity } from '../../../channel/h3/engine/city.js';

async function prepareCity(l) {
  const LIB = {};
  for (const id of new Set([...l.place.map((p) => p.m), 'bridge_kit']))
    LIB[id] = await import(pathToFileURL(path.join(ATLAS_DIR, 'kit/models', id + '.mjs')).href);
  const city = createCity({
    layout: l,
    kit: { LIB, palette: JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, 'kit/palette.json'), 'utf8')) },
    toonGrad: null,
    signs: false,
    horizon: null,
    landTrees: false,
    terrainShade: false,
    waterReflect: false,
  });
  city.prepare();
  assert.deepEqual(city.stats.missing, {});
  return city;
}

// A model's full bounds may include an awning beyond its W5 parcel. Compare
// the exact building indices omitted by H3, never just the number of omissions.
function missingBuildings(l, city) {
  const present = new Set(city.anchors.map((a) => a.placeIdx));
  return l.place.flatMap((p, i) => (!p.prop && !present.has(i) ? [i] : []));
}
export async function checkEntrances(l, baseline) {
  const city = await prepareCity(l);
  if (baseline) {
    const old = await prepareCity(baseline);
    const missing = missingBuildings(l, city),
      previous = missingBuildings(baseline, old);
    if (l.draft?.streetTypes) {
      // Narrower streets can restore buildings previously clipped. No new losses.
      assert.ok(city.stats.offStreet.place <= old.stats.offStreet.place);
      assert.deepEqual(
        missing.filter((i) => !previous.includes(i)),
        [],
      );
    } else {
      assert.equal(city.stats.offStreet.place, old.stats.offStreet.place);
      assert.deepEqual(missing, previous);
    }
  } else assert.equal(city.stats.offStreet.place, 0);
  const doors = city.anchors.filter((a) => a.name === 'entrance' && l.place[a.placeIdx]?.frontage);
  assert.equal(doors.length, l.trial.frontages);
  const blocked = [];
  for (const a of doors) {
    const p = l.place[a.placeIdx],
      t = (p.rot * Math.PI) / 180,
      c = Math.cos(t),
      s = Math.sin(t);
    check: for (let i = 0; i <= p.frontage.recess + 2.25; i += 0.125)
      for (const u of [-0.4, 0, 0.4]) {
        const hit = city.blocked(a.pos[0] + i * s + u * c, a.pos[2] + i * c - u * s, 0.3);
        if (hit) {
          blocked.push([p.lot, p.p.seed, hit.model, hit.id]);
          break check;
        }
      }
  }
  assert.deepEqual(blocked, []);
  return city;
}
