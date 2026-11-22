// Shorts units — what each Short covers on the long video. Normally one Short per script part. A part longer than the
// Shorts limit can be split and slow spans can be left out (owner 2026-10-25, H2-E010: every Short ≤ 180 s, split at a scene
// break instead of speeding up), set by Claude in youtube.json:
//   "short_plan": {
//     "split":  { "1": ["sh_s1_042"] },            // part 1 → two Shorts, the second starts with this shot
//     "skip":   ["sh_s2_021", "sh_s9_037"],         // shots left out of the Shorts (their picture and narration)
//     "titles": { "2": "The Lounge" }               // header title of a Short (by its number), default = the part title
//   }
// With a split the Shorts are numbered 1…N in story order (header "PART N", file _partNN, short_covers[].part = N).

/** Part range on the long video: from the first shot of the part (chapter card included) to the next part. */
// H2-E033 engine pass R: a sequel's "Previously" opening (the PREVIOUSLY scene: series_open card + [RECAP] shots) belongs to no Short —
// the Part 1 Short starts where the new story does (docs/series-sequel.md §5)
// opening frame F4 (README 2026-11-19, H2-E030 v06): the "> EXHIBIT" scene ([EXHIBIT] lines) belongs to no Short either
const isRecap = (s, plan) => s.layout === "series_open" || ["RECAP", "EXHIBIT"].some((t) => (s.tags || []).includes(t)) || /^(PREVIOUSLY|EXHIBIT)\b/i.test(String(plan.scenes?.[String(s.scene)]?.bar || ""));
export function partRange(p, plan, tl) {
  const own = plan.shots.filter((s) => s.story_part === p.n && !isRecap(s, plan));
  if (own.length) return { start: Math.min(...own.map((s) => s.start)), end: Math.max(...own.map((s) => s.end)) };
  const es = tl.entries.filter((e) => e.part === p.n);
  return { start: Math.max(0, es[0].start - 0.3), end: (es[es.length - 1].end ?? es[es.length - 1].start) + 0.8 };
}

/** [{ n, part, start, end, title, skip: [[a, b], …] (long-video seconds) }] */
export function shortUnits(ep, plan, tl, Y = {}) {
  const P = Y.short_plan || {};
  const byId = Object.fromEntries(plan.shots.map((s) => [s.id, s]));
  const units = [];
  for (const p of ep.parts || []) {
    const { start, end } = partRange(p, plan, tl);
    const at = [].concat(P.split?.[p.n] || P.split?.[String(p.n)] || []).map((id) => {
      if (!byId[id]) throw new Error(`short_plan.split: no shot ${id}`);
      return byId[id].start;
    }).filter((t) => t > start + 1 && t < end - 1).sort((a, b) => a - b);
    const b = [start, ...at, end];
    for (let i = 0; i + 1 < b.length; i++) units.push({ part: p, start: b[i], end: b[i + 1], piece: i + 1, pieces: b.length - 1 });
  }
  const split = units.length !== (ep.parts || []).length;
  units.forEach((u, i) => {
    u.n = split ? i + 1 : u.part.n;
    u.title = P.titles?.[u.n] || P.titles?.[String(u.n)] || u.part.title;
    u.skip = (P.skip || []).map((id) => {
      if (!byId[id]) throw new Error(`short_plan.skip: no shot ${id}`);
      return byId[id];
    }).filter((s) => s.start >= u.start - 0.01 && s.end <= u.end + 0.01).map((s) => [s.start, s.end]).sort((x, y) => x[0] - y[0]);
  });
  return units;
}
