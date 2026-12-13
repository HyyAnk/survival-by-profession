/** Scripts require an explicit method. Stored episodes may also use their versioned ID. */
export function productionMethod(ep, { script = false, fallback = null } = {}) {
  if (!ep || typeof ep !== "object") return null;
  const front = ep.front ?? {};
  const declared = [ep.method, ep.production_method, ep.build, front.production_method, front.build, front.method]
    .filter((value) => value != null)
    .map((value) => String(value).trim().toUpperCase());
  const prefixes = [ep.episode_id, ep.story_id, front.episode_id, front.story_id, ep.story?.story_id]
    .map((id) => String(id ?? "").toUpperCase().match(/^(H\d+)-/)?.[1])
    .filter(Boolean);
  const method = declared[0] ?? (script ? undefined : prefixes[0] ?? fallback);
  if (method !== "H2" && method !== "H3") return null;
  return [...declared, ...prefixes].every((value) => value === method) ? method : null;
}
