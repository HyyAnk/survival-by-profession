import * as THREE from "../vendor/three.module.js";
import { createPool, makeBlotchTexture, ANCHORS } from "./fx-core.js";
import { makeRng } from "./materials.js";
import { fxPoint, rootAt } from "./motion-track.js";
import { createDebris } from "./fx-debris.js";
import { createBreakables } from "./fx-break.js";
import { stuntDust } from "./bike-decor.js";

/**
 * Scene FX (docs/h3-fx-roadmap.md F0–F4, first pass): fire, smoke columns, explosions with their aftermath, and
 * burning / charring bodies. Opt-in: `scene.fx: [ … ]` (scene time). A scene without it builds nothing.
 *
 *   { kind: "fire", at: [x, y?, z], t: 0, until, w: 0.8, h: 1.2, grow: 0.6, die: 1.2, smoke: true, embers: true, light: true }
 *   { kind: "smoke", at, t, until, w: 1, dark: 0.1, rate: 3 }                       a plume / column on its own
 *   { kind: "explosion", at, t, size: 1, debris: 16, linger: 9, scorch: true, shake: 1, flash: 1, light: true | false | [x, y, z], lightPower: 1,
 *     burn: { dur: 12, w, h } | false, zones: { r, r2, r3, sever, burn, burnDur } | false }
 *        the reactions of the bodies (thrown / knocked / jolt, limbs off, burning) are planned in motion-track.js
 *   { kind: "burn", t, actor, dur }  (in scene.contacts or scene.fx) — one actor set alight
 *   scene.fxWind = [x, z] (m/s², default [0.35, 0.05]) — where smoke drifts
 *   `at` everywhere: [x, z] on the ground, [x, y, z], or { actor, dx, dy, dz } = where that actor stands at the event's t
 *
 * Owner rules: soft and glowing (2026-12-09); cartoon, never gory — limbs come off like a doll's, bodies burn and char
 * with scorched patches; shake + flash only on a real explosion; smoke is a real layer over the figures (never a tint).
 * Every frame is a pure function of t: particles are closed-form in the shader, debris is closed-form on the CPU.
 */
export function createFxScene({ scene, figures, tracks, severs, noInk, sceneSpec, prefabs = null, prefabCtx = null, world = null }) {
  // (a `burn` — in scene.fx or scene.contacts — is planned by motion-track.js and arrives here as tracks[id].burns)
  const events = (sceneSpec.fx || []).map((e, i) => ({ ...e, _i: i })).filter((e) => e.kind !== "burn");
  const burners = [...(tracks?.entries?.() || [])].filter(([, tr]) => tr.burns && tr.burns.length);
  // (two-wheeler stunts kick up dust and strike sparks — bike-decor.js, wave 6c-2)
  const puffs = stuntDust(sceneSpec.vehicles);
  if (!events.length && !burners.length && !puffs.length) return null;

  const G = 9.81;
  const wind = sceneSpec.fxWind || [0.35, 0.05];
  const pools = { ball: createPool("ball"), flame: createPool("flame"), smoke: createPool("smoke"), dust: createPool("dust"), spark: createPool("spark"), ember: createPool("ember"), glint: createPool("glint") };
  const deb = createDebris({ scene, noInk });
  const lightSources = []; // { pos: Vector3 | () => Vector3, k(t) -> intensity, color }
  const shakes = []; // { t, at, power }
  const flashes = []; // { t, power }
  const posOf = (at, ground = 0) => (at.length >= 3 ? new THREE.Vector3(at[0], at[1], at[2]) : new THREE.Vector3(at[0], ground, at[1]));
  const env = (t, t0, t1, grow, die) => (t < t0 || t > t1 ? 0 : Math.min(1, (t - t0) / Math.max(0.01, grow), (t1 - t) / Math.max(0.01, die)));
  const sphere = (rnd, up = 0) => {
    const a = rnd() * Math.PI * 2, z = Math.min(1, rnd() * 2 - 1 + up);
    const s = Math.sqrt(Math.max(0, 1 - z * z));
    return [Math.cos(a) * s, Math.abs(z) * (up > 0 ? 1 : Math.sign(z) || 1), Math.sin(a) * s];
  };
  const lerpR = (rnd, a, b) => a + (b - a) * rnd();
  const duration = sceneSpec.duration ?? 72.25;

  // ---------------------------------------------------------------- fire (also the fire an explosion leaves)
  function addFire(e, rnd) {
    const o = posOf(e.at, e.ground ?? 0), GY = e.ground ?? (e.at.length >= 3 ? 0 : o.y);
    const w = e.w ?? 0.8, h = e.h ?? 1.2, t0 = e.t ?? 0, t1 = Math.min(e.until ?? duration, duration), grow = e.grow ?? 0.6, die = e.die ?? 1.2;
    const rate = e.rate ?? 22 * (0.55 + w * 0.65); // a wide fire has MORE tongues, not fatter ones
    const E = (t) => env(t, t0, t1, grow, die);
    for (let b = t0; b < t1; b += 1 / rate) {
      const bt = b + rnd() / rate, k = E(bt);
      if (k <= 0.02 || rnd() > 0.35 + 0.65 * k) continue;
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * w * 0.5;
      const s = lerpR(rnd, 0.32, 0.5) * Math.min(1.4, 0.45 + w * 0.55) * (0.6 + 0.4 * k);
      pools.flame.add({ ground: GY, t: bt, life: lerpR(rnd, 0.4, 0.68) * (0.65 + 0.35 * h), p0: [o.x + Math.cos(a) * rr, o.y + 0.05, o.z + Math.sin(a) * rr],
        v: [lerpR(rnd, -0.15, 0.15), h * lerpR(rnd, 1.25, 1.9) * (0.6 + 0.4 * k), lerpR(rnd, -0.15, 0.15)], acc: [wind[0] * 0.8, 0.9, wind[1] * 0.8], drag: 1.1,
        s0: s, s1: s * 0.28, alpha: 0.95, fadeIn: 0.06, heat: lerpR(rnd, 0.85, 1), seed: rnd() });
    }
    // the core: wide low tongues that fill the gaps between the licking ones (one mass, also close to the lens)
    for (let b = t0; b < t1; b += 1 / 18) {
      const bt = b + rnd() / 18, k = E(bt);
      if (k <= 0.05) continue;
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * w * 0.4, s = (w * 0.5 + 0.2) * (0.6 + 0.4 * k);
      pools.flame.add({ ground: GY, t: bt, life: lerpR(rnd, 0.45, 0.7), p0: [o.x + Math.cos(a) * rr, o.y + 0.02, o.z + Math.sin(a) * rr], v: [0, h * lerpR(rnd, 0.7, 1.0), 0], acc: [wind[0] * 0.6, 0.5, wind[1] * 0.6], drag: 1.4,
        s0: s, s1: s * 0.45, alpha: 0.42, fadeIn: 0.08, heat: lerpR(rnd, 0.78, 0.92), seed: rnd() });
    }
    // the body of the fire: a few big slow glows at the base, so it never reads as separate blobs
    for (let b = t0; b < t1; b += 1 / 7) {
      const bt = b + rnd() / 7, k = E(bt);
      if (k <= 0.05) continue;
      pools.flame.add({ ground: GY, t: bt, life: lerpR(rnd, 0.9, 1.3), p0: [o.x + lerpR(rnd, -0.2, 0.2) * w, o.y + 0.1 * h, o.z + lerpR(rnd, -0.2, 0.2) * w], v: [0, 0.45 * h, 0], drag: 0.8,
        s0: w * 0.95 * k + 0.25, s1: w * 0.6 + 0.12, alpha: 0.34, fadeIn: 0.12, heat: 0.7, seed: rnd() });
    }
    if (e.smoke !== false) {
      for (let b = t0 + 0.3; b < t1 + 1.5; b += 1 / (e.smokeRate ?? 4)) {
        const bt = b + rnd() * 0.25, k = Math.max(E(bt), E(bt - 1.2) * 0.6);
        if (k <= 0.05) continue;
        pools.smoke.add({ ground: GY, t: bt, life: lerpR(rnd, 3.6, 6), p0: [o.x + lerpR(rnd, -0.2, 0.2) * w, o.y + h * 0.95, o.z + lerpR(rnd, -0.2, 0.2) * w],
          v: [lerpR(rnd, -0.2, 0.2), lerpR(rnd, 0.9, 1.4), lerpR(rnd, -0.2, 0.2)], acc: [wind[0], 0.22, wind[1]], drag: 0.35,
          s0: 0.45 + w * 0.5, s1: 1.6 + w * 1.6, alpha: 0.55 * k, fadeIn: 0.12, color: [0.07, 0.065, 0.06].map((c) => c * lerpR(rnd, 0.85, 1.25)), seed: rnd() });
      }
    }
    if (e.embers !== false) {
      for (let b = t0; b < t1; b += 1 / 5) {
        const bt = b + rnd() / 5;
        if (E(bt) < 0.2) continue;
        pools.ember.add({ ground: GY, t: bt, life: lerpR(rnd, 1.2, 2.4), p0: [o.x + lerpR(rnd, -0.3, 0.3) * w, o.y + h * 0.5, o.z + lerpR(rnd, -0.3, 0.3) * w],
          v: [lerpR(rnd, -0.6, 0.6), lerpR(rnd, 1.4, 2.8), lerpR(rnd, -0.6, 0.6)], acc: [wind[0] * 1.4, -0.2, wind[1] * 1.4], drag: 0.6, s0: 0.035, s1: 0.02, alpha: 1, heat: rnd(), seed: rnd() });
      }
    }
    if (e.light !== false) {
      const p = o.clone().add(new THREE.Vector3(0, h * 0.55, 0)), base = (e.lightPower ?? 26) * (0.5 + w) * h, seed = rnd() * 50;
      lightSources.push({ pos: p, color: 0xff8a3a, k: (t) => base * E(t) * (0.78 + 0.13 * Math.sin(t * 13.1 + seed) + 0.09 * Math.sin(t * 29.7 + seed * 2)) });
    }
  }

  // ---------------------------------------------------------------- smoke column on its own
  function addSmoke(e, rnd) {
    const GY = e.ground ?? 0;
    const o = posOf(e.at, e.ground ?? 0), t0 = e.t ?? 0, t1 = Math.min(e.until ?? duration, duration), w = e.w ?? 1, dark = e.dark ?? 0.1;
    for (let b = t0; b < t1; b += 1 / (e.rate ?? 3)) {
      const bt = b + rnd() * 0.3;
      pools.smoke.add({ ground: GY, t: bt, life: lerpR(rnd, 4, 7), p0: [o.x + lerpR(rnd, -0.3, 0.3) * w, o.y + 0.3, o.z + lerpR(rnd, -0.3, 0.3) * w],
        v: [0, lerpR(rnd, 0.8, 1.3), 0], acc: [wind[0], 0.2, wind[1]], drag: 0.3, s0: 0.6 * w, s1: 2.4 * w + 0.6, alpha: 0.6, fadeIn: 0.15,
        color: [dark, dark * 0.96, dark * 0.92].map((c) => c * lerpR(rnd, 0.85, 1.3)), seed: rnd() });
    }
  }

  // ---------------------------------------------------------------- explosion
  const decals = []; // { mesh, kind, t, … }
  let blotch = null;
  function addExplosion(e, rnd) {
    const gy = e.ground ?? 0, GY = gy, o = posOf(e.at, gy), t = e.t ?? 0, S = e.size ?? 1, linger = e.linger ?? 9;
    const ss = Math.sqrt(S);
    // fireball: one mass that bursts out, white-hot, then cools to orange and deep red
    const nb = Math.round(26 * Math.pow(S, 0.7));
    for (let i = 0; i < nb; i++) {
      const d = sphere(rnd, 0.35), sp = lerpR(rnd, 3.4, 7.5) * ss;
      // (round puffs, not tongues: a ball that swells out from 0.9 x size up, then lifts and cools)
      pools.ball.add({ ground: GY, t: t + rnd() * 0.12, life: lerpR(rnd, 0.6, 1.3), p0: [o.x + d[0] * 0.3 * S, o.y + 0.9 * S + d[1] * 0.3 * S, o.z + d[2] * 0.3 * S],
        v: [d[0] * sp, d[1] * sp * 0.7 + 0.5, d[2] * sp], acc: [0, 1.4, 0], drag: 3.6, s0: lerpR(rnd, 0.8, 1.3) * S, s1: lerpR(rnd, 1.4, 2.1) * S,
        alpha: 0.4, fadeIn: 0.015, heat: lerpR(rnd, 0.6, 0.82), seed: rnd() });
    }
    // the ball rolls up and away
    for (let i = 0; i < 16; i++) {
      pools.ball.add({ ground: GY, t: t + lerpR(rnd, 0.12, 0.5), life: lerpR(rnd, 0.7, 1.2), p0: [o.x + lerpR(rnd, -0.6, 0.6) * S, o.y + 1.3 * S, o.z + lerpR(rnd, -0.6, 0.6) * S],
        v: [lerpR(rnd, -0.6, 0.6), lerpR(rnd, 2.4, 4) * ss, lerpR(rnd, -0.6, 0.6)], acc: [wind[0], 0.6, wind[1]], drag: 1.2, s0: 0.9 * S, s1: 1.4 * S, alpha: 0.55, fadeIn: 0.05, heat: 0.62, seed: rnd() });
    }
    // dark smoke out of the ball, then a lingering column
    const ns = Math.round(38 * S);
    for (let i = 0; i < ns; i++) {
      const d = sphere(rnd, 0.3);
      pools.smoke.add({ ground: GY, t: t + lerpR(rnd, 0.16, 0.9), life: lerpR(rnd, 5, 9) * (linger / 9) + 2, p0: [o.x + d[0] * 0.8 * S, o.y + (0.7 + d[1] * 0.7) * S, o.z + d[2] * 0.8 * S],
        v: [d[0] * 1.6, lerpR(rnd, 1.6, 2.8) * ss, d[2] * 1.6], acc: [wind[0] * 0.6, 0.3, wind[1] * 0.6], drag: 0.9, s0: 1.0 * S, s1: lerpR(rnd, 3, 4.6) * S,
        alpha: 0.78, fadeIn: 0.04, color: [0.06, 0.055, 0.05].map((c) => c * lerpR(rnd, 0.8, 1.6)), seed: rnd() });
    }
    for (let b = t + 1; b < Math.min(duration, t + linger); b += 1 / 3) {
      const k = 1 - (b - t) / linger;
      pools.smoke.add({ ground: GY, t: b + rnd() * 0.3, life: lerpR(rnd, 4, 6.5), p0: [o.x + lerpR(rnd, -0.6, 0.6) * S, o.y + 0.3, o.z + lerpR(rnd, -0.6, 0.6) * S],
        v: [0, lerpR(rnd, 0.9, 1.5), 0], acc: [wind[0], 0.2, wind[1]], drag: 0.3, s0: 0.7 * S, s1: 2.6 * S, alpha: 0.5 * k + 0.12, fadeIn: 0.12,
        color: [0.13, 0.125, 0.12].map((c) => c * lerpR(rnd, 0.8, 1.2)), seed: rnd() });
    }
    // ground dust ring rolling out
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + rnd() * 0.2, sp = lerpR(rnd, 7, 11) * ss;
      pools.dust.add({ ground: GY, t: t + lerpR(rnd, 0.02, 0.08), life: lerpR(rnd, 1.6, 2.6), p0: [o.x + Math.cos(a) * 0.4 * S, gy + 0.5, o.z + Math.sin(a) * 0.4 * S],
        v: [Math.cos(a) * sp, lerpR(rnd, 0.2, 0.7), Math.sin(a) * sp], acc: [wind[0], 0.15, wind[1]], drag: 2.4, s0: 0.5 * S, s1: lerpR(rnd, 1.8, 2.6) * S,
        alpha: 0.5, fadeIn: 0.05, color: [0.4, 0.37, 0.33].map((c) => c * lerpR(rnd, 0.85, 1.15)), seed: rnd() });
    }
    // sparks and embers
    for (let i = 0; i < Math.round(70 * ss); i++) {
      const d = sphere(rnd, 0.25), sp = lerpR(rnd, 6, 14) * ss;
      pools.spark.add({ ground: GY, t: t + rnd() * 0.08, life: lerpR(rnd, 0.6, 1.5), p0: [o.x, o.y + 0.4 * S, o.z], v: [d[0] * sp, d[1] * sp, d[2] * sp], acc: [0, -G, 0], drag: 0.7,
        s0: 0.03, s1: 0.02, alpha: 1, seed: rnd() });
    }
    for (let b = t + 0.3; b < Math.min(duration, t + linger); b += 0.25) {
      pools.ember.add({ ground: GY, t: b + rnd() * 0.25, life: lerpR(rnd, 2, 3.5), p0: [o.x + lerpR(rnd, -1, 1) * S, gy + 0.1, o.z + lerpR(rnd, -1, 1) * S],
        v: [lerpR(rnd, -0.3, 0.3), lerpR(rnd, 0.6, 1.4), lerpR(rnd, -0.3, 0.3)], acc: [wind[0], 0, wind[1]], drag: 0.5, s0: 0.03, s1: 0.02, alpha: 1, heat: rnd(), seed: rnd() });
    }
    // debris: chunks that arc out, bounce once, slide and stay
    const nd = e.debris ?? 16;
    for (let i = 0; i < nd; i++) {
      const a = rnd() * Math.PI * 2, sz = lerpR(rnd, 0.06, 0.2) * ss, vh = lerpR(rnd, 2.5, 9) * ss, vy = lerpR(rnd, 2.5, 8) * ss, sy = lerpR(rnd, 0.3, 0.7);
      deb.add("rubble", { t, p0: [o.x, o.y + 0.4 * S, o.z], v: [Math.cos(a) * vh, vy, Math.sin(a) * vh], ground: gy, scale: [sz, sz * sy, sz * (0.6 + 0.4 * sy)],
        axis: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], spin: lerpR(rnd, 6, 14), color: [0.2, 0.185, 0.17].map((c) => c * lerpR(rnd, 0.65, 1.3)) });
    }
    // scorch on the ground (stays), a hot glow in it, the shock ring
    if (e.scorch !== false) {
      blotch ||= makeBlotchTexture(7);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x060504, map: blotch, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: true }));
      sc.rotation.set(-Math.PI / 2, 0, rnd() * Math.PI * 2);
      sc.scale.setScalar(4.2 * S);
      sc.position.set(o.x, gy + 0.012, o.z);
      sc.renderOrder = 5;
      decals.push({ mesh: sc, kind: "scorch", t });
      const hot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xff5a14, map: blotch, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
      hot.rotation.copy(sc.rotation);
      hot.scale.setScalar(2.4 * S);
      hot.position.set(o.x, gy + 0.02, o.z);
      hot.renderOrder = 6;
      decals.push({ mesh: hot, kind: "hot", t, linger });
    }
    // (no flat shock ring: a hard-edged disc read badly — the dust ring rolling out carries the shock)
    // light: the flash, then the ball's glow
    // (`light: [x, y, z]`: where the flash lights the set from — a blast behind a wall puts it where the flash comes out:
    //  the toon look lights a wall from behind too, a light inside a room glows through its wall as a ring)
    const lp = e.lightPower ?? 1;
    if (e.light !== false) lightSources.push({ pos: Array.isArray(e.light) ? new THREE.Vector3(...e.light) : o.clone().add(new THREE.Vector3(0, 1.1 * S, 0)), color: 0xffb070, k: (tt) => {
      const a = tt - t;
      const S15 = Math.pow(S, 1.5); // (a small charge lights far less: a door charge must not flood the wall)
      return a < 0 || a > 2 ? 0 : lp * (110 * S15 * Math.exp(-a * 9) + 45 * S15 * Math.exp(-a * 2.2));
    } });
    if (e.shake !== 0) shakes.push({ t, at: o, power: (e.shake ?? 1) * S });
    if (e.flash !== 0) flashes.push({ t, power: (e.flash ?? 1) * Math.min(1.4, S) });
    // the fire it leaves
    if (e.burn !== false) {
      const b = e.burn || {};
      addFire({ at: [o.x, gy, o.z], t: t + 0.15, until: t + (b.dur ?? 12), w: b.w ?? 1.3 * S, h: b.h ?? 0.9 * S, grow: 0.25, die: 2.5, smokeRate: 3 }, rnd);
    }
  }

  // ---------------------------------------------------------------- burning bodies (fire on the bones, char, smoulder)
  const anchors = []; // functions -> Vector3
  const chars = []; // { mats: [{ m, base, std }], tb, dur }
  const SL = ["head", "shoulderL", "shoulderR", "hipL", "hipR"];
  const wp = new THREE.Vector3();
  let anchorsWanted = 0;
  function addAnchor(fn) {
    anchorsWanted++;
    if (anchors.length >= ANCHORS) return -1;
    anchors.push(fn);
    return anchors.length - 1;
  }
  function charMaterials(root, cloneMap) {
    const mats = [];
    root.traverse((m) => {
      if (!m.isMesh || !m.material || (m.userData && m.userData.fxKind)) return;
      const list = Array.isArray(m.material) ? m.material : [m.material];
      const out = list.map((mat) => {
        let c = cloneMap.get(mat);
        if (!c) {
          c = mat.clone();
          const orig = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat);
          c.userData.uChar = { value: 0 };
          c.userData.uEmb = { value: 0 };
          const charU = c.userData.uChar, embU = c.userData.uEmb;
          const lit = !!c.emissive;
          c.onBeforeCompile = (sh, r) => {
            orig?.call(mat, sh, r);
            sh.uniforms.uChar = charU;
            sh.uniforms.uEmb = embU;
            sh.vertexShader = sh.vertexShader
              .replace("#include <common>", "#include <common>\nvarying vec3 vCharP;")
              .replace("#include <skinning_vertex>", "#include <skinning_vertex>\n\tvCharP = position;");
            const CH = `
              float cq = 0.55 * cvn(vCharP * 7.0) + 0.3 * cvn(vCharP * 15.0 + 3.1) + 0.15 * cvn(vCharP * 31.0 + 7.7);
              float cm = smoothstep(0.5, 0.56, cq + uChar * 0.95 - 0.5);
              float soot = uChar * 0.55;
              diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.35, soot);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.036, 0.03), cm * 0.95);
              float cedge = smoothstep(0.42, 0.5, cq + uChar * 0.95 - 0.5) * (1.0 - cm);
            `;
            const NOISE3 = `
              varying vec3 vCharP; uniform float uChar; uniform float uEmb;
              float ch31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
              float cvn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
                return mix(mix(mix(ch31(i), ch31(i + vec3(1,0,0)), f.x), mix(ch31(i + vec3(0,1,0)), ch31(i + vec3(1,1,0)), f.x), f.y),
                           mix(mix(ch31(i + vec3(0,0,1)), ch31(i + vec3(1,0,1)), f.x), mix(ch31(i + vec3(0,1,1)), ch31(i + vec3(1,1,1)), f.x), f.y), f.z); }
            `;
            sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + NOISE3);
            if (lit && sh.fragmentShader.includes("#include <emissivemap_fragment>")) {
              sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>",
                "#include <emissivemap_fragment>\n" + CH + "\ttotalEmissiveRadiance += vec3(1.0, 0.32, 0.06) * uEmb * cedge * 1.4;");
            } else if (sh.fragmentShader.includes("#include <color_fragment>")) {
              sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + CH);
            }
          };
          c.customProgramCacheKey = () => (key ? key() : "") + "|fxchar";
          c.needsUpdate = true;
          cloneMap.set(mat, c);
          mats.push(c);
        }
        return c;
      });
      m.material = Array.isArray(m.material) ? out : out[0];
    });
    return mats;
  }
  for (const [id, tr] of burners) {
    const fig = figures.get(id);
    if (!fig) continue;
    const rnd = makeRng(7000 + id.length * 31 + Math.round(tr.burns[0].t * 100));
    for (const bn of tr.burns) {
      const tb = bn.t, dur = bn.dur ?? 14;
      const fl = (b) => (b < tb ? 0 : b < tb + dur * 0.4 ? 1 : Math.max(0, 1 - (b - tb - dur * 0.4) / (dur * 0.6)));
      const slots = SL.filter((n) => fig[n]).map((n) => addAnchor(() => fig[n].getWorldPosition(wp)));
      // limbs this body loses: they fly off burning
      for (const pc of severs?.pieces || []) if (pc.id === id) slots.push(addAnchor(() => wp.setFromMatrixPosition(pc.group.matrix)));
      for (const sl of slots) {
        if (sl < 0) continue;
        for (let b = tb; b < Math.min(duration, tb + dur); b += 1 / 14) {
          const bt = b + rnd() / 14, k = fl(bt);
          if (k <= 0.03 || rnd() > 0.25 + 0.75 * k) continue;
          const s = lerpR(rnd, 0.26, 0.38) * (0.5 + 0.5 * k);
          pools.flame.add({ t: bt, life: lerpR(rnd, 0.3, 0.48), p0: [lerpR(rnd, -0.07, 0.07), lerpR(rnd, -0.04, 0.06), lerpR(rnd, -0.07, 0.07)], v: [lerpR(rnd, -0.1, 0.1), lerpR(rnd, 0.5, 0.9), lerpR(rnd, -0.1, 0.1)],
            acc: [wind[0] * 0.6, 0.6, wind[1] * 0.6], drag: 1, s0: s, s1: s * 0.25, alpha: 0.9, fadeIn: 0.08, heat: lerpR(rnd, 0.8, 1), seed: rnd(), anchor: sl });
        }
      }
      // smoke and smoulder off the body (follows the chest)
      const chest = slots.find((x) => x >= 0) ?? -1;
      // one mass of fire over the whole body (the anchors' tongues lick out of it)
      for (const sl of slots.slice(1, 5)) {
        if (sl == null || sl < 0) continue;
        for (let b = tb; b < Math.min(duration, tb + dur); b += 1 / 5) {
          const bt = b + rnd() / 5, k = fl(bt);
          if (k <= 0.05) continue;
          const s = lerpR(rnd, 0.5, 0.7) * (0.5 + 0.5 * k);
          pools.flame.add({ t: bt, life: lerpR(rnd, 0.5, 0.75), p0: [lerpR(rnd, -0.12, 0.12), lerpR(rnd, -0.05, 0.05), lerpR(rnd, -0.12, 0.12)], v: [0, lerpR(rnd, 0.6, 1.0), 0],
            acc: [wind[0] * 0.6, 0.5, wind[1] * 0.6], drag: 1.2, s0: s, s1: s * 0.4, alpha: 0.5, fadeIn: 0.1, heat: lerpR(rnd, 0.75, 0.9), seed: rnd(), anchor: sl });
        }
      }
      for (let b = tb + 0.4; b < Math.min(duration, tb + dur + 10); b += 1 / 3) {
        const bt = b + rnd() * 0.3, k = Math.max(fl(bt), bt < tb + dur + 10 ? 0.35 : 0);
        pools.smoke.add({ t: bt, life: lerpR(rnd, 2.4, 4), p0: [lerpR(rnd, -0.15, 0.15), 0.1, lerpR(rnd, -0.15, 0.15)], v: [0, lerpR(rnd, 0.5, 0.9), 0], acc: [wind[0], 0.15, wind[1]], drag: 0.3,
          s0: 0.25, s1: lerpR(rnd, 0.9, 1.4), alpha: 0.45 * k, fadeIn: 0.15, color: [0.09, 0.085, 0.08], seed: rnd(), anchor: chest });
      }
      for (let b = tb + 0.5; b < Math.min(duration, tb + dur + 8); b += 0.35) {
        const sl = slots[Math.floor(rnd() * slots.length)];
        if (sl < 0) continue;
        pools.ember.add({ t: b + rnd() * 0.35, life: lerpR(rnd, 1.2, 2.2), p0: [lerpR(rnd, -0.1, 0.1), 0, lerpR(rnd, -0.1, 0.1)], v: [lerpR(rnd, -0.3, 0.3), lerpR(rnd, 0.6, 1.4), lerpR(rnd, -0.3, 0.3)],
          acc: [wind[0], 0, wind[1]], drag: 0.5, s0: 0.03, s1: 0.015, alpha: 1, heat: rnd(), seed: rnd(), anchor: sl });
      }
      if (chest >= 0) {
        const seed = rnd() * 40, fn = anchors[chest];
        // (the light sits well above the body: a point light inside it would light the char up as if it were bright cloth)
        const lp = new THREE.Vector3();
        lightSources.push({ pos: () => lp.copy(fn()).add(new THREE.Vector3(0, 0.9, 0)), color: 0xff7a2a, k: (t) => 9 * fl(t) * (0.8 + 0.2 * Math.sin(t * 17 + seed)) });
      }
      if (bn.char !== false) {
        const cloneMap = new Map();
        const mats = charMaterials(fig.root, cloneMap);
        for (const pc of severs?.pieces || []) if (pc.id === id) mats.push(...charMaterials(pc.group, cloneMap));
        // spiky tufts of hair (cones on the head) burn off: they shrink away as the body chars
        const tufts = [];
        fig.root.traverse((m) => m.isMesh && m.geometry?.type === "ConeGeometry" && tufts.push({ m, s: m.scale.clone() }));
        chars.push({ mats, tb, dur, tufts });
      }
    }
  }

  // ---------------------------------------------------------------- build
  const rootOf = (id, tt) => (tracks?.get?.(id) ? rootAt(tracks.get(id), tt) : null);
  const brk = createBreakables({ scene, noInk, pools, deb, prefabs, prefabCtx, world, sceneSpec, wind, duration, tracks });
  const timeline = []; // { t, kind, at, power, until? } — for foley and the gates
  events.forEach((e0) => {
    const rnd = makeRng(1009 + e0._i * 7919);
    const at = e0.at != null ? fxPoint(e0.at, e0.t ?? 0, rootOf) : null;
    if (e0.at != null && !at && !e0.prefab) {
      console.warn(`[H3 fx] ${e0.kind} at t=${e0.t}: no actor "${e0.at?.actor}" — skipped`);
      return;
    }
    const e = at ? { ...e0, at } : e0;
    if (e.kind !== "burn" && !brk.kinds.includes(e.kind)) timeline.push({ t: e.t ?? 0, kind: e.kind, at: at && (at.length >= 3 ? at : [at[0], 0, at[1]]), power: e.kind === "explosion" ? e.size ?? 1 : e.w ?? 1, until: e.until });
    if (e.kind === "fire") addFire(e, rnd);
    else if (e.kind === "smoke") addSmoke(e, rnd);
    else if (e.kind === "explosion") addExplosion(e, rnd);
    else if (brk.kinds.includes(e.kind)) brk.add(e, rnd);
  });
  {
    const rnd = makeRng(4241);
    for (const q of puffs) {
      const n = q.n ?? 3, P = q.power ?? 1;
      for (let i = 0; i < n; i++) {
        const j = () => lerpR(rnd, -0.12, 0.12), back = -(q.speed || 0) * lerpR(rnd, 0.1, 0.3);
        if (q.kind === "spark") pools.spark.add({ ground: 0, t: q.t + rnd() * 0.04, life: lerpR(rnd, 0.25, 0.55), p0: [q.x + j(), 0.05, q.z + j()],
          v: [q.dir[0] * (q.speed || 0) * lerpR(rnd, 0.6, 1.1) + lerpR(rnd, -1.5, 1.5), lerpR(rnd, 0.8, 2.6) * P, q.dir[1] * (q.speed || 0) * lerpR(rnd, 0.6, 1.1) + lerpR(rnd, -1.5, 1.5)],
          acc: [0, -G, 0], drag: 0.8, s0: 0.09, s1: 0.04, alpha: 1, seed: rnd() });
        else pools.dust.add({ ground: 0, t: q.t + rnd() * 0.05, life: lerpR(rnd, 0.9, 1.7), p0: [q.x + j() * 2, 0.08, q.z + j() * 2],
          v: [q.dir[0] * back + lerpR(rnd, -0.7, 0.7) * P, lerpR(rnd, 0.3, 0.8), q.dir[1] * back + lerpR(rnd, -0.7, 0.7) * P], acc: [wind[0], 0.1, wind[1]], drag: 2.2,
          s0: 0.22 * P, s1: lerpR(rnd, 0.8, 1.3) * P, alpha: 0.36, fadeIn: 0.05, color: [0.42, 0.39, 0.35].map((c) => c * lerpR(rnd, 0.9, 1.1)), seed: rnd() });
      }
    }
  }
  const meshes = Object.values(pools).map((p) => p.build(scene, noInk)).filter(Boolean);
  // soft particles: the scene's depth (opaque things only), drawn by prepass() just before each frame
  const depthU = { tex: { value: null }, has: { value: 0 }, near: { value: 0.1 }, far: { value: 1000 } };
  for (const p of Object.values(pools)) p.useDepth(depthU);
  let depthRT = null, hideInPrepass = null, lastCam = null;
  const FX_LAYER = 30;
  const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false });
  const _sz = new THREE.Vector2();
  if (lightSources.length) pools.smoke.setWarm(0.2, 0.075, 0.02);

  for (const d of decals) {
    scene.add(d.mesh);
    noInk?.push(d.mesh);
  }
  deb.build();
  // light pool: fixed count from mount (the shader light count never changes between frames)
  const NL = Math.min(4, lightSources.length);
  const lights = [];
  for (let i = 0; i < NL; i++) {
    const L = new THREE.PointLight(0xff8a3a, 0, 22, 2);
    L.castShadow = false;
    scene.add(L);
    lights.push(L);
  }
  // full-screen flash (clip space: whatever the camera)
  let flashMesh = null;
  if (flashes.length) {
    // (corners in `aCorner`, `position` all zeros: a material-swapping pass draws nothing — see fx-core.js)
    const fg = new THREE.BufferGeometry();
    fg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(18), 3));
    fg.setAttribute("aCorner", new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), 2));
    flashMesh = new THREE.Mesh(fg, new THREE.ShaderMaterial({
      uniforms: { uK: { value: 0 } },
      vertexShader: "attribute vec2 aCorner; void main() { gl_Position = vec4(aCorner, 0.0, 1.0); }",
      fragmentShader: "uniform float uK; void main() { gl_FragColor = vec4(vec3(1.0, 0.82, 0.6) * uK, 1.0); }",
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    flashMesh.frustumCulled = false;
    flashMesh.renderOrder = 999;
    scene.add(flashMesh);
    noInk?.push(flashMesh);
  }

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3();
  const anchorPos = Array.from({ length: ANCHORS }, () => new THREE.Vector3());
  const tmpCol = new THREE.Color();
  const cand = [];

  return {
    apply(t) {
      for (const p of Object.values(pools)) p.setTime(t);
      // anchors follow the bodies (and the limbs that fly off)
      if (anchors.length) {
        for (const f of figures.values()) f.root.updateMatrixWorld(true);
        for (let i = 0; i < anchors.length; i++) anchorPos[i].copy(anchors[i]());
        for (const p of Object.values(pools)) p.setAnchors(anchorPos);
      }
      deb.apply(t);
      brk.apply(t);
      // decals
      for (const d of decals) {
        const a = t - d.t, m = d.mesh;
        if (d.kind === "scorch") m.material.opacity = a < 0 ? 0 : Math.min(0.85, a / 0.3);
        else if (d.kind === "hot") m.material.opacity = a < 0 ? 0 : Math.min(1, a / 0.1) * Math.exp(-a / Math.max(1, d.linger * 0.45)) * 0.9;
        else if (d.kind === "ring") {
          const k = a / 0.45;
          m.visible = a >= 0 && k < 1;
          if (m.visible) {
            m.scale.setScalar(0.3 + d.r * (1 - (1 - k) * (1 - k)));
            m.material.opacity = 0.55 * (1 - k);
          }
        }
      }
      // char
      for (const c of chars) {
        const a = t - c.tb;
        const ch = a < 0 ? 0 : Math.min(1, a / 1.6);
        const emb = a < 0 ? 0 : Math.min(1, a / 0.4) * (0.12 + 0.88 * Math.exp(-a / (c.dur * 0.35))) * (0.75 + 0.25 * Math.sin(t * 11.3));
        for (const tf of c.tufts || []) {
          const k = Math.max(1e-4, 1 - Math.max(0, (a - 0.4) / 1.4));
          tf.m.scale.copy(tf.s).multiplyScalar(k);
        }
        for (const m of c.mats) {
          m.userData.uChar.value = ch * 0.72;   // ~3/4 of the body black char, the rest sooty cloth with glowing rims
          m.userData.uEmb.value = emb;
        }
      }
      // lights: the strongest sources take the slots
      if (lights.length) {
        cand.length = 0;
        for (const s of lightSources) {
          const k = s.k(t);
          if (k > 0.05) cand.push({ s, k });
        }
        cand.sort((a, b) => b.k - a.k);
        lights.forEach((L, i) => {
          const c = cand[i];
          if (!c) {
            L.intensity = 0;
            return;
          }
          L.intensity = c.k;
          L.color.set(c.s.color);
          L.position.copy(typeof c.s.pos === "function" ? c.s.pos() : c.s.pos);
        });
      }
      if (flashMesh) {
        let k = 0;
        for (const f of flashes) {
          const a = t - f.t;
          if (a >= 0 && a < 0.4) k += f.power * 0.045 * Math.exp(-a * 16);
        }
        flashMesh.visible = k > 0.003;
        flashMesh.material.uniforms.uK.value = k;
      }
    },
    /**
     * Before the frame (after the camera is placed): draw the scene's depth for the soft particles. Hidden meanwhile:
     * the particles, the flash and everything see-through (glass must not hide the smoke behind it). Shadows are not
     * redrawn here (the frame itself does that).
     */
    prepass(renderer, camera) {
      if (!meshes.length || !renderer || !camera?.isPerspectiveCamera) return;
      renderer.getDrawingBufferSize(_sz);
      lastCam = camera;
      // (full size: at half size the occlusion of a sprite seen through a hole came out stair-stepped)
      const w = Math.max(1, _sz.x), h = Math.max(1, _sz.y);
      if (!depthRT || depthRT.width !== w || depthRT.height !== h) {
        depthRT?.dispose();
        depthRT = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h), depthBuffer: true });
        depthRT.texture.generateMipmaps = false;
        depthU.tex.value = depthRT.depthTexture;
      }
      if (!hideInPrepass) {
        hideInPrepass = [];
        scene.traverse((o) => {
          const m = o.material;
          if (!m) return;
          const list = Array.isArray(m) ? m : [m];
          if (o.userData?.fxKind || list.some((x) => x.transparent || x.blending === THREE.AdditiveBlending)) hideInPrepass.push(o);
        });
        if (flashMesh && !hideInPrepass.includes(flashMesh)) hideInPrepass.push(flashMesh);
      }
      const was = hideInPrepass.map((o) => o.visible);
      for (const o of hideInPrepass) o.visible = false;
      const prevOverride = scene.overrideMaterial, prevAuto = renderer.shadowMap.autoUpdate, prevRT = renderer.getRenderTarget(), prevBg = scene.background;
      scene.overrideMaterial = depthMat;
      renderer.shadowMap.autoUpdate = false;
      scene.background = null;
      renderer.setRenderTarget(depthRT);
      renderer.clear(true, true, false);
      renderer.render(scene, camera);
      renderer.setRenderTarget(prevRT);
      scene.overrideMaterial = prevOverride;
      scene.background = prevBg;
      renderer.shadowMap.autoUpdate = prevAuto;
      hideInPrepass.forEach((o, i) => (o.visible = was[i]));
      depthU.near.value = camera.near;
      depthU.far.value = camera.far;
      depthU.has.value = 1;
    },
    /**
     * The particles as a composer pass (cine look: after the AO, before bloom — cine.js addFxPass): the AO / ink of the
     * walls behind never darkens smoke or fire. The particles move to their own layer; occlusion comes from prepass depth.
     */
    overlayPass() {
      for (const p of Object.values(pools)) p.toOverlay(FX_LAYER);
      return {
        enabled: true, needsSwap: false, clear: false, renderToScreen: false,
        setSize() {},
        dispose() {},
        render(renderer, writeBuffer, readBuffer) {
          if (!lastCam || !meshes.length) return;
          const mask = lastCam.layers.mask, bg = scene.background, auto = renderer.autoClear, sh = renderer.shadowMap.autoUpdate;
          lastCam.layers.set(FX_LAYER);
          scene.background = null;
          renderer.autoClear = false;
          renderer.shadowMap.autoUpdate = false;
          renderer.setRenderTarget(readBuffer);
          renderer.render(scene, lastCam);
          lastCam.layers.mask = mask;
          scene.background = bg;
          renderer.autoClear = auto;
          renderer.shadowMap.autoUpdate = sh;
        },
      };
    },
    /** camera shake from explosions only (owner rule): moves the camera and its target together, seekable noise */
    shake(t, pos, look) {
      for (const s of shakes) {
        const a = t - s.t;
        if (a < 0 || a > 1.4) continue;
        const dist = pos.distanceTo(s.at);
        const amp = 0.11 * s.power * Math.exp(-a * 4.2) / Math.max(1, dist / 7);
        const nx = Math.sin(a * 61.3 + 1.1) * 0.6 + Math.sin(a * 97.1) * 0.4;
        const ny = Math.sin(a * 53.7 + 2.3) * 0.6 + Math.sin(a * 89.9 + 0.7) * 0.4;
        const nz = Math.sin(a * 47.9 + 4.1) * 0.5;
        pos.x += nx * amp;
        pos.y += ny * amp;
        pos.z += nz * amp * 0.5;
        look.x += nx * amp * 0.6;
        look.y += ny * amp * 0.6;
      }
    },
    stats() {
      return { ...Object.fromEntries(Object.entries(pools).map(([k, p]) => [k, p.count])), anchors: anchors.length, anchorsWanted, debris: deb.count, lights: lightSources.length };
    },
    /** what happens when (sorted): explosions, fires, smoke, bodies set alight — the foley pass and the gates read it */
    timeline() {
      return [...timeline, ...brk.timeline, ...burners.flatMap(([id, tr]) => tr.burns.map((b) => ({ t: b.t, kind: "burn", actor: id, until: b.t + (b.dur ?? 14) })))].sort((a, b) => a.t - b.t);
    },
    meshes,
  };
}
