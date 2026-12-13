import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dressStage } from "./dressing.mjs";

const scratch = fileURLToPath(new URL("../../../scratchpad/h3-v2-environment/qa/", import.meta.url));
const near = { pos: [0, 1.7, 3], look: [0, 0.8, 0], fov: 60 };
const far = { ...near, pos: [0, 2, 16] };
const table = {
  id: "radio_desk_desk", type: "kit_item", item: "furniture", params: { variant: "desk" },
  pos: [0, 0, 0], size: [1.4, 0.75, 0.7],
};
const wall = { id: "wall_control_back", type: "wall_box", pos: [0, 1.5, -4.1], size: [10, 3, 0.2] };
const map = {
  id: "pk_control_map", tier: "base", room: "control", wall: wall.id, kitWall: wall.id, group: "wall",
  at: [0, 1.6, -4], need: [0.78, 1.05, 2.15], parts: [
    { k: "box", p: [0, 1.6, -3.989], s: [1.56, 1.06, 0.03], c: "#2b2f33" },
    { k: "decal", t: "map", n: "+z", p: [0, 1.6, -3.962], s: [1.5, 1], v: 2 },
  ],
};

// An approved v7 pool predating the new compiler. Its contents must survive every visit.
function fixture(t, pool = [map]) {
  fs.mkdirSync(scratch, { recursive: true });
  const dir = fs.mkdtempSync(path.join(scratch, "dispatch-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "control.json"), stateFile = path.join(dir, "control.state.json");
  const saved = JSON.stringify({
    version: 7, approved: true, seed: 49, signature: "control:-5.0,0.0,-4.0,5.0,3.0,4.0", pool,
  });
  fs.writeFileSync(file, saved);
  function visit({ state = {}, day = 0, views = [near], category = "police_station", room = "control",
    furniture = [table], perRoom = false } = {}) {
    fs.writeFileSync(stateFile, JSON.stringify(state));
    const world = { category, rooms: { [room]: { box: [[-5, 0, -4], [5, 3, 4]] } },
      prefabs: structuredClone([wall, ...furniture]) };
    const report = dressStage({ world, file, stateFile, seed: 49, views, disaster: { day, decay: day / 60 },
      roomFile: perRoom ? id => path.join(dir, `plan-${id}.json`) : null });
    const details = world.prefabs.filter(p => p.id.startsWith("interior_"));
    return { world, report, details, parts: details.flatMap(p => p.parts) };
  }
  return { visit, file, saved };
}

test("v7 retains the approved pool, wall mount, map anchor and independent opt-out", t => {
  const { visit, file, saved } = fixture(t);
  const legacy = visit({ state: { interiorDetail: false } });
  const current = visit();
  assert.equal(legacy.details.length, 0);
  assert.ok(current.details.length > 0);
  assert.equal(current.report.reused, true);
  const board = world => world.prefabs.find(p => p.on === wall.id);
  const old = board(legacy.world), updated = board(current.world);
  assert.equal(old.parts[1].t, "map");
  assert.equal(updated.cut, "mount");
  assert.equal(updated.parts[1].t, "dispatchMap");
  assert.deepEqual(updated.parts[1].p, old.parts[1].p);
  assert.deepEqual(updated.parts[1].s, old.parts[1].s);
  assert.deepEqual(updated.parts[0], old.parts[0]);
  assert.equal(board(visit({ state: { remove: [map.id] } }).world), undefined);
  assert.deepEqual(visit({ state: { interiorDetail: false } }).world, legacy.world);
  assert.equal(fs.readFileSync(file, "utf8"), saved);
});

test("only near clusters depend on the scene cameras, with stable identity across days and seeks", t => {
  const { visit, file, saved } = fixture(t);
  const close = visit(), distant = visit({ views: [far] });
  assert.ok(distant.parts.length > 0 && distant.parts.length < close.parts.length);
  assert.deepEqual(visit({ views: [] }).details, distant.details);
  assert.deepEqual(visit({ views: [{ ...near, look: [0, 1.7, 8] }] }).details, distant.details);
  for (const group of distant.details) assert.deepEqual(close.details.find(p => p.id === group.id), group);
  assert.deepEqual(visit({ views: [far, near, near] }).details, close.details);
  const geometry = parts => parts.map(({ p, s, r }) => ({ p, s, r }));
  assert.deepEqual(geometry(visit({ day: 60 }).parts), geometry(close.parts));
  assert.deepEqual(visit().world, close.world);
  assert.equal(fs.readFileSync(file, "utf8"), saved);
});

test("a near-only paper in the saved pool reserves the same desk space in wide shots", t => {
  for (const x of [-0.48, 0.48]) {
    const paper = {
      id: "dp_radio_desk_desk_0_0", tier: "near", room: "control", at: [x, 0.75, 0], top: 0.15,
      part: { k: "decal", t: "paper", n: "y", p: [x, 0.762, 0], s: [0.21, 0.297] },
    };
    const { visit } = fixture(t, [paper]);
    const close = visit(), wide = visit({ views: [far] });
    const hasPaper = world => world.prefabs.some(p => p.parts?.some(q => q.id === paper.id));
    assert.equal(hasPaper(close.world), true);
    assert.equal(hasPaper(wide.world), false);
    for (const group of wide.details) assert.deepEqual(close.details.find(p => p.id === group.id), group);
    for (const part of close.parts) {
      const b = localBounds(part, table);
      assert.ok(Math.abs(part.p[0] - x) >= b.hw + 0.105 || b.z >= b.hd + 0.1485);
    }
  }
});

function localBounds(part, desk) {
  const yaw = desk.rotY ?? 0;
  const dx = part.p[0] - desk.pos[0], dz = part.p[2] - desk.pos[2];
  const x = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const z = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  const angle = (part.r ?? 0) - yaw;
  const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
  const w = part.s[0], d = part.s.at(-1);
  const y = part.p[1] - desk.pos[1] - desk.size[1];
  const halfH = part.k === "box" ? part.s[1] / 2 : 0;
  return { x: Math.abs(x), z: Math.abs(z), hw: (w * c + d * s) / 2, hd: (w * s + d * c) / 2,
    bottom: y - halfH, top: y + halfH };
}

test("raised and rotated radio desks keep low, supported parts clear of the central console", t => {
  const { visit } = fixture(t);
  for (const rotY of [0, Math.PI / 2, -0.47, Math.PI]) {
    const desk = { ...table, pos: [0.4, 0.35, -0.6], rotY };
    const unit = { id: "radio_desk_unit", type: "kit_item", item: "workstation", params: { variant: "radio_desk" },
      pos: [0.4, 1.1, -0.6], size: [0.48, 0.34, 0.32], rotY };
    const { details, parts } = visit({ furniture: [desk, unit] });
    assert.ok(parts.length > 0 && parts.length <= 12, `mesh budget: ${parts.length} at ${rotY}`);
    assert.equal(new Set(details.map(p => p.id)).size, details.length);
    assert.ok(details.every(p => p.type === "dressing" && !p.colliders?.length));
    const bounds = parts.map(p => localBounds(p, desk));
    assert.ok(bounds.some(b => Math.abs(b.bottom) <= 0.001));
    for (const [i, b] of bounds.entries()) {
      const label = `${rotY} rad, ${JSON.stringify(parts[i])}`;
      assert.ok(b.x + b.hw <= 0.701 && b.z + b.hd <= 0.351, label);
      assert.ok(b.x - b.hw >= 0.239 || b.z - b.hd >= 0.159, label);
      assert.ok(b.bottom >= -0.001 && b.top <= 0.221, label);
      if (parts[i].k === "decal") assert.ok(b.bottom >= 0.0099, label);
    }
  }
});

test("authored objects own the surface, removing them restores exactly the same layout", t => {
  const { visit } = fixture(t);
  const original = visit().details;
  assert.ok(original.length);
  const tray = { id: "tray", type: "kit_item", item: "paperwork", pos: [0, 0.75, 0], size: [1.4, 0.1, 0.7] };
  const cover = { id: "cover", type: "dressing", parts: [{ k: "box", p: [0, 0.8, 0], s: tray.size }] };
  for (const prop of [tray, cover]) {
    const state = { timeline: [{ day: 3, add: [prop] }, { day: 7, remove: [prop.id] }] };
    const occupied = visit({ day: 5, state });
    assert.deepEqual(occupied.details, []);
    assert.deepEqual(occupied.world.prefabs.find(p => p.id === prop.id), prop);
    assert.deepEqual(visit({ day: 7, state }).details, original);
  }
  const id = original[0].id;
  assert.ok(!visit({ state: { remove: [id] } }).details.some(p => p.id === id));
  const replacement = { ...cover, id };
  assert.deepEqual(visit({ state: { add: [replacement] } }).details, [replacement]);
});

test("a timed obstruction hides only the affected cluster without sliding it to a new anchor", t => {
  const { visit } = fixture(t);
  const unit = { id: "radio_desk_unit", type: "kit_item", item: "workstation", params: { variant: "radio_desk" },
    pos: [0, 0.75, 0], size: [0.48, 0.34, 0.32] };
  const strip = { id: "strip", type: "dressing", parts: [{ k: "box", p: [0, 0.76, 0.26], s: [1.4, 0.02, 0.02] }] };
  const state = { timeline: [{ day: 3, add: [strip] }, { day: 7, remove: [strip.id] }] };
  const byId = day => new Map(visit({ day, state, furniture: [table, unit] }).details.map(p => [p.id, p]));
  const before = byId(1), blocked = byId(3);
  assert.ok(blocked.size > 0 && blocked.size < before.size);
  for (const [id, group] of blocked) assert.deepEqual(group, before.get(id));
  assert.deepEqual(byId(7), before);
  assert.deepEqual(byId(3), blocked);
});

test("no clutter floats where the supporting desk is absent, broken, out of bounds or too small", t => {
  const { visit } = fixture(t);
  for (const furniture of [
    [], [{ ...table, params: { variant: "desk", state: "broken" } }],
    [{ ...table, size: undefined }], [{ ...table, size: [1.4, 0.75, 0.25] }],
    [{ ...table, pos: [7, 0, 0] }], [{ ...table, pos: [0, 3, 0] }], [{ ...table, pos: [4.95, 0, 0] }],
  ]) {
    assert.deepEqual(visit({ furniture }).details, [], JSON.stringify(furniture));
  }
});

test("only police control rooms receive the kit, including room-by-room plans", t => {
  const { visit } = fixture(t);
  for (const options of [{ category: "hospital" }, { room: "lobby" }]) {
    assert.deepEqual(visit(options).world, visit({ ...options, state: { interiorDetail: false } }).world);
  }
  const plan = { room: "dispatch", perRoom: true };
  const first = visit(plan);
  assert.ok(first.parts.length > 0);
  assert.deepEqual(visit(plan).world, first.world);
});

test("bad interiorDetail flags fail before creating a canon pool", t => {
  const { visit, file } = fixture(t);
  fs.unlinkSync(file);
  for (const interiorDetail of ["false", null, 1]) {
    assert.throws(() => visit({ state: { interiorDetail } }), /interiorDetail/);
    assert.ok(!fs.existsSync(file));
  }
});
