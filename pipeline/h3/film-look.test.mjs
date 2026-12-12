import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../../channel/h3/vendor/three.module.js";
import { resolveFilmLook, balanceFilmLights, checkFilmLook } from "../../channel/h3/engine/film-look.js";
import { filmUniforms, updateFilmSky } from "../../channel/h3/engine/film-composite.js";
import { skyTimeline } from "../../channel/h3/engine/sky.js";
import { alarmLens, filmSurface } from "../../channel/h3/engine/film-surfaces.js";
import { buildWorldPrefabs } from "../../channel/h3/engine/prefabs.js";

const production = { lighting: { preset: "interiorNight", hour: 23 }, outdoor: false };
const point = (color, height) => ({ type: "point", color, intensity: 1, pos: [0, height, 0] });

test("production defaults, legacy frames and explicit renderer selection", () => {
  assert.equal(resolveFilmLook({}), null);
  for (const mode of ["cine", "ink"]) assert.equal(resolveFilmLook({ ...production, look: { mode } }), null);
  assert.equal(resolveFilmLook(production).night, true);
  assert.equal(resolveFilmLook({ look: { mode: "film" } }).night, false);
  assert.deepEqual(filmUniforms(null), {});
  const tuned = resolveFilmLook({ ...production, look: { ao: false, bloom: false, exposure: 1.2, vignette: 0 } });
  assert.deepEqual(filmUniforms(tuned).uFilm.value, [1.2, 0, 0, 0]);
});

test("build validation rejects bad Film controls without changing the cine schema", () => {
  const invalid = { ao: true, bloom: { strength: 8 }, exposure: -1, vignette: "strong", extendSet: 1 };
  assert.equal(checkFilmLook({ ...production, look: invalid }).length, 5);
  assert.deepEqual(checkFilmLook({ ...production, look: { mode: "cine", ao: { intensity: 1.2 } } }), []);
  assert.deepEqual(checkFilmLook({ ...production, look: { ao: false, bloom: false } }), []);
});

test("V2 switches are independent, validated and leave older looks alone", () => {
  const withV2 = lightingV2 => ({ ...production, look: { lightingV2 } });
  for (const value of [null, true, 0, [], { contact: 1 }, { bounce: {} }, { shafts: null }, { shaft: false }]) {
    assert.equal(checkFilmLook(withV2(value)).length, 1);
  }
  for (const value of [undefined, false, {}, { contact: false }, { shafts: false, bounce: true }]) {
    const world = withV2(value);
    assert.deepEqual(checkFilmLook(world), []);
    const film = resolveFilmLook(world);
    for (const key of ["bounce", "contact", "shafts"]) assert.equal(film[key], value !== false && value?.[key] !== false);
  }
  const day = { lighting: { preset: "fluorescent", hour: 12 } };
  assert.equal(resolveFilmLook(day).shafts, false);
  assert.equal(resolveFilmLook({ ...day, look: { lightingV2: { shafts: true } } }).shafts, true);
  assert.deepEqual(checkFilmLook({ ...production, look: { mode: "ink", lightingV2: true } }), []);
});

test("practicals take priority over fill without changing source data, placement or cue timing", () => {
  const source = [{ type: "hemisphere", intensity: 1 }, point("#6ec6e8", 1.9),
    point(0xffc98a, 1), { ...point("#b6f2eb", 3), flickerOnBoom: { speed: 19 } }];
  const saved = structuredClone(source);
  const lights = balanceFilmLights(source, resolveFilmLook({ ...production, prefabs: [{ type: "gym_double_doors", alarm: true }] }));
  assert.ok(lights[0].intensity < 1 && lights[1].intensity > 1 && lights[2].intensity > 1);
  assert.equal(lights[3].flickerOnBoom.speed, 19);
  assert.deepEqual(source, saved);
  assert.equal(balanceFilmLights(source, null), source);
  assert.equal(balanceFilmLights(source, resolveFilmLook({ ...production, outdoor: true })), source);
  const failure = resolveFilmLook({ ...production, lighting: { ...production.lighting, blackout: true } });
  assert.deepEqual(balanceFilmLights(source, failure).slice(1), source.slice(1));
});

test("weather keys, night and daylight grade reversibly without overriding manual exposure", () => {
  const sky = { keys: [{ t: 0, time: "noon", weather: "clear" }, { t: 10, time: "night", weather: "storm" }] };
  const at = skyTimeline(sky);
  for (const exposure of [undefined, 0.83]) {
    const film = resolveFilmLook({ sky, outdoor: true, look: { mode: "film", exposure } });
    const u = filmUniforms(film);
    updateFilmSky(u, film, at(0));
    const noon = structuredClone(u);
    updateFilmSky(u, film, at(10));
    assert.ok(u.uAtmosphere.value[0] > noon.uAtmosphere.value[0]);
    assert.equal(u.uFilm.value[0], exposure ?? 1.12);
    updateFilmSky(u, film, at(0));
    assert.deepEqual(u, noon);
  }
});

test("glass writes no depth, mapped wood and steel preserve their tint and map", () => {
  const glass = filmSurface("glass", {});
  assert.ok(glass.transparent && !glass.depthWrite && glass.side === THREE.DoubleSide);
  const map = new THREE.Texture();
  for (const kind of ["wood", "steel", "floor"]) {
    const mat = filmSurface(kind, { map, color: 0xaabbcc });
    assert.equal(mat.map, map);
    assert.equal(mat.color.getHex(), 0xaabbcc);
  }
});

test("a powered diffuser has a shaded edge and mipmaps, with original ribs on fallback", () => {
  const lens = alarmLens(resolveFilmLook(production));
  const { width, height, data } = lens.image;
  assert.ok(lens.generateMipmaps && width > 1);
  const middle = width * Math.floor(height / 2);
  assert.ok(data[4 * middle] < data[4 * (middle + width / 2)]);
  const legacy = alarmLens(resolveFilmLook({ ...production, look: { lightingV2: false } }));
  assert.equal(legacy.image.width, 1);
  assert.deepEqual([...legacy.image.data.slice(0, 8)], [168, 168, 168, 255, 255, 255, 255, 255]);
});

test("an unpowered alarm stays off after an impact, enabled pulses reproduce on reverse seek", () => {
  const blackout = { ...production, city: { disaster: { blackout: true } }, prefabs: [{ type: "gym_double_doors" }] };
  const failed = resolveFilmLook(blackout);
  assert.equal(failed.hasAlarm, false);
  assert.equal(failed.bounce, false);
  assert.equal(failed.shafts, false);
  const legacy = resolveFilmLook({ ...blackout, look: { lightingV2: false } });
  assert.equal(legacy.hasAlarm, true);
  for (const film of [null, resolveFilmLook(production), failed, legacy]) {
    for (const alarm of [true, false]) {
      const ctx = { film, scene: new THREE.Scene(), darkMetalMat: new THREE.MeshBasicMaterial(),
        glassMat: new THREE.MeshBasicMaterial(), toonMat: o => new THREE.MeshToonMaterial(o),
        surface: filmSurface };
      const { built: [door] } = buildWorldPrefabs(ctx, [{ type: "gym_double_doors", pos: [0, 0, 0],
        openInterior: true, hideSilhouettes: true, collider: false, alarm, booms: [2] }]);
      const bulb = door.group.children.find(o => o.isPointLight && o.position.y > 2);
      door.update(2);
      const before = bulb.intensity;
      assert.equal(before > 0, alarm && film !== failed);
      if (film === failed) assert.ok(door.group.children.filter(o => o.isLight).every(o => o.intensity === 0));
      door.update(5);
      if (!alarm || film === failed) assert.equal(bulb.intensity, 0);
      door.update(2);
      assert.equal(bulb.intensity, before);
    }
  }
});
