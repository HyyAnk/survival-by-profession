# Scoring v7: expected → proved (owner 2026-12-11)

Why: scoring v6 copied the three axes from the tracker's Job Profiles row and let the story move only the /100 index by ±3.
The scorecard then often contradicted the story it closed (H2-E045 parish priest: he led thousands up the ramps, opened the
1874 tunnel and put down about 800 dead, then the narrator read "Breakout: one out of ten … Expendable, twenty-seven").
Story adj sat at +2 / +3 in most v6 files: the cap was binding.

v7 keeps the Job Profiles row as the **expected** score (the stereotype the `[BET]` names) and lets the locked script
**prove** each axis up or down from its own scenes. Writing rule: Writing Rules v6.8 A6 (Drive; copy in the Script Room
`rules/drive/Writing_Rules_v6.md`). Format contract: Drive `00_README.md`, Format changes 2026-12-11.

## Frontmatter

```yaml
scores:
  expected: { trapped: 3, breakout: 1, together: 4, index: 25, label: EXPENDABLE }   # Job Profiles row, never edited
  trapped: 5
  breakout: 4
  together: 6
  index: 48
  label: FUNCTIONAL          # the proved values: what the video shows
  profile: 25                # = expected.index (older readers)
  story_adj: 23              # = index − profile (tracker column AS)
score_ledger:
  - { axis: breakout, delta: +1, part: 7, day: 39, why: "opens the 1874 tunnel with the parish keys", quote: "the keys still turned" }
  - { axis: trapped, delta: -1, part: 3, day: 17, why: "waits three seconds with the gun; Jory dies", quote: "three seconds" }
```

## Rules (`pipeline/lib/score-v7.mjs`, used by ingest and by the Script Room's `tools/check.mjs`)

- One ledger line = one proof = `delta` +1 or −1 on one axis. TRAPPED proofs come from Parts 1–5, BREAKOUT from 6–10,
  TOGETHER from 1–10. `quote` must be words of that part (checked against the parsed narration).
- +1: the job's own skill or knowledge solves a real problem on screen. −1: the job's weak side costs (a death, a lost zone,
  a broken line), or he lives only through others or luck at a deciding moment. At least one −1 per story.
- Axis = expected + its ledger sum, at most ±3, kept in 1–10 (a point past 10 moves nothing).
- Index = expected index + round(Σ axis moves × 10 / 3), kept within ONE label step of the expected label, 1–99.
- Ingest warns when `scores.*` differ from the computed values, on a bad ledger line, and when the SCORECARD lacks the
  "Expected: … Proved: …" line. Files without `scores.expected` / `score_ledger` keep scoring v6 (finished H2 episodes).

## Video

- The SCORECARD narration reads the proved axes ("Trapped: five out of ten."), then
  `"Expected: Expendable, twenty-five. Proved: Functional, forty-eight."`, then the bet answer and "The <job> file closed."
- `lib/overlays.mjs` `scorecard()`: each row takes `was` (expected): hatched ghost cells for the expected score, ink cells
  for kept points, red cells for points the story proved, hatched empty cells for points it lost, a ▲n / ▼n chip by the
  number. `expected: { text, at }` types an "EXPECTED · LABEL · x/100" line under the stamp; a red line strikes it as the
  proved stamp lands. `h3/overlays.mjs` fills both from `scores.expected` and times them on the words "Expected" / "Proved".
- File-closed card VERDICT and YouTube notes show the proved score (notes add "expected …").
