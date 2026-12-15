import assert from "node:assert/strict";
import { HEADWEAR } from "../../../channel/h3/engine/wardrobe-accessories.js";
import { outfitLook } from "../../../channel/h3/engine/wardrobe.js";
import { clothingTrack } from "../../../channel/h3/engine/wardrobe-state.js";
import { accessoryErrors, accessoryHistory } from "../compile/wardrobe-qa.mjs";
import { hatCoverage } from "../compile/film-view.mjs";

const roles = [
  ["you", "peakedCap", "remove", "police"],
  ["pruitt", "chefHat", "remove", "chef"],
  ["rhona", "peakedCap", "fall", "pilot"],
  ["sam", "hardhat", "remove", "fire"],
];

// Sample both sides of the cut, including a backwards seek after the final pose.
function checkHead(cfg, key, worn, cue, duration) {
  const look = outfitLook(cfg);
  assert.deepEqual(HEADWEAR.filter(k => look[k]), worn ? [key] : []);
  const track = clothingTrack(look);
  const hat = track.watch(key, { visible: worn });
  const hair = cue ? track.watch(key, {}, true) : null;
  for (const t of [0, duration, ...(cue ? [cue.at - .001, cue.at] : [])]) {
    track.apply(t);
    assert.equal(hat.visible, worn && (!cue || t < cue.at), key + " at " + t);
    if (hair) assert.equal(hair.visible, !hat.visible);
    if (look.glasses) assert.equal(track.glasses, look.glasses);
  }
}

export function verifyWardrobeStudy(stages) {
  assert.deepEqual(stages.map(s => s.scene.compiled.scene), [1, 2, 3]);
  const history = accessoryHistory();
  const rooms = stages.map(s => s.scene.compiled.accessoryPlan.room);
  assert.ok(rooms[0] && rooms[0] === rooms[2] && rooms[1] !== rooms[0]);
  return stages.map(({ scene, cast, world }, index) => {
    const actors = new Map(Object.entries(cast.actors));
    assert.deepEqual(accessoryErrors(scene, actors), []);
    assert.deepEqual(history(scene, actors), []);
    const hats = scene.hatMotions ?? [];
    const moving = hats.filter(h => !h.resting);
    assert.equal(hats.length, [3, 0, 4][index]);
    assert.equal(moving.length, [3, 0, 1][index]);
    assert.equal(cast.actors.you.glasses, true);
    assert.equal(cast.actors.sam.accessoryRoles.hardhat, "protective");
    for (const [actor, key, mode, line] of roles) {
      const cue = moving.find(h => h.actor === actor);
      const due = index === (actor === "sam" ? 2 : 0);
      assert.equal(!!cue, due, "Unexpected release for " + actor);
      if (cue) assert.deepEqual([cue.key, cue.mode, cue.line], [key, mode, line]);
      checkHead(cast.actors[actor], key, !index || actor === "sam", cue, scene.duration);
    }
    const coverage = hatCoverage(scene, cast, world);
    assert.equal(coverage.length, [5, 0, 2][index]);
    assert.ok(coverage.every(c => c.ok && c.visible === c.samples));
    assert.equal(scene.compiled.filmQA.accessories.status, "pass");
    return { scene: index + 1, releases: moving.map(h => h.line), resting: hats.length - moving.length,
      checks: coverage.length, samples: coverage.reduce((n, c) => n + c.samples, 0) };
  });
}
