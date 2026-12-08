# H2 — fight readability pass (fresh agent, 1–3 parts)

Gate lean (owner 2026-12-08, `docs/gate-lean.md`): this pass runs only when the owner asks for it. Inside `part-gates` only FLIP and
JITTER block; OVERLAP / SKATE / RUSH / SLOW / FIRE are advice — fix them here only where the frames show a viewer would notice.

Owner 2026-11-23 (H2-E018): "the fights look chaotic, the figures move erratically, not like a normal fight". Motion 44 already
stops figures spinning on short steps (`guide/everyday-acting.md` "Motion 44"). What is left is BLOCKING in the plan, measured by
`node pipeline/h2/fight-read.mjs <ep dir> --part N` (what the engine draws, 30 fps):
- **OVERLAP** two living figures stand inside each other (a hero inside an ally, a group heaped on one spot) → spread them: a fight
  reads when each figure has its own spot, the hero and his target in clear profile, allies a step to the side / behind (other depth
  line), never on the same x. Keep where the narration needs them.
- **FLIP** a figure turns round twice within 1.2 s → give it one facing for the beat: `face` on the go / a `face` step only where it
  really turns to a new threat; `back: true` for backing off.
- **SKATE** a figure glides > 0.45 × its height without stepping (a held pose moved by a go with `pose`, a long `slide`, a step-in from
  too far) → put the figure in reach before the blow, or walk it there (a gait `go`), never slide it.
- **RUSH** faster than a sprint → longer `dur`, or start closer.
- **JITTER** a figure fidgets while it waits (gos back and forth, walking in place, one pose whose aim rocks, the head flipping side to
  side) → ONE `brace` step (steady ready stance) or a real reaction (raise the weapon, flinch back once, step in to line up the blow);
  `node pipeline/h2/unjig.mjs <ep> --parts N --write` converts the runs (guide/everyday-acting.md "Brace").
- **FIRE** a round passes through an ally → move the ally out of the line or the shooter to another angle (CLAUDE.md: the hero ducks
  out of allies' fire).

Rules that still hold: fights relentless (no idle > 0.4 s under threat), every blow reaches, combat levels, variety, armed allies fight,
continuity "one place = one take" (`node pipeline/h2/carry.mjs <ep> --check --parts N` must stay 0 POP / JUMP / STATE: if you move a
figure at the START of a shot, move it the same way at the END of the shot before; if you move it at the end, the next shot starts
there). Never change shot ids, timing, narration, plates.

## Work
1. `node pipeline/h2/fight-read.mjs <ep> --check --part N --report` → the list (shot, mm:ss, who, what).
2. `node pipeline/h2/part-pack.mjs <ep> --part N --from <id> --to <id>` for the words + % CAST; edit only `h2/parts/pNN.json` (back it
   up first to `h2/parts/_bak_read_pNN.json`).
3. After each batch: `node pipeline/h2/part-gates.mjs <ep> --part N --only fight-read,carry,reach-check` (fight-read reads the part
   files on disk + the carry pass in memory); once at the end the full `part-gates.mjs <ep> --part N` (validate, pop-check and the
   rest in ONE call). Read a shot with `shot-inspect.mjs <ep> <ids>`, edit with Edit (never `node -e` / `python << EOF` patches).
   Several agents work at once: NEVER run merge.mjs / h2-merge / build / render (they write shots.json).
4. Look at ≤ 4 fixed shots: `node pipeline/h2/preview.mjs <ep> --file h2/parts/pNN.json --shots <ids> --tag rNN --at 0,0.25,0.5,0.75,0.97`.
5. Report: what you fixed (shot + mm:ss), what you left and why (a false alarm: say why), weak spots.
