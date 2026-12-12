import assert from "node:assert/strict";
import test from "node:test";
import { createLife, lifeAt } from "../../channel/h3/engine/character-life.js";

test("breath, gaze and blink are bounded and depend only on scene time",()=>{
  const series=Array.from({length:300},(_,i)=>lifeAt(i/30,.42,"panic"));
  assert.ok(series.some(s=>s.blink>.9));
  assert.ok(series.some(s=>s.blink>0 && s.blink<.85));
  assert.ok(series.every(s=>Math.abs(s.lift)<=.006 && Math.abs(s.gazeX)<=9));
  assert.deepEqual(series[71],lifeAt(71/30,.42,"panic"));
  assert.equal(lifeAt(1,.2,"dead_closed"),null);
  assert.equal(lifeAt(1,.2,"worried",true).gazeX,0);
});

test("repeated seeks never accumulate displacement and freeze restores rest",()=>{
  const joint=()=>({position:{y:1},rotation:{z:0}});
  const fig={neck:{parent:joint()},shoulderL:joint(),shoulderR:joint(),exprNow:"calm",setLife(s){this.sample=s;}};
  const life=createLife(fig,"sam");
  life.apply(2,false,false);
  const y=fig.neck.parent.position.y;
  assert.notEqual(y,1);
  life.apply(8,false,false);
  life.apply(2,false,false);
  assert.equal(fig.neck.parent.position.y,y);
  life.apply(3,false,true);
  assert.equal(fig.neck.parent.position.y,1);
  assert.equal(fig.shoulderL.position.y,1);
});
