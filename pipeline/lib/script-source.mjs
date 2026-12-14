// Read-only identity checks shared with ingest. Editorial warnings never authorize a write.
export function scriptSource(parsed, {stage = "production", legacyH2 = false} = {}) {
  const f = parsed.front;
  const id = String((parsed.one_video ? f.story_id : f.episode_id) ?? "").toUpperCase();
  const errors = [];
  if (stage === "production" && String(f.status).toLowerCase() !== "locked")
    errors.push(`frontmatter status is "${f.status}", not "locked". The script is not ready for production.`);
  if (parsed.method.startsWith("INVALID:"))
    errors.push("Invalid production method. Check the ID prefix and method fields.");
  else if (parsed.method === "H3") {
    if (!parsed.one_video || !/^H3-E\d{3}$/.test(id) || parsed.special || f.episode_id)
      errors.push("Expected a single H3-E### story with Part headings and no episode_id.");
  } else if (parsed.method !== "H2" || !legacyH2) {
    errors.push("New stories require production_method: H3. Only finished H2 episodes use --legacy-h2.");
  } else {
    const valid = parsed.one_video ? (parsed.special ? /^H2-SP\d{2,3}$/ : /^H2-E\d{3}$/).test(id)
      : /^(?:E\d{3}|H2-E\d{3}-[12])$/.test(id);
    if (!valid) errors.push(`bad episode id "${id}"`);
  }
  if (String(f.world?.id || "").toUpperCase() !== "W01")
    errors.push("Expected world.id W01 (Zombie Apocalypse).");
  return {id, errors};
}
