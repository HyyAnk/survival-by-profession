import assert from "node:assert/strict";
import test from "node:test";
import { castIds } from "../../lib/script.mjs";
import { castIdentity } from "./cast-identity.mjs";
import { planWardrobeProgression, retainedWardrobeChanged, wardrobeAt } from "./wardrobe-progression.mjs";
import { carryCharacters } from "../part/characters.mjs";

function scene(n, place, time, text = "You wait.", state = "") {
  return {n, part:n, day:0, start:0, end:24, bar:{text:"DAY 0 · "+time+" · "+place},
    cast:{cast:{items:[{who:"You",state}]}}, lines:[{id:"L"+n,text}]};
}

function plan(scenes, look, extra = {}) {
  const front = {protagonist:{look}, ...extra};
  const roster = castIds(front);
  const context = {roster, living:new Set(roster.keys()), resolve:name => name.toLowerCase(),
    dead:s => /dead/.test(s), subject:(line,people) =>
      people.find(p => p.id === (line.direction?.actor ?? line.text.split(" ")[0].toLowerCase()))};
  const original = structuredClone({scenes, front});
  const decisions = planWardrobeProgression(scenes,front,context);
  assert.deepEqual({scenes,front},original);
  return decisions;
}

test("a chef leaves work across a time gap with essentials and useful gear intact", () => {
  const scenes = [scene(1,"Kitchen","09:00"),scene(2,"Street","09:04")];
  const look = "toque, apron, glasses, backpack";
  const choices = plan(scenes, look, {profession:{name:"Chef"}});
  assert.deepEqual(choices.map(c => c.key),["chefHat","apron"]);
  assert.ok(choices.every(c => c.scene === 2 && c.reason === "departure" && c.boundary === "elapsed-time"));
  for (const [job, place, look] of [["pilot","Cockpit","pilot cap"],["police officer","Precinct","police cap"]]) {
    assert.equal(plan([scene(1,place,"09:00"),scenes[1]], look, {profession:{name:job}})[0].key,"peakedCap");
  }
});

test("later narrative use reserves a piece, and an explicit removal sets the next entry", () => {
  const a = scene(1,"Hall","11:00","You sprint outside.");
  const b = scene(2,"Street","11:10","You adjust your pilot's cap.");
  const c = scene(3,"Car","11:10","You wait.");
  assert.ok(plan([a,b,c],"pilot cap").every(d => d.review));
  b.lines[0].text = "You take off your pilot's cap.";
  assert.deepEqual(plan([a,b,c],"pilot cap"),[
    {actor:"you",key:"peakedCap",scene:3,reason:"scripted-removal",boundary:"cut",sourceScene:2,line:"L2"},
  ]);
  b.lines[0].text = "You never remove your cap.";
  assert.ok(plan([a,b,c],"pilot cap").every(d => d.review));
});

test("final removals and possessive falls leave the hat on at entry, even with a later memory", () => {
  const first = scene(1,"Kitchen","08:00","You remove your police cap.");
  const memory = scene(2,"Home","07:30");
  memory.bar.memory = true;
  const people = [{id:"you",char:{}}];
  const decision = plan([first,memory],"police cap");
  assert.ok(decision[0].actionOnly);
  assert.equal(wardrobeAt(decision,first,people),undefined);
  assert.equal(wardrobeAt(decision,memory,people).isolated,true);
  assert.ok(retainedWardrobeChanged(decision,first,{actors:{you:{}}}));
  first.lines[0].text = "Your police cap falls off.";
  assert.equal(plan([first],"police cap")[0].reason,"impact");
  first.lines[0].text = "June’s pilot cap flies off.";
  first.cast.cast.items.push({who:"June"});
  const [fall] = plan([first],"police cap",{supporting:[{id:"june",name:"June",look:"pilot cap"}]});
  assert.deepEqual([fall.actor,fall.reason],["june","impact"]);
  first.lines[0].text = "Your cap does not fall off.";
  assert.deepEqual(plan([first],"police cap"),[]);
});

test("an inferred impact cannot animate before an intervening worn appearance", () => {
  const scenes = [scene(1,"Hall","08:00","You trip."),scene(2,"Hall","08:00"),scene(3,"Road","08:08")];
  const [choice] = plan(scenes,"police cap");
  assert.ok(choice.cutOnly);
  assert.equal(choice.scene,3);
});

test("Part, camera and location cuts alone do not hide a hat, even beyond 45 seconds", () => {
  const scenes = [scene(1,"Kitchen","09:00","You sprint outside."),scene(2,"Street","09:00")];
  assert.deepEqual(plan(scenes,"toque"),[{actor:"you",key:"chefHat",review:true,scene:2,reason:"no-safe-cut"}]);
  scenes.push(scene(3,"Street","09:06"));
  const [choice] = plan(scenes,"toque");
  assert.deepEqual([choice.scene,choice.sourceScene,choice.line,choice.reason],[3,1,"L1","escape"]);
  assert.deepEqual(plan(scenes,"beanie, glasses, backpack"),[]);
});

test("only the acting character changes, never dialogue, negation, remote actors or groups", () => {
  const scenes = [scene(1,"Hall","11:00","June squeezes through a hatch."),scene(2,"Yard","11:10")];
  for (const s of scenes) s.cast.cast.items.push({who:"June"},{who:"Marc",state:"voice only"},{who:"three cooks"});
  const supporting = ["june","marc"].map(id => ({id,look:"police cap, tie, lanyard"}));
  const run = () => plan(scenes,"pilot cap",{supporting}).filter(d => !d.review);
  assert.deepEqual(run().map(d => d.actor+"."+d.key),["june.peakedCap","june.lanyard","june.tie"]);
  for (const text of ["You do not run.", "You watch June sprint.", "You fall asleep.", "You run out of water."]) {
    scenes[0].lines[0].text = text;
    assert.deepEqual(run(),[]);
  }
  scenes[0].lines[0] = {text:"June runs away.",dialogue:true};
  assert.deepEqual(run(),[]);
});

test("explicit losses reserve their slot, future wear and full outfit changes override inference", () => {
  const scenes = [scene(1,"Hall","11:00","You fall."),scene(2,"Yard","11:10")];
  const look = "police cap, tie";
  const protagonist = {look,wardrobeEvents:[{scene:5,at:2,lose:["peakedCap"]}]};
  assert.deepEqual(plan(scenes,look,{protagonist}),[]);
  assert.deepEqual(plan(scenes,look,{wardrobeAuto:false}),[]);
  assert.deepEqual(plan(scenes,look,{protagonist:{look,wardrobeAuto:false}}),[]);
  assert.deepEqual(plan(scenes,look,{continuityChanges:{3:{actors:{you:{outfit:true}}}}}),[]);
  scenes.push(scene(3,"Home","12:10","You wait.","cap still on"));
  assert.ok(plan(scenes,look).every(d => d.review));
});

test("protective gear needs explicit removal or a safe stop after standing down", () => {
  const a = scene(1,"Depot","10:00","You sprint away.");
  const b = scene(2,"Shelter","10:10","You wait.","off duty");
  const choice = () => plan([a,b],"firefighter turnout");
  assert.equal(choice()[0].reason,"stood-down");
  assert.deepEqual(plan([a,b,scene(3,"Road","11:10","You step over rubble.")],"firefighter turnout"),[]);
  b.lines[0].text = "The roof is collapsing.";
  assert.deepEqual(choice(),[]);
  b.cast.cast.items[0].state = "resting";
  b.lines[0].text = "You wait.";
  assert.deepEqual(choice(),[]);
  b.cast.cast.items[0].state = "helmet off";
  assert.equal(choice()[0].reason,"cast-off");
  assert.deepEqual(plan([a,b],"glasses, beanie"),[]);
});

test("retained takes flag obsolete losses, including when automation is disabled", () => {
  const a = scene(1,"Hall","10:00","You wait.","fleeing"), b = scene(2,"Street","10:08");
  const decisions = plan([a,b],"pilot cap");
  const take = {actors:{you:{}},compiled:{}};
  assert.ok(retainedWardrobeChanged(decisions,b,take));
  take.compiled.wardrobeProgression = wardrobeAt(decisions,b,[{id:"you",char:{}}]);
  assert.equal(retainedWardrobeChanged(decisions,b,take),false);
  assert.ok(retainedWardrobeChanged([],b,take));
});

test("an absence allows a change, a flashback neither triggers nor inherits it, and the Part resumes", () => {
  const scenes = [scene(1,"Depot","10:00","You trip."),scene(2,"Yard","10:00"),
    scene(3,"Depot","10:00"),scene(4,"Home","09:00"),scene(5,"Depot","10:00")];
  scenes[1].cast.cast.items = [{who:"June"}];
  scenes[3].bar.memory = true;
  const look = "pilot cap, black bob";
  const decisions = plan(scenes,look);
  assert.equal(decisions[0].boundary,"off-screen");
  const person = {id:"you",protagonist:true,char:{look},look};
  const stages = scenes.map(s => {
    const people = s.n === 2 ? [] : [person];
    const progression = wardrobeAt(decisions,s,people);
    const cfg = castIdentity(person,new Set(["you"]),s.n,"pilot",progression).keys;
    return {cast:{actors:people.length ? {you:cfg} : {}},scene:{duration:24,actors:{you:{}},
      compiled:{scene:s.n,lines:[],wardrobeProgression:progression}}};
  });
  const reports = carryCharacters(stages,["you"],[]);
  assert.deepEqual(reports.map(r => !!r.after.you.look.peakedCap),[true,true,false,true,false]);
  assert.ok(reports.every(r => r.after.you.look.hair === "bob"));
  assert.equal(stages[4].cast.actors.you.accessoryRoles?.peakedCap,undefined);
});
