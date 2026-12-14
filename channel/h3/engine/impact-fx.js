import { Group, MathUtils, Mesh, MeshBasicMaterial, OctahedronGeometry } from "../vendor/three.module.js";
import { screenScale } from "./impact-streak.js";

import { impactStyle } from "./impact-material.js";

// Pool by simultaneous contacts, not total shot count. Reset on every seek.
export function createImpactFx(scene, excludeFromOutline) {
  const geometry = new OctahedronGeometry(1);
  const pool = [];
  function makeBurst() {
    const group = new Group();
    group.name = "contact flecks";
    for (let i = 0; i < 6; i++) {
      const mat = new MeshBasicMaterial({ transparent: true, depthWrite: false });
      group.add(new Mesh(geometry, mat));
    }
    scene.add(group);
    excludeFromOutline.push(group);
    pool.push(group);
    return group;
  }

  return function draw(t, events, camera) {
    let used = 0;
    for (const [index, ev] of events.entries()) {
      const age = t - (ev.impactT ?? ev.t);
      const style = impactStyle(ev.material);
      if (!ev.target || age < 0 || age >= style.life) continue;
      const group = pool[used++] ?? makeBurst();
      group.userData.contactIndex = index;
      group.visible = true;
      group.position.copy(ev.surface?.point ?? ev.crowdPoint ?? ev.target);
      // Crossfade to the independently sampled release pose. No dependence
      // on the previous frame or on the order in which a worker seeks.
      group.position.lerp(ev.release ?? ev.target, MathUtils.smoothstep(age, .021, .044));
      const scale = screenScale(camera, group.position);
      const k = age / style.life;
      group.children.forEach((m, i) => {
        m.visible = i < style.count;
        if (!m.visible) return;
        const a = i * 2.4 + ev.t * 31;
        const r = (.045 + .013 * i) * (.08 + .92 * k) * style.spread;
        const dt = Math.max(0, age - .021);
        m.position.set(Math.cos(a) * r, Math.sin(a) * r * .62 + .46 * dt - 4.9 * dt * dt, Math.cos(a * 3) * r);
        if (ev.material === "dirt") m.position.y = Math.abs(m.position.y) + .045 * k;
        m.rotation.set(a + k * 3, a * 2, a + k * 4);
        m.scale.set(style.width, style.length, style.width * .8).multiplyScalar(scale * (1 - .55 * k) * (1 + .16 * (i % 3)));
        m.material.color.setHex(style.colors[i % 2]);
        const tint = ev.surface?.mesh.material?.color;
        if (ev.material === "cloth" && tint) m.material.color.lerp(tint, .43);
        m.material.opacity = .9 * MathUtils.smoothstep(k, 0, .09) * (1 - MathUtils.smoothstep(k, .3, 1));
      });
    }
    for (; used < pool.length; used++) pool[used].visible = false;
  };
}
