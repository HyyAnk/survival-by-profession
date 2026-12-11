// H3: Watercraft visual FX — seekable Kelvin bow V-wake, stern propeller wash,
// catenary mooring lines to quay/pier bollards, and bow/prop/oar spray descriptors for fx-scene.js.
// Pure functions of t with pre-allocated geometries for 100% deterministic seekability.
import * as THREE from "../vendor/three.module.js";
import {
  IS_WATERCRAFT,
  vehicleAt,
  vehicleFrame,
  vehicleBox,
  vehicleScale,
  vehiclePoint,
  resolveMooring,
  nearestBerth,
} from "./motion-vehicle.js";
import { vehicleGeo } from "./vehicle-geo.js";
import { waterWaveAt } from "./water.js";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

const WAKE_VERT = /* glsl */ `
attribute float aAlpha;
attribute float aEdge;
varying float vAlpha;
varying float vEdge;
void main() {
  vAlpha = aAlpha;
  vEdge = aEdge;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const WAKE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uBaseAlpha;
varying float vAlpha;
varying float vEdge;
void main() {
  // Soft frothy edge profile across ribbon width (aEdge in -1..1)
  float cross = smoothstep(1.0, 0.22, abs(vEdge));
  float a = vAlpha * cross * uBaseAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor, a);
}
`;

function makeWakeMaterial(color = 0xf4fbff, baseAlpha = 0.78) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uBaseAlpha: { value: baseAlpha },
    },
    vertexShader: WAKE_VERT,
    fragmentShader: WAKE_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
}

function createRibbon(slices, mat, renderOrder = 5) {
  const nVerts = slices * 2;
  const pos = new Float32Array(nVerts * 3);
  const norm = new Float32Array(nVerts * 3);
  const alpha = new Float32Array(nVerts);
  const edge = new Float32Array(nVerts);
  const idx = [];
  for (let i = 0; i < slices; i++) {
    edge[2 * i] = -1;
    edge[2 * i + 1] = 1;
    norm[2 * i * 3 + 1] = 1;
    norm[(2 * i + 1) * 3 + 1] = 1;
    if (i > 0) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  const geom = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  const alphaAttr = new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage);
  geom.setAttribute("position", posAttr);
  geom.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
  geom.setAttribute("aAlpha", alphaAttr);
  geom.setAttribute("aEdge", new THREE.BufferAttribute(edge, 1));
  geom.setIndex(idx);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = renderOrder;
  mesh.userData.excludeFromAO = true;
  mesh.userData.excludeFromOutline = true;
  return { mesh, pos, alpha, posAttr, alphaAttr, slices };
}

function createRopeMesh(segs, radius, mat) {
  const radSeg = 6;
  const ringPts = segs + 1;
  const nVerts = ringPts * radSeg;
  const pos = new Float32Array(nVerts * 3);
  const idx = [];
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radSeg; j++) {
      const nj = (j + 1) % radSeg;
      const a = i * radSeg + j, b = i * radSeg + nj;
      const c = (i + 1) * radSeg + j, d = (i + 1) * radSeg + nj;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geom = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  geom.setAttribute("position", posAttr);
  geom.setIndex(idx);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.visible = false;
  return { mesh, pos, posAttr, segs, radSeg, radius };
}

function updateRope(rope, p0, p1, sag) {
  const { pos, posAttr, segs, radSeg, radius, mesh } = rope;
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  if (len < 0.05 || len > 35) {
    mesh.visible = false;
    return;
  }
  dir.divideScalar(len);
  const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const u = new THREE.Vector3().crossVectors(dir, up).normalize();
  const v = new THREE.Vector3().crossVectors(dir, u).normalize();

  for (let i = 0; i <= segs; i++) {
    const s = i / segs;
    const dip = 4 * s * (1 - s) * sag;
    const cx = p0.x + (p1.x - p0.x) * s;
    const cy = p0.y + (p1.y - p0.y) * s - dip;
    const cz = p0.z + (p1.z - p0.z) * s;
    for (let j = 0; j < radSeg; j++) {
      const th = (j / radSeg) * Math.PI * 2;
      const cs = Math.cos(th) * radius, sn = Math.sin(th) * radius;
      const vi = (i * radSeg + j) * 3;
      pos[vi] = cx + u.x * cs + v.x * sn;
      pos[vi + 1] = cy + u.y * cs + v.y * sn;
      pos[vi + 2] = cz + u.z * cs + v.z * sn;
    }
  }
  posAttr.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  mesh.visible = true;
}

function waterSurfaceAt(spec, x, z, t) {
  const W = (spec._water && spec._water(x, z)) || { level: spec.waterLevel ?? 0, sea: spec.sea || "chop" };
  const lvl = W.level ?? spec.waterLevel ?? 0;
  const amp = spec.waveAmp ?? W.waveAmp;
  const wv = waterWaveAt(x, z, t, { sea: spec.sea ?? W.sea ?? "chop", amp, flow: spec.flow ?? W.flow, wind: spec.wind ?? W.wind });
  return lvl + wv.y + 0.03;
}

/** Pick nearest bollard to a 3D world point. */
function pickBollard(pt, bollards, maxDist = 18) {
  if (!pt || !bollards || !bollards.length) return null;
  let best = null, bestD = maxDist;
  for (const b of bollards) {
    const bx = Array.isArray(b) ? b[0] : (b.x ?? b.pos?.[0]);
    const bz = Array.isArray(b) ? b[2] ?? b[1] : (b.z ?? b.pos?.[2]);
    const by = Array.isArray(b) ? (b.length >= 3 ? b[1] : 0) : (b.y ?? b.pos?.[1] ?? 0);
    if (!Number.isFinite(bx) || !Number.isFinite(bz)) continue;
    const d = Math.hypot(pt.x - bx, pt.z - bz);
    if (d < bestD) {
      bestD = d;
      best = new THREE.Vector3(bx, by, bz);
    }
  }
  return best;
}

/** Update one Kelvin wake arm (`side = +1` port, `-1` starboard). */
function updateWakeArm(ribbon, spec, B, sc, t, wakeLife, side) {
  const { slices, pos, alpha, posAttr, alphaAttr, mesh } = ribbon;
  const bowZ = B.halfL * sc * 0.78;
  const bowX = side * B.halfW * sc * 0.24;
  // ~19.47° Kelvin wave angle from boat heading, curving outward as wake ages
  const kelvinTan = 0.354;
  let maxA = 0;

  for (let i = 0; i < slices; i++) {
    const u = i / (slices - 1);
    const age = u * wakeLife;
    const ts = t - age;
    const p = vehicleAt(spec, ts);
    const spd = p.speed;
    const vNorm = smoothstep(0.18, 2.8, spd);

    const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    // Lateral drift proportional to age * forward speed projected along Kelvin angle
    const spread = (0.04 + age * clamp(spd * 0.42, 0.35, 2.4) * kelvinTan) * side;
    const wx = p.x + (bowX + spread) * c + bowZ * s;
    const wz = p.z - (bowX + spread) * s + bowZ * c;
    const wy = waterSurfaceAt(spec, wx, wz, t);

    // Outward tangent across the arm
    const outX = side * c * 0.94 - s * 0.34;
    const outZ = -side * s * 0.94 - c * 0.34;
    const halfWidth = clamp(0.11 + B.halfW * 0.16 * sc, 0.12, 1.4) * (0.35 + u * 2.15) * (0.55 + 0.45 * vNorm);

    const vi = i * 6;
    pos[vi] = wx - outX * halfWidth;
    pos[vi + 1] = wy;
    pos[vi + 2] = wz - outZ * halfWidth;
    pos[vi + 3] = wx + outX * halfWidth;
    pos[vi + 4] = wy;
    pos[vi + 5] = wz + outZ * halfWidth;

    const fade = Math.pow(1 - u, 1.35) * smoothstep(0, 0.08, u) * vNorm;
    alpha[2 * i] = fade;
    alpha[2 * i + 1] = fade;
    if (fade > maxA) maxA = fade;
  }

  mesh.visible = maxA > 0.015;
  if (mesh.visible) {
    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }
}

/** Update turbulent stern propeller / transom wash ribbon. */
function updatePropWash(ribbon, spec, B, sc, t, wakeLife) {
  const { slices, pos, alpha, posAttr, alphaAttr, mesh } = ribbon;
  const sternZ = -B.back * sc * 0.94;
  let maxA = 0;

  for (let i = 0; i < slices; i++) {
    const u = i / (slices - 1);
    const age = u * wakeLife * 0.88;
    const ts = t - age;
    const p = vehicleAt(spec, ts);
    const spd = p.speed;
    const vNorm = smoothstep(0.25, 2.5, spd);

    const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
    const wx = p.x + sternZ * s;
    const wz = p.z + sternZ * c;
    const wy = waterSurfaceAt(spec, wx, wz, t) + 0.005;

    // Slight sinusoidal swirl in prop wash width
    const wobble = 1 + 0.12 * Math.sin(u * 11 - t * 6.5);
    const halfWidth = clamp(B.halfW * 0.32 * sc, 0.14, 1.8) * (0.45 + u * 1.45) * wobble * (0.5 + 0.5 * vNorm);

    const vi = i * 6;
    pos[vi] = wx - c * halfWidth;
    pos[vi + 1] = wy;
    pos[vi + 2] = wz + s * halfWidth;
    pos[vi + 3] = wx + c * halfWidth;
    pos[vi + 4] = wy;
    pos[vi + 5] = wz - s * halfWidth;

    const fade = Math.pow(1 - u, 1.5) * smoothstep(0, 0.06, u) * vNorm * 0.85;
    alpha[2 * i] = fade;
    alpha[2 * i + 1] = fade;
    if (fade > maxA) maxA = fade;
  }

  mesh.visible = maxA > 0.015;
  if (mesh.visible) {
    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }
}

/** Create watercraft wakes, prop wash, and mooring ropes scene group (`apply(t)` seek-safe). */
export function createWatercraftFx(vehicles, noInk = null) {
  const specs = (vehicles || []).filter((v) => IS_WATERCRAFT(v));
  if (!specs.length) return null;

  const group = new THREE.Group();
  group.name = "watercraft-fx";

  const wakeMat = makeWakeMaterial(0xf3fbff, 0.72);
  const washMat = makeWakeMaterial(0xe7f6ff, 0.65);
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb99d73, roughness: 0.92, metalness: 0.0 });

  const items = [];
  for (const spec of specs) {
    if (spec.wake === false && spec.mooring === false) continue;
    const g = vehicleGeo(spec);
    const B = vehicleBox(spec);
    const sc = vehicleScale(spec);
    const wakeLife = spec.wakeLife ?? clamp(1.8 + B.halfL * sc * 0.42, 2.4, 5.2);
    const slices = 26;

    const portWake = spec.wake === false ? null : createRibbon(slices, wakeMat, 5);
    const stbdWake = spec.wake === false ? null : createRibbon(slices, wakeMat, 5);
    const propWash = spec.wake === false ? null : createRibbon(slices, washMat, 4);
    for (const r of [portWake, stbdWake, propWash]) {
      if (!r) continue;
      group.add(r.mesh);
      if (noInk) noInk.push(r.mesh);
    }

    const bowRope = createRopeMesh(10, 0.016, ropeMat);
    const sternRope = createRopeMesh(10, 0.016, ropeMat);
    group.add(bowRope.mesh, sternRope.mesh);
    if (noInk) noInk.push(bowRope.mesh, sternRope.mesh);

    items.push({ spec, g, B, sc, wakeLife, portWake, stbdWake, propWash, bowRope, sternRope });
  }

  if (!items.length) return null;

  return {
    group,
    apply(t) {
      for (const it of items) {
        const { spec, B, sc, wakeLife, portWake, stbdWake, propWash, bowRope, sternRope } = it;
        if (portWake) updateWakeArm(portWake, spec, B, sc, t, wakeLife, 1);
        if (stbdWake) updateWakeArm(stbdWake, spec, B, sc, t, wakeLife, -1);
        if (propWash) updatePropWash(propWash, spec, B, sc, t, wakeLife);

        const p = vehicleAt(spec, t);
        const moor = resolveMooring(spec, t, p);
        if (!moor || p.speed > 0.35) {
          bowRope.mesh.visible = false;
          sternRope.mesh.visible = false;
          continue;
        }

        const nb = moor.berth || nearestBerth(spec._berths, p.x, p.z, B.halfW * sc + 10);
        const bollards = moor.bollards || (nb && nb.bollards) || (moor.bollard ? [moor.bollard] : []);
        const bowCleat =
          vehiclePoint(spec, "bow_line", t) ||
          vehiclePoint(spec, "bow", t) ||
          (() => {
            const F = vehicleFrame(spec, t);
            return new THREE.Vector3(0, (B.maxY ?? 0.6) * 0.65, B.halfL * 0.85).multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
          })();

        let bowTarget = moor.to ? new THREE.Vector3(...moor.to) : pickBollard(bowCleat, bollards, 14);
        if (!bowTarget && nb) {
          // Tie onto berth edge if no separate bollard coords exist
          bowTarget = new THREE.Vector3(nb.edgePt[0], nb.topY + 0.14, nb.edgePt[1]);
        }

        if (bowTarget) {
          const d = bowCleat.distanceTo(bowTarget);
          updateRope(bowRope, bowCleat, bowTarget, clamp(d * 0.08, 0.06, 0.45));
        } else {
          bowRope.mesh.visible = false;
        }

        // Larger craft or multi-bollard piers also run a stern breast/spring line
        if (bollards.length >= 2 && (B.halfL * sc > 2.8 || spec.sternLine)) {
          const sternCleat =
            vehiclePoint(spec, "stern", t) ||
            (() => {
              const F = vehicleFrame(spec, t);
              return new THREE.Vector3(0, (B.maxY ?? 0.6) * 0.65, -B.back * 0.85).multiplyScalar(F.scale).applyQuaternion(F.quat).add(F.pos);
            })();
          const sternTarget = pickBollard(sternCleat, bollards.filter((b) => {
            const bx = Array.isArray(b) ? b[0] : (b.x ?? b.pos?.[0]);
            const bz = Array.isArray(b) ? b[2] ?? b[1] : (b.z ?? b.pos?.[2]);
            return !bowTarget || Math.hypot(bx - bowTarget.x, bz - bowTarget.z) > 0.6;
          }), 14);
          if (sternTarget) {
            const d2 = sternCleat.distanceTo(sternTarget);
            updateRope(sternRope, sternCleat, sternTarget, clamp(d2 * 0.08, 0.06, 0.45));
          } else {
            sternRope.mesh.visible = false;
          }
        } else {
          sternRope.mesh.visible = false;
        }
      }
    },
  };
}

/** Deterministic water spray & oar-splash particle events for fx-scene.js `pools.water`. */
export function watercraftSpray(vehicles, durationHint = null) {
  const out = [];
  for (const spec of vehicles || []) {
    if (!IS_WATERCRAFT(spec) || spec.spray === false) continue;
    let g;
    try { g = vehicleGeo(spec); } catch { continue; }
    if (!g) continue;
    const B = vehicleBox(spec), sc = vehicleScale(spec);
    const vType = (g.hull && g.hull.variant) || spec.variant || "rowboat";
    const isPaddled = vType === "rowboat" || vType === "canoe" || vType === "raft";
    const hasMotor = !!g.joints?.motor || !isPaddled;

    const times = (spec.path || []).map((k) => k.t).filter(Number.isFinite);
    const t0 = spec.t0 ?? (times.length ? Math.min(...times) : 0);
    const t1 = spec.t1 ?? (times.length ? Math.max(...times) : (durationHint ?? 20));
    if (!(t1 > t0)) continue;

    let prevPhase = null;
    for (let t = t0; t <= t1; t += 0.07) {
      const p = vehicleAt(spec, t);
      const spd = p.speed;
      if (spd < 0.25) {
        prevPhase = (p.dist * 2.1 + t * 0.35) % (Math.PI * 2);
        continue;
      }

      const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      const toW = (lx, lz) => [p.x + lx * c + lz * s, p.z - lx * s + lz * c];

      // 1. Bow spray when cutting fast through waves
      if (spd > 2.2) {
        const bowFactor = clamp((spd - 2.2) / 5.5, 0.15, 1.0);
        for (const sgn of [-1, 1]) {
          const [wx, wz] = toW(sgn * B.halfW * sc * 0.42, B.halfL * sc * 0.72);
          const wy = waterSurfaceAt(spec, wx, wz, t);
          // Outward spray perpendicular-aft of bow + upward toss
          const vx = (c * sgn * 1.4 - s * 0.4) * (0.9 + bowFactor * 1.5);
          const vz = (-s * sgn * 1.4 - c * 0.4) * (0.9 + bowFactor * 1.5);
          out.push({
            kind: "water",
            t,
            x: wx,
            y: wy + 0.06,
            z: wz,
            ground: wy - 0.03,
            vx,
            vy: 0.9 + bowFactor * 1.7,
            vz,
            power: bowFactor,
            n: Math.round(1 + bowFactor * 2),
          });
        }
      }

      // 2. Stern prop / rooster-tail churn
      if (hasMotor && spd > 1.8) {
        const propFactor = clamp((spd - 1.8) / 5.0, 0.2, 1.0);
        const [wx, wz] = toW(0, -B.back * sc * 1.02);
        const wy = waterSurfaceAt(spec, wx, wz, t);
        out.push({
          kind: "water",
          t,
          x: wx,
          y: wy + 0.04,
          z: wz,
          ground: wy - 0.03,
          vx: -s * spd * 0.25,
          vy: 0.7 + propFactor * 1.3,
          vz: -c * spd * 0.25,
          power: propFactor * 0.85,
          n: 2,
        });
      }

      // 3. Oar blade water entry splashes synced to oar cycle (rowboat / raft)
      if (isPaddled && (g.joints?.oar_l || vType === "canoe" || vType === "raft")) {
        const phase = ((p.dist * 2.1 + t * 0.35) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        // Trigger splash as oar sweeps downward/forward around phase ~ 0.35 rad
        if (prevPhase != null && prevPhase < 0.35 && phase >= 0.35) {
          for (const sgn of [-1, 1]) {
            const [wx, wz] = toW(sgn * (B.halfW * sc + 0.55), -0.1);
            const wy = waterSurfaceAt(spec, wx, wz, t);
            out.push({
              kind: "water",
              t,
              x: wx,
              y: wy + 0.02,
              z: wz,
              ground: wy - 0.03,
              vx: c * sgn * 0.4 - s * 0.6,
              vy: 1.05,
              vz: -s * sgn * 0.4 - c * 0.6,
              power: 0.65,
              n: 4,
            });
          }
        }
        prevPhase = phase;
      }
    }
  }
  return out;
}
