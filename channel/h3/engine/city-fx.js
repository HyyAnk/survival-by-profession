import * as THREE from "../vendor/three.module.js";
import { hash32, mulberry32 } from "../../atlas/kit/kit.mjs";
import { createPool } from "./fx-core.js";
import { SKY_WEATHERS } from "./sky.js";

/**
 * H3 Layer 5 — Ambient Disaster FX (docs/world-disaster.md §7):
 *   1. Distant smoke plumes from scorched buildings & burn hotspots (culled < 35 m or > 900 m).
 *   2. Wind-blown ash motes & drifting paper sheets wrapped deterministically around the active camera.
 *   3. Dying emergency vehicle beacons (deterministic battery-flicker pulse, day <= 14 by default).
 *   4. Snapped-cable spark bursts at fallen light poles (`fx-core.js` spark pool, day <= 21 by default).
 *
 * Pure function of timeline time `t` + active camera pose: 100% seekable (A -> B -> C -> A pixel-match)
 * and zero per-frame allocations.
 */
export function createCityFx({ scene, city, world = {}, sceneSpec = {}, noInk = null }) {
  const D = city?.disaster;
  if (!D || D.day <= 0) return null;
  const fxCfg = D.fx || {};
  if (!fxCfg.smokePlumes && !fxCfg.windDebris && !fxCfg.sparks && !fxCfg.emergencyLights) return null;

  const group = new THREE.Group();
  group.name = "city-disaster-fx";
  scene.add(group);

  const [ox, oz] = world.city?.origin || [0, 0];
  const cityYaw = world.city?.yaw || 0;
  const cCos = Math.cos(cityYaw), cSin = Math.sin(cityYaw);
  const stageY = city.stageY || 0;
  const duration = Math.max(10, Number(sceneSpec?.duration ?? 72));
  const seed = D.seed ?? 7;

  const baseWind = (() => {
    if (Array.isArray(world.sky?.wind)) return world.sky.wind;
    if (world.sky?.weather && SKY_WEATHERS[world.sky.weather]?.wind) return SKY_WEATHERS[world.sky.weather].wind;
    if (Array.isArray(sceneSpec?.fxWind)) return sceneSpec.fxWind;
    return [1.2, 0.35];
  })();

  const sites = city.disasterFx || { burns: [], poles: [], beacons: [] };
  const toScene = (x, y, z) => {
    const dx = x - ox, dz = z - oz;
    return cityYaw ? [dx * cCos + dz * cSin, y - stageY, -dx * cSin + dz * cCos] : [dx, y - stageY, dz];
  };
  const toCityXZ = (sx, sz) => (cityYaw ? [ox + sx * cCos - sz * cSin, oz + sx * cSin + sz * cCos] : [ox + sx, oz + sz]);

  // ---------- 1. Distant Smoke Plumes (culled < 35 m or > 900 m from camera) ----------
  const plumes = [];
  if (fxCfg.smokePlumes && sites.burns?.length) {
    const capDur = Math.min(duration, 180);
    sites.burns.slice(0, 6).forEach((b, idx) => {
      const rnd = mulberry32(hash32(`dfx:smoke:${idx}:${seed}`));
      const pool = createPool("smoke");
      const [sx, sy, sz] = toScene(b.x, b.y, b.z);
      const w = b.w ?? 2.2;
      const rate = 0.52;
      const step = Math.max(1 / rate, (capDur + 12) / 110);
      for (let t = -12 + rnd() * 1.4; t < capDur; t += step) {
        const life = 11.0 + rnd() * 4.5;
        const bt = t + (rnd() - 0.5) * 0.45;
        const dark = 0.08 + rnd() * 0.06;
        pool.add({
          ground: sy - 2,
          t: bt,
          life,
          p0: [sx + (rnd() - 0.5) * 1.6, sy, sz + (rnd() - 0.5) * 1.6],
          v: [(rnd() - 0.5) * 0.3, 2.0 + rnd() * 0.8, (rnd() - 0.5) * 0.3],
          acc: [baseWind[0] * 0.65, 0.28, baseWind[1] * 0.65],
          drag: 0.18,
          s0: 2.6 * w,
          s1: 9.2 * w + rnd() * 2.8,
          alpha: 0.60,
          fadeIn: 0.14,
          heat: 0.45,
          color: [dark, dark * 0.96, dark * 0.92],
          seed: rnd(),
        });
      }
      const mesh = pool.build(group, noInk);
      if (mesh) plumes.push({ pool, mesh, pos: new THREE.Vector3(sx, sy, sz) });
    });
  }

  // ---------- 2. Wind-Blown Street Motes (Ash + Drifting Paper) around camera ----------
  const moteUniforms = [];
  if (fxCfg.windDebris && (D.density?.debris ?? 1) > 0.05) {
    const kDeb = Math.min(1.5, Math.max(0.25, (D.density?.debris ?? 1) * (0.55 + D.decay * 0.65)));

    // 2a. Soft falling / drifting ash motes
    const nAsh = Math.round(110 * kDeb);
    const ashMesh = buildWrappedMotes({
      count: nAsh,
      seed: hash32(`dfx:ash:${seed}`),
      boxW: 40,
      boxH: 3.6,
      windScale: 0.9,
      fallSpeed: 0.28,
      sizeRange: [0.032, 0.062],
      isPaper: false,
    });
    if (ashMesh) {
      group.add(ashMesh.mesh);
      noInk?.push(ashMesh.mesh);
      moteUniforms.push(ashMesh.uniforms);
    }

    // 2b. Tumbling street paper sheets (only in debris-rich areas)
    const nPaper = Math.round(48 * kDeb);
    const paperMesh = buildWrappedMotes({
      count: nPaper,
      seed: hash32(`dfx:paper:${seed}`),
      boxW: 42,
      boxH: 2.4,
      windScale: 1.45,
      fallSpeed: 0.10,
      sizeRange: [0.11, 0.16],
      isPaper: true,
    });
    if (paperMesh) {
      group.add(paperMesh.mesh);
      noInk?.push(paperMesh.mesh);
      moteUniforms.push(paperMesh.uniforms);
    }
  }

  // ---------- 3. Dying Emergency Lights (dim battery-flicker beacons) ----------
  const beacons = [];
  if (fxCfg.emergencyLights && sites.beacons?.length) {
    const tex = makeBeaconGlowTex();
    const fadeByDay = Math.max(0.25, 1.0 - Math.max(0, D.day - 1) * 0.052);
    sites.beacons.slice(0, 5).forEach((b, idx) => {
      const [bx, by, bz] = toScene(b.x, b.y, b.z);
      const th = ((b.rot || 0) * Math.PI) / 180 + cityYaw;
      const c = Math.cos(th), s = Math.sin(th);
      const rx = (lx, lz) => [lx * c + lz * s, -lx * s + lz * c];

      const makeBulb = (lx, lz, hex) => {
        const [wx, wz] = rx(lx, lz);
        const mat = new THREE.SpriteMaterial({
          map: tex,
          color: hex,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const sp = new THREE.Sprite(mat);
        sp.position.set(bx + wx, by, bz + wz);
        sp.scale.set(0.95, 0.95, 1);
        group.add(sp);
        noInk?.push(sp);
        return mat;
      };

      const redMat = makeBulb(-0.34, 0.08, "#ff2a1f");
      const blueMat = makeBulb(0.34, 0.08, "#2979ff");
      const point = idx < 2 ? new THREE.PointLight("#ff3b28", 0, 12, 2) : null;
      if (point) {
        point.position.set(bx, by + 0.18, bz);
        group.add(point);
      }
      beacons.push({
        redMat,
        blueMat,
        point,
        seed: (b.seed ?? idx + 1) * 0.371,
        strength: fadeByDay,
      });
    });
  }

  // ---------- 4. Snapped-Cable Sparks at Fallen Poles ----------
  let sparkPool = null;
  if (fxCfg.sparks && sites.poles?.length) {
    sparkPool = createPool("spark");
    const capDur = Math.min(duration, 180);
    sites.poles.slice(0, 8).forEach((pl, idx) => {
      const rnd = mulberry32(hash32(`dfx:spark:${idx}:${seed}`));
      const [px, py, pz] = toScene(pl.x, pl.y, pl.z);
      const groundY = py - 0.12;
      let bt = 0.6 + rnd() * 2.8;
      while (bt < capDur) {
        const nSp = 6 + Math.floor(rnd() * 5);
        for (let k = 0; k < nSp; k++) {
          const a = rnd() * Math.PI * 2;
          const sp = 0.9 + rnd() * 2.1;
          sparkPool.add({
            ground: groundY,
            t: bt + rnd() * 0.22,
            life: 0.24 + rnd() * 0.34,
            p0: [px + (rnd() - 0.5) * 0.12, py + 0.04, pz + (rnd() - 0.5) * 0.12],
            v: [Math.cos(a) * sp, 1.3 + rnd() * 2.2, Math.sin(a) * sp],
            acc: [0, -9.81, 0],
            drag: 0.85,
            s0: 0.028 + rnd() * 0.016,
            s1: 0.01,
            alpha: 0.95,
            color: [0.78, 0.90, 1.0],
            seed: rnd(),
          });
        }
        bt += 2.6 + rnd() * 3.8;
      }
    });
    sparkPool.build(group, noInk);
  }

  function update(t, camera, skyWind = null) {
    // Estimate ambient daylight brightness from scene directional/hemisphere lights so paper/ash dims realistically at night
    let lightEst = 0;
    for (const o of scene.children) if (o.isDirectionalLight || o.isHemisphereLight) lightEst += o.intensity;
    const lightLevel = lightEst > 0 ? Math.min(1.0, Math.max(0.24, lightEst / 2.2)) : 0.85;

    for (const pl of plumes) {
      if (camera) {
        const d = camera.position.distanceTo(pl.pos);
        pl.mesh.visible = d >= 35 && d <= 900;
      }
      pl.pool.setTime(t);
    }

    if (moteUniforms.length && camera) {
      const w = Array.isArray(skyWind) ? skyWind : baseWind;
      const [gx, gz] = toCityXZ(camera.position.x, camera.position.z);
      const groundSceneY = (city.surfaceAt ? city.surfaceAt(gx, gz) : stageY) - stageY;
      for (const u of moteUniforms) {
        u.uTime.value = t;
        u.uCamPos.value.copy(camera.position);
        u.uWind.value.set(w[0] || 0, w[1] || 0);
        u.uGroundY.value = Number.isFinite(groundSceneY) ? groundSceneY : 0;
        u.uLight.value = lightLevel;
      }
    }

    for (const b of beacons) {
      // Weak double-flash followed by dead/brownout pauses (pure function of t)
      const period = 3.6 + (b.seed % 1.4);
      const ph = ((t + b.seed * 7.3) % period) / period;
      const blink =
        (ph > 0.04 && ph < 0.11) ? 1.0 :
        (ph > 0.15 && ph < 0.21) ? 0.62 :
        (ph > 0.52 && ph < 0.56) ? 0.24 : 0.0;
      const brownout = 0.72 + 0.28 * Math.sin(t * 2.1 + b.seed * 19.0);
      const amp = blink * brownout * b.strength;
      const redFirst = Math.floor((t + b.seed * 3.1) / (period * 0.5)) % 2 === 0;
      b.redMat.opacity = (redFirst ? 0.85 : 0.22) * amp;
      b.blueMat.opacity = (redFirst ? 0.22 : 0.85) * amp;
      if (b.point) {
        b.point.color.setHex(redFirst ? 0xff2f22 : 0x2a76ff);
        b.point.intensity = amp * 1.35;
      }
    }

    if (sparkPool) sparkPool.setTime(t);
  }

  return {
    group,
    update,
    stats() {
      return {
        plumes: plumes.length,
        beacons: beacons.length,
        sparks: sparkPool?.count ?? 0,
        moteLayers: moteUniforms.length,
      };
    },
  };
}

function buildWrappedMotes({ count, seed, boxW, boxH, windScale, fallSpeed, sizeRange, isPaper }) {
  if (count <= 0) return null;
  const rnd = mulberry32(seed);
  const quad = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = quad.index;
  const qp = quad.getAttribute("position");
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(qp.count * 3), 3));
  geo.setAttribute("aCorner", new THREE.BufferAttribute(Float32Array.from({ length: qp.count * 2 }, (_, i) => (i % 2 ? qp.getY(i >> 1) : qp.getX(i >> 1))), 2));

  const aSeed = new Float32Array(count * 4);
  const aTint = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    aSeed.set([rnd(), rnd(), rnd(), sizeRange[0] + rnd() * (sizeRange[1] - sizeRange[0])], i * 4);
    if (isPaper) {
      const v = 0.70 + rnd() * 0.22;
      aTint.set([v, v * (0.95 + rnd() * 0.04), v * (0.86 + rnd() * 0.08)], i * 3);
    } else {
      const dark = rnd() < 0.7;
      const c = dark ? (0.12 + rnd() * 0.14) : (0.38 + rnd() * 0.18);
      aTint.set([c, c * 0.97, c * 0.93], i * 3);
    }
  }
  geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(aSeed, 4));
  geo.setAttribute("aTint", new THREE.InstancedBufferAttribute(aTint, 3));
  geo.instanceCount = count;

  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      uTime: { value: 0 },
      uCamPos: { value: new THREE.Vector3() },
      uWind: { value: new THREE.Vector2(1.2, 0.3) },
      uGroundY: { value: 0 },
      uBoxW: { value: boxW },
      uBoxH: { value: boxH },
      uWindScale: { value: windScale },
      uFallSpeed: { value: fallSpeed },
      uLight: { value: 1.0 },
    },
  ]);

  const vert = /* glsl */ `
    #include <common>
    #include <fog_pars_vertex>
    attribute vec2 aCorner;
    attribute vec4 aSeed;
    attribute vec3 aTint;
    uniform float uTime;
    uniform vec3 uCamPos;
    uniform vec2 uWind;
    uniform float uGroundY;
    uniform float uBoxW;
    uniform float uBoxH;
    uniform float uWindScale;
    uniform float uFallSpeed;
    varying vec2 vUv;
    varying vec3 vTint;
    varying float vFade;
    void main() {
      vUv = aCorner + 0.5;
      vTint = aTint;
      vec3 base = vec3(aSeed.x * uBoxW, aSeed.y * uBoxH, aSeed.z * uBoxW);
      vec2 velXZ = uWind * uWindScale * (0.65 + 0.7 * aSeed.x);
      float yOff = ${isPaper ? "sin(uTime * (1.2 + aSeed.z * 1.4) + aSeed.y * 19.0) * 0.35 - uTime * uFallSpeed * 0.35" : "-uTime * uFallSpeed * (0.7 + 0.6 * aSeed.y)"};
      vec3 p = base + vec3(velXZ.x * uTime + sin(uTime * 0.9 + aSeed.z * 23.0) * 0.45, yOff, velXZ.y * uTime + cos(uTime * 0.8 + aSeed.x * 17.0) * 0.45);
      // Wrap XZ cleanly around the camera; wrap Y inside [0.08 .. uBoxH] above local ground
      float halfW = uBoxW * 0.5;
      float wx = mod(p.x - uCamPos.x + halfW, uBoxW) - halfW + uCamPos.x;
      float wz = mod(p.z - uCamPos.z + halfW, uBoxW) - halfW + uCamPos.z;
      float wy = uGroundY + 0.08 + mod(p.y, uBoxH);
      vec3 worldPos = vec3(wx, wy, wz);
      float edgeDist = max(abs(wx - uCamPos.x), abs(wz - uCamPos.z)) / halfW;
      vFade = (1.0 - smoothstep(0.68, 0.98, edgeDist)) * smoothstep(0.08, 0.25, wy - uGroundY);

      vec4 mvPosition;
      ${isPaper
        ? `
      float ang1 = uTime * (2.6 + aSeed.x * 2.2) + aSeed.z * 31.0;
      float ang2 = uTime * (1.9 + aSeed.y * 1.8) + aSeed.x * 17.0;
      float ca = cos(ang1), sa = sin(ang1), cb = cos(ang2), sb = sin(ang2);
      vec2 sz = vec2(aSeed.w * 0.78, aSeed.w);
      vec3 loc = vec3(aCorner.x * sz.x, aCorner.y * sz.y, 0.0);
      // tumble 3D
      loc = vec3(loc.x * ca - loc.z * sa, loc.y, loc.x * sa + loc.z * ca);
      loc = vec3(loc.x, loc.y * cb - loc.z * sb, loc.y * sb + loc.z * cb);
      mvPosition = modelViewMatrix * vec4(worldPos + loc, 1.0);
      `
        : `
      mvPosition = modelViewMatrix * vec4(worldPos, 1.0);
      float ang = aSeed.z * 6.2831 + uTime * (aSeed.x - 0.5) * 1.4;
      float cr = cos(ang), sr = sin(ang);
      vec2 rc = vec2(aCorner.x * cr - aCorner.y * sr, aCorner.x * sr + aCorner.y * cr);
      mvPosition.xy += rc * aSeed.w;
      `}
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }
  `;

  const frag = /* glsl */ `
    #include <common>
    #include <fog_pars_fragment>
    uniform float uLight;
    varying vec2 vUv;
    varying vec3 vTint;
    varying float vFade;
    void main() {
      ${isPaper
        ? `
      vec2 q = abs(vUv * 2.0 - 1.0);
      float edge = 1.0 - smoothstep(0.88, 1.0, max(q.x, q.y));
      float a = edge * 0.78 * vFade;
      if (a < 0.01) discard;
      vec3 col = vTint * uLight;
      `
        : `
      float r = length(vUv * 2.0 - 1.0);
      float a = smoothstep(1.0, 0.15, r) * 0.45 * vFade;
      if (a < 0.01) discard;
      vec3 col = vTint * uLight;
      `}
      gl_FragColor = vec4(col, a);
      #include <fog_fragment>
    }
  `;

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: vert,
    fragmentShader: frag,
    transparent: true,
    depthWrite: false,
    side: isPaper ? THREE.DoubleSide : THREE.FrontSide,
    fog: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = isPaper ? 18 : 19;
  mesh.userData.fxKind = isPaper ? "disaster_paper" : "disaster_ash";
  return { mesh, uniforms };
}

function makeBeaconGlowTex() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / (size - 1)) * 2 - 1;
      const v = (y / (size - 1)) * 2 - 1;
      const r = Math.hypot(u, v);
      const a = Math.pow(Math.max(0, 1 - r), 2.2);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(255 * a);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
