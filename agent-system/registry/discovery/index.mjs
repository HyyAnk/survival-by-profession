import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {compareFeatures, featureIndex} from "./features.mjs";
import {inspectFiles} from "./files.mjs";

const order = {feature: 0, document: 1, module: 2};
function compare(a, b) {
  return Number(a.preexisting) - Number(b.preexisting) || order[a.kind] - order[b.kind] || Number(b.localOnly) - Number(a.localOnly)
    || a.file.localeCompare(b.file, "en") || (a.name ?? "").localeCompare(b.name ?? "", "en");
}

function scan(repo, root, registry, index, previous) {
  const files = inspectFiles(repo, root, registry);
  const features = compareFeatures(repo, files.readSource, index);
  const findings = [...features.findings, ...files.findings].map(item => ({
    ...item, localOnly: !files.head.has(item.file), preexisting: item.kind !== "feature" && previous.has(item.file),
  })).sort(compare);
  return {files: files.checked, features: features.checked, findings, issues: features.issues};
}

export function discover(registry, roots) {
  const index = featureIndex(), issues = [], warnings = [], repositories = {};
  const baseline = JSON.parse(readFileSync(new URL("initial-gaps.json", import.meta.url), "utf8"));
  const counts = {module: 0, document: 0, feature: 0, localOnly: 0, preexisting: 0, new: 0};
  for (const repo of ["video", "room"]) {
    const known = baseline[repo];
    assert(Array.isArray(known) && known.every(p => typeof p === "string" && p.length)
      && new Set(known).size === known.length, "Invalid A8.2 baseline: " + repo);
    let result;
    try { result = scan(repo, roots[repo], registry, index, new Set(known)); }
    catch (error) {
      issues.push(repo + " · không quét được nguồn. Kiểm tra checkout, Git và quyền đọc (" +
        (error.code ?? error.name) + ").");
      continue;
    }
    repositories[repo] = result;
    issues.push(...result.issues);
    for (const finding of result.findings) {
      counts[finding.kind]++;
      counts[finding.preexisting ? "preexisting" : "new"]++;
      if (finding.localOnly) counts.localOnly++;
    }
    for (const item of result.findings) {
      warnings.push(repo + "/" + item.file + (item.name ? " · " + item.group + "/" + item.name : "") +
        (item.preexisting ? " · mất đăng ký từ mốc A8.3" :
          item.reason === "not-detected" ? " · chưa tìm thấy trong nguồn" : " · chưa đăng ký"));
    }
  }
  const summary = "A8.2 · " + counts.new + " chênh lệch mới, " + counts.preexisting + " đường dẫn cũ mất đăng ký." +
    (issues.length ? " Chưa quét đủ." : "");
  return {summary, issues, warnings, data: {counts, repositories}};
}
