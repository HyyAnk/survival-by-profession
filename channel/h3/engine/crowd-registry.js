/**
 * The instanced crowd figures (crowd-instanced.js) and the passes that draw the whole scene with ONE override material
 * (renderer.js ink normal pass, fx-scene.js soft-particle depth prepass, hero.js masks).
 *
 * An override material knows nothing of the crowd's per-instance skinning: it would draw every member in the driver's
 * rest pose — the ghost "wire figures" with arms out that the ink pass outlined (2026-12-11). So such a pass hides the
 * crowd meshes (crowdInstHide) and draws them after with a skinning copy of its own override material (crowdInstDraw).
 * No imports: renderer.js / hero.js / fx-scene.js take it without pulling in the figure code.
 */

export const CROWD_VERT_HEAD = `
uniform highp sampler2D uBones;
uniform float uBase;
uniform float uRigid;
attribute float aRow;
attribute vec2 aChar;
varying vec2 vChar;
varying vec3 vCharP;
#ifdef CROWD_SKIN
attribute vec4 skinIndex;
attribute vec4 skinWeight;
#endif
#ifdef CROWD_TINT
attribute vec3 aTint;
varying vec3 vTint;
#endif
mat4 crowdBone(float b) {
  int x = int(b + 0.5) * 4, y = int(aRow + 0.5);
  return mat4(texelFetch(uBones, ivec2(x, y), 0), texelFetch(uBones, ivec2(x + 1, y), 0),
              texelFetch(uBones, ivec2(x + 2, y), 0), texelFetch(uBones, ivec2(x + 3, y), 0));
}
mat4 crowdSkin() {
#ifdef CROWD_SKIN
  if (skinWeight.x == 1.0) return crowdBone(uBase + skinIndex.x);
  return crowdBone(uBase + skinIndex.x) * skinWeight.x + crowdBone(uBase + skinIndex.y) * skinWeight.y
       + crowdBone(uBase + skinIndex.z) * skinWeight.z + crowdBone(uBase + skinIndex.w) * skinWeight.w;
#else
  return crowdBone(uRigid);
#endif
}
`;

/** the vertex stage of a crowd instance: skinned (or a rigid part) from its row of the bone texture */
export function crowdPatchVertex(sh, uni) {
  Object.assign(sh.uniforms, uni);
  if (!sh.vertexShader.includes("#include <begin_vertex>")) return; // a hand-written shader: left as it is
  sh.vertexShader = sh.vertexShader
    .replace("#include <common>", "#include <common>\n" + CROWD_VERT_HEAD)
    .replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvChar = aChar;\n\tvCharP = position;\n#ifdef CROWD_TINT\n\tvTint = aTint;\n#endif\n\ttransformed = (crowdSkin() * vec4(transformed, 1.0)).xyz;");
  if (sh.vertexShader.includes("#include <beginnormal_vertex>")) {
    sh.vertexShader = sh.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n\tobjectNormal = mat3(crowdSkin()) * objectNormal;");
  }
}

const REG = new Set();
/** crowd-instanced.js: a mesh to draw by hand in override passes (userData.crowdUni / crowdDefs set) */
export function crowdInstRegister(mesh) { REG.add(mesh); }
export function crowdInstUnregister(mesh) { REG.delete(mesh); }

/** hide every visible crowd instance mesh; returns them for crowdInstDraw */
export function crowdInstHide() {
  const list = [];
  for (const m of REG) if (m.visible && m.count > 0) { m.visible = false; list.push(m); }
  return list;
}

function overrideFor(mesh, ov) {
  const cache = (mesh.userData.crowdOv ||= new Map());
  let c = cache.get(ov);
  if (!c) {
    c = ov.clone();
    const orig = ov.onBeforeCompile, key = ov.customProgramCacheKey?.bind(ov), defs = mesh.userData.crowdDefs || {};
    c.defines = { ...(ov.defines || {}), ...defs };
    c.onBeforeCompile = (sh, r) => {
      if (orig) orig.call(c, sh, r);
      crowdPatchVertex(sh, mesh.userData.crowdUni);
    };
    c.customProgramCacheKey = () => `${key ? key() : ""}|crowdinst_ov_${defs.CROWD_SKIN ? "s" : "r"}`;
    cache.set(ov, c);
  }
  // an override whose uniforms change per pass (a colour, a clear value) keeps them in step
  if (ov.uniforms && c.uniforms) for (const k of Object.keys(ov.uniforms)) c.uniforms[k] = ov.uniforms[k];
  if (ov.color && c.color) c.color.copy(ov.color);
  return c;
}

/**
 * Draw the hidden crowd meshes with a skinning copy of `overrideMat` (null = their own materials) into the current
 * render target, over what is there (autoClear off), then make them visible again.
 */
export function crowdInstDraw(renderer, camera, overrideMat, list) {
  if (!list?.length) return;
  const prevAuto = renderer.autoClear;
  renderer.autoClear = false;
  for (const m of list) {
    m.visible = true;
    if (!m.layers.test(camera.layers)) continue;
    const own = m.material;
    if (overrideMat) m.material = overrideFor(m, overrideMat);
    renderer.render(m, camera);
    m.material = own;
  }
  renderer.autoClear = prevAuto;
}
