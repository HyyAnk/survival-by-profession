import assert from "node:assert/strict";
import test from "node:test";
import { Box3, PerspectiveCamera, Scene, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { createFigure3, richFace } from "../../channel/h3/engine/rig3.js";
import { createCrowdRenderer, crowdPose } from "../../channel/h3/engine/crowd.js";
import { CS_IDLE, CS_COWER, CS_CHASE, CS_DEAD } from "../../channel/h3/engine/crowd-sim.js";
import { BEND_TARGETS } from "../../channel/h3/engine/skinmesh.js";

// The GPU review checks the pixels. Here we inspect actual geometry, maps and joint matrices.
test.before(() => {
  const ctx = { createRadialGradient: () => ({ addColorStop() {} }) };
  for (const key of ["beginPath", "closePath", "moveTo", "lineTo", "quadraticCurveTo", "ellipse",
    "fill", "fillRect", "stroke", "clip", "save", "restore", "arc", "clearRect", "translate", "rotate"]) ctx[key] = () => {};
  globalThis.document = { createElement: () => {
    const tiles = [];
    return { tiles, getContext: () => ({ ...ctx, drawImage: image => tiles.push(image) }) };
  } };
});
test.after(() => { delete globalThis.document; });

function meshWith(fig, color) {
  let found;
  fig.root.traverse(m => { if (m.material?.color?.getHex() === color) found = m; });
  assert.ok(found);
  return found;
}

test("a turning, bending rig drives its vest and hair without changing the legacy figure", () => {
  const cfg = { hair: "swept_crop", hairColor: "#483322", vest: "#153759", shirt: "#22304a", expr: "grim" };
  const legacy = createFigure3(cfg, {});
  const film = createFigure3(cfg, { cinematic: true });
  const restored = createFigure3(cfg, { cinematic: false });
  for (const color of [0x483322, 0x153759]) {
    const old = meshWith(legacy, color).geometry;
    const current = meshWith(film, color).geometry;
    assert.equal(meshWith(restored, color).geometry, old);
    assert.notEqual(current, old);
    assert.equal(current.index.count, old.index.count);
  }
  const vest = meshWith(film, 0x153759);
  function pose(angle) {
    film.lowerSpine.rotation.set(angle, angle * 0.4, 0);
    film.shoulderR.rotation.x = -angle * 2;
    film.root.updateMatrixWorld(true);
    return vest.morphTargetInfluences.slice();
  }
  const folded = pose(1);
  assert.ok(folded[BEND_TARGETS.indexOf("shoulderR")] > 0.7);
  assert.equal(folded[BEND_TARGETS.indexOf("waist")], 1);
  assert.equal(pose(0)[BEND_TARGETS.indexOf("waist")], 0);
  assert.deepEqual(pose(1), folded);
  film.setTalk(3);
  film.setExpr("dead_closed");
  assert.equal(film.faceMat.map, richFace("dead_closed", false).map);
  film.setExpr("grim");
  assert.equal(film.faceMat.map, richFace("grim", false, null, 3, true).map);
});

test("an intact outfit has identical garment geometry across a turn and a new scene", () => {
  const shared = { cinematic:true, actorId:"mira" };
  const cfg = {outfit:"commuter",height:1.03,hair:"bob"};
  const living = createFigure3(cfg, shared);
  const turned = createFigure3({...cfg,zombie:true,turned:true}, shared);
  for (const color of [0x575479,0x363546]) {
    assert.equal(meshWith(living,color).geometry,meshWith(turned,color).geometry);
  }
  assert.equal(living.build,turned.build);
  assert.equal(living.root.scale.x,turned.root.scale.x);
});

test("living and zombie faces lose glasses at the cue and restore them on rewind", () => {
  for (const zombie of [true,false]) {
    const f=createFigure3({zombie,glasses:"#563223",wardrobeEvents:[{at:2,lose:["glasses"]}]},{cinematic:true});
    f.applyWardrobe(0);
    const before=f.faceMat.map;
    f.applyWardrobe(2);
    assert.notEqual(f.faceMat.map,before);
    f.applyWardrobe(1);
    assert.equal(f.faceMat.map,before);
  }
});

function crowdFixture(count) {
  const members = Array.from({ length: count }, (_, i) => ({
    living: i % 2 === 0, height: 1, seed: 0.2 + (i % 5) * 0.1,
    shirt: "#456789", trousers: "#314153", skin: "#dfdedb",
  }));
  return {
    count, members, specs: ["living", "dead"].map(kind => ({ kind, maxNear: 1, lodDist: [6, 80], midDist: 35 })),
    evalMember(i, t) {
      const state = t === 0 ? CS_IDLE : t === 2 ? CS_DEAD : members[i].living ? CS_COWER : CS_CHASE;
      return { x: i % 2, y: 0, z: i < 2 ? 3 : i < 6 ? 18 : 52, yaw: 0, phase: 0.25, visible: true,
        state, alive: t !== 2, killAge: 1, fallYaw: 0, charAmt: 0, emberAmt: 0 };
    },
  };
}

test("the Film crouch blends in and out without moving the upper body or changing ink", () => {
  const sim = crowdFixture(1);
  const member = sim.members[0];
  const crouch = sim.evalMember(0, 1);
  const ink = crowdPose(crouch, member, 1);
  const film = crowdPose(crouch, member, 1, true);
  for (const key of ["pelvisY", "pelvisRot", "spineRot", "headRot", "shL", "shR"]) assert.deepEqual(ink[key], film[key]);
  assert.ok(film.kneeL > ink.kneeL);
  assert.deepEqual(crowdPose(crouch, member, 1, false), ink);
  const idle = { ...crouch, state: CS_IDLE };
  for (const [a, b] of [[idle, crouch], [crouch, idle]]) {
    const seek = stateAge => crowdPose({ ...b, prevState: a.state, stateAge }, member, 1, true);
    assert.deepEqual(seek(0), crowdPose(a, member, 1, true));
    assert.deepEqual(seek(0.3), crowdPose(b, member, 1, true));
    assert.ok(seek(0.15).kneeL > 0.3 && seek(0.15).kneeL < film.kneeL);
  }
});

test("empty, single, small and dense groups respect near capacity and far culling", async () => {
  const scene = new Scene();
  assert.equal(await createCrowdRenderer({ scene, crowdSim: crowdFixture(0), cinematic: true }), null);
  for (const size of [1, 12, 384]) {
    const group = await createCrowdRenderer({ scene: new Scene(), crowdSim: crowdFixture(size), cinematic: true });
    group.apply(0, new Vector3());
    assert.equal(group.nearPool.filter(({ fig }) => fig.root.visible).length, Math.min(2, size));
    assert.equal(group.instMeshes.torso.count, Math.max(0, size - 6));
    group.apply(1, new Vector3(0, 0, -200));
    assert.ok(group.nearPool.every(({ fig }) => !fig.root.visible));
    assert.equal(group.instMeshes.torso.count, 0);
    group.apply(0, new Vector3());
    assert.equal(group.instMeshes.torso.count, Math.max(0, size - 6));
  }
});

test("pooled zombie shoes keep a support foot on the ground through chase and idle", async () => {
  const sim = crowdFixture(2);
  const scene = new Scene();
  const group = await createCrowdRenderer({ scene, cinematic:true,crowdSim:sim });
  const read=sim.evalMember;
  for (const t of [0,1]) for (let n=0;n<12;n++) {
    sim.evalMember=(i,time)=>({...read(i,time),phase:n/12});
    group.apply(t,new Vector3());
    scene.updateMatrixWorld(true);
    const {fig}=group.nearPool.find(slot=>slot.fig.isZombie);
    const sole=Math.min(...[fig.ankleL,fig.ankleR].map(foot=>new Box3().setFromObject(foot,true).min.y));
    assert.ok(Math.abs(sole)<0.018, String(sole));
  }
});

test("mid-tier bone rows match membership and distant closed eyes select the dark atlas row", async () => {
  const sim = crowdFixture(96);
  const scene = new Scene();
  const group = await createCrowdRenderer({ scene, cinematic:true,crowdSim:sim });
  const bones = new Set(scene.children.filter(m=>m.userData.crowdUni).map(m=>m.userData.crowdUni.uBones.value));
  assert.equal([...bones].reduce((sum,b)=>sum+b.image.height,0),96);
  const head = group.instMeshes.headZombie;
  const atlas = head.geometry.attributes.aHeadTile;
  let first;
  for (const t of [0,2,0]) {
    group.apply(t,new Vector3());
    assert.equal(head.count,45);
    const cuts = Array.from({length:head.count},(_,i)=>atlas.getX(i));
    assert.ok(new Set(cuts).size>1);
    first ??= cuts;
    assert.deepEqual(cuts,first);
    for (let i=0;i<head.count;i++) assert.equal(atlas.getY(i),t===2?0:1);
  }
});

test("a camera pan does not pause the simulation, drop a distant fall or relight closed eyes", async () => {
  const sim = crowdFixture(2);
  const camera = new PerspectiveCamera(60,1,.05,100);
  const read = sim.evalMember;
  let calls = 0;
  sim.evalMember = (i,t) => {
    calls++;
    return {...read(i,t),x:i,y:0,z:-60};
  };
  const group = await createCrowdRenderer({scene:new Scene(), cinematic:true, crowdSim:sim});
  const show = t => group.apply(t,camera.position,camera,720);
  show(0);
  assert.equal(group.stats.tiny,2);
  const head = group.instMeshes.headZombie;
  const first = head.instanceMatrix.array.slice(0,16);
  camera.rotation.y = Math.PI;
  show(1);
  assert.equal(group.stats.culled,2);
  assert.equal(head.count,0);
  camera.rotation.y = 0;
  show(2);
  assert.equal(group.stats.tiny,0);
  assert.equal(group.instMeshes.torso.count,2);
  assert.equal(head.geometry.attributes.aGlow.getX(0),0);
  assert.ok(head.instanceMatrix.array[13] < .8);
  show(0);
  assert.deepEqual(head.instanceMatrix.array.slice(0,16),first);
  assert.ok(head.geometry.attributes.aGlow.getX(0)>0);
  assert.equal(calls,8);
});

test("one instanced face batch can display two expressions of the same jaw", async () => {
  const sim = crowdFixture(2);
  const scene = new Scene();
  sim.members = sim.members.map(() => ({...sim.members[1],seed:.21,manner:2}));
  const read = sim.evalMember;
  sim.evalMember = (i,t) => ({...read(i,i===0?t:2-t),z:18});
  const group = await createCrowdRenderer({scene,cinematic:true,crowdSim:sim});
  const faces = scene.children.filter(m=>m.geometry?.attributes.aExpression);
  assert.equal(faces.length,1);
  const face = faces[0];
  const readTiles = t => {
    group.apply(t,new Vector3());
    assert.equal(face.count,2);
    return Array.from(face.geometry.attributes.aExpression.array);
  };
  const initial = readTiles(0);
  assert.notEqual(initial[0],initial[1]);
  assert.deepEqual(readTiles(2),[initial[1],initial[0]]);
  assert.deepEqual(readTiles(0),initial);
});

test("mixed crowds change the displayed face and glow, including after slot reuse and reverse seeks", async () => {
  const scene = new Scene();
  const crowd = await createCrowdRenderer({ scene, cinematic: true, crowdSim: crowdFixture(96) });
  const camera = new Vector3();
  for (const t of [0, 1, 2, 1, 0]) {
    crowd.apply(t, camera);
    scene.updateMatrixWorld(true);
    assert.equal(crowd.instMeshes.torso.count, 90);
    const midFaces = scene.children.filter(m => m.userData.crowdUni && m.material.isMeshLambertMaterial && m.count);
    assert.equal(midFaces.reduce((n, m) => n + m.count, 0), 4);
    for (const { fig, charMats } of crowd.nearPool) {
      const expr = t === 2 ? "dead_closed" : fig.isZombie ? (t ? "dead_chase" : "dead_idle") : (t ? "panic" : "focused");
      const expected = richFace(expr, fig.isZombie, null, 0, true, null, fig.isZombie ? 5 : null);
      assert.ok(charMats.includes(fig.faceMat));
      assert.equal(fig.faceMat.map, expected.map);
      if (fig.isZombie) assert.equal(fig.faceMat.emissiveMap, expected.glow);
      // Mid members 3 and 5 own different jaws from member 1 at the lens.
      for (const jaw of fig.isZombie ? [0,1] : [null]) {
        const mid = richFace(expr, fig.isZombie, null, 0, true, null, jaw);
        assert.ok(midFaces.some(m => {
          const tile = m.geometry.attributes.aExpression.getX(0);
          return m.material.map.image.tiles[tile] === mid.map.image &&
            (!fig.isZombie || m.material.emissiveMap.image.tiles[tile] === mid.glow.image);
        }));
      }
      // The same member uses the same cut and tint in the pooled and instanced tiers.
      const hair = meshWith(fig, fig.isZombie ? 0x928c81 : 0x4a3426);
      assert.ok(scene.children.some(m => m.userData.crowdUni &&
        m.geometry.attributes.position === hair.geometry.attributes.position));
      if (!fig.isZombie && t === 1) {
        for (const foot of [fig.ankleL, fig.ankleR]) {
          const sole = new Box3().setFromObject(foot, true).min.y;
          assert.ok(Math.abs(sole) < 0.025, `cowering shoe height ${sole}`);
        }
      }
      fig.root.traverse(m => assert.ok(m.matrixWorld.elements.every(Number.isFinite), m.type));
    }
    crowd.apply(t, new Vector3(0, 0, 18));
    assert.ok(crowd.nearPool.every(({ fig }) => fig.root.position.z === 18));
    for (const { fig } of crowd.nearPool) meshWith(fig, fig.isZombie ? 0x392823 : 0x3a2a20);
  }
});
