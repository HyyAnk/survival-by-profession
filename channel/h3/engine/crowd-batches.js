import { BufferGeometry, CanvasTexture, Float32BufferAttribute, SRGBColorSpace } from "../vendor/three.module.js";
import { mergeGeometries } from "../vendor/addons/utils/BufferGeometryUtils.js";

const atlases = new WeakMap();
function sheet(maps) {
  if (!maps[0]) return null;
  const stored = atlases.get(maps[0]);
  if (stored) return stored;
  const canvas = document.createElement("canvas");
  const size = 256;
  canvas.width = 3 * size;
  canvas.height = 2 * size;
  const ctx = canvas.getContext("2d");
  maps.forEach((map,i) => ctx.drawImage(map.image, (i%3)*size, Math.floor(i/3)*size, size, size));
  const atlas = new CanvasTexture(canvas);
  atlas.colorSpace = SRGBColorSpace;
  atlas.anisotropy = 4;
  atlases.set(maps[0],atlas);
  return atlas;
}

export function expressionMaterial(fig, expressions) {
  const faces = [], glows = [];
  for (const expr of expressions) {
    fig.setExpr(expr);
    faces.push(fig.faceMat.map);
    glows.push(fig.faceMat.emissiveMap);
  }
  fig.setExpr(expressions[0]);
  const m = fig.faceMat.clone();
  m.map = sheet(faces);
  m.emissiveMap = sheet(glows);
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aExpression;")
      .replace("#include <uv_vertex>", `#include <uv_vertex>
        vec2 cell = vec2(mod(aExpression,3.0),1.0-floor(aExpression/3.0));
        vMapUv = (cell+clamp(uv,vec2(.012),vec2(.988)))/vec2(3.0,2.0);
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv = vMapUv;
        #endif`);
  };
  return m;
}

// Left/right attachments often share the exact geometry and material. A single
// weighted joint per vertex lets the normal, shadow and colour passes agree.
export function batchAttachments(parts) {
  const groups = new Map(), result = [];
  for (const p of parts) {
    const m = p.mesh;
    if (p.skin || Array.isArray(m.material) || m.material.transparent || !m.geometry.index) {
      result.push(p);
      continue;
    }
    const key = [m.geometry.id,m.material.id,m.castShadow,m.receiveShadow,m.renderOrder].join("/");
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(p);
  }
  for (const group of groups.values()) {
    const first = group[0];
    if (group.length === 1) { result.push(first); continue; }
    const slices = group.map(({mesh,bone}) => {
      const g = new BufferGeometry(), n = mesh.geometry.attributes.position.count;
      g.index = mesh.geometry.index;
      for (const [key,a] of Object.entries(mesh.geometry.attributes)) g.setAttribute(key,a);
      const joints = new Float32Array(n*4), weights = new Float32Array(n*4);
      for (let i=0; i<n; i++) { joints[i*4]=bone; weights[i*4]=1; }
      g.setAttribute("skinIndex",new Float32BufferAttribute(joints,4));
      g.setAttribute("skinWeight",new Float32BufferAttribute(weights,4));
      return g;
    });
    const {material,castShadow,receiveShadow,renderOrder} = first.mesh;
    const geometry = mergeGeometries(slices);
    result.push({skin:true,base:0,mesh:{geometry,material,castShadow,receiveShadow,renderOrder}});
  }
  return result;
}

export function uploadInstances(attribute,count) {
  if (!count) return;
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0,count*attribute.itemSize);
  attribute.needsUpdate = true;
}
