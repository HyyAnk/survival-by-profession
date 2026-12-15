import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { carryCharacters } from "../part/characters.mjs";
import { validateH3Episode } from "../validate.mjs";

function fixture() {
  const lines = [], entries = [];
  for (const [scene, part, time, place, text] of [
    [1,1,"08:00","Kitchen","You leave the kitchen."],
    [2,1,"08:03","Street","You wait."],
    [3,2,"08:09","Shelter","You rest."],
  ]) {
    const start = (scene-1)*5;
    const items = [{who:"You",state:""},{who:"Sam",state:scene === 3 ? "off duty" : ""}];
    const add = (kind, text, fields) => {
      const id = "s"+scene+"_"+kind;
      lines.push({id,scene,part,segment:part,kind,text,tags:[],...fields});
      entries.push({id,scene,part,segment:part,kind,start,end:start+(kind === "narration" ? 4 : 0)});
    };
    add("bar","DAY 0 · "+time+" · "+place,{day:0});
    add("cast","CAST · You · Sam",{cast:{items,total:"2"}});
    add("narration",text);
  }
  const front = {story_id:"H3-E999", production_method:"H3", world:{id:"W01"}, profession:{name:"Chef"},
    protagonist:{name:"Evan",look:"toque, apron, glasses, black bob"},
    supporting:[{id:"sam",name:"Sam",who:"firefighter",look:"firefighter turnout"}]};
  const episode = {method:"H3",episode_id:front.story_id,front,lines};
  return {episode,timeline:{estimated:true,duration:15,entries}};
}

test("S3 resolves wardrobe before selection and before Part continuity without mutating the source", async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),"h3-wp2-"));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  const input = fixture();
  for (const [key,value] of Object.entries(input)) fs.writeFileSync(path.join(dir,key+".json"),JSON.stringify(value));
  const read = (...parts) => JSON.parse(fs.readFileSync(path.join(dir,...parts),"utf8"));
  function compile(out,...args) {
    execFileSync(process.execPath,["pipeline/h3/compile-scene.mjs",dir,"--stages-only","--sets-local",
      "--estimated-ok","--no-plan","--no-dressing","--no-draft","--out",path.join(dir,out),...args],
      {windowsHide:true, timeout:90000});
    const report = read(out,"compile_report.json");
    return {plan:report.wardrobeProgression,stages:report.stages.map(({id}) => ({
      scene:read(out,"stages",id,"scene.json"),cast:read(out,"stages",id,"cast.json"),
    }))};
  }
  const all = compile("full");
  assert.deepEqual(all.plan.map(d => [d.key,d.scene]),[["chefHat",2],["apron",2],["hardhat",3]]);
  const second = compile("single","--scenes","2"), last = compile("part","--parts","2");
  assert.deepEqual(second.plan,all.plan);
  assert.deepEqual(last.plan,all.plan);
  for (const [partial,index] of [[second,1],[last,2]]) {
    assert.equal(partial.stages.length,1);
    const expected = all.stages[index];
    assert.deepEqual(partial.stages[0].cast,expected.cast);
    assert.deepEqual(partial.stages[0].scene.compiled.wardrobeProgression,expected.scene.compiled.wardrobeProgression);
  }
  const [first,street,shelter] = carryCharacters(all.stages,["you","sam"],[],[]);
  assert.ok(first.after.you.look.chefHat);
  assert.equal(street.before.you.look.chefHat,null);
  assert.ok(street.before.sam.look.hardhat);
  assert.equal(shelter.before.sam.look.hardhat,null);
  assert.equal(shelter.before.you.look.hair,"bob");
  assert.ok(shelter.before.you.look.glasses);
  assert.deepEqual(read("episode.json"),input.episode);

  input.episode.lines.find(l => l.id === "s1_narration").text = "You remove your chef's hat.";
  input.episode.lines.find(l => l.id === "s3_bar").text = "DAY 0 · 08:09 · Kitchen";
  fs.writeFileSync(path.join(dir,"episode.json"),JSON.stringify(input.episode));
  const motion = compile("motion");
  const [source,away,back] = motion.stages;
  const [cue] = source.scene.hatMotions;
  assert.equal(source.scene.compiled.filmQA.accessories.coverage.length,2);
  assert.equal(back.scene.compiled.filmQA.accessories.status,"pass");
  assert.equal(cue.mode,"remove");
  assert.equal(source.cast.actors.you.wardrobeEvents[0].at,cue.at);
  assert.equal(away.scene.hatMotions,undefined);
  assert.equal(back.scene.hatMotions[0].resting,true);
  assert.equal(back.cast.actors.you.chefHat,null);
  assert.deepEqual(back.scene.hatMotions[0].land,cue.land);
  const [replay] = compile("motion","--parts","2").stages;
  assert.deepEqual(replay.scene.hatMotions,back.scene.hatMotions);
  const [cold] = compile("cold","--parts","2").stages;
  assert.equal(cold.scene.hatMotions,undefined);
  assert.equal(cold.scene.compiled.filmQA.accessories.status,"review");
  assert.equal(cold.scene.compiled.filmQA.accessories.review[0].code,"HAT_SOURCE");
  assert.ok(read("cold","compile_report.json").gaps.some(g => /verify hat placement/.test(g.what)));
  const [exit,entry] = carryCharacters(motion.stages,["you","sam"],[],[]);
  assert.equal(exit.after.you.look.chefHat,null);
  assert.equal(entry.before.you.look.chefHat,null);
  const stage = path.join(dir,"motion","stages",read("motion","compile_report.json").stages[0].id);
  const file = path.join(stage,"scene.json");
  const after = JSON.parse(fs.readFileSync(file,"utf8"));
  after.hatMotions[0].land[0] += .8;
  fs.writeFileSync(file,JSON.stringify(after));
  const result = await validateH3Episode(stage);
  assert.equal(result.ok,false);
  assert.ok(result.errors.some(e => e.includes("HAT_PLACEMENT")));
});
