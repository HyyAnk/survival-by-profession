import * as T from '../../vendor/three.module.js';
import { pierFrame } from './parts.js';
import { fleet } from './hulls.js';

export function harborState(disaster) {
  const abandoned = disaster?.day >= 2;
  return {
    abandoned,
    lights: disaster?.blackout === true ? 0 : disaster?.blackout === 'partial' ? 0.35 : 1,
    aging: abandoned && disaster.aging ? disaster.decay : 0,
  };
}

export function markerLights(docks, boats, palette, state, layout) {
  if (!state.lights) return () => {};
  const marks = [];
  const add = (parent, x, y, z, w, h, d, slot) =>
    marks.push({ parent, slot, transform: new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z) });
  for (const p of layout.piers) {
    const { point, half, length } = pierFrame(p);
    const deck = docks.group.children.find((g) => g.position.x === p.root[0])?.position.y;
    if (deck == null) continue;
    for (const s of [-1, 1])
      for (let x = 12; x < length; x += 28) {
        const [u, v] = point(x, s * (half - 0.34));
        add(null, u, deck + 0.29, v, 0.83, 0.34, 0.83, 'lamp_glow');
      }
  }
  const cranes = docks.colliders.filter((c) => c.model === 'crane');
  for (let i = 0; i < cranes.length; i += 4) {
    const [a, b, c, d] = cranes.slice(i, i + 4);
    const at = (t, k) => (a.center[k] + c.center[k]) * 0.5 * (1 - t) + (b.center[k] + d.center[k]) * 0.5 * t;
    add(null, at(0.77, 0), a.y0 + 66, at(0.77, 1), 1.65, 1.1, 1.65, 'tail');
    for (const t of [0.1, 0.9, 1.7, 2.3, 3.29])
      add(null, at(t, 0), a.y0 + 37, at(t, 1), 2.3, 0.85, 2.3, 'lamp_glow');
  }
  for (const c of docks.colliders) {
    if (c.model !== 'mast') continue;
    const [x, z] = c.center;
    add(null, x, c.y0 + c.h - 0.3, z, 3.15, 0.65, 1.55, 'lamp_glow');
  }
  for (const b of boats) {
    const [l, w, h] = fleet[b.type];
    if (l < 6 || state.abandoned) continue;
    const size = Math.min(0.85, 0.16 + l * 0.007);
    for (const side of [-1, 1]) {
      add(b.model, 0.2 * l, h + 0.3, side * w * 0.495, size, size, size, side < 0 ? 'tail' : 'leaf_c');
      if (['cruise', 'ferry', 'excursion'].includes(b.type)) {
        const step = b.type === 'cruise' ? 3.15 : 2.45;
        for (let i = 0; i < (b.type === 'cruise' ? 8 : 2); i++)
          for (let j = -4; j <= 3; j++)
            add(
              b.model,
              j * l * 0.073,
              h + (i + 0.59) * step,
              side * ((w * (0.88 - 0.014 * i)) / 2 + 0.13),
              l * 0.038,
              0.52,
              0.15,
              'lamp_glow',
            );
      }
    }
    add(b.model, -l * 0.46, h + 0.45, 0, size, size, size, 'line');
  }
  const count = marks.length;
  if (!count) return () => {};
  const mat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), mat, count);
  mesh.name = 'harbor lights';
  mesh.frustumCulled = false;
  mesh.visible = false;
  marks.forEach(({ slot }, i) => mesh.setColorAt(i, new T.Color(palette[slot])));
  docks.group.add(mesh);
  const scratch = new T.Matrix4();
  return (night) => {
    mat.opacity = state.lights * night;
    mesh.visible = mat.opacity > 0.015;
    if (!mesh.visible) return;
    for (let i = 0; i < count; i++) {
      const { parent, transform } = marks[i];
      mesh.setMatrixAt(
        i,
        !parent
          ? transform
          : parent.visible
            ? scratch.multiplyMatrices(parent.matrix, transform)
            : scratch.makeScale(0, 0, 0),
      );
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
