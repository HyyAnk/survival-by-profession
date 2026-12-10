# Prompt for the script-writing agent: the hero's COMBAT LEVEL (2026-11-08)

Copy everything below the line into the script agent. It adds one required frontmatter field (`combat`), one optional field on
fighting supporting characters, and writing rules for fight lines at each level. It works alongside the "Fights are written as
continuous action" rule (2026-11-06), which still applies. Old scripts still ingest unchanged.

---

## New Writing Rule: EVERY HERO HAS A COMBAT LEVEL, AND THE FIGHTS ARE WRITTEN AT THAT LEVEL (owner, 2026-11-08)

Context: the video team animates every narration line as written (since 2026-12-10 H3: 3-D stick figures acting in continuous takes; every action line is acted on screen as written). Until
now every hero fought like a trained fighter: the same fast, clean kills for a soldier and for a graphic designer. The owner wants
the fighting to match the job. A soldier or an assassin kills fast and cleanly, a firefighter fights hard with the tools of the
job, and a lawyer or a singer fights roughly: wide swings, a miss now and then, a second blow, and they win through their job's
knowledge, the place around them or an ally, but still quickly enough that a fight does not drag. The video team picks one of three fight skill sets (animation, timing, moves) from a
field you write in the frontmatter, so the script's fight lines must be written for that same level.

### 1. Decide the level: score four things, 0–3 each

| Criterion | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| **T · Combat training** | none | self-defence / restraint basics | regular weapons or tactics training | fighting IS the job |
| **W · Weapon / tool handling** | desk, voice, screen | hand tools now and then | heavy tools or a carried weapon every day | weapons used every day |
| **B · Body** | sits all day | on their feet all day | heavy physical labour | trained athlete / fighter |
| **N · Nerve under threat** | never faced danger | stressful work | handles emergencies routinely | trained to act under fire |

**Total 10–12 = `ELITE`** (extremely good) · **6–9 = `SKILLED`** (good) · **0–5 = `ORDINARY`** (average civilian).
Use the protagonist's real job and past jobs (`profession.past_jobs` counts), not their luck in the story. Calibration with the
channel's jobs so far:

| Level | Jobs (score) |
|---|---|
| **ELITE** | soldier (12), assassin (12), bodyguard (11), karate sensei (10), tank commander (10) |
| **SKILLED** | firefighter (9), fighter pilot (9), police officer (8), hunter (8, `gun_level: ELITE`), security guard (6), construction worker (6) |
| **ORDINARY** | paramedic (5), surgeon (4), sculptor (4), ship captain (4), rally driver (4), unemployed labourer (4), crane operator (3), airline pilot (3), train conductor (2), bus driver (1), teacher, lawyer, CEO, intern, streamer, singer, graphic designer, waiter (0–1) |

Please add a "Combat level" column (level + score) to the Job Profiles tracker, so every job gets scored once and keeps that level.

### 2. The frontmatter field (required in every new script)

```yaml
combat: { level: ORDINARY, score: 4, rubric: "T0 · W1 · B2 · N1", edge: "ten years of lifting and carrying: once he has hold of something, it does not get away", weak: "no fighting technique, swings wide, panics when two come at once", main_weapon: "the podger (a steel spike, two hands)", gun_level: ORDINARY, arc: [{ day: 31, level: SKILLED, why: "thirty days of fights on the scaffold; Gus drills him on the stairs" }] }
```

- `level` (required): `ELITE` | `SKILLED` | `ORDINARY`.
- `score` + `rubric` (required): the four scores, so the video team can see why.
- `edge` (required): what the job gives them in a fight, where they win. For an ORDINARY hero this is the most important field:
  a surgeon who strikes precisely once the thing is held still, a sculptor whose mallet lands hard, a singer whose voice pulls
  the dead away.
- `weak` (required): what they are bad at, which the video shows.
- `main_weapon` (required): the weapon they use most, and how they hold it.
- `gun_level` (optional): the level with firearms when it differs from `level` (a hunter is SKILLED in melee but ELITE with a
  rifle; a CEO who has never held a gun is ORDINARY). Leave it out when it is the same.
- `arc` (optional, at most 2 entries): a change of level during the story, `{ day, level, why }`. Rules: an ORDINARY hero may
  rise ONE step to SKILLED, no earlier than Day 21 and best from Day 31 (Act 2); only a hero with real training (T ≥ 2) may be or
  become ELITE. An injury may lower the level for a stretch of days (`{ day: 44, level: ORDINARY, why: "broken left hand" }`
  followed by a return entry). The script must SHOW the change: a practice scene, a teacher, a rule card, an injury on screen.
  Never change level silently.
- **Other characters who fight** (the heroine, teammates, armed humans): add `combat: ELITE | SKILLED | ORDINARY` to their entry
  in `heroine` / `supporting` / `extras`, e.g. `{ who: "the chef", look: "…", combat: SKILLED }`. Score them with the same
  rubric. Without it they count as ORDINARY.

### 3. How to write fight lines at each level

The 2026-11-06 rules still apply at every level: the line that brings the threat in already starts the hero's answer; no idle
line under threat; under fire the hero moves; lines are 6–16 words; `% STAGE` gives the blocking; head blows kill and body blows
only knock the dead down (they get back up); no gore (a dry dust puff, the body drops and lies still). What changes is WHAT the
hero does and HOW WELL.

#### How many dead a hero can put down depends on the WEAPON in hand (owner, 2026-11-09)
A weapon helps a lot, and a gun helps most. Use the hero's weapon IN THAT FIGHT PASSAGE (the strongest one they use):

| weapon | ELITE | SKILLED | ORDINARY |
|---|---|---|---|
| bare hands / improvised things (a chair, an extinguisher, a tray, a laptop) | 12 | 7 | 4 |
| a real hand weapon (knife, axe, crowbar, bat, hammer, baton, machete, sword, spear) | 16 | 10 | 6 |
| a pistol, revolver, bow or crossbow | 20 | 12 | 8 |
| a rifle, carbine, shotgun or SMG | 30 | 20 | 12 |
| a mounted / vehicle machine gun | no limit | no limit | 40 |

A gun is never endless: write the reload, the last round or the dry click, and the hero's job and level still decide HOW they
shoot (ORDINARY stops, braces badly, misses before the killing round, never shoots on the run). The mass kill stays a set piece.

#### ELITE: clean, fast, economical
- **One blow, one kill.** The first blow lands on the head. Several dead go down in a short chain: "The first drops; you are
  already turning into the second."
- **Numbers (by weapon, table below):** up to 12 dead in one fight passage bare-handed or with improvised things, 16 with a hand weapon, 20 with a pistol, 30 with a rifle / shotgun, no limit on a mounted machine gun; from both sides and from behind; a longer stream through a choke point (a
  doorway, a stair) may go beyond that. The `% CAST` count is the limit.
- **Moves you may write:** martial-arts combinations, a knife in each hand or knife + pistol, sword cuts, throwing a dead one over
  a rail, an elbow or headbutt to break a grab from behind, rolling into cover and firing from the floor, firing while moving,
  reloading without stopping, hand signals to the team.
- **Guns:** one round per dead (a double tap at most), aimed while moving, a fast reload.
- **Body and face:** a low guard, small precise movements, calm, no flinching at bangs. Knocked down only by a story event (an
  explosion, a fall, a crowd of twenty or more).
- **Still mortal:** a crowd larger than they can kill = they choose a choke point or leave.

#### SKILLED: strong, effective, uses the job's tools
- **One or two blows per kill.** About one kill in three needs a shove or a body blow first to make space, or a second blow.
  The kill is a deliberate head blow.
- **Numbers (by weapon, table below):** up to 7 dead per fight passage bare-handed / improvised, 10 with the job's tool or a hand weapon, 12 with a pistol, 20 with a rifle / shotgun; best from one side or through a choke point (a doorway, a stair), two or three
  close at a time. With more than that, they hold a door, fall back or use a trick.
- **Moves you may write:** the job's tool used with full power (an axe, a halligan bar, a baton, a crowbar, a sledgehammer, a
  rifle butt), a shove, a push-kick, a stomp or a downward stab at a dead one on the floor, a butt stroke, dragging a teammate
  clear, fighting side by side with the team. NOT: martial-arts combos, twin weapons, spins, firing on the run.
- **Guns:** stops and braces to fire, one or two rounds per dead, reloads standing still or behind cover; under heavy pressure an
  occasional round hits the wall.
- **Body and face:** a firm stance, visible effort (gritted teeth, a grunt), a breath and a look around after a run of kills. A
  rush can knock them down; they get up fast.

#### ORDINARY: rough, desperate, but effective enough; wins by the job's knowledge, the place or an ally
- **One or two blows per kill, rarely three.** About half the kills need a second blow: the first one misses, glances off a
  shoulder, or knocks the dead one down, and the next blow (often while it is down or getting up) finishes it. The other half land
  on the first try, with a wide, heavy swing, not a clean technique. The PLACE (a door slammed on it, a shelf toppled, a fall over a
  rail, a vehicle), the JOB'S knowledge (`edge`) or an ally ends a fight quickly whenever the hero is outnumbered.
- **Pace:** a kill about every 1.2–1.8 s of fight. **An ORDINARY fight passage has about the same number of lines as a SKILLED
  one.** The clumsiness lives in the animation of each line (a miss and the finishing blow fit in one 3–5 s shot), never in extra
  narration lines. Never stretch a fight with "again, and again" lines or a line per missed blow.
- **Numbers (by weapon, table below):** up to 4 dead per fight passage bare-handed / improvised, 6 with a real hand weapon (an axe, a crowbar, a bat), 8 with a pistol, 12 with a rifle / shotgun (from cover, one side, a reload in between); met one or two at a time, never surrounded: the hero uses the place to split them
  (a doorway, a corridor, a table between them, backing up a stair) and the second meets them as the first goes down. More than
  the weapon allows = they flee, barricade, hide, lure or trick, or an ally takes the rest. Never write an ORDINARY hero cutting through a
  crowd in the open. (The mass kill is a job-based set piece, not a fight, and stays as it is.)
- **Moves you may write:** improvised weapons (a fire extinguisher, a chair, a mic stand, a laptop, a bin lid, an umbrella, a
  tray), wide two-handed swings, a panicked shove or kick, being knocked flat and kicking it off, scrambling backwards, being
  grabbed and twisting free or being pulled free by an ally, dropping the weapon, backing into a wall.
- **Guns:** two hands, a flinch, big recoil; about one round in two misses (name what a miss hits: the wall, a window), so two or
  three rounds per dead; they tend to empty the gun until it clicks dry; reloading is slow and fumbled.
- **Body and face:** long wind-ups, the swing pulls them off balance, panting, shaking hands afterwards, wide eyes, looking away
  at the kill.
- **Never idle, even when clumsy.** Fear is shown through action (backing off, scrambling, swinging wildly, slamming a door),
  never by standing still. "You freeze." is not allowed; "You stumble back into the counter, the chair still raised." is.
- **Not a joke.** Clumsy means desperate and human, not comic. Keep the rescue kills (≥ 2 per video); for an ORDINARY hero they are
  hard-won and messy (several tries, the place helps), and that makes them stronger moments.

### 4. The same beat at the three levels

```
ELITE
% STAGE · fire door RIGHT, one body wide · You CENTRE by the counter · exit: the service corridor LEFT · knife right hand
[FIGHT] Three dead shove through the fire door, and your knife takes the first through the eye.
The second is already falling as you step into the third.
Three bodies in the doorway; you are walking for the corridor.

SKILLED
% STAGE · fire door RIGHT, one body wide · You CENTRE by the counter · exit: the service corridor LEFT · axe both hands
[FIGHT] Two dead shove through the fire door; you plant your feet and swing the axe.
The blade splits the first one's skull; the second grabs your sleeve.
You shove it back against the frame and bring the axe down.
You stand over them, breathing hard, then go for the corridor.

ORDINARY
% STAGE · fire door RIGHT, one body wide · You CENTRE by the counter · exit: the service corridor LEFT · a steel chair both hands
[FIGHT] Two dead stumble through the fire door, and you swing the chair wide.
It glances off the first one's shoulder; you bring it down on its head as it falls.
The second grabs for you; you slam the door on its arm, then its head.
Two bodies in the doorway; your hands won't stop shaking as you run.
```

### Self-check before locking a script (add it to your checklist)
- Is `combat` in the frontmatter with `level`, `score`, `rubric`, `edge`, `weak` and `main_weapon`, and does the score match the
  job (and the Job Profiles tracker)?
- In every `[FIGHT]` passage: does the number of dead the hero fights at once fit the level (ELITE ≤ 12, SKILLED ≤ 7, ORDINARY ≤ 4, and ORDINARY never more than two at a time)?
- Does an ORDINARY hero kill every dead one cleanly on the first blow, cut through a group, fight with two weapons, use combos or
  shoot accurately while moving? Rewrite those lines.
- Is an ORDINARY fight passage longer than the same fight would be at SKILLED (extra lines for misses or repeated blows)? Merge
  them: a miss and the kill belong in one line.
- Does an ELITE hero ever miss, fumble, need three blows or freeze without a story reason? Rewrite those lines.
- Does every ORDINARY win use the job's knowledge (`edge`), the place or an ally at least once per Act?
- If the level changes (`arc`), is the change shown on screen on or before that day?
- Do fighting supporting characters carry their own `combat` level?
