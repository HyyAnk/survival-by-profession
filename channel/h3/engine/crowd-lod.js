import { createCrowdVisibility } from "./crowd-visibility.js";

// Screen height uses a standing envelope, so a crouch or a fall cannot change tiers.
export function projectedHeight(camera, pixels, ev, scale) {
  const e = camera.matrixWorldInverse.elements;
  const depth = -(e[2] * ev.x + e[6] * ((ev.y || 0) + .91 * scale) + e[10] * ev.z + e[14]);
  const focal = pixels * camera.projectionMatrix.elements[5] * .5;
  return 1.82 * scale * focal / (camera.isOrthographicCamera ? 1 : Math.max(camera.near, depth));
}

// Only sort the candidates for the small full-rig pool. Stable index ties are seek-safe.
export function createCrowdLod(sim, maxZ, maxL) {
  const tiers = new Uint8Array(sim.count);
  const size = new Float64Array(sim.count);
  const near = [];
  const stats = { tiny: 0, culled: 0 };
  const visibility = createCrowdVisibility();
  function select(evals, pos, camera, pixels, views) {
    camera?.updateMatrixWorld();
    visibility.begin(camera, views);
    near.length = stats.tiny = stats.culled = 0;
    for (let i = 0; i < sim.count; i++) {
      const ev = evals[i], m = sim.members[i];
      tiers[i] = 4;
      if (!ev.visible) continue;
      const spec = m.crowdSpec ?? sim.specs[0] ?? {};
      const d = pos ? Math.hypot(ev.x - pos.x, (ev.y || 0) - pos.y, ev.z - pos.z) : 0;
      if (d > (spec.lodDist?.[1] ?? 80) || (spec.frustumCull !== false && visibility.outside(ev,m.height))) { stats.culled++; continue; }
      const screen = camera && pixels > 0 && spec.screenLod !== false;
      // Spread transitions over a narrow band without frame-history hysteresis.
      const stagger = 1 + ((m.seed ?? .5) - .5) * .12;
      const h = screen ? projectedHeight(camera, pixels, ev, m.height) * stagger : 0;
      size[i] = screen ? h : -d;
      const mid = d <= (spec.midDist ?? (screen ? Infinity : 40));
      tiers[i] = mid && (!screen || h >= 100) && spec.midDist !== 0 ? 1 : screen && h < 40 ? 3 : 2;
      if (m.actorLook || (screen ? h > 250 : pos && d <= (spec.lodDist?.[0] ?? 8))) near.push(i);
    }
    near.sort((a,b) => size[b] - size[a] || a - b);
    let z = 0, l = 0, n = 0;
    for (const i of near) {
      const m = sim.members[i];
      if (!m.actorLook && (m.living ? l++ >= maxL : z++ >= maxZ)) continue;
      tiers[i] = 0;
      near[n++] = i;
    }
    near.length = n;
  }
  return { tiers, near, stats, select, size };
}
