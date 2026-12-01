#!/usr/bin/env node
// token-report — where this project's Claude Code tokens went, per subagent type (token pass 2026-12-01).
//   node pipeline/token-report.mjs [--days 14] [--type h2-planner]
// Reads the local transcripts (~/.claude/projects/<this project>/<session>/subagents/agent-*.jsonl + .meta.json) — read-only.
// "start" = context of the agent's first call (system prompt + tools + CLAUDE.md + brief): the lean .claude/agents types exist to
// shrink it; "turns" × context = cache reads, so gate calls (part-gates.mjs) and images carried for many turns are the other levers.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const days = Number(opt("--days", 14));
const onlyType = opt("--type", null);
const slug = process.cwd().replace(/[:\\/ ]/g, "-");
const P = path.join(os.homedir(), ".claude", "projects", slug);
if (!fs.existsSync(P)) { console.error(`no transcripts at ${P} (run from the repo root)`); process.exit(1); }
const cutoff = Date.now() - days * 864e5;

const byType = {};
for (const d of fs.readdirSync(P)) {
  const s = path.join(P, d, "subagents");
  if (!fs.existsSync(s)) continue;
  for (const f of fs.readdirSync(s)) {
    if (!f.endsWith(".jsonl")) continue;
    const fp = path.join(s, f);
    if (fs.statSync(fp).mtimeMs < cutoff) continue;
    let meta = {};
    try { meta = JSON.parse(fs.readFileSync(fp.replace(/\.jsonl$/, ".meta.json"), "utf8")); } catch {}
    const type = meta.agentType || "?";
    if (onlyType && type !== onlyType) continue;
    let start = null, peak = 0, turns = 0, cr = 0, cc = 0, out = 0, imgs = 0;
    for (const line of fs.readFileSync(fp, "utf8").split("\n")) {
      if (!line) continue;
      let j; try { j = JSON.parse(line); } catch { continue; }
      const m = j.message; if (!m) continue;
      if (j.type === "assistant" && m.usage) {
        const u = m.usage, ctx = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
        if (start === null) start = ctx;
        peak = Math.max(peak, ctx); turns++; cr += u.cache_read_input_tokens || 0; cc += u.cache_creation_input_tokens || 0; out += u.output_tokens || 0;
      }
      if (Array.isArray(m.content)) for (const c of m.content) if (c.type === "tool_result" && Array.isArray(c.content) && c.content.some((x) => x.type === "image")) imgs++;
    }
    if (start === null) continue;
    (byType[type] ||= []).push({ start, peak, turns, cr, cc, out, imgs });
  }
}
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const k = (n) => (n >= 1e9 ? (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : (n / 1e3).toFixed(0) + "k");
console.log(`subagents, last ${days} days (medians per agent; totals at the right)`);
console.log("type".padEnd(18) + "n".padStart(5) + "start".padStart(8) + "peak".padStart(8) + "turns".padStart(7) + "imgs".padStart(6) + "   cacheRead  cacheWrite  output");
for (const [t, rows] of Object.entries(byType).sort((a, b) => b[1].length - a[1].length)) {
  const sum = (f) => rows.reduce((s, r) => s + r[f], 0);
  console.log(t.padEnd(18) + String(rows.length).padStart(5) + k(med(rows.map((r) => r.start))).padStart(8) + k(med(rows.map((r) => r.peak))).padStart(8)
    + String(med(rows.map((r) => r.turns))).padStart(7) + String(med(rows.map((r) => r.imgs))).padStart(6)
    + k(sum("cr")).padStart(12) + k(sum("cc")).padStart(12) + k(sum("out")).padStart(8));
}
