import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveClipTagTime } from "../../channel/h3/engine/item-keys.js";

const seg = (t0, name, dur) => ({ t0, t1: t0 + dur, rate: 1, offset: 0, clip: {
  name, dur, grab: { hand: "R", u: 0.25 }, release: { hand: "R", u: 0.75 },
} });
const track = {
  segs: [seg(0, "open_drawer", 2), seg(4, "stuff_bag", 2), seg(8, "stuff_bag", 2)],
  layers: [{ segs: [seg(2, "search_shelf", 2), seg(6, "search_shelf", 2)] }],
};
test("each item uses its own take and stow even after a drawer handle grab", () => {
  for (const start of [2, 6]) {
    assert.equal(resolveClipTagTime(track, "grab", { clipName: "search_shelf", clipStart: start }).t, start + 0.5);
    assert.equal(resolveClipTagTime(track, "release", { clipName: "stuff_bag", clipStart: start + 2 }).t, start + 3.5);
  }
});
test("wrong occurrence cannot borrow another marker, unbound scenes still use the cursor", () => {
  assert.equal(resolveClipTagTime(track, "grab", { clipName: "search_shelf", clipStart: 0 }), null);
  assert.equal(resolveClipTagTime(track, "grab", { after: 1 }).t, 2.5);
});
