import assert from "node:assert/strict";
import test from "node:test";
import { resolveDisaster, validateDisasterSpec, generateDisasterPlacements } from "../../channel/h3/engine/city-disaster.js";
import { damageAt, damageHour, disruptionAt, disruptionHour } from "../../channel/h3/engine/city-disaster-clock.js";
import { createRegions } from "../../channel/h3/engine/city-disaster-regions.js";
import { damageHistory } from "../../channel/h3/engine/city-disaster-buildings.js";
import { trafficLanes, vehiclePose } from "../../channel/h3/engine/city-traffic.js";
import { planDisasterSites } from "../../channel/h3/engine/city-disaster-sites.js";
import { buildSet } from "./compile/set.mjs";

const at = (t, options = {}) => resolveDisaster({ day: 1 + Math.floor(t / 24), hour: t % 24, ...options });
const zoneLot = (x, zone) => ({ zone, poly: [[x,0],[x+140,0],[x+140,140],[x,140]] });
const road = { cls: "arterial", id: "artery", w: 16, walk: 2, line: [[-550,0],[550,0]] };
const layout = {
  city: "BEL", size_m: [1200, 600], mass: [], lots: [zoneLot(0, "downtown"), zoneLot(300, "residential")],
  roads: Array.from({ length: 8 }, (_, i) => ({ ...road, line: [[-550,-30*i],[550,-30*i]] })),
  place: Array.from({ length: 24 }, (_, i) => ({ m: "office_midrise", at: [-440+40*i,70], p: { seed: i }, rot: 0 })),
};

test("hour clock separates disruption, damage, natural ageing and the sky", () => {
  assert.equal(resolveDisaster({ day: 0, hour: 22 }), null);
  assert.equal(resolveDisaster({ day: 1 }).elapsedHours, 24 - 1/60);
  assert.equal(resolveDisaster({ day: .5 }).elapsedHours, 12);
  assert.equal(at(0).decay, 0);
  assert.equal(at(72).disruption, .8);
  assert.equal(at(72).damage, .59);
  assert.equal(at(72).weeds, 0);
  assert.ok(at(280).weeds > 0);
  for (const t of [0, .5, 3, 6, 12, 23.5, 24, 48, 72, 168, 288, 720]) {
    assert.equal(at(t).elapsedHours, t);
    assert.ok(Math.abs(damageHour(damageAt(t)) - t) < 1e-8);
    assert.ok(Math.abs(disruptionHour(disruptionAt(t)) - t) < 1e-8);
  }
  assert.equal(at(24, { decay: 0 }).damage, at(24).damage);
  assert.equal(at(24, { decay: 0 }).decay, 0);
});

test("outbreak timing and power follow neighbourhoods and respect explicit blackout controls", () => {
  const financial = [75,75], residential = [375,75];
  const early = createRegions(layout, at(6));
  assert.ok(early(financial).damage > 0);
  assert.equal(early(residential).damage, 0);
  assert.equal(early(financial), early([30,50]));
  assert.ok(createRegions(layout, at(72))(financial).disruption > .78);
  const outage = early(financial).outage;
  assert.equal(createRegions(layout, at(outage - .01))(financial).powered, true);
  assert.equal(createRegions(layout, at(outage + .01))(financial).powered, false);
  assert.equal(createRegions(layout, at(90, { blackout: false }))(financial).powered, true);
  assert.equal(createRegions(layout, at(2, { blackout: true }))(residential).powered, false);
  for (const [hour, mode] of [[0,false],[6,"partial"],[24,"partial"],[72,true]]) assert.equal(at(hour).blackout, mode);
});

test("authored incidents obey fractional hours, stable ordering and local event age", () => {
  const hotspots = [
    { kind: "burn", at: [0,70], startDay: 2, startHour: 1 },
    { kind: "evac", at: [0,180], startHour: 3.5 },
    { kind: "checkpoint", at: [90,180], startHour: 3.5 },
  ];
  const visit = t => at(t, { hotspots });
  assert.deepEqual(visit(3.499).hotspots, []);
  assert.deepEqual(visit(3.5).hotspots, hotspots.slice(1));
  assert.deepEqual(visit(25).hotspots, [hotspots[1],hotspots[2],hotspots[0]]);
  const burn = t => damageHistory(layout, visit(t), createRegions(layout, visit(t)), [0,0]).get(11);
  assert.ok(burn(25) >= 2);
  assert.equal(burn(28), 3);
  assert.deepEqual(validateDisasterSpec({ day: 1, hour: 3.5, hotspots }).errors, []);
  for (const value of [-1, 24, 30, NaN, Infinity, null, "6"]) {
    assert.match(validateDisasterSpec({ day: 1, hour: value }).errors.join(), /hour/);
    assert.match(validateDisasterSpec({ hotspots: [{ ...hotspots[0], startHour: value }] }).errors.join(), /startHour/);
  }
  assert.match(validateDisasterSpec({ day: 1.5, hour: 2 }).errors.join(), /integer day/);
});

test("new events join the same history through midnight and across reverse seeks", () => {
  function snapshot(t) {
    const disaster = at(t), regionAt = createRegions(layout, disaster);
    const buildingDamage = damageHistory(layout, disaster, regionAt, [0,0]);
    const { items } = generateDisasterPlacements({ layout, disaster, regionAt, buildingDamage });
    return { buildingDamage, members: new Map(items.map(p => [p.memberId, [p.m, p.p.variant, p.at, p.rot, p.idx]])) };
  }
  const late = snapshot(288);
  let old = snapshot(0);
  assert.equal(old.members.size, 0);
  assert.equal(old.buildingDamage.size, 0);
  for (const t of [3,6,12,23.99,24,36,72,168,288]) {
    const now = snapshot(t);
    for (const [key, identity] of old.members) assert.deepEqual(now.members.get(key), identity);
    for (const [index, level] of old.buildingDamage) assert.ok(now.buildingDamage.get(index) >= level);
    old = now;
  }
  assert.deepEqual(old, late);
  assert.ok(snapshot(6).members.size < snapshot(24).members.size);
  assert.ok(snapshot(72).members.size < late.members.size);
});

test("moving traffic thins before closing and cannot pass through a wreck", () => {
  const lanes = t => trafficLanes([road], at(t));
  assert.ok(lanes(0)[0].count > lanes(6)[0].count && lanes(6)[0].speed > lanes(24)[0].speed);
  assert.deepEqual(lanes(36), []);
  const open = trafficLanes([road], at(3), [], () => true, [{ solid: true, at: [0,0] }]);
  assert.equal(open.length, 2);
  for (const lane of open) for (let t = 0; t < 90; ++t) assert.ok(Math.abs(vehiclePose(lane,0,t).x) >= 12);
});

test("compiled scenes keep a world seed across set changes and pass the scene hour", () => {
  const room = { category: "metro_station", outdoor: false, doors: [], marks: [],
    zones: [{ id: "hall", kind: "corridor", size: [9,7], at: [0,0] }] };
  const scene = (seed, opts) => buildSet(room, { seed, day: 2, hour: 6.5, ...opts }).disaster;
  assert.equal(scene(97).elapsedHours, 30.5);
  assert.deepEqual(scene(97), scene(18));
  assert.equal(scene(18, { disasterSeed: 0 }).seed, 0);
});

test("a future wreck replaces its original parked car exactly once, with no gap", () => {
  const parking = { city: "BEL", roads: [], size_m: [900,200], place: Array.from({ length: 60 }, (_, i) =>
    ({ m: "street_kit", prop: true, p: { piece: "car" }, at: [i * 12 - 360, -25], rot: 0 })) };
  const { events } = planDisasterSites({ layout: parking, disaster: at(720) });
  assert.ok(events.length > 10);
  for (const t of [0,3,6,12,24,36,48,72,120,720]) {
    const { skipIdx, items } = generateDisasterPlacements({ layout: parking, disaster: at(t) });
    const visible = new Set(items.map(p => p.eventId));
    for (const event of events) assert.equal(skipIdx.has(event.replaces), visible.has(event.id));
  }
});
