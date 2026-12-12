import * as THREE from "../vendor/three.module.js";
import { applyPoseState } from "./rig.js";
import { STREET_CUTS, zombieLook } from "./zombie-looks.js";
import { fitCrowdExtremities } from "./crowd-rigid.js";
import { createFigure3 } from "./rig3.js";
import { crowdPatchVertex, crowdInstRegister } from "./crowd-registry.js";
import { createInstancedContactShadow } from "./contact-shadow.js";

/**
 * Crowd members drawn with the REAL rig3 D figure, instanced (owner 2026-12-11: "tại sao zombie đám đông không dùng
 * các variant model của zombie bình thường" — the LOD1 capsule dolls looked like another kind of creature).
 *
 * For each look variant one hidden "driver" figure is built with createFigure3 — the same code, meshes, materials,
 * face and hands as every actor. Each part of it (a skinned garment, the body skin, the head, the hair, a hand …)
 * becomes ONE InstancedMesh for the whole crowd. Per frame, per member: the driver is posed with the member's pose
 * (applyPoseState, the same call the LOD0 pool makes), and its joint matrices (relative to its root) are written to one
 * row of a float texture; the vertex shader skins every instance from its row (rigid parts = one joint). So a horde of
 * 300 costs (parts × variants) draw calls and 300 small CPU skeleton updates, and every member is the real figure.
 *
 * Kept from the figure: skinned bodies + garments (bend-fold morphs are left out), rigid parts, vertex colours, the
 * soft material + rim, the dead's grey-green cracked head, glowing eyes, claws. Per instance: root transform
 * (position, yaw, height, crush), shirt + trouser colour (the marker-coloured materials), face expression (one face
 * mesh per expression), charring / embers (the LOD crowd's burn shader).
 *
 * Seek-safe: everything is written from the member's state at t on every apply().
 */

const MARK_SHIRT = "#5e676d";
const MARK_TROUSER = "#2d3548";

// the look variants: the same kinds of dead / living the cast uses (rig3 keys); the shirt / trouser colour is set per
// member from the crowd palette
export const CROWD_VARIANTS = {
  dead: [
    { hoodie: MARK_SHIRT, trousers: MARK_TROUSER, shoes: "#3d3129", hair: "messy_zombie", hairColor: "#4a3426" },
    { shirt: MARK_SHIRT, trousers: MARK_TROUSER, shoes: "#2e2a26", hair: "messy_zombie", hairColor: "#1c1c1e" },
    { jacket: MARK_SHIRT, trousers: MARK_TROUSER, shoes: "#3d3129", hair: "messy_zombie", hairColor: "#3a2a20" },
  ],
  living: [
    { shirt: MARK_SHIRT, trousers: MARK_TROUSER, shoes: "#3d3129", hair: "crop", hairColor: "#231e1b" },
    { shirt: MARK_SHIRT, trousers: MARK_TROUSER, shoes: "#2e2a26", hair: "bob", hairColor: "#4a3426" },
    { jacket: MARK_SHIRT, trousers: MARK_TROUSER, shoes: "#3d3129", hair: "crop", hairColor: "#3a2a20" },
  ],
};
export const FILM_VARIANTS = {
  living: CROWD_VARIANTS.living,
  dead: Array.from({ length: STREET_CUTS }, (_, i) => ({
    ...zombieLook(i, MARK_SHIRT), trousers: MARK_TROUSER, shoes: "#3d3129",
  })),
};
export const CROWD_EXPRS = {
  dead: ["dead_snarl", "bite_open", "dead_closed", "dead_idle", "dead_alert", "dead_chase"],
  living: ["focused", "grim", "panic", "shout", "dead_closed"],
};

const FRAG_HEAD = `
varying vec2 vChar;
varying vec3 vCharP;
#ifdef CROWD_TINT
varying vec3 vTint;
#endif
float ch31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float cvn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(ch31(i), ch31(i + vec3(1,0,0)), f.x), mix(ch31(i + vec3(0,1,0)), ch31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(ch31(i + vec3(0,0,1)), ch31(i + vec3(1,0,1)), f.x), mix(ch31(i + vec3(0,1,1)), ch31(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
// charring + embers (the same as the LOD crowd's: soot, black char patches, glowing edges)
const CHAR_FRAG = `
  if (vChar.x > 0.001) {
    float cq = 0.55 * cvn(vCharP * 7.0) + 0.3 * cvn(vCharP * 15.0 + 3.1) + 0.15 * cvn(vCharP * 31.0 + 7.7);
    float cm = smoothstep(0.5, 0.56, cq + vChar.x * 0.95 - 0.5);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.35, vChar.x * 0.55);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.036, 0.03), cm * 0.95);
  }
`;
const EMBER_FRAG = `
  if (vChar.y > 0.001) {
    float eq = 0.55 * cvn(vCharP * 7.0) + 0.3 * cvn(vCharP * 15.0 + 3.1) + 0.15 * cvn(vCharP * 31.0 + 7.7);
    float ecm = smoothstep(0.5, 0.56, eq + vChar.x * 0.95 - 0.5);
    float cedge = smoothstep(0.42, 0.5, eq + vChar.x * 0.95 - 0.5) * (1.0 - ecm);
    totalEmissiveRadiance += vec3(1.0, 0.32, 0.06) * vChar.y * cedge * 1.4;
  }
`;

const patchVertex = crowdPatchVertex;

/** a cloned material whose vertex stage skins each instance from the bone texture */
function crowdMaterial(src, uni, defines, key) {
  const m = src.clone();
  const orig = src.onBeforeCompile;
  const origKey = src.customProgramCacheKey?.bind(src);
  m.defines = { ...(src.defines || {}), ...defines };
  m.onBeforeCompile = (sh, r) => {
    if (orig) orig.call(m, sh, r);
    patchVertex(sh, uni);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + FRAG_HEAD);
    if (defines.CROWD_TINT && sh.fragmentShader.includes("#include <color_fragment>")) {
      sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n\tdiffuseColor.rgb *= vTint;");
    }
    if (sh.fragmentShader.includes("#include <emissivemap_fragment>")) {
      sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + CHAR_FRAG + EMBER_FRAG);
    } else if (sh.fragmentShader.includes("#include <color_fragment>")) {
      sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + CHAR_FRAG);
    }
  };
  m.customProgramCacheKey = () => `${origKey ? origKey() : ""}|crowdinst_${key}`;
  return m;
}
function crowdDepthMaterial(uni, defines, distance = false) {
  const m = distance ? new THREE.MeshDistanceMaterial() : new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.defines = { ...defines };
  m.onBeforeCompile = (sh) => patchVertex(sh, uni);
  m.customProgramCacheKey = () => `crowdinst_depth_${distance ? "d" : "p"}_${defines.CROWD_SKIN ? "s" : "r"}`;
  return m;
}

/** a geometry that shares the source's buffers (rig3 caches them for every figure) + the crowd's instance attributes */
function shareGeometry(src, inst, tintAttr) {
  const g = new THREE.BufferGeometry();
  g.index = src.index;
  for (const [k, a] of Object.entries(src.attributes)) g.setAttribute(k, a);
  for (const gr of src.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  g.setAttribute("aRow", inst.row);
  g.setAttribute("aChar", inst.char);
  if (tintAttr) g.setAttribute("aTint", tintAttr);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  return g;
}

const visibleChain = (o, root) => {
  for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return false;
  return true;
};
const hexOf = (c) => (c && c.isColor ? c.getHex() : -1);

/**
 * @param {object} o
 * @param {THREE.Scene} o.scene
 * @param {"dead"|"living"} o.kind
 * @param {number} o.max                most members of this kind drawn at once
 * @param {object} o.shared             createFigure3's shared { toonGrad, inkMat, scorchShieldTex }
 */
export function createInstancedCrowd({ scene, kind, max: total, shared, variantsByKind = CROWD_VARIANTS, capacities }) {
  const zombie = kind === "dead";
  const exprs = CROWD_EXPRS[kind];
  const markS = new THREE.Color(MARK_SHIRT), markT = new THREE.Color(MARK_TROUSER);
  const roleOf = (mat) => {
    const h = hexOf(mat.color);
    if (h < 0) return null;
    for (const [role, c] of [["shirt", markS], ["trousers", markT]]) {
      if (h === c.getHex()) return { role, k: 1 };
      if (h === c.clone().multiplyScalar(0.7).getHex()) return { role, k: 0.7 };
    }
    return null;
  };

  const variants = variantsByKind[kind].map((look, vi) => {
    // Allocate one bone row per possible owner, never a full crowd for every cut.
    const max = capacities?.[vi] ?? total;
    if (!max) return null;
    const fig = createFigure3({ ...look, zombie, crowdMesh: zombie && shared.cinematic, height: 1, rig: "d", expr: exprs[0], seed: vi * 7 + 3 }, shared);
    if (zombie && shared.cinematic) fitCrowdExtremities(fig);
    const root = fig.root;
    root.updateMatrixWorld(true);
    const baseScale = root.scale.x || 1;

    // the joint list: every skeleton's bones (one block per skeleton) + every rigid part
    const skels = new Map(); // skeleton -> { base, mesh }
    const rigid = new Map(); // mesh -> entry
    let nB = 0;
    const parts = [];
    let faceMesh = null;
    root.traverse((o) => {
      if (!o.isMesh || o === fig.shadow || !visibleChain(o, root)) return;
      if (o.material === fig.faceMat) { faceMesh = o; return; }
      if (o.isSkinnedMesh) {
        if (!skels.has(o.skeleton)) { skels.set(o.skeleton, { base: nB, mesh: o }); nB += o.skeleton.bones.length; }
        parts.push({ mesh: o, skin: true, base: skels.get(o.skeleton).base });
      } else {
        rigid.set(o, nB);
        parts.push({ mesh: o, skin: false, bone: nB });
        nB += 1;
      }
    });
    let faceBone = -1;
    if (faceMesh) { faceBone = nB; rigid.set(faceMesh, nB); nB += 1; }

    const W = nB * 4;
    const data = new Float32Array(W * max * 4);
    const tex = new THREE.DataTexture(data, W, max, THREE.RGBAFormat, THREE.FloatType);
    tex.minFilter = tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.flipY = false;
    tex.needsUpdate = true;

    const mkInst = () => {
      const row = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
      const char = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2);
      row.setUsage(THREE.DynamicDrawUsage);
      char.setUsage(THREE.DynamicDrawUsage);
      const mat = new THREE.InstancedBufferAttribute(new Float32Array(max * 16), 16);
      mat.setUsage(THREE.DynamicDrawUsage);
      return { row, char, mat };
    };
    const body = mkInst();
    const tintS = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    const tintT = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    tintS.setUsage(THREE.DynamicDrawUsage);
    tintT.setUsage(THREE.DynamicDrawUsage);

    const meshes = [];
    const tintScale = { shirt: 1, trousers: 1 };
    const makeIM = (srcMesh, mats, inst, uniBase, rigidBone, tintAttr) => {
      const geo = shareGeometry(srcMesh.geometry, inst, tintAttr);
      const im = new THREE.InstancedMesh(geo, mats, max);
      im.instanceMatrix = inst.mat;
      im.frustumCulled = false;
      im.castShadow = srcMesh.castShadow;
      im.receiveShadow = srcMesh.receiveShadow;
      im.renderOrder = srcMesh.renderOrder;
      im.count = 0;
      const uniDepth = { uBones: { value: tex }, uBase: { value: uniBase }, uRigid: { value: rigidBone } };
      const defs = rigidBone >= 0 ? { CROWD_RIGID: 1 } : { CROWD_SKIN: 1 };
      if (im.castShadow) {
        im.customDepthMaterial = crowdDepthMaterial(uniDepth, defs);
        im.customDistanceMaterial = crowdDepthMaterial(uniDepth, defs, true);
      }
      // passes that draw the scene with one override material (ink normals, soft-particle depth, hero mask) skin it too
      im.userData.crowdUni = uniDepth;
      im.userData.crowdDefs = defs;
      crowdInstRegister(im);
      scene.add(im);
      meshes.push(im);
      return im;
    };
    for (const p of parts) {
      const srcMats = Array.isArray(p.mesh.material) ? p.mesh.material : [p.mesh.material];
      let tintAttr = null;
      const mats = srcMats.map((sm, k) => {
        const uni = { uBones: { value: tex }, uBase: { value: p.skin ? p.base : 0 }, uRigid: { value: p.skin ? -1 : p.bone } };
        const r = roleOf(sm);
        const defs = { ...(p.skin ? { CROWD_SKIN: 1 } : { CROWD_RIGID: 1 }), ...(r ? { CROWD_TINT: 1 } : {}) };
        const cm = crowdMaterial(sm, uni, defs, `${p.skin ? "s" : "r"}${r ? r.role : ""}${k}`);
        if (r) {
          cm.color.set(0xffffff);
          tintAttr = r.role === "shirt" ? tintS : tintT;
          tintScale[r.role] = r.k;
        }
        return cm;
      });
      makeIM(p.mesh, mats.length === 1 ? mats[0] : mats, body, p.skin ? p.base : 0, p.skin ? -1 : p.bone, tintAttr);
    }

    // one face per expression (the face texture is the expression)
    const faces = [];
    if (faceMesh) {
      for (const e of exprs) {
        fig.setExpr(e);
        const src = fig.faceMat;
        const snap = src.clone();
        snap.map = src.map;
        if (src.emissiveMap) snap.emissiveMap = src.emissiveMap;
        const inst = mkInst();
        const uni = { uBones: { value: tex }, uBase: { value: 0 }, uRigid: { value: faceBone } };
        const cm = crowdMaterial(snap, uni, { CROWD_RIGID: 1 }, `face_${e}`);
        const im = makeIM(faceMesh, cm, inst, 0, faceBone, null);
        im.castShadow = false;
        faces.push({ expr: e, im, inst, n: 0 });
      }
      fig.setExpr(exprs[0]);
    }

    return { fig, root, baseScale, nB, data, tex, max, skels, rigid, body, tintS, tintT, tintScale, meshes, faces, n: 0 };
  });

  // the members' contact shadows: the same look as a full figure's (contact-shadow.js), one instanced quad each
  const active = variants.filter(Boolean);
  const contact = createInstancedContactShadow(scene, total);
  const _inv = new THREE.Matrix4(), _a = new THREE.Matrix4(), _k = new THREE.Matrix4(), _bm = new THREE.Matrix4();
  const _c = new THREE.Color();
  const POSE = {
    pelvisPos: [0, 0, 0], pelvisRot: null, lowSpineRot: null, upChestRot: null, headRot: null,
    shL: null, elL: 0, shR: null, elR: 0, hipL: null, kneeL: 0, hipR: null, kneeR: 0, ankleL: 0, ankleR: 0,
    shadowVisible: false, shadowScale: 1,
  };

  return {
    variantCount: variants.length,
    baseScale: (vi) => variants[vi].baseScale,
    begin() {
      contact.begin();
      for (const V of active) { V.n = 0; for (const f of V.faces) f.n = 0; }
    },
    /**
     * @param vi        variant index
     * @param rootM     the member's world matrix (position, yaw, scale = baseScale × height × crush)
     * @param pose      evalCrowdPose() output
     * @param expr      face expression (one of CROWD_EXPRS[kind]; others fall back to the first)
     * @param shirt     colour (hex / css)
     * @param trousers  colour (hex / css)
     * @param charAmt   0..1
     * @param emberAmt  0..1
     * @returns false when this variant is full
     */
    add(vi, rootM, pose, expr, shirt, trousers, charAmt = 0, emberAmt = 0) {
      const V = variants[vi];
      if (!V || V.n >= V.max) return false;
      const j = V.n++;
      POSE.pelvisPos[1] = pose.pelvisY;
      POSE.pelvisRot = pose.pelvisRot; POSE.lowSpineRot = pose.spineRot; POSE.upChestRot = pose.upChestRot; POSE.headRot = pose.headRot;
      POSE.shL = pose.shL; POSE.elL = pose.elL; POSE.shR = pose.shR; POSE.elR = pose.elR;
      POSE.hipL = pose.hipL; POSE.kneeL = pose.kneeL; POSE.hipR = pose.hipR; POSE.kneeR = pose.kneeR;
      POSE.ankleL = pose.ankleL ?? 0; POSE.ankleR = pose.ankleR ?? 0;
      applyPoseState(V.fig, POSE);
      V.root.updateMatrixWorld(true);
      _inv.copy(V.root.matrixWorld).invert();
      const rowOff = j * V.nB * 16;
      for (const [skel, S] of V.skels) {
        skel.update();
        const mesh = S.mesh;
        _a.multiplyMatrices(_inv, mesh.matrixWorld).multiply(mesh.bindMatrixInverse);
        const bm = skel.boneMatrices;
        for (let b = 0; b < skel.bones.length; b++) {
          _bm.fromArray(bm, b * 16);
          _k.multiplyMatrices(_a, _bm).multiply(mesh.bindMatrix);
          _k.toArray(V.data, rowOff + (S.base + b) * 16);
        }
      }
      for (const [mesh, b] of V.rigid) {
        _k.multiplyMatrices(_inv, mesh.matrixWorld);
        _k.toArray(V.data, rowOff + b * 16);
      }
      contact.add(V.fig, rootM, Math.hypot(rootM.elements[0], rootM.elements[1], rootM.elements[2]));
      rootM.toArray(V.body.mat.array, j * 16);
      V.body.row.array[j] = j;
      V.body.char.array[j * 2] = charAmt;
      V.body.char.array[j * 2 + 1] = emberAmt;
      _c.set(shirt).multiplyScalar(V.tintScale.shirt);
      V.tintS.array[j * 3] = _c.r; V.tintS.array[j * 3 + 1] = _c.g; V.tintS.array[j * 3 + 2] = _c.b;
      _c.set(trousers).multiplyScalar(V.tintScale.trousers);
      V.tintT.array[j * 3] = _c.r; V.tintT.array[j * 3 + 1] = _c.g; V.tintT.array[j * 3 + 2] = _c.b;
      const F = V.faces.find((f) => f.expr === expr) || V.faces[0];
      if (F) {
        const k = F.n++;
        rootM.toArray(F.inst.mat.array, k * 16);
        F.inst.row.array[k] = j;
        F.inst.char.array[k * 2] = charAmt;
        F.inst.char.array[k * 2 + 1] = emberAmt;
      }
      return true;
    },
    end() {
      contact.end();
      for (const V of active) {
        for (const im of V.meshes) {
          const face = V.faces.find((f) => f.im === im);
          im.count = face ? face.n : V.n;
          im.visible = im.count > 0;
        }
        if (!V.n) continue;
        for (const a of [V.body.mat, V.body.row, V.body.char, V.tintS, V.tintT]) a.needsUpdate = true;
        for (const f of V.faces) if (f.n) for (const a of [f.inst.mat, f.inst.row, f.inst.char]) a.needsUpdate = true;
        if (V.n) V.tex.needsUpdate = true;
      }
    },
    meshes: () => active.flatMap((V) => V.meshes),
    contactMesh: contact.mesh,
  };
}
