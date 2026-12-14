import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { BUILD_DIR } from '../lib.mjs';
import { selectAreas } from './publish.mjs';
import { current, layoutFile, assetFile, checkLayoutOutput } from './catalogue.mjs';

const sha256 = 'b'.repeat(64);
const region = [{ name: 'BEL_oldharbor_w21', sha256 }];
const waterfront = [{ name: 'BEL_oldharbor_w47', sha256, base: region[0].name }];
test('Only a declared successor can replace an area', () => {
  const map = selectAreas({ region, waterfront });
  assert.equal(map.size, 1);
  assert.equal(map.get('BEL_oldharbor').name, waterfront[0].name);
  assert.throws(() => selectAreas({ region, junction: waterfront }), /overlap/);
  assert.throws(() => selectAreas({ region, waterfront: [{ ...waterfront[0], base: 'BEL_oldharbor_w5' }] }), /overlap/);
  assert.throws(() => selectAreas({ waterfront }), /overlap/);
});

test('Release changes invalidate aliases together, missing snapshots never select old files', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-current-'));
  t.after(() => fs.rmSync(dir, { force: true, recursive: true }));
  assert.throws(() => current(dir), /downtown-build/);
  const write = (id, layouts) =>
    fs.writeFileSync(path.join(dir, 'current.json'), JSON.stringify({ id: id.repeat(64), layouts, schema: 1 }));
  const old = { base: 'BEL_oldharbor', name: region[0].name };
  write('a', [old]);
  const first = current(dir);
  assert.throws(() => checkLayoutOutput('BEL_oldharbor_w5', dir), /Managed/);
  assert.throws(() => checkLayoutOutput('BEL_oldharbor', dir), /Managed/);
  assert.doesNotThrow(() => checkLayoutOutput('BEL_new_cut', dir));
  write('b', [{ ...old, name: waterfront[0].name }]);
  const next = current(dir);
  assert.notEqual(first.dir, next.dir);
  assert.equal(first.resolve(old.base).name, old.name);
  for (const name of [old.base, old.name, old.base + '_w5', waterfront[0].name]) {
    assert.equal(layoutFile(name, next), path.join(next.dir, 'layout', 'BEL_oldharbor_w47.json'));
    for (const sub of ['far', 'terrain/shade'])
      assert.equal(
        assetFile('/channel/atlas/build/' + sub + '/' + name + '.bin', next),
        path.join(next.dir, sub, 'BEL_oldharbor_w47.bin'),
      );
  }
  assert.throws(() => layoutFile('foo_w5', next), /Unknown/);
  assert.throws(() => layoutFile('../bad', next), /Invalid/);
  assert.equal(assetFile('/channel/atlas/build/layout/nope.json', next), null);
  write('c', [old, old]);
  assert.throws(() => current(dir), /Invalid/);
});

test(
  'Active release is complete and all assets match the manifest',
  { skip: !fs.existsSync(path.join(BUILD_DIR, 'current.json')) },
  () => {
    const doc = current();
    assert.equal(doc.layouts.filter((l) => l.group !== 'cut').length, 40);
    assert.equal(doc.layouts.filter((l) => l.maritime).length, 6);
    assert.equal(doc.layouts.filter((l) => l.group === 'junction').length, 16);
    assert.equal(doc.layouts.filter((l) => l.group === 'waterfront').length, 11);
    for (const alias of ['BEL_downtown_w5', 'BEL_W11_B2', 'BEL_W12', 'bel_downtown_W15'])
      assert.equal(doc.resolve(alias).name, 'BEL_downtown_w21');
    assert.equal(doc.resolve('KES_narrows_w21').name, 'KES_narrows_w47');
    assert.notDeepEqual(doc.resolve('ALD_corrin').originKm, doc.resolve('ALD_corrin_tunnel').originKm);
    for (const [rel, digest] of Object.entries(doc.files)) {
      assert.equal(
        createHash('sha256')
          .update(fs.readFileSync(path.join(doc.dir, rel)))
          .digest('hex'),
        digest,
        rel,
      );
    }
  },
);
