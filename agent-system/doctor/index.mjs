import {existsSync} from "node:fs";
import path from "node:path";
import {video, roomRoot} from "../registry/roots.mjs";
import {inspectHooks, inspectLinks, inspectRoutes} from "./config.mjs";
import {inspectRoots, inspectVideo, inspectRoom, inspectStory} from "./sources.mjs";

function sourceState(repositories) {
  const data = {}, warnings = [];
  for (const [name, {head, states}] of Object.entries(repositories)) {
    const paths = state => Object.keys(states).filter(p => states[p] === state).sort();
    const modified = paths("modified"), localOnly = paths("local-only");
    data[name] = {head, modified, localOnly};
    if (localOnly.length) warnings.push(name + " · " + localOnly.length + " tệp có trên máy nhưng chưa có ở HEAD.");
  }
  const summary = Object.entries(data).map(([name, repo]) =>
    name + "@" + repo.head.slice(0, 8) + " (" + repo.modified.length + " tệp đã sửa)").join(" · ");
  return {summary, data, warnings};
}

function errorText(error) {
  if (error instanceof SyntaxError) return "Cú pháp JSON hoặc module không hợp lệ.";
  return String(error.message ?? error).split(/[\r\n]/)[0].slice(0, 300);
}

export async function diagnose({story, discoveryOnly = false, compatibility = false, strict = false, progress = () => {}} = {}) {
  if (compatibility && (story || discoveryOnly)) throw new Error("Select one Doctor mode");
  const roots = {video, room: roomRoot()};
  const checks = [];
  let registry, workspace;
  const missingRoom = !existsSync(path.join(roots.room, ".git"));
  const discovery = ["discovery", "Xem checks[].data.repositories trong --json. Đối chiếu nguồn và danh mục trước khi đăng ký.", async () => {
    const {discover} = await import("../registry/discovery/index.mjs");
    const {loadRegistry} = await import("../registry/index.mjs");
    const result = discover(registry ?? loadRegistry(), roots);
    if (compatibility && result.warnings.length)
      return {...result,issues:[...result.issues,...result.warnings],warnings:[]};
    return result;
  }];
  const rootsCheck = ["roots", "Kiểm tra SBP_SCRIPT_ROOM và SBP_REPO theo cả hai chiều.", () => inspectRoots(roots)];
  const tasks = discoveryOnly ? [rootsCheck, discovery] : [
    rootsCheck,
    ["registry", "Kiểm tra components.json, documents.json và các nguồn ở hai checkout.", async () => {
      const {loadRegistry} = await import("../registry/index.mjs");
      registry = loadRegistry();
      const {inspectWorkspace} = await import("../registry/workspace.mjs");
      workspace = inspectWorkspace(registry, roots);
      return {summary: Object.keys(registry.documents).length + " tài liệu trong danh mục", issues: workspace.issues};
    }],
    ["git", "Xem danh sách tệp trong --json trước khi chuyển máy hoặc worktree.",
      () => workspace && sourceState(workspace.repositories)],
    discovery,
    ["links", "Kiểm tra đường dẫn tương đối từ tệp được nêu.",
      () => workspace && inspectLinks(registry, workspace.repositories)],
    ["routes", "Đối chiếu task-routes.json với A2 và các hướng dẫn theo lĩnh vực.", async () => {
      if (!registry) return;
      const {createRouter} = await import("../router/index.mjs");
      return inspectRoutes(createRouter(), registry);
    }],
    ["video.hooks", "Đối chiếu cấu hình hook video với A4.", () => inspectHooks(video, "video")],
    ["room.hooks", "Đối chiếu cấu hình hook Script Room với A4.",
      () => !missingRoom && inspectHooks(roots.room, "room")],
    ["video.sync", "Kiểm tra nguồn V rồi chạy node pipeline/sync-agent-rules.mjs --check.", inspectVideo],
    ["room.sync", "Kiểm tra nguồn S bằng node tools/sync-agents.mjs --check. Đối chiếu Drive qua Claude nếu bản sao cũ.",
      () => !missingRoom && inspectRoom(roots, registry)],
  ];
  if (story) tasks.push(["handoff", "Chạy node agent-system/handoff.mjs " + story + " để xem hồ sơ.",
    () => !missingRoom && inspectStory(roots, story)]);
  let gateResult;
  if (compatibility) {
    const gate = await import("./compatibility.mjs");
    const plan = gate.compatibilityPlan(roots,checks,()=>registry);
    tasks.splice(tasks.findIndex(([id])=>id==="git"),0,plan.start);
    tasks.push(...plan.finish);
    gateResult = gate.gateResult;
  }
  for (const [id, action, run] of tasks) {
    if (id==="compatibility.tests" && checks.every(c=>["ok","warning"].includes(c.status)))
      progress({id,status:"running",summary:"Đang thử luồng agent, viết, bàn giao, biên dịch H3 và dashboard trên dữ liệu tạm",issues:[],warnings:[]},checks.length+1,tasks.length);
    let result;
    try { result = await run(); }
    catch (error) { result = {summary: "Không thể hoàn tất", issues: [errorText(error)]}; }
    const {summary, issues = [], warnings = [], data} = result || {summary: "Thiếu đầu vào từ bước trước"};
    const status = !result ? "skipped" : issues.length ? "error" : warnings.length ? "warning" : "ok";
    const check = {id, status, summary, issues, warnings, data, action: status === "ok" ? undefined : action};
    checks.push(check);
    progress(check, checks.length, tasks.length);
  }
  const count = status => checks.filter(check => check.status === status).length;
  const totals = {total: checks.length, ok: count("ok"), warning: count("warning"),
    error: count("error"), skipped: count("skipped")};
  const status = totals.error || totals.skipped ? "error" : totals.warning ? "warning" : "ok";
  return {schema: 1, mode: compatibility ? "compatibility" : "read-only", status, totals, checks,
    gate:gateResult?.(checks,strict)};
}
