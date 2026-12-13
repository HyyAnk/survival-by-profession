import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Mesh, MeshLambertMaterial, Vector3 } from "../vendor/three.module.js";
import { impactStyle } from "./impact-material.js";

// Uneven frayed edge and a dark centre. No sprite facing the camera.
export function scuffGeometry(kind, variant) {
  const positions = [0, 0, -.025], colors = [], indices = [];
  const glass = kind === "glass";
  const core = new Color(glass ? 0xe4faff : 0x373437);
  const edge = new Color(({ metal: 0xb9c5ca, skin: 0x777c6e, glass: 0x99d8ef, concrete: 0x88898a })[kind] ?? 0xb6a993);
  colors.push(...core.toArray(), .94);
  const n = 24, phase = variant * 2.39996;
  for (let ring = 0; ring < 3; ring++) {
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n;
      const outline = glass ? (i % 3 ? .045 : .78 + .22 * Math.cos(i * 5 + phase))
        : .81 + .17 * Math.sin(3*a + phase) + .19 * Math.cos(i*17 + phase) + .09 * Math.sin(i*variant);
      const r = [.53,.81,1.22][ring] * outline;
      positions.push(Math.cos(a) * r, Math.sin(a) * r * .8, [-.012,.036,0][ring]);
      const rim = .52 + .22 * Math.sin(a + phase);
      colors.push(...(ring ? edge : core).toArray(), [.90, rim, 0][ring]);
      const j = i + 1 + (ring ? (ring-1)*n : 0), k = (i + 1) % n + 1 + (ring ? (ring-1)*n : 0);
      if (ring) indices.push(j, j+n, k+n, j, k+n, k);
      else indices.push(0, j, k);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new Float32BufferAttribute(colors, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function visibleInScene(node) {
  for (let m = node; m; m = m.parent) if (!m.visible) return false;
  return true;
}

// Re-sample three posed vertices rather than parenting a flat mark to a bone.
// This follows both rigid accessories and cloth blended across two joints.
export function createImpactMarks(scene, events, noInk) {
  const bound = events.filter(ev => ev.surface && impactStyle(ev.material).mark);
  if (!bound.length) return () => {};
  const geometry = new Map();
  const materials = new Map();
  const marks = bound.map((ev, i) => {
    const variant = (Math.round(ev.t * 997) + i * 7) % 10;
    const key = ev.material + "/" + variant;
    if (!geometry.has(key)) geometry.set(key, scuffGeometry(ev.material, variant));
    const source = ev.surface.mesh.material;
    const tint = new Color(0xffffff);
    if (source?.color && ev.material !== "glass") tint.lerp(source.color, .52);
    const tone = tint.getHex();
    if (!materials.has(tone)) materials.set(tone, new MeshLambertMaterial({
      color: tint, vertexColors: true, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    }));
    const mark = new Mesh(geometry.get(key), materials.get(tone));
    mark.renderOrder = 1 + i / bound.length;
    mark.name = "surface scuff";
    mark.visible = false;
    mark.scale.setScalar(impactStyle(ev.material).mark);
    mark.scale.y *= ({ metal: .24, wood: .35, skin: .52, glass: 1 })[ev.material] ?? .8 + .2 * Math.sin(ev.t * 13);
    scene.add(mark);
    noInk.push(mark);
    return { ev, mark };
  });
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  const x = new Vector3(), y = new Vector3(), normal = new Vector3(), frame = new Matrix4();
  const updated = new Set();
  return function apply(t) {
    updated.clear();
    for (const { ev, mark } of marks) {
      const { root, mesh, face, weights, flip } = ev.surface;
      ev.surface.point = null;
      mark.visible = t >= ev.impactT && visibleInScene(mesh);
      if (!mark.visible) continue;
      if (!updated.has(root)) {
        root.updateMatrixWorld(true);
        updated.add(root);
      }
      mesh.getVertexPosition(face.a, a).applyMatrix4(mesh.matrixWorld);
      mesh.getVertexPosition(face.b, b).applyMatrix4(mesh.matrixWorld);
      mesh.getVertexPosition(face.c, c).applyMatrix4(mesh.matrixWorld);
      x.subVectors(b, a).normalize();
      normal.crossVectors(x, y.subVectors(c, a));
      if (normal.lengthSq() < 1e-14) { mark.visible = false; continue; }
      normal.normalize();
      if (flip) normal.negate();
      y.crossVectors(normal, x);
      mark.quaternion.setFromRotationMatrix(frame.makeBasis(x, y, normal));
      mark.rotateZ(ev.t * 17);
      mark.position.copy(a).multiplyScalar(weights.x).addScaledVector(b, weights.y)
        .addScaledVector(c, weights.z).addScaledVector(normal, .0012);
      // A fast gesture can move the contact several pixels in one film frame.
      ev.surface.point = mark.position;
    }
  };
}
