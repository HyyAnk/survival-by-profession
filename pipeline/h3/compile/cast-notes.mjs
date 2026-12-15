// A stage direction can follow a proper name without parentheses. Split only
// unambiguous names at the start. Never promote a name mentioned inside a note.
function namedPrefix(who, names) {
  const lower = who.toLowerCase();
  return names.find((name) => lower === name || lower.startsWith(name + " ") || lower.startsWith(name + ","));
}

export function castNotes(cast, roster) {
  if (!cast?.cast?.items) return cast;
  const byName = new Map();
  for (const [id, character] of roster) {
    for (const name of [id, character.name].filter(Boolean)) {
      const key = name.trim().toLowerCase();
      if (byName.has(key) && byName.get(key) !== id) byName.set(key, null);
      else byName.set(key, id);
    }
  }
  const names = [...byName.keys()].filter((key) => byName.get(key)).sort((a, b) => b.length - a.length);
  const items = cast.cast.items.flatMap((item) => {
    const who = item.who.trim();
    const first = namedPrefix(who, names);
    if (!first) return [item];
    let rest = who.slice(first.length).trim().replace(/^,\s*/, "");
    const pair = rest.match(/^(and|with)\s+(.+)$/i);
    const second = pair && namedPrefix(pair[2], names);
    if (second) rest = pair[2].slice(second.length).trim();
    if (
      !second &&
      rest &&
      !/^(?:at|in|on|by|over|across|beside|behind|near|with|inside|outside|[a-z]+ing)\b/i.test(rest)
    )
      return [item];
    const state = [rest, item.state].filter(Boolean).join(", ");
    return [first, second].filter(Boolean).map((key) => ({ ...item, who: byName.get(key), state }));
  });
  return { ...cast, cast: { ...cast.cast, items } };
}

// Background members supplement the foreground performers. They never replace
// a named speaker or become an implicit participant in a scripted interaction.
export function backgroundCast(groups, scene, lines) {
  const coords = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
  return (groups ?? []).map(({ kind, count, box, route }, i) => {
    const id = "background_" + (i + 1);
    if (
      !["living", "zombie"].includes(kind) ||
      !Number.isSafeInteger(count) ||
      count < 1 ||
      !coords(box, 4) ||
      box[0] >= box[2] ||
      box[1] >= box[3] ||
      count > ((box[2] - box[0]) * (box[3] - box[1])) / 0.36
    )
      throw new Error("Invalid background group " + scene + "/" + id);
    if (!Array.isArray(route) || !route.length) throw new Error("Missing background route " + id);
    const paces = kind === "living" ? ["walk", "jog", "panic"] : ["z_wander", "z_shamble", "z_run"];
    let previous = -1;
    const targets = route.map(({ at, to, pace }, j) => {
      const t = at == null ? 0 : lines.find((l) => l.id === at)?.a;
      if (!Number.isFinite(t) || (!j && t !== 0) || t <= previous || !coords(to, 2) || !paces.includes(pace))
        throw new Error("Invalid background cue " + id + " at " + at);
      previous = t;
      return { t, to, pace };
    });
    return {
      id,
      kind,
      ...(kind === "living" && { wardrobe: "civilian" }),
      count,
      seed: scene * 101 + i,
      rig: "d",
      maxNear: 10,
      lodDist: [9, 55],
      spawn: { box, spacing: 0.6 },
      targets,
    };
  });
}

export function remoteCast(state) {
  return (
    /\b(?:voice only|gone|off[- ]?screen|on the radio)\b/i.test(state) ||
    /^(?:on|by|over) (?:the )?(?:radio|recording)\b/i.test(state)
  );
}
