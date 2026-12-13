import { Group, Matrix4, Mesh, Skeleton, SkinnedMesh, Float32BufferAttribute, Uint16BufferAttribute, MathUtils } from "../vendor/three.module.js";
import { crowdRigidGeometry } from "./crowd-rigid.js";

const uppers = new WeakMap();

// The GLB is authored in ankle space. Re-centre only the shaft (its sculpt
// leans back ~1 cm), then fade from the rigid vamp to the shin at the rim.
function skinUpper(source) {
  if (uppers.has(source)) return uppers.get(source);
  const geo = source.clone();
  const p = geo.attributes.position;
  const indices = new Uint16Array(p.count * 4);
  const weights = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    const shaft = 1 - MathUtils.smoothstep(z, 0.04, 0.082);
    const w = MathUtils.smoothstep(y, 0.014, 0.077) * shaft;
    // Keep a small overlap under the trouser cuff on long-legged builds.
    p.setY(i, y + 0.006 * MathUtils.smoothstep(y, 0.06, 0.09) * shaft);
    p.setZ(i, z + w * (0.014 - 0.05 * y));
    indices[i * 4 + 1] = 1;
    weights[i * 4] = 1 - w;
    weights[i * 4 + 1] = w;
  }
  geo.setAttribute("skinIndex", new Uint16BufferAttribute(indices, 4));
  geo.setAttribute("skinWeight", new Float32BufferAttribute(weights, 4));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  uppers.set(source, geo);
  return geo;
}

export function fittedShoe(parts, ankle, leather, rubber, crowdMesh) {
  const shoe = new Group();
  const sole = new Mesh(parts.sole, rubber);
  const source = crowdMesh ? crowdRigidGeometry(parts.upper, 0.012) : parts.upper;
  const upper = new SkinnedMesh(skinUpper(source), leather);
  // Both transforms pivot at the fitted ankle. The second omits ankle rotation.
  const shinOffset = new Matrix4().makeTranslation(ankle.position);
  upper.bind(new Skeleton([ankle, ankle.parent], [new Matrix4(), shinOffset]), new Matrix4());
  upper.frustumCulled = false;
  upper.castShadow = sole.castShadow = true;
  shoe.add(sole, upper);
  return shoe;
}
