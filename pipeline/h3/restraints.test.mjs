import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Group, Vector3 } from "../../channel/h3/vendor/three.module.js";
import "../../channel/h3/engine/clips/index.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { compileSceneTracks, evalTrack, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { createWave7Items } from "../../channel/h3/engine/motion-handoff.js";
import { restraintErrors } from "../../channel/h3/engine/restraint-state.js";
import { compileSurvival } from "./compile/survival.mjs";

const kitUrl = new URL("../../channel/atlas/kit/", import.meta.url);
const palette = JSON.parse(readFileSync(new URL("palette.json", kitUrl)));
const LIB = {};
for (const id of ["zip_tie", "rope", "cutters_lock", "duct_tape"]) LIB[id] = await import(new URL("models/" + id + ".mjs", kitUrl));
const itemKit = { LIB, palette };
const materials = [
  { id: "zip_tie", variant: "standard" }, { id: "zip_tie", variant: "heavy" },
  { id: "rope", variant: "coil" }, { id: "cutters_lock", variant: "cuffs" },
];

function fixture(kit) {
  const actor = (z, yaw) => ({ motion: { start: { pos: [0, z], yaw }, segs: [{ t0: 0, clip: "idle_alert" }] } });
  return {
    duration: 18, actors: { you: actor(0, 0), alex: actor(0.85, Math.PI) },
    items: [{ id: "prop", kit, at: { actor: "you", hand: "R" } }],
  };
}

function compile(scene, texts) {
  const gaps = [];
  compileSurvival({
    scene, world: { prefabs: [] }, D: scene.duration, people: Object.keys(scene.actors).map(id => ({ id })),
    L: texts.map((text, i) => ({ text, a: i * 4, b: i * 4 + 3.8 })),
    stage: { id: "probe" }, gap: (_, g) => gaps.push(g),
  });
  return gaps;
}

function player(scene) {
  const cast = Object.keys(scene.actors).map(id => [id, {}]);
  const tracks = compileSceneTracks(scene, cast, () => dimsForRig("d"));
  const figures = new Map(cast.map(([id]) => [id, {
    root: new Group(), upperChest: new Group(), head: new Group(),
    kneeR: new Group(), kneeL: new Group(), ankleR: new Group(), ankleL: new Group(),
    elbowR: new Group(), elbowL: new Group(), handR: new Group(), handL: new Group(),
  }]));
  const items = createWave7Items({ sceneSpec: scene, itemKit, figures, motionTracks: tracks });
  function sample(t) {
    for (const [id, tr] of tracks) {
      const j = worldJoints(tr, evalTrack(tr, t)), f = figures.get(id);
      f.upperChest.position.copy(j.chestP);
      f.head.position.copy(j.headP);
      for (const side of ["R", "L"]) {
        f["knee" + side].position.copy(j["kn" + side + "P"]);
        f["ankle" + side].position.copy(j["an" + side + "P"]);
        f["hand" + side].position.copy(j["ha" + side + "P"]);
        f["elbow" + side].position.copy(j["el" + side + "P"]);
      }
    }
    items.update(t);
    const occupied = new Map();
    items.markOccupiedHands(occupied);
    return occupied;
  }
  return { sample, items, figures };
}

function checkFit(entry, f) {
  assert.equal(entry.wrapper.visible, true);
  assert.equal(entry.item.group.visible, false);
  for (const side of ["R", "L"]) {
    const ring = entry.wrapper.getObjectByName("wrist:" + side);
    const wrist = f["hand" + side].position, elbow = f["elbow" + side].position;
    const axis = elbow.clone().sub(wrist).normalize();
    const actual = ring.getWorldPosition(new Vector3());
    assert.ok(actual.distanceTo(wrist.clone().addScaledVector(axis, 0.017)) < 1e-6);
    assert.ok(ring.getWorldDirection(new Vector3()).dot(axis) > 0.99999);
  }
  return entry.wrapper.getObjectByName("wrist:R").matrixWorld.toArray();
}

for (const kit of materials) test(kit.variant + " follows both forearms across clips, release and reverse seeks", () => {
  const scene = fixture(kit);
  const action = kit.id === "rope" ? "You tie his wrists with rope." :
    kit.id === "zip_tie" ? "You zip-tie his wrists." : "You handcuff him.";
  assert.deepEqual(compile(scene, [action, "Alex walks bound.", "Alex sits bound.", "You untie Alex."]), []);
  const { items, figures, sample } = player(scene);
  const e = items.itemsById.get("prop"), f = figures.get("alex");
  assert.deepEqual(e.states.map(s => s.mode), ["hand", "wrists", "hidden"]);
  const [, bind, release] = e.states;
  const metal = kit.variant === "cuffs";
  const contains = (id, name) => scene.actors[id].motion.segs.some(s => s.clip === name);
  assert.ok(contains("you", metal ? "cuff_wrists" : "zip_tie_wrists"));
  assert.ok(contains("alex", metal ? "cuffed" : "zip_tied"));
  assert.ok(contains("you", metal ? "uncuff" : "untie"));
  assert.ok(contains("alex", "released"));
  assert.ok(Math.abs(bind.t - 1.81) < 1e-5);
  assert.equal(items.getStateAt("prop", bind.t - 0.001).mode, "hand");
  for (const t of [bind.t, 3, 5, 8.7, 11.1, release.t - 0.001]) {
    assert.deepEqual(sample(t).get("alex"), new Set(["L", "R"]));
    checkFit(e, f);
  }
  sample(5);
  const before = checkFit(e, f);
  assert.ok(!sample(release.t).has("alex"));
  assert.equal(e.wrapper.visible, false);
  sample(0);
  assert.equal(e.item.group.visible, true);
  sample(5);
  assert.deepEqual(checkFit(e, f), before);
  f.root.visible = false;
  sample(6);
  assert.equal(e.wrapper.visible, false);
});

test("pre-worn right cuff keeps a fixed rail point and leaves the other hand free", () => {
  const scene = fixture(materials[3]);
  const rail = [0.42, 0.91, 1.25];
  scene.items[0].at = { actor: "alex", wrists: true, rail };
  scene.actors.alex.motion.segs[0].clip = "cuff_to_rail";
  const { items, sample } = player(scene);
  for (const t of [1.5, 2.7, 0.2]) {
    assert.deepEqual(sample(t).get("alex"), new Set(["R"]));
    const anchor = items.entries[0].wrapper.getObjectByName("rail");
    assert.ok(anchor.getWorldPosition(new Vector3()).distanceTo(new Vector3(...rail)) < 1e-6);
  }
});

test("legacy paired give upgrades, ordinary gifts stay handheld", () => {
  const scene = fixture(materials[0]);
  compile(scene, ["You zip-tie his wrists."]);
  scene.actors.you.motion.items = [{ t: "clip", act: "give", item: "prop", to: { actor: "alex", hand: "R" } }];
  assert.equal(player(scene).items.getStateAt("prop", 2).mode, "wrists");
  scene.actors.alex.motion.segs = [{ t0: 0, clip: "idle_alert" }];
  assert.equal(player(scene).items.getStateAt("prop", 3).mode, "hand");
});

test("missing props, invalid variants, bad actors and missing events fail explicitly", () => {
  const scene = fixture({ id: "cutters_lock", variant: "chain" });
  assert.equal(compile(scene, ["You handcuff him."])[0].kind, "item");
  scene.actors.you.motion.items = [{ t: "clip", act: "bind", item: "prop", to: { actor: "missing", rail: [0] } }];
  assert.equal(restraintErrors(scene).length, 3);
  scene.items[0].kit = materials[0];
  scene.actors.you.motion.items[0].to = { actor: "alex" };
  assert.throws(() => player(scene), /missing zip_cinch/);
});

test("passive cues introduce one worn item and preserve named actor ownership", () => {
  const scene = fixture(materials[0]);
  scene.items = [];
  assert.deepEqual(compile(scene, ["Alex is handcuffed.", "Alex sits bound.", "You are zip-tied."]), []);
  assert.equal(scene.items.length, 2);
  const { items } = player(scene);
  assert.deepEqual(items.entries.map(e => items.getStateAt(e.id, 11).actor), ["alex", "you"]);
  assert.equal(items.entries[0].baseParams.variant, "cuffs");
});

test("ordinary movement stays bound only until release and keeps the original path", () => {
  const scene = fixture(materials[1]);
  const path = { t0: 4.3, clip: "walk", to: [0.3, 1.0], arrive: 5.5 };
  const after = { t0: 14, clip: "walk", to: [0.5, 1.2], arrive: 15 };
  scene.actors.alex.motion.segs.push(path, after);
  assert.deepEqual(compile(scene, ["You zip-tie his wrists.", "Alex looks away.", "You cut the zip tie."]), []);
  assert.equal(path.clip, "bound_walk");
  assert.deepEqual(path.to, [0.3, 1.0]);
  assert.equal(after.clip, "walk");
  assert.equal(player(scene).items.getStateAt("prop", 14).mode, "hidden");
});

test("the paired clip frees loaded hands without overwriting an authored hand-off", () => {
  const scene = fixture(materials[0]);
  const hand = { t: 0, actor: "you", mode: "hand", hand: "R", grip: "grip_carry" };
  const hammer = { id: "hammer", params: { variant: "claw" }, attach: [hand] };
  const change = { t: 2, mode: "world", pos: [0, 0, 0] };
  const bag = { id: "bag", attach: [{ ...hand, hand: "L" }, change] };
  scene.items.push(hammer, bag, { id: "radio", attach: [{ t: 0, actor: "you", mode: "stow", mount: "belt_l" }] });
  compile(scene, ["You zip-tie his wrists."]);
  assert.equal(hammer.attach[1].mount, "belt_r");
  assert.deepEqual(hammer.attach[2], { ...hand, t: 2.72 });
  assert.equal(bag.attach[1].mount, "back");
  assert.equal(bag.attach.at(-1), change);
});

test("unrelated, negated and ambiguous cues cannot consume a restraint", () => {
  const scene = fixture(materials[3]);
  compile(scene, ["You do not handcuff him.", "Alex is not cuffed."]);
  assert.equal(scene.actors.you.motion.items, undefined);
  assert.equal(scene.actors.alex.motion.items, undefined);
  scene.items[0].at.wrists = true;
  assert.match(restraintErrors(scene)[0], /conflicting/);
});
test("independent chest, ankle, wrist and face displays survive rewinding across releases", () => {
  const scene = fixture(materials[2]);
  scene.actors.alex.motion.segs = [{ t0: 0, clip: "bound_chair" }];
  const sites = ["wrists", "ankles", "chair", "mouth"];
  scene.items = sites.map(id => ({
    id, kit: id === "mouth" ? { id: "duct_tape", variant: "strip" } : materials[2],
    at: { actor: "alex", restraint: id },
  }));
  scene.actors.you.motion.items = sites.map((item, i) => ({ t: 2 + i, act: "unbind", item, to: { actor: "alex" } }));
  const { items, sample, figures } = player(scene);
  const f = figures.get("alex");
  for (const t of [1, 2, 4, 5, 3, 0.5]) {
    const occupied = sample(t);
    assert.equal(occupied.has("alex"), t < 2);
    for (const [i, e] of items.entries.entries()) assert.equal(e.wrapper.visible, t < 2 + i);
    if (t < 3) {
      for (const side of ["L", "R"]) {
        const ankle = f["ankle" + side].position, knee = f["knee" + side].position;
        const axis = knee.clone().sub(ankle).normalize();
        const ring = items.itemsById.get("ankles").wrapper.getObjectByName("ankle:" + side);
        assert.ok(ring.getWorldPosition(new Vector3()).distanceTo(ankle.clone().addScaledVector(axis, 0.079)) < 1e-6);
        assert.ok(ring.getWorldDirection(new Vector3()).dot(axis) > 0.99999);
      }
    }
    if (t < 4) assert.deepEqual(items.itemsById.get("chair").wrapper.position, f.upperChest.position);
    if (t < 5) assert.deepEqual(items.itemsById.get("mouth").wrapper.position, f.head.position);
  }
});

test("one item changes attachment site without leaving its previous display behind", () => {
  const scene = fixture(materials[2]);
  scene.items[0].at = { actor: "alex", restraint: "post" };
  scene.actors.you.motion.items = [
    { t: 2, act: "unbind", item: "prop", to: { actor: "alex" } },
    { t: 3, act: "bind", item: "prop", to: { actor: "alex", restraint: "ankles" } },
  ];
  const { items, sample } = player(scene);
  for (const t of [1, 3, 2, 4, 0]) {
    assert.equal(sample(t).size, 0);
    const wrapper = items.entries[0].wrapper;
    assert.equal(wrapper.visible, t !== 2);
    assert.equal(wrapper.getObjectByName("worn:rope:post").visible, t < 2);
    assert.equal(wrapper.getObjectByName("worn:rope:ankles").visible, t >= 3);
  }
});

test("escape releases at the recipient marker and restores wrist ownership on backward seek", () => {
  const scene = fixture(materials[0]);
  scene.items[0].at = { actor: "alex", restraint: "wrists" };
  scene.actors.alex.motion.segs = [{ t0: 0, clip: "bound_break_free" }];
  scene.actors.alex.motion.items = [{ t: "clip", act: "unbind", item: "prop", to: { actor: "alex" } }];
  const { sample } = player(scene);
  for (const t of [1.11, 1.12, 1.8, 0.7]) assert.equal(sample(t).has("alex"), t < 1.12);
});

test("reject unsupported site, variant and anchor combinations", () => {
  for (const [kit, restraint, rail] of [
    [materials[0], "chair"], [materials[3], "post"], [materials[2], "mouth"],
    [{ id: "duct_tape", variant: "roll" }, "mouth"], [materials[2], "unknown"],
    [materials[2], "ankles", [1, 1, 1]],
  ]) {
    const scene = fixture(kit);
    scene.items[0].at = { actor: "alex", restraint, rail };
    assert.equal(restraintErrors(scene).length, 1);
  }
});

test("compiler leaves ankle props alone and can reassign released wrist props", () => {
  const scene = fixture(materials[3]);
  scene.items[0].at = { actor: "alex", restraint: "ankles" };
  scene.items.push({ id: "other", kit: { id: "cutters_lock" }, params: { variant: "cuffs" },
    at: { actor: "alex", restraint: "wrists" } });
  assert.deepEqual(compile(scene, ["You uncuff Alex.", "You handcuff him."]), []);
  assert.ok(scene.actors.you.motion.segs.some(s => s.clip === "uncuff"));
  assert.ok(scene.actors.you.motion.segs.some(s => s.clip === "cuff_wrists"));
  const { items } = player(scene);
  assert.equal(items.getStateAt("prop", 3).site, "ankles");
  assert.equal(items.getStateAt("other", 3).mode, "hidden");
  assert.equal(items.getStateAt("other", 7).site, "wrists");
});
