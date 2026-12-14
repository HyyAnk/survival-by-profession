import test from 'node:test';
import assert from 'node:assert/strict';
import { MeshBasicMaterial } from '../../../channel/h3/vendor/three.module.js';
import { read } from '../draft/publish.mjs';
import { buildDocks } from '../../../channel/h3/engine/maritime/docks.js';
import { pierFrame } from '../../../channel/h3/engine/maritime/parts.js';
import { createRequire } from 'node:module';
const palette = createRequire(import.meta.url)('../../../channel/atlas/kit/palette.json').slots;
test('Saltmere crane rows, cargo stacks and central vehicle corridor', () => {
  const layout = read('layout', 'SLT_seaport_w38');
  const docks = buildDocks(
    layout,
    { piers: layout.piers.map((p) => ({ ...p, topY: 1.86 })) },
    new MeshBasicMaterial(),
    palette,
  );
  assert.ok(docks.stats.containers > 500 && docks.stats.cranes >= 8);
  for (const model of ['shuttle', 'canopy', 'fence', 'crane']) {
    assert.ok(
      docks.colliders.some((c) => c.model === model),
      model,
    );
  }
  for (const p of layout.piers) {
    const { angle, half, length } = pierFrame(p);
    for (const b of docks.colliders.filter((c) => c.id.startsWith('dock:' + p.id + ':'))) {
      const dx = b.center[0] - p.root[0],
        dz = b.center[1] - p.root[1];
      const x = dx * Math.cos(angle) - dz * Math.sin(angle),
        z = dx * Math.sin(angle) + dz * Math.cos(angle);
      assert.ok(x >= b.half[0] && x + b.half[0] <= length && Math.abs(z) + b.half[1] <= half, b.id);
      assert.ok(Math.abs(z) - b.half[1] > 5.8, b.id);
    }
  }
  docks.group.traverse((m) => {
    if (m.isInstancedMesh) assert.ok(m.instanceMatrix.array.every(Number.isFinite));
  });
});
