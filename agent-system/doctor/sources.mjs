import {spawnSync} from "node:child_process";
import path from "node:path";
import {existsSync, realpathSync} from "node:fs";

function child(root, script, args, codes, env = process.env) {
  const result = spawnSync(process.execPath, [path.join(root, script), ...args], {
    cwd: root, env, encoding: "utf8", timeout: 12000, windowsHide: true, maxBuffer: 1024 * 1024,
  });
  if (result.error) throw new Error(script + " · " + result.error.code);
  if (!codes.includes(result.status)) throw new Error(script + " · exit " + result.status);
  try { return {code: result.status, body: JSON.parse(result.stdout)}; }
  catch { throw new Error(script + " · missing or invalid JSON report"); }
}

function sameLocation(a, b) {
  try { return path.relative(realpathSync(a), realpathSync(b)) === ""; }
  catch { return false; }
}

export function inspectRoots({video, room}) {
  const fromRoom = path.resolve(room, process.env.SBP_REPO || "../Survival by Profession");
  const issues = [];
  for (const root of [video, room]) {
    if (!existsSync(path.join(root, ".git"))) issues.push("Missing checkout " + root);
  }
  if (!sameLocation(video, fromRoom)) issues.push("SBP_REPO resolved to " + fromRoom + " instead of " + video);
  if (sameLocation(room, video)) issues.push("V and S must be distinct checkouts");
  return {summary: "V=" + video + " · S=" + room, data: {video, room, fromRoom}, issues};
}

export async function inspectVideo() {
  const {checkAll} = await import("../../pipeline/sync-agent-rules.mjs");
  const {issues, budget, skills, proj, mem} = checkAll();
  const warnings = mem.exists ? [] : ["Không tìm thấy nguồn phản hồi Claude trên máy này."];
  return {summary: proj.parts + " phần quy tắc, " + skills.length + " skill, ~" + budget.estTokens +
    "/" + budget.maxEstTokens + " token", issues, warnings,
    data: {parts: proj.parts, feedback: mem.feedbackCount, skills: skills.length, budget}};
}

function compareLists(actual, expected, label, issues) {
  const names = new Set(actual);
  if (names.size !== actual.length || names.size !== expected.length || expected.some(f => !names.has(f))) {
    for (const name of expected) if (!names.has(name)) issues.push(label + " missing " + name);
    for (const name of names) if (!expected.includes(name)) issues.push(label + " unregistered " + name);
    if (names.size !== actual.length) issues.push(label + " duplicate source");
  }
}

export function inspectRoom({room, video}, registry) {
  const {code, body} = child(room, "tools/sync-agents.mjs", ["--check", "--json", "--quiet"], [0, 1]);
  if (body?.schema !== 1 || body.mode !== "check" || body.wrote !== 0 ||
      !Array.isArray(body.findings) || !Array.isArray(body.sources))
    throw new Error("Expected Script Room read-only sync report v1.");
  const issues = [], warnings = [];
  if (!sameLocation(room, body.room) || !sameLocation(video, body.video)) issues.push("Different checkout pair in S");
  for (const finding of body.findings) {
    const message = [finding.step, finding.code, finding.file].filter(Boolean).join(" · ");
    if (finding.severity === "warning") warnings.push(message);
    else issues.push(message);
  }
  if ((code !== 0 || body.failed || body.skipped) && !issues.length) issues.push("Incomplete sync verification");
  if (!body.drive || !Array.isArray(body.drive.local)) issues.push("Missing Drive copy inventory");
  if (registry) {
    const docs = Object.values(registry.documents);
    const sources = docs.filter(d => d.mirrorOf).map(d => registry.documents[d.mirrorOf].path);
    compareLists(body.sources, sources, "rules/repo", issues);
    const drive = docs.filter(d => d.repo === "room" && d.path.startsWith("rules/drive/")).map(d => d.path);
    if (body.drive) compareLists(body.drive.local, drive, "rules/drive", issues);
  }
  if (body.unchanged !== body.sources.length + 2 && !issues.length) issues.push("Incomplete rule comparison");
  const date = body.drive?.fetched ?? "?";
  return {summary: body.unchanged + "/" + (body.sources.length + 2) + " bản khớp, bản Drive cục bộ ngày " + date,
    issues, warnings, data: {matched: body.unchanged, sources: body.sources.length, drive: body.drive,
      findings: body.findings, onlineVerified: false}};
}

export function readBrief({room}) {
  return child(room, "tools/bridge.mjs", ["brief"], [0]).body;
}

export function inspectStory({video, room}, id) {
  if (!/^H3-E\d{3}$/.test(id)) throw new Error("Expected H3-E###");
  const {body, code} = child(video, "agent-system/handoff.mjs", [id], [0, 2],
    {...process.env, SBP_SCRIPT_ROOM: room});
  if (body?.id !== id || !body.comparison || !Array.isArray(body.issues)) throw new Error("Invalid handoff report");
  const issues = code || body.issues.length ? ["Kiểm tra lại tệp và quyết định trong hồ sơ " + id] : [];
  const warnings = body.status === "unrecorded" ? ["Chưa có mốc bàn giao cho tập này."] : [];
  return {summary: id + " · " + body.stage + " · V=" + body.comparison.source, issues, warnings,
    data: {id, rev: body.rev, stage: body.stage, source: body.comparison.source, issueCount: body.issues.length}};
}
