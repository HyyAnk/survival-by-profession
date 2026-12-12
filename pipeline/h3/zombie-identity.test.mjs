import test from "node:test";
import assert from "node:assert/strict";
import { SphereGeometry, Box3 } from "../../channel/h3/vendor/three.module.js";
import { crowdRigidGeometry } from "../../channel/h3/engine/crowd-rigid.js";
import { compileCrowds } from "../../channel/h3/engine/crowd-sim.js";
import { crowdIdentity, createLookPool } from "../../channel/h3/engine/crowd-identity.js";
import { CROWD_VARIANTS } from "../../channel/h3/engine/crowd-instanced.js";

test("rigid LOD reduces dense meshes without editing the original or losing the silhouette", () => {
  const source = new SphereGeometry(0.063, 96, 64);
  const vertices = source.attributes.position.array.slice();
  const reduced = crowdRigidGeometry(source, 0.008);
  assert.equal(reduced, crowdRigidGeometry(source, 0.008));
  assert.ok(reduced.index.count < source.index.count * 0.4);
  assert.deepEqual(source.attributes.position.array, vertices);
  assert.ok(reduced.attributes.normal.array.every(Number.isFinite));
  const bounds = g => new Box3().setFromBufferAttribute(g.attributes.position);
  assert.ok(bounds(reduced).max.distanceTo(bounds(source).max)<0.008);
});

test("identity follows local member, independent of sorting, camera and random spawn", () => {
  const member = { crowdId: "platform", localIdx: 5, seed: 0.3 };
  const resolve = m => crowdIdentity(m, CROWD_VARIANTS);
  const identity = resolve(member);
  assert.deepEqual(resolve({ ...member, seed: 0.8, idx: 33 }), identity);
  const pool = createLookPool(look => ({ look, fig: { root: { visible: true } } }));
  const a = pool.take(identity, true);
  const b = pool.take(identity, true);
  assert.notEqual(a, b);
  pool.reset();
  assert.equal(a.fig.root.visible, false);
  assert.equal(pool.take(identity, true), a);
  assert.equal(a.look.seed, identity.vi * 7 + 3);
});

test("handoff keeps the authored hair, outfit and height through a reverse seek", () => {
  const actor = { zombie: true, hair: "bob", hoodie: "#743123", trousers: "#243445", height: 1.03 };
  const sceneSpec = { duration: 2, crowds: [{ id:"platform", members:[{pos:[0,0]}],
    handoffs:[{actor:"red",member:0,at:1}] }] };
  const before = compileCrowds({sceneSpec,world:{}});
  const promoted = before.handoffPose("red");
  assert.ok(promoted.look.hair);
  assert.equal(promoted.look.height, promoted.height);
  assert.ok(Object.values(promoted.look).includes(promoted.shirt));
  const sim = compileCrowds({sceneSpec, world:{}, cast:{actors:{red:actor}}});
  const h = sim.handoffPose("red");
  assert.deepEqual(h.look, actor);
  assert.equal(h.height, 1.03);
  assert.deepEqual(crowdIdentity(sim.members[0], CROWD_VARIANTS).look, actor);
  assert.deepEqual([0.9,1,1.5,0.9].map(t=>sim.evalMember(0,t).visible), [true,false,false,true]);
});
