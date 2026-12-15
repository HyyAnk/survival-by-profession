# Prompt for the script-writing agent: DIALOGUE LINES WITH A SPEAKER (2026-12-10)

Owner decision 2026-12-10 (docs/script-h3-bridge.md, Đ1): a character's spoken words are written as **their own line, with the
speaker's name in capitals**, not inside a narration sentence. Copy everything below the line into the script agent. It adds one
line form and two optional frontmatter fields. Old scripts still ingest unchanged (quoted words inside narration stay valid there).

Pipeline side: `pipeline/lib/script.mjs` parses the line (`dialogue: true`, `speaker`, `manner`, `to`), ingest warns on unknown
speakers, `pipeline/dialogue-voices.mjs` (run by `run.mjs voice`) gives every speaker a distinct voice in `voice/direction.json`.

---

## New Writing Rule: DIALOGUE IS ITS OWN LINE, WITH ITS SPEAKER (owner, 2026-12-10)

Context: the video team now reads each character's lines in that character's own voice, moves the speaker's mouth, turns the
listener toward them and frames the speaker on camera. Until now the system had to guess who speaks from narration such as
`"They're in custody!" the custody sergeant shouts.` — the voice was assigned by hand and the picture often showed the wrong
person or nobody. From now on the script says it.

### 1. The line form

```
NAME (how, to LISTENER): "Spoken words."
```

- `NAME` = the speaker's id in CAPITALS: `LENA`, `PRUITT`, `SERGEANT`, `YOU` (the protagonist).
- `(…)` is optional: how it is said, in 1–3 plain words (`shouts`, `quiet`, `through the door`, `over the radio`), and/or
  `to <id>` when it matters who is addressed (`to you`, `to Kit`). Never read aloud.
- The words in straight or curly double quotes, nothing after the closing quote except tags (`[CHOICE]`, `[JOKE]`…).
- One speaker per line. A reply is the next line.

Example:

```
The sergeant slams the cage door behind the last prisoner.
SERGEANT (shouts): "They're in custody!"
LENA (quiet, to you): "Then why is the door still shaking?"
You put your shoulder to the bars.
```

### 2. What changes in the writing

1. **No speech tags.** Never "she says / he shouts / Kit said" around a dialogue line: the voice and the picture carry it. How it
   is said goes in `( … )`; describe visible reactions in S5 beats when the picture can carry them.
2. **No quoted speech inside narration** in a script that uses dialogue lines. A remembered or reported phrase that nobody says
   aloud in the scene stays narration without quotes ("She told you once that rope never lies.").
3. **Length:** ≤ 12 words per dialogue line; up to 20 in a key emotional / conflict scene (Writing Rules v6 B2: 2–4 short turns
   there). A longer speech = two or three lines, the narration may cut in between with an action.
4. **The speaker is in the scene:** every NAME is in that scene's `% CAST` line (or marked `(voice only)` / `(over the radio)` /
   `(through the door)` there and in the `( … )` of the line).
5. **The protagonist speaks as `YOU`.** Keep these lines rare. H3 scripts with S5 performance beats cast a separate voice for YOU.
   The default narration remains second person. Keep the narrator off screen and animate mouths only for dialogue.
6. **Counts as spoken words** for the length targets, like narration.
7. Narration stays second person, present tense, as before. Dialogue is not a way to explain the plot: a line someone says must be
   something that person would say aloud at that moment.

### 3. Frontmatter: an id and a voice for every speaking character

Every character who has at least one dialogue line gets `id` (when the speaker name is not the first word of `name`) and `voice`:

```yaml
heroine: { name: Lena Ward, id: lena, ..., voice: { sex: F, age: 29, tone: "dry, calm, quick" } }
supporting:
  - { name: Pruitt, ..., voice: { sex: M, age: 58, tone: "clipped, weathered" } }
extras:
  - { who: "the custody sergeant", id: sergeant, ..., voice: { sex: M, age: 50, tone: "loud, by-the-book" } }
```

- `sex`: `M` | `F`. `age`: a number. `tone`: 2–4 plain words (it guides the voice choice and the acting).
- Give the protagonist a `voice` for directed H3 scenes. Legacy scripts without performance beats can keep the narrator voice.
- Two characters who talk to each other should differ clearly in age or tone, so the voices differ too.

### 4. Check before locking

- [ ] Every quoted line in the script is a `NAME: "…"` line; no "X said" tags remain.
- [ ] Every NAME is a frontmatter character (`id` or first word of `name`) with a `voice`, and is in the scene's `% CAST`.
- [ ] No dialogue line over 20 words; most ≤ 12.
