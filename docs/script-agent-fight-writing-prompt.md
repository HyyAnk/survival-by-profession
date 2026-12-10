# Prompt for the script-writing agent — fights written for animation (2026-11-06)

Copy everything below the line into the script agent. It adds one Writing Rule and one optional line type; nothing else in the
script format changes, and old scripts still ingest unchanged.

---

## New Writing Rule: FIGHTS ARE WRITTEN AS CONTINUOUS ACTION (owner, 2026-11-06)

Context: the video team turns every narration line into one animated shot (H3 since 2026-12-10: 3-D stick figures in continuous takes; one line ≈
2–6 s of action, acted exactly as written). In the first fight-heavy video the owner said the fights felt hesitant: the hero stood
waiting for the dead, stood still while guards fired at him, and changed places with other characters between shots. Part of the
cause was on the script side: some fight lines describe a pause, a waiting moment or a sound with no action, and nothing says where
people stand. From now on, write every `[FIGHT]` passage (and every other line where the dead or armed men come at the hero) like
this:

1. **The first mention is the first contact.** The line that brings the threat in also starts the hero's answer. Not
   "Three dead stumble out of the dark." + "You wait for them." but "Three dead lunge out of the dark, and your left blade
   meets the first." If the threat must be seen before the fight (a reveal), put the reveal line BEFORE the `[FIGHT]` tag, and
   the very next line is already a blow.

2. **Every fight line is an action, and the hero is in it.** Each line = one beat with a verb: a blow, a shot, a dodge, a roll, a
   step into the next one, a drag, a kick, a throw over a rail. No line inside a fight is only a sound, a feeling, a thought, a
   count or a pause ("Silence.", "You hold your breath.", "For a moment nothing moves.", "Ten more, maybe twelve." on its own).
   Put that information INSIDE an action line ("You hear ten more boots in the hall as you sprint for the balcony.") or move it
   before / after the fight.

3. **Under fire, the hero moves in the same line.** Whenever anyone shoots at him, the same line (or the very next one) gives his
   evasive move: a dive, a roll, a sprint, ducking behind something named (the sofa, a car, a pillar, the counter, a doorframe),
   firing back from cover. Never a line where rounds come at him and he only watches. A near miss names what it hits beside him
   (a vase, the glass, the wall) AND what he does.

4. **Blow after blow.** A fight passage is a chain, not a list of separate incidents: "The first drops; you are already turning
   into the second." Use joining words that carry momentum (already, as, before it can, without stopping, the same move). Keep
   lines short (6–16 words) — the animation carries the fight; never blow-by-blow paragraphs, never "…" pauses (the voice engine
   also loops short tails after "…").

5. **Positions are written and kept.** A fight needs a geography: where the threat comes from, where the hero is, what cover and
   what exit there are. Never move a character without saying so. If the hero must end at the door, write him getting there.
   Keep the hero where the fight needs him (e.g. far from the door the guards burst through, close to his exit).

6. **New optional line `% STAGE` (silent, never read aloud) under the scene's `% CAST` line** — the fight blocking for the video
   team, one line per scene that has a fight, written like `% CAST` (items separated by " · "):
   - the threat's way in (door / stair / flight / water edge, which side of the room: LEFT / RIGHT / FAR / NEAR),
   - where the hero starts and where he must end,
   - the cover he uses and the exit he takes,
   - the weapons in which hand at the start,
   - choke points ("doorway one body wide", "stair one body wide"),
   - optional: the kill order and the end state (bodies by the door, who stands where).
   Example:
   `% STAGE · front double door LEFT · white sofa CENTRE, its back to the door (his cover) · You RIGHT by the balcony door, far from the front door · exit: the balcony rail and the rope · pistol right hand, knife sheathed until he draws it`
   It may span several fights in one scene (add a second `% STAGE` line; they are joined). Keep it factual and short (≤ 300
   characters); it is data for the animators, like `% CAST`. Only `% CAST` and `% STAGE` exist; any other `%` line is rejected.

7. **The ending of a fight is a state, not a pause.** End the passage on what is true now ("Four bodies on the landing; you are
   already dragging Teo up the stairs.") rather than on a frozen moment.

8. **Counts and rules stay as before:** `% CAST` counts are exact; head blows kill (body blows knock the dead down and they get up);
   no gore; rescue kills / mass kill rules unchanged; `[CHOICE]` lines are decisive actions; a fight line never repeats the same
   blow wording twice in a row.

### Self-check before locking a script (add it to your checklist)
For every `[FIGHT]` passage and every line where a threat appears:
- Does the line that introduces the threat already contain the hero's first move or blow?
- Is there any line in the passage with no action verb for the hero (a pause, a sound, a count, a feeling)? Rewrite or move it.
- Is anyone shooting at the hero in a line where he does not move or take cover? Add his move.
- Could the animator place everyone from the text (where the threat enters, where the hero is, his cover, his exit)? If not, add a
  `% STAGE` line.
- Does any character change place without a line saying so?

### Example — the same beat, before and after
Before (hesitant on screen):
```
The front door crashes open. [DANGER]
[FIGHT] Four guards in charcoal suits burst in, pistols up, and fire at you first.
A vase explodes beside your head.
You roll behind the sofa.
Behind him, boots pound along the hall. Ten more, maybe twelve.
```
After (continuous):
```
% STAGE · front double door LEFT · white sofa CENTRE, its back to the door (cover) · You RIGHT by the balcony door, far from the front door · exit: balcony rope · pistol right hand
The front door crashes open, and you are already moving. [DANGER]
[FIGHT] Four guards burst in firing, and you sprint low for the sofa.
A vase bursts beside your head as you dive and roll behind it.
Pistol in your right hand, a short black knife in your left.
You hear ten more boots pounding down the hall as you slide the charge toward the door.
```
