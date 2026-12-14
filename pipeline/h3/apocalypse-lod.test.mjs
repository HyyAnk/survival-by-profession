import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { BoxGeometry, Color, Group, Mesh, PerspectiveCamera, Vector3 } from "../../channel/h3/vendor/three.module.js";
import * as shopfront_walkup from "../../channel/atlas/kit/models/shopfront_walkup.mjs";
import { createCity } from "../../channel/h3/engine/city.js";
import { projectedScale } from "../../channel/h3/engine/city-districts.js";
import { StreetDetail, streetDetail, tileColors, walkerBounds, walkerRange } from "../../channel/h3/engine/city-disaster-lod.js";
import { walkerAt } from "../../channel/h3/engine/city-population.js";

test("only loose automatic dressing leaves early, including aged remains", () => {
  const pl = { disaster:true, m:"apocalypse_debris", p:{piece:"luggage_spill"}, eventId:"W01:BEL:7:auto:pileup:0" };
  assert.ok(streetDetail(pl));
  assert.ok(streetDetail({...pl,m:"apocalypse_remains",p:{piece:"skeleton_clean"}}));
  for (const patch of [{solid:true},{disaster:false},{eventId:"W01:BEL:7:story:evac:0"},
    {p:{piece:"rubble_mound"}},{p:{piece:"skid_scorch"}},{m:"bus"},{m:"apocalypse_infra"}]) {
    assert.ok(!streetDetail({...pl,...patch}));
  }
});

test("the whole detail group survives at its closest edge and returns on zoom or reverse travel", () => {
  const group = new StreetDetail();
  for (const x of [-30,30]) {
    const mesh = new Mesh(new BoxGeometry(1,1,1).translate(x,28,0));
    mesh.geometry.computeBoundingSphere();
    group.include(mesh);
  }
  const camera = new PerspectiveCamera(50);
  for (const [x,zoom,visible] of [[230,1,true],[250,1,false],[250,2,true],[800,2,false],[20,1,true]]) {
    camera.zoom = zoom;
    group.update(new Vector3(x,28,0),projectedScale(camera.getEffectiveFOV()));
    assert.equal(group.visible,visible);
    assert.equal(group.children.length,2);
  }
});

test("palette runs preserve dark sRGB colours without bleeding between placements", () => {
  const hexes = ["#050610","#0f253e","#ffffff","#ff0000","#e8d99d"];
  const rgb = tileColors(hexes.length*9,hexes.map((hex,i)=>({hex,end:9*(i+1)})));
  assert.equal(rgb.count,3*hexes.length);
  for (let i=0;i<rgb.count;i++) {
    assert.equal("#"+new Color().fromBufferAttribute(rgb,i).getHexString(),hexes[Math.floor(i/3)]);
  }
});

test("walker rejection is conservative at both endpoints, between height samples and after seeks", () => {
  const m = {x0:45,z0:35,dx:2,dz:0,reach:2,speed:.5,pause:1,offset:0,seed:.3,yaw:Math.PI/2,
    heights:[1,1.1,1.2,1.3,1.2,1.1,1,.9,.8]};
  const inRange = walkerBounds(m);
  assert.equal(inRange({x:45,y:300,z:35}),false);
  for (const t of [0,4.7,8,481,9,1.2,0]) {
    const {x,y,z} = walkerAt(m,t);
    for (const side of [1,-1]) assert.ok(inRange({x:x+side*walkerRange,y,z}));
  }
});

const palette = JSON.parse(fs.readFileSync(new URL("../../channel/atlas/kit/palette.json",import.meta.url)));
function fixture(day) {
  const place = [1,2,3].map(seed=>({m:"shopfront_walkup",p:{seed,w:8,d:12,floors:3},at:[seed*20,25],rot:0}));
  const layout = {city:"BEL",size_m:[300,300],roads:[],lots:[],mass:[],place};
  const city = createCity({layout,kit:{LIB:{shopfront_walkup},palette},signs:false,horizon:null,toonGrad:null,
    massGlow:true,disaster:{day,hour:3,blackout:false,traces:false,density:{damage:0,traffic:0,debris:0,bodies:0}}});
  const pivot = new Group();
  pivot.add(city.group);
  pivot.position.set(70,10,-18);
  pivot.rotation.y = Math.PI/2;
  city.prepare();
  const camera = new PerspectiveCamera(50);
  function view(x) {
    camera.position.set(x,10,30).applyAxisAngle(new Vector3(0,1,0),pivot.rotation.y).add(pivot.position);
    city.update(camera,false);
    const tile = city.tiles.get("0,0");
    return tile.levels[tile.shown];
  }
  return {city,view};
}

test("rotated Film layout keeps anchors, glow slots and weathering at every level, day zero stays unbatched", () => {
  const base = fixture(0), active = fixture(1);
  assert.ok(!base.view(25).children.some(m=>m.geometry?.attributes.color?.normalized));
  const anchors = structuredClone(active.city.anchors), boxes = structuredClone(active.city.colliders);
  assert.ok(anchors.length && boxes.length);
  for (const [x,lod] of [[25,0],[500,1],[900,2],[25,0]]) {
    const level = active.view(x);
    assert.equal(level.name,"lod"+lod);
    const batches = level.children.filter(m=>m.geometry?.attributes.color?.normalized);
    assert.ok(batches.length > 0 && batches.length <= 2);
    for (const mesh of batches) {
      const {color,position,weatherHeight,patinaHeight} = mesh.geometry.attributes;
      assert.equal(color.count,position.count);
      assert.equal(patinaHeight,undefined);
      if (weatherHeight) assert.equal(weatherHeight.count,position.count);
      assert.ok(mesh.material.vertexColors);
    }
    assert.ok(level.children.some(m=>!m.material.vertexColors && [...active.city.glow.keys()].some(k=>active.city.materials.get(k)===m.material)));
    assert.deepEqual(active.city.anchors,anchors);
    assert.deepEqual(active.city.colliders,boxes);
  }
  assert.deepEqual(active.city.stats.missing,{});
});
