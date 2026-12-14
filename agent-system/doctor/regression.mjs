import path from "node:path";
import {spawnSync} from "node:child_process";
import {sourceFingerprint} from "../registry/discovery/files.mjs";

// Explicit suites only. Never execute discovered files or run the compatibility CLI recursively.
const suites = {
  video: [
    "agent-system/registry/registry", "agent-system/registry/discovery/discovery",
    "agent-system/router/source-plan", "agent-system/router/router", "agent-system/router/hook",
    "agent-system/handoff", "agent-system/doctor/doctor", "agent-system/doctor/compatibility",
    ...["routes","writing","writing-v7","outline","revisions","autonomous","bridge","capabilities"]
      .map(name=>"agent-system/acceptance/"+name),
    "pipeline/lib/production-method", "pipeline/h3/demo-source",
    ...["compare","rehearse","requirements","bindings"].map(name=>"pipeline/h3/venue/fit/"+name),
  ],
  room: ["tools/sync-agents","tools/dashboard/dashboard"],
};
const tests = repo=>suites[repo].map(name=>name+".test.mjs");

export function fingerprint(roots,registry) {
  const files = [...tests("video"),"agent-system/registry/discovery/features.json",
    "agent-system/registry/discovery/initial-gaps.json","pipeline/package.json","pipeline/package-lock.json"];
  return {
    video:sourceFingerprint("video",roots.video,registry,files),
    room:sourceFingerprint("room",roots.room,registry,tests("room")),
  };
}

export function summarize(result,expected) {
  const issues = [], files = [];
  const invalid = {summary:"Không có kết quả kiểm thử đầy đủ",issues:["Kiểm tra Node và bộ báo cáo kiểm thử."]};
  if (result.error || result.signal) return {...invalid,issues:["Tiến trình kiểm thử bị ngắt · "+
    (result.error?.code ?? result.signal)]};
  let records;
  try { records = JSON.parse(result.stdout); }
  catch { return invalid; }
  if (!Array.isArray(records) || records.some(r=>!Array.isArray(r) || r.length!==2)) return invalid;
  const byFile = new Map(records);
  if (records.length!==byFile.size || [...byFile.keys()].some(file=>!expected.has(file))) return invalid;
  let passed = 0, failed = 0, skipped = 0;
  for (const [file,label] of expected) {
    const row = byFile.get(file);
    if (!row || ![row.passed,row.failed,row.skipped].every(n=>Number.isSafeInteger(n) && n>=0)) {
      issues.push(label+" · thiếu kết quả");
      continue;
    }
    const counts = {passed:row.passed,failed:row.failed,skipped:row.skipped};
    files.push({file:label,...counts});
    passed += counts.passed;
    failed += counts.failed;
    skipped += counts.skipped;
    if (!counts.passed || counts.failed || counts.skipped)
      issues.push(label+" · đạt "+counts.passed+", lỗi "+counts.failed+", bỏ qua "+counts.skipped);
  }
  if (!expected.size || result.status!==0 && !issues.length) issues.push("Bộ kiểm thử không hoàn tất.");
  return {summary:passed+" đạt, "+failed+" lỗi, "+skipped+" bỏ qua · "+files.length+"/"+expected.size+" tệp",
    issues,data:{passed,failed,skipped,files}};
}

export function regression(roots) {
  const expected = new Map();
  for (const repo of Object.keys(suites))
    for (const file of tests(repo)) expected.set(path.join(roots[repo],file),repo+"/"+file);
  const env = {...process.env,SBP_REPO:roots.video,SBP_SCRIPT_ROOM:roots.room};
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(process.execPath,["--test","--test-concurrency=6","--test-timeout=120000",
    "--test-reporter=./agent-system/doctor/test-report.mjs",...expected.keys()],
    {cwd:roots.video,env,encoding:"utf8",timeout:240000,windowsHide:true,maxBuffer:4*1024*1024});
  return summarize(result,expected);
}
