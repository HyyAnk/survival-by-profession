import * as THREE from "../vendor/three.module.js";
import { makeRng } from "./materials.js";
import { createImpactFx } from "./impact-fx.js";

/**
 * Deterministic FX manager for H3 scenes:
 * exterior storm rain, actor water-shed droplets, muzzle flash + tracer,
 * spinning brass shell casings, wispy gunsmoke, and impact dust puffs.
 */
export function createFxSystem(scene, excludeFromOutline, fxSpec = {}) {
  // 1) Exterior stormy rain
  const rainGroup = new THREE.Group();
  scene.add(rainGroup);
  excludeFromOutline.push(rainGroup);

  const rainDrops = [];
  if (fxSpec.rainBox) {
    const { x0, x1, z0, z1, count = 42 } = fxSpec.rainBox;
    const rng = makeRng(707);
    const dropGeo = new THREE.BoxGeometry(0.012, 0.38, 0.012);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xa6cbe0, transparent: true, opacity: 0.62 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat);
      m.rotation.z = 0.22;
      rainDrops.push({
        m,
        x: x0 + rng() * (x1 - x0),
        y0: rng() * 3.4,
        z: z0 + rng() * (z1 - z0),
        spd: 4.5 + rng() * 2.5,
      });
      rainGroup.add(m);
    }
  }

  // 2) Rain droplets shedding off an actor
  const shedDrops = [];
  const shedGeo = new THREE.CylinderGeometry(0.005, 0.009, 0.055, 6);
  const shedMat = new THREE.MeshBasicMaterial({ color: 0xbfe2f5, transparent: true, opacity: 0.72 });
  const shedRng = makeRng(808);
  for (let i = 0; i < 14; i++) {
    const d = new THREE.Mesh(shedGeo, shedMat);
    d.visible = false;
    scene.add(d);
    shedDrops.push({
      m: d,
      ox: (shedRng() - 0.5) * 0.45,
      oz: (shedRng() - 0.5) * 0.45,
      yStart: 0.8 + shedRng() * 0.9,
      phase: shedRng(),
      spd: 1.4 + shedRng() * 0.6,
    });
    excludeFromOutline.push(d);
  }

  // 3) Gunfire flash, tracer, brass casings & gunsmoke
  const muzzleLight = new THREE.PointLight(0xffb866, 0, 8, 2.0);
  scene.add(muzzleLight);

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffe48f,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const flashStar = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 4), flashMat);
    spike.rotation.z = (i * Math.PI) / 4;
    flashStar.add(spike);
  }
  flashStar.visible = false;
  scene.add(flashStar);
  excludeFromOutline.push(flashStar);

  const tracerMat = new THREE.MeshBasicMaterial({ color: 0xfff0aa, transparent: true, opacity: 0.85 });
  const tracerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 6), tracerMat);
  tracerMesh.visible = false;
  scene.add(tracerMesh);
  excludeFromOutline.push(tracerMesh);

  const brassMat = new THREE.MeshBasicMaterial({ color: 0xe2b94c });
  const shells = [];
  for (let i = 0; i < 8; i++) {
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.028, 8), brassMat);
    sh.visible = false;
    scene.add(sh);
    shells.push(sh);
    excludeFromOutline.push(sh);
  }

  const drawImpacts = createImpactFx(scene, excludeFromOutline);
  const smokeWisps = [];
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xd4dcdf, transparent: true, depthWrite: false });
  for (let i = 0; i < 3; i++) {
    const sm = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), smokeMat.clone());
    sm.visible = false;
    scene.add(sm);
    smokeWisps.push(sm);
    excludeFromOutline.push(sm);
  }

  const puffs = [];
  const puffMat = new THREE.MeshBasicMaterial({ color: 0xe6eae8, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 11; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), puffMat.clone());
    m.visible = false;
    scene.add(m);
    puffs.push(m);
    excludeFromOutline.push(m);
  }

  function showPuffCluster(startIdx, count, origin, age, dur = 0.55, spread = 0.42) {
    if (age < 0 || age > dur) {
      for (let i = 0; i < count; i++) puffs[startIdx + i].visible = false;
      return;
    }
    const k = age / dur;
    for (let i = 0; i < count; i++) {
      const m = puffs[startIdx + i];
      m.visible = true;
      const ang = (i / count) * Math.PI * 2 + 0.4;
      m.position.set(
        origin.x + Math.cos(ang) * spread * k,
        origin.y + Math.abs(Math.sin(ang * 1.3)) * 0.22 * k + 0.07 * k,
        origin.z + Math.sin(ang) * spread * k
      );
      const sc = 0.4 + Math.sin(k * Math.PI) * 1.05;
      m.scale.setScalar(sc);
      m.material.opacity = (1 - k) * 0.65;
    }
  }

  function update(t, { shotEvents = [], activeMuzzle = null, shedActorPos = null, shedWindow = null, boomHits = [], boomSpot = null, floorImpacts = [] } = {}) {
    for (const r of rainDrops) {
      const y = 3.4 - ((r.y0 + t * r.spd) % 3.4);
      r.m.position.set(r.x - (3.4 - y) * 0.16, y, r.z);
    }

    if (shedActorPos && shedWindow && t >= shedWindow[0] && t <= shedWindow[1]) {
      const fade = 1 - THREE.MathUtils.clamp((t - (shedWindow[1] - 1.7)) / 1.7, 0, 1);
      for (const sd of shedDrops) {
        const cyc = (t * sd.spd + sd.phase) % 1;
        sd.m.visible = fade > 0.05;
        sd.m.position.set(shedActorPos.x + sd.ox, Math.max(0.02, sd.yStart * (1 - cyc * cyc)), shedActorPos.z + sd.oz);
      }
      shedMat.opacity = 0.68 * fade;
    } else {
      for (const sd of shedDrops) sd.m.visible = false;
    }

    let flashActive = false;
    let tracerActive = false;
    let latestSmokeOrigin = null;
    let latestSmokeAge = 99;

    for (let i = 0; i < shotEvents.length; i++) {
      const ev = shotEvents[i];
      const age = t - ev.t;
      const origin = ev.muzzle || activeMuzzle;

      if (age >= 0 && age < 0.085 && origin) {
        flashActive = true;
        const mPos = origin;
        muzzleLight.position.copy(mPos);
        muzzleLight.intensity = (1 - age / 0.085) * 1.1;
        flashStar.position.copy(mPos);
        flashStar.rotation.y = t * 40;
        flashStar.scale.setScalar(0.30 + (1 - age / 0.085) * 0.26);

        const flight = (ev.impactT ?? ev.t) - ev.t;
        if (ev.target && age < flight + .034) {
          tracerActive = true;
          const dir = new THREE.Vector3().subVectors(ev.surface?.point ?? ev.target, mPos);
          const len = dir.length();
          const tip = flight > 0 ? Math.min(1, age / flight) : 1;
          const tail = Math.max(0, tip - Math.min(.24, .32 / (len || 1)));
          tracerMesh.position.copy(mPos).addScaledVector(dir, (tail + tip) / 2);
          tracerMesh.scale.set(.45, len * (tip - tail), .45);
          tracerMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
          tracerMesh.visible = true;
        }
      }
      if (age >= 0.05 && age < .49 && ev.muzzle && age - .05 < latestSmokeAge) {
        latestSmokeOrigin = ev.muzzle;
        latestSmokeAge = age - 0.05;
      }

      const sh = shells[i];
      if (sh && age >= 0 && age < 8.0 && ev.muzzle) {
        sh.visible = true;
        const tHit = 0.52;
        const ex = ev.ejectRight ? ev.ejectRight[0] : 0.75;
        const ez = ev.ejectRight ? ev.ejectRight[2] : 0.55;
        let sx, sy, sz;
        if (age < tHit) {
          sx = ev.muzzle.x + ex * age * 1.4;
          sz = ev.muzzle.z + ez * age * 1.4;
          sy = Math.max(0.012, ev.muzzle.y + 1.6 * age - 4.9 * age * age);
          sh.rotation.set(age * 24, age * 17, age * 31);
        } else {
          const bAge = Math.min(age - tHit, 0.35);
          const tot = tHit + bAge * 0.55;
          sx = ev.muzzle.x + ex * tot * 1.4;
          sz = ev.muzzle.z + ez * tot * 1.4;
          sy = 0.012 + Math.max(0, 0.65 * bAge - 4.9 * bAge * bAge);
          sh.rotation.set(Math.PI / 2, i * 1.1 + bAge * 6, 0);
        }
        sh.position.set(sx, sy, sz);
      } else if (sh) {
        sh.visible = false;
      }
    }

    if (!flashActive) {
      muzzleLight.intensity = 0;
      flashStar.visible = false;
    } else {
      flashStar.visible = true;
    }
    if (!tracerActive) tracerMesh.visible = false;

    if (latestSmokeOrigin) {
      for (let i = 0; i < smokeWisps.length; i++) {
        const w = smokeWisps[i];
        const wAge = latestSmokeAge - i * .05;
        if (wAge > 0 && wAge < .34) {
          const k = wAge / .34;
          w.visible = true;
          w.position.set(
            latestSmokeOrigin.x + Math.sin(wAge * 5 + i * 1.7) * (.015 + k * .04),
            latestSmokeOrigin.y + wAge * 0.58,
            latestSmokeOrigin.z + Math.cos(wAge * 4 + i * 1.3) * (.015 + k * .04)
          );
          w.scale.setScalar(0.42 + k * 1.45);
          w.material.opacity = (1 - k) * .065;
        } else {
          w.visible = false;
        }
      }
    } else {
      for (const w of smokeWisps) w.visible = false;
    }

    drawImpacts(t, shotEvents);

    let latestBoomAge = 99;
    for (const bt of boomHits) {
      const a = t - bt;
      if (a >= 0 && a < 0.65) latestBoomAge = Math.min(latestBoomAge, a);
    }
    if (boomSpot && latestBoomAge < 0.65) showPuffCluster(0, 5, boomSpot, latestBoomAge, 0.65, 0.72);
    else showPuffCluster(0, 5, new THREE.Vector3(), 99);

    let activeImpact = null;
    let impactAge = 99;
    for (const fi of floorImpacts) {
      const a = t - fi.t;
      if (a >= 0 && a < 0.65 && a < impactAge) {
        impactAge = a;
        activeImpact = fi.pos;
      }
    }
    if (activeImpact) showPuffCluster(5, 6, activeImpact, impactAge, 0.60, 0.55);
    else showPuffCluster(5, 6, new THREE.Vector3(), 99);
  }

  return { update };
}
