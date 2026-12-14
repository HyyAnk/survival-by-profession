import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import * as shopfront_walkup from "../../channel/atlas/kit/models/shopfront_walkup.mjs";
import * as street_kit from "../../channel/atlas/kit/models/street_kit.mjs";
import { PerspectiveCamera, Scene, ShaderLib } from "../../channel/h3/vendor/three.module.js";
import { createCity } from "../../channel/h3/engine/city.js";
import { createSky } from "../../channel/h3/engine/sky.js";

const palette = JSON.parse(fs.readFileSync(new URL("../../channel/atlas/kit/palette.json", import.meta.url)));
const shop = { m: "shopfront_walkup", p: { seed: 10793, w: 8, d: 12, floors: 3 }, at: [25, 25], rot: 0 };
const lamp = { m: "street_kit", p: { piece: "lamp", seed: 14557 }, prop: true, at: [25, 36], rot: 0 };

function fixture(options = {}) {
  const layout = { city: "BEL", size_m: [300, 300], roads: [], lots: [], mass: [], place: [shop, lamp] };
  const city = createCity({ layout, kit: { LIB: { shopfront_walkup, street_kit }, palette },
    signs: false, horizon: null, toonGrad: null, massGlow: true, ...options });
  const scene = new Scene(), camera = new PerspectiveCamera();
  scene.add(city.group);
  const sky = createSky({ scene, city, camera, excludeFromOutline: [], spec: {
    dome: false, lights: false, keys: [{ t: 0, time: 12 }, { t: 10, time: 22 }],
  } });
  function view(x, y, t = 10) {
    camera.position.set(x, y, 30);
    city.update(camera, false);
    sky.update(t);
    assert.deepEqual(city.stats.missing, {});
    const tile = city.tiles.get("0,0");
    return tile.levels[tile.shown];
  }
  return { city, view, lamps: city.group.getObjectByName("city:layout:lights") };
}

const glowing = (level, kind) => level.children.filter(m => m.material.userData.sbpGlow?.kind === kind);

test("night flight switches from real glass to lit walls at distance or altitude, and back", () => {
  const { city, lamps, view } = fixture();
  for (const [x, y, lod] of [[25, 10, 0], [500, 10, 1], [900, 10, 2], [25, 1350, 2], [25, 10, 0]]) {
    const level = view(x, y);
    assert.equal(level.name, "lod" + lod);
    const lit = glowing(level, lod === 2 ? "facade" : "glass");
    assert.ok(lit.length);
    assert.equal(glowing(level, lod === 2 ? "glass" : "facade").length, 0);
    for (const mesh of lit) {
      assert.ok(mesh.material.userData.sbpGlow.u.uSbpGlow.value > 0);
      if (lod === 2) {
        const { facadeHeight, position } = mesh.geometry.attributes;
        assert.equal(facadeHeight.count, position.count);
        const shader = { ...ShaderLib.toon, uniforms: {} };
        mesh.material.onBeforeCompile(shader);
        assert.match(shader.vertexShader, /vFacadeHeight = facadeHeight/);
        assert.match(shader.fragmentShader, /fwidth\(c\)/);
      }
    }
    assert.ok(lamps.visible);
    assert.equal(lamps.children[0].geometry.attributes.position.count, 1);
    assert.equal(lamps.children[1].geometry.instanceCount, 1);
  }
  const daytime = view(900, 10, 0);
  assert.equal(lamps.visible, false);
  assert.equal(glowing(daytime, "facade")[0].material.userData.sbpGlow.u.uSbpGlow.value, 0);
  view(900, 10);
  assert.ok(lamps.visible);
  assert.equal(city.dropItems([1]), 1);
  for (const mesh of lamps.children) {
    const { color, ic } = mesh.geometry.attributes;
    assert.deepEqual([...(color ?? ic).array], [0, 0, 0]);
  }
});

test("clear, omission, disabled glow and blackouts do not leave phantom lights", () => {
  for (const options of [{ clear: [[25, 36, 2]] }, { omit: { places: [1] } }, { disaster: { blackout: "partial" } }]) {
    const { lamps, view } = fixture(options);
    assert.equal(lamps, undefined);
    assert.ok(glowing(view(900, 10), "facade").length);
  }
  for (const options of [{ massGlow: false }, { disaster: { blackout: true } }]) {
    const { lamps, view } = fixture(options);
    assert.equal(lamps, undefined);
    assert.equal(glowing(view(900, 10), "facade").length, 0);
  }
});

test("stand-in buildings light under the same sky and obey full blackout", () => {
  const mass = [{ kind: "@tower", lot: "test", slot: "wall_b", h: 36, roof: "flat",
    poly: [[25, 25], [50, 25], [50, 50], [25, 50]] }];
  const layout = { city: "BEL", size_m: [300, 300], roads: [], lots: [], mass, place: [] };
  for (const blackout of [false, true]) {
    const { view, lamps } = fixture({ layout, disaster: { blackout } });
    assert.equal(lamps, undefined);
    const walls = glowing(view(25, 1350), "facade");
    assert.equal(walls.length, blackout ? 0 : 1);
    if (!blackout) {
      assert.ok(walls[0].material.userData.sbpGlow.u.uSbpGlow.value > 0);
      assert.equal(Math.max(...walls[0].geometry.attributes.facadeHeight.array), 36);
    }
  }
});

test("a local outage separates identical window materials and lamp batches across LODs", () => {
  const shifted = pl => ({ ...pl, at: [pl.at[0] + 300, pl.at[1]] });
  const layout = { city: "BEL", size_m: [900, 300], roads: [], lots: [], mass: [],
    place: [shop, lamp, shifted(shop), shifted(lamp)] };
  const disaster = { day: 2, hour: 0, density: { traffic: 0, debris: 0, damage: 0, bodies: 0 } };
  const { city, view, lamps } = fixture({ layout, disaster });
  assert.equal(city.stats.disaster.poweredLamps, 1);
  assert.equal(city.stats.disaster.totalLamps, 2);
  assert.ok(lamps);
  for (const [x,y,glowKind] of [[175,10,"glass"], [175,1350,"facade"], [175,10,"glass"]]) {
    const dark = view(x,y);
    const live = city.tiles.get("2,0");
    assert.equal(glowing(dark, glowKind).length, 0);
    assert.ok(glowing(live.levels[live.shown], glowKind).length);
  }
});
