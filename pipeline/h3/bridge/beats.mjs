// Optional S5 instructions are tied to the draft hash. Never modify the locked Markdown.
import { castIds } from "../../lib/script.mjs";
import { HUMAN_POSES } from "../../../channel/h3/engine/face-performance.js";

const fields = new Set([
  "line",
  "after",
  "seconds",
  "actor",
  "visual",
  "intent",
  "react",
  "focus",
  "detail",
  "sound",
  "spatial",
  "camera",
  "performance",
  "reaction",
  "crowd",
]);
const nonempty = (value) => typeof value === "string" && !!value.trim();

function validateSpatial(s, actor, roster, props, fail) {
  if (!s || typeof s !== "object" || Array.isArray(s)) fail("expected spatial instruction");
  const allowed = s.give !== undefined ? ["to", "give", "fromHand", "toHand", "start"] : ["to", "mark"];
  if (Object.keys(s).some((k) => !allowed.includes(k) || !nonempty(s[k]))) fail("invalid spatial field");
  if (Boolean(s.to) === Boolean(s.mark)) fail("choose one actor or mark");
  if (s.to && (!roster.has(s.to) || s.to === actor)) fail("unknown or identical recipient");
  if (!s.give) return;
  if (!props.some((p) => p.id === s.give)) fail("unknown story prop " + s.give);
  if (![s.fromHand, s.toHand].every((h) => ["L", "R"].includes(h))) fail("specify both hands as L or R");
  if (s.start !== undefined && s.start !== "giver") fail("invalid initial owner");
}

export function performers(d) {
  const result = [];
  if (d?.performance) result.push({ actor: d.actor, role: "performance", cue: d.performance });
  if (d?.reaction) result.push({ actor: d.react ?? d.spatial?.to, role: "reaction", cue: d.reaction });
  return result;
}

function validatePerformance(cue, fail) {
  if (
    !cue ||
    typeof cue !== "object" ||
    Array.isArray(cue) ||
    Object.keys(cue).some((k) => !["pose", "intensity", "gesture", "gaze", "persist"].includes(k))
  )
    fail("invalid performance fields");
  if (!HUMAN_POSES.includes(cue.pose)) fail("unknown human pose");
  if (cue.intensity !== undefined && (!Number.isFinite(cue.intensity) || cue.intensity < 0 || cue.intensity > 1))
    fail("intensity must be between 0 and 1");
  if (
    cue.gesture !== undefined &&
    !["hesitate", "catch_breath", "sag_forward", "appeal", "listen_left", "listen_right"].includes(cue.gesture)
  )
    fail("unknown gesture");
  if (cue.gaze !== undefined && !["down", "left", "right", "steady", "blink"].includes(cue.gaze))
    fail("unknown gaze");
  if (cue.persist !== undefined && !["day", "episode", "clear"].includes(cue.persist)) fail("invalid persistence");
}

function validateCrowd(c, cast, roster, fail) {
  if (
    !c ||
    typeof c !== "object" ||
    Array.isArray(c) ||
    !nonempty(c.group) ||
    !["listen", "queue", "pass"].includes(c.action) ||
    Object.keys(c).some((k) => !["group", "count", "action", "door", "open", "responders"].includes(k))
  )
    fail("invalid crowd instruction");
  const matches = cast.filter((p) => p.who === c.group);
  if (
    matches.length !== 1 ||
    /^you\b/i.test(c.group) ||
    [...roster.values()].some(
      (p) => p.role !== "extras" && [p.id, p.name].some((s) => s && s.toLowerCase() === c.group.toLowerCase()),
    )
  )
    fail("use one background group from this scene's CAST");
  if (c.count !== undefined && (!Number.isSafeInteger(c.count) || c.count < 2 || c.count > 120))
    fail("crowd count must be 2–120");
  if (
    c.responders !== undefined &&
    (c.action !== "listen" ||
      !Number.isSafeInteger(c.responders) ||
      c.responders < 1 ||
      c.responders > (c.count ?? 120))
  )
    fail("invalid listener count");
  if (c.action === "listen" ? c.door !== undefined : !nonempty(c.door)) fail("queue and pass require a door");
  if (c.open !== undefined && (c.action !== "pass" || c.open !== true)) fail("only pass can request opening");
}

function validate(beat, source, roster, n, props, cast) {
  const silent = beat && Object.hasOwn(beat, "after");
  const ref = silent ? beat.after : beat?.line;
  const line = source.get(ref);
  const fail = (reason) => {
    throw new Error("Invalid direction at scene " + n + " / " + ref + ": " + reason);
  };
  if (!line || line.scene !== n || (line.kind !== "narration" && !(silent && line.kind === "bar" && !line.recap)))
    fail("expected source line in this scene");
  if (silent === Object.hasOwn(beat, "line") || silent !== Object.hasOwn(beat, "seconds"))
    fail("use line or after + seconds");
  if (silent && (!Number.isFinite(beat.seconds) || beat.seconds < 0.001))
    fail("expected a positive duration in seconds, at least one millisecond");
  if (!nonempty(beat.actor) || !nonempty(beat.visual)) fail("missing actor or visual");
  if (!silent && line.dialogue) fail("use after for a separate reaction to dialogue");
  for (const [key, value] of Object.entries(beat)) {
    if (key === "performance" || key === "reaction") {
      validatePerformance(value, fail);
      if (key === "reaction" && !beat.react && !beat.spatial?.to) fail("reaction needs react or spatial.to");
      continue;
    }
    if (key === "crowd") {
      validateCrowd(value, cast, roster, fail);
      continue;
    }
    if (key === "spatial") {
      validateSpatial(value, beat.actor, roster, props, fail);
      continue;
    }
    if (!fields.has(key) || (key !== "seconds" && !nonempty(value))) fail("invalid " + key);
    if (["actor", "react", "focus"].includes(key) && !roster.has(value)) fail("unknown " + key + " " + value);
  }
  if (beat.camera) {
    if (!["hold", "detail", "follow", "reaction"].includes(beat.camera)) fail("invalid camera mode");
    if (beat.camera === "detail" && !beat.spatial?.give) fail("detail requires a named handoff");
    if (["follow", "reaction"].includes(beat.camera) && beat.spatial?.to) fail("preserve the interaction pair");
    if (beat.camera === "follow" && beat.focus && beat.focus !== beat.actor) fail("follow needs the moving actor");
  }
  if (beat.react === beat.actor) fail("reaction needs a different actor");
  return line;
}

export function applyBeats(ep, notes) {
  const directed = notes.filter((note) => Object.hasOwn(note, "beats"));
  if (!directed.length) return ep;
  const roster = castIds(ep.front);
  const source = new Map(ep.lines.map((l) => [l.id, l]));
  const overrides = new Map(),
    inserts = new Map();
  const bars = new Set(
    ep.lines
      .filter((l) => l.kind === "bar" && !l.recap && ![ep.roles?.scorecard, ep.roles?.coda].includes(l.segment))
      .map((l) => l.scene),
  );
  for (const { n, beats } of directed) {
    if (!bars.has(n) || !Array.isArray(beats) || !beats.length) throw new Error("Invalid beats at scene " + n);
    const cast = ep.lines.find((l) => l.kind === "cast" && l.scene === n)?.cast.items ?? [];
    const counts = new Map();
    for (const beat of beats) {
      const l = validate(beat, source, roster, n, ep.front.props ?? [], cast);
      const c = beat.crowd;
      if (c?.count !== undefined) {
        if (counts.has(c.group) && counts.get(c.group) !== c.count)
          throw new Error("Invalid direction: inconsistent crowd count");
        counts.set(c.group, c.count);
      }
      if (beat.line) {
        if (overrides.has(l.id)) throw new Error("Duplicate visual for " + l.id);
        overrides.set(l.id, { ...l, direction: beat });
      } else {
        // Keep CAST at the start of the scene even when a beat precedes its first voice.
        const anchor = l.kind === "bar" ? (ep.lines.find((x) => x.scene === n && x.kind === "cast") ?? l) : l;
        const list = inserts.get(anchor.id) ?? [];
        list.push({
          kind: "action",
          id: l.id + "_a" + (list.length + 1),
          scene: n,
          part: l.part,
          segment: l.segment,
          tags: [],
          text: beat.visual,
          seconds: beat.seconds,
          direction: beat,
        });
        inserts.set(anchor.id, list);
      }
    }
  }
  const lines = ep.lines.flatMap((l) => [overrides.get(l.id) ?? l, ...(inserts.get(l.id) ?? [])]);
  const parts = ep.parts.map((p) => ({ ...p, last: lines.findLast((l) => l.part === p.n)?.id ?? p.last }));
  const actions = lines.filter((l) => l.kind === "action");
  return {
    ...ep,
    lines,
    parts,
    stats: {
      ...ep.stats,
      action_lines: actions.length,
      action_seconds: +actions.reduce((s, l) => s + l.seconds, 0).toFixed(3),
    },
  };
}

function beatRole(line, cues) {
  if (line.dialogue) return "dialogue";
  if (line.direction?.spatial) return line.direction.spatial.give ? "handoff" : "movement";
  if (line.direction?.crowd) return "crowd";
  if (line.kind === "action") return "action";
  const roles = { CHOICE: "decision", FIGHT: "action", CLIFF: "consequence", HOOK: "setup", BEAT: "reaction" };
  const tag = Object.keys(roles).find((key) => line.tags?.includes(key));
  return tag ? roles[tag] : cues.length ? "performance" : "context";
}

// Keep the evidence for every recommendation. An unresolved pronoun is never a casting decision.
export function readScene(scene, front) {
  const names = new Map();
  for (const [id, person] of castIds(front)) {
    const actor = id === "you" ? id : person.id;
    const aliases = [id, typeof person.name === "string" && person.name.split(/\s+/)[0]].filter(Boolean);
    for (const alias of aliases) {
      const key = alias.toLowerCase();
      names.set(key, names.has(key) && names.get(key) !== actor ? null : actor);
    }
  }
  const actions = new Map(scene.actions.map((a) => [a.line, a.cues]));
  return scene.lines.map((l, i) => {
    const d = l.direction;
    const first = l.text
      .trim()
      .split(/[\s,.:!?]/)[0]
      .toLowerCase();
    const actor = d?.actor ?? l.speaker ?? names.get(first) ?? null;
    const cues = actions.get(l.id) ?? [];
    const tags = l.tags ?? [];
    const next = scene.lines[i + 1];
    const role = beatRole(l, cues);
    const review = [];
    if (!d && !actor && cues.length && /^(he|she|they)$/.test(first)) review.push("resolve subject");
    if (!d && !l.dialogue && tags.includes("FIGHT") && cues.length > 1) review.push("check silent action timing");
    if (l.dialogue && l.to && next?.dialogue && next.speaker !== l.to) review.push("check listener reaction");
    return {
      line: l.id,
      role,
      actor,
      focus: d?.focus ?? actor,
      ...(d?.camera ? { camera: d.camera } : {}),
      ...(d?.crowd ? { crowd: d.crowd } : {}),
      ...(d?.performance || d?.reaction ? { performers: performers(d) } : {}),
      react: d?.react ?? d?.spatial?.to ?? l.to,
      ...(d?.spatial ? { spatial: d.spatial } : {}),
      cues,
      source: d ? "authored" : "inferred",
      intent: d?.intent,
      review,
    };
  });
}

// Keep narration for the voice and captions. Only the visual instruction drives blocking.
export function visualLine(line) {
  return line.direction && line.kind === "narration"
    ? { ...line, spoken: line.text, text: line.direction.visual }
    : line;
}
