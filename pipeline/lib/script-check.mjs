// Non-writing preflight for Script Room. No episode folder, tracker, binding or Atlas usage updates.
import { parseScript, castIds } from "./script.mjs";
import { scriptSource } from "./script-source.mjs";
import { actSummary } from "./h3-writing.mjs";
import { checkPlaces } from "./atlas-sites.mjs";
import { checkContinuity } from "./continuity.mjs";
import { checkLayout } from "./layout.mjs";
import { scoreV7, scoreSummary, AXES, expectedWarnings } from "./score-v7.mjs";

function counts(p) {
  const nar = p.lines.filter(l => l.kind === "narration");
  const cast = castIds(p.front);
  const speakers = new Map();
  for (const l of nar) if (l.dialogue) speakers.set(l.speaker, (speakers.get(l.speaker) ?? 0) + 1);
  const parts = p.parts.map(({n, title, words}) => {
    const own = nar.filter(l => l.part === n);
    return {n, title, words, minutes: +(words / 162).toFixed(1),
      fights: own.filter(l => l.tags.includes("FIGHT")).length, dialogue: own.filter(l => l.dialogue).length};
  });
  return {words: p.stats.words, minutes: +(p.stats.words / 162).toFixed(1), parts,
    acts: [actSummary(p.lines, 1, 5), actSummary(p.lines, 6, 10)],
    speakers: [...speakers].map(([id, lines]) => ({id, lines, voice: id === "you" || !!cast.get(id)?.voice}))};
}

function scoreDetails(p, partial) {
  const f = p.front;
  if (partial || !f.scores?.expected || expectedWarnings(f.scores.expected).length || !Array.isArray(f.score_ledger) ||
      !f.score_ledger.length) return null;
  const r = scoreV7(f, p.lines.filter(l => l.kind === "narration"), {scoreSegment: p.roles.scorecard});
  const entries = (axis, delta) => r.ledger.filter(row => String(row?.axis).toLowerCase() === axis && Number(row?.delta) === delta).length;
  return {summary: scoreSummary(r), ledger: r.ledger.length, advice: r.advice,
    evidence: AXES.map(axis => ({axis, plus: entries(axis, 1), minus: entries(axis, -1)}))};
}

function contract(p, stage, partial) {
  const f = p.front;
  const {errors} = scriptSource(p, {stage});
  if (!errors.length && (f.production_method !== "H3" || !/^H3-E\d{3}$/.test(f.story_id ?? "") || f.world?.id !== "W01"))
    errors.push("Use production_method: H3, story_id: H3-E### and world.id: W01.");
  if (f.ep != null) errors.push("Remove the legacy ep field from the H3 story.");
  if (f.format && (partial ? !/^one[ -]?video$/i.test(f.format) : f.format !== "one-video"))
    errors.push("Expected format: one-video.");
  if (stage === "production") {
    if (f.status !== "locked" && String(f.status).toLowerCase() === "locked")
      errors.push("Use lowercase status: locked for the Script Room handoff.");
    const date = String(f.locked_on ?? "");
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date) errors.push("Missing or invalid locked_on date (YYYY-MM-DD).");
  } else if (f.status != null && !["draft", "locked"].includes(f.status)) errors.push("Expected status: draft or locked.");
  if (!partial && (!Array.isArray(f.parts) || f.parts.length !== 10))
    errors.push("The complete frontmatter needs ten parts.");
  if (!partial && (p.parts.length !== 10 || p.parts.some((part, i) => part.n !== i + 1 || !part.words)))
    errors.push("The complete script needs ten nonempty Part headings in order.");
  if (!p.stats.narration_lines) errors.push("Missing script narration.");
  return errors;
}

export async function checkScript(md, stage, {all = false} = {}) {
  const notes = [];
  const p = parseScript(md, {stage, onRepair: note => notes.push(note), includeProductionNotes: all || stage === "production"});
  const f = p.front;
  const partial = stage === "draft" && p.parts.length < 10;
  const errors = contract(p, stage, partial);
  const atlas = checkPlaces(f, p.lines);
  const cont = await checkContinuity(f, p.lines);
  const layout = checkLayout(f, p.lines);
  const score = scoreDetails(p, partial);
  const warnings = [...notes, ...p.warnings, ...atlas.warnings, ...cont.warnings, ...layout.warnings];
  if (!f.combat?.level) warnings.push("Missing combat.level");
  if (!partial && !atlas.places.length) warnings.push("Missing building_map place references.");
  return {id: f.story_id, title: f.title, errors, warnings,
    advice: [...cont.advice, ...layout.advice, ...(score?.advice ?? [])],
    deferred: partial ? ["Unwritten Parts, unfinished acts, ending, scorecard and score ledger"] : [],
    counts: counts(p), score, places: {sites: atlas.places.filter(x => x.site).map(x => x.site.id),
      proposed: atlas.places.filter(x => x.new).length, needs: atlas.needs.map(n => ({kind: n.kind, what: n.what}))},
    layout: {used: layout.used, places: layout.places.length, stage: layout.stage.length, props: layout.props.length,
      loadout: Object.keys(layout.loadout), fortify: layout.fortify.length, needs: layout.needs.map(n => n.ref || n.what)}};
}
