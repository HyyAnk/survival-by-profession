import {readFileSync} from "node:fs";
import assert from "node:assert/strict";

// Inspect literal declarations only. Never import or execute the production entry points.
const quoted = text => [...text.matchAll(/["']([\w.-]+)["']/g)].map(m => m[1]);
const cases = text => [...text.matchAll(/^\s*case\s+["']([\w.-]+)["']\s*:/gm)].map(m => m[1]);
export function capabilityRows(text) {
  const table = /const\s+features\s*=\s*(\[[\s\S]*?\])\s*;/.exec(text)?.[1];
  let rows;
  try { rows = JSON.parse(table); }
  catch { return []; }
  return Array.isArray(rows) ? rows : [];
}

function capabilityNames(text, registered, issues) {
  const rows = capabilityRows(text);
  const names = [];
  const filled = value => typeof value === "string" && value.trim();
  for (const row of rows) {
    if (!Array.isArray(row) || !filled(row[1]) || !/^[\w.-]+$/.test(row[1])) {
      issues.push("A8.4 · mã năng lực H3 không hợp lệ");
      continue;
    }
    const id = row[1];
    if (names.includes(id)) issues.push("A8.4 · trùng mã năng lực H3 " + id);
    names.push(id);
    if (registered.includes(id) && (row.length !== 8 || !row.every((v,i) => i === 3 && v === null || filled(v))))
      issues.push("A8.4 · kiểm tra nguồn, gợi ý kể chuyện và giới hạn của " + id);
  }
  return names;
}

const declarations = {
  pipeline: ["video", "pipeline/run.mjs", text => [...cases(text),
    ...[...text.matchAll(/^\s*if\s*\(\s*stage\s*===\s*["']([\w.-]+)["']/gm)].map(m => m[1])]],
  capabilities: ["video", "pipeline/h3/bridge/capabilities.mjs", capabilityNames],
  bridge: ["room", "tools/bridge.mjs", cases],
  writing: ["room", "tools/write.mjs", text =>
    quoted(/\[([^\[\]]*)\]\s*\.includes\(\s*action\s*\)/.exec(text)?.[1] ?? "")],
  handoff: ["room", "tools/handoff/model.mjs", text =>
    quoted(/export\s+const\s+actions\s*=\s*\[([^\]]*)\]/.exec(text)?.[1] ?? "")],
  editorial: ["room", "tools/handoff/workflow.mjs", text =>
    quoted(/export\s+const\s+editorial\s*=\s*\[([^\]]*)\]/.exec(text)?.[1] ?? "")],
  dashboard: ["room", "dashboard/ui.js", text => {
    const labels = /export\s+const\s+labels\s*=\s*\{([^}]*)\}/.exec(text)?.[1] ?? "";
    return [...labels.matchAll(/(?:^|,)\s*["']?([\w.-]+)["']?\s*:/g)].map(m => m[1]);
  }],
};

export function featureIndex() {
  const index = JSON.parse(readFileSync(new URL("features.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(index).sort(), Object.keys(declarations).sort(), "Invalid feature groups");
  for (const [key, values] of Object.entries(index)) {
    assert(Array.isArray(values) && values.length && values.every(v => typeof v === "string" && /^[\w.-]+$/.test(v))
      && values.length === new Set(values).size, "Invalid feature list: " + key);
  }
  return index;
}

export function compareFeatures(repo, readSource, index) {
  const findings = [], issues = [];
  let checked = 0;
  for (const [group, [owner, file, extract]] of Object.entries(declarations)) {
    if (repo !== owner) continue;
    const text = readSource(file);
    if (text === undefined) {
      issues.push(repo + "/" + file + " · thiếu nguồn tính năng hoặc nguồn là liên kết");
      continue;
    }
    const names = new Set(extract(text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ""), index[group], issues));
    if (!names.size) {
      issues.push(repo + "/" + file + " · không nhận diện được khai báo " + group);
      continue;
    }
    checked += names.size;
    const registered = new Set(index[group]);
    for (const name of names) if (!registered.has(name))
      findings.push({kind: "feature", file, group, name, reason: "unregistered"});
    for (const name of registered) if (!names.has(name))
      findings.push({kind: "feature", file, group, name, reason: "not-detected"});
  }
  return {checked, findings, issues};
}
