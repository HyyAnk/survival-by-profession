import assert from 'node:assert/strict';
import test from 'node:test';
import { place, route } from '../atlas-route.mjs';
import { loadAtlas } from '../lib.mjs';
import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
import { reconcile } from './services.mjs';
import { bases, protections } from '../draft/build.mjs';
import { read } from '../draft/publish.mjs';
import { correctNorth } from './geography.mjs';
test('City endpoints use generated courthouses', () => {
  for (const [city, id] of [
    ['KES', 'KES-HFR-1053'],
    ['THW', 'THW-MHB-0705'],
  ]) {
    assert.deepEqual(place(city).at, place(id).at);
    assert.equal(route('BEL', city).km, route('BEL', id).km);
  }
});
test('Reservoir feeds a lower river, crown stays dry, transfer station and landing are on land', () => {
  const w = correctNorth(structuredClone(loadAtlas()));
  const t = createTerrain(w.terrain);
  assert.equal(t.waterAt(47, 19.44)?.kind, 'lake');
  assert.ok(t.heightAt(47, 19.44) < t.lakes[0].level);
  assert.equal(t.waterAt(47, 19.6), null);
  assert.ok(t.heightAt(47, 19.6) > t.lakes[0].level);
  assert.ok(t.lakes[0].level > t.rivers[0].levels[0]);
  assert.equal(t.waterAt(...w.pois.find((p) => p.id === 'P22').at), null);
  assert.equal(w.cities.find((c) => c.id === 'ALD').metro[1].stations[1][0], 'Corrin Foothill Transfer');
  assert.notEqual(loadAtlas().terrain.lakes[0].pool_m, 181);
});
test('W19 has resolved uses, separated forecourts and matching frames', () => {
  const source = new Map(read('.', 'lots').lots.map((p) => [p.id, p])),
    locked = protections(loadAtlas());
  for (const base of bases) {
    const before = read('layout', base),
      l = structuredClone(before);
    reconcile(l, source, locked);
    assert.ok(l.lots.every((p) => typeof p.what === 'string'));
    assert.deepEqual(l.frame, before.frame);
    assert.deepEqual(
      l.place.map((p) => p.at),
      before.place.map((p) => p.at),
    );
    const gas = l.place.filter((p) => p.m === 'gas_station');
    if (base.startsWith('BEL_old')) assert.ok(gas.length >= 2);
    assert.equal(gas.length, new Set(gas.map((p) => p.lot)).size);
    for (const [i, p] of gas.entries())
      for (const q of gas.slice(i + 1)) assert.ok(Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1]) >= 420);
  }
});
