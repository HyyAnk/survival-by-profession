# Opening hook

**H3 · Writing Rules v6.8 A3.** Use the recorded Picker result. F1 uses a single 8–15 word `[COLD]` line, its bar, `% CAST` and `cold_open` metadata. Repeat the line at the payoff. F2 opens directly, F3 uses a clock, F5 uses the audience's advance knowledge. F4 is retired. Sequels use F2 after PREVIOUSLY. Keep the first two Day 0 lines and the professional stakes clear.

## Historical H2 prompt (2026-11-18)

The rest of this document records H2 examples. Its mandatory cold open, 3–5 lines and H2 production steps do not apply to H3.

Owner, 2026-11-18: the openings of the non-fighting jobs (chef, electrician, unemployed …) lack the thrilling high point that makes a
viewer decide to stay. Review of H2-E030 / E035 / E037 Part 1 against H2-E033: the danger is there from line 1, what is missing is
(1) a spectacle in the first seconds (the job's big payoff, the mass kill, only comes around Day 30–50), (2) the first kill does not use
the job (E037: a fire extinguisher, E030: a coat stand), (3) a run of 5–6 `[WIDE]` postcard lines right after the attack lets the
tension out while the hero only watches, (4) ORDINARY fights are weaker by design, and fear / near misses are not used to replace power.

**Video-team note (not for the script agent) — pipeline support built 2026-11-18:**
- Ingest (`pipeline/lib/script.mjs`): tag `[COLD]`, the bar `> COLD OPEN · DAY N · HH:MM · PLACE` (`cold: true, cold_day`, no `day`: no
  day card, the day count is not moved), the Part 1 `[HOOK]` = the first line after it, `episode.json → story.cold_open`; warnings
  (`openingChecks`): no cold open for a T ≤ 1 hero, cold scene not first / > 1 / in a sequel, 3–5 lines ≤ 16 words, no clock time,
  `cold_open.day` ≠ the bar, no later scene on that day, no payoff line repeated word for word there, first fight of Part 1 without a
  `[JOB:*]` beat (T ≤ 1 only), > 2 `[WIDE]` in a row before the first fight scene ends.
- Timing (`tts.py`): the first story bar after the cold open gets the card "<N> DAYS EARLIER / DAY 0" (`voice.cold_open_card_s`, default
  2.4 s; timeline `day_card_earlier`) → shots.json `day_card.earlier` → `build.mjs` + `overlays.mjs dayCard(…, earlier)`: the kicker types
  in on black, DAY 0 slams at 0.95 s; sound: typing + hit. The cold scene's Situation Bar reads "DAY 30 · 21:03 · PLACE" (no "COLD OPEN").
  `[COLD]` lines: own shot each (plan.mjs) and voiced like `[DANGER]` (tts_chatterbox.py).
- Planning: `part-pack` prints the cold open (Part 1) and "COLD OPEN SOURCE" + payoff shots (the later part); cold shots re-stage the
  later shots with `src` + `node pipeline/h2/cold-open.mjs <ep>`; h2-merge flags stale / never-imported cold shots — guide/set-pieces.md
  "Cold open".
- Chapters: none extra — Part 1's chapter "Day 0 · <title>" at 0:00 covers the cold open. No Shorts (owner
  2026-12-11): nothing in the script is written or limited for a Short.

Copy everything below the line into the script agent. It adds one frontmatter field (`cold_open`), one opening scene at the top of
Part 1 and six rules for the first minute. It works alongside the combat-level rules (2026-11-08) and the fight-writing rules
(2026-11-06), which still apply. Old scripts still ingest unchanged.

---

## New Writing Rule: THE FIRST MINUTE MUST GRIP, ESPECIALLY FOR A NON-FIGHTING JOB (owner, 2026-11-18)

Context: a viewer decides in the first 30–60 seconds whether to keep watching. A soldier or an assassin brings the spectacle with
them: guns, explosions, ten dead dropped in one breath. A chef, an electrician or a teacher does not. Their big moment, the job turned
into a weapon (the mass kill), comes around Day 30–50, far too late for that decision. And an ORDINARY hero fights roughly by design,
so the first fight cannot carry the opening on power alone. From now on the opening borrows the big moment from later (a cold open)
and makes the first minute run on fear, the job and a ticking clock instead of power.

### 1. Who needs it

- **Required** for every hero whose job is not a fighting job: the combat rubric's **T ≤ 1** (every ORDINARY hero, plus SKILLED heroes
  without real combat training such as a firefighter, a construction worker or a crane operator).
- **Optional** for fighting jobs (T ≥ 2: soldier, commando, SWAT, police, bodyguard, assassin, martial-arts teacher, hunter …). Their
  Day 0 already carries the spectacle; use a cold open only when the story has a much bigger moment later.
- **Sequels:** the `> PREVIOUSLY` recap stays first; no cold open in a sequel.
- **Rules 3–8 below apply to every script**, fighting job or not.

### 2. The frontmatter field

```yaml
cold_open: { day: 30, from: "the Thunderhead launch (the mass kill)", cut: "his hand pulls the launch lever; cut before the train comes" }
```

- `day`: the day of the borrowed moment. It must be a scene that the script tells in full later, at that day.
- `from`: which scene it is (the mass kill, the biggest rescue, the climax of Act 2 …).
- `cut`: the exact moment the cold open stops, before the outcome.

### 3. The cold open (top of Part 1, before the Day 0 bar)

```
### Part 1 · <title>
> COLD OPEN · DAY 30 · 21:03 · THE THUNDERHEAD CANYON
% CAST · You (electrician, at the launch control box) · Nell (up the speaker tower) · about 340 dead packing the canyon · total 342
Three hundred and forty dead pack the launch canyon, and every one is coming for you. [COLD]
Your hand is on the launch lever; the storage banks are still charging. [COLD]
The first of them hits the control-box glass, and it cracks. [COLD]
The needle touches full, and you pull. [COLD]
> DAY 0 · 20:58 · THE HALO CABIN
% CAST · …
You are an electrician, and the man locked in this cabin with you is turning. [HOOK]
…
```

- **3–5 lines, 15–25 seconds, 6–16 words a line, present tense**, every line tagged `[COLD]`, under one `> COLD OPEN · DAY N · HH:MM ·
  PLACE` bar (the same day, clock time and place as the later scene it borrows) with its own `% CAST` line (and `% STAGE` when it is a
  fight).
- **Pick the biggest moment the JOB makes possible** — ideally the mass kill or the job-based set piece, else the biggest rescue or
  stand of Act 2. It must show the job as the weapon: the viewer has to think "how does an electrician end up there?".
- **The hero is in mortal danger in it**, close to the threat, not watching from far away.
- **Cut BEFORE the outcome** (`cut`): the lever pulled but no train yet, the oil poured but not yet lit, the door opening. Never show who
  lives, never answer the mystery, never show the cost.
- **No setup, no explanation:** no names introduced, no "this is how it happened", no "my name is". The viewer does not need to
  understand it, only to want it.
- **The later scene pays it off:** when the story reaches that day, repeat ONE of the cold-open lines word for word (the video team
  re-uses the same pictures there, and the viewer recognises the moment), then go past the cut.
- The video team adds the silent card "<N> DAYS EARLIER" between the cold open and the Day 0 bar; do not narrate it.

### 4. Line 1 of Day 0 (the `[HOOK]`): the hero is IN the danger

The first Day-0 line names the job AND puts the threat on the hero personally or on someone within arm's reach — not on a crowd the
hero watches. Within the first two lines the threat is close enough to touch.

- Weak: "You are a head chef, and the groom hasn't touched his plate." (an odd detail, nothing on you)
- Strong: "You are a head chef, and the groom is biting his bride three metres from your pass." (danger, distance, job)

### 5. The first kill uses the JOB

The hero's first kill in the video (the first `[FIGHT]` of Part 1) uses a tool or a piece of knowledge **only this job has**, and the
line carries `[JOB:REFLEX]` (or `[JOB:SPARK]`). A generic improvised thing (a fire extinguisher, a chair, a coat stand, a bottle) is
not enough on its own; it is allowed only when the job's knowledge decides how it is used.

| job | weak first kill | job first kill |
|---|---|---|
| electrician | rips the fire extinguisher off its clip | swings the heavy torque wrench from his belt; resets the wheel's breaker from the cabin panel so the cabin starts down |
| chef | grabs the cake knife from the cake | the boning knife from his own roll, one stroke where he knows the joint is; hot oil from the fryer across the doorway |
| unemployed labourer | a stranger swings the coat stand | the pallet hook / the folding handcart he came in with; the trick he learned on a loading dock |

The ORDINARY combat rules still apply (a miss and the kill in one line, never two at once): the job makes the kill possible, not clean.

### 6. No postcard montage while the threat presses

In the first 60 seconds of Day 0 (about the first 12 narration lines) and until the first fight is over:
- at most **two `[WIDE]` lines in a row**, and every one shows the threat moving toward the hero or toward people (dead pouring out
  of a door, a crowd jammed at a gate) — never a calm view ("the city slides past the glass").
- the big world-scale montage (the district going dark, the bridge, the overturned tram) goes AFTER the first fight, as the breath,
  or is cut between action lines one at a time.
- the hero never only watches for more than one line under threat (the 2026-11-06 "no idle under threat" rule, now from line 1).

### 7. One near-death in Part 1, shown

Part 1 has at least one moment where the hero almost dies, on screen, in one line: teeth closing a hand's width from the neck, a grab
from behind, a slip at a height, a door that will not shut. No gore. For an ORDINARY hero this is where the drama lives: fear and wits
instead of power. Write the fear as action (stumbling back, scrambling, slamming a door), never "you freeze".

### 8. A clock in the first minute

Give the viewer a concrete clock or stake within the first minute of Day 0: forty seconds before the wheel's emergency brake locks,
the lift doors closing with your commis outside, the gas still on in a burning kitchen. One line, a number or a visible deadline.

### 9. Backstory waits

Before the first fight is over: at most ONE line of backstory or mystery seed (it may ride inside an action line: "He kept rubbing
the orange band on his wrist." while he lunges). Everything else (who the hero is, why they are here, the crush) comes after, in the
breath.

### Self-check before locking a script (add it to your checklist)
- Non-fighting job (T ≤ 1)? Is there a `> COLD OPEN` scene of 3–5 `[COLD]` lines + the `cold_open` frontmatter field, borrowed from a
  scene told in full later, cut before its outcome, with one line repeated word for word where the story reaches it?
- Does the Day-0 `[HOOK]` put the threat on the hero or within arm's reach?
- Is the first kill done with the job's tool or knowledge, tagged `[JOB:REFLEX]` / `[JOB:SPARK]`?
- Any run of more than two `[WIDE]` lines, or a calm view, before the first fight is over? Move the montage after the fight.
- Is there a shown near-death in Part 1, and a clock in the first minute?
- More than one backstory line before the first fight ends? Move the rest into the breath.
