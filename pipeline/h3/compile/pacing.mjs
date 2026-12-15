// Make cuts on changes of information. Never erase a short entrance, marked beat or memory.
function canHold(a,b) {
  if (!a?.frame || !b.frame || a.cameraCue || b.cameraCue || a.beat || b.beat || a.look !== b.look || b.t0 !== a.t1) return false;
  if (a.frame.vehicle || b.frame.vehicle) return a.key === b.key && !!a.key;
  const same = a.subjects.length === b.subjects.length && b.subjects.every(id => a.subjects.includes(id));
  const contained = b.subjects.every(id => a.subjects.includes(id));
  const duration = b.t1-a.t0;
  if (a.intent === "geography" && b.intent !== "geography") return false;
  if (a.intent === "dialogue" || b.intent === "dialogue")
    return same && a.intent === b.intent && duration <= 9;
  if (a.intent === "action" || b.intent === "action")
    return same && a.intent === b.intent && duration <= 8;
  return duration <= 9 && (same || (contained && b.t1-b.t0 < 2.2));
}

export function paceSequence(drafts) {
  const held = [];
  for (const shot of drafts) {
    const last = held.at(-1);
    if (canHold(last,shot)) {
      last.t1 = shot.t1;
      if (shot.intent === "travel") last.intent = "travel";
    } else held.push({...shot});
  }
  return held.map(({key, cameraCue, ...shot}) => shot);
}
