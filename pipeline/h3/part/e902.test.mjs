import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { readJson } from "../../lib/common.mjs";
import { trackerFrame } from "../../../channel/h3/engine/tracker-frame.js";
import { loadEpisode } from "../episode.mjs";
import { carryRooms } from "./rooms.mjs";

const dir = process.env.H3_DEMO_PART;
const local = {skip:!dir && "Set H3_DEMO_PART to the compiled p01"};

test("E902 keeps its clock, room changes and private information through the master",local,() => {
  const {places,duration,music_cues} = loadEpisode(dir);
  const {characters,rooms,handoff,direction} = readJson(path.join(dir,"continuity.json"));
  assert.equal(duration,197.161);
  assert.deepEqual(places.map(p => Math.round(p.start*30)),[0,2429,4081,4335]);
  const [custody,gym,locker,control] = places;
  for (const stem of ["movement","gym"]) assert.ok(custody.keep.has(stem));
  assert.ok(!music_cues.some(c => c.t0 < control.start && c.t1 > locker.start));
  assert.equal(direction.reduce((n,b) => n+b.shots,0),43);
  assert.ok(handoff[0].speed > .5 && handoff[0].support.length === 1);
  assert.equal(handoff[1].contacts.length,2);
  assert.ok(handoff.every(r => r.frames === 90 && r.maxPose === 0 && r.maxVelocity === 0));
  assert.equal(rooms[0].doors.cell_4.exit.state,"open");
  assert.ok(rooms[0].doors.cell_hatches.exit.openHatch);
  assert.equal(rooms[1].doors.gym_doors.exit.state,"ajar");
  assert.deepEqual(rooms[1].props.chain1.at.world,[-6.88,1.04,0,1.571]);
  const source = {room:"gym",id:"first",world:readJson(path.join(gym.dir,"world.json")),scene:gym.scene};
  const back = {room:"gym",id:"return",world:{prefabs:[{id:"gym_doors",type:"gym_double_doors",state:"closed"}]},
    scene:{duration:3,items:[],actors:{}}};
  carryRooms([source,back]);
  assert.equal(back.world.prefabs[0].ajarAngle,.085);
  assert.ok(back.scene.items.some(i=>i.id==="chain1"));
  assert.ok(characters.every(r => r.carriedOut.custody_keys.actor === "pruitt"));
  assert.equal(readJson(path.join(locker.dir,"cast.json")).actors.you.shield,false);
  assert.equal(characters[2].carriedOut.long_shield.mode,"world");
  assert.equal(characters[3].carriedOut.long_shield.actor,"you");
  assert.deepEqual(Object.entries(characters[3].after).filter(([,p]) => p.knows.includes("private_tremor")).map(([id]) => id),["you"]);
  assert.ok(!characters[3].before.you.knows.includes("u9_missing"));
});

test("both monitors and the overlay reveal the tracker in speech order even after a backwards seek",local,() => {
  const p = loadEpisode(dir).places[3];
  const panels = readJson(path.join(p.dir,"world.json")).prefabs.map(o => o.screen).filter(s => s?.tracker);
  const map = p.scene.overlays.shows[0];
  assert.equal(panels.length,2);
  assert.ok(map.t1 < p.scene.speech.find(s => s.line === "s1_046").t0);
  for (const spec of [map,...panels]) for (const t of [28,21,24.77,26.56,26.58,24.76]) {
    const dot = trackerFrame(spec,t).dots.find(d => d.id === "U-9");
    assert.equal(Boolean(dot.label),t >= 24.77);
    assert.equal(Boolean(dot.offAt),t >= 26.573);
  }
});
import "../../../channel/h3/engine/clips/index.js";
import { compileSceneTracks,rootAt } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";
import { compileCrowds } from "../../../channel/h3/engine/crowd-sim.js";

test("background crowd remains inside the gym, including after the chain goes on",local,() => {
  const gym = loadEpisode(dir).places[1];
  const world = readJson(path.join(gym.dir,"world.json")),cast = readJson(path.join(gym.dir,"cast.json"));
  const tracks = compileSceneTracks(gym.scene,Object.entries(cast.actors),(_,c) => dimsForRig(c.rig ?? cast.rig,c),null,world);
  const position = (id,t) => {
    const a = gym.scene.actors[id];
    if (!a || a.showAt > t || a.hideAt <= t || !tracks.has(id)) return null;
    return rootAt(tracks.get(id),t);
  };
  const sim = compileCrowds({sceneSpec:gym.scene,world,cast,actorPosFn:position,rootOf:position});
  const door = world.prefabs.find(p => p.id === "gym_doors");
  let crossed = 0;
  for (let frame=0;frame<gym.duration*30;frame++) {
    const t = frame/30;
    for (const [i,m] of sim.members.entries()) {
      if (m.promoteAt != null && t >= m.promoteAt - (m.guideDur ?? .6)) continue;
      if (sim.evalMember(i,t).x > door.pos[0]) crossed++;
    }
  }
  assert.equal(crossed,0);
  assert.equal(sim.doorState(door.id,54).broken,false);
});
test("the two floors meet and cover the foreground of the wide gym cutaway",local,() => {
  const {prefabs,city} = readJson(path.join(loadEpisode(dir).places[1].dir,"world.json"));
  const floor = id => prefabs.find(p => p.id === id);
  const a = floor("gym_floor"), b = floor("floor_corridor");
  assert.ok(Math.abs(a.pos[0]+a.size[0]/2-(b.pos[0]-b.size[0]/2)) < 1e-6);
  for (const p of [a,b]) {
    assert.ok(city.clear.some(([x,z,r]) => x === p.pos[0] && z === p.pos[2] && r > Math.hypot(...p.size)/2));
    assert.ok(p.pos[2]+p.size[1]/2 >= 6);
    assert.ok(p.pos[2]-p.size[1]/2 <= -1.69);
  }
});
