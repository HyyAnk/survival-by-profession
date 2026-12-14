// Inspect configuration as data. Never execute command strings from the hook files.
import {existsSync, readFileSync, statSync} from "node:fs";
import path from "node:path";

const clients = [
  ["codex", ".codex/hooks.json", "^apply_patch$"],
  ["claude", ".claude/settings.json", "Edit|Write"],
  ["agy", ".agents/hooks.json", "edit_file|write_file"],
];

function handlers(group, event, matcher) {
  if (group?.enabled === false || !Array.isArray(group?.[event])) return [];
  return group[event].flatMap(entry => {
    if (!entry || entry.enabled === false || entry.matcher !== matcher) return [];
    return Array.isArray(entry.hooks) ? entry.hooks : [entry];
  }).filter(h => h?.enabled !== false && h?.type === "command" && typeof h.command === "string");
}

export function inspectHooks(root, repo) {
  const issues = [];
  const video = repo === "video";
  const router = video ? "agent-system/router/hook.mjs" : "tools/agent-router.mjs --hook";
  const sync = video ? "pipeline/sync-agent-rules.mjs" : "tools/sync-agents.mjs";
  for (const [client, file, matcher] of clients) {
    let config;
    try { config = JSON.parse(readFileSync(path.join(root, file), "utf8")); }
    catch { issues.push(file + " missing or invalid JSON"); continue; }
    const agy = client === "agy";
    const groups = agy ? Object.values(config ?? {}) : [config?.hooks];
    const command = video ? sync + " --hook-" + client : sync + " --quiet" + (agy ? " --hook-agy" : "");
    const required = [[agy ? "PreInvocation" : "UserPromptSubmit", router],
      ["SessionStart", command], ["PostToolUse", command, matcher],
      ["PostToolUse", router + (agy ? " --discovery-agy" : " --discovery"), matcher]];
    if (agy) required.push(["PreInvocation", command]);
    for (const [event, suffix, filter] of required) {
      const matches = groups.flatMap(group => handlers(group, event, filter)).filter(h =>
        /^node\s/.test(h.command) && h.command.trimEnd().endsWith(" " + suffix));
      if (config?.disableAllHooks === true || matches.length !== 1)
        issues.push(file + " " + event + " · expected one active " + suffix);
    }
  }
  for (const source of [router.split(" ")[0], sync]) {
    if (!statSync(path.join(root, source), {throwIfNoEntry: false})?.isFile()) issues.push("Missing " + source);
  }
  return {summary: "3 cấu hình dự án, chỉ kiểm tra khai báo", issues};
}

// Relative inline Markdown links only. Avoid fetching URLs or following links to other workspaces.
export function inspectLinks(registry, repositories) {
  const issues = [];
  let checked = 0;
  for (const {repo, path: file} of Object.values(registry.documents)) {
    const checkout = repositories[repo];
    if (!checkout || checkout.states[file] === "missing") continue;
    const source = path.join(checkout.root, file);
    let fenced = false;
    for (const line of readFileSync(source, "utf8").split(/\r?\n/)) {
      if (/^ {0,3}(?:`{3,}|~{3,})/.test(line)) { fenced = !fenced; continue; }
      if (fenced) continue;
      for (const [, link] of line.matchAll(/\]\((<[^>]+>|[^)\s]+)(?:\s+"[^"]*")?\)/g)) {
        const target = link.replace(/^<|>$/g, "").split(/[?#]/)[0];
        if (!target || /^(?:[a-z][a-z0-9+.-]*:|[/\\])/i.test(target)) continue;
        checked++;
        let relative;
        try { relative = decodeURIComponent(target); }
        catch { issues.push(repo + "/" + file + " · invalid link encoding"); continue; }
        const dest = path.resolve(path.dirname(source), relative);
        const local = path.relative(checkout.root, dest);
        if (local === ".." || local.startsWith(".." + path.sep) || path.isAbsolute(local) || !existsSync(dest))
          issues.push(repo + "/" + file + " → " + target);
      }
    }
  }
  return {summary: checked + " liên kết tương đối trong tài liệu", issues, data: {checked}};
}

export function inspectRoutes(router, registry) {
  const routes = router.list();
  const used = new Set(routes.map(r => router.lookup(r.id).component));
  const issues = Object.keys(registry.components).filter(id => !used.has(id)).map(id => "Unreachable " + id);
  const examples = [
    ["Góp ý phần kết E047, đừng sửa kịch bản", "story.review", "inspect"],
    ["Cho tôi đọc toàn bộ câu chuyện trước khi duyệt Outline", "story.review", "inspect"],
    ["Tập H3-E047 đã khóa chưa?", "story.resume", "inspect"],
    ["Từ sảnh có nhìn thấy người trên tầng ba không?", "story.feasibility", "inspect"],
    ["Dựng thử cảnh 4, không đăng video", "production.preview", "build"],
    ["Tiếp tục câu chuyện H3-E047", "story.resume", "inspect"],
    ["Kiểm tra hệ thống agent", "ops.doctor", "inspect"],
    ["Kiểm tra tương thích toàn hệ thống", "ops.compatibility", "inspect"],
    ["Cập nhật bản đồ hệ thống", "ops.maintain", "edit"],
  ];
  for (const [query, id, mode] of examples) {
    const result = router.route(query);
    if (!result.advisory || result.status !== "matched" || result.plans?.length !== 1 ||
        result.plans[0].id !== id || result.plans[0].mode !== mode) issues.push("Routing mismatch " + id);
  }
  return {summary: routes.length + " nhiệm vụ, " + used.size + " thành phần", issues,
    data: {routes: routes.length, components: used.size, scenarios: examples.length}};
}
