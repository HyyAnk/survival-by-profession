import * as THREE from "../vendor/three.module.js";
import { applyPoseState } from "./rig.js";
import { createFigure3 } from "./rig3.js";
import { cinematicMaterial } from "./character-material.js";
import { createInstancedCrowd, CROWD_VARIANTS } from "./crowd-instanced.js";
import {
  CS_IDLE,
  CS_SHAMBLE,
  CS_CHASE,
  CS_BANG,
  CS_FLEE,
  CS_BURN,
  CS_DEAD,
  CS_FALL,
  CS_PILE_BASE,
  CS_CLAMBER,
  CS_TOP_REACH,
  CS_WALK,
  CS_PANIC_RUN,
  CS_COWER,
  CS_SQUEEZE,
} from "./crowd-sim.js";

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

// LOD1 dead head, the same face as rig3 D's dead (owner 2026-12-11: "zombie … không có mắt sáng như zombie bình
// thường"): grey-green skin (instanceColor over a white base), stains, messy dark hair painted over the crown and the
// back, sunken sockets, heavy-lidded eyes that GLOW (a second, emissive map), brow ridge, toothed snarl
// → { map, glow }
function makeZombieCrowdFaceTexture() {
  const mk = (fill) => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = fill;
    x.fillRect(0, 0, 256, 256);
    return [c, x];
  };
  const [c, ctx] = mk("#ffffff");
  const [g, gtx] = mk("#000000");
  // a seeded jitter, so the texture is the same every run
  let sd = 7;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);

  // stains + a crack (dark blotches the skin tint darkens further)
  for (let k = 0; k < 9; k++) {
    const sx = 40 + rnd() * 176, sy = 70 + rnd() * 150, sr = 8 + rnd() * 16;
    if (Math.abs(sx - 128) < 40 && sy > 100 && sy < 170) continue; // keep the eyes and mouth clean
    const st = ctx.createRadialGradient(sx, sy, 1, sx, sy, sr);
    st.addColorStop(0, "rgba(60, 52, 40, 0.38)");
    st.addColorStop(1, "rgba(60, 52, 40, 0)");
    ctx.fillStyle = st;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }
  ctx.strokeStyle = "rgba(40, 34, 28, 0.7)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(168, 74); ctx.lineTo(174, 88); ctx.lineTo(169, 97); ctx.lineTo(176, 108);
  ctx.stroke();

  // messy hair: the crown (top of the canvas) and the back of the head (both side edges), a ragged fringe
  ctx.fillStyle = "#3a3029";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(256, 0);
  ctx.lineTo(256, 112);
  for (let xx = 256; xx >= 0; xx -= 8) {
    const fromC = Math.abs(xx - 128);
    // the hairline: high over the face, low round the back (u = 0 / 1 is the back of the head)
    const base = fromC < 60 ? 84 : fromC < 90 ? 84 + (fromC - 60) * 0.5 : 99 + (fromC - 90) * 0.15;
    ctx.lineTo(xx, base + (rnd() - 0.3) * 14);
  }
  ctx.lineTo(0, 112);
  ctx.closePath();
  ctx.fill();
  // a few strands across the forehead
  ctx.strokeStyle = "#3a3029";
  ctx.lineCap = "round";
  for (const [x0, len, ang] of [[100, 18, 0.5], [124, 22, -0.2], [150, 16, -0.6], [138, 14, 0.3]]) {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x0, 82);
    ctx.lineTo(x0 + Math.sin(ang) * len, 82 + Math.cos(ang) * len);
    ctx.stroke();
  }

  // sunken sockets, heavy-lidded glowing eyes (rig3 D: cream eye, a dark lid over the top third; glow #fff1b4 + halo)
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

    const halo = gtx.createRadialGradient(cx, cy, 1, cx, cy, 16);
    halo.addColorStop(0, "#8a7634");
    halo.addColorStop(1, "#000000");
    gtx.fillStyle = halo;
    gtx.fillRect(cx - 16, cy - 16, 32, 32);
    gtx.fillStyle = "#fff1b4";
    gtx.beginPath();
    gtx.ellipse(cx, cy, rx - 1, ry - 1, 0, 0, Math.PI * 2);
    gtx.fill();

    // the lid: the top third of the eye shut, on both maps
    for (const [x, col] of [[ctx, "#1b1816"], [gtx, "#000000"]]) {
      x.fillStyle = col;
      x.fillRect(cx - rx - 2, cy - ry - 3, rx * 2 + 4, ry * 0.75 + 3);
    }
  }

  // heavy brow ridges
  ctx.strokeStyle = "#2a2623";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(96, 106);
  ctx.lineTo(117, 111);
  ctx.moveTo(160, 108);
  ctx.lineTo(139, 113);
  ctx.stroke();

  // snarl mouth + jagged teeth
  ctx.fillStyle = "#1e0f0e";
  ctx.beginPath();
  ctx.ellipse(128, 154, 21, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e9e3cf";
  for (let i = 0; i < 6; i++) {
    const tx = 113 + i * 6;
    ctx.beginPath();
    ctx.moveTo(tx - 2.8, 143);
    ctx.lineTo(tx + 2.8, 143);
    ctx.lineTo(tx, 151);
    ctx.closePath();
    ctx.fill();
  }

  const tex = (cv) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { map: tex(c), glow: tex(g) };
}

function makeLivingCrowdFaceTexture(cinematic) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  // White base so `instanceColor` tints living skin cleanly
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 256);

  // The far tier has no hair mesh. Keep a dark crown on the same atlas as the face.
  if (cinematic) {
    ctx.fillStyle = "#342b27";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(256, 0);
    ctx.lineTo(256, 143);
    ctx.quadraticCurveTo(205, 142, 173, 99);
    ctx.quadraticCurveTo(131, 48, 87, 94);
    ctx.quadraticCurveTo(52, 142, 0, 143);
    ctx.closePath();
    ctx.fill();
  }

  const INK = "#101114";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Clean style v4.1 oval eyes + white highlight
  for (const cx of [104, 152]) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(cx, 124, 9, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(cx + 2.5, 119, 2.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Raised worried brows
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(91, 102);
  ctx.lineTo(116, 97);
  ctx.moveTo(165, 102);
  ctx.lineTo(140, 97);
  ctx.stroke();

  // Small tense gasp/worried mouth
  ctx.fillStyle = "#1b1414";
  ctx.beginPath();
  ctx.ellipse(128, 160, 10, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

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

/** Far capsules retain the full rig's light response and aChar (charAmt, emberAmt) from fx-scene.js. */
function makeInstancedCharMat({ cinematic, map = null, glow = null }) {
  const options = { map, ...(glow ? { emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 2.4 } : {}) };
  const mat = cinematic
    ? cinematicMaterial(0xffffff, options, map ? (glow ? "undead" : "skin") : "cloth")
    : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0, ...options });
  const surface = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh) => {
    surface.call(mat, sh);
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
  mat.customProgramCacheKey = () => (cinematic ? "film_" : "") + (map ? (glow ? "crowd_std_map_glow" : "crowd_std_map") : "crowd_std_flat");
  return mat;
}

/** Shared procedural pose evaluator used identically by both LOD0 rigs and LOD1 instanced crowd members. */
export function evalCrowdPose(ev, m, t, cinematic = false) {
  const ph = ev.phase * Math.PI * 2;
  const s = m.seed;
  const side = s > 0.5 ? 1 : -1;
  const isLiving = !!m.living;

  // Defaults (z_idle for zombies; upright alert for living)
  let pelvisY = isLiving ? 0.865 : 0.835;
  let pelvisRot = isLiving ? [0.03, 0, 0] : [0.1, 0, 0.03 * side];
  let lowSpineRot = isLiving ? [0.04, 0, 0] : [0.14, 0, -0.04 * side];
  let upChestRot = isLiving ? [0.03, 0, 0] : [0.12, 0, -0.03 * side];
  let headRot = isLiving ? [-0.04, 0, 0] : [-0.12, 0.08 * side, 0.14 * side];
  let hipL = isLiving ? [-0.15, 0, 0.07] : [-0.22, 0, 0.08], kneeL = isLiving ? 0.27 : 0.36;
  let hipR = isLiving ? [0.07, 0, -0.07] : [0.0, 0.12, -0.1], kneeR = isLiving ? 0.21 : 0.32;
  let shL = isLiving ? [0.05, 0, 0.12] : [-0.38, 0.1, 0.14], elL = isLiving ? -0.35 : -0.58;
  let shR = isLiving ? [0.05, 0, -0.12] : [-0.62, -0.1, -0.12], elR = isLiving ? -0.35 : -0.4;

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
  } else if (ev.state === CS_BANG && isLiving) {
    const bang = Math.sin(ph * 1.6), bang2 = Math.cos(ph * 1.6);
    pelvisY = 0.84;
    pelvisRot = [0.12 + bang * 0.03, 0, 0];
    lowSpineRot = [0.12 + Math.max(0, bang) * 0.08, bang2 * 0.06, 0];
    upChestRot = [0.10 + Math.max(0, bang) * 0.08, bang2 * 0.08, 0];
    headRot = [-0.08, bang2 * 0.18, 0];
    hipL = [-0.28, 0, 0.09];
    kneeL = 0.42;
    hipR = [0.16, 0, -0.09];
    kneeR = 0.24;
    shL = [-1.35 + bang * 0.38, 0.12, 0.18];
    elL = -0.55 - Math.max(0, -bang) * 0.45;
    shR = [-1.35 - bang * 0.38, -0.12, -0.18];
    elR = -0.55 - Math.max(0, bang) * 0.45;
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
  } else if (ev.state === CS_PILE_BASE) {
    const brace = Math.sin(ph * 0.9), brace2 = Math.cos(ph * 0.9);
    pelvisY = 0.52 + brace * 0.015;
    pelvisRot = [0.60 + brace * 0.03, brace2 * 0.05, 0.05 * side];
    lowSpineRot = [0.18, brace2 * 0.06, -0.03 * side];
    upChestRot = [0.14, -brace2 * 0.06, 0.03 * side];
    headRot = [-0.62, 0.15 * side, 0.14 * side];
    hipL = [-0.95, 0.12, 0.18];
    kneeL = 1.42;
    hipR = [-0.72, -0.12, -0.18];
    kneeR = 1.24;
    shL = [-1.62 + brace * 0.16, 0.12, 0.20];
    elL = -0.68 - Math.max(0, -brace) * 0.18;
    shR = [-1.68 - brace * 0.16, -0.12, -0.20];
    elR = -0.62 - Math.max(0, brace) * 0.18;
  } else if (ev.state === CS_CLAMBER) {
    const sp = clamp(ev.slopePitch || 0.52, 0.2, 0.85);
    const heave = Math.sin(ph), reachL = Math.sin(ph), reachR = Math.sin(ph + Math.PI);
    pelvisY = 0.44 + Math.abs(heave) * 0.025;
    pelvisRot = [0.52 + sp * 0.24, heave * 0.14, Math.cos(ph) * 0.08 + (s - 0.5) * 0.12];
    lowSpineRot = [0.06, -heave * 0.10, -0.05 * side];
    upChestRot = [0.05, -heave * 0.12, 0.06 * side];
    headRot = [-0.58 - sp * 0.12, heave * 0.15 + (s - 0.5) * 0.24, 0.14 * side];
    hipL = [-1.28 - 0.32 * reachL, 0.12, 0.18];
    kneeL = Math.max(0.95, 1.55 + 0.32 * reachL);
    hipR = [-1.28 - 0.32 * reachR, -0.12, -0.18];
    kneeR = Math.max(0.95, 1.55 + 0.32 * reachR);
    shL = [-1.75 - 0.38 * reachR, 0.16, 0.22];
    elL = -0.82 - 0.38 * Math.max(0, -reachR);
    shR = [-1.75 - 0.38 * reachL, -0.16, -0.22];
    elR = -0.82 - 0.38 * Math.max(0, -reachL);
  } else if (ev.state === CS_TOP_REACH) {
    const a = Math.sin(ph * 1.2), b = Math.cos(ph * 1.2);
    pelvisY = 0.76 + Math.max(0, a) * 0.035;
    pelvisRot = [0.28 + a * 0.06, b * 0.08, 0.04 * side];
    lowSpineRot = [0.16, a * 0.10, 0];
    upChestRot = [0.14, -a * 0.10, 0];
    headRot = [-0.42, b * 0.14, 0.12 * side];
    hipL = [-0.36, 0, 0.12];
    kneeL = 0.54;
    hipR = [0.10, 0, -0.12];
    kneeR = 0.34;
    shL = [-2.12 + a * 0.38, 0.1, 0.18];
    elL = -0.32 - Math.max(0, -a) * 0.35;
    shR = [-2.12 - a * 0.38, -0.1, -0.18];
    elR = -0.32 - Math.max(0, a) * 0.35;
  } else if (isLiving && (ev.state === CS_PANIC_RUN || ev.state === CS_FLEE)) {
    const a = Math.sin(ph), b = Math.cos(ph);
    const glance = ev.state === CS_FLEE ? Math.sin(t * 2.4 + s * 17) * 0.42 : Math.sin(t * 1.7 + s * 13) * 0.14;
    pelvisY = 0.805 + Math.abs(a) * 0.032;
    pelvisRot = [0.16, a * 0.14, b * 0.04];
    lowSpineRot = [0.14, -a * 0.10, -b * 0.03];
    upChestRot = [0.10, -a * 0.12, 0];
    headRot = [-0.10, glance, 0];
    hipL = [-0.62 * a - 0.12, 0, 0.07];
    kneeL = Math.max(0.14, 0.44 + 0.68 * Math.max(0, a));
    hipR = [0.62 * a - 0.12, 0, -0.07];
    kneeR = Math.max(0.14, 0.44 + 0.68 * Math.max(0, -a));
    shL = [-0.36 + 0.72 * a, 0.08, 0.14];
    elL = -1.35 - 0.2 * Math.max(0, a);
    shR = [-0.36 - 0.72 * a, -0.08, -0.14];
    elR = -1.35 - 0.2 * Math.max(0, -a);
  } else if (isLiving && ev.state === CS_SQUEEZE) {
    const a = Math.sin(ph), twist = Math.sin(ph * 1.15 + s * 9);
    pelvisY = 0.835 + Math.abs(a) * 0.015;
    pelvisRot = [0.10, -twist * 0.18, 0.03 * twist];
    lowSpineRot = [0.09, twist * 0.14, 0];
    upChestRot = [0.08, twist * 0.26, 0];
    headRot = [-0.06, -twist * 0.15, 0];
    hipL = [-0.36 * a - 0.08, 0, 0.07];
    kneeL = Math.max(0.12, 0.30 + 0.36 * Math.max(0, a));
    hipR = [0.36 * a - 0.08, 0, -0.07];
    kneeR = Math.max(0.12, 0.30 + 0.36 * Math.max(0, -a));
    // Elbows tucked close across chest/sides to slip through narrow doorway bottleneck
    shL = [-0.45 + 0.12 * a, 0.26, 0.05];
    elL = -1.48;
    shR = [-0.48 - 0.12 * a, -0.26, -0.05];
    elR = -1.48;
  } else if (isLiving && ev.state === CS_COWER) {
    const shiv = Math.sin(t * 11 + s * 23) * 0.04;
    pelvisY = 0.67;
    pelvisRot = [0.22, 0, 0];
    lowSpineRot = [0.28, shiv, 0];
    upChestRot = [0.22, -shiv, 0];
    headRot = [0.16, Math.sin(t * 3.1 + s * 11) * 0.28, 0];
    // At a 0.67 m pelvis the standing leg angles bury both shoes. Tuck the thighs
    // under the lowered chest, keeping the same head, hand and root trajectories.
    hipL = [cinematic ? -1.37 : -0.58, 0, 0.11];
    kneeL = cinematic ? 1.75 : 0.92;
    hipR = [cinematic ? -1.34 : -0.52, 0, -0.11];
    kneeR = cinematic ? 1.79 : 0.86;
    shL = [-1.45, 0.35, 0.22];
    elL = -1.68;
    shR = [-1.48, -0.35, -0.22];
    elR = -1.68;
  } else if (isLiving && ev.state === CS_WALK) {
    const a = Math.sin(ph), b = Math.cos(ph);
    pelvisY = 0.855 + Math.abs(a) * 0.018;
    pelvisRot = [0.06, a * 0.10, b * 0.03];
    lowSpineRot = [0.04, -a * 0.06, 0];
    upChestRot = [0.03, -a * 0.08, 0];
    headRot = [-0.04, 0.04 * side, 0];
    hipL = [-0.38 * a - 0.05, 0, 0.07];
    kneeL = Math.max(0.08, 0.24 + 0.38 * Math.max(0, a));
    hipR = [0.38 * a - 0.05, 0, -0.07];
    kneeR = Math.max(0.08, 0.24 + 0.38 * Math.max(0, -a));
    shL = [0.02 + 0.38 * a, 0, 0.11];
    elL = -0.36 - 0.18 * Math.max(0, a);
    shR = [0.02 - 0.38 * a, 0, -0.11];
    elR = -0.36 - 0.18 * Math.max(0, -a);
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
    if (isLiving) {
      const w = Math.sin(t * 2.3 + s * 14);
      pelvisY = 0.865 + w * 0.005;
      headRot = [-0.04, w * 0.22, 0];
      shL = [0.05, 0, 0.12 + w * 0.02];
      shR = [0.05, 0, -0.12 - w * 0.02];
    } else {
      const w = Math.sin(t * 2.1 + s * 12);
      pelvisY = 0.835 + w * 0.008;
      lowSpineRot = [0.14 + w * 0.03, w * 0.04, -0.04 * side];
      shR = [-0.62 + w * 0.08, -0.1, -0.12];
    }
  }

  return { pelvisY, pelvisRot, spineRot: lowSpineRot, upChestRot, headRot, hipL, kneeL, hipR, kneeR, shL, elL, shR, elR };
}

const variantIndex = (member, count) => Math.floor(member.seed * 997) % count;

function crowdExpression(ev, member) {
  if (!ev.alive) return "dead_closed";
  const state = ev.state;
  if (!member.living) {
    return state === CS_CHASE || state === CS_BANG || state === CS_CLAMBER || state === CS_TOP_REACH ? "bite_open" : "dead_snarl";
  }
  if (state === CS_PANIC_RUN || state === CS_FLEE || state === CS_COWER || state === CS_BANG) {
    return member.seed > 0.72 ? "shout" : "panic";
  }
  return state === CS_SQUEEZE ? "grim" : "focused";
}

// Blend from the preceding state. Falls and deaths already have their own transition.
const POSE_BLEND = 0.3;
const lerpArr = (a, b, w) => (Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * w) : a + (b - a) * w);
export function crowdPose(ev, m, t, cinematic = false) {
  const pose = evalCrowdPose(ev, m, t, cinematic);
  const age = ev.stateAge;
  if (age == null || age >= POSE_BLEND || ev.prevState == null || ev.prevState === ev.state) return pose;
  const noBlend = (s) => s === CS_DEAD || s === CS_FALL || s === CS_BURN;
  if (noBlend(ev.state) || noBlend(ev.prevState)) return pose;
  const from = evalCrowdPose({ ...ev, state: ev.prevState }, m, t, cinematic);
  const w = smooth(age / POSE_BLEND);
  for (const k of Object.keys(pose)) pose[k] = lerpArr(from[k], pose[k], w);
  return pose;
}

/**
 * Create the Crowd Renderer bound to `crowdSim`.
 * Opt-in: only called when `scene.crowds` has >= 1 entry.
 */
export async function createCrowdRenderer({ scene, crowdSim, cast = {}, toonGrad, inkMat, scorchShieldTex, cinematic = false }) {
  if (!crowdSim || !crowdSim.count) return null;

  const N = crowdSim.count;
  const hasZombie = crowdSim.members.some((m) => !m.living);
  const hasLiving = crowdSim.members.some((m) => m.living);
  const maxNear = Math.max(0, Math.min(16, crowdSim.specs.reduce((m, c) => Math.max(m, c.maxNear ?? 6), 0)));
  const maxNearZ = hasZombie ? Math.max(0, Math.min(16, crowdSim.specs.filter((c) => c.kind !== "living" && !c.living && c.zombie !== false).reduce((m, c) => Math.max(m, c.maxNear ?? 6), 0))) : 0;
  const maxNearL = hasLiving ? Math.max(0, Math.min(16, crowdSim.specs.filter((c) => c.kind === "living" || c.living || c.zombie === false).reduce((m, c) => Math.max(m, c.maxNear ?? 6), 0))) : 0;
  const nearDist = crowdSim.specs[0]?.lodDist?.[0] ?? 8.0;
  const farDist = crowdSim.specs[0]?.lodDist?.[1] ?? 80.0;
  // between the pooled figures and the capsule dolls: the REAL rig3 figure, instanced (crowd-instanced.js, owner
  // 2026-12-11) up to `midDist` (spec `midDist`, default 40 m); only members past it are the LOD1 capsules
  const midDist = crowdSim.specs.reduce((d, c) => Math.max(d, c.midDist ?? 40), 0);
  const nZ = crowdSim.members.filter((m) => !m.living).length, nL = N - nZ;
  const instShared = { toonGrad, inkMat, scorchShieldTex, cinematic };
  const instZ = hasZombie && midDist > 0 ? createInstancedCrowd({ scene, kind: "dead", max: nZ, shared: instShared }) : null;
  const instL = hasLiving && midDist > 0 ? createInstancedCrowd({ scene, kind: "living", max: nL, shared: instShared }) : null;
  const M_inst = new THREE.Matrix4(), S_inst = new THREE.Vector3(), Y_AXIS = new THREE.Vector3(0, 1, 0);

  // 1) Near LOD0 Pools (full rig3 D figures for closest zombies and/or living crowd members)
  const rigVariant = "d";   // the only figure (rig v2 + A / B / C removed 2026-12-10)
  const buildNearPool = (count, isZombie) => {
    const pool = [];
    const shirtHex = new THREE.Color("#5e676d").getHex();
    const trouserHex = new THREE.Color("#2d3548").getHex();
    const hairCols = ["#231e1b", "#3a2a20", "#4a3426", "#1c1c1e"];
    for (let k = 0; k < count; k++) {
      const cfg = {
        zombie: isZombie,
        height: 1.0,
        shirt: "#5e676d",
        trousers: "#2d3548",
        shoes: "#3d3129",
        ...(isZombie ? { expr: "dead_snarl", hair: cinematic ? "messy_zombie" : undefined }
          : { expr: "panic", hair: k % 3 === 1 ? "bob" : "crop", hairColor: hairCols[k % hairCols.length] }),
        rig: rigVariant,
      };
      const fig = createFigure3(cfg, instShared);
      const baseScale = fig.root.scale.x || 1;
      fig.root.visible = false;
      scene.add(fig.root);

      const charMats = [];
      const cloneMap = new Map();
      fig.root.traverse((m) => {
        if (!m.isMesh || !m.material) return;
        const list = Array.isArray(m.material) ? m.material : [m.material];
        const out = list.map((mat) => {
          let c = cloneMap.get(mat);
          if (!c) {
            // The face is already private to this figure. Keep the material setExpr writes to
            // on the mesh, including its glow map when a pooled zombie closes its eyes.
            c = cinematic && mat === fig.faceMat ? mat : mat.clone();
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
      pool.push({ fig, charMats, baseScale });
    }
    return pool;
  };
  const nearZombiePool = buildNearPool(maxNearZ, true);
  const nearLivingPool = buildNearPool(maxNearL, false);
  const nearPool = [...nearZombiePool, ...nearLivingPool];

  // 2) LOD1 InstancedMesh Parts (11 draw calls for single-kind crowds, 12 if both living & zombie crowds exist)
  const faceTexZombie = hasZombie ? makeZombieCrowdFaceTexture() : null;
  const faceTexLiving = hasLiving ? makeLivingCrowdFaceTexture(cinematic) : null;
  const faceMatZombie = faceTexZombie ? makeInstancedCharMat({ cinematic, map: faceTexZombie.map, glow: faceTexZombie.glow }) : null;
  const faceMatLiving = faceTexLiving ? makeInstancedCharMat({ cinematic, map: faceTexLiving }) : null;
  const bodyMat = makeInstancedCharMat({ cinematic });

  const bodyGeos = {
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

  const partKeys = Object.keys(bodyGeos);
  const charBuf = new Float32Array(N * 2);
  const charAttr = new THREE.InstancedBufferAttribute(charBuf, 2);
  charAttr.setUsage(THREE.DynamicDrawUsage);

  const instMeshes = {};
  for (const key of partKeys) {
    const geo = bodyGeos[key];
    geo.setAttribute("aChar", charAttr);
    const mesh = new THREE.InstancedMesh(geo, bodyMat, N);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.setColorAt(0, new THREE.Color(0xffffff));
    if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
    instMeshes[key] = mesh;
  }

  const makeHeadInst = (mat) => {
    const geo = makeCrowdHeadGeo(0.205);
    const buf = new Float32Array(N * 2);
    const attr = new THREE.InstancedBufferAttribute(buf, 2);
    attr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aChar", attr);
    const mesh = new THREE.InstancedMesh(geo, mat, N);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.setColorAt(0, new THREE.Color(0xffffff));
    if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
    return { mesh, buf, attr };
  };
  const headZ = faceMatZombie ? makeHeadInst(faceMatZombie) : null;
  const headL = faceMatLiving ? makeHeadInst(faceMatLiving) : null;
  if (headZ) instMeshes.headZombie = headZ.mesh;
  if (headL) instMeshes.headLiving = headL.mesh;
  instMeshes.head = headZ?.mesh || headL?.mesh;
  const hullMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.205 * 1.07, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x0b0d10, side: THREE.BackSide }),
    N
  );
  hullMesh.frustumCulled = false;
  hullMesh.count = 0;
  scene.add(hullMesh);
  instMeshes.headHull = hullMesh;
  let instIdxH = 0;

  // Reusable scratch transforms (zero per-frame allocations)
  const M_root = new THREE.Matrix4(), M_pelvis = new THREE.Matrix4(), M_spine = new THREE.Matrix4();
  const M_chest = new THREE.Matrix4(), M_head = new THREE.Matrix4(), M_tmp = new THREE.Matrix4();
  const M_sh = new THREE.Matrix4(), M_el = new THREE.Matrix4(), M_hip = new THREE.Matrix4(), M_kn = new THREE.Matrix4();
  const E = new THREE.Euler(0, 0, 0, "XYZ"), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
  const C_shirt = new THREE.Color(), C_trouser = new THREE.Color(), C_skin = new THREE.Color(), C_zInk = new THREE.Color(0x3f4247);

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
    let slotZ = 0, slotL = 0;
    if ((maxNearZ > 0 || maxNearL > 0) && camPos) {
      const dists = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const ev = evals[i];
        dists[i] = ev.visible ? Math.hypot(ev.x - camPos.x, (ev.y || 0) - camPos.y, ev.z - camPos.z) : Infinity;
      }
      order.sort((a, b) => dists[a] - dists[b] || a - b);
      for (let k = 0; k < N && (slotZ < maxNearZ || slotL < maxNearL); k++) {
        const idx = order[k];
        if (dists[idx] > nearDist) break;
        const ev = evals[idx];
        if (!ev.visible) continue;
        const m = crowdSim.members[idx];
        let poolItem = null;
        if (m.living && slotL < maxNearL) poolItem = nearLivingPool[slotL++];
        else if (!m.living && slotZ < maxNearZ) poolItem = nearZombiePool[slotZ++];
        if (!poolItem) continue;

        const pose = crowdPose(ev, m, t, cinematic);
        const { fig, charMats, baseScale } = poolItem;
        nearSet.add(idx);

        fig.root.visible = true;
        fig.root.position.set(ev.x, ev.y || 0, ev.z);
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
          ankleL: 0,
          hipR: pose.hipR,
          kneeR: pose.kneeR,
          ankleR: 0,
          shL: pose.shL,
          elL: pose.elL,
          shR: pose.shR,
          elR: pose.elR,
        });
        fig.setExpr(crowdExpression(ev, m));
        if (cinematic) {
          const looks = m.living ? CROWD_VARIANTS.living : CROWD_VARIANTS.dead;
          fig.setCrowdHair(looks[variantIndex(m, looks.length)]);
        }
        for (const cm of charMats) {
          if (cm.userData.role === "shirt") cm.color.set(m.shirt);
          else if (cm.userData.role === "trousers") cm.color.set(m.trousers);
          cm.userData.uChar.value = ev.charAmt;
          cm.userData.uEmb.value = ev.emberAmt;
        }
      }
    }
    for (let s = slotZ; s < nearZombiePool.length; s++) nearZombiePool[s].fig.root.visible = false;
    for (let s = slotL; s < nearLivingPool.length; s++) nearLivingPool[s].fig.root.visible = false;

    // Write remaining visible members into the shared InstancedMeshes
    let instIdx = 0, instIdxZ = 0, instIdxL = 0;
    instIdxH = 0;
    instZ?.begin();
    instL?.begin();
    for (let i = 0; i < N; i++) {
      if (nearSet.has(i)) continue;
      const ev = evals[i];
      if (!ev.visible) continue;
      const m = crowdSim.members[i];
      const dCam = camPos ? Math.hypot(ev.x - camPos.x, (ev.y || 0) - camPos.y, ev.z - camPos.z) : 0;
      if (dCam > farDist) continue;

      // the real figure, instanced (every member within midDist; with no camera given, all of them)
      const inst = m.living ? instL : instZ;
      if (inst && dCam <= midDist) {
        const vi = variantIndex(m, inst.variantCount);
        const pose = crowdPose(ev, m, t, cinematic);
        const yaw = ev.state === CS_DEAD || ev.state === CS_FALL ? ev.fallYaw : ev.yaw;
        const crushY = ev.state === CS_DEAD && ev.fallKind === "crush" ? Math.max(0.16, 1 - 0.84 * Math.min(1, ev.killAge / 0.16)) : 1;
        const crushXZ = 1 + (1 - crushY) * 0.24;
        const k = inst.baseScale(vi) * m.height;
        Q.setFromAxisAngle(Y_AXIS, yaw);
        P.set(ev.x, ev.y || 0, ev.z);
        S_inst.set(k * crushXZ, k * crushY, k * crushXZ);
        M_inst.compose(P, Q, S_inst);
        const expr = crowdExpression(ev, m);
        if (inst.add(vi, M_inst, pose, expr, m.shirt, m.trousers, ev.charAmt || 0, ev.emberAmt || 0)) continue;
      }

      const pose = crowdPose(ev, m, t, cinematic);
      const yaw = ev.state === CS_DEAD || ev.state === CS_FALL ? ev.fallYaw : ev.yaw;
      const sc = m.height;
      const crushY = ev.state === CS_DEAD && ev.fallKind === "crush" ? Math.max(0.16, 1 - 0.84 * Math.min(1, ev.killAge / 0.16)) : 1;
      const crushXZ = 1 + (1 - crushY) * 0.24;

      Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      P.set(ev.x, ev.y || 0, ev.z);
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
      hullMesh.setMatrixAt(instIdxH++, M_head);

      if (m.living && headL) {
        headL.mesh.setMatrixAt(instIdxL, M_head);
        headL.mesh.setColorAt(instIdxL, C_skin);
        headL.buf[instIdxL * 2] = ev.charAmt;
        headL.buf[instIdxL * 2 + 1] = ev.emberAmt;
        instIdxL++;
      } else if (headZ) {
        headZ.mesh.setMatrixAt(instIdxZ, M_head);
        headZ.mesh.setColorAt(instIdxZ, C_skin);
        headZ.buf[instIdxZ * 2] = ev.charAmt;
        headZ.buf[instIdxZ * 2 + 1] = ev.emberAmt;
        instIdxZ++;
      }

      instMeshes.torso.setColorAt(instIdx, C_shirt);
      instMeshes.armLU.setColorAt(instIdx, C_shirt);
      instMeshes.armRU.setColorAt(instIdx, C_shirt);
      instMeshes.armLF.setColorAt(instIdx, m.living ? C_skin : C_zInk);
      instMeshes.armRF.setColorAt(instIdx, m.living ? C_skin : C_zInk);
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
    instZ?.end();
    instL?.end();
    hullMesh.count = instIdxH;
    hullMesh.instanceMatrix.needsUpdate = true;
    if (headZ) {
      headZ.attr.needsUpdate = true;
      headZ.mesh.count = instIdxZ;
      headZ.mesh.instanceMatrix.needsUpdate = true;
      if (headZ.mesh.instanceColor) headZ.mesh.instanceColor.needsUpdate = true;
    }
    if (headL) {
      headL.attr.needsUpdate = true;
      headL.mesh.count = instIdxL;
      headL.mesh.instanceMatrix.needsUpdate = true;
      if (headL.mesh.instanceColor) headL.mesh.instanceColor.needsUpdate = true;
    }
  }

  return { apply, nearPool, instMeshes, count: N };
}
