import * as THREE from "../vendor/three.module.js";

// Five solids in one batch. Heads still use the shared hair / face / eye atlas.
// A half-angle at the elbow or knee puts the tip near the articulated wrist or foot.
export function createSilhouettes(scene, capacity, material) {
  const geo = new THREE.CylinderGeometry(.87, 1, 1, 6).translate(0, -.5, 0);
  const effect = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 10), 2);
  geo.setAttribute("aChar", effect.setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.InstancedMesh(geo, material, capacity * 5);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.setColorAt(0, new THREE.Color());
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  const M = new THREE.Matrix4(), axis = new THREE.Matrix4(), rot = new THREE.Euler();
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  let n = 0;
  function add(chest, pelvis, pose, shirt, pants, ev) {
    function part(parent, x, y, angles, bend, w, length, depth, color) {
      q.setFromEuler(rot.set(...angles));
      M.compose(p.set(x,y,0), q, s.set(1,1,1)).premultiply(parent);
      M.multiply(axis.makeRotationX(bend * .5)).scale(s.set(w,length * Math.cos(bend * .5),depth));
      mesh.setMatrixAt(n, M);
      mesh.setColorAt(n, color);
      effect.setXY(n++, ev.charAmt, ev.emberAmt);
    }
    part(chest, 0, .26, [0,0,0], 0, .175, .61, .133, shirt);
    part(chest, .15, .22, pose.shL, pose.elL, .049, .61, .049, shirt);
    part(chest, -.15, .22, pose.shR, pose.elR, .049, .61, .049, shirt);
    part(pelvis, .095, 0, pose.hipL, pose.kneeL, .064, .826, .065, pants);
    part(pelvis, -.095, 0, pose.hipR, pose.kneeR, .064, .826, .065, pants);
  }
  function end() {
    mesh.count = n;
    mesh.visible = n > 0;
    if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = effect.needsUpdate = true;
    n = 0;
  }
  return { add, end };
}
