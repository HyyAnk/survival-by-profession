// Scoring v7 (owner 2026-12-11): the job's profile is the EXPECTED score (the stereotype the [BET] names); the locked
// script then PROVES each axis up or down from its own scenes. Writing Rules v6.8 A6, docs/scoring-v7.md.
//
//   scores:
//     expected: { trapped: 3, breakout: 1, together: 4, index: 25, label: EXPENDABLE }   # Job Profiles row, unchanged
//     trapped: 5, breakout: 4, together: 6, index: 48, label: FUNCTIONAL                 # = scoreV7(...) — the proved score
//     profile: 25, story_adj: 23                                                         # kept for older readers
//   score_ledger:                                                                        # one line of proof = ±1 on one axis
//     - { axis: breakout, delta: +1, part: 7, day: 39, why: "opens the 1874 tunnel with the parish keys", quote: "the keys still turned" }
//     - { axis: trapped, delta: -1, part: 3, day: 15, why: "waits three seconds with the gun, Jory dies", quote: "three seconds" }
//
// Rules: delta is +1 or −1; the part lies inside the axis's act (TRAPPED Parts 1–5, BREAKOUT 6–10, TOGETHER 1–10); the quote
// is words of that part; an axis moves at most ±3; the index moves round(ΣΔ × 10 / 3) and never more than ONE label step
// from the expected label; at least one −1 (every job pays for its weak side somewhere).

export const LABELS = [
  [0, 19, "LIABILITY"],
  [20, 39, "EXPENDABLE"],
  [40, 59, "FUNCTIONAL"],
  [60, 79, "ASSET"],
  [80, 99, "ESSENTIAL"],
];
export const AXES = ["trapped", "breakout", "together"];
export const AXIS_PARTS = { trapped: [1, 5], breakout: [6, 10], together: [1, 10] };
export const AXIS_MAX = 3;

const bandOf = (i) => Math.max(0, LABELS.findIndex(([lo, hi]) => i >= lo && i <= hi));
export const labelOf = (i) => LABELS[bandOf(Math.round(Number(i)))][2];
const norm = (s) => String(s ?? "").toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
const isInt = (v) => Number.isInteger(Number(v)) && v !== "" && v != null;

/** true when the frontmatter uses scoring v7 (an `expected` block or a ledger) */
export const usesV7 = (front) => !!(front?.scores?.expected || Array.isArray(front?.score_ledger));

export function expectedWarnings(E) {
  const warnings = [];
  for (const k of AXES) if (!isInt(E[k]) || E[k] < 1 || E[k] > 10) warnings.push(`scores.expected.${k} must be a whole number 1–10 (the job's Job Profiles row)`);
  if (!isInt(E.index) || E.index < 1 || E.index > 99) warnings.push("scores.expected.index must be a whole number 1–99 (the job's profile score /100)");
  else if (E.label && String(E.label).toUpperCase() !== labelOf(E.index)) warnings.push(`scores.expected.label is ${E.label} but ${E.index}/100 reads ${labelOf(E.index)}`);
  return warnings;
}

/**
 * Compute the proved score from the expected score + the ledger.
 * lines (optional) = parsed narration lines [{ text, part, segment }] — quotes are looked up there; scoreSegment = the
 * scorecard's segment number (its lines are checked for the "Expected … / Proved …" read-out).
 * Returns { expected, deltas, axes, index, label, steps, ledger, warnings, advice }.
 */
export function scoreV7(front, lines = null, { scoreSegment = null } = {}) {
  const E = front?.scores?.expected || {};
  const warnings = expectedWarnings(E), advice = [];
  const ledger = Array.isArray(front?.score_ledger) ? front.score_ledger : [];
  if (!ledger.length) warnings.push("score_ledger is empty — scoring v7 proves every point up or down with a line of the script");
  const deltas = Object.fromEntries(AXES.map((k) => [k, 0]));
  const byPart = new Map();
  if (lines) for (const l of lines) if (l.part != null && (scoreSegment == null || l.segment !== scoreSegment)) byPart.set(l.part, (byPart.get(l.part) || "") + " " + norm(l.text));
  let minus = 0;
  ledger.forEach((r, i) => {
    const at = `score_ledger[${i}]${r?.axis ? ` (${r.axis})` : ""}`;
    if (!r || typeof r !== "object") return warnings.push(`${at}: write { axis, delta, part, day, why, quote }`);
    const axis = String(r.axis || "").toLowerCase();
    if (!AXES.includes(axis)) return warnings.push(`${at}: axis must be trapped, breakout or together`);
    const d = Number(r.delta);
    const okD = d === 1 || d === -1;
    if (!okD) warnings.push(`${at}: delta must be +1 or -1 (one proof = one point)`);
    const part = Number(r.part), [lo, hi] = AXIS_PARTS[axis];
    if (!isInt(part) || part < lo || part > hi) warnings.push(`${at}: part ${r.part ?? "?"} is outside the ${axis.toUpperCase()} act (Parts ${lo}–${hi})`);
    if (!String(r.why || "").trim()) warnings.push(`${at}: why is empty — say what the job did (or failed to do) on screen`);
    const q = norm(r.quote);
    if (!q) warnings.push(`${at}: quote is empty — copy a few words of the line that proves it`);
    else if (lines && byPart.size && !(byPart.get(part) || "").includes(q)) warnings.push(`${at}: quote "${String(r.quote).slice(0, 50)}" is not in Part ${part}`);
    if (!okD) return;
    deltas[axis] += d;
    if (d < 0) minus++;
  });
  if (ledger.length && !minus) warnings.push("score_ledger has no -1 — every job pays for its weak side somewhere (Writing Rules v6.8 A6)");

  const axes = {};
  for (const k of AXES) {
    if (Math.abs(deltas[k]) > AXIS_MAX) warnings.push(`${k.toUpperCase()} moves ${deltas[k] > 0 ? "+" : ""}${deltas[k]} — at most ±${AXIS_MAX} per axis`);
    const dk = Math.max(-AXIS_MAX, Math.min(AXIS_MAX, deltas[k]));
    deltas[k] = dk;
    axes[k] = Math.max(1, Math.min(10, Number(E[k] || 0) + dk));
    deltas[k] = axes[k] - Number(E[k] || 0); // a point past 10 (or under 1) moves nothing, on the bar or in the index
  }
  const sum = AXES.reduce((a, k) => a + deltas[k], 0);
  const e = Number(E.index) || 0;
  const b = bandOf(e);
  const lo = LABELS[Math.max(0, b - 1)][0], hi = LABELS[Math.min(LABELS.length - 1, b + 1)][1];
  const raw = e + Math.round((sum * 10) / 3);
  const index = Math.max(Math.max(1, lo), Math.min(Math.min(99, hi), raw));
  if (raw !== index) advice.push(`the ledger would give ${raw}/100; capped at ${index} (one label step from ${labelOf(e)})`);
  const label = labelOf(index);
  const steps = bandOf(index) - b;

  // the frontmatter must carry the computed numbers (the video reads them as written)
  const S = front?.scores || {};
  for (const k of AXES) if (S[k] != null && Number(S[k]) !== axes[k]) warnings.push(`scores.${k} is ${S[k]} — the ledger gives ${axes[k]} (expected ${E[k]} ${deltas[k] >= 0 ? "+" : ""}${deltas[k]})`);
  if (S.index != null && Number(S.index) !== index) warnings.push(`scores.index is ${S.index} — the ledger gives ${index}/100`);
  if (S.label != null && String(S.label).toUpperCase() !== label) warnings.push(`scores.label is ${S.label} — ${index}/100 reads ${label}`);
  for (const k of [...AXES, "index", "label"]) if (S[k] == null) warnings.push(`scores.${k} missing — write the proved value (${k === "label" ? label : k === "index" ? index : axes[k]})`);

  // the scorecard reads both: "Expected: Expendable, twenty-five. Proved: Functional, forty-eight."
  if (lines && scoreSegment != null) {
    const sc = lines.filter((l) => l.segment === scoreSegment).map((l) => norm(l.text)).join(" ");
    if (sc && !/\bexpected\b/.test(sc)) warnings.push(`> SCORECARD has no "Expected: ${cap(labelOf(e))}, …" line — v7 reads the expected score, then the proved one`);
    if (sc && !/\bproved\b/.test(sc)) warnings.push(`> SCORECARD has no "Proved: ${cap(label)}, …" line`);
  }
  return { expected: { ...E, label: E.label || (isInt(E.index) ? labelOf(E.index) : undefined) }, deltas, axes, index, label, steps, ledger, warnings, advice };
}

const cap = (s) => String(s).charAt(0) + String(s).slice(1).toLowerCase();

/** one-line summary for tools: "EXPENDABLE 25 → FUNCTIONAL 48 · TRAPPED 3→5 · BREAKOUT 1→4 · TOGETHER 4→6" */
export function scoreSummary(r) {
  const E = r.expected || {};
  const ax = AXES.map((k) => `${k.toUpperCase()} ${E[k]}→${r.axes[k]}`).join(" · ");
  return `${String(E.label || "?").toUpperCase()} ${E.index ?? "?"} → ${r.label} ${r.index} · ${ax}`;
}
