# Gate lean (owner 2026-12-08)

## Why
- Cost: gate runs + the fix turns after a failure ≈ 25 % of an episode's tokens (gate audit 2026-12-03, 21 days of transcripts);
  fight agents ran the gates a median 21 times each.
- Value, measured blind on H2-E045 (2026-12-08):
  - **p08, 5 calm shots:** the IDLE fixes were removed and re-rendered. In 4 of 5 windows there was no visible difference. In 1 window
    the fixed version was worse: `brace` turned into a combat crouch with the shovel raised during a calm explanatory line (sh_s8_034).
  - **Fight F09, 19 shots, three versions:** the raw fight-agent draft, the draft after `part-gates --fix`, and the shipped cut.
    A blind viewer ranked them shipped > raw ≥ fixers-only.
    - The fixers were neutral. They won one window and lost one: `unreach` inserted a 0.2 s step that walks Tobias into the dead,
      with the pitchfork pointing backwards (sh_s3_053). That loss is in the shipped video.
    - The shipped cut's wins came from review and story work (allies fighting on the line, barrier panels for the chain, a map card
      over a frozen talk shot), not from gates. Its one loss was the shot where 11 `struggle` steps were added and became a clump.
    - All three versions kept misses that no gate sees: a pitchfork held backwards, an ally's weapon through the hero, the hero idle
      at 28 s, a door too small to read, people cut by the frame edge, "head in his hands" never drawn.
- Owner verdict: the shipped cut is only ~5–10 % better than the raw draft, which is not worth the time and tokens.

## What changed (`pipeline/h2/part-gates.mjs`)
| Tier | Gates / codes | Behaviour |
|---|---|---|
| **BLOCK** (✗, exit 1) | validate errors · pop-check · carry (POP / JUMP / STATE) · cross-check · pose-pops · the kit gates (injury, push, stealth, weather, dark, boat, board, saddle, lock, bound, fire) · fight-read **FLIP / JITTER** · any gate crash | must be fixed |
| **ADVICE** (not a fail) | threat-check · director-check · fight-read SLOW / SKATE / OVERLAP / RUSH / FIRE · action-detail · fight-tempo · fight-level · fight-variety · reach-check · tired-check | printed under `advice` (≤ 4 rows per gate) as places to look; fix only what a viewer would notice, with a motivated move |

- `--fix` runs only the breakage fixers: unpop · unthrough · unjig · unjump. unread · unslow · unidle · untempo · unreach run only with
  `--fix-all` (or `--strict --fix`).
- `--strict` restores the old behaviour, where every failing gate blocks.
- Briefs: PLAN / FIGHT / REVIEW and the four `.claude/agents/h2-*.md` allow **at most two part-gates runs** per part or fragment:
  `--fix`, one hand-fix batch, then a confirm run. The reviewer becomes the viewer pass, with REVIEW_BRIEF check H "What no gate sees".
- `h2-merge` is unchanged: it always printed gate rows as `!` warnings and never stopped on them.
- The owner fight rules (`docs/fight-rules.md`) stay binding as writing rules. Only their enforcement loop changed.

## Measuring
Compare the next episode built under gate lean with E041 / E045 using `node pipeline/token-report.mjs`. Also watch the owner's notes:
if an advice code keeps showing up as a real complaint (for example a blow that visibly misses), promote that code to BLOCK in
`BLOCK_CODES` / move the gate out of `ADVISE`. Keep that change small and name the timestamp of the complaint.
