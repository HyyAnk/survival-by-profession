import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { createCity } from "../../channel/h3/engine/city.js";
import { generateDisasterPlacements, resolveDisaster, validateDisasterSpec } from "../../channel/h3/engine/city-disaster.js";

const line = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const streetProp = (piece, x, z) => ({ m: "street_kit", prop: true, at: [x, z], rot: 0, p: { piece } });
const layout = {
  city: "BEL", size_m: [1200, 620], mass: [],
  roads: line(7, i => ({ cls: "arterial", w: 16, walk: 2, line: [[-550, i * 50], [550, i * 50]] })),
  place: [
    ...line(50, i => streetProp("car", i * 12 - 280, -30)),
    ...line(120, i => streetProp("tree", i * 6 - 350, -52)),
    ...line(40, i => ({ m: "shopfront_walkup", p: { d: 10, w: 10 }, at: [i * 18 - 360, -80], rot: 0 })),
  ],
};
const streets = {
  junctions: line(18, i => {
    const p = [i * 35 - 310, -115];
    return { p, classes: ["arterial"], arms: [{ p, dir: [0, 1] }] };
  }),
  inRoad: () => false, onWalk: () => true,
};

function visit(day, spec = {}, options = {}) {
  const buildingDamage = new Map(layout.place.map((_, i) => [i, day >= 10 ? 3 : 1]));
  return generateDisasterPlacements({
    layout, streets, buildingDamage, disaster: resolveDisaster({ seed: 7, day, ...spec }), ...options,
  });
}

function assertPersists(early, late) {
  const members = new Map(late.items.map(p => [p.memberId, p]));
  assert.equal(members.size, late.items.length);
  assert.equal(new Set(late.items.map(p => p.idx)).size, late.items.length);
  const rank = { abandoned: 0, wrecked: 1, overturned: 2, burnt: 3 };
  for (const a of early.items) {
    assert.ok(a.eventId && a.memberId);
    const b = members.get(a.memberId);
    assert.ok(b, a.memberId);
    const snapshot = p => [p.eventId, p.idx, p.at, p.rot, p.m, p.p.variant, p.p.seed, p.p.pose];
    assert.deepEqual(snapshot(a), snapshot(b));
    if (a.p.state) assert.ok(rank[b.p.state] >= rank[a.p.state], a.memberId);
    else if (a.p.piece !== "corpse_slump") assert.equal(b.p.piece, a.p.piece);
  }
  for (const idx of early.skipIdx) assert.ok(late.skipIdx.has(idx));
}

test("street history survives direct seeks, rewinds, late damage and days 1 through 60", () => {
  const before = structuredClone(layout);
  const late = visit(60);
  assert.ok(late.stats.pileups && late.stats.replacedCars && late.stats.burntTrees && late.stats.checkpoints);
  assert.ok(late.items.some(p => p.p.piece === "rubble_mound"));
  assert.ok(late.items.some(p => p.p.piece === "fallen_pole"));
  let previous = visit(0);
  assert.deepEqual(previous.items, []);
  assert.equal(previous.skipIdx.size, 0);
  for (const day of [1, 2, 3, 4, 7, 10, 12, 15, 19, 30, 45, 60]) {
    const now = visit(day);
    assertPersists(previous, now);
    assert.equal(now.stats.vehicles + now.stats.debris + now.stats.remains, now.items.length);
    previous = now;
  }
  assert.deepEqual(late, previous);
  assert.deepEqual(visit(1), visit(1, { aging: false, traces: false, blackout: true }));
  assert.notDeepEqual(visit(1), visit(1, { seed: 8 }));
  assert.ok(visit(1).items.length < late.items.length);
  assert.deepEqual(layout, before);
});

test("stage origin and clear masks never reroll the next block or split a pileup", () => {
  const base = visit(12);
  assert.deepEqual(visit(12, {}, { origin: [390, 115] }), base);
  const car = base.items.find(p => p.p.state && p.eventId.includes(":pileup:"));
  const masked = visit(12, {}, { clear: [[...car.at, 8]] });
  assert.ok(!masked.items.some(p => p.eventId === car.eventId));
  assert.ok(masked.items.length > base.items.length / 2);
  const visible = new Set(masked.items.map(p => p.eventId));
  assert.deepEqual(masked.items, base.items.filter(p => visible.has(p.eventId)));
});

test("authored events start in story order, override clear, and do not change earlier sites", () => {
  const first = { kind: "evac", at: [0, -200], count: 6, startDay: 3 };
  const next = { kind: "burn", at: [85, -200], startDay: 12 };
  const hotspots = [next, first];
  const options = { origin: [10, 5], clear: [[10, -195, 25]] };
  const before = visit(2, { hotspots }, options);
  assert.deepEqual(before, visit(2, {}, options));
  const early = visit(3, { hotspots }, options);
  assert.deepEqual(early, visit(3, { hotspots: [first] }, options));
  assert.ok(early.items.some(p => p.eventId.includes(":story:evac:") && p.p.state));
  const late = visit(12, { hotspots }, options);
  assertPersists(early, late);
  assert.ok(late.items.some(p => p.p.state === "burnt" && p.at[0] === 95 && p.at[1] === -193.8));
  assert.deepEqual(hotspots.map(h => h.startDay), [12, 3]);
  assert.deepEqual(validateDisasterSpec({ hotspots }).errors, []);
  for (const startDay of [0, -1, null, 1.5, "2", Infinity]) {
    assert.match(validateDisasterSpec({ hotspots: [{ ...first, startDay }] }).errors.join(), /startDay/);
  }
});

test("manual decay, a dry layout, water and a bridge do not leak future members", () => {
  const early = visit(1, { decay: 0 });
  assertPersists(early, visit(1, { decay: 1 }));
  const flooded = { waterAt: () => ({ level: 3 }) };
  assert.equal(visit(12, {}, flooded).items.length, 0);
  assert.deepEqual(visit(12, {}, { ...flooded, onDeck: () => true }), visit(12));
  const off = visit(12, { density: { damage: 0, traffic: 0, debris: 0, bodies: 0 } });
  assert.equal(off.items.length, 0);
  assert.equal(off.skipIdx.size, 0);
});

test("city hands the same dated burn to the scene and FX at non-zero stage origin", () => {
  const palette = JSON.parse(fs.readFileSync(new URL("../../channel/atlas/kit/palette.json", import.meta.url)));
  const cityAt = day => createCity({
    layout: { city: "BEL", size_m: [240, 120], roads: [], lots: [], mass: [], place: [] },
    kit: { LIB: {}, palette }, signs: false, horizon: null, toonGrad: null,
    stage: { at: [20, -10], r0: 10, r1: 20 },
    disaster: { day, hotspots: [{ kind: "burn", at: [10, 15], startDay: 3 }] },
  });
  assert.deepEqual(cityAt(2).disasterFx.burns, []);
  const city = cityAt(3);
  const [{ x, z }] = city.disasterFx.burns;
  assert.deepEqual([x, z], [30, 5]);
  const items = [...city.tiles.values()].flatMap(t => t.items);
  assert.deepEqual(items.find(p => p.p.piece === "skid_scorch").at, [x, z]);
});

test("a new incident starts fresh even when the first visit is late in the story", () => {
  const event = { kind: "evac", at: [0, -200], count: 8 };
  const story = (day, startDay) => visit(day, { hotspots: [{ ...event, startDay }], decay: 1 })
    .items.filter(p => p.eventId.includes(":story:"));
  const first = story(1, 1);
  assert.ok(first.some(p => p.p.state));
  assert.deepEqual(story(30, 30), first);
  assert.deepEqual(story(41, 30), story(12, 1));
  assert.deepEqual(story(29, 30), []);
});
