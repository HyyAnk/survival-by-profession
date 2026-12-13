import assert from "node:assert/strict";
import test from "node:test";
import { compileActing, actingAt } from "../../channel/h3/engine/dialogue-acting.js";

const warning={actor:"a",to:"b",t0:1,t1:3,manner:"shouting",env:"112333"};
test("reaction is delayed, fades out, and is skipped for an absent speaker",()=>{
  const actors=compileActing([warning]);
  const listen=t=>actingAt(actors.get("b"),t,"calm");
  assert.equal(listen(1.11),null);
  assert.equal(listen(1.8).pose,"surprised");
  assert.ok(listen(3.3).weight<listen(2).weight);
  assert.equal(listen(3.5),null);
  assert.equal(actingAt(actors.get("b"),2,"calm",()=>false),null);
  assert.equal(compileActing([{...warning,listen:false}]).has("b"),false);
  assert.equal(compileActing([{...warning,acting:false}]).size,0);
});

test("a reply wins over lingering reactions, authored direction and quiet speech survive seeks",()=>{
  const reply={actor:"b",to:"a",t0:2.7,t1:4,manner:"whisper",emotion:"worried"};
  const actors=compileActing([reply,warning]);
  const at=t=>actingAt(actors.get("b"),t,"calm");
  const first=at(2);
  assert.equal(at(3).pose,"worried");
  assert.equal(at(3).listening,false);
  assert.ok(at(3).volume<1);
  assert.deepEqual(at(2),first);
  assert.equal(actingAt(actors.get("a"),1.5,"sad").weight,.2);
});
