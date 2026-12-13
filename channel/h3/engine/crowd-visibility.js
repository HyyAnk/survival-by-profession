import { Frustum, Matrix4, Vector3 } from "../vendor/three.module.js";

// Reject a member only if neither the body/contact patch nor any shadow ray
// can enter the camera. Unknown secondary views and local shadow lights fail open.
export function createCrowdVisibility() {
  const frustum = new Frustum(), vp = new Matrix4();
  const center = new Vector3(), source = new Vector3();
  const rays = [];
  let enabled = false, n = 0;
  function begin(camera, {secondaryView = false, lights = []} = {}) {
    enabled = !!camera && !secondaryView;
    if (!enabled) return;
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    n = 0;
    for (const light of lights) {
      if (!light.castShadow || !light.visible || !light.intensity) continue;
      if (!light.isDirectionalLight) { enabled = false; return; }
      const ray = rays[n++] ??= new Vector3();
      light.target.getWorldPosition(ray).sub(light.getWorldPosition(source)).normalize();
    }
  }
  function outside(ev, scale) {
    if (!enabled) return false;
    // Include raised hands, a prone body, shoes, and the contact shader's margin.
    center.set(ev.x,(ev.y || 0) + .82 * scale,ev.z);
    const radius = 1.9 * scale + .9;
    if (!frustum.planes.some(p => p.distanceToPoint(center) < -radius)) return false;
    for (let i=0; i<n; i++) {
      // Intersect the ray with all six half spaces expanded by the body radius.
      let enter = 0, exit = Infinity;
      for (const p of frustum.planes) {
        const d = p.distanceToPoint(center) + radius;
        const v = p.normal.dot(rays[i]);
        if (v > 0) enter = Math.max(enter,-d/v);
        else if (v < 0) exit = Math.min(exit,-d/v);
        else if (d < 0) { exit = -1; break; }
      }
      if (enter <= exit) return false;
    }
    return true;
  }
  return { begin, outside };
}
