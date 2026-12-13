import test from "node:test";
import assert from "node:assert/strict";
import { BoxGeometry, Mesh, MeshStandardMaterial, Scene, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { createImpactFx } from "../../channel/h3/engine/impact-fx.js";
import { createImpactMarks } from "../../channel/h3/engine/impact-marks.js";
import { bindSetContact, shotCues } from "../../channel/h3/engine/shot-contact.js";
import { actorSurface } from "../../channel/h3/engine/impact-material.js";

test("overlapping impacts keep independent origins and reset on seek", () => {
  const scene = new Scene();
  const draw = createImpactFx(scene, []);
  const events = [1, 1.06].map((t, i) => ({ t, impactT: t + .03, target: new Vector3(i, 1, 0) }));
  const visible = t => {
    draw(t, events);
    return scene.children.filter(g => g.visible).map(g => g.position.x);
  };
  assert.deepEqual(visible(1.02), []);
  assert.deepEqual(visible(1.11), [0, 1]);
  const pose = () => scene.children.map(g => g.children.map(m => m.position.toArray()));
  const first = pose();
  assert.deepEqual(visible(1.2), [1]);
  assert.deepEqual(visible(1.25), []);
  assert.deepEqual(visible(1.11), [0, 1]);
  assert.deepEqual(pose(), first);
  assert.equal(scene.children.length, 2);
});

test("prefab contacts select the visible face, keep misses and use distinct material effects", () => {
  const scene = new Scene();
  const draw = createImpactFx(scene, []);
  const panel = new Mesh(new BoxGeometry(1, 1, .1), new MeshStandardMaterial());
  const instances = [{ objects: [panel] }];
  const make = (spec, x = 0) => {
    const [ev] = shotCues({ shots: [{ t: 0, muzzle: [x, 0, 2], target: [x, 0, 0] }] });
    bindSetContact(ev, instances, [spec]);
    return ev;
  };
  const specs = [{ type: "wall_box" }, { type: "floor_plane", tex: "woodFloor" },
    { type: "roller_shutter" }, { type: "glass_pane" }, { type: "floor_plane", tex: "dirt" }];
  const events = specs.map(s => make(s));
  assert.deepEqual(events.map(e => e.material), ["concrete", "wood", "metal", "glass", "dirt"]);
  assert.ok(events.every(e => Math.abs(e.target.z - .05) < 1e-6));
  assert.equal(make(specs[0], 1).surface, undefined);
  assert.equal(make({ type: "wall_box", impactMaterial: "metal" }).material, "metal");
  panel.visible = false;
  assert.equal(make(specs[0]).surface, undefined);
  panel.visible = true;
  const marks = [];
  const update = createImpactMarks(scene, events, marks);
  update(.02);
  assert.equal(marks.length, 4);
  draw(.04, events);
  const groups = scene.children.filter(g => g.name === "contact flecks");
  assert.equal(new Set(groups.map(g => g.children[0].material.color.getHex())).size, 5);
  const colors = () => groups.filter(g => g.visible).map(g => g.children[0].material.color.getHex());
  const initial = colors();
  draw(.16, events);
  assert.deepEqual(colors(), initial.filter((_, i) => i !== 2));
  draw(.35, events);
  assert.ok(groups.every(g => !g.visible));
});

test("rig surface, accessories and untagged heads", () => {
  const mat = new MeshStandardMaterial();
  assert.equal(actorSurface(mat, "head"), "skin");
  mat.userData.rigSurface = "cloth";
  assert.equal(actorSurface(mat, "torso"), "cloth");
  mat.userData.rigSurface = "undead";
  assert.equal(actorSurface(mat, "arm"), "skin");
  mat.metalness = .8;
  assert.equal(actorSurface(mat, "arm"), "metal");
});
