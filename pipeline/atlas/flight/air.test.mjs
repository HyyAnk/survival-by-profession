import test from "node:test";
import assert from "node:assert/strict";
import { aerialLight } from "../../../channel/h3/engine/city-atmosphere.js";

test("windows ramp at dusk, retain daytime blackout and do not pulse on seeking", () => {
  const times = [24, 12, 8, 4, 0, -5, -12];
  const values = times.map(angle => aerialLight(angle, 0).windows);
  assert.equal(values[0], 0);
  assert.ok(values[2] > 0 && values.at(-1) <= 1);
  assert.deepEqual(values, [...values].sort((a,b) => a-b));
  assert.deepEqual(values, times.reverse().map(angle => aerialLight(angle, 0).windows).reverse());
  assert.equal(aerialLight(2, 1).dusk, 0);
});
