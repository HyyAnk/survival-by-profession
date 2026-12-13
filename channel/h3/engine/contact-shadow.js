import * as THREE from "../vendor/three.module.js";

/**
 * Contact shadow under every H3 figure (owner 2026-12-11, H3-E903 / E990 test: "Dưới chân zombie có vòng tròn … hơi bị
 * sơ sài" — the old round blob disc under each figure, outlined by the ink pass, read as a cheap ring).
 *
 * What it is: the soft darkening where the body is close to what it stands on — ambient occlusion, not the sun's shadow
 * (the figures cast real sun shadows themselves). The body is read as 13 capsules from its joints (two feet, shins,
 * thighs, torso, head, upper arms, forearms + a "stance" strip between two planted feet); each darkens the ground under it
 * by a soft gaussian that widens and fades as that part rises: darkest right under a planted foot, gone as the foot
 * lifts; a lying / sitting / crawling body leaves its own shape on the ground. No disc, no edge: the quad is sized to the
 * body every frame and the gaussians are ~0 at its border (plus an edge fade).
 *
 * Strength follows the light (setContactStrength, set by the director every frame from the scene's lights): a clear sun
 * casting shadows = a faint touch; night / indoor lamps / overcast = it carries more.
 *
 * Plane: the figure's root (what the feet stand on: a pavement, a bridge deck, a stair tread, a truck bed). With a ground
 * function (`fig.shadow.userData.groundAt(x, z)` → world y, set by the director for figures that follow the city ground)
 * the quad tilts with a slope. Never coplanar: 18 mm over the plane + polygon offset, no depth write.
 * Seek-safe: recomputed from the posed figure in onBeforeRender (any render, any t). Passes that draw the scene with ONE
 * override material (ink normals, soft-particle depth, masks) skip it — the old disc was outlined there (the "ring").
 */

export const NCAP = 13; // capsules
export const NTEX = NCAP * 2 + 2; // vec4s per figure: 2 per capsule + plane + box
const LIFT_M = 0.018; // metres over the plane
const MARGIN = 0.9; // local units of quad round the body's bounding box (≥ 2.5 × the widest gaussian)

// shared by every contact-shadow material: the director sets the strength from the light each frame
const SHARED = {
  uStrength: { value: 0.6 },
  uSoftContact: { value: false },
  uTint: { value: new THREE.Color(0x070a0d) },
};
export function setContactStrength(v, softContact = false) {
  SHARED.uStrength.value = Math.max(0, Math.min(1, v));
  SHARED.uSoftContact.value = softContact;
}
export function contactStrength() { return SHARED.uStrength.value; }

// capsule kinds (B.w): reach = height (m) over which the part's touch fades out; w = darkness right under it
// 0 foot · 1 leg · 2 torso · 3 head · 4 arm · 5 stance strip (weight in A.z)
const GLSL_CONTACT = /* glsl */ `
float csKindReach(int k) { return k == 0 ? 0.16 : k == 1 ? 0.30 : k == 2 ? 0.50 : k == 3 ? 0.42 : k == 4 ? 0.26 : 1.0; }
float csKindW(int k) { return k == 0 ? 0.92 : k == 1 ? 0.66 : k == 2 ? 0.85 : k == 3 ? 0.62 : k == 4 ? 0.48 : 1.0; }
float csAlpha(vec2 p, float S) {
  float keep = 1.0;
  for (int i = 0; i < ${NCAP}; i++) {
    vec4 A = CS_CAP(2 * i), B = CS_CAP(2 * i + 1);
    int k = int(B.w + 0.5);
    vec2 ab = B.xy - A.xy;
    float L2 = dot(ab, ab);
    float proj = dot(p - A.xy, ab);
    if (uSoftContact && k != 5) {
      // Nearest point on the underside in 3D. A nearly vertical shin must not switch
      // abruptly between knee and ankle when its projected length crosses zero.
      float dh = B.z - A.z;
      L2 += dh * dh;
      proj -= (A.z - A.w) * dh;
    }
    float t = L2 > 1e-7 ? clamp(proj / L2, 0.0, 1.0) : 0.0;
    float d = length(p - A.xy - ab * t) * S;
    float rad, w, core = 0.6;
    if (k == 5) {
      w = A.z; rad = A.w * S;
      if (uSoftContact) w *= 0.55;
    } else {
      float h = max(mix(A.z, B.z, t) - A.w, 0.0) * S;   // underside of the part over the ground (m)
      w = csKindW(k) * (1.0 - smoothstep(0.0, csKindReach(k), h));
      rad = A.w * S * 1.5 + 0.06 + h * 0.6;              // the penumbra widens as the part rises
      if (uSoftContact) {
        // Widen the diffuse lobe while the narrow contact core disappears on lift.
        rad += 0.025 + 0.18 * h;
        w *= k == 1 ? 0.54 : 0.8;
        core = 0.85 * (1.0 - smoothstep(0.0, 0.085, h));
      }
      w *= clamp((A.w * S + 0.08) / rad, 0.0, 1.0) * 1.1;  // and the same occlusion spreads thinner
    }
    if (w <= 0.0) continue;
    keep *= 1.0 - clamp(w * exp(-(d * d) / (rad * rad)), 0.0, 0.97);
    // a tighter, darker core where a sole / a lying torso touches
    if (k == 0 || k == 2) keep *= 1.0 - clamp(w * core * exp(-(d * d) / (rad * rad * 0.16)), 0.0, 0.9);
  }
  // Retain floor detail where many joints overlap, e.g. a seated or prone figure.
  float alpha = 1.0 - keep;
  return uSoftContact ? alpha * (1.0 - 0.14 * alpha * alpha) : alpha;
}
`;

const VERT_COMMON = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
varying vec2 vP;
varying float vS;
varying vec2 vEdge;
`;

const FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform float uStrength;
uniform bool uSoftContact;
uniform vec3 uTint;
varying vec2 vP;
varying float vS;
varying vec2 vEdge;
CS_DECL
${GLSL_CONTACT}
void main() {
  CS_ROW
  float edge = (1.0 - smoothstep(0.82, 1.0, abs(vEdge.x))) * (1.0 - smoothstep(0.82, 1.0, abs(vEdge.y)));
  float a = csAlpha(vP, vS) * uStrength * edge CS_FADE;
  if (a < 0.002) discard;
  gl_FragColor = vec4(uTint, a);
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

function baseMaterial(vertexShader, fragmentShader, uniforms) {
  return new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...uniforms, ...SHARED },   // SHARED: the same objects in every material
    vertexShader, fragmentShader,
    transparent: true, depthWrite: false, depthTest: true, fog: true, side: THREE.DoubleSide,   // (the quad is laid xy → xz: its front faces down)
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
}

// ---------------------------------------------------------------------------
// The body → capsules (root-local units). out: Float32Array(NTEX * 4) at offset `o`.
// ---------------------------------------------------------------------------
const _inv = new THREE.Matrix4();
const _v = new THREE.Vector3();
const PTS = {};
for (const k of ["heelL", "toeL", "heelR", "toeR", "ankL", "ankR", "kneeL", "kneeR", "hipL", "hipR", "pelvis", "neck", "head", "shL", "shR", "elL", "elR", "haL", "haR"]) PTS[k] = new THREE.Vector3();
const SOLE = -0.034;

function local(node, x, y, z, out) {
  out.set(x, y, z);
  node.localToWorld(out);
  return out.applyMatrix4(_inv);
}

/**
 * Capsules of a posed figure (rig3 D joints), root-local. `plane` = { y0, gx, gz } (root-local: y = y0 + gx·x + gz·z),
 * S = metres per root-local unit. Writes NTEX vec4s; returns false when the figure has no joints to read.
 */
export function figureCapsules(fig, out, o = 0, plane = null, S = 1) {
  if (!fig.ankleL || !fig.pelvis) return false;
  const root = fig.root;
  _inv.copy(root.matrixWorld).invert();
  const [back, fwd] = fig.footSpan || [-0.058, 0.158];
  const P = PTS;
  local(fig.ankleL, 0, SOLE, back, P.heelL); local(fig.ankleL, 0, SOLE, fwd, P.toeL);
  local(fig.ankleR, 0, SOLE, back, P.heelR); local(fig.ankleR, 0, SOLE, fwd, P.toeR);
  local(fig.ankleL, 0, 0, 0, P.ankL); local(fig.ankleR, 0, 0, 0, P.ankR);
  local(fig.kneeL, 0, 0, 0, P.kneeL); local(fig.kneeR, 0, 0, 0, P.kneeR);
  local(fig.hipL, 0, 0, 0, P.hipL); local(fig.hipR, 0, 0, 0, P.hipR);
  local(fig.pelvis, 0, 0, 0, P.pelvis);
  local(fig.upperChest, 0, 0.2, 0, P.neck);
  local(fig.head, 0, 0, 0, P.head);
  local(fig.shoulderL, 0, 0, 0, P.shL); local(fig.shoulderR, 0, 0, 0, P.shR);
  local(fig.elbowL, 0, 0, 0, P.elL); local(fig.elbowR, 0, 0, 0, P.elR);
  local(fig.handL, 0, 0, 0, P.haL); local(fig.handR, 0, 0, 0, P.haR);

  const y0 = plane ? plane.y0 : 0, gx = plane ? plane.gx : 0, gz = plane ? plane.gz : 0;
  const hOf = (p) => p.y - (y0 + gx * p.x + gz * p.z);
  let i = o, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  const put = (a, b, r, kind, wStance = null) => {
    out[i++] = a.x; out[i++] = a.z; out[i++] = wStance ?? hOf(a); out[i++] = r;
    out[i++] = b.x; out[i++] = b.z; out[i++] = hOf(b); out[i++] = kind;
    // only parts that can touch count for the quad's size (a raised arm does not stretch it)
    if (kind === 5 || Math.min(hOf(a), hOf(b)) * S < 0.7) {
      minX = Math.min(minX, a.x, b.x); maxX = Math.max(maxX, a.x, b.x);
      minZ = Math.min(minZ, a.z, b.z); maxZ = Math.max(maxZ, a.z, b.z);
    }
  };
  put(P.heelL, P.toeL, 0.055, 0);
  put(P.heelR, P.toeR, 0.055, 0);
  put(P.kneeL, P.ankL, 0.06, 1);
  put(P.kneeR, P.ankR, 0.06, 1);
  put(P.hipL, P.kneeL, 0.075, 1);
  put(P.hipR, P.kneeR, 0.075, 1);
  put(P.pelvis, P.neck, 0.13, 2);
  put(P.head, P.head, 0.2, 3);
  put(P.shL, P.elL, 0.045, 4);
  put(P.shR, P.elR, 0.045, 4);
  put(P.elL, P.haL, 0.045, 4);
  put(P.elR, P.haR, 0.045, 4);
  // the stance strip: a broad soft shade between two planted feet (how planted = the lower of the two)
  const midL = _v.copy(P.heelL).add(P.toeL).multiplyScalar(0.5);
  const mLx = midL.x, mLz = midL.z, hL = Math.min(hOf(P.heelL), hOf(P.toeL)) * S;
  midL.copy(P.heelR).add(P.toeR).multiplyScalar(0.5);
  const hR = Math.min(hOf(P.heelR), hOf(P.toeR)) * S;
  const planted = (h) => 1 - Math.min(1, Math.max(0, h / 0.12));
  const wSt = 0.42 * Math.min(planted(hL), planted(hR));
  put({ x: mLx, z: mLz, y: 0 }, midL, 0.26, 5, wSt);
  // plane + box
  out[i++] = y0; out[i++] = gx; out[i++] = gz; out[i++] = S;
  if (!(minX < Infinity)) { minX = maxX = P.pelvis.x; minZ = maxZ = P.pelvis.z; }
  const m = MARGIN / Math.max(0.3, S);
  out[i++] = (minX + maxX) / 2; out[i++] = (minZ + maxZ) / 2; out[i++] = (maxX - minX) / 2 + m; out[i++] = (maxZ - minZ) / 2 + m;
  return true;
}

// ---------------------------------------------------------------------------
// One figure: a quad child of its root, its capsules as a uniform array
// ---------------------------------------------------------------------------
const VERT_FIG = /* glsl */ `
${VERT_COMMON}
uniform vec4 uCap[${NTEX}];
void main() {
  vec4 PL = uCap[${NCAP * 2}], BX = uCap[${NCAP * 2 + 1}];
  vec2 xz = BX.xy + position.xy * BX.zw;
  vP = xz; vS = PL.w; vEdge = position.xy;
  vec3 p = vec3(xz.x, PL.x + PL.y * xz.x + PL.z * xz.y + ${LIFT_M} / max(PL.w, 1e-3), xz.y);
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;
const FRAG_FIG = FRAG
  .replace("CS_DECL", `uniform vec4 uCap[${NTEX}];\nuniform float uFade;\n#define CS_CAP(i) uCap[i]`)
  .replace("CS_ROW", "")
  .replace("CS_FADE", "* uFade");

const QUAD = new THREE.PlaneGeometry(2, 2, 1, 1);

/** The contact shadow of one rig3 figure (rig3.js puts it in the root as `fig.shadow`). */
export function createContactShadow(fig) {
  const data = new Float32Array(NTEX * 4);
  const caps = Array.from({ length: NTEX }, () => new THREE.Vector4());
  const mat = baseMaterial(VERT_FIG, FRAG_FIG, { uCap: { value: caps }, uFade: { value: 1 } });
  const geo = QUAD.clone();   // its own draw range (the override-pass skip below)
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "contactShadow";
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 1;
  mesh.userData.contactShadow = true;
  const plane = { y0: 0, gx: 0, gz: 0 };
  mesh.onBeforeRender = (renderer, scene) => {
    // passes with one material for everything (ink normals, depth prepasses, masks) never see it
    if (scene.overrideMaterial || mesh.userData.hide || !contactStrength()) { geo.setDrawRange(0, 0); return; }
    geo.setDrawRange(0, Infinity);
    const e = fig.root.matrixWorld.elements;
    const S = Math.hypot(e[0], e[1], e[2]) || 1;
    plane.y0 = 0; plane.gx = 0; plane.gz = 0;
    const gAt = mesh.userData.groundAt;
    if (gAt) groundPlane(gAt, e, S, plane);
    if (!figureCapsules(fig, data, 0, plane, S)) { geo.setDrawRange(0, 0); return; }
    for (let k = 0; k < NTEX; k++) caps[k].fromArray(data, k * 4);
  };
  return mesh;
}

/** The ground's tilt under the root (world ground function → root-local plane); flat when the figure is not on it. */
function groundPlane(gAt, e, S, plane) {
  const x = e[12], y = e[13], z = e[14];
  const g0 = gAt(x, z);
  if (!Number.isFinite(g0) || Math.abs(g0 - y) > 0.2) return;   // on a truck bed / desk / in the air: the root's plane
  const d = 0.35;
  const gxp = gAt(x + d, z), gxm = gAt(x - d, z), gzp = gAt(x, z + d), gzm = gAt(x, z - d);
  if (![gxp, gxm, gzp, gzm].every(Number.isFinite)) return;
  // a step (kerb, stair) is not a slope: keep the root's plane there
  if (Math.abs(gxp - gxm) > 0.3 || Math.abs(gzp - gzm) > 0.3) return;
  const gX = Math.max(-0.7, Math.min(0.7, (gxp - gxm) / (2 * d)));
  const gZ = Math.max(-0.7, Math.min(0.7, (gzp - gzm) / (2 * d)));
  // world gradient → root-local (matrix columns carry the yaw and the scale)
  plane.gx = (gX * e[0] + gZ * e[2]) / S;
  plane.gz = (gX * e[8] + gZ * e[10]) / S;
  plane.y0 = (g0 - y) / S;
}

// ---------------------------------------------------------------------------
// Instanced crowds (crowd-instanced.js): one instanced quad per member, capsules in a float texture row
// ---------------------------------------------------------------------------
const VERT_INST = /* glsl */ `
${VERT_COMMON}
uniform highp sampler2D uCaps;
varying float vRow;
#define CS_CAP(i) texelFetch(uCaps, ivec2(i, gl_InstanceID), 0)
void main() {
  vec4 PL = CS_CAP(${NCAP * 2}), BX = CS_CAP(${NCAP * 2 + 1});
  vec2 xz = BX.xy + position.xy * BX.zw;
  vP = xz; vS = PL.w; vEdge = position.xy; vRow = float(gl_InstanceID);
  vec3 p = vec3(xz.x, PL.x + ${LIFT_M} / max(PL.w, 1e-3), xz.y);
  vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;
const FRAG_INST = FRAG
  .replace("CS_DECL", "uniform highp sampler2D uCaps;\nvarying float vRow;\n#define CS_CAP(i) texelFetch(uCaps, ivec2(i, int(vRow + 0.5)), 0)")
  .replace("CS_ROW", "")
  .replace("CS_FADE", "");

/** An instanced contact shadow for up to `max` crowd members: begin() → add(fig, rootM, S) per member → end(). */
export function createInstancedContactShadow(scene, max) {
  const data = new Float32Array(NTEX * 4 * Math.max(1, max));
  const tex = new THREE.DataTexture(data, NTEX, Math.max(1, max), THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.flipY = false;
  tex.needsUpdate = true;
  const mat = baseMaterial(VERT_INST, FRAG_INST, { uCaps: { value: tex } });
  const geo = QUAD.clone();
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, max));
  im.name = "crowdContactShadow";
  im.frustumCulled = false;
  im.castShadow = false;
  im.receiveShadow = false;
  im.renderOrder = 1;
  im.count = 0;
  im.userData.contactShadow = true;
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.onBeforeRender = (renderer, sc) => geo.setDrawRange(0, sc.overrideMaterial || !contactStrength() ? 0 : Infinity);
  scene.add(im);
  let n = 0;
  return {
    mesh: im,
    begin() { n = 0; },
    /** fig = the posed driver (its root at the origin, matrixWorld current); rootM = the member's world matrix */
    add(fig, rootM, S) {
      if (n >= max) return;
      if (!figureCapsules(fig, data, n * NTEX * 4, null, S)) return;
      im.setMatrixAt(n, rootM);
      n++;
    },
    end() {
      im.count = n;
      im.visible = n > 0;
      im.instanceMatrix.needsUpdate = true;
      if (n) tex.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------
// Strength from the scene's light (director.js, every frame, after the sky)
// ---------------------------------------------------------------------------
const luma = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
const _d = new THREE.Vector3();

/**
 * How strong the contact shadow is under this light: a clear sun casting shadows = a faint touch (its own shadow does the
 * work), no sun shadow (night, indoor lamps, overcast, dusk) = darker. `lights` = the scene's lights (collected once).
 * override: world.contactShadow = { strength } (0–1, fixed) | false (off).
 */
export function contactStrengthFor(lights, renderer, override = null) {
  if (override === false) return 0;
  if (override && Number.isFinite(override.strength)) return override.strength;
  let sun = 0, fill = 0;
  const shadows = !!renderer?.shadowMap?.enabled;
  for (const l of lights) {
    if (!l.visible || !(l.intensity > 0)) continue;
    if (l.isDirectionalLight) {
      const I = l.intensity * luma(l.color);
      _d.copy(l.position).sub(l.target.position).normalize();
      const high = Math.min(1, Math.max(0, (_d.y - 0.08) / 0.3));   // a low sun's shadow runs off: the feet get little of it
      if (l.castShadow && shadows) { sun += I * high; fill += I * (1 - high) * 0.5; } else fill += I * 0.6;
    } else if (l.isHemisphereLight) fill += l.intensity * 0.5 * (luma(l.color) + luma(l.groundColor));
    else if (l.isAmbientLight) fill += l.intensity * luma(l.color);
    else if (l.isPointLight || l.isSpotLight) fill += Math.min(1, l.intensity * 0.15) * luma(l.color);
  }
  const share = sun / (sun + fill + 1e-4);
  // a weak key (the moon, a dim indoor key light) casts a shadow too faint to ground the feet: it counts by its strength
  // against a daylight sun (≈ 1.6), so night / rain / indoors carry the contact shadow (h2-look round 1: too faint there)
  const dayK = Math.min(1, sun / 1.6);
  let k = Math.min(1, Math.max(0, (share - 0.3) / 0.4));
  k = k * k * (3 - 2 * k) * dayK;
  const s = 0.95 + (0.28 - 0.95) * k;
  const scale = override && Number.isFinite(override.scale) ? override.scale : 1;
  return s * scale;
}
