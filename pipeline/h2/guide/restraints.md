# Restraints — tied, cuffed, chained (restraints pass, 2026-11-24)

Stories keep people tied, cuffed or chained: police jobs, prisons, raiders taking survivors, a dead one kept on a chain. This pass gives
every actor ONE persistent **bound** state that every pose, walk, sit, kneel and blow respects, the steps that put it on and take it off,
a chained / leashed dead one, fighting while bound, foley from the engine's own events and a gate. **No motion level**: new keys and steps
only — a shot without them draws exactly as before (regress `rs_check`). Cartoon and plain: no torture, nothing degrading — a hood is a
plain sack, a gag a cloth band.

Engine: stage `channel/h2/src/stage/99u_restraints.js` (hooks `restraints`: mount pre, onJoints; `actorState` wrapped; OBJ `__rst_chain`;
`H2Stage.RST`), rig `channel/h2/src/rig/99u_restraints.js` (body item `rs_bind`, `rs_*` poses / cycles). Gate `pipeline/h2/bound-check.mjs`
(run by h2-merge). Demos `episodes/H2-E018_teacher_zombie/h2/_demo/restraint_*.json`.

The older one-off pieces stay as they were: prop `wrist_rope` + POSE `hands_tied` / `untie` (H2-SP01), step `tie_hands { target, dur }`
kneeling at a man lying face down (H2-E039), `cuff_wrist` / `belt_cuffs` body items, `catch_pole` + `pole_hold` (H2-E038). New plans use
the bound state below.

## The bound state

One source, the first that exists (the same order as the injury pass):

1. the shot actor's `bound` (`false` = not bound in this shot),
2. `stage.bound.<key>`,
3. the cast entry / story variant's `bound` (`cast.json → characters.<id>.bound`, or `variants.<v>.bound` for `id@v` — e.g. `rennick@cuffed`).

```jsonc
"bound": {
  "hands": "front" | "back" | "none",      // living: front by default; the dead: none
  "by": "rope" | "cuffs" | "zip" | "chain", // rope by default
  "ankles": true | "rope" | "chain",        // true = chain with cuffs / chain, rope otherwise
  "to": {                                   // tied / chained to something
    "anchor": "chair" | "post" | "pipe" | "bed" | "wall" | "vehicle" | "<object id>" | "actor:<key>",
    "point": [x, y],   // the ring / post / pipe, plate px (default: the floor at the actor's feet)
    "base": [x, y],    // its foot on the floor (default: under the point, on the actor's ground line)
    "len": 1.5,        // metres (defaults: chair 0, post 0.25, pipe 0.35, bed 0.6, wall / vehicle / object 1.2, point 1.5, actor 1.4)
    "at": "wrist" | "ankle" | "neck" | "waist", // where the chain is fixed on the body (the dead: neck)
    "by": "chain" | "rope",                     // the look of the line (default chain; `by: "rope"` on the state + a written `to` = rope)
    "pole": true,                               // actor anchor holding a catch_pole: held at its loop, no line drawn
    "color": "#…"
  },
  "gag": true, "blindfold": true, "hood": true
}
```
A shorthand string works: `"bound": "back"` (hands back, rope), `"bound": "cuffs"` (hands front, cuffs). A step `{ t, bound: {…} | null }` on
the actor switches the state at once (use it for a gag / hood put on or taken off; freeing the hands or switching front ↔ back with it is
flagged — write the step that does it).

While bound, at every frame:
- **Wrists together**: front = at the waist in front of the body, or wherever the pose brings BOTH hands (a raised two-hand blow, both hands
  reaching); back = behind the lower back (seen front-on the wrists are hidden behind the hips; from behind they show). Lying, kneeling,
  sitting, falling: the tied point follows the body.
- **Nothing in the hands**: `prop` / `prop2` are dropped while the hands are tied (the gate says PROP).
- **Ankles**: rings + a short chain (or rope) between them, the feet kept ≤ 11 units apart; every walk / run / sneak becomes the gait
  `rs_shackle` (short quick steps, 40 px/s base). A planned fast go keeps its time and shuffles fast — the gate says SPEED above 75 units/s.
- **Chain / tie to an anchor** (fixed point, post, pipe, wall ring, bed, a parked object): a go that runs past the reach is clipped at the
  chain's end — the body jerks back (`jolt`), then strains on it (`z_strain` for the dead, `rs_strain` for the living) until its next step;
  the line is drawn from the ring to the wrists / ankle / neck / waist, sagging inside the reach, straight and taut at the end, a clank.
  Reach on the floor = √(len² − (ring height − fixed-point height)²), measured as a circle in plate px at the base (sideways lunges read
  best; a lunge straight into the depth is approximate). A living actor's clipped go is flagged CHAIN unless the go says `snap: true`.
- **Chair** (`to.anchor: "chair"`, or `tie_hands { how: "chair" }`): held in the seat — two rope turns round the torso to the chair back and
  one over the thighs; its goes are dropped (CHAIN). Put the actor in `sit_chair` on a chair (a painted one, or OBJ `furniture` chair).
- **Post / pipe**: hands behind, a short rope to a loop round the post at `point`.
- **Actor anchor** (`"actor:<key>"` or `{ actor }`): a lead held in that actor's hand 1 (drawn, length `len`); the led one is pulled along when
  the holder walks off — give it its own walk too. `pole: true` = a catch pole in the holder's hands: the dead one is kept at the loop
  (95 units in front of the holder, a little play), whatever it lunges at.
- **Head**: `gag` = a cloth band over the mouth, knot at the back · `blindfold` = a dark band over the eyes · `hood` = a plain burlap sack
  over the whole head, a drawstring at the neck (hides gag / blindfold).

## Steps

On the one who acts (`target` = the one bound / freed). Place the actor within reach; cuff / zip / tie walk in when it is not.

| step | what it draws |
|---|---|
| `cuff { target, how?: "stand" \| "wall" \| "car" \| "floor", hands?: "back" \| "front", by?: "cuffs" \| "zip", dur? (1.6) }` | the cuffs in hand, walks in behind (in front for front cuffs; further back for `wall` / `car`, a step deeper so the wrists stay seen), both hands on the first wrist → click, the open cuff hangs from it, the second wrist → click, ratchet. `wall` / `car`: the target goes to `rs_wall` / `rs_car` first (hands on a wall / bent over a bonnet — place the actor at the wall / car). `floor`: kneels at a man lying face down (`rs_kneel_tie`), no walk-in. |
| `zip_tie { target, hands?, how?, dur? (1.1) }` | both wrists together at once, the zip, the pull. |
| `tie_hands { target, how: "stand" \| "seat" \| "chair" \| "post", hands?, to?, point?, base?, len?, gag?, blindfold?, hood?, dur? (2.4 / 3) }` | the rope worked round the wrists (hand circles), the knot; `chair` = also the turns round the body (target already in `sit_chair`), `post` = hands behind round the post at `point`. Any of `how / to / hands / by / point` makes it this kind; the plain `tie_hands { target, dur }` stays the E039 one (kneeling at a man face down). |
| `chain_to { target?, point, base?, len?, at?, anchor?, obj?, actor?, by?, dur? (1.4) }` | crouched at the ankle (`rs_kneel_lock`) or reaching to the wrists / neck / waist, the chain rattles, the padlock snaps; without `target` the actor itself is chained at `t + dur`. |
| `lead_prisoner { target, to: [x, y], dur?, gait?, hold?: "arm" \| "collar", release?: false }` | the prisoner stands up if bent over, the escort's hand on the arm / collar, both walk, the prisoner a step ahead, pushed (small jolts); shackled ankles shuffle. |
| `free { target?, by: "key" \| "knife" \| "bolt_cutter" \| "pick" \| "break", what?: "hands" \| "ankles" \| "chain" \| "gag" \| "blindfold" \| "hood" \| "all", dur? }` | at the wrists / ankle / chain end / head with the tool in hand (`key`, a knife sawing, `bolt_cutters` squeezed, a key as the pick); the binding goes, the hands come apart. Without `target`: `pick` (the bound one works its own lock, 3 s) or `break` (a hard struggle, then snap — rope / zip only). Knife on cuffs, break on cuffs: flagged. Default `what`: hands (bolt_cutter on a chained one: the chain). |
| `struggle { dur? (2), hard? }` on a BOUND actor | shoulders twisting, wrists wrenching against the binding, a strained face; tied to a chair = the chair rocks (`rs_rock`); rope creaks / the chain rattles. (On an actor not bound, `struggle` is still the old pair sway.) |
| `slip_out { dur? (2.2) }` | struggling, then the hands pull free (rope / zip; cuffs flagged). |
| `step_through { dur? (1.6) }` | cuffed hands from behind to the front: deep crouch, hands under the hips, sitting with the knees drawn up, the legs through, standing with the hands in front. |

## Chained / leashed dead

```json
{ "who": "dead", "key": "z1", "x": 900, "y": 850, "pose": "z_stand", "expr": "dead",
  "bound": { "by": "chain", "to": { "point": [780, 850], "len": 2.2, "at": "neck" } },
  "do": [{ "t": 1.2, "go": { "to": [1330, 900], "dur": 0.9, "gait": "shamble" } }] }
```
It lunges, snaps to the end of the chain (never reaches past it), strains with the chain taut, the chain rattles and clanks. Write the
lunge at its victim — the engine stops it; the next go from the strain eases out of it. On a catch pole: `"to": { "actor": "cass", "pole":
true }` with the holder holding `catch_pole` (pose `catch_hold`); `pole_hold` (fights-combat.md) stays the fight-gen beat for a held dead one.

## The chain itself — one reusable piece (OBJ `chain_line`, `H2Stage.RST.chain`)

Every chain / rope / lead of this pass is drawn by one helper, also open to plans and later passes (padlocked gate chains, door security
chains, a gate held shut by a chain that pulls taut when the dead push):

```jsonc
{ "type": "chain_line", "id": "gc",
  "from": [x, y] | { "actor": "<key>", "at": "wrist" | "ankle" | "neck" | "waist" | "hand0" | "hand1" | "head" } | { "obj": "<id>", "dx": 0, "dy": 0 },
  "to": …same…,
  "via": [[x, y], …],          // threaded through bars / handles: each span sags by its share of the slack
  "len": 150 | [[t, px], …],   // the chain's length in px (keyframes: pulled taut over time) — or "lenM": 1.4 (metres at `from`)
  "link": 1,                   // × the link length (dash 1.7 / gap 0.8 units)
  "k": 2.4,                    // px per figure unit (link size, line width); default the plate scale at `from`
  "rope": false, "color": "#aeb6bd",
  "ring": true | { "rx": 1.5, "ry": 1.5 },   // a ring at `from` (default none)
  "padlock": "from" | "to",    // a brass padlock hanging at that end
  "shake": [[t0, t1], …],      // rattling: the threaded points jitter
  "front": true, "z": … }      // the usual object layer keys
```
Slack ↔ taut is by distance: the spans sag (a parabola of about the chain's arc length) while the points are closer than `len`, and run
straight once they are 97 % of it apart (`o._taut` is set every frame). From code: `H2Stage.RST.chain.make(g)` → elements, `.draw(P, pts,
{ len, k, rope?, color?, link?, ring?, padlock?, alpha? })` → `{ d, taut, tot }`, `.hide(P)`, `.geom(pts, len)`, `.end(S, spec, t)` (a point spec
above → px); one span as a pure helper: `H2Stage.RST.chainD(a, b, lenPx)` → `{ d, sag, taut }` and the look `H2Stage.RST.CHAIN` = `{ col, rope,
brass, dash: [1.7, 0.8] (× k), ink: +1.1, width: 1.35 (× k), ropeWidth: 1.1 (× k) }`. The bound actors' chains (`__rst_chain`) are drawn by the same calls. Demo `restraint_chainline.json` (a padlocked gate chain
pulled taut and rattling as a dead one pushes, a slack chain with a ring and a padlock).

## Fighting bound

A bound fighter's blows are what tied hands allow — the engine maps every other blow at mount (`vary: false`, `finisher: false`):
- **front-tied**: `rs_hammer` (wind `rs_hammer_wind`: the joined fists raised over the head and brought down on the head) and `front_kick`;
- **back-tied**: `rs_headbutt` (wind `headbutt_load`), `front_kick`, `shoulder_ram`;
- a body on the floor: `stomp_head`; a `weight: "kill"` blow is always the head blow (head blows kill, body blows knock down).
Kicks, knees, stomps, sweeps, headbutts, shoulder rams written by name are kept. A `combo` is flagged (write single strikes). fight-gen: a
fighter written with `bound` keeps it, drops its props and gets the same mapping. The fight matrix (`pose: "auto"`) never picks for a bound
fighter — the mapping runs first. Fight levels apply as usual (a bound fighter is still at its level; plan fewer dead).

## Foley (FOLEY_V 12)

From the engine's events (`H2Stage.RST.events(S)`), no hand cues: cuff click (on / open) + ratchet, zip + pull, rope creak + knot
(`rope-tie`), chain rattle (moves, strains, struggles), clank at the chain's end, padlock, key, pick, rope / zip cut or snap, bolt cutters
(`chain-cut`). Kit groups `rs-*` (`node pipeline/foley-kit.mjs --only rs-`).

## Gate: `node pipeline/h2/bound-check.mjs <ep dir> [--part N | --file <json>] [--check]`

PROP (a prop in tied hands) · CHAIN (a living actor's go past its chain / a chair-tied go) · FREE (freed with no free / slip_out step —
inside a shot or between two shots in a row of one part and plate / scene; a free with nothing bound) · SWITCH (front ↔ back with no
step_through) · BLOW (a blow tied hands cannot make — mapped) · SPEED (shackled faster than a shuffle) · NOTE (other engine notes). h2-merge
runs it (list in `h2/bound_check.json`); `validate.mjs` prints the same engine notes as `restraints: …`.

## Demos and regress

`episodes/H2-E018_teacher_zombie/h2/_demo/`: `restraint_basic` (cuff over a car + lead, a chained dead one, chair + gag freed by a knife),
`restraint_catalog` (the looks side / front / seated: rope + gag, cuffs + blindfold, zip + shackles, chain + hood, back-cuffed front-on,
a dead one chained at the neck, kneeling tied, chair + blindfold struggling, tied to a pipe, chained to a wall ring), `restraint_steps`
(cuff standing, zip on the floor, tie to a post, chain at the ankle + the walk to its end), `restraint_free` (key, break, slip_out,
step_through + pick, bolt cutters), `restraint_fight` (front-tied and back-tied fights), `restraint_leash` (catch pole, rope lead),
`restraint_gate` (every gate finding on purpose), `restraint_chainline` (OBJ chain_line). Regress set `rs_check` (20 shots).

## Known limits

- Side view only puts the officer behind / in front: two figures overlap while cuffing / freeing (the officer stands a step deeper).
- The reach is a circle in plate px at the anchor's base — straight into the depth it is approximate.
- An actor anchor (lead / pole) clamps the led body without a jolt / strain cycle (only fixed anchors snap and strain).
- A dropped binding is not left on the floor (cut rope / cuffs): add a free `prop` if the shot needs it.
- Back-tied seen front-on: the hands sit at the hip sides (the wrists drawn hidden), it reads as "behind" only with the context.

## H2-E043 pass C — untie by hand (2026-12-05, opt-in)
`free { target, by: "hand", what?, dur? (2.0 s), drop?: false | { until?, color? } }` — no tool: the freer's fingers pick at the knot (both
hands on the bind, small fast moves), foley `rope_creak` → `rope_knot` → `rope_creak`; only a ROPE bind (a warning otherwise). The rope falls
away from the bind (three loose loops) and lies on the floor (`drop.until` hides it, e.g. when a `rope_flake` starts). Code: 99u (the step) +
99zr_e043C_1acts.js (the fallen rope). `{ "t": 0.2, "free": { "target": "pavel", "by": "hand", "what": "ankles" } }`.
