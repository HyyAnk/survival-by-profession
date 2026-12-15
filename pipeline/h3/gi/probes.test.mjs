import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createGiStager } from "./stage.mjs";
import { bakeVolume } from "./bake.mjs";
import { prepareGeometry, roomInputs } from "./geometry.mjs";
import { PROBE_BYTES, PROBE_VERSION, validVolume } from "../../../channel/h3/engine/probe-format.js";
import { checkFilmLook, resolveFilmLook } from "../../../channel/h3/engine/film-look.js";
import { createFilmLighting } from "../../../channel/h3/engine/film-composite.js";
import { PerspectiveCamera, PointLight, Scene } from "../../../channel/h3/vendor/three.module.js";

function scene() {
  return {
    look: { mode: "film" }, name: "test",
    rooms: { a: { box: [[0, 0, 0], [4, 3, 4]] } },
    prefabs: [
      { id: "wall", type: "wall_box", pos: [2, 1.5, 0], size: [4, 3, .2],
        openings: [{ x: 0, y: 1, w: 2, h: 1 }], unlit: true },
      { id: "window", type: "window_frame", pos: [2, 1.5, 0], clear: true },
      { id: "floor", type: "floor_plane", pos: [2, 0, 2], size: [4, 4], color: "#ff0000" },
      { id: "lamp", type: "fluorescent_strip", pos: [2, 2.9, 2] },
    ],
  };
}

function bake(world, off = []) {
  const [room] = roomInputs(world, () => undefined);
  return bakeVolume(prepareGeometry(room), new Set(off));
}

function totals(volume) {
  const channels = Array(PROBE_BYTES).fill(0);
  Buffer.from(volume.data, "base64").forEach((n, i) => { channels[i % PROBE_BYTES] += n; });
  return channels;
}

test("red and blue floors return their own colour upwards to downward-facing receivers", () => {
  const world = scene();
  const red = totals(bake(world));
  assert.ok(red[9] > 0 && red[27] > 0);
  assert.equal(red[6] + red[24], 0);
  assert.ok(red.every((v, i) => i % 3 === 0 || v === 0));
  world.prefabs[2].color = "#0000ff";
  const blue = totals(bake(world));
  assert.ok(blue[11] > 0 && blue[29] > 0);
  assert.ok(blue.every((v, i) => i % 3 === 2 || v === 0));
});

test("opaque glazing, boards and disabled lamps cannot inject energy", () => {
  const w = scene();
  assert.ok(totals(bake(w, ["lamp"])).slice(18).every(v => !v));
  assert.ok(totals(bake(w, ["window"])).slice(0, 18).every(v => !v));
  w.prefabs[1].clear = false;
  assert.equal(bake(w, ["lamp"]), null);
  w.prefabs[1].clear = true;
  w.prefabs.push({ id: "shutter", type: "board_up", pos: [2, 1.5, 0], size: [4, 3, .15] });
  assert.equal(bake(w, ["lamp"]), null);
  w.prefabs.pop();
  const open = bake(w, ["lamp"]);
  const board = { atT: 4, y: 1.5, tilt: .04 };
  w.prefabs.push({ type: "board_up", id: "boards", at: [2,0,0], w: 2, boardH: .75, boards: [board] });
  assert.deepEqual(bake(w, ["lamp"]), open);
  board.atT = 0;
  assert.ok(totals(bake(w, ["lamp"]))[9] < totals(open)[9]);
});

test("a full interior partition stops both legs of a bounce", () => {
  const w = scene();
  w.prefabs.push({ id: "wall2", type: "wall_box", pos: [2, 1.5, 2], size: [4, 3, .2] });
  const v = bake(w, ["lamp"]);
  const data = Buffer.from(v.data, "base64");
  const slice = v.grid[0]*v.grid[1]*PROBE_BYTES;
  assert.ok(data.subarray(0, slice).some(n => n));
  assert.ok(data.subarray(3*slice).every(n => !n));
});

function stage(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h3-probes-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, "world.json");
  function build(world) {
    fs.writeFileSync(file, JSON.stringify(world));
    const info = createGiStager(dir, dir)(world, dir);
    const output = JSON.parse(fs.readFileSync(file));
    return { info, output };
  }
  return { build, dir };
}

test("warm packaging is deterministic, repairs corruption and separates local switches from blackout", t => {
  const { build, dir } = stage(t), w = scene();
  const { output, info } = build(w);
  assert.equal(info[0].probeStatus, "miss");
  assert.ok(validVolume(output.bakedGi.volumes[0]));
  assert.ok(!w.bakedGi);
  assert.deepEqual(build(w).output, output);
  const cache = path.join(dir, "probes-v" + PROBE_VERSION);
  fs.writeFileSync(path.join(cache, fs.readdirSync(cache)[0]), "{");
  const repaired = build(w);
  assert.equal(repaired.info[0].probeStatus, "repaired");
  assert.deepEqual(repaired.output, output);
  w.prefabs[3].off = true;
  w.lighting = { blackout: true, hour: 22 };
  assert.equal(build(w).info[0].probeStatus, "hit");
  w.lighting.blackout = false;
  const dark = build(w);
  assert.equal(dark.info[0].probeStatus, "miss");
  assert.ok(totals(dark.output.bakedGi.volumes[0]).slice(18).every(n => !n));
  output.look.irradianceProbes = false;
  assert.ok(!build(output).output.bakedGi);
});

test("a staged texture replacement changes colour, a decode failure leaves no stale baked data", t => {
  const { build, dir } = stage(t), w = scene();
  fs.mkdirSync(path.join(dir, "textures"));
  w.textures = { tile: "paint.ppm" };
  Object.assign(w.prefabs[2], { color: "#ffffff", tex: "tile" });
  const file = path.join(dir, "textures", "paint.ppm");
  const paint = rgb => fs.writeFileSync(file, Buffer.concat([Buffer.from("P6\n1 1\n255\n"), Buffer.from(rgb)]));
  paint([255, 0, 0]);
  const red = build(w);
  assert.ok(totals(red.output.bakedGi.volumes[0])[9] > 0);
  paint([0, 0, 255]);
  const blue = build(w);
  assert.notEqual(red.info[0].key, blue.info[0].key);
  assert.ok(totals(blue.output.bakedGi.volumes[0])[11] > 0);
  assert.equal(totals(blue.output.bakedGi.volumes[0])[9], 0);
  fs.writeFileSync(file, "damaged");
  const failed = build(blue.output);
  assert.equal(failed.info[0].probeStatus, "fallback");
  assert.ok(!failed.output.bakedGi);
});

test("interior glazing and underground rooms never become outdoor sources, including on cache hits", t => {
  const { build } = stage(t), w = scene();
  w.prefabs.pop();
  assert.ok(build(w).output.bakedGi);
  w.underground = true;
  assert.ok(!build(w).output.bakedGi);
  delete w.underground;
  w.rooms.b = { box: [[0, 0, -4], [4, 3, 0]] };
  w.prefabs.push({ ...w.prefabs[2], id: "floor2", pos: [2, 0, -2] });
  assert.ok(!build(w).output.bakedGi);
  assert.ok(build(w).info.every(r => r.probeStatus === "hit"));
});

test("the composite packs independent room bands and follows current sky, camera and power", () => {
  const w = scene(), v = bake(w);
  const camera = new PerspectiveCamera();
  w.bakedGi = { version: PROBE_VERSION, volumes: [v, { ...v, box: [[0, 0, -4], [4, 3, 0]] }] };
  w.lighting = { hour: 12, blackout: true };
  const lighting = createFilmLighting(new Scene(), camera, resolveFilmLook(w));
  const u = lighting.uniforms, atlas = u.uIrradiance.value;
  assert.equal(u.uProbeToWorld.value, camera.matrixWorld);
  assert.deepEqual(u.uProbePower.value.toArray(), [1, 0]);
  lighting.setSky({ hour: 22 });
  assert.deepEqual(u.uProbePower.value.toArray(), [0, 0]);
  lighting.setSky({ hour: 12, dim: .8 });
  assert.ok(u.uProbePower.value.x > 0 && u.uProbePower.value.x < 1);
  const [nx, ny, nz] = v.grid;
  assert.equal(u.uProbeLo.value[1].w, 2*ny);
  assert.equal(atlas.image.depth, nz);
  const raw = Buffer.from(v.data, "base64");
  for (const band of [0, 1]) for (let dir = 0; dir < 6; dir++) {
    const index = ((2*ny + band*ny)*atlas.image.width + dir*nx)*4;
    assert.equal(atlas.image.data[index], raw[band*18+dir*3]);
  }
  let disposed = false;
  atlas.addEventListener("dispose", () => { disposed = true; });
  lighting.dispose();
  assert.ok(disposed);
  assert.equal(createFilmLighting(new Scene(), camera, resolveFilmLook({ ...w, lighting: { hour: 22, blackout: true } })), null);
});

test("sky updates do not change the existing indoor glow at night", () => {
  const w = scene(), root = new Scene(), camera = new PerspectiveCamera();
  w.lighting = { hour: 22 };
  w.bakedGi = { version: PROBE_VERSION, volumes: [bake(w)] };
  const lamp = new PointLight(0xffffff, 2, 5);
  lamp.position.set(1, 2.8, 1);
  root.add(lamp);
  const lighting = createFilmLighting(root, camera, resolveFilmLook(w));
  lighting.update();
  const flux = lighting.uniforms.uShaftFlux.value.clone();
  assert.ok(flux.x > 0);
  lighting.setSky({ hour: 22, rain: 0, snow: 0, vis: 10000 });
  lighting.update();
  assert.deepEqual(lighting.uniforms.uShaftFlux.value, flux);
  assert.deepEqual(lighting.uniforms.uProbePower.value.toArray(), [0, 1]);
  lighting.dispose();
});

test("invalid or opted-out data never activates the shader", () => {
  const w = scene(), v = bake(w);
  w.bakedGi = { version: PROBE_VERSION, volumes: [v] };
  const mount = () => createFilmLighting(new Scene(), new PerspectiveCamera(), resolveFilmLook(w));
  for (const look of [{ irradianceProbes: false }, { lightingV2: false }, { lightingV2: { bounce: false } }]) {
    w.look = { mode: "film", ...look };
    assert.equal(mount(), null);
  }
  w.look = { mode: "film", irradianceProbes: 1 };
  assert.equal(checkFilmLook(w).length, 1);
  for (const bad of [{ data: "?" }, { grid: [2, 3, 100000] }, { box: [[0,0,0], [0,1,1]] }]) {
    w.bakedGi.volumes = [{ ...v, ...bad }];
    assert.equal(mount(), null);
  }
});
