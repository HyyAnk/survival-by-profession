import { replaceWindow } from "../compile/attention.mjs";
import { eyeTrack } from "../../../channel/h3/engine/eye-cues.js";

function direct(actor, expressions, eyes) {
  for (const [t0,t1,expr,fade=.22,intensity=1] of expressions)
    actor.exprTracks = replaceWindow(actor.exprTracks, { t0,t1,expr,fade,intensity });
  actor.eyes = eyes.map(([t0,t1,x,y,blink=0]) => ({ t0,t1,x,y,blink }));
  eyeTrack(actor.eyes);
}

export function portraits(scene, marks) {
  const {you, pruitt, constable, officer1, officer2, officer3} = scene.actors;
  const {grip, buckle, floor} = marks;
  direct(constable, [
    [17.74,18.41,"surprised",.12],[18.41,grip,"worried"],[grip,20.88,"panic",.14],
    [20.88,21.76,"determined"],[21.76,buckle,"uneasy"],[buckle,floor,"panic",.13],
    [floor,23.68,"pain",.08],[23.68,24.42,"dazed"],[24.42,25.44,"panic",.14],
    [25.44,28.5,"grim"],[28.5,32.31,"exhausted"],[32.31,35.8,"panic"],
    [35.8,38.55,"pain"],[38.55,41.92,"worried"],[41.92,42.46,"surprised",.09],
    [42.46,43.53,"determined"],[43.53,44.22,"pain",.11],[44.22,45.15,"exhausted"],
    [45.15,45.79,"dazed",.13],[45.79,46.74,"worried"],[46.74,48.42,"panic"],
    [48.42,51.3,"exhausted"],[51.3,55.1,"uneasy"],[55.1,60.3,"worried"],
    [60.3,64.92,"exhausted"],[64.92,69.4,"dazed"],[69.4,75.02,"exhausted"],
    [75.02,76.35,"surprised",.12],[76.35,78.06,"worried"],[78.06,80.964,"despair",.27,.72],
  ],[
    [17.76,18.46,-.96,.36],[19.89,20.77,.92,.32],[21.1,21.86,-.95,.12],
    [22.74,23.18,.36,.84],[floor,23.52,0,0,1],[23.78,24.73,-.9,-.62],
    [41.97,42.6,-.9,-.4],[42.68,43.39,.8,.36],[43.57,43.92,0,0,1],
    [44.12,44.93,-.76,.99],[45.07,45.7,.93,-.44],[45.8,46.69,-.94,-.58],
    [75.03,75.94,.93,-.52],[77.97,78.86,-.91,-.45],[79.2,80.81,.81,-.16],
  ]);
  direct(pruitt, [
    [13.81,14.42,"worried"],[14.42,15.87,"despair"],[29.37,30.27,"uneasy"],
    [30.27,31.23,"surprised",.1],[31.23,32.42,"worried"],[32.42,34.76,"dazed",.32],
    [65.39,66.34,"despair"],[66.34,67.8,"furious"],[67.8,68.34,"pain",.15,.68],
    [68.34,69.85,"despair",.2],[69.85,71.6,"disappointed"],[74.42,77.94,"worried"],
  ],[
    [14,14.77,-.93,-.34],[15,15.74,.76,.18],[30.24,31.04,.95,-.45],
    [31.69,32.64,-.88,-.22],[32.66,32.91,0,0,1],[33.07,34.6,.77,.68],
    [65.68,66.46,-.84,.2],[66.61,67.41,.82,.38],[68.14,68.67,-.8,.34],
    [68.78,69.76,.86,-.4],[75.36,76.56,.95,-.2],
  ]);
  direct(you,[
    [.6,1.91,"focused"],[1.91,3.26,"uneasy",.36],[10.86,11.76,"surprised"],
    [11.76,13.8,"determined"],[29.38,30.18,"focused"],[30.18,31.68,"worried",.15],
    [34.7,37.88,"determined"],[56.57,57.51,"panic",.12],[57.51,58.95,"grim"],
    [59.12,60.92,"exhausted"],[65.67,68.36,"uneasy"],[69.73,70.31,"disappointed"],
    [70.31,71.39,"grim",.22],[74.83,75.49,"surprised",.12],[75.49,78.21,"worried"],
  ],[
    [.85,1.62,.87,.19],[1.96,3.04,-.91,-.29],[10.91,11.6,.82,.57],[11.72,12.47,-.91,.16],
    [30.19,31.17,.9,-.51],[35.12,35.69,-.85,.2],[56.73,57.52,.74,-.38],
    [69.84,70.22,-.64,.91],[70.29,71.33,.91,-.16],[74.87,75.48,.97,-.45],[76.15,77.84,-.84,.46],
  ]);
  for (const [i, actor] of [officer1,officer2,officer3].entries()) {
    const t = 59.14+i*.32;
    direct(actor, [[6.63+i*.2,8.25,i ? "worried":"pain"],[8.25,10.89,i ? "grim":"panic"],
      [t,t+1.4,"dazed"],[t+1.4,63.1,i===1?"worried":"exhausted"]],
      [[7.15+i*.14,8.06,.73,.66],[t+.15,t+1.26,i===1?-.74:.65,.8]]);
  }
  for (const line of scene.speech) {
    const cue = {s1_016:["despair","uneasy"],s1_017:["grim","disappointed"],s1_020:["worried","focused"]}[line.line];
    if (!cue) throw new Error("Review E902 dialogue direction for " + line.line);
    [line.emotion,line.reaction] = cue;
  }
}
