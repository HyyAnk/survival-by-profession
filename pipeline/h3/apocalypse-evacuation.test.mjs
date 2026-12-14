import assert from "node:assert/strict";
import test from "node:test";
import { generateDisasterPlacements, resolveDisaster } from "../../channel/h3/engine/city-disaster.js";
import { trafficLanes, vehiclePose } from "../../channel/h3/engine/city-traffic.js";

function junction(x = 0, cw = 6.5) {
  const arms = [[1,0],[-1,0],[0,1],[0,-1]].map(([a,b]) => ({
    dir: [a,b], cls: a ? "arterial" : "local", p: [x+a*14,b*14], cw: a ? cw : 3.5,
  }));
  return { p: [x,0], classes: ["arterial","local"], arms };
}

const plaza = { what: "plaza", zone: "downtown", poly: [[8,10],[95,10],[95,60],[8,60]] };
const layout = { city: "BEL", size_m: [6000,800], roads: [], place: [], lots: [plaza] };
const streets = { junctions: [junction()], inRoad: (x,z) => Math.abs(z) <= 6.5 || Math.abs(x) <= 3.5 };
const at = (t, spec = {}) => resolveDisaster({ day: 1 + Math.floor(t/24), hour: t%24, ...spec });
const visit = (t, options = {}, spec = {}) => generateDisasterPlacements({
  layout, streets, disaster: at(t,spec), regionAt: () => ({ onset: 0, speed: 1 }), ...options,
});
const scene = d => d.items.filter(p => p.incidentRole);
const role = (d, name) => scene(d).filter(p => p.incidentRole === name);

test("a blocked junction grows a staggered queue and a failed assembly area on day one", () => {
  const late = visit(288);
  assert.equal(visit(0).items.length, 0);
  assert.deepEqual(visit(0, { disaster: null }).items, []);
  assert.equal(late.stats.junctions, 1);
  assert.equal(late.stats.evacuations, 1);
  assert.equal(role(late,"impact")[0].m, "bus");
  assert.ok(late.stats.queued >= 12 && late.stats.queued <= 16);
  assert.ok(visit(5).stats.queued > 0 && visit(5).stats.queued < late.stats.queued);
  const assembly = role(late,"assembly");
  assert.ok(assembly.some(p => p.p.variant === "ambulance"));
  assert.ok(assembly.some(p => p.p.piece === "checkpoint_ruin" && p.p.variant === "b"));
  assert.ok(assembly.some(p => p.p.piece === "luggage_spill"));
  assert.ok(assembly.every(({ at: [x,z] }) => x >= 8 && x <= 95 && z >= 10 && z <= 60));
  assert.ok(role(late,"queue").every(p => p.at[0] > 0 && p.at[1] < 0 && Math.abs(p.rot+90) < 12));
  assert.equal(new Set(scene(late).map(p => p.eventId)).size, 1);
  assert.deepEqual(scene(visit(24)).map(p => p.at), scene(late).map(p => p.at));
});

test("local clocks and rewinds keep every arriving vehicle and its reserved position", () => {
  const later = visit(288), early = visit(6);
  const local = visit(19, { regionAt: () => ({ onset: 7, speed: .5 }) });
  assert.deepEqual(scene(early), scene(local));
  const identity = p => [p.idx, p.memberId, p.at, p.rot, p.m, p.p.variant, p.p.seed];
  for (const p of scene(early)) {
    assert.deepEqual(identity(p), identity(later.items.find(i => i.memberId === p.memberId)));
  }
  assert.deepEqual(visit(6), early);
  assert.deepEqual(later, visit(288, { origin: [91,33] }));
  assert.notDeepEqual(scene(later), scene(visit(288, {}, { seed: 19 })));
});

test("a clear circle at the future tail masks the whole event even before the tail arrives", () => {
  const late = visit(288), tail = role(late,"queue").at(-1);
  const clear = [[...tail.at, .5]];
  for (const hour of [5,24,288]) assert.equal(scene(visit(hour, { clear })).length, 0);
  assert.equal(scene(visit(288, { clear: [[0,6.6,.3]] })).length, 0);
  const story = { kind: "evac", at: [200,90], startHour: 6 };
  const storyArea = { clear: [[200,90,15]] };
  const scripted = t => visit(t, storyArea, { hotspots: [story] }).items.filter(p => p.eventId.includes(":story:"));
  assert.equal(scripted(5).length, 0);
  assert.ok(scripted(6).some(p => p.p.state));
});

test("wet footprints, tight junctions, fixed props and unavailable public lots are excluded", () => {
  const waterAt = (x,z) => Math.abs(z) > 3;
  assert.equal(scene(visit(288, { waterAt })).length, 0);
  assert.ok(scene(visit(288, { waterAt, onDeck: () => true })).length);
  assert.equal(scene(visit(288, { streets: { ...streets, junctions: [junction(0,4)] } })).length, 0);
  assert.equal(scene(visit(288, { streets: { ...streets, posts: [{ center: [1,0] }] } })).length, 0);
  const place = [{ m: "office_midrise", p: { w: 86, d: 50 }, at: [51,35], rot: 0 }];
  const blocked = visit(288, { layout: { ...layout, place } });
  assert.equal(blocked.stats.evacuations, 0);
  assert.equal(blocked.stats.assembly, 0);
  assert.ok(blocked.stats.queued > 0);
  assert.equal(visit(288, { layout: { ...layout, lots: [] } }).stats.assembly, 0);
});

test("vehicle bounds stay apart and active traffic uses only clear road spans", () => {
  const d = visit(12), vehicles = scene(d).filter(p => !p.prop);
  const axes = p => {
    const a = p.rot * Math.PI/180;
    return [[Math.cos(a),-Math.sin(a)],[Math.sin(a),Math.cos(a)]];
  };
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1];
  function radius(p, axis) {
    const size = { car: [1.13,2.62], van: [1.25,3.23], bus: [1.76,6.45] }[p.m];
    return axes(p).reduce((r,ax,i) => r+Math.abs(dot(ax,axis))*size[i], 0);
  }
  for (const [i,p] of vehicles.entries()) for (const q of vehicles.slice(i+1)) {
    const delta = p.at.map((x,j) => x-q.at[j]);
    assert.ok([...axes(p),...axes(q)].some(a => Math.abs(dot(delta,a)) >= radius(p,a)+radius(q,a)));
  }
  const road = { cls: "arterial", w: 17, line: [[-480,0],[480,0]] };
  const lanes = trafficLanes([road],at(12),[],streets.inRoad,d.items);
  assert.equal(lanes.length, 2);
  for (const lane of lanes) for (let t = 0; t < 180; t++) {
    const { x,z } = vehiclePose(lane,0,t);
    assert.ok(vehicles.every(p => Math.hypot(x-p.at[0],z-p.at[1]) >= 12));
  }
});

test("junction spacing, independent density switches and vehicle budgets survive a long avenue", () => {
  const junctions = Array.from({ length: 64 }, (_,i) => junction(i*60-1920));
  const options = { streets: { ...streets, junctions } };
  for (const traffic of [0,.25,.5,1]) {
    const d = visit(288, options, { density: { traffic, bodies: 0, debris: 0 } });
    assert.ok(scene(d).every(p => !p.prop));
    assert.ok(scene(d).length <= Math.floor(176 * traffic));
    const impacts = role(d,"impact").map(p => p.at[0]).sort((a,b) => a-b);
    assert.equal(impacts.length > 0, traffic > 0);
    assert.ok(impacts.slice(1).every((v,i) => v-impacts[i] >= 125));
  }
});
