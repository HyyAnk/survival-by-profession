// Writing Rules v6.8. The Picker's ten tracker IDs are not the eight on-screen numbers.
import { expectedWarnings, scoreV7 } from "./score-v7.mjs";

const ruleParts = [1, 2, 3, 4, 6, 7, 8, 9];
const words = text => text.trim().split(/\s+/).length;

function cardWarnings(lines, parts, partial) {
  const cards = lines.filter(l => l.kind === "card" && l.card.type === "rule");
  const warnings = [];
  for (const [index, part] of ruleParts.entries()) {
    if (partial && !parts.some(p => p.n === part)) continue;
    const own = cards.filter(l => l.part === part);
    if (own.length !== 1 || own[0].card.n !== index + 1)
      warnings.push(`B1: Part ${part} needs exactly one @ RULE · ${index + 1}, found ${own.map(l => l.card.n ?? "?").join(", ") || "none"}`);
  }
  for (const l of cards) if (!ruleParts.includes(l.part))
    warnings.push(`B1: unexpected @ RULE in Part ${l.part} (${l.id})`);
  return warnings;
}

function sentenceWarnings(nar) {
  const warnings = [];
  for (const l of nar) {
    if (l.dialogue) continue; // The separate dialogue-line limit applies instead.
    const limit = l.tags.some(tag => tag === "FIGHT" || tag === "DANGER") ? 15 : 25;
    for (const sentence of l.text.trim().split(/(?<=[.?!])\s+/)) {
      const n = words(sentence);
      if (n > limit) warnings.push(`B2: sentence of ${n} words in ${l.id} (limit ${limit})`);
    }
  }
  return warnings;
}

function scoreWarnings(front, nar, scoreSegment, partial) {
  if (partial) return front.scores?.expected ? expectedWarnings(front.scores.expected) : [];
  if (!front.scores?.expected) return ["A6: scores.expected missing — copy the Job Profiles row before scoring v7"];
  const result = scoreV7(front, nar, {scoreSegment});
  const warnings = [...result.warnings];
  if (!front.scores.expected.label) warnings.push("A6: scores.expected.label missing");
  if (front.scores.profile != null && Number(front.scores.profile) !== Number(front.scores.expected.index))
    warnings.push("A6: scores.profile differs from scores.expected.index");
  const delta = result.index - Number(front.scores.expected.index);
  if (front.scores.story_adj != null && Number(front.scores.story_adj) !== delta)
    warnings.push("A6: scores.story_adj must be proved minus expected index");
  return warnings;
}

export function writingWarnings({front, lines, parts, nar, scoreSegment, partial}) {
  const warnings = [...cardWarnings(lines, parts, partial), ...sentenceWarnings(nar),
    ...scoreWarnings(front, nar, scoreSegment, partial)];
  if (!/\bF\s*[1-5]\b/i.test(String(front.opening?.frame ?? "")))
    warnings.push("A3: opening.frame must be F1, F2, F3 or F5.");
  if (!partial && (!Array.isArray(front.mass_kill) || front.mass_kill.length < 2))
    warnings.push("A4: record both major turning points in mass_kill.");
  if (!partial && !front.loadout) warnings.push("A4: loadout missing");
  if (/\b(beard|stubble|moustache|mustache|goatee)\b/i.test(front.protagonist?.look ?? ""))
    warnings.push("A5: protagonist look includes facial hair");
  for (const person of [front.protagonist, front.heroine, ...[].concat(front.supporting ?? [], front.companions ?? [], front.extras ?? [])])
    if (/\bbelly\b/i.test(person?.look ?? "")) warnings.push("A5: no belly / round body (" + (person.name ?? person.who ?? "character") + ")");
  return warnings;
}

export function actSummary(lines, from, to) {
  const own = lines.filter(l => l.part >= from && l.part <= to);
  const nar = own.filter(l => l.kind === "narration");
  return {words: nar.reduce((n, l) => n + words(l.text), 0),
    fights: nar.filter(l => l.tags.includes("FIGHT")).length,
    status: own.filter(l => l.kind === "card" && l.card.type === "status").length};
}

export function actWarnings(lines, through) {
  const warnings = [];
  for (const [act, end, minimum, fights, low, high] of [[1, 5, 3800, 4, 6, 8], [2, 10, 2300, 1, 4, 6]]) {
    if (through < end) continue;
    const stats = actSummary(lines, end - 4, end);
    if (stats.words < minimum) warnings.push(`A1: Act ${act} has ${stats.words} words (minimum ${minimum})`);
    if (stats.fights < fights) warnings.push(`A4: Act ${act} has ${stats.fights} [FIGHT] passages (minimum ${fights})`);
    if (stats.status < low || stats.status > high) warnings.push(`A4: Act ${act} has ${stats.status} @ STATUS cards (expected ${low}–${high})`);
  }
  return warnings;
}
