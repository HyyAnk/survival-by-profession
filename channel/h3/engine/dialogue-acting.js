import { HUMAN_POSES } from "./face-performance.js";

// Acting cues are independent of the head-turn windows. A merged conversation
// may change speaker, volume and emotional direction at every line.
const directions = [
  [/whisper|hush|quiet|under.*breath/i, "uneasy", "focused", .055, .76],
  [/yell|shout|scream|bark|angry/i, "shout", "surprised", -.105, 1.12],
  [/panic|frantic|urgent|afraid/i, "panic", "worried", -.074, 1.03],
  [/sad|bad news|grave|sorrow|somber/i, "sad", "worried", .115, .86],
  [/tired|breathless|exhaust/i, "exhausted", "worried", .12, .8],
  [/relief|warm|smil|laugh/i, "smile", "relieved", .036, .9],
];
const neutral = [null,"focused","curious",.035,1];
const ramp = x => x<=0 ? 0 : x>=1 ? 1 : x*x*(3-2*x);

function cue(line,speaker) {
  const [,voice,reaction,pitch,volume] = directions.find(([re])=>re.test(line.manner)) || neutral;
  const custom = speaker ? line.emotion : line.reaction;
  const pose = HUMAN_POSES.includes(custom) ? custom : speaker ? voice : reaction;
  const duration = line.t1-line.t0;
  const peak = line.env?.indexOf("3") ?? -1;
  const accent = peak<0 ? duration*.42 : Math.min(duration*.8,peak/30+.12);
  const delay = speaker ? 0 : Math.min(.22,duration*.32);
  return {speaker,pose,pitch,volume,accent,start:line.t0+delay,end:line.t1+(speaker ? .08:.5),
    id:speaker ? line.actor : line.to, other:speaker ? line.to : line.actor, custom:HUMAN_POSES.includes(custom)};
}

export function compileActing(lines = []) {
  const byActor = new Map();
  for (const line of lines ?? []) {
    if (!(line.t1>line.t0) || line.acting===false) continue;
    const pair = [cue(line,true)];
    if (line.to && line.to!==line.actor && line.listen!==false) pair.push(cue(line,false));
    for (const item of pair) {
      if (!byActor.has(item.id)) byActor.set(item.id,[]);
      byActor.get(item.id).push(item);
    }
  }
  for (const items of byActor.values()) items.sort((a,b)=>a.start-b.start);
  return byActor;
}

export function actingAt(items,t,base,visible = ()=>true) {
  let active;
  for (const item of items || []) {
    if (t<item.start) break;
    if (t>=item.end || (!item.speaker && !visible(item.other))) continue;
    if (!active?.speaker || item.speaker) active=item;
  }
  if (!active) return null;
  const {speaker,pose,pitch,volume,accent,start,end,custom} = active;
  const age=t-start;
  const amount=ramp(age/(speaker ? .15:.26))*ramp((end-t)/(speaker ? .14:.44));
  const beat=Math.exp(-(((age-accent)/(speaker ? .12:.21))**2));
  const weight = custom ? 1 : ["calm","focused","grim"].includes(base) ? .74 : .2;
  return {
    pose, weight:weight*amount, volume:speaker ? 1+(volume-1)*amount : 1,
    pitch:amount*(speaker ? pitch*.45+beat*.055 : beat*(pitch<0?-.095:.084)),
    lift:amount*beat*(speaker ? .005:.008), listening:!speaker,
  };
}
