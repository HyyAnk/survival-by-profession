import { HEADWEAR } from "../../../channel/h3/engine/wardrobe-accessories.js";
import { REACH, LIFT, freeHands, settleTime } from "../../../channel/h3/engine/hat-cue.js";
import { presentAt } from "../../../channel/h3/engine/actor-presence.js";

const round = n => Math.round(n*1000)/1000;
function landing(ctx, cue, sides) {
  const {scene,posAt,clear} = ctx;
  const t = cue.at+(cue.mode === "remove" ? LIFT : 0);
  const start = scene.actors[cue.actor].motion?.start;
  const origin = posAt(cue.actor,t);
  if (!origin) return;
  for (const side of sides) {
    for (const angle of [.82,1.24,.46]) {
      const yaw = (start?.yaw ?? 0)+(side === "L" ? angle : -angle);
      const distance = cue.mode === "fall" ? .96 : .79;
      const land = [round(origin[0]+Math.sin(yaw)*distance), round(origin[1]+Math.cos(yaw)*distance)];
      if (!clear(origin,land,t,cue.actor)) continue;
      if (scene.hatMotions?.some(h => Math.hypot(h.land[0]-land[0],h.land[1]-land[1]) < .49)) continue;
      return {side,land,yaw:round(yaw),floor:start?.y};
    }
  }
}

function requestFor(person, key, ctx) {
  const {number, decisions, lines} = ctx;
  const event = person.char?.wardrobeEvents?.find(e => e.scene === number && e.lose?.includes(key));
  if (event) {
    if (event.motion == null) return;
    if (!["remove","fall"].includes(event.motion) || !Number.isFinite(event.at) || event.at <= 0 ||
        (event.hand != null && !["L","R"].includes(event.hand))) throw Error("Invalid hat cue for "+person.id);
    return {mode:event.motion, at:event.at, hand:event.hand, manual:true};
  }
  const decision = decisions.find(d => d.actor === person.id && d.key === key && d.sourceScene === number);
  if (!decision || decision.cutOnly || !["scripted-removal","impact"].includes(decision.reason)) return;
  const line = lines.find(l => l.id === decision.line);
  if (!line) return;
  const mode = decision.reason === "impact" ? "fall" : "remove";
  const at = round(line.a + (mode === "remove" ? REACH+.08 : Math.min(.46,(line.b-line.a)*.48)));
  return {mode,at,line:line.id};
}

function stageOne(ctx, person, key, cfg, request) {
  const {scene,number} = ctx;
  const {mode,at,line,hand,manual} = request;
  const actor = person.id, spec = scene.actors[actor];
  const id = "hat_"+number+"_"+actor+"_"+key;
  const reject = reason => {
    if (manual) throw Error(id+" · "+reason);
    ctx.review(id+" · "+reason,line);
  };
  if (!spec || spec.motion?.ride?.length || spec.motion?.board?.length ||
      !presentAt(spec,at-(mode === "remove" ? REACH : 0)) || !presentAt(spec,at+(mode === "remove" ? LIFT : 0)) ||
      at <= 0 || (mode === "remove" && at < REACH) || settleTime(request) > scene.duration) return reject("No clear release window");
  const sides = mode === "fall" ? ["R","L"] : freeHands(scene,cfg,actor,at);
  const allowed = hand ? sides.filter(s => s === hand) : sides;
  if (!allowed.length) return reject("No free hand");
  const cue = {id,actor,key,mode,at,line};
  const target = landing(ctx,cue,allowed);
  if (!target) return reject("No clear landing");
  const look = {[key]:cfg[key],height:cfg.height ?? 1};
  for (const detail of ["visor","goggles","bobble","capThumbprints"]) {
    if (cfg[detail] != null) look[detail] = cfg[detail];
  }
  if (!manual) {
    (cfg.wardrobeEvents ??= []).push({at,lose:[key]});
    cfg.wardrobeEvents.sort((a,b) => a.at-b.at);
  }
  (scene.hatMotions ??= []).push({...cue,...target,look});
}

export function planHatMotion(ctx) {
  for (const person of ctx.people) {
    if (!person.char || person.char.role === "extras" || person.zombie) continue;
    const cfg = ctx.cast.actors[person.id];
    const key = HEADWEAR.find(k => cfg?.[k]);
    const authored = person.char.wardrobeEvents?.filter(e => e.scene === ctx.number && e.motion != null) ?? [];
    if (authored.length && (authored.length !== 1 || !key || !authored[0].lose?.includes(key) ||
        cfg.wardrobeEvents?.filter(e => e.lose?.includes(key)).length !== 1))
      throw Error("Expected one matching worn hat for "+person.id);
    if (!key) continue;
    const request = requestFor(person,key,ctx);
    if (request) stageOne(ctx,person,key,cfg,request);
  }
}

export function hatLines(stages) {
  const lines = stages.flatMap(s => (s.hatMotions ?? []).map(h => "- "+[s.id,h.id,
    h.resting ? "resting" : h.mode+" at "+h.at+" s", !h.resting && h.mode === "remove" && h.side,
    "land ["+h.land.join(", ")+"]"].filter(Boolean).join(" · ")));
  return lines.length ? ["","## Hat motion (stage seconds)","",...lines] : [];
}
