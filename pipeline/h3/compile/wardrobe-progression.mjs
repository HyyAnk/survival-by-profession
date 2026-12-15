import { HEADWEAR } from "../../../channel/h3/engine/wardrobe-accessories.js";
import { castIdentity } from "./cast-identity.mjs";
import { remoteCast } from "./cast-notes.mjs";
import { wardrobeForPerson } from "./cast-wardrobe.mjs";
import { groupCount } from "./lexicon.mjs";
import { actorCue, atWork, castCue, fallingHat, protectionNeeded, transition, scriptedPiece, stoodDown } from "./wardrobe-cues.mjs";

const INTRO = 15;
export const HAT_REVIEW_SECONDS = 45;
const isolated = ({bar}) => !!(bar.memory || bar.cold || bar.exhibit || bar.prologue || bar.recap);
const eligible = (key, role) => HEADWEAR.includes(key) && ["identity","protective"].includes(role)
  || role === "restrictive";

function appearances(scenes, {roster, resolve, dead, subject}) {
  const tracks = new Map();
  let index = 0;
  for (const scene of scenes) {
    if (isolated(scene) || !(scene.lines.length || scene.cards?.length)) continue;
    const present = new Map();
    for (const {who, state = ""} of scene.cast?.cast?.items ?? [{who:"You"}]) {
      if (remoteCast(state) || groupCount(who) || dead(state) || dead(who)) continue;
      const id = /^you\b/i.test(who) ? "you" : resolve(who);
      const char = roster.get(id);
      if (!char || char.role === "extras" || char.wardrobeAuto === false) continue;
      const person = {id, char, state:state ?? "", look:char.look, protagonist:id === "you"};
      present.set(id, person);
    }
    const people = [...present.values()];
    const actions = new Map(people.map(p => [p.id, []]));
    for (const line of scene.lines) {
      if (line.dialogue || !line.text) continue;
      const person = people.find(p => fallingHat(line,p)) ?? subject(line, people);
      if (person) actions.get(person.id).push(line);
    }
    for (const person of people) {
      if (!tracks.has(person.id)) tracks.set(person.id, []);
      const lines = actions.get(person.id);
      tracks.get(person.id).push({scene, index, person, actions:lines,
        cues:[castCue(person.state), ...lines.map(line => actorCue(line,person))].filter(Boolean),
        duration: Math.max(0, scene.end - scene.start)});
    }
    index++;
  }
  return tracks;
}

function relevant(key, role, cue) {
  if (role === "identity") return true;
  if (role !== "restrictive") return false;
  return cue.reason === "squeeze" || cue.reason === "escape" || (key === "apron" && cue.reason === "departure");
}

function decide(track, key, role, job) {
  const mentions = track.map(row => scriptedPiece(row,key));
  const lastWorn = mentions.findLastIndex(m => m.cast === "on" || m.line);
  const lastHazard = key === "hardhat" ? track.findLastIndex(protectionNeeded) : -1;
  let elapsed = 0, pending;
  for (const [i, row] of track.entries()) {
    const previous = track[i-1], scene = row.scene.n;
    if (previous && i > lastWorn && mentions[i-1].removed)
      return {scene, reason:mentions[i-1].fall ? "impact" : "scripted-removal", boundary:"cut",
        sourceScene:previous.scene.n, line:mentions[i-1].line};
    if (i > lastWorn && mentions[i].cast === "off")
      return {scene, reason:"cast-off", boundary:"cast"};
    if (previous && i > lastWorn) {
      const boundary = transition(previous,row);
      if (key === "hardhat" && i > lastHazard && boundary && stoodDown(row))
        return {scene,boundary,reason:"stood-down"};
      if (role === "protective") continue;
      const cue = previous.cues.find(c => relevant(key,role,c));
      if (!pending && cue) pending = {...cue, sourceScene:previous.scene.n};
      const working = atWork(row,job,key);
      if (!pending && (role === "identity" || key === "apron") && atWork(previous,job,key) && working === false)
        pending = {reason:"departure", sourceScene:previous.scene.n};
      if (working && pending?.reason === "departure") pending = null;
      if (boundary && pending) {
        if (pending.reason === "impact" && pending.sourceScene !== previous.scene.n) pending.cutOnly = true;
        return {scene,boundary,...pending};
      }
      if (boundary === "new-day" && working === false && elapsed >= INTRO && role === "identity")
        return {scene,boundary,reason:"new-day"};
    }
    elapsed += row.duration;
  }
  const last = track.at(-1), mention = mentions.at(-1);
  const impact = role === "identity" && lastWorn < track.length-1 && last.cues.find(c => c.reason === "impact");
  if (HEADWEAR.includes(key) && (mention.removed || impact))
    return {scene:last.scene.n, sourceScene:last.scene.n, actionOnly:true,
      reason:mention.fall || impact ? "impact" : "scripted-removal", line:mention.line ?? impact.line};
  if (role === "identity" && elapsed >= HAT_REVIEW_SECONDS)
    return {review:true, scene:track.at(-1).scene.n, reason:lastWorn >= 0 ? "scripted-wear" : "no-safe-cut"};
}

// Pure episode pre-pass. Keep the source character and its manual events intact.
export function planWardrobeProgression(scenes, front, context) {
  const decisions = [];
  if (front.wardrobeAuto === false) return decisions;
  for (const [actor, track] of appearances(scenes,context)) {
    const {person} = track[0], {char} = person;
    if (Object.values(front.continuityChanges ?? {}).some(c => c.actors?.[actor]?.outfit)) continue;
    const manual = new Set((char.wardrobeEvents ?? []).flatMap(e => e.lose ?? []));
    const job = (person.protagonist && front.profession?.name) || char.who;
    const base = {...person, outfit:wardrobeForPerson(person)};
    const roles = castIdentity(base,context.living,0,job).keys.accessoryRoles ?? {};
    for (const [key, role] of Object.entries(roles)) {
      if (!eligible(key,role) || manual.has(key)) continue;
      const occupation = roles.chefHat ? "chef" : String(job || person.look || "").replaceAll("_"," ");
      const choice = decide(track,key,role,occupation);
      if (choice) decisions.push({actor,key,...choice});
    }
  }
  return decisions;
}

function applies(d, scene) {
  if (d.review) return false;
  // A flashback between release and the next main-line appearance must not
  // inherit the prior take's timed exit, even if this is the final appearance.
  if (isolated(scene) && !d.cutOnly && d.sourceScene < scene.n &&
      ["impact","scripted-removal"].includes(d.reason)) return true;
  return !d.actionOnly && d.scene <= scene.n;
}

export function wardrobeAt(decisions, scene, people) {
  const present = new Set(people.filter(p => p.char && p.char.role !== "extras").map(p => p.id));
  const relevant = decisions.filter(d => applies(d,scene) && present.has(d.actor));
  if (!relevant.length) return;
  return {isolated:isolated(scene), losses:relevant};
}

// A retained take belongs to the editor. Flag differences without modifying it.
export function retainedWardrobeChanged(decisions, scene, old) {
  const actors = new Set(Object.keys(old.actors ?? {}));
  const expected = decisions.filter(d => applies(d,scene) && actors.has(d.actor));
  const requested = decisions.filter(d => d.sourceScene === scene.n && !d.cutOnly &&
    HEADWEAR.includes(d.key) && ["impact","scripted-removal"].includes(d.reason));
  const animated = old.hatMotions?.filter(h => h.line && !h.resting) ?? [];
  if (animated.length !== requested.length || requested.some(d => !animated.some(h =>
      h.actor === d.actor && h.key === d.key && h.line === d.line &&
      h.mode === (d.reason === "impact" ? "fall" : "remove")))) return true;
  const saved = old.compiled?.wardrobeProgression;
  if (expected.length && isolated(scene) !== !!saved?.isolated) return true;
  const slots = losses => (losses ?? []).map(d => d.actor+"."+d.key).sort().join("|");
  return slots(expected) !== slots(saved?.losses);
}

export function progressionLines(decisions) {
  if (!decisions.length) return [];
  return ["", "## Occupational accessories (episode plan)", "",
    ...decisions.map(d => "- " + [d.actor, d.key, (d.review ? "review at scene " : d.actionOnly ? "motion requested in scene " : "off from scene ") + d.scene,
      d.reason, d.boundary, d.line].filter(Boolean).join(" · "))];
}
