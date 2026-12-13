import test from "node:test";
import assert from "node:assert/strict";
import { sampleViseme, VISEMES } from "../../channel/h3/engine/visemes.js";
import { compileSpeech, applySpeech } from "../../channel/h3/engine/speech.js";
import { alignVisemes } from "./viseme-align.mjs";
import { timeDialogue } from "./speech.mjs";

test("12 shapes, anticipation, complete seals, silence and seeks",()=>{
  const win={actor:"a",t0:1,t1:2,env:"3".repeat(30),visemes:"AAMMOU"+"R".repeat(24)};
  const speech=compileSpeech({speech:[win]});
  const actor={root:{visible:true},setTalk(level,shape){ this.current={level,shape}; }};
  const figures=new Map([["a",actor]]);
  const at=t=>{ applySpeech(speech,figures,t); return actor.current; };
  assert.equal(VISEMES.length,12);
  assert.ok(at(1).shape.values[1]>at(1+1/30).shape.values[1]);
  assert.equal(at(1+2/30).shape.values[1],0);
  const o=at(1+4/30);
  assert.equal(at(2).shape,null);
  assert.deepEqual(at(1+4/30),o);
  actor.root.visible=false;
  assert.deepEqual(at(1),{level:0,shape:null});
  assert.equal(sampleViseme({...win,visemes:"?"},1),null);
});

test("alignment matches known time anchors and falls back on silence or absent text",()=>{
  const wav={sr:16000,x:Float32Array.from({length:16000},(_,i)=>.5*Math.sin(i*.15))};
  const line={t0:0,t1:1,env:"3".repeat(30)};
  const events=[{t:0,id:2},{t:.4,id:21},{t:.6,id:8},{t:1,id:0}];
  const out=alignVisemes(wav,events,wav,line);
  assert.equal(out.length,30);
  assert.match(out,/^A+M+O+$/);
  assert.equal(out[14],"M");
  const manual={...line,envHand:true,visemes:"R".repeat(30)};
  const desired={...manual};
  timeDialogue([manual,line],wav);
  assert.deepEqual(manual,desired);
  assert.equal(line.visemes,undefined);
  wav.x.fill(0);
  timeDialogue([line],wav);
  assert.equal(line.env,"0".repeat(30));
  assert.equal(alignVisemes(wav,events,wav,line),null);
});
