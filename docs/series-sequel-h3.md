# Sequel episodes in H3 ("Previously" opening): the model for every H3 series part 2, 3, and so on

Owner 2026-12-10: "Viết bản H3". This is the H3 version of `docs/series-sequel.md`. That file stays as the record of the
H2 build, which was approved on H2-E033 on 2026-11-11.

The story rules and the opening template are unchanged. What changes is where the pictures come from. In H3 every story
happens in the one fixed 3-D world, the World Atlas. A sequel walks back into the same streets and buildings. Its recap is
re-filmed from the previous episode's own place stages: no re-staged copies, no painted plates.

Read this before you write, ingest or plan any H3 script whose frontmatter has `series: { id, name, part, prev, offset }`.

## 1. What the script carries (writers)

### Frontmatter

```yaml
series: { id: S02, name: "Paramedic", part: 2, prev: H3-E051, offset: 60 }
days: "60-120"
```

- `prev` is the H3 story right before this part.
- A sequel of a finished H2 story is the owner's call. Its recap would have to show H2 puppets, so ask before you write one.

### Top of Part 1

These lines come before the first Situation Bar of the new story:

```
> PREVIOUSLY
% CAST · … (who appears in the recap pictures)
Previously. [RECAP]
<one picture of the previous episode per line> [RECAP]     (3–5 lines)
<the last line lands where the new story starts> [RECAP]
> DAY 60 · 05:40 · <PLACE>
<the [HOOK] line> …
```

### Place continuity: the new rule in H3

- **The world carries over.**
  - Part 2 starts at the atlas site where Part 1 ended. Its `building_map` names that `site`.
  - `home_city` stays the same unless the story travels.
  - Every site the previous part used is canon (`channel/atlas/usage.json` `featured`). Write those places as they were left:
    - what burned stays burned;
    - barricades stay up;
    - a flooded street is still wet;
    - a car parked on Day 58 is still there.
- **Travel** between the old place and a new one follows the map: `node pipeline/atlas/atlas-route.mjs <from> <to>`.
- **The last `[RECAP]` line** lands on the same site as the first scene of the new story. That lets the picture continue
  without a cut (§3).

### The end-state sheet

The tracker Guide's end-state sheet (`claude/series-S##-end-state.md`) gets three H3 lines:

- where each person and vehicle is on the map (site ids);
- the state of each place used (damage, barricades, light, water);
- what each person carries.

The video team builds Part 2's first stage from this sheet.

### Ingest

Ingest (`pipeline/lib/script.mjs`) reads `[RECAP]` lines and the `> PREVIOUSLY` bar the same way for H3. A recap bar has no
day and no day card.

Ingest also:

- takes the Part 1 `[HOOK]` as the first line after the recap;
- checks `days` against `series.offset`;
- warns on recap lines outside the PREVIOUSLY scene, and on a sequel with no recap.

## 2. Cast (video team)

- **Inherited from the previous H3 episode:** each person's `cast.json` actor, matched by key, name or alias. Same rig
  variant, same wardrobe items, same colours.
- **Changes come only from the end-state sheet:** an injury (bandage, limp), a lost or new item, a new weapon.
- **Combat:** the script's `combat` level and `arc` win over the old ones.
- **Owner approval:** only new characters need it.
- **Hair:** there is no hair registry in H3 (owner 2026-12-10). A returning woman keeps her hair because her actor entry is
  copied.

## 3. The opening, beat by beat (≈ 20 s)

The four beats are the H2 template, owner-approved, and their timing stays the same:

1. **R0, the file reopened.** The previous episode's last frame: the closed case file. The X of two real stamp bars, the
   cover flips open, "PREVIOUSLY" is typed on the tab.
2. **The polaroid dive.**
3. **The recap pictures.** At least 1.3 s each, with the `recap` look and the caption "DAY N · PLACE".
4. **Back to now.** The grade wipes off from left to right with no cut, then one full-band hit and the Situation Bar.

Card, stamps, look, sound treatment and chapters: `docs/series-sequel.md` §3–§5. They are channel overlays, not H2 engine
work.

What H3 does differently in beat 3:

- **Re-filmed, not copied.** Each recap picture is a time window of one of the previous episode's place stages: its
  `world.json`, `cast.json` and `scene.json` under `episodes/<prev ID>/`. It is rendered again with the `recap` grade.
  Because the world is 3-D, the camera may differ from the original shot: pick the angle that reads the beat best. A wide
  that shows the place comes first, then one closer action picture.
- **Same site, no cut.** The last recap picture and the first new scene are the same atlas site. The recap ends inside that
  place, the grade wipes off, and the new story's first stage starts from the same camera.

## 4. Building it (open: built at the first H3 sequel)

Not built yet. Today `run.mjs` runs only ingest, status and voice for H3. When the first H3 sequel arrives, one engine
pass adds three pieces:

- **A recap place in `h3_episode.json`.** It points `dir` at a place stage of the previous episode, with:
  - `window: [t0, t1]` on that stage's clock;
  - `speed`;
  - an optional `cam` override;
  - `look: "recap"`;
  - `caption`.

  Today a place only takes `start` / `duration` / `audio` / `fades` (`docs/h3-architecture.md` "Multi-place episodes").
- **The `recap` grade as an H3 post look.** Saturation ≈ 45 %, cool shadows and amber highlights, grain, gate weave,
  vignette, a 2.39 letterbox, and a one-frame flicker on each cut.
- **`recap_wipe` into the first new place**, on the same site and from the same camera.

Until that pass exists, a sequel script can still be written and locked. Only its build waits.
