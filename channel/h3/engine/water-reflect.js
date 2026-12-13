// Water reflections (W6, 2026-12-10; docs/world-ground.md "Water reflections"): the city, the bridges, the hills and the
// sky mirrored in the near water — soft, low-res and smeared up and down by the waves (the channel's painted look, not a
// glass mirror); lit windows and lamps at night become the long vertical streaks of an anime harbour.
//
//   const R = createWaterReflect({ levelAt })   // levelAt(cameraWorldPos, forwardWorld) → the water level (world y) to mirror
//   waterMaterial({ ..., reflect: R })           // that material samples R's texture (water.js, #define SBP_REFLECT)
//   R.hook(mesh)                                 // a near water mesh: drawing it renders the reflection first (once a frame)
//
// The reflection is rendered the way three's Reflector does it (a mirrored camera with an oblique near plane at the
// water), from the onBeforeRender of whichever hooked water mesh the frame draws first — so any render loop works (H3
// director, world viewer) and nothing is drawn when no near water is in view. Not drawn into it: the water itself,
// shadows (the shadow map of the main pass is reused), passes with an override material (the ink composer's masks).
// Seekable: depends only on the scene at the frame being drawn.
import * as THREE from "../vendor/three.module.js";

// left out of the reflection (cost, 2026-12-10: the reflection pass drew ~2.2 k calls / 1.4 M triangles in KES): flat
// ground detail no one reads in a soft low-res mirror, street furniture, the countryside trees / rocks (NOT the far city
// LOD: leaving it out lost a whole bank of towers in ALD); anything with userData.noReflect
const SKIP = /^(ground:(streets|kerb|marks|landTrees|landRocks)|street:)/;
let activeReflect = false; // prevents nested reflection passes (e.g. street puddles triggering sea reflector)
export function createWaterReflect({ levelAt = () => 0, scale = 1 / 3, amount = 1, skip = SKIP } = {}) {
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const uniforms = {
    uRefl: { value: rt.texture }, uReflMat: { value: new THREE.Matrix4() }, uReflOn: { value: 0 },
    uReflPx: { value: new THREE.Vector2(1 / 640, 1 / 360) }, uReflAmt: { value: amount }, uReflY: { value: 0 },
  };
  const meshes = [], vcam = new THREE.PerspectiveCamera(), size = new THREE.Vector2();
  const camPos = new THREE.Vector3(), fwd = new THREE.Vector3(), rot = new THREE.Matrix4(), look = new THREE.Vector3();
  const pPos = new THREE.Vector3(), N = new THREE.Vector3(0, 1, 0), view = new THREE.Vector3(), target = new THREE.Vector3();
  const plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  let lastFrame = -1, busy = false, enabled = true, drawn = 0;

  function render(renderer, scene, camera) {
    camPos.setFromMatrixPosition(camera.matrixWorld);
    rot.extractRotation(camera.matrixWorld);
    fwd.set(0, 0, -1).applyMatrix4(rot);
    const level = levelAt(camPos, fwd);
    if (level == null || camPos.y <= level + 0.05) { uniforms.uReflOn.value = 0; return; }   // under / at the water: none
    pPos.set(camPos.x, level, camPos.z); uniforms.uReflY.value = level;
    // the mirrored camera (three Reflector)
    view.subVectors(pPos, camPos).reflect(N).negate().add(pPos);
    look.copy(fwd).add(camPos);
    target.subVectors(pPos, look).reflect(N).negate().add(pPos);
    vcam.position.copy(view);
    vcam.up.set(0, 1, 0).applyMatrix4(rot).reflect(N);
    vcam.lookAt(target);
    vcam.near = camera.near; vcam.far = camera.far;
    vcam.updateMatrixWorld();
    vcam.projectionMatrix.copy(camera.projectionMatrix);
    uniforms.uReflMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    // oblique near plane: nothing under the water is drawn into the reflection
    plane.setFromNormalAndCoplanarPoint(N, pPos).applyMatrix4(vcam.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const P = vcam.projectionMatrix.elements;
    q.x = (Math.sign(clip.x) + P[8]) / P[0]; q.y = (Math.sign(clip.y) + P[9]) / P[5]; q.z = -1; q.w = (1 + P[10]) / P[14];
    clip.multiplyScalar(2 / clip.dot(q));
    P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1 - 0.003; P[14] = clip.w;
    vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();
    vcam.layers.mask = camera.layers.mask;

    renderer.getDrawingBufferSize(size);
    const w = Math.max(64, Math.round(size.x * scale)), h = Math.max(64, Math.round(size.y * scale));
    if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); uniforms.uReflPx.value.set(1 / w, 1 / h); }

    const prevRT = renderer.getRenderTarget(), prevAuto = renderer.autoClear, prevShadow = renderer.shadowMap.autoUpdate, prevXr = renderer.xr.enabled;
    const vis = meshes.map((m) => m.visible), off = [];
    for (const m of meshes) m.visible = false;
    const shouldSkip = typeof skip === "function"
      ? (o) => !!(o.userData.noReflect || skip(o))
      : (o) => !!(o.userData.noReflect || (o.name && skip.test(o.name)));
    scene.traverseVisible((o) => { if (o !== scene && shouldSkip(o)) off.push(o); });
    for (const o of off) o.visible = false;
    renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true;
    renderer.setRenderTarget(rt); renderer.clear();
    uniforms.uReflOn.value = 0; // never sample rt while rt itself is the active render target
    activeReflect = true;
    try { renderer.render(scene, vcam); } finally { activeReflect = false; }
    renderer.setRenderTarget(prevRT);
    renderer.autoClear = prevAuto; renderer.shadowMap.autoUpdate = prevShadow; renderer.xr.enabled = prevXr;
    meshes.forEach((m, i) => { m.visible = vis[i]; });
    for (const o of off) o.visible = true;
    if (camera.viewport !== undefined) renderer.state.viewport(camera.viewport);
    uniforms.uReflOn.value = 1; drawn++;
  }

  function update(renderer, scene, camera) {
    if (busy || activeReflect || !enabled || !renderer?.render || scene.overrideMaterial || !camera?.isPerspectiveCamera) return;
    if (renderer.getRenderTarget() === rt || renderer.info.render.frame === lastFrame) return;
    busy = true;
    try { render(renderer, scene, camera); } finally { busy = false; }
    lastFrame = renderer.info.render.frame;
  }

  function hook(mesh) {
    meshes.push(mesh);
    const prev = mesh.onBeforeRender;
    mesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
      prev?.call(this, renderer, scene, camera, geometry, material, group);
      update(renderer, scene, camera);
    };
    return mesh;
  }

  return {
    uniforms, hook, update, meshes,
    set enabled(v) { enabled = !!v; if (!enabled) uniforms.uReflOn.value = 0; }, get enabled() { return enabled; },
    get drawn() { return drawn; },
    dispose() { rt.dispose(); },
  };
}
