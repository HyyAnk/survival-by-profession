import test from "node:test";
import assert from "node:assert/strict";
import { resolveAttention, replaceWindow } from "../compile/attention.mjs";
import { checkReachPath, reachPoint } from "../../../channel/h3/engine/reach-path.js";

const actors = Object.fromEntries(["pruitt","you","officer1","officer3"].map(id =>
  [id,{motion:{segs:[{t0:0,clip:"idle_alert"}]}}]));
const scene = { duration:10, actors, speech:[{actor:"officer3",t0:1,t1:3}],
  contacts:[{by:"officer1",on:"other",t0:0,t1:4}] };
const event = { id:"sound", time:1, source:[1,1,0], witnesses:Object.keys(actors), radius:4, kind:"listen" };
const position = id => [id === "you" ? 8 : 0,1,0,0];

test("events respect the current task, distance, speech and cooldown across seeks", () => {
  const second = {...event, time:1.2, id:"echo"};
  const result = resolveAttention(scene,[event,second],position);
  assert.deepEqual(result,resolveAttention({...scene,camera:{shots:[]}},[second,event],position));
  assert.deepEqual(result.slice(0,4).map(d => d.reason ?? d.mode),["listen","outside","glance","speaking"]);
  assert.equal(result[4].reason,"recovering");
  assert.ok(result[0].t0 > event.time && result[2].t0 > result[0].t0);
  assert.deepEqual(resolveAttention(scene,[],position),[]);
});

test("reject replayed triggers, missing actors and invalid timing", () => {
  assert.throws(() => resolveAttention(scene,[event,event],position),/duplicate/);
  for (const patch of [{time:-1},{time:10},{source:[0,0,NaN]},{witnesses:["you","you"]},{witnesses:["typo"]}])
    assert.throws(() => resolveAttention(scene,[{...event,...patch}],position));
});

test("a short reaction restores the interrupted expression", () => {
  const grim = {t0:0,t1:10,expr:"grim"};
  const shock = {t0:2,t1:3,expr:"panic"};
  assert.deepEqual(replaceWindow([grim],shock),[{...grim,t1:2},shock,{...grim,t0:3}]);
  assert.throws(() => replaceWindow([],{t0:1,t1:1}));
});

test("moving hand targets sample in both directions without drift or jumps", () => {
  const reach = checkReachPath({target:[0,1,2],t0:1,t1:4,path:[{t:2,pos:[2,1,0]},{t:3,pos:[0,0,0]}]});
  assert.deepEqual(reachPoint(reach,3.5),[0,0,0]);
  assert.deepEqual(reachPoint(reach,1.5),[1,1,1]);
  assert.deepEqual(reachPoint(reach,2),[2,1,0]);
  assert.deepEqual(reachPoint(reach,1),reach.target);
  assert.deepEqual(reachPoint({target:reach.target},2),reach.target);
  assert.throws(() => checkReachPath({...reach,path:reach.path.toReversed()}));
  assert.throws(() => checkReachPath({...reach,path:[{t:2,pos:[0,1,Infinity]}]}));
});
