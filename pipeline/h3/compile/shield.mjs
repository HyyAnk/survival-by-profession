import { SHIELD_SECONDS, SHIELD_TURN_SECONDS, shieldTransition } from "../../../channel/h3/engine/prop-catalog.js";
import { propWindows } from "./prop-windows.mjs";

const ready = s => s === "ready" || s === "engage" || s === "guard";
const round = n => Math.round(n * 1000) / 1000;

// Normalise the loadout before any other planner reserves a hand. Move
// the prop identity, variant and explicit pose with the item, never the source.
export function leftShield(hands) {
  if (hands?.R !== "riot_shield") return hands;
  const next = { ...hands, L: "riot_shield", R: hands.L === "riot_shield" ? null : hands.L ?? null };
  delete next.both;
  for (const key of ["variants", "props", "stances"]) {
    const pair = hands[key];
    if (!pair) continue;
    const { L, R, ...rest } = pair;
    next[key] = { ...rest, ...(R != null ? { L: R } : {}), ...(next.R && L != null ? { R: L } : {}) };
  }
  return next;
}

// Use the same resolved speaker and listener as the camera and gaze tracks.
// A reply keeps the panel beside the shoulder until another action changes it.
function conversationTurns(speech, id, fights, commands) {
  const turns = [];
  for (const line of speech) {
    if (!line.to || (line.actor !== id && line.to !== id) || line.actor === line.to) continue;
    if (/shout|yell|scream|bark/i.test(line.manner || "")) continue;
    const t = Math.max(0, line.t0 - SHIELD_TURN_SECONDS);
    if (fights.some(f => t < f.t1 + 0.8 && line.t1 > f.t0 - SHIELD_SECONDS - 0.15)) continue;
    if (commands.some(c => c.t < line.t1 && c.t + SHIELD_SECONDS > t)) continue;
    turns.push({ t, conversation: true });
  }
  return turns;
}

// A hand task takes priority. A narrated change made while busy sets the
// desired pose for when the hand is free again. Never revive a dropped item.
export function planShield(entry, person, opening, hard, fights, speech, duration, pose) {
  const h = person.hands;
  const explicit = (entry.initStow ? null : h.stances?.L) ?? String(person.note ?? "").match(/\b(stowed|carry|ready|guard|engage)\b/i)?.[1].toLowerCase();
  const commands = entry.shieldCues ?? [];
  const prior = opening?.find(s => s.actor === person.id && s.prop === entry.name);
  const turns = ready(explicit) ? [] : conversationTurns(speech, person.id, fights, commands);
  let base = explicit ?? prior?.stance;
  if (!base && !entry.initStow) {
    if (commands[0]?.stance === "stowed") base = "ready";
    else if (!commands.length && turns.length) base = "rest";
  }
  const occupied = h.both || (h.L && h.L !== entry.id);
  const events = [{ t: 0, stance: base ?? "stowed" }, ...commands, ...turns];
  if (!explicit && (!commands.length || turns.length)) {
    for (const f of fights) {
      events.push({ t: Math.max(0, f.t0 - SHIELD_SECONDS - 0.15), guarding: true });
      if (f.t1 + 0.8 + SHIELD_SECONDS < duration && !fights.some(n => n.t0 > f.t0 && n.t0 - f.t1 < 3.3))
        events.push({ t: f.t1 + 0.8, guarding: false });
    }
  }
  for (const w of propWindows(hard, "L", entry.id, [])) {
    events.push({ t: Math.max(0, w.a - SHIELD_SECONDS - 0.15), busy: true });
    if (w.b + SHIELD_SECONDS + 0.15 < duration) events.push({ t: w.b + 0.15, busy: false });
  }
  const [, ...external] = entry.attach;
  const end = Math.min(duration, external[0]?.t ?? Infinity);
  const changes = [];
  let busy = false, desired = "stowed", guarding = false;
  for (const e of events.sort((a,b) => a.t - b.t)) {
    if (e.t >= end) break;
    if (e.stance) {
      desired = ready(e.stance) ? "ready" : e.stance === "rest" ? "rest" : "stowed";
      guarding = false;
    }
    if (e.conversation && desired === "ready" && !busy) desired = "rest";
    if (e.guarding != null) guarding = e.guarding;
    if (e.busy != null) busy = e.busy;
    const stance = occupied || busy ? "stowed" : guarding ? "ready" : desired;
    const t = round(e.t);
    if (changes.at(-1)?.t === t) changes.pop();
    if (changes.at(-1)?.stance !== stance) changes.push({ t, stance });
  }
  entry.attach = changes.map(({ t, stance }, i) => {
    const span = Math.min(SHIELD_SECONDS, (changes[i+1]?.t ?? end) - t);
    const change = shieldTransition(t, stance, person.id, round(span), changes[i-1]?.stance);
    for (const seg of change.segs) if (seg.t0 < end) pose(seg);
    return change.attach;
  });
  if (external.length && changes.at(-1)?.stance && changes.at(-1).stance !== "stowed") pose({ t0: end, clip: null, fade: 0.2 });
  entry.attach.push(...external);
}

export function rememberShields(opening, items = []) {
  const states = new Map((opening ?? []).map(s => [s.prop, s]));
  for (const item of items) {
    if (item.id !== "riot_shield") continue;
    const last = item.attach?.at(-1);
    states.delete(item.name);
    if (!last?.actor || !["hand", "stow"].includes(last.mode)) continue;
    const stance = last.mode !== "hand" || last.stance === "carry" ? "stowed" : last.stance === "rest" ? "rest" : "ready";
    states.set(item.name, { actor: last.actor, prop: item.name, stance });
  }
  return [...states.values()];
}
