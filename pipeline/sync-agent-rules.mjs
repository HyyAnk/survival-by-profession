// Continuous Live Sync (3 layers):
//   1. CLAUDE.md (SSOT) -> .agents/rules/claude_part*.md (lossless, <= 20 KB each)
//   2. Claude project memory (MEMORY.md Owner rules + feedback-*.md) -> .agents/rules/claude_feedback_part*.md
//   3. ~/.claude/skills (+ .claude/skills) -> .agents/skills/<name>/ (native Windows-safe mirror)
// Shared automatically between Claude Code (SessionStart / PostToolUse) and Antigravity (SessionStart / PreInvocation / PostToolUse),
// plus a fast guard at pipeline/run.mjs startup. Never edit generated files in .agents/rules/ or .agents/skills/.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, "..");

const AGENTS_DIR = path.join(ROOT, ".agents");
const RULES_DIR = path.join(AGENTS_DIR, "rules");
const SKILLS_DIR = path.join(AGENTS_DIR, "skills");
const STATE_PATH = path.join(RULES_DIR, ".claude_sync.json");
const SKILLS_JSON_PATH = path.join(AGENTS_DIR, "skills.json");

const MAX_FILE_BYTES = 20000; // hard safety margin under Antigravity's 24,000-byte per-file rule cap
const HARD_CAP_BYTES = 24000;
const BUDGET_MAX_EST_TOKENS = 18000; // safety margin under Antigravity's 20,000-token always_on rules cap
const COMMENT_HEADER_RESERVE = 260;
const FEEDBACK_SOURCE = "Claude project memory (MEMORY.md + feedback-*.md)";

const sha256 = (bufOrStr) => crypto.createHash("sha256").update(bufOrStr).digest("hex");

function splitIntoChunks(rawText, maxPartBytes = MAX_FILE_BYTES) {
  const maxBodyBytes = maxPartBytes - COMMENT_HEADER_RESERVE;
  if (rawText.length === 0) return [""];

  // Preserve exact line slices (including \r\n or \n) for 100% lossless byte-for-byte round-trip.
  const lines = rawText.match(/[^\n]*\n|[^\n]+$/g) || [rawText];

  // Group into cohesive blocks at "## " headings first so Antigravity receives clean sections.
  const blocks = [];
  let cur = "";
  for (const ln of lines) {
    if (/^##\s/.test(ln) && cur.length > 0) {
      blocks.push(cur);
      cur = ln;
    } else {
      cur += ln;
    }
  }
  if (cur.length > 0) blocks.push(cur);

  // Subdivide any oversized single block on line boundaries.
  const atomicBlocks = [];
  for (const blk of blocks) {
    if (Buffer.byteLength(blk, "utf8") <= maxBodyBytes) {
      atomicBlocks.push(blk);
      continue;
    }
    const blkLines = blk.match(/[^\n]*\n|[^\n]+$/g) || [blk];
    let acc = "";
    for (const l of blkLines) {
      const lBytes = Buffer.byteLength(l, "utf8");
      if (lBytes > maxBodyBytes) {
        if (acc) {
          atomicBlocks.push(acc);
          acc = "";
        }
        atomicBlocks.push(l);
        continue;
      }
      if (Buffer.byteLength(acc, "utf8") + lBytes > maxBodyBytes && acc) {
        atomicBlocks.push(acc);
        acc = l;
      } else {
        acc += l;
      }
    }
    if (acc) atomicBlocks.push(acc);
  }

  // Greedily pack atomic blocks into final parts under maxBodyBytes.
  const chunks = [];
  let chunk = "";
  for (const blk of atomicBlocks) {
    const blkBytes = Buffer.byteLength(blk, "utf8");
    if (chunk && Buffer.byteLength(chunk, "utf8") + blkBytes > maxBodyBytes) {
      chunks.push(chunk);
      chunk = blk;
    } else {
      chunk += blk;
    }
  }
  if (chunk || chunks.length === 0) chunks.push(chunk);
  return chunks;
}

function makePartHeader(sourceLabel, partNum, totalParts, hashHex) {
  return (
    `---\n` +
    `trigger: always_on\n` +
    `---\n` +
    `<!-- AUTO-GENERATED from ${sourceLabel} (Part ${partNum}/${totalParts}, sha256:${hashHex.slice(0, 12)}). DO NOT EDIT HERE — edit ${sourceLabel} directly; sync runs automatically. -->\n`
  );
}

function writeAtomic(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, content, "utf8");
  fs.renameSync(tmp, filePath);
}

function safeStat(filePath) {
  try {
    const st = fs.statSync(filePath);
    return { exists: true, size: st.size, mtimeMs: Math.trunc(st.mtimeMs) };
  } catch {
    return { exists: false, size: 0, mtimeMs: 0 };
  }
}

function allPartsPresent(prefix, count) {
  const n = count || 0;
  if (n < 1) return false;
  for (let i = 1; i <= n; i++) {
    if (!fs.existsSync(path.join(RULES_DIR, `${prefix}${i}.md`))) return false;
  }
  return true;
}

function removeParts(prefix, keepCount = 0) {
  if (!fs.existsSync(RULES_DIR)) return 0;
  const rx = new RegExp(`^${prefix}(\\d+)\\.md$`);
  let removed = 0;
  for (const name of fs.readdirSync(RULES_DIR)) {
    const m = name.match(rx);
    if (m && Number(m[1]) > keepCount) {
      fs.unlinkSync(path.join(RULES_DIR, name));
      removed++;
    }
  }
  return removed;
}

function writeChunkedParts({ rawText, sourceLabel, prefix, hashHex }) {
  const chunks = splitIntoChunks(rawText, MAX_FILE_BYTES);
  fs.mkdirSync(RULES_DIR, { recursive: true });
  for (let i = 0; i < chunks.length; i++) {
    const header = makePartHeader(sourceLabel, i + 1, chunks.length, hashHex);
    const outContent = header + chunks[i];
    const byteLen = Buffer.byteLength(outContent, "utf8");
    if (byteLen >= HARD_CAP_BYTES) {
      throw new Error(`Generated ${prefix}${i + 1}.md exceeds hard cap (${byteLen} >= ${HARD_CAP_BYTES} bytes)`);
    }
    writeAtomic(path.join(RULES_DIR, `${prefix}${i + 1}.md`), outContent);
  }
  removeParts(prefix, chunks.length);
  return chunks.length;
}

function desiredSkillsConfig() {
  // Skills are mirrored directly into .agents/skills/<name>/ for native Antigravity discovery on Windows.
  return { entries: [] };
}

function listMountedClaudeSkills() {
  const roots = [path.join(os.homedir(), ".claude", "skills")];
  const projSkills = path.join(ROOT, ".claude", "skills");
  if (fs.existsSync(projSkills)) roots.push(projSkills);

  const exclude = new Set([".trash", "synced"]);
  const byName = new Map();
  for (const dir of roots) {
    if (!fs.existsSync(dir)) continue;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!ent.isDirectory() || exclude.has(ent.name)) continue;
      const skillDir = path.join(dir, ent.name);
      const skillFile = path.join(skillDir, "SKILL.md");
      if (fs.existsSync(skillFile)) {
        // Later root (project .claude/skills) overrides user ~/.claude/skills on name conflict.
        byName.set(ent.name, { name: ent.name, root: dir, srcDir: skillDir });
      }
    }
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function walkSkillStats(dir, relPrefix = "", acc = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const ent of entries) {
    if (ent.name === ".DS_Store" || ent.name === "Thumbs.db") continue;
    const full = path.join(dir, ent.name);
    const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
    if (ent.isDirectory()) {
      walkSkillStats(full, rel, acc);
    } else if (ent.isFile()) {
      const st = safeStat(full);
      acc.push(`${rel}:${st.size}:${st.mtimeMs}`);
    }
  }
  return acc;
}

function skillsFingerprint(skills) {
  const parts = [];
  for (const sk of skills) {
    const files = walkSkillStats(sk.srcDir);
    parts.push(`${sk.name}@${sk.srcDir}|${files.join(",")}`);
  }
  return sha256(parts.join("\n"));
}

function allMirroredSkillsPresent(skills) {
  if (!fs.existsSync(SKILLS_DIR)) return skills.length === 0;
  const want = new Set(skills.map((s) => s.name));
  for (const ent of fs.readdirSync(SKILLS_DIR, { withFileTypes: true })) {
    if (!ent.isDirectory() || !want.has(ent.name)) return false;
  }
  for (const sk of skills) {
    if (!fs.existsSync(path.join(SKILLS_DIR, sk.name, "SKILL.md"))) return false;
  }
  return true;
}

function syncSkillsMirror({ force, prevMeta }) {
  const skills = listMountedClaudeSkills();
  const names = skills.map((s) => s.name);
  const fingerprint = skillsFingerprint(skills);

  if (
    !force &&
    prevMeta?.fingerprint === fingerprint &&
    allMirroredSkillsPresent(skills)
  ) {
    return { names, count: skills.length, fingerprint, changed: false };
  }

  fs.mkdirSync(SKILLS_DIR, { recursive: true });
  const keep = new Set(names);
  for (const ent of fs.readdirSync(SKILLS_DIR, { withFileTypes: true })) {
    if (!keep.has(ent.name)) {
      fs.rmSync(path.join(SKILLS_DIR, ent.name), { recursive: true, force: true });
    }
  }

  for (const sk of skills) {
    const dest = path.join(SKILLS_DIR, sk.name);
    const tmp = path.join(SKILLS_DIR, `.${sk.name}.${process.pid}.tmp`);
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.cpSync(sk.srcDir, tmp, { recursive: true, force: true });
    fs.rmSync(dest, { recursive: true, force: true });
    fs.renameSync(tmp, dest);
  }

  return { names, count: skills.length, fingerprint, changed: true };
}

export function resolveClaudeMemoryDir(rootDir = ROOT) {
  const projectsDir = path.join(os.homedir(), ".claude", "projects");
  if (!fs.existsSync(projectsDir)) return null;

  const slug = path.resolve(rootDir).replace(/[:\\/ ]/g, "-");
  const slugLower = slug.toLowerCase();
  const entries = fs.readdirSync(projectsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name.toLowerCase() === slugLower)
    .sort((a, b) => (a.name === slug ? -1 : b.name === slug ? 1 : a.name.localeCompare(b.name)));

  for (const ent of entries) {
    const mem = path.join(projectsDir, ent.name, "memory");
    if (fs.existsSync(path.join(mem, "MEMORY.md"))) return mem;
  }

  const exact = path.join(projectsDir, slug, "memory");
  if (fs.existsSync(path.join(exact, "MEMORY.md"))) return exact;
  return null;
}

function parseFeedbackMeta(filePath, fileName) {
  const raw = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const lines = raw.split("\n").slice(0, 25);
  let name = "";
  let description = "";
  let inFm = lines[0]?.trim() === "---";
  let bodyStart = 0;

  if (inFm) {
    for (let i = 1; i < lines.length; i++) {
      const l = lines[i];
      if (l.trim() === "---") {
        bodyStart = i + 1;
        break;
      }
      const m = l.match(/^(name|description):\s*(.+)$/);
      if (m) {
        const val = m[2].trim().replace(/^["']|["']$/g, "");
        if (m[1] === "name") name = val;
        if (m[1] === "description") description = val;
      }
    }
  }

  if (!description) {
    for (let i = bodyStart; i < lines.length; i++) {
      const t = lines[i].trim();
      if (!t || t.startsWith("#")) continue;
      description = t.slice(0, 180);
      break;
    }
  }

  const title = (name || fileName.replace(/^feedback-|\.md$/g, "")).replace(/^feedback-/, "");
  return { title, description };
}

export function buildFeedbackIndexMarkdown(memoryDir) {
  const memRaw = fs.readFileSync(path.join(memoryDir, "MEMORY.md"), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const memLines = memRaw.split("\n");
  const startIdx = memLines.findIndex((l) => /^##\s+Owner rules\b/i.test(l));
  let ownerLines = [];
  if (startIdx >= 0) {
    let endIdx = memLines.length;
    for (let i = startIdx + 1; i < memLines.length; i++) {
      if (/^##\s+/.test(memLines[i])) {
        endIdx = i;
        break;
      }
    }
    ownerLines = memLines.slice(startIdx + 1, endIdx);
    while (ownerLines.length && ownerLines[0].trim() === "") ownerLines.shift();
    while (ownerLines.length && ownerLines[ownerLines.length - 1].trim() === "") ownerLines.pop();
    // a group line `- [Title](<group>-index.md) — …` (MEMORY.md grouped 2026-12-01): mirror the group's own bullet lines under it,
    // so Antigravity keeps the one-line hooks instead of re-listing those files with their long descriptions
    ownerLines = ownerLines.flatMap((l) => {
      const m = l.match(/^- \[[^\]]*\]\(([a-z0-9-]+-index\.md)\)/i);
      const gp = m && path.join(memoryDir, m[1]);
      if (!gp || !fs.existsSync(gp)) return [l];
      const items = fs.readFileSync(gp, "utf8").replace(/\r\n/g, "\n").split("\n").filter((x) => /^- \[/.test(x)).map((x) => `  ${x}`);
      return [l, ...items];
    });
  }

  const ownerBody = ownerLines.join("\n");
  const feedbackFiles = fs.readdirSync(memoryDir)
    .filter((f) => /^feedback-.*\.md$/i.test(f))
    .sort((a, b) => a.localeCompare(b));

  const extraBullets = [];
  for (const f of feedbackFiles) {
    if (ownerBody.includes(f)) continue;
    const { title, description } = parseFeedbackMeta(path.join(memoryDir, f), f);
    extraBullets.push(`- [${title}](${f}) — ${description || "owner feedback rule"}`);
  }

  const dirForward = memoryDir.replace(/\\/g, "/");
  const out = [
    "# Claude Code Owner Feedback Rules (Auto-Synced)",
    "",
    `Source folder: \`${dirForward}\``,
    "- **Rule:** Every rule below was taught directly by the channel owner inside Claude Code (`Owner rules (feedback)`). Follow them equally alongside `CLAUDE.md`.",
    "- **Full details:** Read any individual `feedback-*.md` inside the source folder above (or `MEMORY.md` there for project/episode notes) whenever deeper context is needed.",
    "",
    "## Owner rules (feedback)",
    ownerBody,
  ];

  if (extraBullets.length > 0) {
    out.push("", "### Additional feedback files (auto-discovered)", ...extraBullets);
  }

  return {
    markdown: out.join("\n") + "\n",
    feedbackCount: feedbackFiles.length,
    unlinkedCount: extraBullets.length,
    memoryDir,
  };
}

function memoryFingerprint(memoryDir) {
  const memSt = safeStat(path.join(memoryDir, "MEMORY.md"));
  const fbNames = fs.readdirSync(memoryDir)
    .filter((f) => /^feedback-.*\.md$/i.test(f))
    .sort((a, b) => a.localeCompare(b));
  const fbStats = fbNames.map((f) => {
    const st = safeStat(path.join(memoryDir, f));
    return `${f}:${st.size}:${st.mtimeMs}`;
  });
  return {
    feedbackCount: fbNames.length,
    fingerprint: sha256(`${memoryDir}|MEMORY.md:${memSt.size}:${memSt.mtimeMs}|${fbStats.join(",")}`),
  };
}

function syncOneSource({ sourcePath, sourceLabel, prefix, force, prevMeta }) {
  const st = safeStat(sourcePath);
  if (!st.exists) {
    const removed = removeParts(prefix, 0);
    return { exists: false, changed: removed > 0 || Boolean(prevMeta?.exists), parts: 0, sha256: null, size: 0, mtimeMs: 0 };
  }

  if (!force && prevMeta?.exists && prevMeta.size === st.size && prevMeta.mtimeMs === st.mtimeMs && allPartsPresent(prefix, prevMeta.parts)) {
    return { ...prevMeta, changed: false };
  }

  const rawBuf = fs.readFileSync(sourcePath);
  const hashHex = sha256(rawBuf);
  const rawText = rawBuf.toString("utf8");

  if (!force && prevMeta?.exists && prevMeta.sha256 === hashHex && allPartsPresent(prefix, prevMeta.parts)) {
    return { exists: true, sha256: hashHex, size: st.size, mtimeMs: st.mtimeMs, parts: prevMeta.parts, changed: false };
  }

  const parts = writeChunkedParts({ rawText, sourceLabel, prefix, hashHex });
  return { exists: true, sha256: hashHex, size: st.size, mtimeMs: st.mtimeMs, parts, changed: true };
}

function syncMemoryFeedback({ force, prevMeta }) {
  const prefix = "claude_feedback_part";
  const memoryDir = resolveClaudeMemoryDir(ROOT);
  if (!memoryDir) {
    const removed = removeParts(prefix, 0);
    return { exists: false, memoryDir: null, fingerprint: null, sha256: null, parts: 0, feedbackCount: 0, unlinkedCount: 0, changed: removed > 0 || Boolean(prevMeta?.exists) };
  }

  const { feedbackCount, fingerprint } = memoryFingerprint(memoryDir);
  if (
    !force &&
    prevMeta?.exists &&
    prevMeta.memoryDir === memoryDir &&
    prevMeta.fingerprint === fingerprint &&
    allPartsPresent(prefix, prevMeta.parts)
  ) {
    return { ...prevMeta, changed: false };
  }

  const built = buildFeedbackIndexMarkdown(memoryDir);
  const hashHex = sha256(Buffer.from(built.markdown, "utf8"));

  if (
    !force &&
    prevMeta?.exists &&
    prevMeta.memoryDir === memoryDir &&
    prevMeta.sha256 === hashHex &&
    allPartsPresent(prefix, prevMeta.parts)
  ) {
    return {
      exists: true,
      memoryDir,
      fingerprint,
      sha256: hashHex,
      parts: prevMeta.parts,
      feedbackCount,
      unlinkedCount: built.unlinkedCount,
      changed: prevMeta.fingerprint !== fingerprint,
    };
  }

  const parts = writeChunkedParts({
    rawText: built.markdown,
    sourceLabel: FEEDBACK_SOURCE,
    prefix,
    hashHex,
  });

  return {
    exists: true,
    memoryDir,
    fingerprint,
    sha256: hashHex,
    parts,
    feedbackCount,
    unlinkedCount: built.unlinkedCount,
    changed: true,
  };
}

export function syncAll({ force = false } = {}) {
  let state = null;
  try {
    if (fs.existsSync(STATE_PATH)) state = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
  } catch {
    state = null;
  }

  const projectClaudePath = path.join(ROOT, "CLAUDE.md");
  if (!fs.statSync(projectClaudePath, {throwIfNoEntry: false})?.size)
    throw new Error("Missing or empty CLAUDE.md. Restore the source before syncing.");
  const userClaudePath = path.join(os.homedir(), ".claude", "CLAUDE.md");

  const projectRes = syncOneSource({
    sourcePath: projectClaudePath,
    sourceLabel: "CLAUDE.md",
    prefix: "claude_part",
    force,
    prevMeta: state?.project || (state?.sha256 ? { exists: true, ...state } : null),
  });

  const userRes = syncOneSource({
    sourcePath: userClaudePath,
    sourceLabel: "~/.claude/CLAUDE.md",
    prefix: "claude_user_part",
    force,
    prevMeta: state?.user || null,
  });

  const memoryRes = syncMemoryFeedback({
    force,
    prevMeta: state?.memory || null,
  });

  const skillsMirror = syncSkillsMirror({
    force,
    prevMeta: state?.skillsMirror || null,
  });

  const skillsWant = JSON.stringify(desiredSkillsConfig(), null, 2) + "\n";
  let skillsChanged = skillsMirror.changed;
  const skillsCur = fs.existsSync(SKILLS_JSON_PATH) ? fs.readFileSync(SKILLS_JSON_PATH, "utf8") : null;
  if (force || skillsCur !== skillsWant) {
    writeAtomic(SKILLS_JSON_PATH, skillsWant);
    skillsChanged = true;
  }

  if (force || projectRes.changed || userRes.changed || memoryRes.changed || skillsChanged || !state) {
    const nextState = {
      sha256: projectRes.sha256,
      size: projectRes.size,
      mtimeMs: projectRes.mtimeMs,
      parts: projectRes.parts,
      project: { exists: projectRes.exists, sha256: projectRes.sha256, size: projectRes.size, mtimeMs: projectRes.mtimeMs, parts: projectRes.parts },
      user: { exists: userRes.exists, sha256: userRes.sha256, size: userRes.size, mtimeMs: userRes.mtimeMs, parts: userRes.parts },
      memory: {
        exists: memoryRes.exists,
        memoryDir: memoryRes.memoryDir,
        fingerprint: memoryRes.fingerprint,
        sha256: memoryRes.sha256,
        parts: memoryRes.parts,
        feedbackCount: memoryRes.feedbackCount,
        unlinkedCount: memoryRes.unlinkedCount,
      },
      skillsMirror: {
        count: skillsMirror.count,
        names: skillsMirror.names,
        fingerprint: skillsMirror.fingerprint,
      },
      syncedAt: new Date().toISOString(),
    };
    writeAtomic(STATE_PATH, JSON.stringify(nextState, null, 2) + "\n");
  }

  return { project: projectRes, user: userRes, memory: memoryRes, skillsMirror, skillsChanged };
}

function stripFourHeaderLines(text) {
  let idx = 0;
  for (let i = 0; i < 4; i++) {
    const nl = text.indexOf("\n", idx);
    if (nl === -1) throw new Error("Missing 4-line auto-generated header");
    idx = nl + 1;
  }
  return text.slice(idx);
}

function verifyPartsAgainstText(rawText, prefix, label, issues) {
  const srcHash = sha256(Buffer.from(rawText, "utf8"));
  const names = (fs.existsSync(RULES_DIR) ? fs.readdirSync(RULES_DIR) : [])
    .filter((n) => new RegExp(`^${prefix}\\d+\\.md$`).test(n))
    .sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0]));

  if (!names.length) {
    issues.push(`${label}: no ${prefix}*.md files found`);
    return { parts: 0, bytes: [], sha256: srcHash };
  }

  let joined = "";
  const bytes = [];
  for (const name of names) {
    const p = path.join(RULES_DIR, name);
    const buf = fs.readFileSync(p);
    const index = bytes.length + 1;
    if (name !== prefix + index + ".md" ||
        !buf.toString("utf8").startsWith(makePartHeader(label, index, names.length, srcHash)))
      issues.push(`${name}: incorrect rule header or part number`);
    bytes.push({ file: name, bytes: buf.length });
    if (buf.length >= HARD_CAP_BYTES) issues.push(`${name} is ${buf.length} bytes (>= ${HARD_CAP_BYTES})`);
    if (buf.length > MAX_FILE_BYTES) issues.push(`${name} is ${buf.length} bytes (> target ${MAX_FILE_BYTES})`);
    try {
      joined += stripFourHeaderLines(buf.toString("utf8"));
    } catch (e) {
      issues.push(`${name}: ${e.message}`);
    }
  }

  const joinedHash = sha256(Buffer.from(joined, "utf8"));
  if (joinedHash !== srcHash) {
    issues.push(`${label}: lossless round-trip hash mismatch (${joinedHash.slice(0, 12)} !== ${srcHash.slice(0, 12)})`);
  }
  return { parts: names.length, bytes, sha256: srcHash };
}

export function checkAll() {
  const issues = [];
  if (!fs.existsSync(SKILLS_JSON_PATH)) issues.push("Missing .agents/skills.json");
  else {
    const cur = fs.readFileSync(SKILLS_JSON_PATH, "utf8");
    const want = JSON.stringify(desiredSkillsConfig(), null, 2) + "\n";
    if (cur !== want) issues.push(".agents/skills.json differs from expected live mount config");
  }

  const projectPath = path.join(ROOT, "CLAUDE.md");
  if (!fs.statSync(projectPath, {throwIfNoEntry: false})?.size) issues.push("Missing or empty CLAUDE.md");
  const proj = fs.existsSync(projectPath)
    ? verifyPartsAgainstText(fs.readFileSync(projectPath, "utf8"), "claude_part", "CLAUDE.md", issues)
    : { parts: 0, bytes: [] };

  const userPath = path.join(os.homedir(), ".claude", "CLAUDE.md");
  const usr = fs.existsSync(userPath)
    ? verifyPartsAgainstText(fs.readFileSync(userPath, "utf8"), "claude_user_part", "~/.claude/CLAUDE.md", issues)
    : { parts: 0, bytes: [] };

  const memoryDir = resolveClaudeMemoryDir(ROOT);
  let mem = { exists: false, parts: 0, bytes: [], feedbackCount: 0, unlinkedCount: 0, memoryDir: null };
  if (memoryDir) {
    const built = buildFeedbackIndexMarkdown(memoryDir);
    const verified = verifyPartsAgainstText(built.markdown, "claude_feedback_part", FEEDBACK_SOURCE, issues);
    mem = { exists: true, memoryDir, feedbackCount: built.feedbackCount, unlinkedCount: built.unlinkedCount, ...verified };
  }

  const skills = listMountedClaudeSkills();
  const generated = fs.existsSync(RULES_DIR) ? fs.readdirSync(RULES_DIR) : [];
  if (!memoryDir && generated.some(name => /^claude_feedback_part\d+\.md$/.test(name)))
    issues.push("Feedback mirrors present without a memory source");
  if (!fs.existsSync(userPath) && generated.some(name => /^claude_user_part\d+\.md$/.test(name)))
    issues.push("User rule mirrors present without a user source");
  if (!allMirroredSkillsPresent(skills)) {
    issues.push(`.agents/skills/ mirror is missing or out of sync (expected: ${skills.map((s) => s.name).join(", ") || "(none)"})`);
  } else {
    for (const sk of skills) {
      const srcFiles = walkSkillStats(sk.srcDir).map((s) => s.split(":").slice(0, 2).join(":"));
      const dstFiles = walkSkillStats(path.join(SKILLS_DIR, sk.name)).map((s) => s.split(":").slice(0, 2).join(":"));
      if (srcFiles.join(",") !== dstFiles.join(",")) {
        issues.push(`.agents/skills/${sk.name} file list/sizes differ from ${sk.srcDir}`);
      } else {
        for (const entry of srcFiles) {
          const file = entry.slice(0, entry.lastIndexOf(":"));
          const source = fs.readFileSync(path.join(sk.srcDir, file));
          if (!source.equals(fs.readFileSync(path.join(SKILLS_DIR, sk.name, file))))
            issues.push(`.agents/skills/${sk.name}/${file} content differs from source`);
        }
      }
    }
  }

  let totalBytes = 0;
  const agentsMd = path.join(ROOT, "AGENTS.md");
  if (fs.existsSync(agentsMd)) totalBytes += fs.statSync(agentsMd).size;
  if (fs.existsSync(RULES_DIR)) {
    for (const name of fs.readdirSync(RULES_DIR)) {
      if (name.endsWith(".md")) totalBytes += fs.statSync(path.join(RULES_DIR, name)).size;
    }
  }
  const estTokens = Math.ceil(totalBytes / 4);
  if (estTokens > BUDGET_MAX_EST_TOKENS) {
    issues.push(`Always-on rules budget too high: ~${estTokens} est tokens (${totalBytes} B > ~${BUDGET_MAX_EST_TOKENS} token threshold)`);
  }

  return { ok: issues.length === 0, issues, proj, usr, mem, skills, budget: { totalBytes, estTokens, maxEstTokens: BUDGET_MAX_EST_TOKENS } };
}

// CLI entrypoint
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const flags = new Set(process.argv.slice(2));
  const isAgy = flags.has("--hook-agy");
  const isHook = flags.has("--hook-claude") || flags.has("--hook-codex");
  const isCheck = flags.has("--check");
  const force = flags.has("--force");

  try {
    if (isAgy || isHook) {
      syncAll({ force });
      if (isAgy) process.stdout.write("{}\n");
      process.exit(0);
    }

    if (isCheck) {
      const res = checkAll();
      if (!res.ok) {
        for (const msg of res.issues) console.error(`FAIL: ${msg}`);
        process.exit(1);
      }
      console.log(`OK: CLAUDE.md lossless sync (${res.proj.parts} parts, sha256:${res.proj.sha256?.slice(0, 12)}) — sizes: ${res.proj.bytes.map((b) => `${b.file}=${b.bytes}B`).join(", ")}`);
      if (res.usr.parts) console.log(`OK: ~/.claude/CLAUDE.md lossless sync (${res.usr.parts} parts)`);
      if (res.mem.exists) {
        console.log(
          `OK: Claude memory feedback sync (${res.mem.parts} parts, ${res.mem.feedbackCount} feedback files, ${res.mem.unlinkedCount} extra, sha256:${res.mem.sha256?.slice(0, 12)}) — sizes: ${res.mem.bytes.map((b) => `${b.file}=${b.bytes}B`).join(", ")}`
        );
      } else {
        console.log("INFO: No Claude project memory/MEMORY.md found for this workspace");
      }
      console.log(`OK: .agents/skills/ mirror — ${res.skills.length} skill(s): ${res.skills.map((s) => s.name).join(", ") || "(none)"}`);
      console.log(`OK: Always-on rules budget — ${res.budget.totalBytes} B (~${res.budget.estTokens} est tokens / ${res.budget.maxEstTokens} threshold, 20,000 cap)`);
      process.exit(0);
    }

    const res = syncAll({ force });
    console.log(
      `[sync-agent-rules] CLAUDE.md: ${res.project.parts} parts (${res.project.changed ? "updated" : "up to date"}), ` +
      `memory feedback: ${res.memory.parts} parts/${res.memory.feedbackCount} files (${res.memory.changed ? "updated" : "up to date"}), ` +
      `skills mirror: ${res.skillsMirror.count} skills (${res.skillsChanged ? "updated" : "up to date"})`
    );
  } catch (err) {
    if (isAgy) {
      console.error(`[sync-agent-rules] ${err?.message || err}`);
      process.stdout.write("{}\n");
      process.exit(0);
    }
    if (isHook) {
      console.error(`${new Date().toISOString()} [ERROR] [T:main] [STEP:sync] ${err?.message || err}`);
      process.exit(1);
    }
    console.error(`[sync-agent-rules] ERROR: ${err?.stack || err}`);
    process.exit(1);
  }
}
