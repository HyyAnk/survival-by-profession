import { makePlan, planLayout } from "../compile/building-plan.mjs";
import { makePool } from "../compile/dressing.mjs";
import { buildSet } from "../compile/set.mjs";
import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";

const digest = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const seed = 994172358;
const options = { category: "police_station", site: "BEL-police", seed };
const places = ["custody suite", "gym doors", "locker room", "control room"];
function pilot() {
  const plan = makePlan(options);
  const outputs = { plan: digest(plan) };
  for (const place of places) {
    const layout = planLayout(plan, { place });
    const { world } = buildSet(layout, { ...options, place });
    const pool = makePool(world, { seed });
    assert.ok(pool.length > 10);
    outputs[place] = digest(pool);
  }
  return outputs;
}

// Captured before extracting the police plug-in. No timestamp or filesystem cache is involved.
const baseline = {
  "plan": "e2549876f87dd807709f33a5692334dcc1a5b2b38c5b572a98dda5a9661069cb",
  "custody suite": "df2666c799b7df6b02b07f6de7cb912be364dd66b0f99104d6bfa82bc05db91e",
  "gym doors": "18e636652653d685536501b91fbbb580a722178f7d2e486ef9fa3f51859f9b6d",
  "locker room": "7e70bd408ca9a8b95e1dffa3786d5f538c9acc97fb9ebfb7b839fef3840c0a38",
  "control room": "df408853e4e3929543b8c0bef6fe2f2bb7ab0d1007ab9f380e99f8f31c205cd1"
};
test("legacy police program and all four pilot dressing pools remain byte-stable", () => {
  assert.deepEqual(pilot(), baseline);
});
