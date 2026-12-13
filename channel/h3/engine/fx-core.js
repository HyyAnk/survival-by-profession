import * as THREE from "../vendor/three.module.js";

/**
 * FX core (docs/h3-fx-roadmap.md F0): GPU particle pools for fire, smoke, dust, sparks and embers.
 *
 * Every particle is written ONCE at mount (birth time, life, start point, velocity, acceleration, drag, sizes, colour)
 * and the shader computes where it is and how it looks from `uTime` alone — a frame is a pure function of t, so render
 * workers may seek in any order. One InstancedMesh (one draw) per pool; nothing is allocated per frame.
 *
 * Motion of one particle at age a (closed form):  p = p0 + v * (1 - e^(-k a)) / k + ½ acc a²   (+ an anchor point
 * that follows a body: `anchor` = slot index into uAnchors, updated each frame from the body's bones).
 *
 * Kinds (look):
 *   flame  — soft glowing tongue, colour by heat (white core → orange → deep red), premultiplied "glow" blend:
 *            it adds light AND covers a little of what is behind (reads as one mass when units overlap)
 *   smoke  — soft puff, noise-broken edge (never a hard side), lit from above, fogged like the set
 *   dust   — like smoke, lighter and quicker
 *   spark  — a hot streak stretched along its velocity
 *   ember  — a tiny glowing dot that twinkles
 */

const VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
attribute vec4 aTime;    // birth, life, drag, seed
attribute vec3 aP0;
attribute vec3 aVel;
attribute vec3 aAcc;
attribute vec4 aSize;    // size at birth, size at death, alpha, fade-in (fraction of life)
attribute vec4 aColor;   // rgb tint, w = heat (flame) / shade
attribute float aAnchor;
attribute float aGround;  // the floor under it: smoke / dust fade out before they cut it (no straight edge)
attribute vec2 aCorner;   // the corner of the quad (-0.5..0.5); position is all zeros (see build)
uniform float uTime;
uniform vec3 uAnchors[ANCHORS];
uniform vec2 uAspect;    // quad stretch (x across, y up)
uniform float uStretch;  // sparks: length along the velocity
uniform float uRot;      // how much a quad may turn (flames stay upright)
varying vec2 vUv;
varying float vU;
varying vec4 vSize;
varying vec4 vColor;
varying float vSeed;
varying float vWorldY;
varying float vGround;
varying float vDepth;
varying vec4 vClip;
void main() {
  float age = uTime - aTime.x;
  float u = age / aTime.y;
  vUv = aCorner + 0.5;
  vU = u; vSize = aSize; vColor = aColor; vSeed = aTime.w; vGround = aGround;
  if (age < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float k = aTime.z;
  float d = k > 0.0 ? (1.0 - exp(-k * age)) / k : age;
  vec3 p = aP0 + aVel * d + 0.5 * aAcc * age * age;
  if (aAnchor >= 0.0) p += uAnchors[int(aAnchor)];
  float g = 1.0 - (1.0 - u) * (1.0 - u);
  float size = mix(aSize.x, aSize.y, g);
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  vec2 c = aCorner;
  if (uStretch > 0.0) {
    // along the velocity, built in the world: the streak's length on its velocity, its width turned to the camera
    // (2026-12-10, F7: the old view-space version drew nothing at all — every spark of every kind was invisible)
    vec3 vel = aVel * exp(-k * age) + aAcc * age;
    float spd = length(vel);
    vec3 dw = spd > 1e-4 ? vel / spd : vec3(0.0, 1.0, 0.0);
    vec3 toCam = normalize(cameraPosition - p);
    vec3 side = cross(dw, toCam);
    float sl = length(side);
    side = sl > 1e-4 ? side / sl : vec3(1.0, 0.0, 0.0);
    float len = size * (1.0 + uStretch * spd);
    vec3 pc = p + dw * (c.y * len) + side * (c.x * size);
    mvPosition = modelViewMatrix * vec4(pc, 1.0);
    vWorldY = pc.y;
  } else {
    float rot = ((aTime.w - 0.5) * 2.4 + age * (aTime.w - 0.5) * 0.9) * uRot;
    float cr = cos(rot), sr = sin(rot);
    c = vec2(c.x * cr - c.y * sr, c.x * sr + c.y * cr);
    vec2 off = c * size * uAspect;
    mvPosition.xy += off;
    // (the camera's up in the world: the corner's height above the floor)
    vWorldY = p.y + off.x * viewMatrix[1][0] + off.y * viewMatrix[1][1];
  }
  vDepth = -mvPosition.z;
  gl_Position = projectionMatrix * mvPosition;
  vClip = gl_Position;
  #include <fog_vertex>
}
`;

const NOISE = /* glsl */ `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) { return 0.55 * vnoise(p) + 0.3 * vnoise(p * 2.1 + 7.3) + 0.15 * vnoise(p * 4.3 + 1.7); }
`;

const FOG = /* glsl */ `
  float fogF = 0.0;
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      fogF = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
  #endif
`;

const FRAG = {
  flame: /* glsl */ `
    vec2 q = vUv * 2.0 - 1.0;
    float n = fbm(vec2(q.x * 2.1, q.y * 1.5 - uTime * 3.3) + vSeed * 17.0);
    // a tongue: round at the root, narrowing to a licking tip (never a flat disc)
    float wdt = mix(1.0, 0.32, clamp((q.y + 0.6) / 1.6, 0.0, 1.0));
    float r = length(vec2(q.x / wdt, (q.y + 0.22) * 0.8));
    float m = smoothstep(1.0, 0.28, r + (n - 0.5) * 0.85);
    // (and always zero at the quad's own border: a tongue never shows the square it is drawn on)
    m *= smoothstep(-1.0, -0.55, q.y) * smoothstep(1.0, 0.8, abs(q.x)) * smoothstep(1.0, 0.85, q.y);
    float heat = clamp(vColor.w * (1.08 - vU * 1.05) * (0.62 + 0.5 * (1.0 - r)), 0.0, 1.0);
    vec3 cold = vec3(0.35, 0.05, 0.02), mid = vec3(1.0, 0.36, 0.06), hot = vec3(1.0, 0.78, 0.36), white = vec3(1.0, 0.97, 0.86);
    vec3 col = heat < 0.4 ? mix(cold, mid, heat / 0.4) : heat < 0.75 ? mix(mid, hot, (heat - 0.4) / 0.35) : mix(hot, white, (heat - 0.75) / 0.25);
    col *= vColor.rgb;
    float a = m * vSize.z * smoothstep(0.0, max(0.001, vSize.w), vU) * pow(1.0 - vU, 1.3);
    ${FOG}
    a *= (1.0 - fogF) * smoothstep(0.25, 1.1, vDepth) * smoothstep(vGround - 0.02, vGround + uSoft, vWorldY);
    // near the lens a fire fills the frame and its tongues stack (and blur into white bokeh): glow less there
    float nearK = mix(0.55, 1.0, smoothstep(1.0, 4.5, vDepth));
    gl_FragColor = vec4(col * uGlow * (0.55 + heat) * a * nearK, a * uCover);
  `,
  // a round rolling ball of fire (the fireball of an explosion): a noisy puff with the flame's heat colours
  ball: /* glsl */ `
    vec2 q = vUv * 2.0 - 1.0;
    float n = fbm(q * 1.7 + vec2(vSeed * 19.0, vSeed * 7.0 - uTime * 0.9));
    float r = length(q);
    float m = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.8);
    float heat = clamp(vColor.w * (1.12 - vU * 1.25) * (0.55 + 0.65 * (1.0 - r)) + (n - 0.5) * 0.25, 0.0, 1.0);
    vec3 cold = vec3(0.3, 0.05, 0.02), mid = vec3(1.0, 0.36, 0.06), hot = vec3(1.0, 0.78, 0.36), white = vec3(1.0, 0.97, 0.86);
    vec3 col = heat < 0.4 ? mix(cold, mid, heat / 0.4) : heat < 0.75 ? mix(mid, hot, (heat - 0.4) / 0.35) : mix(hot, white, (heat - 0.75) / 0.25);
    float a = m * vSize.z * smoothstep(0.0, max(0.001, vSize.w), vU) * pow(1.0 - vU, 1.2);
    ${FOG}
    a *= (1.0 - fogF) * smoothstep(0.5, 1.8, vDepth) * smoothstep(vGround - 0.02, vGround + uSoft, vWorldY);
    gl_FragColor = vec4(col * vColor.rgb * uGlow * (0.55 + heat) * a, a * uCover);
  `,
  smoke: /* glsl */ `
    vec2 q = vUv * 2.0 - 1.0;
    float n = fbm(q * 1.7 + vec2(vSeed * 23.0, vSeed * 11.0 - uTime * 0.25));
    float r = length(q);
    float m = smoothstep(1.0, 0.05, r + (n - 0.5) * 0.9);
    m *= 0.75 + 0.5 * n;
    vec3 col = vColor.rgb * (0.78 + 0.42 * clamp(q.y * 0.5 + 0.5, 0.0, 1.0)) * (0.85 + 0.3 * n);
    // (the warm under-glow of fire smoke: only puffs at full soft scale — fire / blast smoke; a room's layer, gas and
    //  steam carry a short one and stay their own colour)
    col += uWarm * step(0.99, vColor.w) * max(0.0, 1.0 - vU * 5.0) * (0.6 - q.y * 0.4); // (young puffs only: a plume a second old reads grey-brown, not salmon)
    float a = m * vSize.z * smoothstep(0.0, max(0.001, vSize.w), vU) * pow(1.0 - vU, 1.15);
    a *= smoothstep(vGround - 0.02, vGround + uSoft, vWorldY) * smoothstep(0.3, 1.2, vDepth);
    ${FOG}
    #ifdef USE_FOG
    col = mix(col, fogColor, fogF);
    #endif
    gl_FragColor = vec4(col * a, a);
  `,
  spark: /* glsl */ `
    vec2 q = vUv * 2.0 - 1.0;
    float m = (1.0 - smoothstep(0.0, 1.0, abs(q.x))) * (1.0 - smoothstep(0.55, 1.0, abs(q.y)));
    vec3 col = mix(vec3(1.0, 0.45, 0.1), vec3(1.0, 0.92, 0.7), clamp(1.0 - vU * 1.4, 0.0, 1.0)) * vColor.rgb;
    float a = m * vSize.z * pow(1.0 - vU, 0.8);
    ${FOG}
    a *= 1.0 - fogF;
    gl_FragColor = vec4(col * uGlow * a, a * uCover);
  `,
  ember: /* glsl */ `
    vec2 q = vUv * 2.0 - 1.0;
    float m = smoothstep(1.0, 0.0, length(q));
    float tw = 0.55 + 0.45 * sin(uTime * (9.0 + vSeed * 14.0) + vSeed * 40.0);
    vec3 col = mix(vec3(1.0, 0.3, 0.05), vec3(1.0, 0.75, 0.35), vColor.w) * vColor.rgb;
    float a = m * m * vSize.z * tw * smoothstep(0.0, 0.08, vU) * (1.0 - smoothstep(0.7, 1.0, vU));
    ${FOG}
    a *= 1.0 - fogF;
    gl_FragColor = vec4(col * uGlow * a, a * uCover);
  `,
  glint: /* glsl */ `
    vec2 q = vUv * 2.0 - 1.0;
    float star = max(1.0 - smoothstep(0.0, 0.16, abs(q.x)) , 1.0 - smoothstep(0.0, 0.16, abs(q.y))) * (1.0 - smoothstep(0.3, 1.0, length(q)));
    float core = smoothstep(0.45, 0.0, length(q));
    float tw = pow(max(0.0, sin(uTime * (2.3 + vSeed * 3.1) + vSeed * 61.0)), 14.0);
    float a = max(star * tw, core * (0.25 + 0.75 * tw)) * vSize.z * smoothstep(0.0, max(0.001, vSize.w), vU) * (1.0 - smoothstep(0.92, 1.0, vU));
    ${FOG}
    a *= 1.0 - fogF;
    gl_FragColor = vec4(vColor.rgb * uGlow * a, a * uCover);
  `,
  water: /* glsl */ `
    vec2 q = vUv * 2.0 - 1.0;
    float r = length(vec2(q.x * 1.15, q.y * 0.9));
    float m = smoothstep(1.0, 0.16, r);
    float core = smoothstep(0.65, 0.0, r);
    vec3 col = mix(vColor.rgb, vec3(0.92, 0.98, 1.0), core * 0.32);
    float a = m * vSize.z * smoothstep(0.0, max(0.001, vSize.w), vU) * (1.0 - smoothstep(0.82, 1.0, vU));
    a *= smoothstep(vGround - 0.02, vGround + uSoft, vWorldY) * smoothstep(0.22, 0.85, vDepth);
    ${FOG}
    #ifdef USE_FOG
    col = mix(col, fogColor, fogF * 0.65);
    #endif
    gl_FragColor = vec4(col * uGlow * a, a * uCover);
  `,
};

// soft particles: a sprite fades where it meets what is behind it (walls, the ground, bodies) — no straight cut edge.
// The scene's depth comes from fx-scene.js prepass() (opaque things only, drawn just before the frame).
const SOFT_DEPTH = /* glsl */ `
#include <packing>
uniform sampler2D uSceneDepth;
uniform float uHasDepth;
uniform float uNearZ;
uniform float uFarZ;
uniform float uSoftZ;
uniform float uSoftByW;
varying vec4 vClip;
float softDepth() {
  if (uHasDepth < 0.5) return 1.0;
  // (smoke / dust: the colour's w scales the fade per particle — a room's smoke layer or a gas cloud uses a short one, so
  //  it covers a body standing in it instead of fading round it)
  float softZ = uSoftByW > 0.5 ? uSoftZ * vColor.w : uSoftZ;
  vec2 suv = vClip.xy / vClip.w * 0.5 + 0.5;
  float sz = -perspectiveDepthToViewZ(texture2D(uSceneDepth, suv).x, uNearZ, uFarZ);
  // (drawn as an overlay after the AO the GPU depth test is off: this is the occlusion too)
  if (softZ <= 0.0) return sz > vDepth ? 1.0 : 0.0;
  return clamp((sz - vDepth) / softZ, 0.0, 1.0);
}
`;

const KIND = {
  flame: { frag: "flame", glow: 1.6, cover: 0.32, aspect: [0.92, 1.4], order: 21, soft: 0.12, rot: 0.12, softZ: 0.35 },
  ball: { frag: "ball", glow: 1.1, cover: 0.72, aspect: [1, 1], order: 21, soft: 0.25, rot: 1, softZ: 0.5 },
  smoke: { frag: "smoke", glow: 1, cover: 1, aspect: [1, 1], order: 20, soft: 0.9, softZ: 0.8, softByW: 1 },
  dust: { frag: "smoke", glow: 1, cover: 1, aspect: [1, 1], order: 19, soft: 0.7, softZ: 0.6, softByW: 1 },
  spark: { frag: "spark", glow: 2.6, cover: 0.2, aspect: [1, 1], order: 23, stretch: 0.45 },
  ember: { frag: "ember", glow: 2.4, cover: 0.2, aspect: [1, 1], order: 22 },
  glint: { frag: "glint", glow: 1.0, cover: 0.1, aspect: [1, 1], order: 24 },
  water: { frag: "water", glow: 0.92, cover: 0.85, aspect: [1, 1], order: 22, soft: 0.03, stretch: 0.36, softZ: 0.22 },
};

export const ANCHORS = 48;

/**
 * createPool(kind) -> { add(p), count, build(scene, noInk) -> mesh | null, setTime(t), setAnchors(arr) }
 * p = { t, life, p0: [x,y,z], v: [x,y,z], acc: [x,y,z], drag, s0, s1, alpha, fadeIn, color: [r,g,b], heat (flame) / soft (smoke, dust: soft-depth scale, 1), seed, anchor }
 */
export function createPool(kind) {
  const K = KIND[kind];
  if (!K) throw new Error(`[H3 fx] unknown particle kind "${kind}"`);
  const list = [];
  let mesh = null, mat = null, minT = Infinity, maxT = -Infinity;
  return {
    kind,
    get count() {
      return list.length;
    },
    isActiveAt(t) {
      return list.length > 0 && t >= minT && t <= maxT;
    },
    add(p) {
      list.push(p);
      const life = Math.max(0.02, p.life);
      if (p.t < minT) minT = p.t;
      if (p.t + life > maxT) maxT = p.t + life;
    },
    build(scene, noInk) {
      if (!list.length) return null;
      // later births drawn last (on top)
      list.sort((a, b) => a.t - b.t);
      const n = list.length;
      const geo = new THREE.InstancedBufferGeometry();
      const quad = new THREE.PlaneGeometry(1, 1);
      geo.index = quad.index;
      // the corners ride in `aCorner`; `position` stays all zeros, so a pass that swaps the material (the cine look's
      // normal / AO pass) draws nothing instead of a 1 m square at the origin
      const qp = quad.getAttribute("position");
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(qp.count * 3), 3));
      geo.setAttribute("aCorner", new THREE.BufferAttribute(Float32Array.from({ length: qp.count * 2 }, (_, i) => (i % 2 ? qp.getY(i >> 1) : qp.getX(i >> 1))), 2));
      const A = (name, size) => {
        const arr = new Float32Array(n * size);
        geo.setAttribute(name, new THREE.InstancedBufferAttribute(arr, size));
        return arr;
      };
      const aTime = A("aTime", 4), aP0 = A("aP0", 3), aVel = A("aVel", 3), aAcc = A("aAcc", 3), aSize = A("aSize", 4), aColor = A("aColor", 4), aAnchor = A("aAnchor", 1), aGround = A("aGround", 1);
      list.forEach((p, i) => {
        aTime.set([p.t, Math.max(0.02, p.life), p.drag ?? 0, p.seed ?? 0.5], i * 4);
        aP0.set(p.p0, i * 3);
        aVel.set(p.v || [0, 0, 0], i * 3);
        aAcc.set(p.acc || [0, 0, 0], i * 3);
        aSize.set([p.s0, p.s1 ?? p.s0, p.alpha ?? 1, p.fadeIn ?? 0.05], i * 4);
        const c = p.color || [1, 1, 1];
        aColor.set([c[0], c[1], c[2], p.heat ?? 1], i * 4);
        aAnchor[i] = p.anchor ?? -1;
        aGround[i] = p.ground ?? -1e4;
      });
      geo.instanceCount = n;
      mat = new THREE.ShaderMaterial({
        defines: { ANCHORS },
        uniforms: THREE.UniformsUtils.merge([
          THREE.UniformsLib.fog,
          {
            uTime: { value: 0 },
            uAnchors: { value: Array.from({ length: ANCHORS }, () => new THREE.Vector3()) },
            uAspect: { value: new THREE.Vector2(K.aspect[0], K.aspect[1]) },
            uStretch: { value: K.stretch ?? 0 },
            uGlow: { value: K.glow },
            uCover: { value: K.cover },
            uWarm: { value: new THREE.Vector3(0, 0, 0) },
            uSoft: { value: K.soft ?? 0.01 },
            uRot: { value: K.rot ?? 1 },
            uSceneDepth: { value: null },
            uHasDepth: { value: 0 },
            uNearZ: { value: 0.1 },
            uFarZ: { value: 1000 },
            uSoftZ: { value: K.softZ ?? 0 },
            uSoftByW: { value: K.softByW ?? 0 },
          },
        ]),
        vertexShader: VERT,
        fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nuniform float uTime;\nuniform float uGlow;\nuniform float uCover;\nuniform vec3 uWarm;\nvarying vec2 vUv;\nvarying float vU;\nvarying vec4 vSize;\nvarying vec4 vColor;\nvarying float vSeed;\nvarying float vWorldY;\nvarying float vGround;\nvarying float vDepth;\nuniform float uSoft;\n${SOFT_DEPTH}\n${NOISE}\nvoid main() {\n${FRAG[K.frag]}\n  gl_FragColor *= softDepth();\n}`,
        transparent: true,
        depthWrite: false,
        fog: true,
        // premultiplied: rgb adds, alpha covers (flames: a little; smoke: as thick as it is)
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor,
        blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      });
      mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = K.order;
      mesh.userData.fxKind = kind;
      scene.add(mesh);
      noInk?.push(mesh);
      return mesh;
    },
    setTime(t) {
      if (mat) mat.uniforms.uTime.value = t;
    },
    setAnchors(arr) {
      if (!mat) return;
      const u = mat.uniforms.uAnchors.value;
      for (let i = 0; i < arr.length && i < ANCHORS; i++) u[i].copy(arr[i]);
    },
    /** share the scene-depth uniforms of fx-scene.js (one object for every pool, set each frame by prepass) */
    useDepth(d) {
      if (!mat) return;
      mat.uniforms.uSceneDepth = d.tex;
      mat.uniforms.uHasDepth = d.has;
      mat.uniforms.uNearZ = d.near;
      mat.uniforms.uFarZ = d.far;
    },
    /** draw on its own layer, after the AO (fx-scene.js overlayPass): no GPU depth test — the shader tests the scene depth */
    toOverlay(layer) {
      if (!mesh) return;
      mesh.layers.set(layer);
      mat.depthTest = false;
    },
    setWarm(r, g, b) {
      if (mat) mat.uniforms.uWarm.value.set(r, g, b);
    },
  };
}

/** A soft round gradient texture (scorch marks, glows on the ground): white centre → transparent edge, noise-broken. */
export function makeBlotchTexture(seed = 1, size = 256) {
  // (a DataTexture, not a canvas: the module also runs in node, for the gates)
  const data = new Uint8Array(size * size * 4);
  const h = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const vn = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * 2 - 1, v = (y / size) * 2 - 1;
      const n = 0.6 * vn(x / 22, y / 22) + 0.4 * vn(x / 9, y / 9);
      const r = Math.hypot(u, v) + (n - 0.5) * 0.45;
      // (and always zero at the square's border: the noise must never leave a straight edge)
      const a = Math.max(0, Math.min(1, (1 - r) / 0.55)) * Math.max(0, Math.min(1, (1 - Math.hypot(u, v)) / 0.22));
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(255 * a * a * (0.75 + 0.25 * n));
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
