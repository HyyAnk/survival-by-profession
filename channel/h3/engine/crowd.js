import * as THREE from "../vendor/three.module.js";
import { applyPoseState } from "./rig.js";
import { createFigure3 } from "./rig3.js";
import { CS_IDLE, CS_SHAMBLE, CS_CHASE, CS_BANG, CS_FLEE, CS_BURN, CS_DEAD, CS_FALL } from "./crowd-sim.js";

/**
 * Two-Tier LOD + GPU InstancedMesh Crowd Renderer (gap #13).
 *
 * - LOD0 (near camera, <= lodDist[0], capped at `maxNear` pooled figures): full `rig3` / `rig` figures
 *   sharing one small pre-built pool (avoids building 30–100 separate SDF rigs & motion tracks).
 * - LOD1 (mid / far): 11 shared `InstancedMesh` parts (head + zombie face, torso, pelvis, 4 arm parts, 4 leg parts)
 *   with `instanceColor` per member and a custom `aChar` attribute shader for mass-burn charring & ember rims.
 * - Driven purely from `crowdSim.evalMember(i, t)` and `camPos` at frame `t` (100% seek-safe).
 */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (u) => {
  const k = clamp(u, 0, 1);
  return k * k * (3 - 2 * k);
};

// Skeleton constants matching rig3.js / rig.js
const PELVIS_Y = 0.88;
const L1_SPINE = 0.26;
const CHEST_H = 0.28;
const HEAD_UP = 0.22;
const SH_X = 0.15;
const SH_Y = 0.22;
const HIP_X = 0.095;
const L1_ARM = 0.28;
const L2_ARM = 0.26;
const L1_LEG = 0.44;
const L2_LEG = 0.44;

function makeZombieCrowdFaceTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  // White base so `instanceColor` tints the skin cleanly
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 256);

  // Sunken dark eye sockets matching rig3 variant D zombie face
  for (const [cx, cy, rx, ry] of [[107, 118, 9, 7.5], [149, 121, 7.8, 6.5]]) {
    const sock = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
    sock.addColorStop(0, "rgba(22, 19, 17, 0.62)");
    sock.addColorStop(1, "rgba(22, 19, 17, 0)");
    ctx.fillStyle = sock;
    ctx.fillRect(cx - 18, cy - 18, 36, 36);

    ctx.fillStyle = "#f6efc6";
    ctx.strokeStyle = "#1b1816";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Soft dark brow ridges
  ctx.strokeStyle = "#2a2623";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(96, 108);
  ctx.lineTo(117, 113);
  ctx.moveTo(160, 110);
  ctx.lineTo(139, 115);
  ctx.stroke();

  // Snarl mouth + jagged teeth
  ctx.fillStyle = "#1e0f0e";
  ctx.beginPath();
  ctx.ellipse(128, 152, 16, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e9e3cf";
  for (let i = 0; i < 5; i++) {
    const tx = 116 + i * 6;
    ctx.beginPath();
    ctx.moveTo(tx - 2.5, 144);
    ctx.lineTo(tx + 2.5, 144);
    ctx.lineTo(tx, 150);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Pole-safe sphere with UV mapped forward onto +Z face (like rig3.js). */
function makeCrowdHeadGeo(r = 0.205) {
  const geo = new THREE.SphereGeometry(r, 16, 12);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len, ny = y / len, nz = z / len;
    // Front face (+Z) maps into center [0.25..0.75] of UV, back wraps around cleanly
    const u = 0.5 + Math.atan2(nx, nz) / (Math.PI * 2);
    const v = 0.5 + Math.asin(clamp(ny, -1, 1)) / Math.PI;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geo;
}

function makePivotCapsule(rTop, rBot, len, segs = 8) {
  const pts = [];
  const capSteps = 4;
  for (let i = 0; i <= capSteps; i++) {
    const a = (i / capSteps) * (Math.PI * 0.5);
    pts.push(new THREE.Vector2(Math.sin(a) * rTop, Math.cos(a) * rTop));
  }
  pts.push(new THREE.Vector2(rTop * 0.96, -len * 0.42));
  pts.push(new THREE.Vector2(rBot * 1.02, -len * 0.85));
  for (let i = 0; i <= capSteps; i++) {
    const a = (i / capSteps) * (Math.PI * 0.5);
    pts.push(new THREE.Vector2(Math.cos(a) * rBot, -len - Math.sin(a) * rBot));
  }
  return new THREE.LatheGeometry(pts, segs);
}

/** Toon material patched with per-instance `aChar` (charAmt, emberAmt) matching fx-scene.js. */
function makeInstancedCharMat({ toonGrad, map = null }) {
  const mat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: toonGrad, map });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aChar;\nvarying vec2 vChar;\nvarying vec3 vCharP;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvChar = aChar;\n\tvCharP = position + vec3(float(gl_InstanceID) * 0.37);");
    const NOISE3 = `
      varying vec2 vChar;
      varying vec3 vCharP;
      float ch31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float cvn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(ch31(i), ch31(i + vec3(1,0,0)), f.x), mix(ch31(i + vec3(0,1,0)), ch31(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(ch31(i + vec3(0,0,1)), ch31(i + vec3(1,0,1)), f.x), mix(ch31(i + vec3(0,1,1)), ch31(i + vec3(1,1,1)), f.x), f.y), f.z); }
    `;
    const CHAR_FRAG = `
      if (vChar.x > 0.001) {
        float cq = 0.55 * cvn(vCharP * 7.0) + 0.3 * cvn(vCharP * 15.0 + 3.1) + 0.15 * cvn(vCharP * 31.0 + 7.7);
        float cm = smoothstep(0.5, 0.56, cq + vChar.x * 0.95 - 0.5);
        float soot = vChar.x * 0.55;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.35, soot);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.036, 0.03), cm * 0.95);
        float cedge = smoothstep(0.42, 0.5, cq + vChar.x * 0.95 - 0.5) * (1.0 - cm);
        totalEmissiveRadiance += vec3(1.0, 0.32, 0.06) * vChar.y * cedge * 1.4;
      }
    `;
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + NOISE3);
    if (sh.fragmentShader.includes("#include <emissivemap_fragment>")) {
      sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + CHAR_FRAG);
    } else if (sh.fragmentShader.includes("#include <color_fragment>")) {
      sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + CHAR_FRAG);
    }
  };
  mat.customProgramCacheKey = () => (map ? "crowd_char_map" : "crowd_char_flat");
  return mat;
}

/** Shared procedural pose evaluator used identically by both LOD0 rigs and LOD1 instanced zombies. */
export function evalCrowdPose(ev, m, t) {
  const ph = ev.phase * Math.PI * 2;
  const s = m.seed;
  const side = s > 0.5 ? 1 : -1;

  // Defaults (z_idle)
  let pelvisY = 0.835;
  let pelvisRot = [0.1, 0, 0.03 * side];
  let lowSpineRot = [0.14, 0, -0.04 * side];
  let upChestRot = [0.12, 0, -0.03 * side];
  let headRot = [-0.12, 0.08 * side, 0.14 * side];
  let hipL = [-0.22, 0, 0.08], kneeL = 0.36;
  let hipR = [0.0, 0.12, -0.1], kneeR = 0.32;
  let shL = [-0.38, 0.1, 0.14], elL = -0.58;
  let shR = [-0.62, -0.1, -0.12], elR = -0.4;

  if (ev.state === CS_DEAD || ev.state === CS_FALL) {
    const age = ev.state === CS_DEAD ? ev.killAge : ev.fallAge;
    const u = smooth(age / 0.55);
    if (ev.fallKind === "thrown") {
      const arc = age < 0.65 ? Math.sin(clamp(age / 0.65, 0, 1) * Math.PI) * 0.78 : 0;
      pelvisY = 0.835 * (1 - u) + 0.13 * u + arc;
      pelvisRot = [-1.55 * u, 0, 0.18 * side * u];
      lowSpineRot = [0.05, 0, 0];
      upChestRot = [0.05, 0, 0];
      headRot = [0.2 * u, 0.25 * side, 0];
      hipL = [-0.15 * u, 0, 0.2 * u];
      kneeL = 0.2 * u;
      hipR = [-0.25 * u, 0, -0.22 * u];
      kneeR = 0.35 * u;
      shL = [-0.2, 0, 0.95 * u];
      elL = -0.25 * u;
      shR = [-0.15, 0, -1.05 * u];
      elR = -0.3 * u;
    } else if (ev.fallKind === "crush") {
      const uc = smooth(age / 0.16);
      pelvisY = 0.835 * (1 - uc) + 0.08 * uc;
      pelvisRot = [-1.57 * uc, 0, 0];
      lowSpineRot = [0.02, 0, 0];
      upChestRot = [0.02, 0, 0];
      headRot = [0.08 * uc, 0.12 * side, 0];
      hipL = [-0.08 * uc, 0, 0.24 * uc];
      kneeL = 0.06;
      hipR = [-0.08 * uc, 0, -0.24 * uc];
      kneeR = 0.06;
      shL = [0.05, 0, 1.15 * uc];
      elL = -0.12;
      shR = [0.05, 0, -1.15 * uc];
      elR = -0.12;
    } else if (ev.fallKind === "back") {
      pelvisY = 0.835 * (1 - u) + 0.12 * u;
      pelvisRot = [-1.55 * u, 0, 0.06 * side * u];
      lowSpineRot = [0.08 * u, 0, 0];
      upChestRot = [0.06 * u, 0, 0];
      headRot = [0.15 * u, 0.2 * side, 0];
      hipL = [-0.1 * u, 0, 0.16 * u];
      kneeL = 0.18 * u;
      hipR = [-0.24 * u, 0, -0.22 * u];
      kneeR = 0.45 * u;
      shL = [0.05, 0, 0.9 * u];
      elL = -0.18;
      shR = [0.05, 0, -1.05 * u];
      elR = -0.22;
    } else {
      // crumple forward/down onto knees & chest
      pelvisY = 0.835 * (1 - u) + 0.14 * u;
      pelvisRot = [1.46 * u, 0, 0.08 * side * u];
      lowSpineRot = [0.18 * u, 0, 0];
      upChestRot = [0.14 * u, 0, 0];
      headRot = [-0.35 * u, 0.22 * side, 0.1 * side];
      hipL = [-0.18 * u, 0, 0.14 * u];
      kneeL = 0.45 * u;
      hipR = [-0.12 * u, 0, -0.16 * u];
      kneeR = 0.3 * u;
      shL = [-1.45 * u, 0, 0.45 * u];
      elL = -0.35 * u;
      shR = [-1.5 * u, 0, -0.45 * u];
      elR = -0.4 * u;
    }
  } else if (ev.state === CS_BURN) {
    const ba = Math.max(0, ev.burnAge);
    const fl = Math.sin(ba * 11 + s * 20), fl2 = Math.cos(ba * 8.5 + s * 13);
    const step = Math.sin(ph);
    pelvisY = 0.8 + Math.abs(step) * 0.025;
    pelvisRot = [0.14 + fl2 * 0.08, fl * 0.12, fl2 * 0.09];
    lowSpineRot = [0.18, fl * 0.18, fl2 * 0.12];
    upChestRot = [0.15, -fl * 0.16, fl2 * 0.14];
    headRot = [-0.35 + fl * 0.22, fl2 * 0.28, 0.18 * side];
    hipL = [-0.38 * step - 0.1, 0, 0.09];
    kneeL = Math.max(0.15, 0.35 + 0.35 * step);
    hipR = [0.38 * step - 0.1, 0, -0.09];
    kneeR = Math.max(0.15, 0.35 - 0.35 * step);
    shL = [-1.85 + fl * 0.55, 0.2, 0.35 + fl2 * 0.2];
    elL = -0.65 - fl * 0.3;
    shR = [-1.9 - fl * 0.55, -0.2, -0.35 - fl2 * 0.2];
    elR = -0.7 + fl * 0.3;
  } else if (ev.state === CS_BANG) {
    const bang = Math.sin(ph * 1.4), bang2 = Math.cos(ph * 1.4);
    pelvisY = 0.81;
    pelvisRot = [0.22 + bang * 0.05, 0, 0.04 * side];
    lowSpineRot = [0.2 + Math.max(0, bang) * 0.12, bang2 * 0.08, 0];
    upChestRot = [0.18 + Math.max(0, bang) * 0.12, bang2 * 0.1, 0];
    headRot = [-0.32, bang2 * 0.12, 0.12 * side];
    hipL = [-0.32, 0, 0.11];
    kneeL = 0.45;
    hipR = [0.18, 0, -0.11];
    kneeR = 0.25;
    shL = [-1.45 + bang * 0.48, 0.08, 0.16];
    elL = -0.38 - Math.max(0, -bang) * 0.45;
    shR = [-1.45 - bang * 0.48, -0.08, -0.16];
    elR = -0.38 - Math.max(0, bang) * 0.45;
  } else if (ev.state === CS_CHASE) {
    const a = Math.sin(ph), b = Math.cos(ph);
    pelvisY = 0.8 + Math.abs(a) * 0.025;
    pelvisRot = [0.24, a * 0.16, b * 0.06];
    lowSpineRot = [0.12, -a * 0.08, -b * 0.04];
    upChestRot = [0.1, -a * 0.1, 0.05 * a];
    headRot = [-0.36, -0.06 * a, 0.14 * side];
    hipL = [-0.52 * a - 0.14, 0, 0.08];
    kneeL = Math.max(0.12, 0.32 + 0.55 * Math.max(0, a));
    hipR = [0.52 * a - 0.14, 0, -0.08];
    kneeR = Math.max(0.12, 0.32 + 0.55 * Math.max(0, -a));
    shL = [-1.22 + 0.24 * a, 0.12, 0.2];
    elL = -0.42 - 0.18 * a;
    shR = [-1.32 - 0.24 * a, -0.12, -0.22];
    elR = -0.38 + 0.18 * a;
  } else if (ev.state === CS_SHAMBLE || ev.state === CS_FLEE) {
    const a = Math.sin(ph), b = Math.cos(ph);
    pelvisY = 0.83 + Math.abs(a) * 0.015;
    pelvisRot = [0.14, a * 0.1, b * 0.05];
    lowSpineRot = [0.14, 0.05 * a, -0.05 * side];
    upChestRot = [0.12, 0.06 * a, -0.04 * side];
    headRot = [-0.18, 0.06, 0.16 * side];
    hipL = [-0.34 * a - 0.08, 0, 0.09];
    kneeL = Math.max(0.1, 0.28 + 0.32 * Math.max(0, a));
    hipR = [0.24 * a - 0.06, 0.1, -0.1];
    kneeR = Math.max(0.1, 0.22 + 0.22 * Math.max(0, -a));
    shL = [-0.42 + 0.12 * a, 0.1, 0.14];
    elL = -0.58;
    shR = [-0.72 - 0.1 * a, -0.1, -0.12];
    elR = -0.36;
  } else {
    // CS_IDLE
    const w = Math.sin(t * 2.1 + s * 12);
    pelvisY = 0.835 + w * 0.008;
    lowSpineRot = [0.14 + w * 0.03, w * 0.04, -0.04 * side];
    shR = [-0.62 + w * 0.08, -0.1, -0.12];
  }

  return { pelvisY, pelvisRot, spineRot: lowSpineRot, upChestRot, headRot, hipL, kneeL, hipR, kneeR, shL, elL, shR, elR };
}

/**
 * Create the Crowd Renderer bound to `crowdSim`.
 * Opt-in: only called when `scene.crowds` has >= 1 entry.
 */
export async function createCrowdRenderer({ scene, crowdSim, cast = {}, toonGrad, inkMat, scorchShieldTex }) {
  if (!crowdSim || !crowdSim.count) return null;

  const N = crowdSim.count;
  const maxNear = Math.max(0, Math.min(16, crowdSim.specs.reduce((m, c) => Math.max(m, c.maxNear ?? 6), 0)));
  const nearDist = crowdSim.specs[0]?.lodDist?.[0] ?? 8.0;
  const farDist = crowdSim.specs[0]?.lodDist?.[1] ?? 80.0;

  // 1) Near LOD0 Pool (full rig3 / rig figures for closest zombies)
  const rigVariant = "d";   // the only figure (rig v2 + A / B / C removed 2026-12-10)
  const nearPool = [];
  if (maxNear > 0) {
    for (let k = 0; k < maxNear; k++) {
      const cfg = {
        zombie: true,
        height: 1.0,
        shirt: "#5e676d",
        trousers: "#2d3548",
        shoes: "#3d3129",
        expr: "dead_snarl",
        rig: rigVariant,
      };
      const fig = createFigure3(cfg, { toonGrad, inkMat, scorchShieldTex });
      const baseScale = fig.root.scale.x || 1;
      fig.root.visible = false;
      scene.add(fig.root);

      // Attach char shader uniforms + role tagging so LOD0 matches each crowd member's palette & char state
      const charMats = [];
      const shirtHex = new THREE.Color("#5e676d").getHex();
      const trouserHex = new THREE.Color("#2d3548").getHex();
      const cloneMap = new Map();
      fig.root.traverse((m) => {
        if (!m.isMesh || !m.material) return;
        const list = Array.isArray(m.material) ? m.material : [m.material];
        const out = list.map((mat) => {
          let c = cloneMap.get(mat);
          if (!c) {
            c = mat.clone();
            const orig = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat);
            c.userData.uChar = { value: 0 };
            c.userData.uEmb = { value: 0 };
            const hex = c.color ? c.color.getHex() : -1;
            c.userData.role = hex === shirtHex ? "shirt" : hex === trouserHex ? "trousers" : null;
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
                sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + CH + "\ttotalEmissiveRadiance += vec3(1.0, 0.32, 0.06) * uEmb * cedge * 1.4;");
              } else if (sh.fragmentShader.includes("#include <color_fragment>")) {
                sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + CH);
              }
            };
            c.customProgramCacheKey = () => (key ? key() : "") + "|crowd_lod0";
            c.needsUpdate = true;
            cloneMap.set(mat, c);
            charMats.push(c);
          }
          return c;
        });
        m.material = Array.isArray(m.material) ? out : out[0];
      });
      nearPool.push({ fig, charMats, baseScale });
    }
  }

  // 2) LOD1 InstancedMesh Parts (11 draw calls total for all remaining crowd members!)
  const faceTex = makeZombieCrowdFaceTexture();
  const faceMat = makeInstancedCharMat({ toonGrad, map: faceTex });
  const bodyMat = makeInstancedCharMat({ toonGrad });

  const geos = {
    head: makeCrowdHeadGeo(0.205),
    torso: new THREE.CapsuleGeometry(0.138, 0.28, 5, 10).scale(1.06, 1, 0.86),
    pelvis: new THREE.CapsuleGeometry(0.116, 0.08, 4, 10).scale(1.04, 1, 0.88).translate(0, 0.02, 0),
    armLU: makePivotCapsule(0.045, 0.038, L1_ARM, 8),
    armRU: makePivotCapsule(0.045, 0.038, L1_ARM, 8),
    armLF: makePivotCapsule(0.038, 0.034, L2_ARM + 0.04, 8),
    armRF: makePivotCapsule(0.038, 0.034, L2_ARM + 0.04, 8),
    legLU: makePivotCapsule(0.056, 0.046, L1_LEG, 8),
    legRU: makePivotCapsule(0.056, 0.046, L1_LEG, 8),
    legLF: makePivotCapsule(0.046, 0.038, L2_LEG + 0.03, 8),
    legRF: makePivotCapsule(0.046, 0.038, L2_LEG + 0.03, 8),
  };

  const partKeys = Object.keys(geos);
  const charBuf = new Float32Array(N * 2);
  const charAttr = new THREE.InstancedBufferAttribute(charBuf, 2);
  charAttr.setUsage(THREE.DynamicDrawUsage);

  const instMeshes = {};
  for (const key of partKeys) {
    const geo = geos[key];
    geo.setAttribute("aChar", charAttr);
    const mesh = new THREE.InstancedMesh(geo, key === "head" ? faceMat : bodyMat, N);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    // Initialize instanceColor buffer
    mesh.setColorAt(0, new THREE.Color(0xffffff));
    if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
    instMeshes[key] = mesh;
  }

  // Reusable scratch transforms (zero per-frame allocations)
  const M_root = new THREE.Matrix4(), M_pelvis = new THREE.Matrix4(), M_spine = new THREE.Matrix4();
  const M_chest = new THREE.Matrix4(), M_head = new THREE.Matrix4(), M_tmp = new THREE.Matrix4();
  const M_sh = new THREE.Matrix4(), M_el = new THREE.Matrix4(), M_hip = new THREE.Matrix4(), M_kn = new THREE.Matrix4();
  const E = new THREE.Euler(0, 0, 0, "XYZ"), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
  const C_shirt = new THREE.Color(), C_trouser = new THREE.Color(), C_skin = new THREE.Color();

  const setLocalM = (out, px, py, pz, rx, ry, rz) => {
    E.set(rx, ry, rz);
    Q.setFromEuler(E);
    P.set(px, py, pz);
    return out.compose(P, Q, S);
  };

  const evals = new Array(N);
  const order = new Array(N);

  function apply(t, camPos) {
    for (let i = 0; i < N; i++) {
      evals[i] = crowdSim.evalMember(i, t);
      order[i] = i;
    }

    // Pure distance-based LOD0 selection (stateless in t -> 100% seek-safe)
    const nearSet = new Set();
    if (maxNear > 0 && camPos) {
      const dists = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const ev = evals[i];
        dists[i] = Math.hypot(ev.x - camPos.x, ev.z - camPos.z);
      }
      order.sort((a, b) => dists[a] - dists[b] || a - b);
      let slot = 0;
      for (let k = 0; k < N && slot < maxNear; k++) {
        const idx = order[k];
        if (dists[idx] > nearDist) break;
        const ev = evals[idx];
        const m = crowdSim.members[idx];
        const pose = evalCrowdPose(ev, m, t);
        const { fig, charMats, baseScale } = nearPool[slot++];
        nearSet.add(idx);

        fig.root.visible = true;
        fig.root.position.set(ev.x, 0, ev.z);
        fig.root.rotation.y = ev.state === CS_DEAD || ev.state === CS_FALL ? ev.fallYaw : ev.yaw;
        const crushY = ev.state === CS_DEAD && ev.fallKind === "crush" ? Math.max(0.16, 1 - 0.84 * Math.min(1, ev.killAge / 0.16)) : 1;
        const crushXZ = 1 + (1 - crushY) * 0.24;
        fig.root.scale.set(baseScale * m.height * crushXZ, baseScale * m.height * crushY, baseScale * m.height * crushXZ);
        applyPoseState(fig, {
          pelvisPos: [0, pose.pelvisY, 0],
          pelvisRot: pose.pelvisRot,
          lowSpineRot: pose.spineRot,
          upChestRot: pose.upChestRot,
          headRot: pose.headRot,
          hipL: pose.hipL,
          kneeL: pose.kneeL,
          hipR: pose.hipR,
          kneeR: pose.kneeR,
          shL: pose.shL,
          elL: pose.elL,
          shR: pose.shR,
          elR: pose.elR,
        });
        fig.setExpr?.(ev.alive ? (ev.state === CS_CHASE || ev.state === CS_BANG ? "bite_open" : "dead_snarl") : "dead_closed");
        for (const cm of charMats) {
          if (cm.userData.role === "shirt") cm.color.set(m.shirt);
          else if (cm.userData.role === "trousers") cm.color.set(m.trousers);
          cm.userData.uChar.value = ev.charAmt;
          cm.userData.uEmb.value = ev.emberAmt;
        }
      }
    }
    for (let s = nearSet.size; s < nearPool.length; s++) {
      nearPool[s].fig.root.visible = false;
    }

    // Write remaining visible members into the 11 shared InstancedMeshes
    let instIdx = 0;
    for (let i = 0; i < N; i++) {
      if (nearSet.has(i)) continue;
      const ev = evals[i];
      const m = crowdSim.members[i];
      if (camPos && Math.hypot(ev.x - camPos.x, ev.z - camPos.z) > farDist) continue;

      const pose = evalCrowdPose(ev, m, t);
      const yaw = ev.state === CS_DEAD || ev.state === CS_FALL ? ev.fallYaw : ev.yaw;
      const sc = m.height;
      const crushY = ev.state === CS_DEAD && ev.fallKind === "crush" ? Math.max(0.16, 1 - 0.84 * Math.min(1, ev.killAge / 0.16)) : 1;
      const crushXZ = 1 + (1 - crushY) * 0.24;

      Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      P.set(ev.x, 0, ev.z);
      S.set(sc * crushXZ, sc * crushY, sc * crushXZ);
      M_root.compose(P, Q, S);
      S.set(1, 1, 1);

      setLocalM(M_tmp, 0, pose.pelvisY, 0, pose.pelvisRot[0], pose.pelvisRot[1], pose.pelvisRot[2]);
      M_pelvis.multiplyMatrices(M_root, M_tmp);

      setLocalM(M_tmp, 0, 0, 0, pose.spineRot[0], pose.spineRot[1], pose.spineRot[2]);
      M_spine.multiplyMatrices(M_pelvis, M_tmp);

      setLocalM(M_tmp, 0, L1_SPINE, 0, pose.upChestRot[0], pose.upChestRot[1], pose.upChestRot[2]);
      M_chest.multiplyMatrices(M_spine, M_tmp);

      setLocalM(M_tmp, 0, CHEST_H, 0, pose.headRot[0], pose.headRot[1], pose.headRot[2]);
      M_head.multiplyMatrices(M_chest, M_tmp);
      setLocalM(M_tmp, 0, HEAD_UP, 0.04, 0, 0, 0);
      M_head.multiply(M_tmp);

      instMeshes.pelvis.setMatrixAt(instIdx, M_pelvis);
      instMeshes.torso.setMatrixAt(instIdx, M_chest);
      instMeshes.head.setMatrixAt(instIdx, M_head);

      // Arms
      setLocalM(M_tmp, SH_X, SH_Y, 0, pose.shL[0], pose.shL[1], pose.shL[2]);
      M_sh.multiplyMatrices(M_chest, M_tmp);
      setLocalM(M_tmp, 0, -L1_ARM, 0, pose.elL, 0, 0);
      M_el.multiplyMatrices(M_sh, M_tmp);
      instMeshes.armLU.setMatrixAt(instIdx, M_sh);
      instMeshes.armLF.setMatrixAt(instIdx, M_el);

      setLocalM(M_tmp, -SH_X, SH_Y, 0, pose.shR[0], pose.shR[1], pose.shR[2]);
      M_sh.multiplyMatrices(M_chest, M_tmp);
      setLocalM(M_tmp, 0, -L1_ARM, 0, pose.elR, 0, 0);
      M_el.multiplyMatrices(M_sh, M_tmp);
      instMeshes.armRU.setMatrixAt(instIdx, M_sh);
      instMeshes.armRF.setMatrixAt(instIdx, M_el);

      // Legs
      setLocalM(M_tmp, HIP_X, -0.02, 0, pose.hipL[0], pose.hipL[1], pose.hipL[2]);
      M_hip.multiplyMatrices(M_pelvis, M_tmp);
      setLocalM(M_tmp, 0, -L1_LEG, 0, pose.kneeL, 0, 0);
      M_kn.multiplyMatrices(M_hip, M_tmp);
      instMeshes.legLU.setMatrixAt(instIdx, M_hip);
      instMeshes.legLF.setMatrixAt(instIdx, M_kn);

      setLocalM(M_tmp, -HIP_X, -0.02, 0, pose.hipR[0], pose.hipR[1], pose.hipR[2]);
      M_hip.multiplyMatrices(M_pelvis, M_tmp);
      setLocalM(M_tmp, 0, -L1_LEG, 0, pose.kneeR, 0, 0);
      M_kn.multiplyMatrices(M_hip, M_tmp);
      instMeshes.legRU.setMatrixAt(instIdx, M_hip);
      instMeshes.legRF.setMatrixAt(instIdx, M_kn);

      C_shirt.set(m.shirt);
      C_trouser.set(m.trousers);
      C_skin.set(m.skin);

      instMeshes.head.setColorAt(instIdx, C_skin);
      instMeshes.torso.setColorAt(instIdx, C_shirt);
      instMeshes.armLU.setColorAt(instIdx, C_shirt);
      instMeshes.armRU.setColorAt(instIdx, C_shirt);
      instMeshes.armLF.setColorAt(instIdx, C_skin);
      instMeshes.armRF.setColorAt(instIdx, C_skin);
      instMeshes.pelvis.setColorAt(instIdx, C_trouser);
      instMeshes.legLU.setColorAt(instIdx, C_trouser);
      instMeshes.legRU.setColorAt(instIdx, C_trouser);
      instMeshes.legLF.setColorAt(instIdx, C_trouser);
      instMeshes.legRF.setColorAt(instIdx, C_trouser);

      charBuf[instIdx * 2] = ev.charAmt;
      charBuf[instIdx * 2 + 1] = ev.emberAmt;
      instIdx++;
    }

    charAttr.needsUpdate = true;
    for (const key of partKeys) {
      const mesh = instMeshes[key];
      mesh.count = instIdx;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  return { apply, nearPool, instMeshes, count: N };
}
