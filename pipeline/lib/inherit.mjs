// H1, script system v5: Ep. 2 keeps Ep. 1's characters identical (Drive README: "keep it identical in every scene and in
// both videos"). Every Ep. 2 cast entry that matches an Ep. 1 entry by key, name or Ep. 1 `aliases` takes Ep. 1's look and
// points its sheet at Ep. 1's approved sheet (`sheet: "episode:<EP1>/<id>"`), so images.mjs draws no new sheet for it.
// Re-run (`run.mjs h1-inherit`) after Ep. 1's cast changes. H2 does the same in h2/init.mjs.
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, writeJson, log } from "./common.mjs";

const slug = (s) => String(s || "").toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

export function inheritH1Cast(dir, ep) {
  const F = ep.front || {};
  // two-video stories only (Ep. 2 takes Ep. 1's cast); one-video stories (Drive README 2026-10-19) have no `ep` → nothing to do
  if (ep.format !== "v5" || Number(F.ep) !== 2 || !F.other_episode) return [];
  let src;
  try {
    src = episodeDir(F.other_episode);
  } catch {
    log(`! ${F.other_episode} is not ingested here — nothing to inherit yet`);
    return [];
  }
  const c1 = readJson(path.join(src, "cast.json"), null);
  if (!c1) return log(`! ${F.other_episode} has no cast.json yet`), [];
  const castPath = path.join(dir, "cast.json");
  const cast = readJson(castPath, {});
  const took = [];
  for (const [k, c] of Object.entries(cast)) {
    if (c.role === "creature") continue;
    const hit = Object.entries(c1).find(([k1, x]) => x.role !== "creature" && x.look && [k1, slug(x.name), ...(x.aliases || []).map(slug)].some((key) => key === k || key === slug(c.name)));
    if (!hit) continue;
    const [k1, x] = hit;
    if (!fs.existsSync(path.join(src, "cast", `${k1}.jpg`)) && !x.sheet) continue;
    cast[k] = { ...c, look: x.look, aliases: [...new Set([...(c.aliases || []), ...(x.aliases || [])])], sheet: x.sheet || `episode:${F.other_episode}/${k1}`, inherited_from: `${F.other_episode}:${k1}` };
    took.push(k);
  }
  writeJson(castPath, cast);
  log(took.length ? `cast: inherited ${took.join(", ")} from ${F.other_episode} (approved there — only new characters get a sheet)` : `cast: nothing to inherit from ${F.other_episode}`);
  return took;
}
