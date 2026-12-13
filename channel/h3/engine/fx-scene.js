import * as THREE from "../vendor/three.module.js";
import { crowdInstHide, crowdInstDraw } from "./crowd-registry.js";
import { createPool, makeBlotchTexture, ANCHORS } from "./fx-core.js";
import { makeRng } from "./materials.js";
import { fxPoint, rootAt, evalTrack } from "./motion-track.js";
import { createDebris } from "./fx-debris.js";
import { createBreakables } from "./fx-break.js";
import { createCollapses, COLLAPSE_KINDS } from "./fx-collapse.js";
import { expandFx, flightAt, sheetPoly, polyCentre, inPoly, roomSmokeAt, gasCloud } from "./fx-expand.js";
import { vehicleFrame, vehicleAt, vehicleBox, vehicleFx, vehicleStateAt, applyVehicle, vehiclePoint } from "./motion-vehicle.js";
import { collectWaterSources, sprinklerHeads, resolveJetAt, castWaterRay, sprinklerSmokeFactor } from "./fx-water.js";
import { stuntDust } from "./bike-decor.js";
import { watercraftSpray } from "./watercraft-fx.js";
import { aircraftDownwashFx, aircraftTouchdownFx } from "./motion-aircraft.js";

/**
 * Scene FX (docs/h3-fx-roadmap.md F0–F4, first pass): fire, smoke columns, explosions with their aftermath, and
 * burning / charring bodies. Opt-in: `scene.fx: [ … ]` (scene time). A scene without it builds nothing.
 *
 *   { kind: "fire", at: [x, y?, z], t: 0, until, w: 0.8, h: 1.2, grow: 0.6, die: 1.2, smoke: true, embers: true, light: true }
 *   { kind: "smoke", at, t, until, w: 1, dark: 0.1, rate: 3 }                       a plume / column on its own
 *   { kind: "explosion", at, t, size: 1, debris: 16, linger: 9, scorch: true, shake: 1, flash: 1, light: true | false | [x, y, z], lightPower: 1, warm: false (its black smoke without the fire's under-glow — a long-lived column read orange-tan: car blasts),
 *     burn: { dur: 12, w, h } | false, zones: { r, r2, r3, sever, burn, burnDur } | false }
 *        the reactions of the bodies (thrown / knocked / jolt, limbs off, burning) are planned in motion-track.js
 *   { kind: "burn", t, actor, dur }  (in scene.contacts or scene.fx) — one actor set alight
 *   { kind: "grenade" | "molotov" | "fuel_sheet", … }  thrown things + fire on the ground: fx-expand.js (format + who burns)
 *   { kind: "room_smoke" | "smoke_grenade" | "tear_gas" | "dust_wave" | "motes" | "steam", … }  smoke, gas, dust (cluster 2):
 *        fx-expand.js (format + who coughs); explosion `wave: true` adds a dust_wave
 *   scene.fxWind = [x, z] (m/s², default [0.35, 0.05]) — where smoke drifts
 *   `at` everywhere: [x, z] on the ground, [x, y, z], or { actor, dx, dy, dz } = where that actor stands at the event's t
 *
 * Owner rules: soft and glowing (2026-12-09); cartoon, never gory — limbs come off like a doll's, bodies burn and char
 * with scorched patches; shake + flash only on a real explosion; smoke is a real layer over the figures (never a tint).
 * Every frame is a pure function of t: particles are closed-form in the shader, debris is closed-form on the CPU.
 */
export function createFxScene({ scene, figures, tracks, severs, noInk, sceneSpec, prefabs = null, prefabCtx = null, world = null, vehicles = null, crowdSim = null }) {
  // (a `burn` — in scene.fx or scene.contacts — is planned by motion-track.js and arrives here as tracks[id].burns)
  // (grenades / molotovs add the explosion / fuel sheet they make: the same expansion motion-track.js plans the bodies on)
  const XF = expandFx(sceneSpec.fx || [], (id, tt) => (tracks?.get?.(id) ? rootAt(tracks.get(id), tt) : null), sceneSpec.vehicles, sceneSpec.actors);
  const events = XF.fx.map((e, i) => ({ ...e, _i: i })).filter((e) => e.kind !== "burn");
  const burners = [...(tracks?.entries?.() || [])].filter(([, tr]) => tr.burns && tr.burns.length);
  const crowdBurners = crowdSim?.burners?.() || [];
  // (two-wheeler stunts kick up dust and strike sparks — bike-decor.js, wave 6c-2)
  const puffs = stuntDust(sceneSpec.vehicles);
  const wind = sceneSpec.fxWind || [0.35, 0.05];
  // (watercraft bow spray, prop wash churn, oar splashes — watercraft-fx.js)
  const waterSpray = watercraftSpray(sceneSpec.vehicles, sceneSpec.duration);
  // (helicopter rotor downwash dust / mist & fixed-wing touchdown tire smoke — motion-aircraft.js)
  const heliWash = aircraftDownwashFx(sceneSpec.vehicles, sceneSpec.duration, wind);
  const planeTouch = aircraftTouchdownFx(sceneSpec.vehicles, sceneSpec.duration, wind);
  // (a body smashed on the ground — squash.js track.flats with `ring`: a fall from a height — throws a low ring of dust)
  const rings = [...(tracks?.entries?.() || [])].flatMap(([id, tr]) => (tr.flats || []).filter((f) => f.ring).map((f) => ({ id, f })));
  // (electrocuted bodies — motion-track.js `shock` contacts: sparks at the wire, a blue flash, scorch + smoke; the arcs: shock.js)
  const shockers = [...(tracks?.entries?.() || [])].filter(([, tr]) => tr.shocks && tr.shocks.length);
  // (a head smashed flat — headsmash.js, track.heads: a puff of dust where it was hit)
  const smashes = [...(tracks?.entries?.() || [])].flatMap(([id, tr]) => (tr.heads || []).filter((h) => h.at).map((h) => ({ id, h })));
  if (!events.length && !burners.length && !crowdBurners.length && !puffs.length && !waterSpray.length && !heliWash.puffs.length && !planeTouch.puffs.length && !planeTouch.waterPuffs.length && !rings.length && !shockers.length && !smashes.length) return null;

  const G = 9.81;
  const pools = { ball: createPool("ball"), flame: createPool("flame"), smoke: createPool("smoke"), dust: createPool("dust"), spark: createPool("spark"), ember: createPool("ember"), glint: createPool("glint"), water: createPool("water") };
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
  // one brightness for all three channels (three draws, as before, so the random stream — and every stage's layout —
  // stays the same): a factor per channel tinted single puffs green or magenta (2026-12-10, demo 5.2 s / 6.2 s)
  const grey = (rgb, rnd, a, b) => {
    const k = (lerpR(rnd, a, b) + lerpR(rnd, a, b) + lerpR(rnd, a, b)) / 3;
    return rgb.map((c) => c * k);
  };
  const duration = sceneSpec.duration ?? 72.25;
  const _actCache = new Map();
  const actorsAt = (t) => {
    const key = Math.round(t * 20);
    if (_actCache.has(key)) return _actCache.get(key);
    const out = [];
    for (const [id, tr] of tracks?.entries?.() || []) {
      const r = rootAt(tr, t);
      if (r) {
        const sc = tr.dims?.scale ?? 1;
        const res = tr.segs ? evalTrack(tr, t, { noReach: true, noBite: true }) : null;
        const h = res && res.groundK > 0.5 ? 0.42 * sc : res && /crawl/.test(res.clip || "") ? 0.55 * sc : res && /crouch|kneel/.test(res.clip || "") ? 1.05 * sc : 1.7 * sc;
        out.push({ id, ...r, r: 0.36 * sc, h, cfg: sceneSpec.actors?.[id] });
      }
    }
    _actCache.set(key, out);
    return out;
  };
  const W = collectWaterSources({ fx: events, world, sceneSpec, actorsAt, vehicles: sceneSpec.vehicles, duration });
  function emitSuppressBurst(x, y, z, w, hit, rnd) {
    if (!hit) return;
    if (hit.steam) {
      const n = Math.min(28, Math.max(8, Math.round(12 + w * 8)));
      for (let i = 0; i < n; i++) {
        pools.smoke.add({ ground: y, t: hit.tHit + rnd() * 0.45, life: lerpR(rnd, 1.4, 2.5),
          p0: [x + lerpR(rnd, -0.35, 0.35) * Math.max(0.4, w), y + 0.08, z + lerpR(rnd, -0.35, 0.35) * Math.max(0.4, w)],
          v: [lerpR(rnd, -0.25, 0.25), lerpR(rnd, 0.75, 1.45), lerpR(rnd, -0.25, 0.25)], acc: [wind[0] * 0.5, 0.35, wind[1] * 0.5], drag: 0.75,
          s0: 0.22 + w * 0.14, s1: 0.95 + w * 0.45, alpha: 0.26, fadeIn: 0.08, heat: 0.22,
          color: grey([0.82, 0.85, 0.88], rnd, 0.92, 1.06), seed: rnd() });
      }
      timeline.push({ t: hit.tHit, kind: "steam", at: [x, y, z], power: Math.max(0.5, w), until: Math.min(duration, hit.tOut + 1.8) });
    } else if (hit.with === "dirt") {
      for (let i = 0; i < 12; i++) {
        pools.dust.add({ ground: y, t: hit.tHit + rnd() * 0.15, life: lerpR(rnd, 1.0, 1.8), p0: [x + lerpR(rnd, -0.3, 0.3), y + 0.08, z + lerpR(rnd, -0.3, 0.3)],
          v: [lerpR(rnd, -0.8, 0.8), lerpR(rnd, 0.3, 0.9), lerpR(rnd, -0.8, 0.8)], acc: [0, -0.4, 0], drag: 1.6,
          s0: 0.22, s1: 0.75, alpha: 0.42, fadeIn: 0.04, color: grey([0.28, 0.21, 0.14], rnd, 0.85, 1.15), seed: rnd() });
      }
    } else if (hit.with === "stomp") {
      for (let i = 0; i < 8; i++) {
        pools.spark.add({ ground: y, t: hit.tHit + rnd() * 0.1, life: lerpR(rnd, 0.3, 0.6), p0: [x + lerpR(rnd, -0.25, 0.25), y + 0.05, z + lerpR(rnd, -0.25, 0.25)],
          v: [lerpR(rnd, -1.6, 1.6), lerpR(rnd, 0.6, 2.0), lerpR(rnd, -1.6, 1.6)], acc: [0, -9.81, 0], drag: 0.9, s0: 0.03, s1: 0.015, alpha: 0.9, color: [1.0, 0.62, 0.24], seed: rnd() });
      }
    }
  }

  // ---------------------------------------------------------------- fire (also the fire an explosion leaves)
  function addFire(e, rnd) {
    const o = posOf(e.at, e.ground ?? 0), GY = e.ground ?? (e.at.length >= 3 ? 0 : o.y);
    const w = e.w ?? 0.8, h = e.h ?? 1.2, t0 = e.t ?? 0;
    let t1 = Math.min(e.until ?? duration, duration), grow = e.grow ?? 0.6, die = e.die ?? 1.2;
    const hit = W.hitFireAt(o.x, o.y, o.z, t0, t1, e);
    if (hit && hit.tOut < t1) {
      t1 = hit.tOut;
      die = Math.min(die, hit.dieDur ?? 0.7);
      emitSuppressBurst(o.x, o.y, o.z, w, hit, rnd);
    }
    const rate = e.rate ?? 22 * (0.55 + w * 0.65); // a wide fire has MORE tongues, not fatter ones
    const E = (t) => env(t, t0, t1, grow, die);
    for (let b = t0; b < t1; b += 1 / rate) {
      const bt = b + rnd() / rate, k = E(bt);
      if (k <= 0.02 || rnd() > 0.35 + 0.65 * k) continue;
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * w * 0.5;
      const s = lerpR(rnd, 0.32, 0.5) * Math.min(1.4, 0.45 + w * 0.55) * (0.6 + 0.4 * k);
      pools.flame.add({ ground: GY, t: bt, life: lerpR(rnd, 0.4, 0.68) * (0.65 + 0.35 * h), p0: [o.x + Math.cos(a) * rr, o.y + 0.05, o.z + Math.sin(a) * rr],
        v: [lerpR(rnd, -0.15, 0.15), h * lerpR(rnd, 1.25, 1.9) * (0.6 + 0.4 * k), lerpR(rnd, -0.15, 0.15)], acc: [wind[0] * 0.8, 0.9, wind[1] * 0.8], drag: 1.1,
        s0: s, s1: s * 0.28, alpha: 0.95, fadeIn: 0.06, heat: lerpR(rnd, 0.8, 0.97), seed: rnd() });
    }
    // the core: wide low tongues that fill the gaps between the licking ones (one mass, also close to the lens)
    for (let b = t0; b < (e.core === false ? t0 : t1); b += 1 / 18) {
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
          s0: 0.45 + w * 0.5, s1: 1.6 + w * 1.6, alpha: 0.55 * k, fadeIn: 0.12, color: grey([0.07, 0.065, 0.06], rnd, 0.85, 1.25), seed: rnd() });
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
        v: [0, lerpR(rnd, 0.8, 1.3), 0], acc: [wind[0], 0.2, wind[1]], drag: 0.3, s0: 0.6 * w, s1: 2.4 * w + 0.6, alpha: e.alpha ?? 0.6, fadeIn: 0.15, heat: e.heat ?? 1,
        color: grey([dark, dark * 0.96, dark * 0.92], rnd, 0.85, 1.3), seed: rnd() });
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
        alpha: 0.36, fadeIn: 0.015, heat: lerpR(rnd, 0.56, 0.76), seed: rnd() });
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
        alpha: 0.78, fadeIn: 0.04, color: grey([0.06, 0.055, 0.05], rnd, 0.8, 1.6), heat: e.warm === false ? 0.98 : 1, seed: rnd() });
    }
    for (let b = t + 1; b < Math.min(duration, t + linger); b += 1 / 3) {
      const k = 1 - (b - t) / linger;
      pools.smoke.add({ ground: GY, t: b + rnd() * 0.3, life: lerpR(rnd, 4, 6.5), p0: [o.x + lerpR(rnd, -0.6, 0.6) * S, o.y + 0.3, o.z + lerpR(rnd, -0.6, 0.6) * S],
        v: [0, lerpR(rnd, 0.9, 1.5), 0], acc: [wind[0], 0.2, wind[1]], drag: 0.3, s0: 0.7 * S, s1: 2.6 * S, alpha: 0.5 * k + 0.12, fadeIn: 0.12,
        color: grey([0.13, 0.125, 0.12], rnd, 0.8, 1.2), seed: rnd() });
    }
    // ground dust ring rolling out
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + rnd() * 0.2, sp = lerpR(rnd, 7, 11) * ss;
      pools.dust.add({ ground: GY, t: t + lerpR(rnd, 0.02, 0.08), life: lerpR(rnd, 1.6, 2.6), p0: [o.x + Math.cos(a) * 0.4 * S, gy + 0.5, o.z + Math.sin(a) * 0.4 * S],
        v: [Math.cos(a) * sp, lerpR(rnd, 0.2, 0.7), Math.sin(a) * sp], acc: [wind[0], 0.15, wind[1]], drag: 2.4, s0: 0.5 * S, s1: lerpR(rnd, 1.8, 2.6) * S,
        alpha: 0.5, fadeIn: 0.05, color: grey([0.4, 0.37, 0.33], rnd, 0.85, 1.15), seed: rnd() });
    }
    // sparks and embers
    for (let i = 0; i < Math.round(70 * ss); i++) {
      const d = sphere(rnd, 0.25), sp = lerpR(rnd, 6, 14) * ss;
      pools.spark.add({ ground: GY, t: t + rnd() * 0.08, life: lerpR(rnd, 0.6, 1.5), p0: [o.x, o.y + 0.4 * S, o.z], v: [d[0] * sp, d[1] * sp, d[2] * sp], acc: [0, -G, 0], drag: 0.7,
        s0: 0.03, s1: 0.02, alpha: 1, color: [1.0, 0.68, 0.32], seed: rnd() });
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
        axis: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], spin: lerpR(rnd, 6, 14), color: grey([0.2, 0.185, 0.17], rnd, 0.65, 1.3) });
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
      const hot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffa040, map: blotch, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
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
      return a < 0 || a > 2 ? 0 : lp * (78 * S15 * Math.exp(-a * 9) + 40 * S15 * Math.exp(-a * 2.2)); // (110 blew the core white)
    } });
    if (e.shake !== 0) shakes.push({ t, at: o, power: (e.shake ?? 1) * S });
    if (e.flash !== 0) flashes.push({ t, power: (e.flash ?? 1) * Math.min(1.4, S) });
    // the fire it leaves
    if (e.burn !== false) {
      const b = e.burn || {};
      // (the same low carpet as a fuel sheet, in a disc — the older tall fire unit read as campfire cones; the scorch is the mark)
      const R = 0.6 * (b.w ?? 1.3 * S), hh = b.h ?? 0.8 * S, tEnd = Math.min(duration, t + (b.dur ?? 12)), env0 = [], sms = [];
      for (let x = -R; x <= R; x += 0.55) {
        for (let z = -R; z <= R; z += 0.55) {
          const px = x + lerpR(rnd, -0.15, 0.15), pz = z + lerpR(rnd, -0.15, 0.15), d = Math.hypot(px, pz);
          if (d > R) continue;
          const tp = t + 0.15 + d / 8;
          let tu = tEnd - d * 0.6 + lerpR(rnd, -0.6, 0.4), unitDie = 2.5;
          const hit = W.hitFireAt(o.x + px, gy, o.z + pz, tp, Math.min(duration, tu), e);
          if (hit && hit.tOut < tu) {
            tu = hit.tOut; unitDie = Math.min(unitDie, hit.dieDur ?? 0.7);
            if (rnd() < 0.35) emitSuppressBurst(o.x + px, gy, o.z + pz, 0.35, hit, rnd);
          }
          env0.push((tt) => env(tt, tp, tu, 0.3, unitDie));
          sms.push(carpetUnit(o.x + px, o.z + pz, tp, tu, { h: hh, die: unitDie, burnt: false, gy }, rnd));
        }
      }
      const n0 = Math.max(1, env0.length), A0 = Math.max(1, n0 * 0.3);
      lightSources.push({ pos: o.clone().add(new THREE.Vector3(0, 1.5, 0)), color: 0xff8a3a, k: (tt) => (tt < t + 0.3 ? 0 : 7 * Math.sqrt(A0) * ((env0.reduce((a, f) => a + f(tt), 0) + 1.2 * sms.reduce((a, f) => a + f(tt), 0)) / n0) * (0.82 + 0.1 * Math.sin(tt * 11.3) + 0.08 * Math.sin(tt * 26.1))) });
      addSmoke({ at: [o.x, hh * 0.9 + gy, o.z], t: t + 0.6, until: tEnd, w: Math.min(1.6, 0.5 + R * 0.5), dark: 0.08, rate: 3 }, rnd);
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
            acc: [wind[0] * 0.6, 0.6, wind[1] * 0.6], drag: 1, s0: s, s1: s * 0.25, alpha: 0.82, fadeIn: 0.08, heat: lerpR(rnd, 0.62, 0.86), seed: rnd(), anchor: sl });
        }
      }
      // smoke and smoulder off the body (follows the chest)
      const chest = slots.find((x) => x >= 0) ?? -1;
      // one mass of fire over the whole body (the anchors' tongues lick out of it)
      for (const sl of slots.slice(1, 5)) {
        if (sl == null || sl < 0) continue;
        for (let b = tb; b < Math.min(duration, tb + dur); b += 1 / 8) {
          const bt = b + rnd() / 8, k = fl(bt);
          if (k <= 0.05) continue;
          const s = lerpR(rnd, 0.62, 0.88) * (0.5 + 0.5 * k);
          pools.flame.add({ t: bt, life: lerpR(rnd, 0.5, 0.75), p0: [lerpR(rnd, -0.2, 0.2), lerpR(rnd, -0.05, 0.05), lerpR(rnd, -0.2, 0.2)], v: [0, lerpR(rnd, 0.6, 1.0), 0],
            acc: [wind[0] * 0.6, 0.5, wind[1] * 0.6], drag: 1.2, s0: s, s1: s * 0.4, alpha: 0.42, fadeIn: 0.1, heat: lerpR(rnd, 0.6, 0.76), seed: rnd(), anchor: sl });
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

  // ---------------------------------------------------------------- electrocuted (owner 2026-12-10, docs/h3-death-kinds.md)
  for (const [id, tr] of shockers) {
    const fig = figures.get(id);
    if (!fig) continue;
    for (const ev of tr.shocks) {
      const rnd = makeRng(8300 + id.length * 37 + Math.round(ev.t * 100)), P = ev.high ? 1 : 0.5, t0 = ev.t, t1 = Math.min(duration, ev.t + ev.dur);
      const at = new THREE.Vector3(...ev.at);
      // sparks off where it goes in, all the time the current runs (a burst at the first touch)
      for (let b = t0; b < t1; b += 1 / (36 * P)) {
        const n = b < t0 + 0.1 ? 4 : 1;
        for (let i = 0; i < n; i++) {
          const a = rnd() * Math.PI * 2, sp = lerpR(rnd, 1.2, 3.6) * (0.6 + 0.4 * P);
          pools.spark.add({ ground: 0, t: b + rnd() / (36 * P), life: lerpR(rnd, 0.2, 0.5), p0: [at.x, at.y, at.z], v: [Math.cos(a) * sp, lerpR(rnd, 0.2, 2.6), Math.sin(a) * sp],
            acc: [0, -G, 0], drag: 0.9, s0: 0.035, s1: 0.015, alpha: 1, color: [1, 1.05, 1.25], seed: rnd() });
        }
      }
      // a blue-white flash that flickers with the current (a light at the wire, one at the chest)
      const seed = rnd() * 50, flick = (tt) => (tt < t0 || tt > t1 ? 0 : 0.55 + 0.45 * Math.abs(Math.sin(tt * 61 + seed) * Math.sin(tt * 23.7 + seed * 2)));
      lightSources.push({ pos: at.clone().add(new THREE.Vector3(0, 0.35, 0)), color: 0x9cd2ff, k: (tt) => 9 * P * flick(tt) });
      const chestFn = () => fig.upperChest.getWorldPosition(new THREE.Vector3());
      lightSources.push({ pos: chestFn, color: 0x7fbfff, k: (tt) => 8 * P * flick(tt + 0.013) });
      // scorched (not burnt): a quick light char, a faint glow at the rims; thin smoke off the chest for a few seconds
      if (ev.high) {
        const cloneMap = new Map();
        chars.push({ mats: charMaterials(fig.root, cloneMap), tb: t0 + 0.15, dur: 1.6, max: 0.5, ramp: 0.8, emb: 0.12, tufts: [] }); // (soot, hardly any glowing rims: not a burn)
        const chest = addAnchor(() => fig.upperChest.getWorldPosition(wp));
        const head = addAnchor(() => fig.head.getWorldPosition(wp));
        for (let b = t0 + 0.3; b < Math.min(duration, t1 + 5); b += 0.22) {
          const sl = rnd() < 0.5 ? chest : head;
          if (sl < 0) continue;
          const k = b < t1 ? 1 : Math.max(0, 1 - (b - t1) / 5);
          pools.smoke.add({ t: b + rnd() * 0.2, life: lerpR(rnd, 1.6, 2.6), p0: [lerpR(rnd, -0.1, 0.1), 0.05, lerpR(rnd, -0.1, 0.1)], v: [0, lerpR(rnd, 0.4, 0.7), 0], acc: [wind[0], 0.12, wind[1]], drag: 0.4,
            s0: 0.12, s1: lerpR(rnd, 0.5, 0.8), alpha: 0.32 * k, fadeIn: 0.15, color: [0.32, 0.32, 0.33], seed: rnd(), anchor: sl });
        }
      }
    }
  }

  // Crowd mass burns (crowd-sim.js): baked world positions along each burning member's stagger/crumple path — uses 0 bone anchors
  if (crowdBurners.length) {
    const crRnd = makeRng(9100 + crowdBurners.length * 17);
    const rateScale = Math.min(1, 18 / crowdBurners.length);
    const stepF = 1 / (8 * rateScale);
    for (const cb of crowdBurners) {
      const tb = cb.t, dur = cb.dur ?? 8;
      const fl = (b) => (b < tb ? 0 : b < tb + dur * 0.4 ? 1 : Math.max(0, 1 - (b - tb - dur * 0.4) / (dur * 0.6)));
      for (let b = tb; b < Math.min(duration, tb + dur); b += stepF) {
        const bt = b + crRnd() * stepF, k = fl(bt);
        if (k <= 0.04) continue;
        const p = cb.posAt(bt);
        const s = lerpR(crRnd, 0.42, 0.72) * (0.5 + 0.5 * k);
        pools.flame.add({ ground: 0, t: bt, life: lerpR(crRnd, 0.36, 0.56), p0: [p[0] + lerpR(crRnd, -0.14, 0.14), p[1] + lerpR(crRnd, -0.08, 0.14), p[2] + lerpR(crRnd, -0.14, 0.14)],
          v: [lerpR(crRnd, -0.1, 0.1), lerpR(crRnd, 0.55, 0.95), lerpR(crRnd, -0.1, 0.1)], acc: [wind[0] * 0.6, 0.55, wind[1] * 0.6], drag: 1.1,
          s0: s, s1: s * 0.32, alpha: 0.55, fadeIn: 0.08, heat: lerpR(crRnd, 0.62, 0.8), seed: crRnd() });
      }
      for (let b = tb + 0.4; b < Math.min(duration, tb + dur + 6); b += 0.65 / rateScale) {
        const bt = b + crRnd() * 0.3, k = Math.max(fl(bt), bt < tb + dur + 6 ? 0.3 : 0);
        const p = cb.posAt(bt);
        pools.smoke.add({ ground: 0, t: bt, life: lerpR(crRnd, 2.2, 3.6), p0: [p[0] + lerpR(crRnd, -0.15, 0.15), p[1] + 0.15, p[2] + lerpR(crRnd, -0.15, 0.15)],
          v: [0, lerpR(crRnd, 0.5, 0.85), 0], acc: [wind[0], 0.15, wind[1]], drag: 0.3, s0: 0.28, s1: lerpR(crRnd, 0.95, 1.45), alpha: 0.36 * k, fadeIn: 0.15, color: [0.09, 0.085, 0.08], seed: crRnd() });
      }
      for (let b = tb + 0.5; b < Math.min(duration, tb + dur + 5); b += 0.7 / rateScale) {
        const bt = b + crRnd() * 0.35, p = cb.posAt(bt);
        pools.ember.add({ ground: 0, t: bt, life: lerpR(crRnd, 1.1, 2.0), p0: [p[0] + lerpR(crRnd, -0.16, 0.16), p[1] + 0.1, p[2] + lerpR(crRnd, -0.16, 0.16)],
          v: [lerpR(crRnd, -0.25, 0.25), lerpR(crRnd, 0.5, 1.2), lerpR(crRnd, -0.25, 0.25)], acc: [wind[0], 0, wind[1]], drag: 0.5, s0: 0.03, s1: 0.015, alpha: 0.9, heat: crRnd(), seed: crRnd() });
      }
    }
    // Single aggregated light source for burning crowd cluster
    const crLightP = new THREE.Vector3();
    lightSources.push({
      pos: (t) => {
        let sx = 0, sz = 0, n = 0;
        for (const cb of crowdBurners) {
          if (t >= cb.t && t < cb.t + (cb.dur ?? 8)) {
            const p = cb.posAt(t);
            sx += p[0]; sz += p[2]; n++;
          }
        }
        return n ? crLightP.set(sx / n, 1.4, sz / n) : crLightP;
      },
      color: 0xff7a2a,
      k: (t) => {
        let active = 0;
        for (const cb of crowdBurners) if (t >= cb.t && t < cb.t + (cb.dur ?? 8)) active++;
        return active ? Math.min(18, 6 * Math.sqrt(active)) * (0.8 + 0.2 * Math.sin(t * 14.3)) : 0;
      },
    });
  }

  // ---------------------------------------------------------------- build
  const rootOf = (id, tt) => (tracks?.get?.(id) ? rootAt(tracks.get(id), tt) : null);
  const clp = createCollapses({ scene, noInk, pools, deb, prefabCtx, wind, shakes });
  const brk = createBreakables({ scene, noInk, pools, deb, prefabs, prefabCtx, world, sceneSpec: { ...sceneSpec, fx: XF.fx }, wind, duration, tracks });
  const movers = []; // (t) => …  things that move on their own (a grenade, a bottle): run first in apply()
  const handOf = (id) => {
    const f = figures?.get?.(id);
    return f && f.handR ? (v) => (f.root.updateMatrixWorld(true), f.handR.getWorldPosition(v)) : null;
  };

  // ---------------------------------------------------------------- a grenade: in the hand, the arc, a hop, a roll, the blast
  function addGrenade(e, rnd) {
    const g = e._g, hand = e.by ? handOf(e.by) : null, tShow = e.t - 0.55;
    const nade = new THREE.Group();
    // (sized for this rig — a head 45 cm across: a true 9 cm grenade vanishes in the hand)
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshStandardMaterial({ color: 0x66783a, roughness: 0.55 }));
    body.scale.set(1, 1.3, 1);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.11, 0.016), new THREE.MeshStandardMaterial({ color: 0xa9aca4, roughness: 0.35, metalness: 0.6 }));
    lever.position.set(0.08, 0.04, 0);
    nade.add(body, lever);
    nade.traverse((m) => m.isMesh && (m.castShadow = true));
    scene.add(nade);
    const v = new THREE.Vector3();
    movers.push((t) => {
      nade.visible = t >= tShow && t < e._boom;
      if (!nade.visible) return;
      if (t < e.t && hand) hand(v);
      else v.fromArray(flightAt(g, t).p);
      nade.position.copy(v);
      const sp = t < e.t ? 0 : flightAt(g, t).spin;
      nade.rotation.set(sp, sp * 0.4, 0);
    });
    for (const [tt, p] of [[g.tLand, g.p1], [g.tHop, g.pHop]]) {
      for (let i = 0; i < 10; i++) {
        const a = rnd() * Math.PI * 2;
        pools.dust.add({ ground: 0, t: tt + rnd() * 0.05, life: lerpR(rnd, 1.0, 1.7), p0: [p[0], 0.06, p[2]], v: [Math.cos(a) * 1.1, lerpR(rnd, 0.2, 0.5), Math.sin(a) * 1.1], acc: [wind[0], 0.05, wind[1]], drag: 2,
          s0: 0.3, s1: 1.35, alpha: tt === g.tLand ? 0.62 : 0.4, fadeIn: 0.04, color: [0.62, 0.59, 0.54], seed: rnd() });
      }
    }
    timeline.push({ t: e.t, kind: "grenade_throw", at: g.p0, power: 1 }, { t: g.tLand, kind: "grenade_land", at: g.p1, power: 1 });
  }

  // ---------------------------------------------------------------- a molotov: lit in the hand, a spinning bottle, the smash
  function addMolotov(e, rnd) {
    const g = e._g, hand = e.by ? handOf(e.by) : null, tLit = e.t - 0.9;
    const bottle = new THREE.Group();
    const glass = new THREE.MeshStandardMaterial({ color: 0x4f6b2e, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.88 });
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.15, 12), glass);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.03, 0.07, 10), glass);
    b2.position.y = 0.11;
    const rag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.02), new THREE.MeshStandardMaterial({ color: 0xcdb98e, roughness: 0.9 }));
    rag.position.set(0.008, 0.165, 0);
    rag.rotation.z = 0.4;
    bottle.add(b1, b2, rag);
    bottle.traverse((m) => m.isMesh && (m.castShadow = true));
    scene.add(bottle);
    const v = new THREE.Vector3(), ragW = new THREE.Vector3();
    movers.push((t) => {
      bottle.visible = t >= tLit - 0.3 && t < g.tLand;
      if (!bottle.visible) return ragW.set(0, -50, 0);
      if (t < e.t && hand) hand(v);
      else v.fromArray(flightAt(g, t).p);
      bottle.position.copy(v);
      const sp = t < e.t ? 0 : flightAt(g, t).spin;
      bottle.rotation.set(t < e.t ? 0 : sp, 0, t < e.t ? 0.3 : sp * 0.3);
      bottle.updateMatrixWorld(true);
      rag.getWorldPosition(ragW);
    });
    const ai = addAnchor(() => ragW);
    if (ai >= 0) {
      for (let b = tLit; b < g.tLand; b += 1 / 30) {
        const s = lerpR(rnd, 0.08, 0.13);
        pools.flame.add({ t: b + rnd() / 30, life: lerpR(rnd, 0.16, 0.28), p0: [lerpR(rnd, -0.015, 0.015), 0.01, lerpR(rnd, -0.015, 0.015)], v: [lerpR(rnd, -0.1, 0.1), lerpR(rnd, 0.6, 1.0), lerpR(rnd, -0.1, 0.1)],
          acc: [wind[0] * 0.5, 0.5, wind[1] * 0.5], drag: 1, s0: s, s1: s * 0.3, alpha: 0.8, fadeIn: 0.04, heat: lerpR(rnd, 0.62, 0.8), seed: rnd(), anchor: ai });
      }
      const lp = new THREE.Vector3();
      lightSources.push({ pos: () => lp.copy(ragW).add(new THREE.Vector3(0, 0.45, 0)), color: 0xff8a3a, k: (t) => (t >= tLit && t < g.tLand ? 0.35 * (0.85 + 0.15 * Math.sin(t * 23)) : 0) }); // (close to the face: more blew it out)
    }
    // the smash: bottle glass, a burst of flame, sparks (the pool of fire is the fuel_sheet the expansion added)
    const P = new THREE.Vector3(g.p1[0], 0.06, g.p1[2]);
    for (let i = 0; i < 18; i++) {
      const a = rnd() * Math.PI * 2, sp = lerpR(rnd, 1.2, 3.2), s = lerpR(rnd, 0.05, 0.1);
      deb.add("glass", { t: g.tLand + rnd() * 0.02, p0: P.toArray(), v: [Math.cos(a) * sp, lerpR(rnd, 0.6, 2.2), Math.sin(a) * sp], ground: 0, scale: [s, 0.004, s * lerpR(rnd, 0.6, 1.3)],
        q0: new THREE.Quaternion(), axis: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], spin: lerpR(rnd, 8, 18), color: [0.2, 0.46, 0.18].map((c) => c * lerpR(rnd, 0.85, 1.3)), flip: rnd() < 0.5 });
    }
    for (let i = 0; i < 16; i++) {
      const d = sphere(rnd, 0.4), sp = lerpR(rnd, 0.8, 2.2);
      pools.ball.add({ t: g.tLand + rnd() * 0.06, life: lerpR(rnd, 0.45, 0.8), p0: [P.x + d[0] * 0.15, 0.2, P.z + d[2] * 0.15], v: [d[0] * sp, lerpR(rnd, 1.2, 2.6), d[2] * sp], acc: [wind[0], 1.2, wind[1]], drag: 2.2,
        s0: lerpR(rnd, 0.35, 0.55), s1: lerpR(rnd, 0.7, 1.1), alpha: 0.38, fadeIn: 0.03, heat: lerpR(rnd, 0.55, 0.72), seed: rnd() });
    }
    for (let i = 0; i < 10; i++) {
      const a = rnd() * Math.PI * 2, sp = lerpR(rnd, 2, 4.5);
      pools.spark.add({ ground: 0, t: g.tLand, life: lerpR(rnd, 0.25, 0.6), p0: [P.x, 0.12, P.z], v: [Math.cos(a) * sp, lerpR(rnd, 0.5, 2.5), Math.sin(a) * sp], acc: [0, -9.81, 0], drag: 0.8, s0: 0.025, s1: 0.015, alpha: 1, seed: rnd() });
    }
    timeline.push({ t: e.t, kind: "molotov_throw", at: g.p0, power: 1 }, { t: g.tLand, kind: "molotov_smash", at: g.p1, power: 1 });
  }

  // ---------------------------------------------------------------- one unit of fire on the ground (fuel sheet, blast leftover)
  // A LOW soft carpet of round `ball` puffs; tongues only on ~30 % of the units, in tall clumps (2026-12-10: tongues on every
  // unit read as rows of campfires, short ones as candles); a glow on the ground under it; the burnt mark it leaves; when it
  // dies, an ember bed that glows on for a few seconds (a dark frame after the fire showed nothing). Returns smoulder(t).
  let unitPlane = null;
  function carpetUnit(px, pz, tp, tu, { h = 0.8, die = 2, burnt = true, gy = 0 }, rnd) {
    unitPlane ||= new THREE.PlaneGeometry(1, 1);
    blotch ||= makeBlotchTexture(7);
    const E = (t) => env(t, tp, tu, 0.3, die);
    const sm = (t) => (t < tu ? 0 : 0.17 * Math.exp(-(t - tu) / 3.2));
    if (tp >= duration) return sm;
    for (let b = tp; b < Math.min(duration, tu + die); b += 1 / 5) {
      const bt = b + rnd() / 5, k = E(bt);
      if (k <= 0.03) continue;
      const s0 = lerpR(rnd, 0.5, 0.72) * (0.55 + 0.45 * k);
      pools.ball.add({ ground: gy, t: bt, life: lerpR(rnd, 0.6, 0.95), p0: [px + lerpR(rnd, -0.22, 0.22), gy + 0.12, pz + lerpR(rnd, -0.22, 0.22)], v: [0, h * lerpR(rnd, 0.3, 0.5), 0],
        acc: [wind[0] * 0.5, 0.15, wind[1] * 0.5], drag: 1.8, s0, s1: s0 * 0.75, alpha: 0.24, fadeIn: 0.1, heat: lerpR(rnd, 0.46, 0.6), seed: rnd() });
    }
    // (tongues: only a few units carry a tall clump — about one in twelve; small tongues anywhere read as candles)
    const tall = rnd() < 0.92 ? 0 : lerpR(rnd, 1.1, 1.7), rate = 4;
    for (let b = tp; b < (tall ? Math.min(duration, tu) : tp); b += 1 / rate) {
      const bt = b + rnd() / rate, k = E(bt);
      if (k <= 0.1 || rnd() > 0.4 + 0.6 * k) continue;
      const s = lerpR(rnd, 0.4, 0.55);
      pools.flame.add({ ground: gy, t: bt, life: lerpR(rnd, 0.45, 0.65), p0: [px + lerpR(rnd, -0.35, 0.35), gy + 0.05, pz + lerpR(rnd, -0.35, 0.35)], v: [lerpR(rnd, -0.1, 0.1), h * tall * lerpR(rnd, 0.8, 1.2) * k, lerpR(rnd, -0.1, 0.1)],
        acc: [wind[0] * 0.8, 0.6, wind[1] * 0.8], drag: 1.2, s0: s, s1: s * 0.3, alpha: 0.6, fadeIn: 0.06, heat: lerpR(rnd, 0.58, 0.72), seed: rnd() });
    }
    const emb = rnd() < 0.3;
    for (let b = tp + 0.3; b < Math.min(duration, tu + 3); b += 1 / 2) {
      if (!emb && b < tu) continue;
      if (b >= tu && rnd() > 0.25 * Math.exp(-(b - tu) / 2)) continue;
      pools.ember.add({ ground: gy, t: b + rnd() / 2, life: lerpR(rnd, 1, 2), p0: [px + lerpR(rnd, -0.2, 0.2), gy + (b < tu ? h * 0.4 : 0.05), pz + lerpR(rnd, -0.2, 0.2)], v: [lerpR(rnd, -0.5, 0.5), lerpR(rnd, 0.8, 2.2), lerpR(rnd, -0.5, 0.5)],
        acc: [wind[0] * 1.4, -0.2, wind[1] * 1.4], drag: 0.6, s0: 0.03, s1: 0.018, alpha: 1, heat: rnd(), seed: rnd() });
    }
    const rot = rnd() * Math.PI * 2, sz = lerpR(rnd, 1.2, 1.55);
    const glow = new THREE.Mesh(unitPlane, new THREE.MeshBasicMaterial({ color: 0xff6418, map: blotch, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: true }));
    const mark = burnt ? new THREE.Mesh(unitPlane, new THREE.MeshBasicMaterial({ color: 0x060504, map: blotch, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, fog: true })) : null;
    for (const [m, y, sc, ro] of [[mark, 0.016, sz, 5], [glow, 0.022, sz * 0.95, 6]]) {
      if (!m) continue;
      m.rotation.set(-Math.PI / 2, 0, rot);
      m.scale.setScalar(sc);
      m.position.set(px, gy + y, pz);
      m.renderOrder = ro;
      noInk?.push(m);
      scene.add(m);
    }
    movers.push((t) => {
      const k = E(t), flick = 0.85 + 0.15 * Math.sin(t * 9.1 + px * 3 + pz * 5);
      glow.material.opacity = (k * 0.4 + sm(t) * (0.8 + 0.2 * Math.sin(t * 3.3 + px * 7))) * flick;
      if (mark) mark.material.opacity = t < tp ? 0 : Math.min(0.97, (t - tp) / 2.2);
    });
    return sm;
  }

  // ---------------------------------------------------------------- a fuel sheet: the spill spreads, a front runs, it burns low
  function addFuelSheet(e, rnd) {
    const pts = sheetPoly(e), c = polyCentre(pts), t0 = e.t ?? 0, spread = e.spread ?? 1.2;
    const ig = e.ignite === false ? null : e.ignite || {}, from = ig?.from || c, ti = ig ? ig.t ?? t0 + spread : Infinity, sp = ig?.speed ?? 3;
    const dur = e.dur ?? 10, die = e.die ?? 2, h = e.h ?? 0.8, t1 = Math.min(duration, ti + dur);
    // the spill: a dark wet patch growing out from its centre, unlit, its edge feathered (2026-12-10: a glossy band showed
    // the moon and the blasts as floating balls of light — even satin went pale — and a hard edge read as a mat)
    // UNLIT and feathered: an inner outline (0.25 m in) at full alpha, a ring out to the real edge fading to 0
    const loc = pts.map((p) => [p[0] - c[0], -(p[1] - c[1])]);
    const inner = loc.map(([x, y]) => {
      const d = Math.hypot(x, y) || 1e-6, k = Math.max(0.15, (d - 0.4) / d);
      return [x * k, y * k];
    });
    const tris = THREE.ShapeUtils.triangulateShape(inner.map(([x, y]) => new THREE.Vector2(x, y)), []);
    const pos = [], col = [], idx = [], N = loc.length;
    for (const [x, y] of inner) pos.push(x, y, 0), col.push(1, 1, 1, 1);
    for (const [x, y] of loc) pos.push(x, y, 0), col.push(1, 1, 1, 0);
    for (const tr of tris) idx.push(...tr);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      idx.push(i, N + i, N + j, i, N + j, j);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
    geo.setIndex(idx);
    const wet = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x1d2127, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: true }));
    wet.rotation.x = -Math.PI / 2;
    wet.position.set(c[0], 0.012, c[1]);
    wet.renderOrder = 5;
    noInk?.push(wet);
    scene.add(wet);
    let litK = () => 0;
    movers.push((t) => {
      const g = t < t0 ? 0 : Math.min(1, 1 - Math.pow(1 - Math.min(1, (t - t0) / Math.max(0.05, spread)), 2));
      wet.scale.setScalar(Math.max(1e-3, g));
      const b = litK(t);
      wet.material.opacity = g * 0.62 * (1 - b);
    });
    if (!ig) return;
    // the fire: units on a jittered grid inside the outline, each lit when the front gets there. Each unit = a LOW soft
    // carpet (wide short flames, orange, never white) + a few short tongues + a glow on the ground under it + the burnt
    // mark it leaves; one light and one smoke column for the whole sheet (2026-12-10: tall tongues per unit read as a row
    // of separate campfires)
    blotch ||= makeBlotchTexture(7);
    const step = 0.55, xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    const units = [];
    for (let x = Math.min(...xs) + step / 2; x < Math.max(...xs); x += step) {
      for (let z = Math.min(...zs) + step / 2; z < Math.max(...zs); z += step) {
        const px = x + lerpR(rnd, -0.16, 0.16), pz = z + lerpR(rnd, -0.16, 0.16);
        if (inPoly(pts, px, pz)) units.push([px, pz]);
      }
    }
    let far = 0;
    const unitEnv = [], smoulders = [];
    for (const [px, pz] of units) {
      const d = Math.hypot(px - from[0], pz - from[1]), tp = ti + d / sp;
      let tu = t1 + lerpR(rnd, -0.7, 0.5), unitDie = die;
      const hit = W.hitFireAt(px, 0, pz, tp, Math.min(duration, tu), e);
      if (hit && hit.tOut < tu) {
        tu = hit.tOut; unitDie = Math.min(die, hit.dieDur ?? 0.7);
        if (rnd() < 0.35) emitSuppressBurst(px, 0, pz, 0.4, hit, rnd);
      }
      far = Math.max(far, d);
      const E = (t) => env(t, tp, tu, 0.3, unitDie);
      unitEnv.push(E);
      if (tp >= duration) continue;
      smoulders.push(carpetUnit(px, pz, tp, tu, { h, die: unitDie, burnt: e.burnt !== false }, rnd));
    }
    litK = (t) => (t < ti || !units.length ? 0 : Math.min(1, (t - ti) / Math.max(0.3, far / sp)));
    const n = units.length;
    // one light that sits over what burns (it follows the front along a strip), smoke from up to three points along it
    const area = Math.max(1, n * step * step), L = new THREE.Vector3(c[0], 1.5, c[1]);
    const lightAt = (t) => {
      let sx = 0, sz = 0, sw = 0;
      units.forEach(([px, pz], i) => {
        const k = unitEnv[i](t);
        if (k > 0) (sx += px * k), (sz += pz * k), (sw += k);
      });
      return sw > 0 ? L.set(sx / sw, 1.5, sz / sw) : L;
    };
    const litShare = (t) => unitEnv.reduce((a, E) => a + (E(t) > 0 ? E(t) : 0), 0) / Math.max(1, n);
    // (a light at 0.9 m blew out the bodies standing in the pool: higher and a little weaker; the ember bed after keeps a glow)
    const smShare = (t) => smoulders.reduce((a, f) => a + f(t), 0) / Math.max(1, n);
    lightSources.push({ pos: lightAt, color: 0xff8a3a, k: (t) => (t < ti ? 0 : 7 * Math.sqrt(area) * (litShare(t) + 1.2 * smShare(t)) * (0.82 + 0.1 * Math.sin(t * 12.7) + 0.08 * Math.sin(t * 27.3))) });
    if (e.smoke !== false && n) {
      const byD = units.map((u, i) => [Math.hypot(u[0] - from[0], u[1] - from[1]), u]).sort((a, b) => a[0] - b[0]);
      const picks = n > 12 ? [byD[Math.floor(n / 6)], byD[Math.floor(n / 2)], byD[Math.floor((5 * n) / 6)]] : [[Math.hypot(c[0] - from[0], c[1] - from[1]), c]];
      for (const [d, u] of picks) addSmoke({ at: [u[0], h * 0.9, u[1]], t: ti + d / sp + 0.4, until: t1, w: Math.min(1.6, 0.5 + Math.sqrt(area / picks.length) * 0.4), dark: 0.08, rate: 3 / picks.length + 0.6 }, rnd);
    }
    timeline.push({ t: t0, kind: "fuel_spill", at: [c[0], 0, c[1]], power: area }, { t: ti, kind: "fuel_ignite", at: [from[0], 0, from[1]], power: area, until: t1 });
  }

  // ================================================================ cluster 2 (F2): smoke in rooms, gas, dust, motes, steam
  // ---------------------------------------------------------------- a room filling with smoke from the ceiling down
  function addRoomSmoke(e, rnd) {
    const [ax, az, bx, bz] = e.box, x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
    const ceil = e.ceil ?? 2.8, t0 = e.t ?? 0, t1 = Math.min(e.until ?? duration, duration), step = e.step ?? 0.85, A = e.alpha ?? 1, dark = e.dark ?? 0.16;
    const from = e.from || [(x0 + x1) / 2, (z0 + z1) / 2], sp = e.speed ?? 1.2;
    for (let cx = x0 + step / 2; cx < x1; cx += step) {
      for (let cz = z0 + step / 2; cz < z1; cz += step) {
        const px = cx + lerpR(rnd, -0.3, 0.3) * step, pz = cz + lerpR(rnd, -0.3, 0.3) * step, d = Math.hypot(px - from[0], pz - from[1]);
        const ta = t0 - (e.pre ?? 0) + d / sp, ux = (px - from[0]) / (d || 1), uz = (pz - from[1]) / (d || 1);
        for (let b = Math.max(ta - 0.25, t0 - 5); b < t1; b += lerpR(rnd, 0.42, 0.68)) {
          const s = roomSmokeAt(e, px, pz, Math.max(ta + 0.05, b + 0.4), events);
          if (s.k < 0.03) continue;
          const depth = ceil - s.bottom, young = b < ta + 1.6, life = lerpR(rnd, 3.2, 4.6);
          // (the body of the layer, then — one birth in three — a puff right at its underside: a soft, rolling lower edge)
          const under = rnd() < 0.36;
          // (a puff is drawn ~0.4 of its size round its centre: the body's puffs sit that far above the underside, the underside's
          //  own puffs are small — else big puffs hang down and the layer reads as a fog wall to the floor)
          const sz = under ? lerpR(rnd, 0.45, 1.4) : lerpR(rnd, 0.7, 1.35), S = (under ? 0.75 : 1.45) * step * sz;
          const y = under ? s.bottom + 0.1 + 0.32 * rnd() : depth < 0.6 ? ceil - 0.28 : Math.max(s.bottom + 0.32 * S, s.bottom + 0.3 + (ceil - 0.55 - s.bottom) * rnd());
          // (where the front arrives the smoke rolls on along the ceiling, away from where it comes from)
          const roll = young ? lerpR(rnd, 0.25, 0.55) : lerpR(rnd, 0, 0.08), ra = rnd() * Math.PI * 2;
          pools.smoke.add({ ground: 0, t: b + rnd() * 0.2, life, p0: [px, y, pz],
            v: [ux * roll + Math.cos(ra) * 0.06, under ? -0.03 : 0.01, uz * roll + Math.sin(ra) * 0.06], acc: [wind[0] * 0.05, 0, wind[1] * 0.05], drag: 0.5,
            s0: S * 0.8, s1: S, alpha: (under ? 0.34 : 0.26) * A * s.k, fadeIn: 0.22,
            color: grey([dark, dark * 0.97, dark * 0.94], rnd, 0.85, 1.2), heat: 0.3, seed: rnd() });
        }
      }
    }
    // (where it comes in — a doorway, a burning corner — it pours along under the ceiling into the room)
    if (e.from && e.pour !== false) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, dl = Math.hypot(cx - from[0], cz - from[1]) || 1, dx = (cx - from[0]) / dl, dz = (cz - from[1]) / dl;
      for (let b = t0 - Math.max(0.3, Math.min(4, e.pre ?? 0)); b < t1; b += 1 / 5) {
        const sf = sprinklerSmokeFactor(events, e.box, from[0], from[1], b);
        if (sf < 0.08) continue;
        const a = (rnd() - 0.5) * 1.1, ca = Math.cos(a), sa = Math.sin(a);
        pools.smoke.add({ ground: 0, t: b + rnd() * 0.15, life: lerpR(rnd, 2.6, 3.6), p0: [from[0] + lerpR(rnd, -0.3, 0.3), ceil - lerpR(rnd, 0.3, 0.7), from[1] + lerpR(rnd, -0.3, 0.3)],
          v: [(dx * ca - dz * sa) * lerpR(rnd, 0.8, 1.3), 0.12, (dz * ca + dx * sa) * lerpR(rnd, 0.8, 1.3)], acc: [0, 0.05, 0], drag: 0.45,
          s0: 0.6, s1: 1.7, alpha: 0.34 * A * sf, fadeIn: 0.12, color: grey([dark * 0.85, dark * 0.83, dark * 0.8], rnd, 0.85, 1.15), seed: rnd() });
      }
    }
    timeline.push({ t: t0, kind: "room_smoke", at: [from[0], ceil, from[1]], power: (x1 - x0) * (z1 - z0), until: e.clear ? e.clear.t + (e.clear.dur ?? 6) : t1 });
  }

  // ---------------------------------------------------------------- a smoke grenade / tear gas canister: thrown, pops, a cloud
  function addGasCanister(e, rnd) {
    const g = e._g, C = gasCloud(e), hand = e.by ? handOf(e.by) : null, tShow = e.t - 0.55, tEnd = Math.min(duration, C.t1 + 6);
    const can = new THREE.Group();
    // (sized for the rig, like the grenade: a 24 cm tin; tear gas grey, smoke olive — no markings)
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 18), new THREE.MeshStandardMaterial({ color: C.tear ? 0x4c4f53 : 0x4f5a36, roughness: 0.5, metalness: 0.25 }));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.066, 0.035, 18), new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.6 }));
    cap.position.y = 0.135;
    can.add(shell, cap);
    can.traverse((m) => m.isMesh && (m.castShadow = true));
    scene.add(can);
    const v = new THREE.Vector3(), yaw = Math.atan2(g.dir[0], g.dir[1]);
    movers.push((t) => {
      can.visible = t >= tShow && t < tEnd;
      if (!can.visible) return;
      if (t < e.t && hand) hand(v);
      else v.fromArray(flightAt(g, t).p);
      const st = t < e.t ? "hand" : flightAt(g, t).state, sp = t < e.t ? 0 : flightAt(g, t).spin;
      if (st === "rest" || st === "roll") {
        // on its side along the way it skidded, rolling round its long axis
        can.position.set(v.x, 0.065, v.z);
        can.rotation.set(0, yaw, 0);
        can.rotateZ(Math.PI / 2);
        can.rotateY(sp * 0.8);
      } else {
        can.position.copy(v);
        can.rotation.set(sp, sp * 0.5, sp * 0.2);
      }
    });
    // the pop: a puff and a jet out of the cap end, then the cloud pouring out and spreading
    const [px, pz] = C.at, col = e.color || (C.tear ? [0.74, 0.71, 0.5] : [0.62, 0.63, 0.65]), jx = g.dir[0], jz = g.dir[1];
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2;
      pools.spark.add({ t: C.tp + rnd() * 0.08, life: lerpR(rnd, 0.15, 0.3), p0: [px + jx * 0.12, 0.08, pz + jz * 0.12], v: [jx * 2 + Math.cos(a), lerpR(rnd, 0.3, 1.2), jz * 2 + Math.sin(a)], acc: [0, -6, 0], drag: 2, s0: 0.012, alpha: 0.8, color: [1, 0.85, 0.6], seed: rnd() });
    }
    for (let i = 0; i < 26; i++) {
      // (the pop: a burst of smoke all round the canister at once, so the cloud starts as one mass)
      const a = rnd() * Math.PI * 2, rr = lerpR(rnd, 0.6, 1.8);
      pools.smoke.add({ ground: 0, t: C.tp + rnd() * 0.25, life: lerpR(rnd, 5, 8), p0: [px, 0.15, pz], v: [Math.cos(a) * rr * 1.4, lerpR(rnd, 0.1, 0.9), Math.sin(a) * rr * 1.4], acc: [wind[0] * 0.25, 0.01, wind[1] * 0.25], drag: 1.4,
        s0: 0.3, s1: lerpR(rnd, 1.4, 2.4), alpha: 0.3, fadeIn: 0.05, color: grey(col, rnd, 0.9, 1.08), heat: 0.35, seed: rnd() });
    }
    for (let b = C.tp; b < C.t1; b += 1 / 26) {
      const k = 1 - 0.55 * Math.min(1, (b - C.tp) / (C.t1 - C.tp)), a = (rnd() - 0.5) * 0.7;
      if (rnd() > k) continue;
      // (the jet: hissing out of the cap along the ground, widening fast)
      pools.smoke.add({ ground: 0, t: b, life: lerpR(rnd, 1.6, 2.6), p0: [px + jx * 0.14, 0.08, pz + jz * 0.14],
        v: [(jx * Math.cos(a) - jz * Math.sin(a)) * lerpR(rnd, 2.2, 3.4), lerpR(rnd, 0.15, 0.5), (jz * Math.cos(a) + jx * Math.sin(a)) * lerpR(rnd, 2.2, 3.4)],
        acc: [wind[0] * 0.5, C.tear ? 0 : 0.12, wind[1] * 0.5], drag: 1.6, s0: 0.12, s1: lerpR(rnd, 0.8, 1.5), alpha: 0.28, fadeIn: 0.04, color: grey(col, rnd, 0.92, 1.08), heat: 0.5, seed: rnd() });
    }
    for (let b = C.tp + 0.15; b < C.t1; b += 1 / 20) {
      // (the cloud: each puff rolls out low to its own distance and hangs there, growing — sizes and heights all different,
      //  so it reads as one billowing mass, not a row of the same balls; tear gas spreads low, smoke climbs more)
      const a = rnd() * Math.PI * 2, reach = C.spread * Math.pow(lerpR(rnd, 0.02, 1), 0.55), kd = lerpR(rnd, 0.55, 1.0), H = C.h * Math.pow(rnd(), C.tear ? 0.9 : 1.4) * 0.75, sz = lerpR(rnd, 0.6, 1.5);
      pools.smoke.add({ ground: 0, t: b + rnd() * 0.05, life: lerpR(rnd, 6, 10), p0: [px + Math.cos(a) * 0.25, lerpR(rnd, 0.1, 0.35), pz + Math.sin(a) * 0.25],
        v: [Math.cos(a) * reach * kd, H * kd, Math.sin(a) * reach * kd], acc: [wind[0] * 0.25, C.tear ? -0.01 : 0.02, wind[1] * 0.25], drag: kd,
        s0: lerpR(rnd, 0.35, 0.8), s1: (C.tear ? 2.4 : 2.2) * sz * Math.min(1.3, 0.55 + reach / C.spread), alpha: (C.tear ? 0.22 : 0.26) * lerpR(rnd, 0.7, 1.2), fadeIn: 0.1,
        color: grey(col, rnd, 0.88, 1.1), heat: 0.35, seed: rnd() });
    }
    timeline.push({ t: e.t, kind: `${e.kind}_throw`, at: g.p0, power: 1 }, { t: g.tLand, kind: `${e.kind}_land`, at: g.p1, power: 1 },
      { t: C.tp, kind: `${e.kind}_pop`, at: [px, 0, pz], power: C.spread, until: C.t1 });
  }

  // ---------------------------------------------------------------- dust rolling out along the ground (a ring, or a front from a line)
  function addDustWave(e, rnd) {
    const t0 = e.t ?? 0, r = e.r ?? 6, speed = e.speed ?? 6, h = e.h ?? 0.9, hang = e.hang ?? 4, col = e.color || [0.44, 0.36, 0.26];
    const srcs = []; // [x, z, dirAngle, spreadAngle]
    if (Array.isArray(e.line) && e.line.length >= 2) {
      const [[ax, az], [bx, bz]] = e.line, L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
      const sides = Array.isArray(e.dir) ? [Math.sign(e.dir[0] * nx + e.dir[1] * nz) || 1] : [1, -1];
      for (let s = 0; s <= L; s += 0.4) for (const sd of sides) srcs.push([ax + ((bx - ax) * s) / L, az + ((bz - az) * s) / L, Math.atan2(nz * sd, nx * sd), 0.5]);
    } else {
      const [cx, cz] = e.at.length >= 3 ? [e.at[0], e.at[2]] : e.at, n = Math.max(24, Math.min(90, Math.round((2 * Math.PI * r) / 0.5)));
      for (let i = 0; i < n; i++) srcs.push([cx, cz, (i / n) * Math.PI * 2, (Math.PI * 2) / n]);
    }
    for (const [sx, sz, a0, da] of srcs) {
      for (let j = 0; j < 5; j++) {
        // j 0–1: the rolling front (out to ~r); j 2–4: the dust it leaves hanging behind it, filling the middle
        const front = j < 2, a = a0 + (rnd() - 0.5) * da, dist = front ? r * lerpR(rnd, 0.72, 1.05) : r * Math.sqrt(lerpR(rnd, 0.01, 0.75)), kd = speed / Math.max(0.5, dist), sk = lerpR(rnd, 0.6, 1.5); // (sk: not `sz` — that is the source's z)
        const life = front ? lerpR(rnd, 2.2, 3.2) + hang * 0.5 : lerpR(rnd, 2.5, 4) + hang;
        pools.dust.add({ ground: 0, t: t0 + rnd() * 0.12 + (front ? 0 : 0.1), life, p0: [sx + Math.cos(a) * 0.3, lerpR(rnd, 0.12, 0.4) * h, sz + Math.sin(a) * 0.3],
          v: [Math.cos(a) * dist * kd, lerpR(rnd, 0.15, 0.45) * h * kd * 0.3, Math.sin(a) * dist * kd], acc: [wind[0] * 0.4, 0.04, wind[1] * 0.4], drag: kd,
          s0: (0.35 * h + 0.1) * sk, s1: ((front ? 2.0 : 1.6) * h + 0.4) * sk, alpha: (front ? 0.46 : 0.26) * (e.alpha ?? 1) * lerpR(rnd, 0.7, 1.25), fadeIn: 0.05, color: grey(col, rnd, 0.85, 1.12), seed: rnd() });
      }
    }
    timeline.push({ t: t0, kind: "dust_wave", at: e.at ? (e.at.length >= 3 ? e.at : [e.at[0], 0, e.at[1]]) : [e.line[0][0], 0, e.line[0][1]], power: r });
  }

  // ---------------------------------------------------------------- floating motes: ash falling, dust hanging, embers rising
  function addMotes(e, rnd) {
    const [ax, az, bx, bz] = e.box, x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
    const [y0, y1] = e.y || [0.2, 3], t0 = e.t ?? 0, t1 = Math.min(e.until ?? duration, duration), type = e.type || "ash", n = e.n ?? 120;
    const X = () => lerpR(rnd, x0, x1), Zr = () => lerpR(rnd, z0, z1);
    for (let i = 0; i < n; i++) {
      if (type === "ash") {
        const vy = lerpR(rnd, 0.14, 0.28), life = (y1 - y0) / vy, dark = rnd() < 0.75;
        // (from t on, falling from the top: none before the event — at t = 0 the air is full already)
        for (let b = t0 > 0 ? t0 + rnd() * life * 0.5 : -rnd() * life; b < t1; b += life) {
          pools.dust.add({ t: b, life, p0: [X(), y1, Zr()], v: [wind[0] * 0.5 + lerpR(rnd, -0.08, 0.08), -vy, wind[1] * 0.5 + lerpR(rnd, -0.08, 0.08)], drag: 0,
            s0: lerpR(rnd, 0.06, 0.1), alpha: 0.85, fadeIn: 0.05, color: dark ? grey([0.1, 0.097, 0.094], rnd, 0.8, 1.2) : grey([0.36, 0.35, 0.33], rnd, 0.9, 1.1), seed: rnd() });
        }
      } else if (type === "embers") {
        const life = lerpR(rnd, 2.5, 5);
        for (let b = t0 - rnd() * life; b < t1; b += life) {
          pools.ember.add({ t: b, life, p0: [X(), y0, Zr()], v: [lerpR(rnd, -0.15, 0.15), lerpR(rnd, 0.35, 0.8), lerpR(rnd, -0.15, 0.15)], acc: [wind[0] * 0.6, 0.05, wind[1] * 0.6], drag: 0.3,
            s0: lerpR(rnd, 0.018, 0.03), alpha: 0.85, heat: rnd(), color: [1, 1, 1], seed: rnd() });
        }
      } else {
        // dust hanging in the air: barely moving pale specks (they read where a light falls through them)
        const life = lerpR(rnd, 8, 12);
        for (let b = t0 - rnd() * life; b < t1; b += life) {
          pools.dust.add({ t: b, life, p0: [X(), lerpR(rnd, y0, y1), Zr()], v: [lerpR(rnd, -0.06, 0.06), lerpR(rnd, -0.03, 0.04), lerpR(rnd, -0.06, 0.06)], drag: 0,
            s0: lerpR(rnd, 0.012, 0.022), alpha: 0.3, fadeIn: 0.15, color: grey([0.5, 0.47, 0.42], rnd, 0.85, 1.1), seed: rnd() });
        }
      }
    }
  }

  // ---------------------------------------------------------------- steam: rising hot puffs OR directional pressurized jet (F8)
  function addSteam(e, rnd) {
    const o = posOf(e.at, 0), t0 = e.t ?? 0, t1 = Math.min(e.until ?? duration, duration), w = e.w ?? 0.4;
    if (e.dir || e.to) {
      let d;
      if (e.to) {
        const tp = fxPoint(e.to, t0, rootOf);
        const dest = tp ? posOf(tp, o.y) : o.clone().add(new THREE.Vector3(0, 0, 1));
        d = dest.sub(o).normalize();
      } else {
        d = new THREE.Vector3(e.dir[0] ?? 0, e.dir[1] ?? 0, e.dir[2] ?? 0).normalize();
      }
      const sp = e.speed ?? 6.5, spread = e.spread ?? 0.22, alpha = e.alpha ?? 0.28, range = e.range ?? 4.8;
      const hit = castWaterRay(W.obs, actorsAt(t0), [o.x, o.y, o.z], [d.x * sp, d.y * sp, d.z * sp], 0, range / Math.max(0.5, sp), t0, e.by || null, -9);
      const u1 = Math.abs(d.x) < 0.9 ? new THREE.Vector3(1, 0, 0).cross(d).normalize() : new THREE.Vector3(0, 1, 0).cross(d).normalize();
      const u2 = new THREE.Vector3().crossVectors(d, u1).normalize();
      const rate = e.rate ?? 26, life = Math.min(1.4, Math.max(0.45, hit.dist / Math.max(1.2, sp) + 0.32));
      for (let b = t0; b < t1; b += 1 / rate) {
        const j1 = (rnd() - 0.5) * spread, j2 = (rnd() - 0.5) * spread;
        const vx = (d.x + u1.x * j1 + u2.x * j2) * sp * lerpR(rnd, 0.85, 1.12);
        const vy = (d.y + u1.y * j1 + u2.y * j2) * sp * lerpR(rnd, 0.85, 1.12) + 0.25;
        const vz = (d.z + u1.z * j1 + u2.z * j2) * sp * lerpR(rnd, 0.85, 1.12);
        pools.smoke.add({ ground: 0, t: b + rnd() / rate, life, p0: [o.x, o.y, o.z],
          v: [vx, vy, vz], acc: [wind[0] * 0.4, 0.45, wind[1] * 0.4], drag: 1.85,
          s0: 0.08 * (0.6 + w), s1: (0.45 + hit.dist * spread * 0.8) * (0.7 + w), alpha: alpha * lerpR(rnd, 0.8, 1.15), fadeIn: 0.04, heat: 0.2,
          color: grey(e.color || [0.88, 0.9, 0.93], rnd, 0.92, 1.05), seed: rnd() });
      }
      timeline.push({ t: t0, kind: "steam", at: [o.x, o.y, o.z], power: w + sp * 0.15, until: t1 });
      return;
    }
    for (let b = t0; b < t1; b += 1 / (e.rate ?? 7)) {
      pools.smoke.add({ ground: 0, t: b + rnd() * 0.1, life: lerpR(rnd, 1.3, 2.3), p0: [o.x + lerpR(rnd, -0.5, 0.5) * w, o.y + 0.05, o.z + lerpR(rnd, -0.5, 0.5) * w],
        v: [0, lerpR(rnd, 0.5, 0.9), 0], acc: [wind[0] * 0.6, 0.35, wind[1] * 0.6], drag: 0.6, s0: 0.2 * w + 0.05, s1: 1.0 * w + 0.2, alpha: 0.1, fadeIn: 0.1, heat: 0.25,
        color: grey(e.color || [0.8, 0.82, 0.85], rnd, 0.92, 1.06), seed: rnd() });
    }
    timeline.push({ t: t0, kind: "steam", at: [o.x, o.y, o.z], power: w, until: t1 });
  }

  // ================================================================ F8: water vs fire (spray, water_cannon, hose, sprinkler, douse)
  const unitAxes = (dir) => {
    const d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
    const u = Math.abs(d.x) < 0.9 ? new THREE.Vector3(1, 0, 0).cross(d).normalize() : new THREE.Vector3(0, 1, 0).cross(d).normalize();
    const v = new THREE.Vector3().crossVectors(d, u).normalize();
    return [d, u, v];
  };
  function wetPuddle(x, y, z, radius, tStart, tPeak = 1.6, alpha = 0.45) {
    blotch ||= makeBlotchTexture(9);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({
      color: 0x16222c, map: blotch, transparent: true, opacity: 0, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: true,
    }));
    m.rotation.set(-Math.PI / 2, 0, (x * 1.7 + z * 2.9) % (Math.PI * 2));
    m.position.set(x, y + 0.015, z);
    m.renderOrder = 4;
    noInk?.push(m);
    scene.add(m);
    movers.push((t) => {
      const u = t <= tStart ? 0 : Math.min(1, (t - tStart) / Math.max(0.2, tPeak));
      m.visible = u > 0.01;
      m.scale.setScalar(0.35 + 0.65 * Math.sqrt(u));
      m.material.opacity = u * alpha;
    });
  }
  function addSpray(e, rnd) {
    const t0 = e.t ?? 0, t1 = Math.min(e.until ?? t0 + 3, duration);
    const isCo2 = e.agent === "co2" || e.sprayKind === "co2" || e.kind === "co2";
    const col = isCo2 ? [0.88, 0.93, 0.98] : [0.94, 0.94, 0.92];
    const rate = e.rate ?? 42, cone = e.cone ?? (isCo2 ? 0.2 : 0.28);
    let firstPos = null;
    for (let b = t0; b < t1; b += 1 / rate) {
      const bt = b + rnd() / rate;
      const jet = resolveJetAt(e, bt, rootOf, sceneSpec.vehicles, figures);
      if (!jet) continue;
      const hit = castWaterRay(W.obs, actorsAt(bt), jet.p0, jet.v0, jet.g, jet.maxT, bt, e.by || null, e.ground ?? 0);
      if (!firstPos) firstPos = jet.p0;
      const [d, u, v] = unitAxes(jet.dir);
      const nSub = isCo2 ? 3 : 4;
      for (let j = 0; j < nSub; j++) {
        const sp = jet.speed * lerpR(rnd, 0.78, 1.12);
        const s1 = (rnd() - 0.5) * cone * 2, s2 = (rnd() - 0.5) * cone * 2;
        const vx = (d.x + u.x * s1 + v.x * s2) * sp, vy = (d.y + u.y * s1 + v.y * s2) * sp, vz = (d.z + u.z * s1 + v.z * s2) * sp;
        const life = Math.max(0.18, Math.min(1.1, hit.flightT * lerpR(rnd, 0.85, 1.15) + 0.25));
        pools.smoke.add({ ground: e.ground ?? 0, t: bt + j * 0.004, life, p0: jet.p0,
          v: [vx, vy, vz], acc: [wind[0] * 0.4, jet.g * 0.35 + (isCo2 ? -0.3 : 0.15), wind[1] * 0.4], drag: 2.35,
          s0: isCo2 ? 0.065 : 0.08, s1: (isCo2 ? 0.28 : 0.36) + hit.dist * (isCo2 ? 0.12 : 0.18),
          alpha: (isCo2 ? 0.28 : 0.4) * lerpR(rnd, 0.8, 1.1), fadeIn: 0.025, heat: 0.1, color: grey(col, rnd, 0.93, 1.04), seed: rnd() });
      }
      if (hit.kind !== "none" && rnd() < 0.75) {
        const n = hit.normal;
        pools.smoke.add({ ground: e.ground ?? 0, t: bt + hit.flightT, life: lerpR(rnd, 0.55, 1.1), p0: hit.pos,
          v: [n[0] * 1.1 + lerpR(rnd, -0.9, 0.9), n[1] * 0.9 + lerpR(rnd, 0.1, 0.8), n[2] * 1.1 + lerpR(rnd, -0.9, 0.9)],
          acc: [wind[0] * 0.5, 0.25, wind[1] * 0.5], drag: 2.0, s0: 0.22, s1: 0.78, alpha: isCo2 ? 0.2 : 0.28, fadeIn: 0.04, heat: 0.1,
          color: grey(col, rnd, 0.92, 1.04), seed: rnd() });
      }
    }
    if (firstPos) timeline.push({ t: t0, kind: "spray", agent: isCo2 ? "co2" : "powder", at: firstPos, power: isCo2 ? 0.8 : 1, until: t1 });
  }
  function addWaterJet(e, rnd) {
    const t0 = e.t ?? 0, t1 = Math.min(e.until ?? t0 + 6, duration), isCannon = e.kind === "water_cannon";
    const rate = e.rate ?? (isCannon ? 76 : 64);
    let sx = 0, sz = 0, sn = 0, firstPos = null, firstHit = t0;
    for (let b = t0; b < t1; b += 1 / rate) {
      const bt = b + rnd() / rate;
      const jet = resolveJetAt(e, bt, rootOf, sceneSpec.vehicles, figures);
      if (!jet) continue;
      if (!firstPos) firstPos = jet.p0;
      const hit = castWaterRay(W.obs, actorsAt(bt), jet.p0, jet.v0, jet.g, jet.maxT, bt, e.by || null, e.ground ?? 0);
      if (sn === 0) firstHit = bt + hit.flightT;
      sx += hit.pos[0]; sz += hit.pos[2]; sn++;
      const [d, u, v] = unitAxes(jet.dir);
      const nSub = isCannon ? 3 : 3;
      for (let j = 0; j < nSub; j++) {
        const sp = jet.speed * lerpR(rnd, 0.94, 1.06), spr = isCannon ? 0.025 : 0.03;
        const j1 = (rnd() - 0.5) * spr, j2 = (rnd() - 0.5) * spr;
        const life = Math.max(0.08, hit.flightT * lerpR(rnd, 0.95, 1.08));
        pools.water.add({ ground: e.ground ?? 0, t: bt + j * 0.004, life, p0: jet.p0,
          v: [(d.x + u.x * j1 + v.x * j2) * sp, (d.y + u.y * j1 + v.y * j2) * sp, (d.z + u.z * j1 + v.z * j2) * sp],
          acc: [0, jet.g, 0], drag: 0.14, s0: isCannon ? 0.22 : 0.14, s1: isCannon ? 0.34 : 0.22,
          alpha: 0.92, fadeIn: 0.015, color: grey([0.82, 0.93, 1.0], rnd, 0.94, 1.05), seed: rnd() });
      }
      if (rnd() < 0.45) {
        pools.smoke.add({ ground: e.ground ?? 0, t: bt + hit.flightT * 0.3, life: lerpR(rnd, 0.4, 0.75),
          p0: [jet.p0[0] + jet.dir[0] * hit.dist * 0.35, jet.p0[1] + jet.dir[1] * hit.dist * 0.35, jet.p0[2] + jet.dir[2] * hit.dist * 0.35],
          v: [jet.v0[0] * 0.25 + lerpR(rnd, -0.4, 0.4), jet.v0[1] * 0.25 + 0.3, jet.v0[2] * 0.25 + lerpR(rnd, -0.4, 0.4)],
          acc: [wind[0] * 0.5, -0.3, wind[1] * 0.5], drag: 1.2, s0: isCannon ? 0.24 : 0.16, s1: isCannon ? 0.75 : 0.48,
          alpha: 0.11, fadeIn: 0.05, heat: 0.15, color: grey([0.88, 0.94, 0.99], rnd, 0.92, 1.05), seed: rnd() });
      }
      const n = hit.normal, spN = isCannon ? 3.2 : 2.1;
      for (let j = 0; j < (isCannon ? 3 : 2); j++) {
        pools.water.add({ ground: e.ground ?? 0, t: bt + hit.flightT, life: lerpR(rnd, 0.28, 0.55), p0: hit.pos,
          v: [n[0] * spN * lerpR(rnd, 0.4, 1) + lerpR(rnd, -1.6, 1.6), Math.max(0.8, n[1] * spN + lerpR(rnd, 0.4, 2.2)), n[2] * spN * lerpR(rnd, 0.4, 1) + lerpR(rnd, -1.6, 1.6)],
          acc: [0, -9.81, 0], drag: 0.5, s0: isCannon ? 0.12 : 0.08, s1: isCannon ? 0.24 : 0.16,
          alpha: 0.78, fadeIn: 0.01, color: grey([0.82, 0.92, 0.99], rnd, 0.92, 1.05), seed: rnd() });
      }
    }
    if (sn > 0) wetPuddle(sx / sn, e.ground ?? 0, sz / sn, isCannon ? 2.1 : 1.35, firstHit + 0.2, 2.2, 0.46);
    if (!isCannon && e.vehicle && e.by) {
      const spec = vSpec(e.vehicle), fig = figures?.get?.(e.by);
      if (spec && fig) {
        const N = 14, hoseMat = new THREE.MeshStandardMaterial({ color: 0xb89638, roughness: 0.55, metalness: 0.1 });
        const segGeo = new THREE.CylinderGeometry(0.038, 0.038, 1, 8);
        const hoseGrp = new THREE.Group();
        const segs = [];
        for (let i = 0; i < N; i++) {
          const sMesh = new THREE.Mesh(segGeo, hoseMat);
          hoseGrp.add(sMesh);
          segs.push(sMesh);
        }
        noInk?.push(hoseGrp);
        scene.add(hoseGrp);
        const A = new THREE.Vector3(), B = new THREE.Vector3(), Q0 = new THREE.Vector3(), Q1 = new THREE.Vector3(), Up = new THREE.Vector3(0, 1, 0), Dir = new THREE.Vector3();
        movers.push((t) => {
          hoseGrp.visible = t >= Math.max(0, t0 - 1.5) && t <= Math.min(duration, t1 + 2);
          if (!hoseGrp.visible) return;
          const pV = vehiclePoint(spec, "hose", t) || vehiclePoint(spec, "back", t);
          if (!pV) { hoseGrp.visible = false; return; }
          fig.root.updateMatrixWorld(true);
          if (fig.hoseTailNode) fig.hoseTailNode.getWorldPosition(B);
          else { const r = rootOf(e.by, t); if (!r) return; B.set(r.x, (r.y || 0) + 0.85, r.z); }
          A.copy(pV);
          for (let i = 0; i < N; i++) {
            const u0 = i / N, u1 = (i + 1) / N;
            Q0.lerpVectors(A, B, u0); Q1.lerpVectors(A, B, u1);
            Q0.y = Math.max(0.035, Q0.y * (1 - 0.65 * Math.sin(Math.PI * u0)));
            Q1.y = Math.max(0.035, Q1.y * (1 - 0.65 * Math.sin(Math.PI * u1)));
            const L = Q0.distanceTo(Q1) || 0.01;
            Dir.subVectors(Q1, Q0).normalize();
            segs[i].position.lerpVectors(Q0, Q1, 0.5);
            segs[i].scale.set(1, L + 0.02, 1);
            segs[i].quaternion.setFromUnitVectors(Up, Dir);
          }
        });
      }
    }
    if (firstPos) timeline.push({ t: t0, kind: e.kind, at: firstPos, power: isCannon ? 1.8 : 1.1, until: t1 });
  }
  function addSprinkler(e, rnd) {
    const heads = sprinklerHeads(e), t0 = e.t ?? 0, t1 = Math.min(e.until ?? duration, duration), r = e.r ?? 2.8, floor = e.floor ?? 0;
    const metal = new THREE.MeshStandardMaterial({ color: 0xb0b8be, roughness: 0.35, metalness: 0.7 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xb98d42, roughness: 0.4, metalness: 0.6 });
    const headGeo = new THREE.CylinderGeometry(0.032, 0.024, 0.08, 10), discGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.01, 10);
    const rate = e.rate ?? 38;
    for (const [hx, hy, hz] of heads) {
      const hg = new THREE.Group();
      const body = new THREE.Mesh(headGeo, metal), disc = new THREE.Mesh(discGeo, brass);
      body.position.y = -0.04; disc.position.y = -0.085;
      hg.add(body, disc);
      hg.position.set(hx, hy, hz);
      noInk?.push(hg);
      scene.add(hg);
      const dropH = Math.max(0.4, hy - floor - 0.1);
      for (let b = t0; b < t1; b += 1 / rate) {
        const bt = b + rnd() / rate, a = rnd() * Math.PI * 2, rad = Math.sqrt(rnd()) * r;
        const speed = lerpR(rnd, 4.6, 6.2), life = dropH / speed;
        const vr = rad / Math.max(0.25, life);
        pools.water.add({ ground: floor, t: bt, life, p0: [hx + Math.cos(a) * 0.05, hy - 0.1, hz + Math.sin(a) * 0.05],
          v: [Math.cos(a) * vr * 0.9, -speed * 0.75, Math.sin(a) * vr * 0.9], acc: [wind[0] * 0.1, -3.5, wind[1] * 0.1], drag: 0.45,
          s0: 0.038, s1: 0.058, alpha: 0.56, fadeIn: 0.015, color: grey([0.82, 0.92, 0.99], rnd, 0.92, 1.04), seed: rnd() });
        if (rnd() < 0.35) {
          pools.water.add({ ground: floor, t: bt + life, life: 0.24, p0: [hx + Math.cos(a) * rad, floor + 0.03, hz + Math.sin(a) * rad],
            v: [lerpR(rnd, -0.5, 0.5), lerpR(rnd, 0.4, 0.9), lerpR(rnd, -0.5, 0.5)], acc: [0, -6, 0], drag: 0.8,
            s0: 0.05, s1: 0.12, alpha: 0.55, fadeIn: 0.01, color: [0.85, 0.94, 1.0], seed: rnd() });
        }
      }
      wetPuddle(hx, floor, hz, r * 0.9, t0 + 0.5, 2.5, 0.32);
    }
    timeline.push({ t: t0, kind: "sprinkler", at: heads[0] || [0, 2.8, 0], power: heads.length, until: t1 });
  }
  function addDouse(e, rnd) {
    const t0 = e.t ?? 0, w = e.with || "water", r = e.r ?? 1.2;
    let at = e.target || e.at ? fxPoint(e.target || e.at, t0, rootOf) : null;
    if (!at && e.fire) {
      const fe = events.find((x) => x && x.id === e.fire);
      if (fe && Array.isArray(fe.at)) at = fe.at;
      else if (fe && fe.poly) { const c = polyCentre(sheetPoly(fe)); at = [c[0], 0, c[1]]; }
    }
    if (!at && e.by) {
      const rp = rootOf(e.by, t0);
      if (rp) at = [rp.x + Math.sin(rp.yaw) * 0.85, rp.y || 0, rp.z + Math.cos(rp.yaw) * 0.85];
    }
    if (!at) return;
    const o = posOf(at, e.ground ?? 0);
    if (w === "water") {
      for (let i = 0; i < 36; i++) {
        const a = rnd() * Math.PI * 2, rad = rnd() * r * 0.7;
        pools.water.add({ ground: o.y, t: t0 + 0.15 + rnd() * 0.18, life: lerpR(rnd, 0.3, 0.65),
          p0: [o.x + lerpR(rnd, -0.25, 0.25), o.y + 0.7, o.z + lerpR(rnd, -0.25, 0.25)],
          v: [Math.cos(a) * rad * 2.2, lerpR(rnd, 0.2, 1.4), Math.sin(a) * rad * 2.2], acc: [0, -9.81, 0], drag: 0.4,
          s0: 0.075, s1: 0.14, alpha: 0.85, fadeIn: 0.01, color: grey([0.8, 0.92, 0.99], rnd, 0.92, 1.05), seed: rnd() });
      }
      wetPuddle(o.x, o.y, o.z, r * 0.95, t0 + 0.25, 0.7, 0.48);
    } else if (w === "dirt") {
      for (let i = 0; i < 28; i++) {
        const a = rnd() * Math.PI * 2, rad = rnd() * r * 0.8;
        pools.dust.add({ ground: o.y, t: t0 + 0.2 + rnd() * 0.22, life: lerpR(rnd, 0.8, 1.6),
          p0: [o.x + lerpR(rnd, -0.2, 0.2), o.y + 0.4, o.z + lerpR(rnd, -0.2, 0.2)],
          v: [Math.cos(a) * rad * 1.8, lerpR(rnd, 0.1, 1.0), Math.sin(a) * rad * 1.8], acc: [0, -1.6, 0], drag: 1.5,
          s0: 0.14, s1: 0.55, alpha: 0.5, fadeIn: 0.03, color: grey([0.28, 0.2, 0.13], rnd, 0.85, 1.15), seed: rnd() });
      }
      blotch ||= makeBlotchTexture(11);
      const pile = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.6, r * 1.6), new THREE.MeshBasicMaterial({
        color: 0x3b2a1a, map: blotch, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, fog: true,
      }));
      pile.rotation.set(-Math.PI / 2, 0, rnd() * Math.PI * 2);
      pile.position.set(o.x, o.y + 0.016, o.z);
      pile.renderOrder = 4;
      noInk?.push(pile);
      scene.add(pile);
      movers.push((t) => {
        const u = t < t0 + 0.2 ? 0 : Math.min(1, (t - (t0 + 0.2)) / 0.5);
        pile.visible = u > 0.01;
        pile.scale.setScalar(0.4 + 0.6 * u);
        pile.material.opacity = u * 0.82;
      });
    } else if (w === "stomp") {
      for (let st = 0; st < 3; st++) {
        const ts = t0 + 0.22 + st * 0.28;
        for (let i = 0; i < 10; i++) {
          const a = rnd() * Math.PI * 2, sp = lerpR(rnd, 1.0, 2.4);
          pools.dust.add({ ground: o.y, t: ts, life: lerpR(rnd, 0.6, 1.2), p0: [o.x, o.y + 0.05, o.z],
            v: [Math.cos(a) * sp, lerpR(rnd, 0.2, 0.7), Math.sin(a) * sp], acc: [0, 0.1, 0], drag: 1.8, s0: 0.15, s1: 0.45, alpha: 0.36, fadeIn: 0.02, color: grey([0.22, 0.21, 0.2], rnd, 0.85, 1.1), seed: rnd() });
          if (i < 5) pools.spark.add({ ground: o.y, t: ts, life: lerpR(rnd, 0.25, 0.5), p0: [o.x, o.y + 0.06, o.z],
            v: [Math.cos(a) * sp * 1.2, lerpR(rnd, 0.6, 1.6), Math.sin(a) * sp * 1.2], acc: [0, -9.81, 0], drag: 0.8, s0: 0.03, s1: 0.015, alpha: 0.9, color: [1.0, 0.6, 0.2], seed: rnd() });
        }
      }
    } else if (w === "blanket") {
      const geo = new THREE.PlaneGeometry(r * 1.5, r * 1.2, 10, 8);
      geo.rotateX(-Math.PI / 2);
      const posAttr = geo.attributes.position;
      for (let k = 0; k < posAttr.count; k++) {
        const px = posAttr.getX(k), pz = posAttr.getZ(k);
        const edge = Math.max(Math.abs(px) / (r * 0.75), Math.abs(pz) / (r * 0.6));
        posAttr.setY(k, 0.035 * Math.cos(edge * 1.4) + 0.018 * Math.sin(px * 6 + pz * 4));
      }
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({ color: e.color ? new THREE.Color(...e.color) : new THREE.Color(0x565a54), roughness: 0.88, side: THREE.DoubleSide });
      const cloth = new THREE.Mesh(geo, mat);
      cloth.position.set(o.x, o.y + 0.015, o.z);
      cloth.rotation.y = rnd() * Math.PI * 2;
      cloth.castShadow = true;
      noInk?.push(cloth);
      scene.add(cloth);
      movers.push((t) => {
        if (t < t0 + 0.05) { cloth.visible = false; return; }
        cloth.visible = true;
        const u = Math.min(1, (t - (t0 + 0.05)) / 0.3);
        const eU = 1 - Math.pow(1 - u, 2);
        cloth.position.y = o.y + 0.016 + (1 - eU) * 0.65;
        cloth.scale.set(0.65 + 0.35 * eU, 0.4 + 0.6 * eU, 0.65 + 0.35 * eU);
      });
    }
    timeline.push({ t: t0, kind: "douse", with: w, at: [o.x, o.y, o.z], power: r });
  }

  const timeline = []; // { t, kind, at, power, until? } — for foley and the gates
  // ---- F7 (cluster 3): what the car events draw besides their smoke / fire / blast (fx-expand.js): glass, sparks, parts ----
  const vSpec = (id) => (sceneSpec.vehicles || []).find((v) => v.id === id) || null;
  const vObj = (id) => (vehicles || []).find((v) => v.spec && v.spec.id === id) || null;
  const toWorld = (spec, t, x, y, z) => { const F = vehicleFrame(spec, t); return new THREE.Vector3(x, y, z).applyQuaternion(F.quat).add(F.pos); };
  // glass of the windows bursting: `out` = the push (world vector) or null = away from the middle
  function carGlass(spec, t, rnd, n, front, push = null) {
    const B = vehicleBox(spec), F = vehicleFrame(spec, t), C = new THREE.Vector3(0, B.H * 0.7, 0).applyQuaternion(F.quat).add(F.pos);
    for (let i = 0; i < n; i++) {
      const fr = front || rnd() < 0.35;
      const L = fr ? new THREE.Vector3(lerpR(rnd, -0.7, 0.7) * B.halfW, lerpR(rnd, 0.64, 0.86) * B.H, 0.16 * B.halfL)
        : new THREE.Vector3((rnd() < 0.5 ? -1 : 1) * 0.92 * B.halfW, lerpR(rnd, 0.62, 0.84) * B.H, lerpR(rnd, -0.45, 0.15) * B.halfL);
      const P = L.applyQuaternion(F.quat).add(F.pos), d = push ? push.clone() : P.clone().sub(C).setY(0).normalize().multiplyScalar(lerpR(rnd, 1.5, 4.5));
      d.x += lerpR(rnd, -0.8, 0.8); d.z += lerpR(rnd, -0.8, 0.8);
      const sz = lerpR(rnd, 0.04, 0.11);
      deb.add("glass", { t: t + rnd() * 0.04, p0: P.toArray(), v: [d.x, lerpR(rnd, 0.6, 2.6), d.z], ground: 0, scale: [sz, 0.004, sz * lerpR(rnd, 0.6, 1.3)], spin: lerpR(rnd, 8, 18), yawRest: rnd() * 6.283, flip: rnd() < 0.5 });
      if (rnd() < 0.25) pools.glint.add({ ground: -1, t: t + 0.6 + rnd(), life: Math.max(1, duration - t), p0: [P.x + d.x * 0.35, 0.012, P.z + d.z * 0.35], v: [0, 0, 0], drag: 0, s0: lerpR(rnd, 0.04, 0.07), s1: 0.04, alpha: 0.55, fadeIn: 0.05, color: [0.9, 0.92, 0.88], seed: rnd() });
    }
  }
  // sparks off metal on the road: `loc(rnd)` = a local point of the vehicle; only while it moves (or `always`)
  const CAR_SPARK = [1.0, 0.62, 0.26]; // (steel on tarmac: orange-hot, not the white of a ricochet)
  function carSparks(spec, t0, t1, rnd, loc, rate = 40, always = false) {
    for (let b = t0; b < Math.min(t1, duration); b += 1 / rate) {
      const bt = b + rnd() / rate, p = vehicleAt(spec, bt);
      if (!always && p.speed < 0.5) continue;
      const P = (() => { const F = vehicleFrame(spec, bt); return loc(rnd).applyQuaternion(F.quat).add(F.pos); })();
      const fw = [Math.sin(p.yaw) * Math.sign(p.vel || 1), Math.cos(p.yaw) * Math.sign(p.vel || 1)], sp = lerpR(rnd, 1.5, 4.5) * Math.min(1.5, 0.4 + p.speed * 0.15);
      // (big and many: a sheet of metal on the road throws a fan of them, seen in daylight from across the street)
      pools.spark.add({ ground: 0, t: bt, life: lerpR(rnd, 0.25, 0.7), p0: [P.x, Math.max(0.03, P.y), P.z], v: [-fw[0] * sp + lerpR(rnd, -1.2, 1.2), lerpR(rnd, 0.5, 3.2), -fw[1] * sp + lerpR(rnd, -1.2, 1.2)], acc: [0, -9.81, 0], drag: 0.7, s0: lerpR(rnd, 0.05, 0.09), s1: 0.025, alpha: 1, color: CAR_SPARK, seed: rnd() });
    }
  }
  // a part blown off (the bonnet, a door): a copy of its group flies, the car hides its own (motion-vehicle.js) from t
  function carPart(spec, name, t, rnd) {
    const v = vObj(spec.id), it = v && v.items && v.items[vehicleStateAt(spec, t - 0.01)], part = it && it.part && it.part(name);
    if (!part) return;
    let meshes = 0; part.traverse((o) => { if (o.isMesh) meshes++; });
    if (!meshes) return;
    applyVehicle(v, t - 0.001);
    v.group.updateMatrixWorld(true);
    const Mp = part.matrixWorld.clone(), Tp = new THREE.Vector3(), Qp = new THREE.Quaternion(), Sp = new THREE.Vector3();
    Mp.decompose(Tp, Qp, Sp);
    const c2 = part.clone(true);
    c2.position.set(0, 0, 0); c2.quaternion.identity(); c2.scale.set(1, 1, 1); c2.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(c2), size = box.getSize(new THREE.Vector3()), cL = box.getCenter(new THREE.Vector3());
    const k = size.x <= size.y && size.x <= size.z ? 0 : size.y <= size.z ? 1 : 2;
    const thin = new THREE.Vector3(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0).applyQuaternion(Qp);
    if (thin.y < 0) thin.negate();
    const Rf = new THREE.Quaternion().setFromUnitVectors(thin, new THREE.Vector3(0, 1, 0));
    c2.matrixAutoUpdate = false;
    c2.matrix.compose(new THREE.Vector3(), Rf.clone().multiply(Qp), Sp).multiply(new THREE.Matrix4().makeTranslation(-cL.x, -cL.y, -cL.z));
    c2.visible = true;
    const wrap = new THREE.Group();
    wrap.add(c2);
    const P = cL.clone().applyMatrix4(Mp), F = vehicleFrame(spec, t - 0.001);
    const out = P.clone().sub(F.pos).setY(0);
    if (out.lengthSq() < 1e-4) out.set(1, 0, 0);
    out.normalize().multiplyScalar(lerpR(rnd, 2.5, 5));
    deb.add("mesh", { mesh: wrap, t, p0: P.toArray(), v: [out.x, lerpR(rnd, 5.5, 8.5), out.z], ground: 0, scale: [1, 1, 1], half: Math.max(0.02, size.getComponent(k) * Sp.x * 0.5), q0: Rf.clone().invert(), flat: true,
      axis: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], spin: lerpR(rnd, 4, 8), yawRest: rnd() * 6.283, bounce: 0.2 });
  }
  function addCarEvent(e, rnd) {
    const spec = vSpec(e.vehicle);
    if (!spec) { console.warn(`[H3 fx] ${e.kind} at t=${e.t}: no vehicle "${e.vehicle}" — skipped`); return; }
    const t = e.t ?? 0, B = vehicleBox(spec);
    if (e.kind === "car_crash") {
      const p = vehicleAt(spec, t - 0.08), fw = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
      const P = toWorld(spec, t, 0, 0.45, B.halfL);
      timeline.push({ t, kind: "car_crash", at: P.toArray(), power: Math.min(2, 0.5 + p.speed * 0.12) });
      if (e.glass !== false) carGlass(spec, t, rnd, e.glassN ?? 36, true, fw.clone().multiplyScalar(Math.max(1.5, p.speed * 0.5)));
      // a fan of sparks off both front corners (at the speed it hit) and a dust slap rolling back along its flanks
      const sideW = new THREE.Vector3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
      for (let i = 0; i < 110; i++) {
        const sd = rnd() < 0.5 ? -1 : 1, Q = toWorld(spec, t, sd * (B.halfW + 0.05), lerpR(rnd, 0.2, 0.6), B.halfL - lerpR(rnd, 0.3, 0.5)), sp = lerpR(rnd, 0.25, 0.7) * Math.max(3, p.speed);
        pools.spark.add({ ground: 0, t: t + rnd() * 0.12, life: lerpR(rnd, 0.3, 0.8), p0: Q.toArray(), v: [-fw.x * sp * 0.55 + sideW.x * sd * sp * 0.6, lerpR(rnd, 2.2, 5.5), -fw.z * sp * 0.55 + sideW.z * sd * sp * 0.6], acc: [0, -9.81, 0], drag: 0.6, s0: lerpR(rnd, 0.04, 0.07), s1: 0.02, alpha: 1, color: CAR_SPARK, seed: rnd() });
      }
      for (let i = 0; i < 22; i++) {
        const a = rnd() * Math.PI * 2, sd = rnd() < 0.5 ? -1 : 1, Q = toWorld(spec, t, sd * lerpR(rnd, 0.9, 1.3) * B.halfW, 0.25, B.halfL * lerpR(rnd, 0.1, 0.8));
        pools.dust.add({ ground: 0, t: t + rnd() * 0.1, life: lerpR(rnd, 1.5, 3), p0: [Q.x, 0.25, Q.z], v: [Math.cos(a) * 1.4 + fw.x, lerpR(rnd, 0.2, 0.8), Math.sin(a) * 1.4 + fw.z], acc: [0, 0.05, 0], drag: 1.6,
          s0: 0.3, s1: lerpR(rnd, 1.2, 2.2), alpha: 0.42, fadeIn: 0.04, color: grey([0.5, 0.46, 0.4], rnd, 0.9, 1.1), seed: rnd() });
      }
    } else if (e.kind === "car_blast") {
      const o = vehicleFx(spec);
      if (e.glass !== false) carGlass(spec, t, rnd, 60, false);
      for (const pt of (o ? o.parts : []).filter((q) => q.t === t)) carPart(spec, pt.name, t, rnd);
      if (o && o.flip) {
        const f = o.flip, side = f.side === "right" ? -1 : 1;
        // the roof scrapes as it lands: a burst of sparks and a dust slap
        carSparks(spec, t + f.T, t + f.T + 0.5, rnd, (r) => new THREE.Vector3(lerpR(r, -0.6, 0.6) * B.halfW, B.H * 0.98, lerpR(r, -0.5, 0.5) * B.halfL), 90, true);
        timeline.push({ t: t + f.T, kind: "car_land", at: toWorld(spec, t + f.T + 0.05, 0, B.H, 0).toArray(), power: 1.3 });
        void side;
      }
    } else if (e.kind === "car_tip") {
      const o = vehicleFx(spec), f = o && o.tip;
      if (!f) return;
      const sg = f.side === "right" ? 1 : -1;
      timeline.push({ t: t + f.dur, kind: "car_tip", at: toWorld(spec, t + f.dur, 0, 0.3, 0).toArray(), power: 1 });
      if (e.glass !== false) carGlass(spec, t + f.dur, rnd, 22, false);
      // (sliding on its side: sparks from the door panels on the road while the path still moves)
      // (from the panel on the road: its back end and the near edge, where they are not hidden under the body)
      carSparks(spec, t + f.dur * 0.95, e.until ?? duration, rnd, (r) => (r() < 0.6 ? new THREE.Vector3(-sg * B.halfW, lerpR(r, 0.1, 0.9) * B.H, -B.back * lerpR(r, 0.9, 1.0)) : new THREE.Vector3(-sg * B.halfW, B.H * lerpR(r, 0.0, 0.08), lerpR(r, -0.9, 0.9) * B.halfL)), e.rate ?? 130);
    } else if (e.kind === "scrape_sparks") {
      const pt = e.point || "under";
      timeline.push({ t, kind: "scrape_sparks", at: toWorld(spec, t, 0, 0.1, 0).toArray(), power: 1, until: e.until });
      const loc = pt === "front" ? (r) => new THREE.Vector3(lerpR(r, -0.7, 0.7) * B.halfW, 0.08, B.halfL) : pt === "left" || pt === "right" ? (r) => new THREE.Vector3((pt === "left" ? 1 : -1) * B.halfW, 0.1, lerpR(r, -0.6, 0.6) * B.halfL)
        : (r) => new THREE.Vector3(lerpR(r, -0.5, 0.5) * B.halfW, 0.04, lerpR(r, -0.6, 0.6) * B.halfL);
      carSparks(spec, t, e.until ?? duration, rnd, loc, e.rate ?? 50, e.always === true);
    }
  }

  // ---- F7/Military: cannon & autocannon muzzle flash, blast smoke, tracer, ground dust ----
  function addCannonMuzzleFx(e, rnd) {
    const t = e.t ?? 0;
    const p = e.muzzlePos || [0, 2, 0];
    const d = e.muzzleDir || [0, 0, 1];
    const heavy = !!e.isHeavy;
    const S = heavy ? (e.size ?? 1.2) : (e.size ?? 0.45);
    const kind = heavy ? "tank_fire" : "apc_fire";
    timeline.push({ t, kind, at: p, power: heavy ? 1.4 : 0.75, vehicle: e.vehicle });

    // Orthogonal basis around muzzle direction for radial blast ring
    const upRef = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u1 = [d[1] * upRef[2] - d[2] * upRef[1], d[2] * upRef[0] - d[0] * upRef[2], d[0] * upRef[1] - d[1] * upRef[0]];
    const u1l = Math.hypot(...u1) || 1;
    u1[0] /= u1l; u1[1] /= u1l; u1[2] /= u1l;
    const u2 = [d[1] * u1[2] - d[2] * u1[1], d[2] * u1[0] - d[0] * u1[2], d[0] * u1[1] - d[1] * u1[0]];

    // 1. Muzzle fireball + forward jet
    const nBall = heavy ? 10 : 4;
    for (let i = 0; i < nBall; i++) {
      const fwd = lerpR(rnd, 2.5, heavy ? 11.5 : 8.0) * (heavy ? 1 : 0.7);
      const spread = lerpR(rnd, 0.3, heavy ? 2.6 : 1.0);
      const a = rnd() * Math.PI * 2;
      const vx = d[0] * fwd + (u1[0] * Math.cos(a) + u2[0] * Math.sin(a)) * spread;
      const vy = d[1] * fwd + (u1[1] * Math.cos(a) + u2[1] * Math.sin(a)) * spread;
      const vz = d[2] * fwd + (u1[2] * Math.cos(a) + u2[2] * Math.sin(a)) * spread;
      pools.ball.add({
        ground: 0, t: t + rnd() * 0.015, life: heavy ? lerpR(rnd, 0.14, 0.24) : lerpR(rnd, 0.05, 0.09),
        p0: [p[0] + d[0] * 0.15, p[1] + d[1] * 0.15, p[2] + d[2] * 0.15],
        v: [vx, vy, vz], acc: [0, 0.6, 0], drag: 5.5,
        s0: heavy ? lerpR(rnd, 0.42, 0.75) : lerpR(rnd, 0.18, 0.32),
        s1: heavy ? lerpR(rnd, 0.85, 1.45) : lerpR(rnd, 0.32, 0.55),
        alpha: 0.78, fadeIn: 0.005, heat: lerpR(rnd, 0.72, 0.94), seed: rnd(),
      });
    }

    // 2. Tracer / shell streak flying toward hitPos
    if (e.hitPos && e.flightT > 0.01) {
      const h = e.hitPos;
      const vx = (h[0] - p[0]) / e.flightT, vy = (h[1] - p[1]) / e.flightT, vz = (h[2] - p[2]) / e.flightT;
      const nTr = heavy ? 4 : 3;
      for (let i = 0; i < nTr; i++) {
        pools.spark.add({
          ground: 0, t: t + i * 0.004, life: Math.min(0.45, e.flightT),
          p0: [p[0], p[1], p[2]], v: [vx, vy, vz], acc: [0, 0, 0], drag: 0,
          s0: heavy ? 0.14 : 0.075, s1: heavy ? 0.10 : 0.055, alpha: 1.0, color: [1.0, 0.86, 0.42], seed: rnd(),
        });
      }
    }

    // 3. Muzzle blast smoke ring & lingering gunsmoke
    const nSmk = heavy ? 16 : 6;
    for (let i = 0; i < nSmk; i++) {
      const a = (i / nSmk) * Math.PI * 2 + rnd() * 0.3;
      const sp = lerpR(rnd, 1.4, heavy ? 4.4 : 2.2);
      const fwd = lerpR(rnd, 0.6, heavy ? 4.8 : 2.6);
      pools.smoke.add({
        ground: 0, t: t + lerpR(rnd, 0.03, 0.12), life: lerpR(rnd, 1.4, heavy ? 3.2 : 1.9),
        p0: [p[0] + d[0] * 0.35, p[1] + d[1] * 0.35, p[2] + d[2] * 0.35],
        v: [d[0] * fwd + (u1[0] * Math.cos(a) + u2[0] * Math.sin(a)) * sp, d[1] * fwd + (u1[1] * Math.cos(a) + u2[1] * Math.sin(a)) * sp + 0.45, d[2] * fwd + (u1[2] * Math.cos(a) + u2[2] * Math.sin(a)) * sp],
        acc: [wind[0] * 0.6, 0.35, wind[1] * 0.6], drag: 2.2,
        s0: heavy ? 0.48 : 0.22, s1: heavy ? lerpR(rnd, 1.5, 2.4) : lerpR(rnd, 0.65, 1.1),
        alpha: heavy ? 0.56 : 0.34, fadeIn: 0.03, color: grey([0.68, 0.66, 0.63], rnd, 0.85, 1.15), seed: rnd(),
      });
    }

    // 4. Propellant sparks + muzzle ground dust puff (heavy 120mm cannon overpressure)
    const nSp = heavy ? 24 : 8;
    for (let i = 0; i < nSp; i++) {
      const fwd = lerpR(rnd, 5, 16);
      const sp = lerpR(rnd, 0.8, 3.5);
      const a = rnd() * Math.PI * 2;
      pools.spark.add({
        ground: 0, t: t + rnd() * 0.02, life: lerpR(rnd, 0.15, 0.42), p0: p,
        v: [d[0] * fwd + (u1[0] * Math.cos(a) + u2[0] * Math.sin(a)) * sp, d[1] * fwd + (u1[1] * Math.cos(a) + u2[1] * Math.sin(a)) * sp, d[2] * fwd + (u1[2] * Math.cos(a) + u2[2] * Math.sin(a)) * sp],
        acc: [0, -G, 0], drag: 1.4, s0: 0.045, s1: 0.02, alpha: 1, color: [1.0, 0.72, 0.30], seed: rnd(),
      });
    }
    if (heavy && p[1] < 3.6) {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + rnd() * 0.2, sp = lerpR(rnd, 3.2, 6.2);
        pools.dust.add({
          ground: 0, t: t + 0.03 + rnd() * 0.04, life: lerpR(rnd, 1.0, 1.8),
          p0: [p[0] + Math.cos(a) * 0.5, 0.18, p[2] + Math.sin(a) * 0.5],
          v: [Math.cos(a) * sp, lerpR(rnd, 0.2, 0.6), Math.sin(a) * sp],
          acc: [wind[0], 0.1, wind[1]], drag: 2.6, s0: 0.42, s1: lerpR(rnd, 1.4, 2.2),
          alpha: 0.38, fadeIn: 0.04, color: grey([0.46, 0.42, 0.37], rnd, 0.88, 1.12), seed: rnd(),
        });
      }
    }

    // 5. Muzzle light & camera shake
    lightSources.push({
      pos: new THREE.Vector3(p[0], p[1], p[2]),
      color: 0xffc06a,
      k: (tt) => {
        const a = tt - t;
        return a < 0 || a > 0.25 ? 0 : (heavy ? 52 * S : 24 * S) * Math.exp(-a * (heavy ? 18 : 34));
      },
    });
    if (e.shake !== 0) shakes.push({ t, at: new THREE.Vector3(...p), power: (e.shake ?? (heavy ? 0.55 : 0.14)) });
  }

  const OWN_TIMELINE = ["grenade", "molotov", "fuel_sheet", "smoke_grenade", "tear_gas", "room_smoke", "dust_wave", "motes", "steam", "spray", "hose", "water_cannon", "tank_fire", "cannon_fire", "apc_fire", "turret_fire", "sprinkler", "douse", "car_crash", "car_blast", "car_tip", "scrape_sparks", "car_fire", ...COLLAPSE_KINDS];
  events.forEach((e0) => {
    const rnd = makeRng(1009 + e0._i * 7919);
    const at = e0.at != null ? fxPoint(e0.at, e0.t ?? 0, rootOf) : null;
    if (e0.at != null && !at && !e0.prefab) {
      console.warn(`[H3 fx] ${e0.kind} at t=${e0.t}: no actor "${e0.at?.actor}" — skipped`);
      return;
    }
    const e = at ? { ...e0, at } : e0;
    if (e.kind !== "burn" && !brk.kinds.includes(e.kind) && !OWN_TIMELINE.includes(e.kind)) timeline.push({ t: e.t ?? 0, kind: e.kind, at: at && (at.length >= 3 ? at : [at[0], 0, at[1]]), power: e.kind === "explosion" ? e.size ?? 1 : e.w ?? 1, until: e.until });
    if (e.kind === "fire") addFire(e, rnd);
    else if (e.kind === "smoke") addSmoke(e, rnd);
    else if (e.kind === "explosion") addExplosion(e, rnd);
    else if (e.kind === "grenade" && e._g) addGrenade(e, rnd);
    else if (e.kind === "molotov" && e._g) addMolotov(e, rnd);
    else if (e.kind === "fuel_sheet") addFuelSheet(e, rnd);
    else if (e.kind === "room_smoke") addRoomSmoke(e, rnd);
    else if ((e.kind === "smoke_grenade" || e.kind === "tear_gas") && e._g) addGasCanister(e, rnd);
    else if (e.kind === "dust_wave") addDustWave(e, rnd);
    else if (e.kind === "motes") addMotes(e, rnd);
    else if (e.kind === "steam") addSteam(e, rnd);
    else if (e.kind === "spray") addSpray(e, rnd);
    else if (e.kind === "hose" || e.kind === "water_cannon") addWaterJet(e, rnd);
    else if (/^(tank_fire|cannon_fire|apc_fire|turret_fire)$/.test(e.kind)) addCannonMuzzleFx(e, rnd);
    else if (e.kind === "sprinkler") addSprinkler(e, rnd);
    else if (e.kind === "douse") addDouse(e, rnd);
    else if (/^car_(crash|blast|tip)$|^scrape_sparks$/.test(e.kind)) addCarEvent(e, rnd);
    else if (brk.kinds.includes(e.kind)) brk.add(e, rnd);
    else if (COLLAPSE_KINDS.includes(e.kind)) clp.add(e, rnd);
  });
  for (const { id, h } of smashes) {
    // (a puff out round the head, low and quick: grey dust, a few bits of grit — no blood)
    const rnd = makeRng(6151 + Math.round(h.t * 113) + id.length * 17), [x, y, z] = h.at;
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2, sp = lerpR(rnd, 0.6, 1.6);
      pools.dust.add({ ground: 0, t: h.t + rnd() * 0.04, life: lerpR(rnd, 0.6, 1.1), p0: [x + Math.cos(a) * 0.12, y + lerpR(rnd, -0.05, 0.1), z + Math.sin(a) * 0.12],
        v: [Math.cos(a) * sp, lerpR(rnd, 0.1, 0.6), Math.sin(a) * sp], acc: [wind[0], 0.05, wind[1]], drag: 3, s0: 0.12, s1: lerpR(rnd, 0.35, 0.6), alpha: 0.42, fadeIn: 0.03,
        color: [0.55, 0.52, 0.47].map((c) => c * lerpR(rnd, 0.9, 1.1)), seed: rnd() });
    }
  }
  for (const { id, f } of rings) {
    const r = rootOf(id, f.t);
    if (r) addDustWave({ at: [r.x, r.z], t: f.t, r: 1.5 * f.ring, speed: 3.4 * f.ring, h: 0.35 * f.ring, hang: 1.4, color: [0.5, 0.46, 0.4] }, makeRng(7717 + Math.round(f.t * 97) + id.length * 31));
  }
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
  {
    const rnd = makeRng(4243);
    for (const q of waterSpray) {
      const n = q.n ?? 2, P = q.power ?? 0.6;
      for (let i = 0; i < n; i++) {
        const j = () => lerpR(rnd, -0.09, 0.09);
        pools.water.add({
          ground: q.ground ?? 0,
          t: q.t + rnd() * 0.05,
          life: lerpR(rnd, 0.28, 0.56),
          p0: [q.x + j(), q.y + rnd() * 0.04, q.z + j()],
          v: [
            (q.vx || 0) * lerpR(rnd, 0.75, 1.25) + lerpR(rnd, -0.45, 0.45),
            (q.vy || 0.8) * lerpR(rnd, 0.75, 1.25) + 0.25 * P,
            (q.vz || 0) * lerpR(rnd, 0.75, 1.25) + lerpR(rnd, -0.45, 0.45),
          ],
          acc: [wind[0] * 0.4, -G * 0.85, wind[1] * 0.4],
          drag: 0.75,
          s0: 0.065 + 0.04 * P,
          s1: 0.14 + 0.08 * P,
          alpha: 0.72,
          fadeIn: 0.015,
          color: grey([0.88, 0.96, 1.0], rnd, 0.92, 1.04),
          seed: rnd(),
        });
      }
    }
  }
  for (const p of heliWash.puffs) pools.dust.add(p);
  for (const p of planeTouch.puffs) pools.dust.add(p);
  for (const p of planeTouch.waterPuffs) pools.water.add(p);
  const meshes = Object.values(pools).map((p) => p.build(scene, noInk)).filter(Boolean);
  // soft particles: the scene's depth (opaque things only), drawn by prepass() just before each frame
  const depthU = { tex: { value: null }, has: { value: 0 }, near: { value: 0.1 }, far: { value: 1000 } };
  for (const p of Object.values(pools)) p.useDepth(depthU);
  let depthRT = null, hideInPrepass = null, lastCam = null;
  const FX_LAYER = 30;
  const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false });
  const _sz = new THREE.Vector2();
  if (lightSources.length) pools.smoke.setWarm(0.18, 0.08, 0.025);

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
      for (const f of movers) f(t);
      for (const p of Object.values(pools)) p.setTime(t);
      // anchors follow the bodies (and the limbs that fly off)
      if (anchors.length) {
        for (const f of figures.values()) f.root.updateMatrixWorld(true);
        for (let i = 0; i < anchors.length; i++) anchorPos[i].copy(anchors[i]());
        for (const p of Object.values(pools)) p.setAnchors(anchorPos);
      }
      deb.apply(t);
      brk.apply(t);
      clp.apply(t);
      // decals
      for (const d of decals) {
        const a = t - d.t, m = d.mesh;
        if (d.kind === "scorch") m.material.opacity = a < 0 ? 0 : Math.min(0.85, a / 0.3);
        else if (d.kind === "hot") m.material.opacity = a < 0 ? 0 : Math.min(1, a / 0.1) * Math.exp(-a / 0.6) * 0.75; // (a long dark-red glow read as a pool of blood: amber, gone in ~1.5 s)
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
        const ch = a < 0 ? 0 : Math.min(1, a / (c.ramp ?? 1.6));
        const emb = a < 0 ? 0 : Math.min(1, a / 0.4) * (0.12 + 0.88 * Math.exp(-a / (c.dur * 0.35))) * (0.75 + 0.25 * Math.sin(t * 11.3));
        for (const tf of c.tufts || []) {
          const k = Math.max(1e-4, 1 - Math.max(0, (a - 0.4) / 1.4));
          tf.m.scale.copy(tf.s).multiplyScalar(k);
        }
        for (const m of c.mats) {
          m.userData.uChar.value = ch * (c.max ?? 0.72);   // ~3/4 of the body black char, the rest sooty cloth with glowing rims
          m.userData.uEmb.value = emb * (c.emb ?? 1);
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
          L.position.copy(typeof c.s.pos === "function" ? c.s.pos(t) : c.s.pos);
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
    prepass(renderer, camera, t = null, sharedDepthTex = null) {
      if (!meshes.length || !renderer || !camera?.isPerspectiveCamera) return;
      lastCam = camera;
      if (t != null && !Object.values(pools).some((p) => p.isActiveAt(t))) {
        depthU.has.value = 0;
        return;
      }
      if (sharedDepthTex) {
        depthU.tex.value = sharedDepthTex;
        depthU.near.value = camera.near;
        depthU.far.value = camera.far;
        depthU.has.value = 1;
        return;
      }
      renderer.getDrawingBufferSize(_sz);
      // (full size: at half size the occlusion of a sprite seen through a hole came out stair-stepped)
      const w = Math.max(1, _sz.x), h = Math.max(1, _sz.y);
      if (!depthRT || depthRT.width !== w || depthRT.height !== h) {
        depthRT?.dispose();
        depthRT = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h), depthBuffer: true });
        depthRT.texture.generateMipmaps = false;
      }
      depthU.tex.value = depthRT.depthTexture;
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
      const crowdInst = crowdInstHide();
      renderer.render(scene, camera);
      crowdInstDraw(renderer, camera, depthMat, crowdInst);   // instanced crowd figures skinned, not in their rest pose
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
      return [
        ...timeline,
        ...heliWash.timeline,
        ...planeTouch.timeline,
        ...brk.timeline,
        ...clp.timeline,
        ...burners.flatMap(([id, tr]) => tr.burns.map((b) => ({ t: b.t, kind: "burn", actor: id, until: b.t + (b.dur ?? 14) }))),
        ...crowdBurners.map((cb) => ({ t: cb.t, kind: "burn", crowdIdx: cb.idx, until: cb.t + (cb.dur ?? 8) })),
      ].sort((a, b) => a.t - b.t);
    },
    meshes,
  };
}
