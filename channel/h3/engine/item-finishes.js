import * as THREE from "../vendor/three.module.js";

// The kit's rigid cuff is narrower than a Rig D sleeve. Replace only its
// two rear loops on this instance with flexible webbing around arm_l.
// The two halves close behind the sleeve after the arm reaches the pad.
export function fitShieldCuff(group, [cx, cy, cz]) {
  const width = 0.054;
  for (const mesh of group.children) {
    if (!mesh.isMesh) continue;
    const geo = mesh.geometry, p = geo.attributes.position;
    const rear = i => Math.abs(p.getX(i) - cx) < 0.036 && Math.abs(p.getY(i) - cy) < 0.052 && p.getZ(i) < cz - 0.003;
    const keep = [];
    for (let i = 0; i < p.count; i += 3) {
      if (!rear(i) && !rear(i+1) && !rear(i+2)) keep.push(i, i+1, i+2);
    }
    if (keep.length !== p.count) geo.setIndex(keep);
  }
  const steps = 10, geo = new THREE.BufferGeometry();
  const points = new THREE.BufferAttribute(new Float32Array((steps + 1) * 12), 3);
  const indices = [];
  for (let half = 0; half < 2; half++) {
    for (let j = 0; j < steps; j++) {
      const i = 2 * (half * (steps + 1) + j);
      indices.push(i, i+1, i+2, i+2, i+1, i+3);
    }
  }
  geo.setIndex(indices);
  geo.setAttribute("position", points);
  const band = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color:0x252b30, side: THREE.DoubleSide}));
  band.name = "arm_l_webbing";
  group.add(band);
  let last;
  function fit(amount) {
    if (last === amount) return;
    last = amount;
    let index = 0;
    for (const sign of [-1, 1]) {
      for (let j = 0; j <= steps; j++) {
        const a = -0.65 + (0.03 + amount * 2.21) * j / steps;
        const y = cy + sign * 0.051 * Math.cos(a), z = cz - 0.031 - 0.054 * Math.sin(a);
        points.setXYZ(index++, cx - width / 2, y, z);
        points.setXYZ(index++, cx + width / 2, y, z);
      }
    }
    points.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  }
  fit(0);
  return fit;
}

// Short fabric loops bridge the air gap between the back mount and the coat
// or pack. Their free ends fold against the panel before it leaves the back.
export function shieldLoops(group, [cx]) {
  const material = new THREE.MeshStandardMaterial({ color: 0x333a40, roughness: 0.93 });
  const loops = new THREE.Group();
  loops.name = "back_webbing";
  loops.position.set(cx, 0, 0.04);
  group.add(loops);
  for (const x of [-0.13, 0.13]) {
    const path = [[0.17, 0], [0.235, -0.76], [0.235, -1], [0.195, -1], [-0.055, -0.92], [-0.115, 0]];
    for (let i = 1; i < path.length; i++) {
      const [a,b] = path[i-1], [c,d] = path[i];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.032, Math.hypot(c-a,d-b), 0.012), material);
      mesh.rotation.x = Math.atan2(d-b,c-a);
      mesh.position.set(x,(a+c)/2,(b+d)/2);
      loops.add(mesh);
    }
  }
  loops.visible = false;
  return (amount, depth) => {
    loops.visible = amount > 0;
    loops.scale.z = Math.max(0.001, amount * depth);
  };
}
