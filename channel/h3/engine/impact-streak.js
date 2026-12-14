import { CylinderGeometry, Float32BufferAttribute, MathUtils, Mesh, MeshBasicMaterial, Vector3 } from "../vendor/three.module.js";

// Approximate angular size, with a small compensation for wide shots.
export function screenScale(camera, point) {
  if (!camera) return 1;
  const width = camera.position.distanceTo(point) * Math.tan(camera.fov * Math.PI / 360);
  return MathUtils.clamp(.76 + width * .13, .78, 1.65);
}

export function createStreaks(scene, noInk) {
  const geo = new CylinderGeometry(.009, .009, 1, 8, 12, true);
  const pos = geo.attributes.position, colors = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getY(i) + .5;
    const width = .18 + .82 * Math.sin(Math.PI * u) ** .6;
    pos.setX(i, pos.getX(i) * width);
    pos.setZ(i, pos.getZ(i) * width);
    colors.push(1, .89, .6, Math.sin(Math.PI * u) ** 1.3);
  }
  geo.setAttribute("color", new Float32BufferAttribute(colors, 4));
  const pool = [], axis = new Vector3(0, 1, 0), dir = new Vector3();
  function allocate() {
    const mesh = new Mesh(geo, new MeshBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false }));
    mesh.name = "contact streak";
    scene.add(mesh);
    noInk.push(mesh);
    pool.push(mesh);
    return mesh;
  }
  return (t, events, fallback, camera) => {
    let used = 0;
    for (const [index, ev] of events.entries()) {
      const start = ev.muzzle ?? fallback, end = ev.surface?.point ?? ev.crowdPoint ?? ev.target;
      const age = t - ev.t, impact = (ev.impactT ?? ev.t) - ev.t;
      if (!start || !end || age < 0 || age >= impact + .038) continue;
      const len = dir.subVectors(end, start).length();
      if (len < .001) continue;
      const mesh = pool[used++] ?? allocate();
      mesh.userData.contactIndex = index;
      const tip = impact > 0 ? Math.min(1, age / impact) : 1;
      const fade = MathUtils.smoothstep(age - impact, 0, .038);
      const scale = screenScale(camera, end);
      const span = Math.min(tip, .24, (.27 + .035 * Math.sin(ev.t * 73)) / len) * (1 - .5 * fade);
      mesh.position.copy(start).addScaledVector(dir, tip - span / 2);
      mesh.scale.set(.43 * scale, len * span, .43 * scale);
      mesh.quaternion.setFromUnitVectors(axis, dir.normalize());
      mesh.material.opacity = .84 * (1 - fade);
      mesh.visible = true;
    }
    for (; used < pool.length; used++) pool[used].visible = false;
  };
}
