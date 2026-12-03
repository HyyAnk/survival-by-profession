// voice-first — no part is planned before the voice is recorded (owner 2026-12-03: "đồng ý việc phải chạy voice trước").
// H2-E041 planned on the estimated timeline, recorded the voice later and needed retime.mjs + re-waived every QA waiver. The
// planning tools (part-pack, part-gates) call requireVoice(dir) and STOP until every narration line of timeline.json has its recorded
// take (voice/lines/<id>.wav). The `estimated` flag alone is not trusted: a `run.mjs cut` after the voice re-writes the timeline
// from the recorded lengths but marks it estimated (H2-E019, H2-E037). Exempt: test / demo folders (`_anim_`, `demo` in the folder
// name) and `--estimated-ok` (an explicit test on purpose).
import fs from "node:fs";
import path from "node:path";

export function voiceState(dir) {
  let tl = null;
  try { tl = JSON.parse(fs.readFileSync(path.join(dir, "timeline.json"), "utf8")); } catch { /* no timeline yet */ }
  if (!tl) return { timeline: false, lines: 0, recorded: 0, missing: [] };
  const lines = (tl.entries || []).filter((e) => e && e.kind === "narration");
  const missing = lines.filter((e) => !fs.existsSync(path.join(dir, "voice", "lines", `${e.id}.wav`))).map((e) => e.id);
  return { timeline: true, estimated: tl.estimated === true, lines: lines.length, recorded: lines.length - missing.length, missing };
}

export function requireVoice(dir, tool, argv = process.argv) {
  const name = path.basename(path.resolve(dir));
  if (argv.includes("--estimated-ok") || /_anim_|demo/i.test(name)) return;
  const v = voiceState(dir);
  if (v.timeline && v.lines > 0 && !v.missing.length) return;
  const why = !v.timeline ? "no timeline.json" : !v.lines ? "the timeline has no narration lines"
    : `${v.missing.length} of ${v.lines} narration lines not recorded yet (e.g. ${v.missing.slice(0, 3).join(", ")})`;
  console.error(`${tool}: STOP — ${why}. Voice first (owner 2026-12-03): node pipeline/run.mjs voice <ID>, then plan. ` +
    `A deliberate test without voice: --estimated-ok`);
  process.exit(4);
}
