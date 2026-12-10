// Props for everyday acting (moves roadmap wave 3 row 30, 2026-12-10): world prefabs registered by prefabs.js.
//   prop_box  { type, pos: [x, y, z] (y = its base), size: [w, h, d], yaw, color, path, showAt, hideAt, id }
//     A cardboard box / crate. `path: [[t, x, y, z, yaw], …]` (y = its CENTRE) moves it over time — a box that is
//     picked up, carried and put down, or a crate that is pushed / hauled: the stage bakes the path from the actor's
//     hands (pure function of t, linear between samples; before the first sample it stands at `pos`, after the last it
//     stays at the last). Clips: clips/acting2.js `pick_box` / `carry_box` / `put_box` / `push_heavy` / `pull_heavy`.
// Doors use the existing `hinged_door` prefab (prefabs.js) with `openAnim` — the door clips carry the swing to match.
import * as THREE from "../vendor/three.module.js";

const hex = (c, d) => (c == null ? d : typeof c === "string" ? parseInt(c.replace("#", ""), 16) : c);

function pathAt(path, t) {
  if (t <= path[0][0]) return path[0];
  const n = path.length;
  if (t >= path[n - 1][0]) return path[n - 1];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (path[m][0] <= t) lo = m;
    else hi = m;
  }
  const a = path[lo], b = path[hi], k = (t - a[0]) / (b[0] - a[0]);
  let dy = b[4] - a[4];
  dy -= 2 * Math.PI * Math.round(dy / (2 * Math.PI));
  return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k, a[4] + dy * k];
}

export const ACTING_PREFABS = {
  prop_box(ctx, sp) {
    const [w, h, d] = sp.size || [0.37, 0.27, 0.29];
    const g = new THREE.Group();
    const card = ctx.toonMat({ color: hex(sp.color, 0xa7794a) });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), card);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    // the seam of the flaps on top (a darker strip, a little above the lid: never coplanar)
    const seam = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, 0.004, d * 1.002), ctx.toonMat({ color: hex(sp.seamColor, 0x7d5632) }));
    seam.position.y = h / 2 + 0.002;
    g.add(seam);
    const [x, y, z] = sp.pos || [0, 0, 0];
    g.position.set(x, y + h / 2, z);
    g.rotation.y = sp.yaw ?? 0;
    ctx.scene.add(g);
    if (!sp.path || !sp.path.length) return { group: g };
    const path = sp.path.slice().sort((a, b) => a[0] - b[0]);
    const update = (t) => {
      if (t < path[0][0]) {
        g.position.set(x, y + h / 2, z);
        g.rotation.y = sp.yaw ?? 0;
        return;
      }
      const p = pathAt(path, t);
      g.position.set(p[1], p[2], p[3]);
      g.rotation.y = p[4];
    };
    return { group: g, update };
  },
};
