// Parser for <ID>-N_script_final.md (v5, e.g. H2-E001-1) and older E###_script_final.md (format: Drive 00_README.md).
import { productionMethod } from "./production-method.mjs";
import YAML from "yaml";
import { writingWarnings, actWarnings } from "./h3-writing.mjs";
import { scoreV7, usesV7 } from "./score-v7.mjs";

// a line that narrates single blows / attackers in order (fight blow-by-blow check)
const BLOW = /\b(the (first|second|third|fourth|fifth|sixth|last)\b|kick|elbow|sweep|punch|knee|palm|jab|uppercut|heel|strike)/i;

export const KNOWN_TAGS = new Set([
  "BET", "DANGER", "CHOICE", "SKILL:SPARK", "SKILL:FLASHBACK", "SKILL:GRIND", "SKILL:REFLEX", "SKILL:BACKFIRE",
  "BREAKDOWN", "RESCUE", "TWIST", "SIGNATURE", "LESSON", "MOTIF", "JOKE", "PAUSE",
  // script format v2 (short-ready parts): hook/cliff per part, numbered rules, running counter, mystery thread
  "HOOK", "PROBLEM", "CLIFF", "RULE", "MYSTERY", "COUNTER",
  // script system v5 (Drive README 2026-10-17): job-knowledge beats + the survival-rule line
  "JOB:SPARK", "JOB:REFLEX", "JOB:BACKFIRE", "JOB:GRIND", "JOB:FLASHBACK", "SURVIVAL",
  // A wide establishing view (city, bridge, skyline) — each [WIDE] line gets its own wide shot
  "WIDE",
  // script bridge Đ5 (owner 2026-12-10): an emphasis beat — the only lines that get a cinematic camera (slow-mo, close, low angle); ≤ 15 % of lines
  "BEAT",
  // H2-E015 (2026-10-26): a fight beat at the start of a line — voiced like DANGER, staged as action
  "FIGHT",
  // H2-E033 (2026-11-11, first sequel): a "Previously" line under the "> PREVIOUSLY" bar at the top of Part 1 — a picture of the
  // previous episode (frontmatter series.prev), built with the sequel opening template (docs/series-sequel.md)
  "RECAP",
  // owner 2026-11-18 (opening hook, docs/script-agent-opening-hook-prompt.md): a cold-open line under the "> COLD OPEN · DAY N · …" bar at
  // the top of Part 1 — the job's big moment borrowed from later in the story (frontmatter cold_open), cut before its outcome
  "COLD",
  // special episodes only (H2-SP01, Drive README 2026-11-19): [MEMORY] = a Day-0 fragment under a "> MEMORY · DAY 0 · …" bar
  // (flashback look, glitch); [PROLOGUE] = the scene before Day 1 under a "> PROLOGUE · 2051 · …" bar. Both read aloud.
  "MEMORY", "PROLOGUE",
  // opening frame F4 (Writing Rules v5.33, Drive README 2026-11-19; first H2-E030 v06, 2026-11-20): an exhibit line under the
  // "> EXHIBIT · DAY N · ITEM" bar at the very top of Part 1 — read aloud over the insert named in exhibit.insert, with an
  // "EXHIBIT 1" stamp; one line comes back word for word in the scene on exhibit.day (same insert)
  "EXHIBIT",
]);

// "MEMORY · DAY 0 · 20:36 · NORTHGATE'S CORRIDOR" / "PROLOGUE · 2051 · THE COMMAND BUNKER" (special episodes, README 2026-11-19):
// scenes outside the day count — no `day`, no day card; a MEMORY bar with "TIME UNKNOWN" is never shown on screen
export const isMemoryBar = (text) => /^memory(\s|·|$)/i.test(String(text || "").trim());
export const isPrologueBar = (text) => /^prologue(\s|·|$)/i.test(String(text || "").trim());

// "COLD OPEN · DAY 30 · 16:40 · THE CANYON" → true (the cold-open scene's Situation Bar)
export const isColdBar = (text) => /^cold\s+open(\s|·|$)/i.test(String(text || "").trim());
// the bar as the viewer reads it: "DAY 30 · 16:40 · THE CANYON" (the "COLD OPEN ·" prefix is production data)
export const coldBarText = (text) => String(text || "").replace(/^\s*cold\s+open\s*·?\s*/i, "");

// "EXHIBIT · DAY 5 · THE DELIVERY ORDER" → true (opening frame F4): no day card, no status card, outside the day count
export const isExhibitBar = (text) => /^exhibit(\s|·|$)/i.test(String(text || "").trim());
// the opening frame code from frontmatter opening.frame ("F4 · Exhibit (…)" → "F4"); none = F1 with cold_open, else F2 (README 2026-11-19)
export const openingFrame = (front) => {
  const m = /\bF\s*([1-5])\b/i.exec(String(front?.opening?.frame || ""));
  return m ? `F${m[1]}` : front?.cold_open ? "F1" : "F2";
};

/** "@ STATUS · DAY 7 · Medicine: half a bag · Camp: 18 · At the fence: 9" → card data (never narrated).
 *  "@ RULE · 1 · Noise is a dinner bell." (v5) → { type: "rule", n: 1, text, items: [] } */
export function parseCardLine(text) {
  const parts = text.replace(/^@\s*/, "").split(/\s*·\s*/).map((x) => x.trim()).filter(Boolean);
  const type = (parts.shift() || "CARD").toLowerCase();
  if (type === "rule") {
    const n = /^\d+$/.test(parts[0] || "") ? Number(parts.shift()) : null;
    return { type, n, text: parts.join(" · "), label: n != null ? `SURVIVAL RULE ${n}` : "SURVIVAL RULE", items: [] };
  }
  const items = [];
  const labels = [];
  for (const p of parts) {
    const m = p.match(/^([^:]+):\s*(.+)$/);
    if (m) items.push({ label: m[1].trim(), value: m[2].trim() });
    else labels.push(p);
  }
  return { type, label: labels.join(" · "), items };
}

/** "% CAST · You (firefighter, POV) · the courier (right behind you) · eight infected · total 13, then 12" → {items:[{who,state}], total} */
export function parseCastLine(text) {
  const body = String(text).replace(/^%?\s*CAST\s*[·:]?\s*/i, "");
  // split on " · " but not inside parentheses
  const parts = [];
  let depth = 0, cur = "";
  for (const ch of body) {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "·" && depth === 0) { parts.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  const items = [];
  let total = null;
  for (const p of parts) {
    if (/^total\b/i.test(p)) { total = p.replace(/^total\s*/i, ""); continue; }
    const m = p.match(/^(.*?)\s*\((.*)\)\s*$/);
    items.push(m ? { who: m[1].trim(), state: m[2].trim() } : { who: p, state: "" });
  }
  return { items, total };
}

export const SEGMENTS = ["Cold open", "Day 1", "Week 1", "Month 1", "Year 1", "Scorecard", "Life goes on"];

export function splitFrontmatter(md, onRepair = console.warn) {
  const m = md.replace(/^﻿/, "").match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?([\s\S]*)$/);
  if (!m) throw new Error("Script has no YAML frontmatter (--- ... ---)");
  try {
    return { front: YAML.parse(m[1]), body: m[2] };
  } catch (e) {
    // Writers sometimes leave a top-level plain value with ": " inside it
    // (H2-E029: `version: v02 (… replaced at the user's request: twin knives …)`).
    // Quote such plain scalars (not flow maps/lists, not already quoted) and retry once.
    const fixed = m[1].split(/\r?\n/).map((ln) => {
      const k = ln.match(/^([A-Za-z_][\w-]*):\s+(.+)$/);
      if (!k) return ln;
      const v = k[2].trim();
      if (/^["'{[|>&*!]/.test(v) || !/:\s/.test(v)) return ln;
      return `${k[1]}: ${JSON.stringify(v)}`;
    }).join("\n");
    const front = YAML.parse(fixed);
    onRepair(`  ! frontmatter: quoted plain value(s) with ": " to parse it (${e.message.split("\n")[0]})`);
    return { front, body: m[2] };
  }
}

const TAG_TAIL = /((?:\s*\[[A-Z]+(?::[A-Z]+)?\])+)\s*$/;

// Dialogue line (owner 2026-12-10, docs/script-h3-bridge.md Đ1, docs/script-agent-dialogue-prompt.md): a quoted line on its own
// line with its speaker in capitals — `LENA (quiet, to you): "Then why is the door still shaking?"` — read in the speaker's
// voice (dialogue-voices.mjs → voice/direction.json), never with a "she said" tag. `(…)` = how it is said, and `to <id>` whom.
const DIALOGUE = /^([A-Z][A-Z0-9'’.\- ]{0,30}?)\s*(?:\(([^)]*)\))?\s*:\s*["“](.+?)["”]\s*$/;
const idOf = (s) => String(s || "").toLowerCase().replace(/^(the|a|an)\s+/, "").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
export function parseDialogue(spoken) {
  const m = String(spoken || "").match(DIALOGUE);
  if (!m) return null;
  const bits = (m[2] || "").split(",").map((s) => s.trim()).filter(Boolean);
  const toBit = bits.find((b) => /^to\s+\S/i.test(b));
  const manner = bits.filter((b) => b !== toBit).join(", ");
  return { speaker: idOf(m[1]), say: m[3].trim(), ...(manner ? { manner } : {}), ...(toBit ? { to: idOf(toBit.replace(/^to\s+/i, "")) } : {}) };
}
/** Every character the frontmatter names, by id: protagonist = "you"; others `id`, else the first word of `name`, else `who`
 *  without its article ("the custody sergeant" → custody_sergeant). Used to check dialogue speakers and to pick their voices. */
export function castIds(front) {
  const out = new Map();
  const add = (c, role) => {
    if (!c || typeof c !== "object") return;
    const words = c.name ? String(c.name).trim().split(/\s+/) : [];
    const id = idOf(c.id || words[0] || c.who);
    if (!id) return;
    const entry = { ...c, id, role };
    if (!out.has(id)) out.set(id, entry);
    // "Sergeant Pruitt" → also PRUITT (the last word of the name), when no other character has it
    const last = words.length > 1 && !c.id ? idOf(words[words.length - 1]) : null;
    if (last && !out.has(last)) out.set(last, entry);
  };
  out.set("you", { id: "you", role: "protagonist", ...(front.protagonist || {}) });
  add(front.heroine, "heroine");
  for (const k of ["companions", "supporting", "extras"]) for (const c of [].concat(front[k] || [])) add(c, k);
  return out;
}

export function cleanSpoken(text) {
  return text
    .replace(/\*\*|__|(?<!\w)[*_](?!\w)/g, "") // markdown emphasis
    .replace(/\\([\[\]#*_>-])/g, "$1") // Google-Docs export escapes
    .replace(/\s+/g, " ")
    .trim();
}

/** The opening-hook rules (owner 2026-11-18, docs/script-agent-opening-hook-prompt.md): the cold open's shape, and the first minute of
 *  Day 0 (first kill by the job, no postcard [WIDE] run before the first fight is over). Warnings only. */
const normLine = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
export function openingChecks({ front, lines, nar, partial = false }) {
  const h3 = productionMethod(front, {script: true}) === "H3";
  const W = [];
  const T = Number((/\bT\s*(\d)/.exec(String(front.combat?.rubric || "")) || [])[1]);
  const nonFighting = Number.isFinite(T) && T <= 1;
  const sequel = !!front.series?.prev && Number(front.series?.part) > 1;
  const coldBars = lines.filter((l) => l.kind === "bar" && l.cold);
  const cold = nar.filter((l) => l.tags.includes("COLD"));
  const R = "(opening-hook rule 2026-11-18)";
  const frame = openingFrame(front);
  // F4 exhibit (README 2026-11-19): bar at the very start of Part 1, 2–3 [EXHIBIT] lines, the first "Exhibit one: …",
  // exhibit.{day,item,insert,payoff}, one line repeated word for word in the scene on exhibit.day
  const exBars = lines.filter((l) => l.kind === "bar" && l.exhibit);
  const exLines = nar.filter((l) => l.tags.includes("EXHIBIT"));
  const hasExhibit = frame === "F4" || exBars.length || exLines.length || front.exhibit;
  if (h3 && hasExhibit) W.push("A3: F4 / EXHIBIT is retired for H3.");
  if (!h3 && hasExhibit) {
    const RX = "(opening frame F4, Writing Rules v5.33)";
    const bar = exBars[0];
    if (frame !== "F4") W.push(`"> EXHIBIT" scene / [EXHIBIT] lines but opening.frame is ${frame}`);
    if (exBars.length > 1) W.push(`${exBars.length} "> EXHIBIT" bars — one exhibit per video`);
    if (!bar) W.push(`opening.frame F4 but no "> EXHIBIT · DAY N · ITEM" bar ${RX}`);
    else {
      const firstBar = lines.find((l) => l.kind === "bar");
      if (bar.part !== 1 || firstBar !== bar) W.push(`The "> EXHIBIT" scene must be the first scene of Part 1 ${RX}`);
      if (bar.exhibit_day == null) W.push(`The exhibit bar names no day ("> EXHIBIT · DAY 5 · ITEM"): "${bar.text}"`);
      const inScene = nar.filter((l) => l.scene === bar.scene);
      for (const l of inScene) if (!l.tags.includes("EXHIBIT")) W.push(`Line in the EXHIBIT scene without [EXHIBIT] (${l.id}): "${l.text.slice(0, 50)}"`);
      for (const l of exLines) if (l.scene !== bar.scene) W.push(`[EXHIBIT] line outside the EXHIBIT scene (${l.id}): "${l.text.slice(0, 50)}"`);
      // Writing Rules v5.36 (H2-E018 v12, 2026-11-22): the exhibit may be ONE line ("Exhibit one: …"), repeated on its day without "Exhibit one:"
      if (inScene.length < 1 || inScene.length > 3) W.push(`The exhibit has ${inScene.length} line(s) — write 1–3 ${RX}`);
      if (inScene.length && !/^exhibit one\b/i.test(inScene[0].text)) W.push(`The first exhibit line should start "Exhibit one: …" (${inScene[0].id})`);
      const ex = front.exhibit || {};
      if (!front.exhibit) W.push(`No exhibit in the frontmatter ({ day, item, insert, payoff })`);
      else for (const k of ["day", "item", "insert", "payoff"]) if (ex[k] == null || ex[k] === "") W.push(`exhibit.${k} missing in the frontmatter`);
      if (ex.day != null && bar.exhibit_day != null && Number(ex.day) !== bar.exhibit_day) W.push(`exhibit.day ${ex.day} ≠ the exhibit bar's Day ${bar.exhibit_day}`);
      const xd = ex.day != null ? Number(ex.day) : bar.exhibit_day;
      if (xd != null) {
        const later = lines.filter((l) => l.kind === "bar" && !l.exhibit && l.day === xd);
        if (!later.length) W.push(`The exhibit names Day ${xd}, but no later scene is set on Day ${xd} — its payoff needs that scene`);
        const restSet = new Set(nar.filter((l) => !l.tags.includes("EXHIBIT") && later.some((b) => b.scene === l.scene)).map((l) => normLine(l.text)));
        const noLabel = (t) => normLine(String(t).replace(/^\s*exhibit one\s*:\s*/i, ""));
        if (later.length && !inScene.some((l) => restSet.has(normLine(l.text)) || restSet.has(noLabel(l.text)))) W.push(`No [EXHIBIT] line is repeated word for word in the Day ${xd} scene(s) — the payoff re-uses the same insert ${RX}`);
      }
    }
  }
  if (!coldBars.length && !cold.length) {
    if ((h3 || nonFighting) && !sequel && frame === "F1") W.push(`opening.frame F1 but no "> COLD OPEN" scene ${R}`);
    else if (h3 && nonFighting && !sequel && frame === "F2") W.push("A3: F2 requires T ≥ 2 or a sequel.");
    else if (nonFighting && !sequel && frame === "F2") W.push(`No cold open: the hero's job is not a fighting job (combat rubric T${T}) — Part 1 should open with a "> COLD OPEN · DAY N · …" scene of 3–5 [COLD] lines ${R}`);
    if (front.cold_open) W.push(`cold_open in the frontmatter but no "> COLD OPEN" scene in Part 1`);
  } else {
    const bar = coldBars[0];
    if (coldBars.length > 1) W.push(`${coldBars.length} "> COLD OPEN" bars — one cold open per video`);
    if (sequel) W.push(`A sequel opens with its "> PREVIOUSLY" recap, never a cold open ${R}`);
    if (!bar) W.push(`[COLD] lines without a "> COLD OPEN · DAY N · …" bar`);
    else {
      const firstBar = lines.find((l) => l.kind === "bar");
      if (bar.part !== 1 || firstBar !== bar) W.push(`The "> COLD OPEN" scene must be the first scene of Part 1`);
      if (bar.cold_day == null) W.push(`The cold-open bar names no day ("> COLD OPEN · DAY 30 · 16:40 · PLACE"): "${bar.text}"`);
      if (!h3 && !/\b\d{1,2}:\d{2}\b/.test(bar.text)) W.push(`The cold-open bar has no clock time (the plate's light needs it): "${bar.text}"`);
      for (const l of cold) if (l.scene !== bar.scene) W.push(`[COLD] line outside the COLD OPEN scene (${l.id}): "${l.text.slice(0, 50)}"`);
      const inScene = nar.filter((l) => l.scene === bar.scene);
      for (const l of inScene) if (!l.tags.includes("COLD")) W.push(`Line in the COLD OPEN scene without [COLD] (${l.id}): "${l.text.slice(0, 50)}"`);
      if (h3) {
        if (frame !== "F1") W.push("A3: COLD OPEN requires opening.frame F1.");
        const count = inScene[0]?.text.trim().split(/\s+/).length ?? 0;
        if (inScene.length !== 1 || count < 8 || count > 15)
          W.push("A3: F1 requires exactly one [COLD] line of 8–15 words.");
      } else if (inScene.length < 3 || inScene.length > 5) W.push(`The cold open has ${inScene.length} line(s) — write 3–5 ${R}`);
      for (const l of inScene) if (!h3 && l.text.split(/\s+/).length > 16) W.push(`Cold-open line over 16 words (${l.id}): "${l.text.slice(0, 60)}…"`);
      if (bar.cold_day != null) {
        const later = lines.filter((l) => l.kind === "bar" && !l.cold && l.day === bar.cold_day);
        if (!partial && !later.length) W.push(`The cold open borrows Day ${bar.cold_day}, but no later scene is set on Day ${bar.cold_day} — it must be told in full later`);
        if (front.cold_open?.day != null && Number(front.cold_open.day) !== bar.cold_day) W.push(`cold_open.day ${front.cold_open.day} ≠ the cold-open bar's Day ${bar.cold_day}`);
        // the payoff: one cold-open line repeated word for word where the story reaches that moment
        const rest = nar.filter((l) => !l.tags.includes("COLD") && later.some((b) => b.scene === l.scene));
        const restSet = new Set(rest.map((l) => normLine(l.text)));
        if (later.length && !inScene.some((l) => restSet.has(normLine(l.text)))) W.push(`No cold-open line is repeated word for word in the Day ${bar.cold_day} scene(s) — the payoff lets the viewer recognise the moment ${R}`);
      }
      if (!front.cold_open) W.push(`No cold_open in the frontmatter ({ day, from, cut })`);
      else for (const k of ["day", "from", "cut"]) if (front.cold_open[k] == null || front.cold_open[k] === "") W.push(`cold_open.${k} missing in the frontmatter`);
    }
  }
  // the first minute of Day 0: Part 1's story lines from the [HOOK] to the end of the first fight's scene
  const p1 = nar.filter((l) => l.part === 1 && !["COLD", "RECAP", "EXHIBIT"].some((t) => l.tags.includes(t)));
  const f = p1.findIndex((l) => l.tags.includes("FIGHT"));
  if (f >= 0) {
    const fightScene = p1[f].scene;
    let end = f; while (end + 1 < p1.length && p1[end + 1].scene === fightScene) end++;
    const fight = p1.slice(f, end + 1);
    // a fighting job's weapon IS the job: the check is for the non-fighting heroes (T ≤ 1)
    if (nonFighting && !fight.some((l) => l.tags.some((t) => t.startsWith("JOB:")))) W.push(`The first fight of Part 1 (${p1[f].id}) has no [JOB:*] beat — the first kill uses the job's tool or knowledge ${R}`);
    let run = 0, worst = 0, at = null;
    for (const l of p1.slice(0, end + 1)) { run = l.tags.includes("WIDE") ? run + 1 : 0; if (run > worst) { worst = run; at = l.id; } }
    if (worst > 2) W.push(`${worst} [WIDE] lines in a row before the first fight is over (to ${at}) — at most 2, each showing the threat moving; the montage goes after the fight ${R}`);
  }
  return W;
}

/** Returns {front, segments:[{n,name}], parts:[{n,title,short_title,first,last,words}], lines:[...flat], stats, warnings:[]} */
export function parseScript(md, { stage = "production", onRepair, includeProductionNotes = stage === "production" } = {}) {
  if (!["draft", "final", "production"].includes(stage)) throw new Error("Unknown script check stage");
  const { front, body } = splitFrontmatter(md, onRepair);
  const method = productionMethod(front, { script: true })
    ?? "INVALID:" + (front.production_method ?? front.build ?? front.method ?? "missing production_method");
  const h3 = method === "H3";
  const warnings = [];
  const segments = [];
  let cur = null;
  let scene = 0;
  let fightRun = null; // the open [FIGHT] passage (blow-by-blow check)
  let part = null; // "### Part N · Title" — continues across segment headings until the next part heading
  const partHeads = [];
  // Script system v5 (Drive README 2026-10-17): no "## N. Segment" headings, only "### Part N · Title".
  // Each part is then a segment (n = part n, so line ids stay s<n>_<nnn>), and "> SCORECARD" (Ep. 2) opens
  // segment 6 — the scorecard role the planner and builder already know — inside the last part.
  const v5 = !/^\s*\\?#{1,3}\s*\d+\s*[.)]/m.test(body) && /^\s*\\?#{2,4}\s*Part\s+\d+/im.test(body);
  // one-video format (Drive README 2026-10-19): one file <ID>_script_final.md = the whole 60-day story, 10 parts,
  // no episode_id / ep. The scorecard must not collide with Part 6's segment, so it takes segment parts+1 (11)
  // and the coda parts+2; older 5-part scripts keep 6 / 7. episode.json → roles carries the numbers.
  const nPartHeads = (body.match(/^\s*\\?#{2,4}\s*Part\s+\d+/gim) || []).length;
  const partial = h3 && stage === "draft" && nPartHeads < 10;
  const oneVideo = v5 && !front.episode_id && !!front.story_id && (partial || nPartHeads > 5 || /one[\s-]?video/i.test(String(front.format || "")));
  const SCORE = oneVideo ? Math.max(6, nPartHeads + 1) : 6, CODA = SCORE + 1;
  // special episode (frontmatter `special: true`, H2-SP01, Drive README 2026-11-19): its own part count (12), days "1-60",
  // rules 1–N, Day 30 at the end of the last Trapped part, STATUS fields from `status_fields`, scorecard as text (no `scores`)
  const special = oneVideo && front.special === true;
  const nParts = special ? (Array.isArray(front.parts) && front.parts.length ? front.parts.length : nPartHeads) : 10;
  let lastDay = null;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim().replace(/^\\(?=#)/, "").replace(/^(#+)\\(?=#)/, "$1").replace(/\\#/g, "#");
    if (!line) continue;
    const ph = line.match(/^#{2,4}\s*Part\s+(\d+)\s*[·:.\-–—]\s*(.+)$/i);
    if (ph) {
      part = Number(ph[1]);
      partHeads.push({ n: part, title: ph[2].trim() });
      if (v5) {
        cur = { n: part, name: ph[2].trim(), lines: [] };
        segments.push(cur);
      }
      continue;
    }
    if (v5 && /^\\?>\s*SCORECARD\s*$/i.test(line)) {
      cur = { n: SCORE, name: "Scorecard", lines: [] };
      segments.push(cur);
      continue;
    }
    const h = line.match(/^#{1,3}\s*(\d+)\s*[.)]\s*(.+)$/);
    if (h) {
      // The segment's ROLE comes from its name, not its heading number: since 2026-10-17 the scorecard may come
      // after "Life goes on" (## 6. Life goes on / ## 7. Scorecard). The pipeline always calls the scorecard
      // segment 6 and the coda segment 7; lines stay in script order.
      const role = SEGMENTS.findIndex((s) => s.toLowerCase() === h[2].trim().toLowerCase());
      cur = { n: role >= 0 ? role + 1 : Number(h[1]), name: h[2].trim(), lines: [] };
      segments.push(cur);
      continue;
    }
    if (!cur) {
      warnings.push(`Text before first segment heading ignored: "${line.slice(0, 60)}"`);
      continue;
    }
    const unescaped = line.replace(/^\\>/, ">");
    if (unescaped.startsWith(">")) {
      scene++;
      const text = cleanSpoken(unescaped.replace(/^>\s*/, ""));
      // "> COLD OPEN · DAY 30 · …" (owner 2026-11-18): a moment from later in the story told first — it carries cold_day, never
      // `day`: no day card, and it does not move the day count (Day 0 after it is still a new day and gets its card)
      if (isColdBar(text)) {
        const cd = coldBarText(text).match(/^DAY\s+(\d+)\b/i);
        cur.lines.push({ kind: "bar", text, scene, part, cold: true, ...(cd ? { cold_day: Number(cd[1]) } : {}) });
        continue;
      }
      // "> EXHIBIT · DAY 5 · ITEM" (opening frame F4, README 2026-11-19): the exhibit told first over its insert — exhibit_day, never
      // `day`: no day card, no status card, and Day 0 after it opens with no card (tts.py: the exhibit bar is not a "first bar")
      if (isExhibitBar(text)) {
        const xd = text.match(/\bDAY\s+(\d+)\b/i);
        cur.lines.push({ kind: "bar", text, scene, part, exhibit: true, ...(xd ? { exhibit_day: Number(xd[1]) } : {}) });
        continue;
      }
      // "> MEMORY · DAY 0 · …" / "> PROLOGUE · …" (special episodes): outside the day count, so they never move lastDay
      if (isMemoryBar(text) || isPrologueBar(text)) {
        const md = text.match(/\bDAY\s+(\d+)\b/i);
        const hide = isMemoryBar(text) && /\btime\s+unknown\b/i.test(text);
        cur.lines.push({ kind: "bar", text, scene, part, ...(isMemoryBar(text) ? { memory: true, ...(md ? { memory_day: Number(md[1]) } : {}) } : { prologue: true }), ...(hide ? { hide: true } : {}) });
        continue;
      }
      // the first bar of each new day may open with a full-screen day card ("DAY 7")
      const dm = text.match(/^DAY\s+(\d+)\b/i);
      const day = dm ? Number(dm[1]) : null;
      const newDay = day != null && day !== lastDay;
      if (day != null) lastDay = day;
      // "> PREVIOUSLY" (sequel scripts): the recap scene of the previous episode — no day, no day card
      const recap = /^previously(\s|$)/i.test(text);
      cur.lines.push({ kind: "bar", text, scene, part, ...(day != null ? { day, new_day: newDay } : {}), ...(recap ? { recap: true } : {}) });
      continue;
    }
    // "% CAST · You (firefighter, POV) · Mira (voice only) · eight infected · total 4" (Writing Rules 5.8, 2026-10-17):
    // who is in this scene — never read aloud, never shown; the source of truth for the shot plan
    if (/^%\s*CAST\b/i.test(unescaped)) {
      cur.lines.push({ kind: "cast", text: cleanSpoken(unescaped.replace(/^%\s*/, "")), cast: parseCastLine(unescaped), scene, part });
      continue;
    }
    // "% STAGE · door LEFT · sofa CENTRE (its back to the door) · You RIGHT by the balcony, far from the door · exit: balcony rope"
    // (owner 2026-11-06, fight blocking from the script side): the geography of a fight — never read aloud; it rides on the
    // scene's % CAST entry (`stage`, several lines joined with " | ") → shots.json scenes[k].stage → part-pack
    if (/^%\s*STAGE\b/i.test(unescaped)) {
      const txt = cleanSpoken(unescaped.replace(/^%\s*STAGE\s*[·:-]?\s*/i, ""));
      const castLine = [...cur.lines].reverse().find((l) => l.kind === "cast" && l.scene === scene);
      if (castLine) castLine.stage = castLine.stage ? `${castLine.stage} | ${txt}` : txt;
      else warnings.push(`% STAGE line without a % CAST line in its scene (put it under % CAST): "${unescaped.slice(0, 60)}"`);
      continue;
    }
    // "% SHOW · the canal map" (script bridge Đ5, owner 2026-12-10): what a long talk scene shows on screen (a map, a plan, a
    // diagram, a cutaway) — never read aloud; rides on the scene's % CAST entry (`show`, a list) like % STAGE
    if (/^%\s*SHOW\b/i.test(unescaped)) {
      const txt = cleanSpoken(unescaped.replace(/^%\s*SHOW\s*[·:-]?\s*/i, ""));
      const castLine = [...cur.lines].reverse().find((l) => l.kind === "cast" && l.scene === scene);
      if (castLine) (castLine.show ||= []).push(txt);
      else warnings.push(`% SHOW line without a % CAST line in its scene (put it under % CAST): "${unescaped.slice(0, 60)}"`);
      continue;
    }
    // "% CUT · <old line>" (owner 2026-11-13, H2-E034): a narration line merged into a neighbour or cut after the voice was made.
    // It keeps its number (so every later line id, voice take and shot id stays the same) but is never read or shown.
    // A whole scene cut (owner 2026-11-16, H2-E036): its Situation Bar becomes "% CUT · > DAY …" — it still counts as a scene
    // (scene numbers of every later scene, the part files' `scenes` keys, stay the same) and keeps its line number; its
    // "% CUT · % CAST …" / "% CUT · % STAGE …" lines take no number (cast lines never do).
    if (/^%\s*CUT\b/i.test(unescaped)) {
      const inner = unescaped.replace(/^%\s*CUT\s*[·:-]?\s*/i, "").replace(/^\\>/, ">");
      if (/^%\s*(CAST|STAGE)\b/i.test(inner)) continue;
      if (inner.startsWith(">")) scene++;
      cur.lines.push({ kind: "held", text: cleanSpoken(inner.replace(/^>\s*/, "")), scene, part });
      continue;
    }
    if (/^%\s*[A-Z]+\b/.test(unescaped)) { warnings.push(`Unknown % line (only % CAST, % STAGE, % SHOW, % CUT; never read aloud): "${unescaped.slice(0, 60)}"`); continue; }
    if (unescaped.startsWith("@")) {
      const card = parseCardLine(cleanSpoken(unescaped));
      if (card.type === "rule") {
        if (!card.text) warnings.push(`Rule card without text: "${unescaped.slice(0, 60)}"`);
      } else if (!card.items.length) warnings.push(`Card line without "Label: value" items in segment ${cur.n}: "${unescaped.slice(0, 60)}"`);
      cur.lines.push({ kind: "card", text: cleanSpoken(unescaped.replace(/^@\s*/, "")), card, scene, part });
      continue;
    }
    let text = unescaped.replace(/\\\[/g, "[").replace(/\\\]/g, "]");
    let tags = [];
    const t = text.match(TAG_TAIL);
    if (t) {
      tags = [...t[1].matchAll(/\[([A-Z]+(?::[A-Z]+)?)\]/g)].map((x) => x[1]);
      text = text.slice(0, t.index);
    }
    // a tag at the start or inside the sentence ("[FIGHT] He comes at Freya…") is a tag too — never read aloud
    // (owner 2026-10-21, H2-E005: the narrator said "fight")
    text = text.replace(/\[([A-Z]+(?::[A-Z]+)?)\]\s*/g, (m, tag) => { tags.push(tag); return ""; });
    for (const tag of tags) if (!KNOWN_TAGS.has(tag)) warnings.push(`Unknown tag [${tag}] in segment ${cur.n}`);
    const spoken = cleanSpoken(text);
    if (!spoken) continue;
    const dlg = parseDialogue(spoken);
    if (dlg) {
      const { say, ...who } = dlg;
      cur.lines.push({ kind: "narration", text: say, tags, scene, part, dialogue: true, ...who });
      continue;
    }
    // owner 2026-11-01 (H2-E019): the hero never weighs options aloud ("You could X, or Y") — he decides at once
    // Owner 2026-11-06: [CHOICE] lines are written as decisive actions by the script system — build them as written.
    // Only a leftover hesitation line ("You could X, or Y.") is still flagged.
    if (/\byou (could|can)\b[^.]*,\s*or\b/i.test(spoken))
      warnings.push(`Hesitation line in segment ${cur.n} ("You could …, or …") — the hero decides at once: "${spoken.slice(0, 70)}"`);
    // owner 2026-11-02 (H2-E023): a fight is told in 1–2 short lines and the animation carries it — no blow-by-blow
    // ("The first… The second gets a knee… The third, a kick…"); count blow lines after each [FIGHT] in the same scene
    if (tags.includes("FIGHT")) fightRun = { seg: cur.n, scene, n: 0, at: spoken };
    else if (fightRun && (fightRun.seg !== cur.n || fightRun.scene !== scene)) fightRun = null;
    else if (!h3 && fightRun && BLOW.test(spoken) && ++fightRun.n === 2)
      warnings.push(`Fight told blow by blow in segment ${cur.n} ("${fightRun.at.slice(0, 50)}" + 2 or more blow lines) — keep 1–2 short lines, the animation carries the fight`);
    cur.lines.push({ kind: "narration", text: spoken, tags, scene, part });
  }

  // Validation against the README contract.
  const names = segments.map((s) => s.n);
  if (v5) {
    // v5: exactly 5 parts per video (Ep. 2 adds the scorecard at the end of part 5); one-video: exactly 10 parts
    const wantParts = partial ? nPartHeads : oneVideo ? nParts : 5;
    if ((h3 ? partHeads.map(h => h.n) : names.filter(n => n !== SCORE)).join(",") !== Array.from({ length: wantParts }, (_, i) => i + 1).join(",")) warnings.push(`Expected exactly ${wantParts} parts (Part 1–${wantParts} in order), found ${partHeads.map((h) => h.n).join(", ")}`);
  } else {
    if (segments.length !== 7) warnings.push(`Expected 7 segments, found ${segments.length}`);
    // 1–5 in order, then the scorecard (6) and the coda (7) in either order
    const okOrder = names.join(",") === "1,2,3,4,5,6,7" || names.join(",") === "1,2,3,4,5,7,6";
    if (!okOrder) warnings.push(`Segment order: expected 1–5 then Scorecard / Life goes on, found ${segments.map((s) => s.name).join(" → ")}`);
  }
  for (const s of segments) {
    for (const l of s.lines) if (l.kind === "bar" && !l.hide && coldBarText(l.text).replace(/^\s*(memory|prologue)\s*·?\s*/i, "").split(/\s+/).length > 8) warnings.push(`Situation Bar longer than 6 words: "${l.text}"`);
  }

  // Flatten with stable ids.
  const lines = [];
  for (const s of segments) {
    let i = 0;
    for (const l of s.lines) {
      // cast lines do not take a number, so narration ids stay the same as in scripts without cast lines
      if (l.kind === "cast") {
        l.id = `s${s.n}_${String(i).padStart(3, "0")}_cast`;
        l.segment = s.n;
        lines.push(l);
        continue;
      }
      i++;
      if (l.kind === "held") continue; // "% CUT": keeps the number, emits nothing
      l.id = `s${s.n}_${String(i).padStart(3, "0")}`;
      l.segment = s.n;
      lines.push(l);
    }
  }
  const words = lines.filter((l) => l.kind === "narration").reduce((a, l) => a + l.text.split(/\s+/).length, 0);

  // Parts = short-ready slices. Headings give the boundaries, frontmatter `parts` the titles.
  const fmParts = Array.isArray(front.parts) ? front.parts : [];
  const parts = partHeads.map((h, k) => {
    const own = lines.filter((l) => l.part === h.n);
    const fm = fmParts.find((p) => Number(p.n) === h.n) || {};
    if (fm.title && fm.title.trim().toLowerCase() !== h.title.toLowerCase()) warnings.push(`Part ${h.n}: heading "${h.title}" ≠ frontmatter "${fm.title}"`);
    const nar = own.filter((l) => l.kind === "narration");
    // a sequel's Part 1 opens with its [RECAP] lines, a cold open with its [COLD] lines; the [HOOK] is the first line after them
    const firstStory = nar.find((l) => !["RECAP", "COLD", "MEMORY", "PROLOGUE", "EXHIBIT"].some((t) => l.tags.includes(t)));
    if (firstStory && !firstStory.tags.includes("HOOK")) warnings.push(`Part ${h.n} does not open with a [HOOK] line${nar[0] !== firstStory ? " (after its [RECAP] / [COLD] / [EXHIBIT] / [MEMORY] / [PROLOGUE] lines)" : ""}`);
    // every part ends on a cliff, except the last part of the story (v5: Ep. 2; older scripts: the last part)
    const story = nar.filter((l) => l.segment !== SCORE);
    const lastOfStory = k === partHeads.length - 1 && (!v5 || oneVideo || Number(front.ep) === 2);
    if (story.length && !lastOfStory && !story[story.length - 1].tags.includes("CLIFF")) warnings.push(`Part ${h.n} does not end on a [CLIFF] line`);
    if (v5) {
      if (!nar.some((l) => l.tags.some((t) => t.startsWith("JOB:")))) warnings.push(`Part ${h.n} has no [JOB:*] beat`);
      if (!nar.some((l) => l.tags.includes("SURVIVAL"))) warnings.push(`Part ${h.n} has no [SURVIVAL] line`);
      if (!h3 && !own.some((l) => l.kind === "card" && l.card.type === "rule")) warnings.push(`Part ${h.n} has no "@ RULE" card`);
    }
    return { n: h.n, title: fm.title || h.title, short_title: fm.short_title || null, act: fm.act || null, days: fm.days != null ? String(fm.days) : null, first: own[0]?.id ?? null, last: own[own.length - 1]?.id ?? null, words: nar.reduce((a, l) => a + l.text.split(/\s+/).length, 0) };
  });


  // dialogue lines (docs/script-agent-dialogue-prompt.md): every speaker / listener is a character of the frontmatter
  if (h3 && front.narration_mode === "third_person") {
    const alias = idOf(front.protagonist?.name?.split(/\s+/)[0] || "");
    if (!alias || (alias !== "you" && castIds(front).has(alias)))
      throw new Error("third_person needs an unambiguous protagonist name");
    for (const l of lines) if (l.dialogue) {
      if (l.speaker === alias) l.speaker = "you";
      if (l.to === alias) l.to = "you";
    }
  }
  const dlgLines = lines.filter((l) => l.dialogue);
  if (dlgLines.length) {
    const ids = castIds(front);
    const unknown = new Map();
    for (const l of dlgLines) for (const id of [l.speaker, l.to].filter(Boolean)) if (!ids.has(id)) unknown.set(id, unknown.get(id) || l.id);
    for (const [id, at] of unknown) warnings.push(`Dialogue: "${id.toUpperCase()}" (first at ${at}) is no character of the frontmatter — give the character \`id: ${id}\` (heroine / companions / supporting / extras)`);
    for (const id of new Set(dlgLines.map((l) => l.speaker))) {
      const c = ids.get(id);
      if (c && id !== "you" && !c.voice) warnings.push(`Dialogue: ${id} speaks but has no \`voice: { sex, age, tone }\` in the frontmatter — the voice is guessed`);
    }
    for (const l of dlgLines) if (l.text.split(/\s+/).length > 20) warnings.push(`Dialogue line ${l.id} has ${l.text.split(/\s+/).length} words (keep ≤ 12, ≤ 20 in a key scene): "${l.text.slice(0, 50)}"`);
  }
  // a quoted line still told inside narration ("…," the sergeant shouts.) — fine in old scripts, flagged once a script uses dialogue lines
  if (dlgLines.length) for (const l of lines.filter((x) => x.kind === "narration" && !x.dialogue && /["“][^"”]{3,}["”]/.test(x.text)))
    warnings.push(`Quoted speech inside narration (${l.id}) — write it as its own dialogue line NAME: "…": "${l.text.slice(0, 60)}"`);

  if (v5) {
    // a one-video story ends like the old Ep. 2 (scorecard + "file closed.") and opens like Ep. 1
    const ep = oneVideo ? 2 : Number(front.ep);
    const nar = lines.filter((l) => l.kind === "narration");
    if (!oneVideo && ep !== 1 && ep !== 2) warnings.push(`frontmatter ep is "${front.ep}" — expected 1 or 2`);
    // a sequel (frontmatter series: { prev, offset }) runs offset … offset + 60, e.g. "60-120"
    const off = Number(front.series?.offset) || 0, wantDays = `${off}-${off + 60}`;
    if (oneVideo && !special && String(front.days || "") !== wantDays) warnings.push(`days is "${front.days}" — a one-video story runs "${wantDays}"${off ? ` (series offset ${off})` : ""}`);
    if (special && !/^\d+-\d+$/.test(String(front.days || ""))) warnings.push(`days is "${front.days}" — a special episode still names its span ("1-60")`);
    // [MEMORY] / [PROLOGUE] (special episodes): every such line sits in a scene under its own bar, and that scene holds nothing else
    for (const [tag, flag, bar] of [["MEMORY", "memory", "> MEMORY · DAY 0 · HH:MM · PLACE"], ["PROLOGUE", "prologue", "> PROLOGUE · YEAR · PLACE"]]) {
      const bars = lines.filter((l) => l.kind === "bar" && l[flag]);
      const tagged = nar.filter((l) => l.tags.includes(tag));
      if ((bars.length || tagged.length) && !special) warnings.push(`[${tag}] / "${bar}" belong to special episodes only (frontmatter special: true)`);
      for (const l of tagged) if (!bars.some((b) => b.scene === l.scene)) warnings.push(`[${tag}] line outside a "${bar}" scene (${l.id}): "${l.text.slice(0, 50)}"`);
      for (const b of bars) for (const l of nar.filter((x) => x.scene === b.scene && !x.tags.includes(tag))) warnings.push(`Line in a ${tag} scene without [${tag}] (${l.id}): "${l.text.slice(0, 50)}"`);
    }
    // mass_kill: one object (older scripts) or a list (README 2026-11-18); SP01 adds type zombie | drone
    for (const mk of Array.isArray(front.mass_kill) ? front.mass_kill : front.mass_kill ? [front.mass_kill] : []) {
      if (mk.day == null || !mk.how) warnings.push(`mass_kill item without day / how: ${JSON.stringify(mk).slice(0, 80)}`);
      if (mk.type != null && !/^(zombie|drone|robot)$/i.test(String(mk.type))) warnings.push(`mass_kill type "${mk.type}" — expected zombie | drone | robot`);
    }
    const recapLines = nar.filter((l) => l.tags.includes("RECAP"));
    if (recapLines.length) {
      if (!front.series?.prev) warnings.push(`[RECAP] lines but no series.prev in the frontmatter — which episode do they recall?`);
      const recapBar = lines.find((l) => l.kind === "bar" && l.recap);
      if (!recapBar) warnings.push(`[RECAP] lines without a "> PREVIOUSLY" bar`);
      for (const l of recapLines) if (!recapBar || l.scene !== recapBar.scene) warnings.push(`[RECAP] line outside the PREVIOUSLY scene (${l.id}): "${l.text.slice(0, 50)}"`);
    } else if (front.series?.prev && Number(front.series?.part) > 1) warnings.push(`Sequel (series part ${front.series.part}) without a "> PREVIOUSLY" recap`);
    for (const w of openingChecks({ front, lines, nar, partial })) warnings.push(w);
    if (h3) {
      warnings.push(...writingWarnings({front, lines, parts, nar, scoreSegment: SCORE, partial}));
      warnings.push(...actWarnings(lines, partial ? nPartHeads : 10));
    } else {
      const ruleLines = lines.filter((l) => l.kind === "card" && l.card.type === "rule");
      const rules = ruleLines.map((l) => l.card.n);
      const want = oneVideo ? Array.from({ length: nParts }, (_, i) => i + 1) : ep === 2 ? [6, 7, 8, 9, 10] : [1, 2, 3, 4, 5];
      if (rules.join(",") !== want.join(",")) warnings.push(`Rule cards numbered ${rules.join(", ") || "none"} — expected ${want.join(", ")}`);
      if (oneVideo) for (const l of ruleLines) if (l.part !== l.card.n) warnings.push(`Rule ${l.card.n} sits in Part ${l.part} — rule N belongs in Part N`);
    }
    // status cards: the day + exactly Food and Water; a special episode's `status_fields` (SP01: Power, Skin, Ammo, Food (Sara),
    // Water (Sara)) replace that list — every label must be one of them (a field may be missing early, e.g. Ammo before Day 10)
    const normLab = (s) => String(s).toLowerCase().replace(/\s+/g, " ").trim();
    const fields = special && Array.isArray(front.status_fields) ? front.status_fields.map(normLab) : null;
    for (const l of lines.filter((x) => x.kind === "card" && x.card.type === "status")) {
      const labels = l.card.items.map((i) => normLab(i.label));
      if (fields) {
        const odd = labels.filter((x) => !fields.includes(x));
        if (odd.length) warnings.push(`Status card label(s) ${odd.join(", ")} not in status_fields: "${l.text}"`);
        if (!labels.some((x) => x.startsWith("food")) || !labels.some((x) => x.startsWith("water"))) warnings.push(`Status card without Food / Water: "${l.text}"`);
      } else if (labels.join(",") !== "food,water") warnings.push(`Status card must hold exactly Food and Water: "${l.text}"`);
    }
    if (!h3) for (const l of nar) if (l.text.split(/\s+/).length > 20) warnings.push(`Sentence over 20 words (${l.id}): "${l.text.slice(0, 60)}…"`);
    const hasScore = segments.some((s) => s.n === SCORE && (!h3 || s.name === "Scorecard"));
    if (h3 && !partial && hasScore && !nar.some(l => l.segment === SCORE)) warnings.push("Empty > SCORECARD section");
    if (oneVideo) {
      // README 2026-10-19: Part 5 ends on the Day 30 twist + cliff with no stamp/scorecard; Part 10 ends open, then the scorecard
      // a special episode: the Day 30 cliff ends its last Trapped part (SP01: Part 6)
      const fmP = Array.isArray(front.parts) ? front.parts : [];
      const midN = special ? Math.max(0, ...fmP.filter((p) => /trapped/i.test(String(p.act || ""))).map((p) => Number(p.n))) || Math.floor(nParts / 2) : 5;
      const p5 = nar.filter((l) => l.part === midN && l.segment !== SCORE);
      if (p5.length && !p5[p5.length - 1].tags.includes("CLIFF")) warnings.push(`Part ${midN} does not end on the Day 30 [CLIFF]`);
    }
    if (ep === 1) {
      if (hasScore) warnings.push("Ep. 1 has a > SCORECARD — only Ep. 2 ends with the scorecard");
    } else if (ep === 2 && !partial) {
      if (!hasScore) warnings.push(`${oneVideo ? "Part 10" : "Ep. 2"} has no > SCORECARD section`);
      const S = front.scores || {};
      // a special episode without `scores` shows its SCORECARD lines as text, no stamp, no axes (README 2026-11-19)
      // scoring v7 (owner 2026-12-11, lib/score-v7.mjs): expected (Job Profiles) + score_ledger → the proved axes / index / label
      if (!h3 && usesV7(front)) warnings.push(...scoreV7(front, nar, { scoreSegment: SCORE }).warnings);
      else if (!h3 && !(special && !front.scores)) for (const k of ["trapped", "breakout", "together", "index", "label"]) if (S[k] == null) warnings.push(`scores.${k} missing in the frontmatter`);
      if (!nar.length || !/(^|\s)file closed\.?$/i.test(nar[nar.length - 1].text)) warnings.push(`The story does not end with "The <job> file closed."`);
      for (const k of ["question", "answer", "open_question"]) if (!front.mystery?.[k]) warnings.push(`mystery.${k} missing (the complete story needs question, answer and open_question)`);
    }
    // H2 look rule (Writing Rules 5.9, Drive README 2026-10-17): at most three solid-colour items (helmet or hair, one
    // main garment, one signature item); never text, numbers, logos, badges, unit codes, stripes or small details
    if (["H2", "H3"].includes(method)) { // H3 (3-D) keeps the H2 look rule (docs/script-h3-bridge.md)
      const people = [["protagonist", front.protagonist], ["heroine", front.heroine], ...(front.supporting || []).map((s) => [s.name, s]), ...(front.extras || []).map((x) => [x.who, x])];
      for (const [who, p] of people) {
        if (!p?.look) continue;
        const main = String(p.look).replace(/\([^)]*\)/g, "").split(";")[0]; // drop "(…)" notes first: they may hold a ";"
        const items = main.split(",").map((x) => x.trim()).filter(Boolean);
        if (items.length > 3) warnings.push(`${method} look of ${who} has ${items.length} items (max 3, Writing Rules 5.9): "${main.trim()}"`);
        if (/\b(badge|logo|number|numbered|stripes?|striped|reflective|patch|name tag|insignia|pockets?|zips?|zipper|laces)\b|\d/i.test(main)) warnings.push(`${method} look of ${who} names something the look rule forbids on clothing (text/number/badge/stripe): "${main.trim()}"`);
      }
    }
    // the heroine (v5) takes the loved_one slot the cast tools know; the original stays under `heroine`
    if (front.heroine?.name && !front.loved_one) {
      const tie = String(front.heroine.tie || "").replace(/^G\d\s*·\s*/i, "").toLowerCase();
      front.loved_one = { ...front.heroine, relationship: tie || "heroine" };
    }
  }
  const th = front.thumbnail;
  if (!th && !partial) warnings.push("No `thumbnail` in the frontmatter (hook / headline / scene) — the thumbnail text will need writing by hand");
  else if (th) {
    if (!th.hook || !th.headline) warnings.push("thumbnail needs both `hook` and `headline`");
    // Writing Rules v6 A6 (2026-11-22): every hook 2–4 words, ≤ 20 characters, in capitals; a script may give 3–4 (`hooks`)
    const hookList = [...(th.hook ? [th.hook] : []), ...(Array.isArray(th.hooks) ? th.hooks : [])];
    for (const h of new Set(hookList)) {
      const w = String(h).trim().split(/\s+/).length, n = String(h).trim().length;
      if (w < 2 || w > 4) warnings.push(`thumbnail hook "${h}" is ${w} word(s) — Writing Rules v6: 2–4`);
      if (n > 20) warnings.push(`thumbnail hook "${h}" is ${n} characters — Writing Rules v6: ≤ 20`);
      if (String(h) !== String(h).toUpperCase()) warnings.push(`thumbnail hook "${h}" is not in capitals (Writing Rules v6)`);
    }
    const job = String(front.profession?.name || "").toLowerCase();
    if (th.hook && job && new RegExp(`\\b(the|a|an)\\s+${job}\\b`, "i").test(th.hook)) warnings.push(`thumbnail.hook names the job ("${th.hook}") — address the viewer as "you" instead`);
    const nScenes = Array.isArray(th.scenes) ? th.scenes.length : th.scene ? 1 : 0;
    if (includeProductionNotes && nScenes < 6) warnings.push(`thumbnail has ${nScenes}/6 scenes — Claude will write the missing ${6 - nScenes} in thumbnail.json (every episode gets 6 variants A–F; docs/thumbnails.md)`);
  }
  if (partHeads.length && lines.some((l) => l.part == null)) warnings.push(`${lines.filter((l) => l.part == null).length} line(s) come before the first "### Part" heading and belong to no part`);
  const count = (k) => lines.filter((l) => l.kind === k).length;
  const story = v5 ? { story_id: front.story_id ?? null, ep: oneVideo ? null : Number(front.ep) || null, ep_title: front.ep_title ?? null, days: front.days ?? null, series: front.series ?? null, ...(front.cold_open ? { cold_open: front.cold_open } : {}), ...(front.exhibit ? { exhibit: front.exhibit } : {}), opening_frame: openingFrame(front), other_episode: oneVideo ? null : front.other_episode ?? null, one_video: oneVideo, ...(special ? { special: true } : {}) } : null;
  return { method, format: v5 ? "v5" : "v4", roles: { scorecard: SCORE, coda: CODA, ...(special && !front.scores ? { text_scorecard: true } : {}) }, ...(oneVideo ? { one_video: true } : {}), ...(special ? { special: true } : {}), ...(story ? { story } : {}), front, segments: segments.map((s) => ({ n: s.n, name: s.name })), parts, lines, stats: { words, narration_lines: count("narration"), ...(dlgLines.length ? { dialogue_lines: dlgLines.length, speakers: [...new Set(dlgLines.map((l) => l.speaker))] } : {}), bars: count("bar"), cards: count("card"), parts: parts.length }, warnings };
}
