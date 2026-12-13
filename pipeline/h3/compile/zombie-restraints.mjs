// S3 normally assigns spoken and deliberate actions to living subjects. Resolve
// only restraint cues here, without changing the subject of unrelated verbs.
const captive = /\b(?:handcuffed|cuffed|zip[- ]?tied|bound|tied(?: up)?|restrained|in (?:hand)?cuffs)\b/i;
const generic = /^(?:zombie|infected|biter|undead|dead)\b/i;
const rail = /\b(?:rail(?:ing)?|pipe|bars?|radiator|fence|bed|handle)\b/i;
const negated = /\b(?:not|never|cannot|can't|won't|doesn't|don't|isn't|wasn't|no longer)\b/i;
const behind = /\bbehind (?:its |his |her |the |their )?back\b/i;
const movements = [
  [/\b(?:lung(?:e[sd]?|ing)|snap(?:s|ped|ping)?|bit(?:e[sd]?|ing))\b/i, "bite"],
  [/\b(?:claw(?:s|ed|ing)?|scratch(?:es|ed|ing)?|swip(?:e[sd]?|ing))\b/i, "claw"],
  [/\b(?:struggl\w*|thrash\w*|jerk\w*|writh\w*|tug\w*)\b/i, "struggle"],
  [/\b(?:walks?|walking|shambl\w*|shuffl\w*|stumbl\w*|limp\w*)\b/i, "walk"],
  [/\bkneel\w*\b/i, "kneel"], [/\bsits?\b/i, "sit"], [/\bstands?\b/i, "stand"],
];

const normalize = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function candidatesAtStart(text, zombies) {
  const subject = normalize(text).replace(/^(?:the|a|an) /, "")
    .replace(/^(?:(?:already|still) )?(?:handcuffed|cuffed|bound|tied|restrained|zip ?tied) /, "");
  const named = zombies.filter(p => [p.id, p.char?.name, p.char?.who, p.extraName].some(n => {
    const name = normalize(n).replace(/^the /, "");
    if (!name || /^(?:zombie|infected|biter|undead|dead)$/.test(name)) return false;
    return (subject + " ").startsWith(name + " ");
  }));
  return named.length || !generic.test(subject) ? named : zombies;
}

function reaction(move, state, text) {
  const rear = state?.rear ?? behind.test(text);
  if (state?.rail) {
    if (move === "bite") return "z_rail_bite";
    return move === "claw" || move === "struggle" ? "z_rail_claw" : "cuff_to_rail";
  }
  if (rear && move === "claw") move = "struggle";
  const shared = move === "sit" || move === "kneel";
  return (shared ? "" : "z_") + (rear ? "bound_back_" : "bound_") + move;
}

export function zombieCue(text, zombies, worn) {
  if (!zombies.length) return null;
  const pair = /\b(?:un(?:hand)?cuffs?|unties?|frees?|(?:hand)?cuffs?|zip[- ]?ties?|ties?|binds?|restrains?)\b/i.exec(text);
  const subjects = candidatesAtStart(text, zombies);
  const target = !subjects.length && pair;
  const candidates = target ? candidatesAtStart(text.slice(pair.index + pair[0].length), zombies) : subjects;
  if (!candidates.length) return null;
  if (negated.test(text)) return { skip: true };
  if (/\b(?:ankles?|feet|legs?|chair|post)\b/i.test(text) && !/\b(?:hands?|wrists?|cuffed|handcuffed)\b/i.test(text) &&
      (target || captive.test(text))) return { unsupportedSite: true };
  if (candidates.length !== 1) return pair || captive.test(text) || candidates.some(p => worn.has(p.id)) ? { ambiguous: true } : { skip: true };
  const actor = candidates[0], prior = worn.get(actor.id);
  if (target && /^(un|free)/i.test(pair[0])) return { partner: actor, action: "untie" };
  if (target && !rail.test(text)) return { partner: actor, action: "zip_tie_wrists", rear: behind.test(text) };
  if (!prior && !captive.test(text) && !target) return { skip: true };
  const movement = movements.find(([pattern]) => pattern.test(text))?.[1];
  if (!target && !captive.test(text) && !movement) return { skip: true };
  if (!prior?.rail && rail.test(text) && (target || captive.test(text))) return { actor, action: "cuff_to_rail" };
  return { actor, clip: reaction(movement ?? "stand", prior, text) };
}

export function initialZombieHold(state) {
  if (!state || negated.test(state) || !captive.test(state) || rail.test(state) ||
      /\b(?:ankles?|feet|legs?|chair|post)\b/i.test(state)) return null;
  return reaction("stand", null, state);
}

function boundRest(state) {
  if (state?.rail) return "cuff_to_rail";
  return state?.rear ? "z_bound_back_stand" : "z_bound_stand";
}

export function retainZombiePose(seg, state) {
  if (/^(?:idle(?:_alert)?|z_idle|bound_stand)$/.test(seg.clip)) seg.clip = boundRest(state);
  if (!/^(?:walk|jog|bound_walk|z_shamble|z_wander|z_run|z_chase|z_limp)$/.test(seg.clip)) return;
  if (state.rail) {
    seg.clip = "cuff_to_rail";
    delete seg.to;
    delete seg.arrive;
  } else seg.clip = state.rear ? "z_bound_back_walk" : "z_bound_walk";
}

// S3's generated full-scene snarl would conceal the clip's jaw-open and snap keys.
// Leave authored expression tracks and any death override untouched.
export function exposeBoundExpressions(actor, duration) {
  const tracks = actor.exprTracks;
  if (tracks?.length !== 1 || tracks[0].kind || tracks[0].expr !== "dead_snarl" ||
      tracks[0].t0 !== 0 || tracks[0].t1 !== duration) return;
  const segs = actor.motion.segs, result = [];
  let cursor = 0;
  for (const [i, seg] of segs.entries()) {
    if (!/^z_(?:bound_|rail_(?:bite|claw))/.test(seg.clip)) continue;
    if (seg.t0 > cursor) result.push({ ...tracks[0], t0: cursor, t1: seg.t0 });
    cursor = segs[i + 1]?.t0 ?? duration;
  }
  if (cursor === 0) return;
  if (cursor < duration) result.push({ ...tracks[0], t0: cursor });
  actor.exprTracks = result;
}

export function scheduleReaction(cue, line, ctx) {
  const { scene, restraints, getPosAt, findMarkLocal, clamp, clearSegsInWindow, pushUniqueSeg } = ctx;
  const id = cue.actor.id, actor = scene.actors[id], motion = actor?.motion;
  const start = Math.max(line.a, restraints.worn.get(id)?.ready ?? 0);
  const end = Math.min(scene.duration, line.b);
  if (!motion || start >= end) return false;
  const segs = motion.segs;
  const walking = cue.clip.endsWith("_walk");
  const path = walking && segs.find(s => s.to && s.t0 < end && (s.arrive ?? s.t0 + 1) > start);
  restraints.passive(id, cue.clip, line.text, start, null, end - start);
  const rest = boundRest(restraints.worn.get(id));
  if (path) {
    path.clip = cue.clip;
    return true;
  }
  // A newly visible actor already has the described pose. Blending the hidden
  // idle into a rear hold would sweep the wrists through the pelvis at the cut.
  const hidden = actor.showAt != null && actor.showAt >= start;
  if (hidden && segs.length === 1 && segs[0].clip === "z_idle") segs[0].clip = rest;
  clearSegsInWindow(segs, start, end);
  const seg = { t0: start, clip: cue.clip, fade: 0.2 };
  if (walking) {
    const pos = getPosAt(id, start);
    const yaw = segs.findLast(s => s.t0 <= start && s.yaw != null)?.yaw ?? motion.start?.yaw ?? 0;
    const distance = Math.min(1.4, 0.62 * (end - start));
    seg.to = findMarkLocal(line.text, pos)?.pos ?? clamp(
      [pos[0] + Math.sin(yaw) * distance, pos[1] + Math.cos(yaw) * distance]);
    seg.arrive = end;
  }
  pushUniqueSeg(segs, seg);
  if (end < scene.duration && (walking || /_(?:bite|claw|struggle)$/.test(cue.clip)) &&
      !segs.some(s => Math.abs(s.t0 - end) < 0.025)) {
    pushUniqueSeg(segs, { t0: end, clip: rest, fade: 0.22 });
  }
  return true;
}
