import path from "node:path";
import fs from "node:fs";
import { cachedBlock, recordBlock } from "./production-cache.mjs";

/** why a block must render: its signature against the previous render's block of the same place (or the same slot) */
function reason(c, b) {
  const P = c.prev;
  if (!P) return "new (no earlier block render)";
  // the old block that showed the same first place (the same piece of a split place), else the one at the same frame
  const nth = (L, x) => L.filter((y) => y.places?.[0] === x.places[0] && y.f0 < x.f0).length;
  const old =
    (b.places[0] && P.blocks.find((x) => x.places?.[0] === b.places[0] && nth(P.blocks, x) === nth(c.blocks, b))) ||
    P.blocks.find((x) => x.f0 === b.f0);
  if (!old?.sig) return "new block";
  const A = new Set(old.sig),
    why = [];
  const changed = b.lines.filter((l) => !A.has(l));
  for (const l of changed) {
    const k = l.split(" ")[0];
    if (k === "global") {
      const was = P.globalFiles || {},
        now = c.M.globalFiles;
      const files = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((f) => was[f] !== now[f]);
      why.push(`engine/template (${files.slice(0, 4).join(", ")}${files.length > 4 ? ` +${files.length - 4}` : ""})`);
    } else if (k === "place") {
      const id = l.split(" ")[1],
        oldL = old.sig.find((x) => x.startsWith(`place ${id} `));
      if (!oldL) {
        why.push(`place ${id} now in this block`);
        continue;
      }
      const [, , st, du, fa, h] = l.split(" "),
        [, , st0, du0, fa0, h0] = oldL.split(" ");
      if (h !== h0) {
        const was = P.places?.[id]?.files || {},
          now = c.M.places[id]?.files || {};
        const files = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((f) => was[f] !== now[f]);
        why.push(`place ${id} (${files.length ? files.join(", ") : "rig models / City Kit"})`);
      }
      if (du !== du0) why.push(`place ${id} length ${du0.slice(4)} → ${du.slice(4)} s`);
      if (st !== st0 || fa !== fa0) why.push(`place ${id} timing in the block`);
    } else if (k === "el") {
      // the same element, content and images, only its span in the block differs → timing, not a changed overlay
      const t = l.split(" "),
        o = old.sig.find((x) => x.startsWith(`el ${t[1]} `))?.split(" ");
      why.push(o && o[4] === t[4] && o[5] === t[5] ? `overlay ${t[1]} timing` : `overlay ${t[1]}`);
    } else if (k === "tw") why.push(`overlay ${(l.match(/"#([\w-]+)/) || [])[1]}`);
    else if (k === "sitbar") why.push("Situation Bar renderer");
    else if (k === "frame") why.push("block length");
    else if (k === "cap")
      why.push(`card photo of ${(l.split(" ").find((x) => x.includes("@")) || "?").split("@")[0]}`);
    else why.push(k);
  }
  const B = new Set(b.lines);
  for (const l of old.sig.filter((x) => !B.has(x))) {
    const k = l.split(" ")[0];
    if (k === "sitbar") why.push("Situation Bar renderer");
    else if (k === "el") why.push(`overlay ${l.split(" ")[1]} no longer in the block`);
    else if (
      k === "cap" &&
      old.sig.filter((x) => x.startsWith("cap ")).length > b.lines.filter((x) => x.startsWith("cap ")).length
    )
      why.push("fewer places mounted for card photos");
    else if (k === "place" && !b.lines.some((x) => x.startsWith(`place ${l.split(" ")[1]} `)))
      why.push(`place ${l.split(" ")[1]} no longer in the block`);
  }
  return [...new Set(why)].join("; ") || "signature differs";
}

export function inspectBlocks(chunks, cache, { forced, man, verify, dry }) {
  const blocks = chunks.flatMap((c) => c.blocks);
  const oldAt = new Map((man?.chunks ?? []).flatMap((c) => c.blocks.map((b) => [b.hash, (c.offF ?? 0) + b.f0])));
  const byId = new Map(chunks.map((c) => [c.id, c]));
  for (const [index, b] of blocks.entries()) {
    const c = byId.get(b.chunk);
    const force = forced.has(String(index + 1)) || b.places.some((p) => forced.has(p));
    const hit = force ? { error: "--force" } : cachedBlock(cache, b, c.M, { verify, dry });
    if (!force && !hit.proof && b.alt) {
      const alt = { ...b, hash: b.alt.hash, lines: b.alt.lines };
      const old = cachedBlock(cache, alt, c.M, { verify, dry });
      if (old.proof) {
        b.adopted = true;
        hit.proof = old.proof;
      }
    }
    b.proof = hit.proof;
    b.cached = !!hit.proof;
    const was = oldAt.get(b.adopted ? b.alt.hash : b.hash);
    if (b.cached && was != null && was !== b.gf0) b.moved = (b.gf0 - was) / c.M.fps;
    if (!b.cached) b.why = hit.error || reason(c, b);
  }
  return blocks;
}

export function adoptBlocks(cache, blocks) {
  for (const b of blocks.filter((b) => b.adopted)) {
    const tmp = path.join(cache, "_" + b.hash + ".mp4");
    fs.copyFileSync(path.join(cache, b.alt.hash + ".mp4"), tmp);
    fs.renameSync(tmp, path.join(cache, b.hash + ".mp4"));
    b.proof = recordBlock(cache, b, { adoptedFrom: b.alt.hash });
  }
}

// Only remove files owned by the cache. Leave unrelated files and directories alone.
export function pruneCache(cache, manifest) {
  const keep = new Set([
    ...manifest.prev,
    manifest.audio,
    ...manifest.pcm,
    ...manifest.chunks.flatMap((c) => c.blocks.map((b) => b.hash)),
  ]);
  for (const f of fs.readdirSync(cache, { withFileTypes: true })) {
    const match = /^(?:audio_|pcm_)?([0-9a-f]{16})\.(?:mp4|json|m4a|wav)(?:\.json)?$/.exec(f.name);
    if (f.isFile() && match && !keep.has(match[1])) fs.rmSync(path.join(cache, f.name), { force: true });
  }
}
