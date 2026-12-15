import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Worker } from "node:worker_threads";
import { once } from "node:events";
import { prepareGiRooms } from "./cache.mjs";
import { ageDressing } from "../compile/dressing-age.mjs";

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "h3-gi-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const ids = ["wash", "hall", "office"];
  const wall = (id, x, openings = []) => ({ id, type: "wall_box", tex: "plaster",
    pos: [x, 1.5, 2], size: [.2, 3, 4], openings });
  const world = {
    giLocation: { world: "W01", site: "ALD-police" }, look: { mode: "film" },
    rooms: Object.fromEntries(ids.map((id, i) => [id, { box: [[i*4, 0, 0], [i*4+4, 3, 4]] }])),
    prefabs: [
      wall("wall_wash", 0, [{ x: 1, y: .8, w: 1.2, h: 1.5 }]),
      wall("part_wash_hall", 4, [{ x: 0, y: 0, w: 1, h: 2.1 }]),
      wall("part_hall_office", 8),
      { id: "window", type: "window_frame", pos: [0, 1.55, 1], width: 1.2, height: 1.5 },
      { id: "door", type: "hinged_door", pos: [4, 0, 2], width: 1 },
      ...ids.map((id, i) => ({ id: "floor_" + id, type: "floor_plane", tex: "concreteFloor",
        pos: [i*4+2, 0, 2], size: [4, 4] })),
    ],
  };
  const load = (w = world) => prepareGiRooms(w, { cacheDir: dir, textureDir: dir });
  const status = () => Object.fromEntries(load().map(r => [r.id, r.status]));
  return { world, dir, load, status };
}

test("cold and warm geometry agree, right-handed wall cutouts remove the actual aperture", t => {
  const { world, load } = fixture(t), original = structuredClone(world);
  const cold = load();
  assert.ok(cold.every(r => r.status === "miss"));
  const wash = cold.find(r => r.id === "wash");
  const face = wash.geometry.faces.find(f => f.id === "wall_wash");
  assert.equal(face.holes[0].frame.id, "window");
  assert.ok(Math.abs(face.area - 10.2) < 1e-9);
  assert.equal(face.patches.length, 4);
  assert.deepEqual(wash.neighbors, ["hall"]);
  assert.deepEqual(load(), cold.map(r => ({ ...r, status: "hit" })));
  assert.deepEqual(world, original);
});

test("small aperture changes invalidate the room and direct neighbour, never through solid walls", t => {
  const { world, load, status } = fixture(t);
  const original = load();
  world.prefabs[0].openings[0].x += .01;
  const next = load();
  assert.deepEqual(next.map(r => [r.id, r.status]), [["hall","miss"], ["office","hit"], ["wash","miss"]]);
  assert.equal(original[0].signature, next[0].signature);
  assert.notEqual(original[0].key, next[0].key);
  world.prefabs[0].openings[0].x = 1;
  assert.deepEqual(status(), { wash: "hit", hall: "hit", office: "hit" });
  world.prefabs[2].openings.push({ x: 0, y: 0, w: 1, h: 2 });
  assert.deepEqual(load().find(r => r.id === "hall").neighbors, ["office", "wash"]);
  world.prefabs.splice(2, 1);
  assert.deepEqual(load().find(r => r.id === "office").neighbors, ["hall"]);
});

test("camera, power, rain, animated doors, small props and automatic patina do not change the key", t => {
  const { world, status } = fixture(t);
  status();
  world.sky = { time: 22, weather: "storm", lights: false };
  world.lighting = { blackout: true };
  world.camera = { pos: [4, 1, 3] };
  world.prefabs[4].open = 1;
  world.prefabs.reverse();
  world.prefabs.push({ id: "paper", type: "dressing", parts: [] });
  world.components = [{ id: "chair", kind: "chair", room: "wash", at: [1,0,1], size: [.55,1,.55] }];
  ageDressing(world.prefabs, { disaster: { day: 60, decay: 1 }, seed: 42 });
  assert.deepEqual(status(), { wash: "hit", hall: "hit", office: "hit" });
  world.prefabs.find(p => p.id === "wall_wash").color = "#ee3344";
  assert.deepEqual(status(), { wash: "miss", hall: "miss", office: "hit" });
});

test("material bytes, boards, glazing and large fixtures participate in identity", t => {
  const { world, status, dir } = fixture(t);
  world.textures = { plaster: { file: "paint.bin" } };
  fs.writeFileSync(path.join(dir, "paint.bin"), "red");
  status();
  fs.writeFileSync(path.join(dir, "paint.bin"), "tan");
  assert.equal(status().wash, "miss");
  world.prefabs[3].glass = false;
  assert.equal(status().wash, "miss");
  world.prefabs.push({ id: "boards", type: "dressing", blocksSun: true, parts: [{ p: [-.19,1,1], s: [.05,.2,1] }] });
  assert.equal(status().wash, "miss");
  world.components = [{ id: "cabinet", room: "office", kind: "locker", size: [1,2,.5], at: [10,0,2] }];
  assert.deepEqual(status(), { wash: "hit", hall: "hit", office: "miss" });
  world.components[0].at[0] = 11;
  assert.equal(status().office, "miss");
});

test("sites, floors and worlds are isolated, legacy stages still load and outside stages skip", t => {
  const { world, status, load } = fixture(t);
  status();
  world.giLocation.site = "BEL-police";
  assert.equal(status().hall, "miss");
  world.giLocation.world = "W02";
  assert.equal(status().hall, "miss");
  world.storey = { level: 2 };
  assert.equal(status().hall, "miss");
  delete world.giLocation;
  assert.equal(status().hall, "miss");
  assert.equal(status().hall, "hit");
  assert.deepEqual(load({ ...world, outdoor: true }), []);
  assert.deepEqual(load({ ...world, look: { mode: "ink" } }), []);
  assert.deepEqual(load({ ...world, rooms: {} }), []);
});

test("corrupt data, stale schemas and broken checksums repair locally, storage failures fall back", t => {
  const { dir, load, world } = fixture(t);
  const [first] = load();
  const file = fs.readdirSync(dir, { recursive: true }).find(f => f.endsWith(first.key + ".json"));
  const dest = path.join(dir, file), entry = JSON.parse(fs.readFileSync(dest));
  for (const broken of ["{", JSON.stringify({ ...entry, version: 0 }), JSON.stringify({ ...entry, geometry: { faces: [] } })]) {
    fs.writeFileSync(dest, broken);
    const [fixed, other] = load();
    assert.equal(fixed.status, "repaired");
    assert.deepEqual(fixed.geometry, first.geometry);
    assert.equal(other.status, "hit");
  }
  assert.ok(prepareGiRooms(world, { cacheDir: dest }).every(r => r.status === "fallback" && !r.geometry));
  assert.equal(load()[0].status, "hit");
});

test("parallel workers publish complete records for the same cold stage", async t => {
  const { dir, world, load } = fixture(t);
  const code = `import { workerData } from "node:worker_threads";
    import { prepareGiRooms } from "${new URL("./cache.mjs", import.meta.url)}";
    const failed = prepareGiRooms(workerData.world, { cacheDir: workerData.dir }).find(r => !r.geometry);
    if (failed) throw Error("cache failed " + failed.id + " " + failed.reason);`;
  await Promise.all(Array.from({ length: 3 }, async () => {
    const worker = new Worker(new URL("data:text/javascript," + encodeURIComponent(code)), { workerData: { world, dir } });
    assert.deepEqual(await once(worker, "exit"), [0]);
  }));
  assert.ok(load().every(r => r.status === "hit"));
  const files = fs.readdirSync(dir, { recursive: true });
  assert.equal(files.filter(f => f.endsWith(".json")).length, 3);
  assert.ok(!files.some(f => f.endsWith(".tmp")));
});
