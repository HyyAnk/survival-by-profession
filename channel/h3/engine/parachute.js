// Skeleton-mounted equipment and wind-deformed cloth. World axes are Y up, local Z forward.
import * as T from "../vendor/three.module.js";
import { descentAt } from "./motion-descent.js";
import { evalTrack, worldJoints } from "./motion-track.js";
import { smooth01 } from "./motion.js";

const V = T.Vector3;
const up = new V(0, 1, 0);

function harness(root) {
  const carrier = new T.Group();
  root.add(carrier);
  function block(size, pos, color, lean = 0) {
    const m = new T.Mesh(new T.BoxGeometry(...size), new T.MeshStandardMaterial({ color, roughness: 0.92 }));
    m.position.set(...pos);
    m.rotation.z = lean;
    m.castShadow = true;
    carrier.add(m);
  }
  block([0.36, 0.46, 0.18], [0, -0.01, -0.19], 0x233442);
  block([0.3, 0.24, 0.06], [0, 0.015, -0.29], 0xc86737);
  block([0.4, 0.06, 0.3], [0, -0.18, 0], 0x243342);
  for (const s of [-1, 1]) {
    block([0.049, 0.43, 0.045], [s * 0.117, 0, 0.143], 0x263241, -s * 0.21);
    block([0.054, 0.045, 0.049], [s * 0.117, 0.01, 0.148], 0xffb457);
    block([0.058, 0.06, 0.3], [s * 0.16, 0.19, 0], 0x263241);
  }
  return carrier;
}

function sail(round) {
  const geo = new T.BufferGeometry(), pts = [], colors = [], index = [];
  const cols = round ? 48 : 36, rows = 10;
  for (let i = 0; i <= cols; i++) {
    const u = i / cols, x = 2 * u - 1, a = 2 * Math.PI * u;
    const color = new T.Color([0xea5726, 0xffb34e, 0xfff0ce, 0x187778][Math.floor(u * (round ? 16 : 9)) % 4]);
    for (let j = 0; j <= rows; j++) {
      const v = j / rows, r = 2.39 * Math.sin(1.39 * v + 0.12);
      const rib = 0.11 * Math.abs(Math.sin(Math.PI * u * (round ? 16 : 9)));
      pts.push(round ? new V(r * Math.cos(a), 1.76 * Math.cos(1.39 * v + 0.12) + rib, r * Math.sin(a))
        : new V(2.95 * x, 0.98 - 1.18 * x * x + 0.38 * Math.sin(v * Math.PI) + rib, 2.32 * (v - 0.5)));
      colors.push(...color.toArray());
      if (i && j) {
        const k = pts.length - 1, l = k - rows - 1;
        index.push(l - 1, k - 1, k, l - 1, k, l);
      }
    }
  }
  geo.setIndex(index);
  geo.setAttribute("position", new T.BufferAttribute(new Float32Array(pts.length * 3), 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.94 }));
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  const anchors = round ? Array.from({ length: 12 }, (_, i) => i * 4 * (rows + 1) + rows)
    : [0, 8, 16, 20, 28, 36].flatMap(i => [i * (rows + 1), i * (rows + 1) + rows]);
  return { pts, mesh, anchors };
}

function equip(scene, track, p, figure) {
  const root = new T.Group(), carrier = harness(root);
  root.name = "H3 parachute " + track.id;
  const { mesh, anchors, pts } = sail(p.shape === "round");
  const cloth = mesh.geometry.attributes.position;
  const cords = new T.BufferGeometry();
  const xyz = new T.BufferAttribute(new Float32Array(anchors.length * 12), 3);
  cords.setAttribute("position", xyz);
  const lines = new T.LineSegments(cords, new T.LineBasicMaterial({ color: 0x273c44 }));
  lines.frustumCulled = false;
  root.add(mesh, lines);
  scene.add(root);
  const sc = track.dims.scale, ground = p.ground ?? 0;
  const [windX, windZ] = p.wind ?? [0.24, 0.08];
  const jointAt = t => worldJoints(track, evalTrack(track, t));
  const touchdown = p.land < track.duration ? jointAt(p.land) : null;
  const landed = touchdown?.pelvisP;
  const groundYaw = new T.Quaternion().setFromAxisAngle(up, touchdown?._yaw ?? 0);
  const groundPoint = (x, y, z) => new V(x, y, z).applyQuaternion(groundYaw)
    .add(new V(landed.x, ground, landed.z));
  const packRest = landed && groundPoint(0, 0.24 * sc, -0.65 * sc);
  const sailRest = landed && groundPoint(0.46 * sc, 0.12 * sc, -2.74 * sc);
  const yaw = new T.Quaternion(), v = new V(), world = new V(), mid = new V();
  return t => {
    root.visible = figure.root.visible;
    if (!root.visible) return;
    const J = jointAt(t), { inflate: f, collapse: c } = descentAt(p, t);
    yaw.setFromAxisAngle(up, J._yaw);
    carrier.position.copy(J.chestP);
    carrier.quaternion.copy(yaw).multiply(J._F.chestQ);
    carrier.scale.setScalar(sc);
    const off = smooth01((t - (p.release ?? p.land + 1.18)) / 0.9);
    if (off && landed) {
      carrier.position.lerp(packRest, off);
      carrier.quaternion.slerp(groundYaw, off);
    }
    mesh.visible = lines.visible = f > 0;
    if (!mesh.visible) return;
    const center = J.shLP.clone().lerp(J.shRP, 0.5);
    world.copy(center).addScaledVector(up, sc * (0.26 + 2.91 * f));
    const gust = 0.71 + 0.29 * Math.sin(1.67 * t);
    world.x += sc * f * (windX * gust + 0.12 * Math.sin(1.67 * t));
    world.z += sc * f * windZ * gust;
    if (landed) {
      world.lerp(sailRest, c);
      yaw.slerp(groundYaw, c);
    }
    for (let i = 0; i < pts.length; i++) {
      const q = pts[i], wave = Math.sin(q.x * 4 + q.z * 2 + t * 5);
      v.set(q.x * (0.04 + f * 0.96), q.y * (1 - 0.93 * c) + 0.055 * wave + 0.07 * c,
        q.z * (0.06 + 0.94 * f) + 0.15 * c * wave);
      v.y *= 0.06 + 0.94 * f;
      v.multiplyScalar(sc).applyQuaternion(yaw).add(world);
      cloth.setXYZ(i, v.x, Math.max(ground + 0.025, v.y), v.z);
    }
    cloth.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    for (const [i, k] of anchors.entries()) {
      const a = pts[k].x > 0 ? J.shLP : J.shRP;
      v.fromBufferAttribute(cloth, k);
      mid.copy(a).lerp(v, 0.5);
      mid.y = Math.max(ground + 0.03, mid.y - c * 0.87);
      [a, mid, mid, v].forEach((b, j) => xyz.setXYZ(i * 4 + j, b.x, b.y, b.z));
    }
    xyz.needsUpdate = true;
    lines.visible = off < 0.55;
  };
}

export function createParachutes(scene, tracks, figures) {
  const updates = [];
  for (const [id, track] of tracks) if (track.spec.parachute) {
    updates.push(equip(scene, track, track.spec.parachute, figures.get(id)));
  }
  return t => { for (const update of updates) update(t); };
}
