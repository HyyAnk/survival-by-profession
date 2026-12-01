#!/usr/bin/env node
// token-report — where this project's Claude Code tokens went, per subagent type (token pass 2026-12-01).
//   node pipeline/token-report.mjs [--days 14] [--type h2-planner | --type "(main)"]
// Reads the local transcripts (~/.claude/projects/<this project>/<session>.jsonl = main sessions, <session>/subagents/agent-*.jsonl
// + .meta.json) — read-only.
// "start" = context of the agent's first call (system prompt + tools + CLAUDE.md + brief): the lean .claude/agents types exist to
// shrink it; "turns" × context = cache reads, so gate calls (part-gates.mjs) and images carried for many turns are the other levers.
// Token pass 3 (2026-12-01): one API call writes several transcript lines (thinking / text / tool_use) with the same message.id and
// usage, so calls are counted once per id (the old count was ≈ 1.8× too high); "cost" = input-equivalent tokens at API prices
// (input 1 · cache read 0.1 · cache write 1.25 for 5 min / 2 for 1 h · output 5). Main sessions are the "(main)" row.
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
const scan = (fp, type) => {
  const calls = new Map(); // message.id → its usage (the last line of a call carries the final output count)
  let imgs = 0, anon = 0;
  for (const line of fs.readFileSync(fp, "utf8").split("\n")) {
    if (!line) continue;
    let j; try { j = JSON.parse(line); } catch { continue; }
    const m = j.message; if (!m) continue;
    if (j.type === "assistant" && m.usage) calls.set(m.id || `anon${anon++}`, m.usage);
    if (Array.isArray(m.content)) for (const c of m.content) if (c.type === "tool_result" && Array.isArray(c.content) && c.content.some((x) => x.type === "image")) imgs++;
  }
  if (!calls.size) return;
  let start = null, peak = 0, turns = 0, cr = 0, cc = 0, out = 0, cost = 0;
  for (const u of calls.values()) {
    const read = u.cache_read_input_tokens || 0, w = u.cache_creation_input_tokens || 0, o = u.output_tokens || 0, i = u.input_tokens || 0;
    const w1h = Math.min(w, (u.cache_creation || {}).ephemeral_1h_input_tokens || 0);
    const ctx = i + read + w;
    if (start === null) start = ctx;
    peak = Math.max(peak, ctx); turns++; cr += read; cc += w; out += o;
    cost += i + 0.1 * read + 1.25 * (w - w1h) + 2 * w1h + 5 * o;
  }
  (byType[type] ||= []).push({ start, peak, turns, cr, cc, out, imgs, cost });
};

for (const d of fs.readdirSync(P)) {
  const fp0 = path.join(P, d);
  if (d.endsWith(".jsonl")) {
    if ((!onlyType || onlyType === "(main)") && fs.statSync(fp0).mtimeMs >= cutoff) scan(fp0, "(main)");
    continue;
  }
  const s = path.join(fp0, "subagents");
  if (!fs.existsSync(s)) continue;
  for (const f of fs.readdirSync(s)) {
    if (!f.endsWith(".jsonl")) continue;
    const fp = path.join(s, f);
    if (fs.statSync(fp).mtimeMs < cutoff) continue;
    let meta = {};
    try { meta = JSON.parse(fs.readFileSync(fp.replace(/\.jsonl$/, ".meta.json"), "utf8")); } catch {}
    const type = meta.agentType || "?";
    if (onlyType && type !== onlyType) continue;
    scan(fp, type);
  }
}

const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const k = (n) => (n >= 1e9 ? (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : (n / 1e3).toFixed(0) + "k");
const total = (rows, f) => rows.reduce((s, r) => s + r[f], 0);
const all = Object.values(byType).reduce((s, rows) => s + total(rows, "cost"), 0) || 1;
console.log(`main sessions + subagents, last ${days} days (medians per agent; totals at the right; turns = API calls; cost = input-equivalent tokens)`);
console.log("type".padEnd(18) + "n".padStart(5) + "start".padStart(8) + "peak".padStart(8) + "turns".padStart(7) + "imgs".padStart(6) + "   cacheRead  cacheWrite  output      cost  share");
for (const [t, rows] of Object.entries(byType).sort((a, b) => total(b[1], "cost") - total(a[1], "cost"))) {
  const sum = (f) => total(rows, f);
  console.log(t.padEnd(18) + String(rows.length).padStart(5) + k(med(rows.map((r) => r.start))).padStart(8) + k(med(rows.map((r) => r.peak))).padStart(8)
    + String(med(rows.map((r) => r.turns))).padStart(7) + String(med(rows.map((r) => r.imgs))).padStart(6)
    + k(sum("cr")).padStart(12) + k(sum("cc")).padStart(12) + k(sum("out")).padStart(8) + k(sum("cost")).padStart(10)
    + `${((100 * sum("cost")) / all).toFixed(1)}%`.padStart(7));
}
