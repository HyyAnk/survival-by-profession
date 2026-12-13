import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from "../vendor/three.module.js";
import { impactStyle } from "./impact-material.js";

// Uneven frayed edge and a dark centre. No sprite facing the camera.
function scuffGeometry(kind) {
  const positions = [0, 0, 0], colors = [], indices = [];
  const core = new Color(kind === "glass" ? 0xe4faff : 0x39353b);
  const edge = new Color(({ metal: 0xb9c5ca, skin: 0x656956, glass: 0x99d8ef, concrete: 0x88898a })[kind] ?? 0xb2a18b);
  core.toArray(colors, 0);
  const n = 16;
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n;
      const outline = kind === "glass" ? (i % 2 ? .052 : .78 + .22 * Math.cos(i * 5))
        : .77 + .18 * Math.sin(i * 17) + (i % 4 === 0 ? .36 : 0);
      const r = (ring ? 1 : .62) * outline;
      positions.push(Math.cos(a) * r, Math.sin(a) * r * .76, 0);
      colors.push(...(ring ? edge : core).toArray());
      const j = i + 1, k = (i + 1) % n + 1;
      if (ring) indices.push(j, j+n, k+n, j, k+n, k);
      else indices.push(0, j, k);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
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
  const mat = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .78, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const marks = bound.map(ev => {
    if (!geometry.has(ev.material)) geometry.set(ev.material, scuffGeometry(ev.material));
    const mark = new Mesh(geometry.get(ev.material), mat);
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
