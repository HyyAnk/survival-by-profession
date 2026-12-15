import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as THREE from "../../../channel/h3/vendor/three.module.js";
import { resolveFilmLook, checkFilmLook } from "../../../channel/h3/engine/film-look.js";
import { createFilmProbes } from "../../../channel/h3/engine/film-probes.js";
import { buildWorldPrefabs } from "../../../channel/h3/engine/prefabs.js";
import { TRANSFER_VERSION } from "../../../channel/h3/engine/probe-format.js";
import { createGiStager } from "./stage.mjs";

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h3-doors-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const world = {
    name: "test", look: { mode: "film" }, lighting: { hour: 12 },
    rooms: { a: { box: [[0,0,0],[4,3,4]] }, b: { box: [[4,0,0],[8,3,4]] }, c: { box: [[8,0,0],[12,3,4]] } },
    prefabs: [
      { type: "fluorescent_strip", id: "lamp", pos: [2,2.85,2] },
      ...[0,1,2].map(i => ({ type: "floor_plane", id: "floor"+i, pos: [2+i*4,0,2], size: [4,4] })),
      ...[4,8].flatMap(x => [
        { type: "wall_box", id: "wall"+x, pos: [x,1.5,2], size: [.2,3,4], openings: [{ x: 0, y: 0, w: 1.4, h: 2.2 }] },
        { type: "hinged_door", id: "door"+x, pos: [x,0,2], width: 1.4, rotY: Math.PI/2, state: "closed" },
      ]),
    ],
  };
  function build() {
    const file = path.join(dir, "world.json");
    fs.writeFileSync(file, JSON.stringify(world));
    const info = createGiStager(dir, dir)(world, dir);
    const result = JSON.parse(fs.readFileSync(file));
    return { info, result, gi: result.bakedGi };
  }
  return { world, build, dir };
}

test("a locally dark room can receive from one neighbour, never recursively through a second door", t => {
  const { build, world } = fixture(t);
  const { gi, info } = build();
  assert.deepEqual(gi.volumes.map(r => r.id), ["a", "b"]);
  assert.equal(gi.transfers.links.length, 1);
  assert.equal(gi.transfers.links[0].to, "b");
  assert.ok(gi.volumes[1].data.match(/^A+$/));
  const rgb = Buffer.from(gi.transfers.links[0].data, "base64");
  assert.ok(rgb.every((v, i) => i%36 >= 18 || v === 0));
  assert.ok(rgb.some((v, i) => i%36 === 21 && v > 0));
  assert.ok(info[1].transfers.every(x => x.status === "miss"));
  world.prefabs.find(p => p.id === "door4").openAnim = { openStart: 2 };
  world.lighting = { hour: 22, blackout: true };
  world.prefabs[0].off = true;
  const warm = build();
  assert.deepEqual(warm.gi, gi);
  assert.ok(warm.info[1].transfers.every(x => x.status === "hit"));
  world.lighting.blackout = false;
  assert.ok(!build().gi);
});

test("matching cuts, fixed obstructions and opt-out determine transmission", t => {
  const { build, world } = fixture(t);
  const open = build().gi;
  const wall = world.prefabs.find(p => p.id === "wall4");
  wall.openings[0].w = .7;
  assert.notEqual(build().gi.transfers.links[0].data, open.transfers.links[0].data);
  const saved = wall.openings;
  wall.openings = [];
  assert.ok(!build().gi.transfers);
  wall.openings = saved;
  world.prefabs.push({ id: "barrier", type: "board_up", pos: [4.05,1.5,2], size: [.06,3,4] });
  assert.ok(!build().gi.transfers);
  world.prefabs.pop();
  world.look.portalGI = false;
  assert.ok(!build().gi.transfers);
  world.look.portalGI = 1;
  assert.equal(checkFilmLook(world).length, 1);
});

test("broken door cache is regenerated without rebaking local fields", t => {
  const { build, dir } = fixture(t);
  const { gi } = build();
  const folder = path.join(dir, "transfers-v" + TRANSFER_VERSION);
  for (const f of fs.readdirSync(folder)) fs.writeFileSync(path.join(folder, f), "broken");
  const repaired = build();
  assert.deepEqual(repaired.gi, gi);
  assert.ok(repaired.info.every(r => r.probeStatus === "hit" && r.transfers.every(x => x.status === "repaired")));
});

test("door blends add in linear space, skip unchanged uploads and restore original bytes on reverse seek", t => {
  const { result, gi } = fixture(t).build();
  gi.transfers.links.push({ ...gi.transfers.links[0], door: "second" });
  const angles = { door4: 0, second: 0 };
  const p = createFilmProbes(new THREE.PerspectiveCamera(), resolveFilmLook(result), id => () => angles[id]);
  t.after(() => p.dispose());
  const atlas = p.uniforms.uIrradiance.value;
  const before = atlas.version;
  const sample = () => { p.update(); return atlas.image.data.slice(); };
  const closed = sample();
  assert.equal(atlas.version, before);
  angles.door4 = 1;
  const one = sample();
  const at = one.findIndex((x, i) => x > 20 && x > closed[i]);
  assert.ok(at >= 0);
  assert.deepEqual(sample(), one);
  assert.equal(atlas.version, before+1);
  angles.second = 1;
  assert.equal(sample()[at], Math.round(one[at]*Math.SQRT2));
  angles.door4 = 0;
  assert.deepEqual(sample(), one);
  angles.second = 0;
  assert.deepEqual(sample(), closed);
  angles.door4 = .5;
  assert.ok(sample()[at] > 0 && sample()[at] < one[at]);
  angles.door4 = NaN;
  assert.deepEqual(sample(), closed);
});

test("sky and grid power gate the fields independently, invalid or absent links keep local light", t => {
  const { result, gi } = fixture(t).build();
  result.sky = { lights: false, keys: [{ t: 0, time: 12 }, { t: 1, time: 22 }] };
  result.venueEnvironment = { power: "emergency" };
  gi.transfers.links[0].data = "!";
  const mount = () => createFilmProbes(new THREE.PerspectiveCamera(), resolveFilmLook(result), () => () => 1);
  const p = mount();
  const power = () => p.uniforms.uProbePower.value.toArray();
  assert.deepEqual(power(), [1, 0]);
  p.setSky({ hour: 12, dim: .8 });
  assert.ok(power()[0] > 0 && power()[0] < 1);
  p.setSky({ hour: 22 });
  assert.deepEqual(power(), [0, 0]);
  assert.equal(p.update, null);
  p.dispose();
  delete gi.transfers;
  const old = mount();
  assert.equal(old.update, null);
  old.dispose();
});

test("real leaves report motion from venue events, legacy tracks and crowd breaks on every seek", t => {
  const canvas = { getContext: () => ({ fillRect(){}, beginPath(){}, moveTo(){}, lineTo(){}, stroke(){} }) };
  const original = globalThis.document;
  globalThis.document = { createElement: () => canvas };
  t.after(() => { if (original) globalThis.document = original; else delete globalThis.document; });
  const mat = new THREE.MeshBasicMaterial();
  const ctx = { scene: new THREE.Scene(), surface: () => mat, getTex: () => null, toonMat: () => mat,
    glassMat: mat, darkMetalMat: mat, inkMat: mat, colliders: { setBox(){}, setDoor(){} } };
  for (const type of ["hinged_door", "gym_double_doors", "roller_shutter"]) {
    const spec = { id: "door", type, pos: [0,0,0], size: [2,2.5,.1], state: "closed", openInterior: true,
      venueDoors: [{ op: "open", t0: 1, t1: 3 }, { op: "close", t0: 4, t1: 5 }] };
    const inst = buildWorldPrefabs(ctx, [spec]).byId.get("door");
    const at = (time, crowd) => { inst.update(time, crowd); return inst.opening(); };
    assert.equal(at(0), 0);
    const half = at(2);
    assert.ok(half > 0 && half < at(3) && at(3) > .85);
    assert.equal(at(5), 0);
    assert.equal(at(2), half);
    if (type === "roller_shutter") continue;
    assert.ok(at(0, { broken: true, openAge: 1 }) > .8);
    spec.openAnim = { openStart: 0, openDur: .5 };
    assert.ok(at(.5) > .7);
  }
});
