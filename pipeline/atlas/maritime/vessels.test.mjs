import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, MeshBasicMaterial } from '../../../channel/h3/vendor/three.module.js';
import { fleet } from '../../../channel/h3/engine/maritime/hulls.js';
import { vessel } from '../../../channel/h3/engine/maritime/vessels.js';
import { createRequire } from 'node:module';
const palette = createRequire(import.meta.url)('../../../channel/atlas/kit/palette.json').slots;
const material = new MeshBasicMaterial(),
  kit = { palette, material, colour: material, sail: material };
for (const [type, [l, b, h, , draft]] of Object.entries(fleet))
  test(type + ' geometry at waterline', () => {
    const craft = vessel(type, kit),
      bounds = new Box3().setFromObject(craft);
    assert.ok(Math.abs(bounds.min.y + draft) < 0.001 && bounds.max.y > h);
    assert.ok(bounds.max.x - bounds.min.x <= l * 1.02);
    assert.ok(bounds.max.z - bounds.min.z <= b * 1.12);
    craft.traverse((m) => {
      if (m.isMesh) {
        for (const a of Object.values(m.geometry.attributes)) assert.ok(a.array.every(Number.isFinite));
        if (m.isInstancedMesh) assert.ok(m.instanceMatrix.array.every(Number.isFinite));
      }
    });
  });
test('unsupported type', () => assert.throws(() => vessel('unknown', kit), RangeError));
