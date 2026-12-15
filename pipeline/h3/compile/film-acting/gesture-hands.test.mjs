import test from "node:test";
import assert from "node:assert/strict";
import { installRigAssets } from "../../headless-rig.mjs";
import "../../../../channel/h3/engine/clips/index.js";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { dimsFromFig } from "../../../../channel/h3/engine/motion-ik.js";
import { applyTrackResult, compileTrack, evalTrack } from "../../../../channel/h3/engine/motion-track.js";
import { gestureHands } from "../../../../channel/h3/engine/gesture-hands.js";

let restore;
test.before(async () => { restore = await installRigAssets(["fist","hand","claw"]); });
test.after(() => restore());

function rehearsal(spec = {}, {cfg = {}, groupedHands = true, busy, speech, freeze, exprTracks} = {}) {
  const fig = createFigure3(cfg,{cinematic:true,groupedHands,actorId:"A"});
  const track = compileTrack({segs:[{t0:0,clip:"idle_alert"}],...spec},
    {dims:dimsFromFig(fig),duration:6,seed:2});
  if (freeze) track.freeze = freeze;
  const figures = new Map([["A",fig],["B",{root:{visible:true}}]]);
  const pass = gestureHands({speech,actors:{A:{exprTracks}}},figures,new Map([["A",track]]),busy,new Map([["A",cfg]]));
  return t => {
    const frame = evalTrack(track,t);
    applyTrackResult(fig,frame);
    fig.setHands(frame.hands ?? undefined);
    fig.setExpr(exprTracks?.find(r=>r.t0<=t && t<r.t1)?.expr ?? frame.expr ?? "calm");
    const before = fig.getHands();
    pass(t);
    const after = fig.getHands();
    const curl = {}, thumbs = {};
    for (const side of ["L","R"]) {
      assert.deepEqual(fig["hand"+side].quaternion.toArray(),frame.pose.q["wrist"+side].toArray());
      const shape = fig.handShape(side,after[side]);
      if (shape?.name !== "human:cup") continue;
      const [pad,thumb] = shape.children;
      curl[side] = 1-pad.morphTargetInfluences[0];
      thumbs[side] = 1-thumb.morphTargetInfluences[0];
      for (const amount of [curl[side],thumbs[side]]) assert.ok(amount>=0 && amount<=1);
    }
    return {before,after,curl,thumbs};
  };
}

test("idle, walk and run follow the sampled arms, crossfade and seek deterministically",() => {
  const at = rehearsal({segs:[{t0:0,clip:"stand_relaxed"},{t0:1.5,clip:"walk"},{t0:3,clip:"run"}]});
  const stand = at(.4), walk = at(2), run = at(4);
  assert.ok(stand.curl.L < walk.curl.L && walk.curl.L < run.curl.L);
  assert.notEqual(walk.curl.L,walk.curl.R);
  assert.notEqual(walk.curl.R,at(2.27).curl.R);
  assert.deepEqual(at(2),walk);
  assert.ok(Math.abs(at(3.001).curl.L-at(2.999).curl.L) < .01);
  const frozen = rehearsal({}, {freeze:{t0:1,D:.4}});
  assert.deepEqual(frozen(1.7),frozen(3));
});

test("waiting, jogging and motion-captured walks and runs keep both hands partially curled",() => {
  for (const clip of ["wait_shift","jog","walk_old_mocap","walk_tired_mocap","walk_scared_mocap",
    "walk_back_mocap","run_careful_mocap","run_tired_mocap"]) {
    const at = rehearsal({segs:[{t0:0,clip}]});
    const {curl} = at(.6);
    for (const side of ["L","R"]) assert.ok(curl[side] > 0 && curl[side] < 1,clip+" "+side);
  }
});

test("talk retains keyed wrists, responds to voice, listener cues and opt-outs",() => {
  const spec = {upper:[{t0:0,clip:"talk"}]};
  const line = {t0:0,t1:2,actor:"A",to:"B",manner:"urgent"};
  const quiet = rehearsal(spec)(.5).curl;
  const speak = rehearsal(spec,{speech:[line]})(.5).curl;
  assert.ok(speak.R > quiet.R);
  assert.deepEqual(quiet,rehearsal(spec,{speech:[{...line,acting:false}]})(.5).curl);
  const reply = {...line,actor:"B",to:"A"};
  assert.ok(rehearsal(spec,{speech:[reply]})(.5).curl.L > quiet.L);
  assert.deepEqual(quiet,rehearsal(spec,{speech:[{...reply,listen:false}]})(.5).curl);
});

test("cast, segment, item ownership, reaches and arm masks reserve just their side",() => {
  const samples = [
    rehearsal({}, {cfg:{hands:{R:"open"}}}),
    rehearsal({segs:[{t0:0,clip:"walk",hands:{R:"open"}}]}),
    rehearsal({}, {busy:(_id,side) => side === "R"}),
    rehearsal({reach:[{t0:0,t1:2,limb:"handR",target:[-.32,1,.27]}]}),
    rehearsal({layers:[{mask:"armR",segs:[{t0:0,clip:"wave"},{t0:1,clip:null,fade:.3}]}]}),
    rehearsal({add:[{mask:"armR",clip:"rest_wrist",t0:0,t1:2}]}),
  ];
  for (const sample of samples) {
    const {before,after,curl} = sample(.8);
    assert.equal(after.R,before.R);
    assert.ok(curl.L > 0 && curl.L < 1);
    assert.ok(curl.R == null || curl.R === 1);
  }
  const wave = samples[4];
  assert.equal(wave(1.18).after.R,wave(1.18).before.R);
  assert.ok(wave(1.4).curl.R < 1);
});

test("specific poses, seated poses, non-grouped rigs and zombies remain untouched",() => {
  for (const sample of [
    rehearsal({segs:[{t0:0,clip:"walk",hands:"point"}]}),
    rehearsal({segs:[{t0:0,clip:"sit_chair"}]}),
    rehearsal({segs:[{t0:0,clip:"idle_alert",prop:"phone:R"}]}),
    rehearsal({}, {groupedHands:false}),
    rehearsal({}, {cfg:{zombie:true}}),
  ]) {
    const {before,after} = sample(.8);
    assert.deepEqual(after,before);
  }
});

test("talk alternates right then left and the thumb follows the opening of each palm",() => {
  for (const rate of [1,1.35]) {
    const at=rehearsal({upper:[{t0:0,clip:"talk",fade:0,rate}]});
    const right=at(.11*2.6/rate), left=at(.46*2.6/rate);
    assert.ok(right.curl.R+.12<right.curl.L);
    assert.ok(left.curl.L+.12<left.curl.R);
    for (const [side,u] of [["R",.11],["L",.46]]) {
      const opening=at(u*2.6/rate-.12);
      assert.ok(opening.thumbs[side]>opening.curl[side]+.025);
      assert.deepEqual(at(u*2.6/rate-.12),opening);
    }
    assert.deepEqual(at(.11*2.6/rate),right);
  }
});

test("held attention, anxiety and fatigue have distinct effort and ease across transitions",t => {
  const poses = ["calm","focused","panic","exhausted"];
  const moments = Array.from({length:72},(_,i)=>i/24);
  const stats = {};
  for (const expr of poses) {
    const at=rehearsal({segs:[{t0:0,clip:"stand_relaxed",expr}]});
    const rows=moments.map(at);
    const values=rows.map(r=>r.curl.R);
    stats[expr]={min:Math.min(...values),max:Math.max(...values),
      mean:values.reduce((a,b)=>a+b)/values.length,
      thumbLag:Math.max(...rows.map(r=>Math.abs(r.thumbs.R-r.curl.R)))};
    assert.deepEqual(at(moments[17]),rows[17]);
  }
  t.diagnostic(JSON.stringify(stats));
  assert.ok(stats.focused.max>stats.calm.max+.1);
  assert.ok(stats.panic.mean>stats.focused.mean+.05);
  assert.ok(stats.exhausted.max<stats.calm.min);
  assert.ok(stats.panic.thumbLag>stats.exhausted.thumbLag);
  const segments=rehearsal({segs:[{t0:0,clip:"stand_relaxed",expr:"panic"},
    {t0:1,clip:"wait_shift",expr:"exhausted",fade:.35}]});
  const tracked=rehearsal({}, {exprTracks:[{t0:.5,t1:1,expr:"panic"},
    {t0:1,t1:2,expr:"exhausted",fade:.35}]});
  for (const at of [segments,tracked]) {
    const peak=at(.84);
    const rest=at(1.6);
    for(const side of ["L","R"]) assert.ok(peak.curl[side]>rest.curl[side]+.15,JSON.stringify([peak,rest]));
    for (const t of [.5,1,1.175,1.35,2]) {
      const before=at(t-.001), after=at(t+.001);
      for(const key of ["curl","thumbs"]) for(const side of ["L","R"])
        assert.ok(Math.abs(before[key][side]-after[key][side])<.005);
    }
    assert.deepEqual(at(.84),peak);
  }
});

test("additive thoughts and recovery release free fingers without claiming reserved hands",() => {
  const plain=rehearsal()(.5);
  for (const [clip,direction] of [["hesitate",1],["catch_breath",-1]]) {
    const at=rehearsal({add:[{clip,t0:0,t1:1}]},{busy:(_id,s)=>s==="L"});
    const action=at(.5);
    assert.equal(action.after.L,action.before.L);
    assert.ok(direction*(action.curl.R-plain.curl.R)>.08);
    at(1.5);
    assert.deepEqual(at(.5),action);
  }
});
