// H2 — git merge driver + setup for the GENERATED engine files (infra pass 2026-11-24).
// channel/h2/rig.js, channel/h2/stage.js (bundles of channel/h2/src/) and pipeline/h2/ENGINE_INDEX.md (engine-index.mjs) are
// rewritten whole by every pass, so two branches always "conflicted" in them although nothing there is hand-written. git now
// keeps OUR copy of them during a merge (.gitattributes merge=h2gen) and you regenerate after the merge:
//   node pipeline/run.mjs h2-after-merge         (= h2-bundle + engine-index + motion-level check)
// A forgotten regenerate cannot slip through: run.mjs build / h2-merge STOP while rig.js / stage.js differ from src/.
//
//   node pipeline/h2/merge-generated.mjs --setup  # once per clone: registers the driver in .git/config (shared by every worktree)
//   (git calls)  node pipeline/h2/merge-generated.mjs %O %A %B %P
import { spawnSync } from "node:child_process";

const a = process.argv.slice(2);
if (a[0] === "--setup") {
  const set = (k, v) => spawnSync("git", ["config", k, v], { stdio: "inherit" }).status;
  const bad = set("merge.h2gen.name", "H2 generated engine file: keep ours, regenerate after the merge") ||
    set("merge.h2gen.driver", "node pipeline/h2/merge-generated.mjs %O %A %B %P");
  console.log(bad ? "merge-generated: git config failed" : "merge-generated: driver h2gen registered (.git/config)");
  process.exit(bad ? 1 : 0);
}
// merge driver: %A (our version, already in place) is the result — leave it untouched and report success
const file = a[3] || a[1] || "?";
console.log(`h2gen: kept our ${file} — regenerate it after the merge: node pipeline/run.mjs h2-after-merge`);
process.exit(0);
