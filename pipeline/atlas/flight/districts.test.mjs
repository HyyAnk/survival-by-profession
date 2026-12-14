import test from "node:test";
import assert from "node:assert/strict";
import { districtShells, matchDistricts, districtLevel, projectedScale } from "../../../channel/h3/engine/city-districts.js";

test("district buildings shift in metres, retain orientation and replace a single matching lot", () => {
  const layout = { frame: { origin_km: [110.5,92.15] },
    lots: [{id:"dock",poly:[[0,0],[10,0],[0,10]]}],
    place:[{ lot:"dock", m:"office_tower", at:[2,3], rot:45, p:{w:8,d:6,floors:20} }] };
  const rows = districtShells(layout, [121,91.4], new Set());
  const match = matchDistricts(rows);
  const poly = [[-10500,750],[-10490,750],[-10500,760]];
  const building = match(poly).buildings[0];
  assert.deepEqual([building.x,building.z,building.rot],[-10498,753,45]);
  assert.equal(match(poly), null);
  assert.equal(districtShells(layout, [121,91.4], new Set(["dock"])).length,0);
});
test("zoom preserves more detail and boundary jitter cannot alternate levels", () => {
  assert.ok(projectedScale(25) > 1);
  const limits = [230,650];
  for (const d of [228,232,228,229,231]) {
    assert.equal(districtLevel(d, limits, 0), 0);
    assert.equal(districtLevel(d, limits, 1), 1);
  }
  assert.equal(districtLevel(700,limits,1),2);
  assert.equal(districtLevel(580,limits,2),1);
});
