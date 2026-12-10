# Prompt for the script-writing agent: CONTINUITY — one flow per scene, travel on the map, [BEAT], % SHOW (2026-12-10)

Owner go-ahead 2026-12-10 (docs/script-h3-bridge.md Đ5). Copy everything below the line into the script agent (the Script Room has it
as `rules/repo/script-agent-continuity-prompt.md`). Pipeline side: parser `[BEAT]` tag + `% SHOW` line (`pipeline/lib/script.mjs`,
rides on the scene's `% CAST` as `show`), checks `pipeline/lib/continuity.mjs` (ingest + the room's `tools/check.mjs`), road times
`node pipeline/atlas/atlas-route.mjs <from> <to>`. Each check starts only once a script uses what it checks.

---

## New Writing Rule: WRITE FOR A CAMERA THAT NEVER CUTS AWAY (owner, 2026-12-10)

Context: the video is built as continuous scenes in a 3-D world. A scene at one place plays as one flowing take: people stay where
they were unless a line moves them, and every arrival and exit is seen. Between places the film needs to know how people got there.
The camera stays calm by default and goes cinematic only on a few marked moments. Never write camera words (no "close-up", "we
cut to", "slow motion"): write what happens, and mark the moments.

### 1. One scene = one flow at one place

- Inside one Situation Bar, a person does not change place unless a line says so ("You cross to the shutter").
- Whoever enters says where from ("Kit comes up the back stairs"); whoever leaves says where to.
- A sentence is something we can see: a body does something, an object changes, a sound makes someone turn. A thought or a fact
  rides on something seen ("You count the rounds left in the magazine: four").

### 2. Between two places: the road, or a clear jump

When the next Situation Bar is another place, either:
- one line of the road: how they go and what they pass ("You take the van down Stanmore Avenue, past the burning bank"), or
- a clear time jump the bars show (`> DAY 4 · 06:10 · …` after `> DAY 3 · 22:00 · …`).

The clock must fit the map. Look the trip up before writing the bar times (ids from `ATLAS_BIBLE.md`, or a city id / name):

```
node tools/route.mjs BEL-police BEL-hospital        # Script Room (video repo: node pipeline/atlas/atlas-route.mjs …)
→ 4.9 km by road · 4 min by car · 0.8 h by bicycle · 1.2 h on foot · via Dunton Avenue → Stanmore Avenue → …
```

The road names it prints are the streets to name in the travel line. Faster than a car is an error; faster than walking with no
vehicle in the scenes is flagged too.

### 3. `[BEAT]` — the moments that earn a cinematic camera

Put `[BEAT]` at the end of a line that is a peak: the first kill, the door that gives, the shot that saves a friend, the stare
before the choice. Those lines get slow motion, a close view or a dramatic angle; every other line gets a calm camera.
- At most **15 %** of the lines. A fight is not all beats: one or two per fight, on the blow that matters.
- `[WIDE]` keeps its meaning (a wide establishing view).

### 4. `% SHOW` — long talk shows something

When people talk for more than ~15–20 seconds (about 4 dialogue lines or 45 words in a row), the viewer must see something besides
faces. Under the scene's `% CAST` line, write what the talk is about as an object or picture:

```
> DAY 31 · 07:15 · THE BRIEFING ROOM
% CAST · You · Pruitt · Kit
% SHOW · the canal map with the three locks circled
```

It becomes a motion graphic or a cutaway. Never read aloud, never in narration. Or break the talk with action instead.

### 5. Check before locking

- [ ] Inside each scene nobody moves without a line; entries and exits say from / to where.
- [ ] Every change of place has a road line or a clear time jump, and the bar times fit `atlas-route.mjs`.
- [ ] `[BEAT]` on ≤ 15 % of lines, on the true peaks.
- [ ] Every long talk has a `% SHOW` (or action in between).
- [ ] `node tools/check.mjs <draft>` shows no BEAT / travel / talk line.
