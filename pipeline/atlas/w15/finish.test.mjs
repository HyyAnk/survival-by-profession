import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import path from 'node:path';
import { ATLAS_DIR } from '../lib.mjs';
import { finishStreets, name } from './finish.mjs';
import { name as w14 } from '../w14/streetscape.mjs';
import { createCity } from '../../../channel/h3/engine/city.js';
import { createSky } from '../../../channel/h3/engine/sky.js';
import * as shopfront_walkup from '../../../channel/atlas/kit/models/shopfront_walkup.mjs';
import {
  Scene,
  PerspectiveCamera,
  ShaderLib,
  Mesh,
  MeshToonMaterial,
  Group,
} from '../../../channel/h3/vendor/three.module.js';

const read = (f) => JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, f + '.json'), 'utf8'));
const shop = {
  m: 'shopfront_walkup',
  p: { seed: 17, w: 12, d: 12, floors: 3 },
  at: [540, -400],
  rot: 90,
  frontage: { use: 'bakery', count: 3, entry: 0, side: 0, recess: 0.7 },
};
const base = {
  city: 'BEL',
  size_m: [1600, 1100],
  source: 'fixture',
  trial: { phase: 'W14' },
  roads: [],
  lots: [
    {
      poly: [
        [522, -420],
        [560, -420],
        [560, -380],
        [522, -380],
      ],
      ground: 'concrete',
    },
  ],
  mass: [],
  place: [shop],
};
const kit = { LIB: { shopfront_walkup }, palette: read('kit/palette') };
function fixture(options = {}) {
  const city = createCity({
    layout: finishStreets(base),
    kit,
    toonGrad: null,
    signs: false,
    horizon: null,
    terrainShade: false,
    massGlow: true,
    ...options,
  });
  const scene = new Scene(),
    camera = new PerspectiveCamera();
  scene.add(city.group);
  camera.position.set(550, 2, -400);
  const sky = createSky({
    scene,
    camera,
    city,
    excludeFromOutline: [],
    spec: {
      lights: false,
      dome: false,
      keys: [
        { t: 0, time: 12 },
        { t: 10, time: 22 },
      ],
    },
  });
  city.update(camera, false);
  sky.update(10);
  const mat = [...city.materials.entries()].find(([key]) => key.endsWith(':lot'))[1];
  const ground = compile(mat);
  return { city, sky, camera, ground };
}
function compile(material) {
  const sh = { ...ShaderLib.toon, uniforms: {} };
  material.onBeforeCompile(sh);
  return sh;
}
test('Reject an unfinished street or a source outside its light map', () => {
  assert.throws(() => finishStreets({ ...base, trial: {} }), /W14/);
  assert.throws(() => finishStreets({ ...base, place: [{ ...shop, at: [0, 0] }] }), /Outside/);
});
test(
  'The release changes surface data only and is reproducible from W14',
  { skip: !fs.existsSync(path.join(ATLAS_DIR, 'build/layout', w14 + '.json')) },
  () => {
    const source = read('build/layout/' + w14),
      layout = finishStreets(source);
    assert.deepEqual(read('build/layout/' + name), layout);
    assert.deepEqual(
      layout.place.map(({ finish, lightSite, ...p }) => p),
      source.place,
    );
    assert.equal(layout.place.filter((p) => p.finish === 'brick').length, 13);
    assert.equal(layout.place.filter((p) => p.finish === 'limestone').length, 30);
    assert.equal(layout.place.filter((p) => p.lightSite !== undefined).length, 210);
    for (const key of ['roads', 'lots', 'mass', 'streetscape', 'terrain']) assert.deepEqual(layout[key], source[key]);
    for (const dir of ['terrain/shade', 'far']) assert.equal(read('build/' + dir + '/' + name).layout, name);
  },
);
test('The entrance turns with the building, follows the sky and vanishes on removal', () => {
  const { city, sky, ground } = fixture();
  const { uStreetMap, uStreetPower } = ground.uniforms;
  const { data, width } = uStreetMap.value.image;
  const sample = (x, z, channel) => data[2 * (Math.floor((z + 480) * 4) * width + Math.floor((x - 318) * 4)) + channel];
  assert.ok(sample(546.8, -400, 1) > 235);
  assert.equal(sample(540, -393, 1), 0);
  assert.ok(sample(546, -397, 0) > 170);
  assert.equal(uStreetPower.value, 1);
  const keys = [...city.materials.keys()];
  for (const kind of ['brick', 'clear', 'door', 'back']) {
    const mat = city.materials.get(keys.find((k) => k.endsWith('~street:' + kind)));
    assert.equal(compile(mat).uniforms.uStreetPower, uStreetPower);
    assert.equal(mat.transparent, kind === 'clear');
  }
  sky.update(0);
  assert.equal(uStreetPower.value, 0);
  assert.equal(city.dropItems([0]), 1);
  assert.ok(!data.some(Boolean));
});
test('Both blackout modes preserve contact shade and cut entrance light', () => {
  for (const blackout of [true, 'partial']) {
    const { ground } = fixture({ disaster: { day: 0, blackout } });
    assert.equal(ground.uniforms.uStreetPower.value, 0);
    assert.ok(ground.uniforms.uStreetMap.value.image.data.some(Boolean));
  }
});
test('Omitted buildings leave no light or shadow and W14 keeps its original materials', () => {
  const { ground } = fixture({ omit: { places: [0] } });
  assert.ok(!ground.uniforms.uStreetMap.value.image.data.some(Boolean));
  const old = createCity({ layout: base, kit, toonGrad: null, signs: false, horizon: null, terrainShade: false });
  old.update(new PerspectiveCamera(), false);
  assert.equal(old.streetFinish, false);
  assert.ok(![...old.materials.keys()].some((k) => k.includes('~street:') || k.endsWith(':lot')));
});

test('A mirror follows staged ground, excludes facades and stops above the street or when dry', () => {
  const group = new Group(),
    scene = new Scene(),
    camera = new PerspectiveCamera();
  group.position.set(-540, -19, 400);
  scene.add(group);
  const street = new Mesh(undefined, new MeshToonMaterial()),
    wall = new Mesh(undefined, new MeshToonMaterial());
  street.name = 'ground:streets';
  street.material.userData.streetReflect = true;
  group.add(street, wall);
  const city = {
    group,
    streetFinish: true,
    materials: new Map(),
    heightAt: (x, z) => (x === 540 && z === -400 ? 20 : 0),
  };
  let passes = 0;
  const renderer = {
    getDrawingBufferSize: (v) => v.set(800, 600),
    info: { render: { frame: 0 } },
    getRenderTarget: () => null,
    shadowMap: { autoUpdate: true },
    xr: { enabled: false },
    setRenderTarget() {},
    clear() {},
    render() {
      passes++;
      assert.equal(street.visible, false);
      assert.equal(wall.visible, true);
    },
  };
  const sky = createSky({
    scene,
    camera,
    renderer,
    city,
    excludeFromOutline: [],
    spec: {
      dome: false,
      lights: false,
      puddleReflect: true,
      keys: [
        { t: 0, time: 22, wet: 1 },
        { t: 10, time: 12, wet: 0 },
      ],
    },
  });
  const sh = compile(street.material);
  assert.match(sh.fragmentShader, /uniform sampler2D uSbpPRefl/);
  assert.doesNotMatch(compile(wall.material).fragmentShader, /uniform sampler2D uSbpPRefl/);
  camera.position.y = 3;
  sky.update(0);
  assert.equal(passes, 1);
  assert.equal(sh.uniforms.uSbpPReflY.value, 1);
  assert.equal(street.visible, true);
  renderer.info.render.frame++;
  camera.position.y = 70;
  sky.update(0);
  assert.equal(passes, 1);
  assert.equal(sh.uniforms.uSbpPReflOn.value, 0);
  renderer.info.render.frame++;
  camera.position.y = 3;
  sky.update(10);
  assert.equal(passes, 1);
  assert.equal(sh.uniforms.uSbpPReflOn.value, 0);
});
