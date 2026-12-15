import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { readJson, writeJson } from "../../lib/common.mjs";
import { planColours, toneDye, softenDye } from "../compile/wardrobe-colour.mjs";
import { dressMember } from "../../../channel/h3/engine/wardrobe-context.js";
import { measureSample, pickSamples } from "./samples.mjs";
import { reviewWardrobe } from "./index.mjs";

test("wardrobe roles, muted swatches, dark floor and hero hue avoidance", () => {
  const hero = "#c9a63a";
  assert.equal(toneDye("#697758", "crowd", hero), "#46523d");
  assert.equal(toneDye("#83504c", "crowd", hero), "#603f3c");
  assert.equal(toneDye("#22304a", "dead", hero), "#22304a");
  assert.equal(softenDye("#22304a"), "#22304a");
  assert.notEqual(toneDye("#ddbc50", "crowd", hero), toneDye("#ddbc50", "crowd", "#205b93"));
  const greys = ["featured", "supporting", "crowd", "dead"].map(r => toneDye("#aaaaaa", r, hero));
  assert.ok(greys.slice(1).every((c, i) => c < greys[i]));
});

test("authored garments, protagonist, highlighted role, uniforms, face and hair survive", () => {
  const people = [{ id: "you" }, { id: "lead" }, { id: "medic", outfit: "nurse" },
    { id: "key", look: "red hoodie, short hair" }, { id: "person", char: {}, look: "red hair" },
    { id: "promoted", promotedFrom: "lobby" }, { id: "walker", zombie: true }];
  const actors = Object.fromEntries(people.map(p => [p.id, { hoodie: "#83504c", hairColor: "#cc6633", skin: "#ffdbb8" }]));
  const original = structuredClone(actors);
  const qa = planColours({ people, cast: { actors }, scene: {}, world: { hero: { actor: "lead" } } });
  assert.equal(qa.changed, 2);
  assert.equal(qa.roles.person, "featured");
  assert.equal(qa.roles.walker, "dead");
  for (const id of ["you", "lead", "medic", "key", "promoted"]) assert.deepEqual(actors[id], original[id]);
  assert.equal(actors.person.hairColor, original.person.hairColor);
  assert.equal(actors.person.skin, original.person.skin);
});

test("sparse crowd dyes reach the same member on every seek, respecting individual choices", () => {
  const group = { id: "g", outfit: "casual", members: [{}, { shirt: "#ffa133" }, {}] };
  const member = i => dressMember({ crowdId: "g", localIdx: i, living: true, seed: .1 }, group, group.members[i]);
  const members = group.members.map((_, i) => member(i));
  members[2].promoteActor = "other";
  const qa = planColours({ people: [], cast: { actors: {} }, scene: { crowds: [group] }, world: {}, sim: { members } });
  assert.equal(qa.members, 1);
  assert.equal(member(0).shirt, "#46523d");
  assert.equal(member(1).shirt, "#ffa133");
  assert.equal(member(2).shirt, members[2].shirt);
  assert.equal(member(0).shirt, group.wardrobeDyes[0].shirt);
  assert.equal(dressMember({ localIdx: 0 }, { wardrobeDyes: group.wardrobeDyes }, {}).shirt, "#46523d");
});

function fixture() {
  const actor = x => ({ motion: { start: { pos: [x, 0], yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }] } });
  const shot = { t0: 0, t1: 3, frame: { on: "you", size: 3, from: 0, height: 1.65 }, lens: 35, follow: "still" };
  const colour = { hero: "you", roles: { other: "crowd" } };
  return { world: { prefabs: [] }, cast: { rig: "d", actors: { you: { shirt: "#c9a63a" }, other: { hoodie: "#fdda55" } } },
    scene: { duration: 3, actors: { you: actor(0), other: actor(1) }, camera: { shots: [shot], fov: 50 },
      compiled: { filmQA: { colour } } } };
}

test("foreground is checked more strictly, dark frames cannot pass as measurements", () => {
  const rgb = Buffer.alloc(30000);
  const hero = { x: -.5, y: 0, r: .15, costume: { dye: "#999999" } };
  const other = { x: .5, y: 0, r: .25, costume: { id: "b", dye: "#888888" } };
  const measure = () => measureSample({ hero, others: [other] }, rgb, 100, 100);
  assert.equal(measure().hero, null);
  for (let p = 0; p < rgb.length; p++) rgb[p] = p % 300 < 150 ? 153 : 136;
  assert.deepEqual(measure().conflicts, ["b"]);
  other.r = .15;
  assert.deepEqual(measure().conflicts, []);
});

test("Part timing, one correction across shots, protected colours and retry rollback", t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wardrobe-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const place = { start: 6, id: "lobby" };
  const root = path.join(dir, "assets/places/lobby");
  const data = fixture();
  data.scene.time = { offset: 1, speed: .5, dur: 3 };
  const first = data.scene.camera.shots[0];
  data.scene.camera.shots = [{ ...first, t1: 1.8 }, { ...first, t0: 1.8 }];
  const picks = pickSamples({ ...data, place });
  assert.equal(picks.length, 2);
  for (const p of picks) assert.ok(Math.abs(p.t - (1 + (p.at - 6) * .5)) < .0005);
  const windows = [{ start: 6, end: 7.6, opaque: true }, { start: 7.6, end: 9, opaque: false }];
  assert.deepEqual(pickSamples({ ...data, place, windows }).map(s => s.shot), [1]);
  windows[1].opaque = true;
  assert.deepEqual(pickSamples({ ...data, place, windows }), []);
  const reset = () => Object.entries(data).forEach(([k,v]) => writeJson(path.join(root, k + ".json"), v));
  const shirt = () => readJson(path.join(root, "cast.json")).actors.other.hoodie;
  reset();
  const hit = () => picks.map(() => ({ measured: [{}], conflicts: ["other"] }));
  let n = 0;
  const options = { places: [place] };
  assert.throws(() => reviewWardrobe(dir, options, () => {
    if (n++) throw new Error("capture unavailable");
    return hit();
  }), /capture unavailable/);
  assert.equal(shirt(), "#fdda55");
  const result = reviewWardrobe(dir, options, hit);
  assert.deepEqual(result.changed, ["other"]);
  assert.equal(result.status, "review");
  assert.equal(shirt(), softenDye("#fdda55"));
  data.scene.compiled.filmQA.colour.roles.other = "locked";
  reset();
  assert.deepEqual(reviewWardrobe(dir, options, hit).changed, []);
  assert.equal(shirt(), "#fdda55");
  reviewWardrobe(dir, { skipCheck: true });
  assert.ok(!fs.existsSync(path.join(dir, "wardrobe-review.json")));
});
