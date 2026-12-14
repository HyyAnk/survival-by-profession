// city-far-lights.js — the far city's STREETS (owner 2026-12-11, after "GTA làm thế nào"): what stands on the far roads.
//   night (GTA's distant-lights trick: each light one dot): street lamps along every far road + car lights running on
//     them (white heads coming toward the camera, red tails going away) + the pool of light each lamp throws on the ground.
//     sky.js sets the strength through city.setNight, using the lit windows' curve (city.js: farGlow).
//   near (level-0 tiles, day and night — a low pass over far blocks): the lamp posts and cars parked along the kerbs.
//
//   const S = createFarStreets({ roads, groundAt, waterAt, lights, traffic, tile });  group.add(S.group);
//   S.furniture(tileKey) → { posts: [x, y, z, yaw]…, parked: [x, y, z, yaw, colour]… }  (city-far.js builds them per tile)
//   S.setTime(t)   — the cars sit on the timeline (seekable: a frame on its own gives the same picture)
//   S.setNight(k)  — 0 = day (the lights are not drawn), 1 = full night; call it after setTime each frame (places the cars)
//
// roads = [{ cls, closed, P: [[x, z], …] }] in layout metres (the far file v2, far-city-build.mjs). Half-widths measured on
// the atlas (centre line → lot edge, median): local 6.3 m, arterial 10.8, freeway 16.7, lane 4.5.
import * as THREE from "../vendor/three.module.js";

// per road class: lamp [spacing m, offset from the centre m, both sides?, colour], car [spacing per direction m, lane offset
// m, speed m/s], kerb = parked cars [offset m, share of the kerb taken]
const CLS = {
  freeway:  { lamp: [48, 12, true, "#ffb24f"], car: [70, 5, 27] },
  highway:  { lamp: null, car: [180, 3.5, 22] },             // between the cities: dark road, cars only
  road:     { lamp: null, car: [420, 3, 16] },
  drive:    { lamp: [36, 8, true, "#ffbe66"], car: [150, 3, 13], kerb: [6.8, 0.35] },
  arterial: { lamp: [36, 9.6, true, "#ffb65a"], car: [150, 3, 13], kerb: [7.6, 0.4] },
  local:    { lamp: [40, 5.4, false, "#ffd8a0"], car: [900, 2.5, 9], kerb: [3.3, 0.6] },
  lane:     { lamp: [56, 3.8, false, "#ffdcae"], car: null },
};
const CAR_COLS = ["#d9dcdf", "#2f3338", "#8b9096", "#f2f2ef", "#7a1f1f", "#1f3b63", "#5f6f52", "#a8a08c", "#3d4a55", "#b33b2e"];

const rng = (seed) => { let a = (seed * 2654435761) >>> 0 || 1; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export function createFarStreets({ roads, groundAt, waterAt = null, lights = true, powerAt = null, traffic = true, tile = 1000, seed = 11 }) {
  const r = rng(seed);
  const group = new THREE.Group(); group.name = "city:far:lights";
  const stats = { lamps: 0, poweredLamps: 0, cars: 0, roads: roads.length, posts: 0, parked: 0 };
  const yAt = (x, z) => { const g = groundAt(x, z); const w = waterAt?.(x, z); return w && w.level > g ? w.level + 0.6 : g; };   // a bridge: over the water
  const tkey = (x, z) => `${Math.floor(x / tile)},${Math.floor(z / tile)}`;
  const byTile = new Map(), at = (k) => { let v = byTile.get(k); if (!v) byTile.set(k, (v = { lamps: [], roads: new Set() })); return v; };

  // ---------- the roads (lengths + heights at each point) and the lamps on them ----------
  const lamp = [];   // x, ground y, z, yaw toward the road, r, g, b, size
  const R = [], col = new THREE.Color();
  for (const rd of roads) {
    const spec = CLS[rd.cls] || CLS.local, P = rd.P;
    if (P.length < 2) continue;
    const cum = [0], ys = [];
    for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    for (const [x, z] of P) ys.push(yAt(x, z));
    const len = cum[cum.length - 1];
    if (len < 20) continue;
    const road = { i: R.length, P, cum, ys, len, closed: rd.closed, spec };
    R.push(road);
    for (let s = 0; s < len; s += 50) { const q = along(road, s); at(tkey(q.x, q.z)).roads.add(road.i); }
    { const q = along(road, len); at(tkey(q.x, q.z)).roads.add(road.i); }
    if (spec.lamp) {
      const [gap, off, both, hex] = spec.lamp;
      let side = r() < 0.5 ? 1 : -1;
      for (let s = r() * gap; s < len; s += gap * (0.92 + r() * 0.16)) {
        const q = along(road, s);
        for (const sd of both ? [1, -1] : [side]) {
          const dead = r() < 0.05;                                      // a dead lamp here and there (the post stays)
          const x = q.x - q.dz * off * sd, z = q.z + q.dx * off * sd;
          col.set(hex).multiplyScalar(dead ? 0 : 0.8 + r() * 0.35);
          // Keep the same posts and random draws across outages.
          if (lights && !dead && (!powerAt || powerAt(x,z))) stats.poweredLamps++;
          else col.setRGB(0,0,0);
          at(tkey(x, z)).lamps.push(lamp.length / 8);
          lamp.push(x, yAt(x, z), z, Math.atan2(q.dz * sd, -q.dx * sd), col.r, col.g, col.b, both ? 3.2 : 2.6);
        }
        if (!both) side = -side;                                       // local streets: one side, then the other
      }
    }
  }
  const nL = lamp.length / 8;
  stats.lamps = nL;
  const ARM = 1.5;   // the head hangs 1.5 m out over the road, 7.5 m up

  // ---------- near: lamp posts + parked cars of one tile (built by city-far.js for its level-0 tiles) ----------
  function furniture(key) {
    const T = byTile.get(key), posts = [], parked = [];
    if (!T) return { posts, parked };
    for (const i of T.lamps) posts.push(lamp[i * 8], lamp[i * 8 + 1], lamp[i * 8 + 2], lamp[i * 8 + 3]);
    const [ti, tj] = key.split(",").map(Number);
    for (const ri of T.roads) {
      const rd = R[ri], kerb = rd.spec.kerb;
      if (!kerb) continue;
      const rr = rng((ri * 7919 + ti * 104729 + tj * 1299709) >>> 0);   // the same cars whenever this tile is built
      for (const sd of [1, -1]) {
        for (let s = 8 + rr() * 6; s < rd.len - 8; s += 5.2 + rr() * 2.4) {
          if (rr() > kerb[1]) continue;
          const q = along(rd, s), off = kerb[0] + (rr() - 0.5) * 0.3;
          const x = q.x - q.dz * off * sd, z = q.z + q.dx * off * sd;
          if (tkey(x, z) !== key) continue;
          parked.push(x, yAt(x, z), z, Math.atan2(q.dx * sd, q.dz * sd) + (rr() - 0.5) * 0.06, Math.floor(rr() * CAR_COLS.length));
        }
      }
    }
    stats.posts += posts.length / 4; stats.parked += parked.length / 5;
    return { posts, parked };
  }

  if (!lights) return { group, furniture, setTime: () => {}, setNight: () => {}, stats, carColours: CAR_COLS };

  // ---------- night: the lamp heads (dots) ----------
  const U = { uNight: { value: 0 }, uPx: { value: 500 } };
  const { lamps } = addLampSprites(group, U, lamp, { prefix: "far", arm: ARM, height: 7.4 });

  // ---------- night: the cars, each one a dot on a road, in a lane, at its own speed, place = f(t) ----------
  const cars = [];
  if (traffic) for (const rd of R) {
    if (!rd.spec.car) continue;
    const [gap, lane, v] = rd.spec.car;
    for (const dir of [1, -1]) {
      const n = Math.floor(rd.len / gap + r());
      for (let k = 0; k < n; k++) cars.push({ ri: rd.i, dir, lane: lane * (0.8 + r() * 0.5) * (rd.spec === CLS.freeway && r() < 0.5 ? 1.8 : 1), v: v * (0.75 + r() * 0.5), s0: r() * (rd.len + 60), white: 0.85 + r() * 0.3 });
    }
  }
  stats.cars = cars.length;
  const nC = cars.length;
  const cpos = new Float32Array(nC * 3), cdir = new Float32Array(nC * 2), calpha = new Float32Array(nC);
  const carGeo = new THREE.BufferGeometry();
  carGeo.setAttribute("position", new THREE.BufferAttribute(cpos, 3).setUsage(THREE.DynamicDrawUsage));
  carGeo.setAttribute("dir", new THREE.BufferAttribute(cdir, 2).setUsage(THREE.DynamicDrawUsage));
  carGeo.setAttribute("alpha", new THREE.BufferAttribute(calpha, 1).setUsage(THREE.DynamicDrawUsage));
  const carDots = new THREE.Points(carGeo, dotMaterial(U, true));
  carDots.name = "far:cars"; carDots.frustumCulled = false; carDots.visible = nC > 0;
  group.add(carDots);

  carDots.onBeforeRender = lamps.onBeforeRender;

  let lastT = null, wantT = 0;
  const setTime = (t) => { wantT = t; };
  function place() {
    const t = wantT;
    if (!nC || t === lastT) return;
    lastT = t;
    for (let i = 0; i < nC; i++) {
      const c = cars[i], rd = R[c.ri], span = rd.closed ? rd.len : rd.len + 60;
      let s = ((c.s0 + t * c.v) % span + span) % span;                // 60 m off the end: the car turned off, then comes back on
      let a = 1;
      if (!rd.closed) { a = s > rd.len ? 0 : Math.min(1, s / 25, (rd.len - s) / 25); s = Math.min(s, rd.len); }
      if (c.dir < 0) s = rd.len - s;
      const q = along(rd, s), dx = q.dx * c.dir, dz = q.dz * c.dir;
      cpos[i * 3] = q.x - dz * c.lane; cpos[i * 3 + 1] = q.y + 0.9; cpos[i * 3 + 2] = q.z + dx * c.lane;   // keep right
      cdir[i * 2] = dx; cdir[i * 2 + 1] = dz; calpha[i] = a * c.white;
    }
    carGeo.attributes.position.needsUpdate = carGeo.attributes.dir.needsUpdate = carGeo.attributes.alpha.needsUpdate = true;
  }
  // sky.js calls setNight every frame after city.setTime: the cars are placed then, and only at night (≈ 3–4 ms for 66 k cars)
  function setNight(k) { U.uNight.value = k; group.visible = k > 0.01; if (group.visible) place(); }
  return { group, furniture, setTime, setNight, stats, carColours: CAR_COLS };
}

// A point and a soft ground disc per post, in two draws. Both cities use the same packed
// lamp records [x, groundY, z, yaw, r, g, b, size]. Layout posts keep their real heads up close.
export function addLampSprites(group, U, lamp, { prefix, arm, height, fadeNear = false }) {
  const nL = lamp.length / 8;
  const lp = new Float32Array(nL * 3), lc = new Float32Array(nL * 3), ls = new Float32Array(nL);
  for (let i = 0; i < nL; i++) {
    const o = i * 8, yaw = lamp[o + 3];
    lp[i * 3] = lamp[o] + Math.sin(yaw) * arm; lp[i * 3 + 1] = lamp[o + 1] + height; lp[i * 3 + 2] = lamp[o + 2] + Math.cos(yaw) * arm;
    lc.set([lamp[o + 4], lamp[o + 5], lamp[o + 6]], i * 3); ls[i] = lamp[o + 7];
  }
  const lampGeo = new THREE.BufferGeometry();
  lampGeo.setAttribute("position", new THREE.BufferAttribute(lp, 3));
  lampGeo.setAttribute("color", new THREE.BufferAttribute(lc, 3));
  lampGeo.setAttribute("size", new THREE.BufferAttribute(ls, 1));
  const lamps = new THREE.Points(lampGeo, dotMaterial(U, false));
  lamps.name = prefix + ":lamps"; lamps.frustumCulled = false;
  group.add(lamps);

  // ---------- night: the pool of light under each lamp (a flat soft disc on the ground; faded out past ~6 km) ----------
  const pool = new THREE.InstancedBufferGeometry();
  pool.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
  pool.setIndex([0, 2, 1, 0, 3, 2]);
  const pp = new Float32Array(nL * 4);
  for (let i = 0; i < nL; i++) { pp[i * 4] = lp[i * 3]; pp[i * 4 + 1] = lamp[i * 8 + 1] + 0.3; pp[i * 4 + 2] = lp[i * 3 + 2]; pp[i * 4 + 3] = lamp[i * 8 + 7] > 3 ? 11 : 8.5; }
  pool.setAttribute("ip", new THREE.InstancedBufferAttribute(pp, 4));
  pool.setAttribute("ic", new THREE.InstancedBufferAttribute(lc, 3));
  pool.instanceCount = nL;
  const pools = new THREE.Mesh(pool, poolMaterial(U));
  pools.name = prefix + ":pools"; pools.frustumCulled = false; pools.renderOrder = -1;
  group.add(pools);

  if (fadeNear) {
    lamps.material.defines.FADE_NEAR = 1;
    pools.material.defines.FADE_NEAR = 1;
  }
  // the drawn size of 1 m at 1 m from the camera, in pixels (whatever target the frame goes to)
  const px = (renderer, scene, camera) => {
    const rt = renderer.getRenderTarget(), h = rt ? rt.height : renderer.getDrawingBufferSize(tmpV2).y;
    U.uPx.value = h * 0.5 * camera.projectionMatrix.elements[5];
  };
  lamps.onBeforeRender = px;
  return { lamps, pools };
}

const tmpV2 = new THREE.Vector2();
function along(rd, s) { // the point s metres along a road: { x, y, z, dx, dz }
  const { P, cum, ys } = rd;
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
  const L = cum[hi] - cum[lo] || 1, u = Math.min(1, Math.max(0, (s - cum[lo]) / L));
  const dx = (P[hi][0] - P[lo][0]) / L, dz = (P[hi][1] - P[lo][1]) / L;
  return { x: P[lo][0] + (P[hi][0] - P[lo][0]) * u, y: ys[lo] + (ys[hi] - ys[lo]) * u, z: P[lo][1] + (P[hi][1] - P[lo][1]) * u, dx, dz };
}

// ---------- near geometry: a lamp post (pole + arm + head) and a parked car (body + cabin), one mesh each ----------
function boxes(list) { // [[w, h, d, cx, cy, cz], …] → one non-indexed BufferGeometry
  const pos = [], nrm = [];
  for (const [w, h, d, cx, cy, cz] of list) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(cx, cy, cz);
    pos.push(...g.attributes.position.array); nrm.push(...g.attributes.normal.array); g.dispose();
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  return G;
}
// local frame: +z = toward the road (the arm) / the car's nose
export const POST_GEO = boxes([[0.2, 7.6, 0.2, 0, 3.8, 0], [0.12, 0.12, 1.6, 0, 7.55, 0.8], [0.34, 0.16, 0.55, 0, 7.48, 1.5]]);
export const CAR_GEO = boxes([[1.8, 0.78, 4.3, 0, 0.62, 0], [1.6, 0.6, 2.3, 0, 1.3, -0.25]]);

// a soft round dot, additive; smaller than ~1.5 px it dims instead of shrinking further (a far carpet of lights stays calm)
function dotMaterial(U, car) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...THREE.UniformsLib.fog },
    fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uPx;
      ${car ? "attribute vec2 dir; attribute float alpha;" : "attribute vec3 color; attribute float size;"}
      varying vec3 vCol; varying float vA; varying float vS;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec4 mvPosition = viewMatrix * wp;
        ${car ? `
        vec3 d = normalize((modelMatrix * vec4(dir.x, 0.0, dir.y, 0.0)).xyz);
        vec3 toCam = cameraPosition - wp.xyz; toCam.y = 0.0; toCam = normalize(toCam + 1e-4);
        float head = smoothstep(-0.25, 0.25, dot(d, toCam));          // coming toward the camera: two white heads, else red tails
        vCol = mix(vec3(1.0, 0.12, 0.06) * 0.85, vec3(1.0, 0.95, 0.82) * 1.25, head);
        float size = mix(2.2, 3.4, head);
        vA = alpha;` : `
        vCol = color; vA = 1.0;`}
        float s = size * uPx / max(-mvPosition.z, 1.0);
        vA *= clamp(s / 1.5, 0.0, 1.0);
        #ifdef FADE_NEAR
          vA *= smoothstep(140.0, 340.0, length(mvPosition.xyz));
        #endif
        gl_PointSize = clamp(s, 1.5, 10.0); vS = gl_PointSize;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      varying vec3 vCol; varying float vA; varying float vS;
      #include <fog_pars_fragment>
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float soft = smoothstep(1.0, 0.0, d); soft *= soft;
        float a = mix(1.0, soft, clamp((vS - 2.5) / 4.0, 0.0, 1.0));   // a dot of 1-3 px: flat (soft it would sample ~0.1)
        float f = 0.0;
        #ifdef USE_FOG
          #ifdef FOG_EXP2
            f = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
          #else
            f = smoothstep(fogNear, fogFar, vFogDepth);
          #endif
        #endif
        gl_FragColor = vec4(vCol * a * vA * uNight * 1.3 * (1.0 - 0.7 * f), 1.0);
      }`,
  });
}

// the pool: a disc of radius ip.w lying on the ground, brightest under the lamp, additive; gone past 9 km
function poolMaterial(U) {
  return new THREE.ShaderMaterial({
    uniforms: { uNight: U.uNight, ...THREE.UniformsLib.fog },
    fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: /* glsl */ `
      attribute vec4 ip; attribute vec3 ic;
      varying vec2 vUv; varying vec3 vCol; varying float vFade;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(ip.xyz + position * ip.w, 1.0);
        float dist = length(cameraPosition - wp.xyz);
        vFade = 1.0 - smoothstep(3500.0, 9000.0, dist);
        #ifdef FADE_NEAR
          vFade *= smoothstep(140.0, 340.0, dist);
        #endif
        vUv = position.xz; vCol = ic;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = dist < 9000.0 ? projectionMatrix * mvPosition : vec4(2.0, 2.0, 2.0, 1.0);
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      varying vec2 vUv; varying vec3 vCol; varying float vFade;
      #include <fog_pars_fragment>
      void main() {
        float r2 = dot(vUv, vUv);
        if (r2 > 1.0) discard;
        float a = (1.0 - r2); a *= a * a;
        float f = 0.0;
        #ifdef USE_FOG
          #ifdef FOG_EXP2
            f = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
          #else
            f = smoothstep(fogNear, fogFar, vFogDepth);
          #endif
        #endif
        gl_FragColor = vec4(vCol * a * 0.42 * vFade * uNight * (1.0 - 0.7 * f), 1.0);
      }`,
  });
}
