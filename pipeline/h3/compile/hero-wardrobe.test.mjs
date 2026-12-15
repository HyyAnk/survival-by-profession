import test from "node:test";
import assert from "node:assert/strict";
import { castIdentity } from "./cast-identity.mjs";
import { castFromLook } from "./lexicon.mjs";
import { yellowGarments } from "./hero-wardrobe.mjs";
import { tailor } from "../../../channel/h3/engine/wardrobe-trim.js";

const hero = (look, job, char = {}) =>
  castIdentity({ id: "you", protagonist: true, look, char }, new Set(["you"]), 2, job).keys;

test("E047 keeps the dark blue uniform when the yellow stopwatch follows the clothing", () => {
  const base = "navy riot helmet until the pool, padded dark blue uniform";
  const job = "Riot Police Officer";
  const keys = hero(base + ", yellow stopwatch from the gate", job);
  assert.deepEqual(keys, hero(base, job));
  assert.equal(keys.shirt, "#22304a");
  assert.equal(keys.trim, "duty");
  assert.equal(keys.sleeves, "long");
  assert.equal(keys.yellowStripe, undefined);
  assert.equal(castFromLook("ray", "navy uniform, yellow stopwatch").keys.shirt, "#22304a");
  assert.equal(castFromLook("ray", "red top").keys.shirt, "#8a2a24");
  assert.equal(hero("blue uniform with a yellow stopwatch", job).shirt, "#2f4f7a");
});

test("solid yellow falls back to the chosen uniform, then job palette, then neutral cloth", () => {
  assert.equal(hero("yellow uniform", "police officer").shirt, "#2b4363");
  assert.equal(hero("yellow scrubs", "nurse").shirt, "#428b91");
  assert.equal(hero("yellow scrubs", "nurse").trousers, "#36777e");
  assert.equal(hero("yellow shirt", "Chef").shirt, "#1f2023");
  assert.equal(hero("yellow hoodie", "unlisted job").hoodie, "#3d4652");
  assert.equal(hero("navy helmet", "police officer").outfit, undefined);
  assert.equal(hero("green shirt", "police officer").shirt, "#3b5a3a");
  assert.equal(castFromLook("other", "yellow top").keys.shirt, "#c9a63a");
});

test("yellow accessories and uniform trim stay distinct from the fabric", () => {
  const keys = hero("yellow helmet, blue uniform with yellow reflective stripes, yellow lanyard", "police officer");
  assert.equal(keys.shirt, "#2f4f7a");
  assert.equal(keys.helmet, "#c9a63a");
  assert.equal(keys.lanyard, "#c9a63a");
  assert.equal(keys.yellowStripe, true);
  const fire = hero("black turnout coat with yellow bands", "firefighter");
  assert.equal(fire.trim, "turnout");
  assert.equal(fire.yellowStripe, undefined);
  assert.deepEqual(yellowGarments(keys), []);
  const material = part => tailor({ onBeforeCompile() {}, customProgramCacheKey: () => "base" }, keys, part, { enabled: false });
  assert.match(material("tee").customProgramCacheKey(), /yellowStripe/);
  assert.doesNotMatch(material("trousers").customProgramCacheKey(), /yellowStripe/);
});

test("the packaging guard recognizes yellow fabric but permits small accents and earthy tones", () => {
  assert.deepEqual(yellowGarments({ shirt: "#c9a63a", vest: "#ff0", coat: "#ffdf44", apron: "yellow" }),
    ["coat", "shirt", "vest", "apron"]);
  assert.deepEqual(yellowGarments({ suit: "#22304a", shirt: "#ff0", tie: "#ffff00", cap: "yellow" }), []);
  for (const jacket of ["#a37339", "#b89a6a", "#697758", "#e4dcc4"]) assert.deepEqual(yellowGarments({ jacket }), []);
});
