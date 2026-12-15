import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync, readFileSync, mkdirSync, writeFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import {test} from "node:test";
import {video, roomRoot} from "../registry/roots.mjs";
import {createRouter} from "./index.mjs";
import {advice} from "./advice.mjs";

const room = roomRoot();
const env = {...process.env, SBP_REPO: video, SBP_SCRIPT_ROOM: room};
const payload = prompt => ({hook_event_name: "UserPromptSubmit", prompt});
const pre = (lastUserInput, invocationNum = 0) => ({hookEventName: "PreInvocation", lastUserInput, invocationNum});
const read = (root, file) => JSON.parse(readFileSync(path.join(root, file), "utf8"));

function invoke(command, cwd, input, overrides = {}) {
  const r = spawnSync(command, {cwd, input: JSON.stringify(input), env: {...env, ...overrides},
    encoding: "utf8", shell: true, timeout: 5000});
  assert.equal(r.status, 0, r.stderr);
  assert(!r.stderr.includes("PRIVATE"));
  assert(!r.stdout.includes("PRIVATE"));
  return {out: JSON.parse(r.stdout), err: r.stderr};
}

for (const root of [video, room]) {
  const nested = path.join(root, root === video ? "agent-system" : "tools");
  const agy = read(root, ".agents/hooks.json");
  test(path.basename(root) + " A8.2 post-edit handlers run from nested directories without reading the edit", () => {
    for (const config of [".codex/hooks.json", ".claude/settings.json", ".agents/hooks.json"]) {
      const data = read(root, config);
      const group = data.hooks ?? Object.values(data).find(v => v.PostToolUse);
      const handlers = group.PostToolUse.flatMap(item => item.hooks).filter(h => h.command.includes("--discovery"));
      assert.equal(handlers.length, 1);
      const {out, err} = invoke(handlers[0].command, nested, {tool_input: "PRIVATE"});
      assert.equal(err, "");
      if (Object.keys(out).length) assert.match(JSON.stringify(out), /A8\.2/);
    }
  });
  test(path.basename(root) + " A8.1 reaches local instructions and both prompt formats", () => {
    for (const file of ["AGENTS.md", "CLAUDE.md"]) {
      assert.match(readFileSync(path.join(root, file), "utf8"), /A8\.1/);
      assert.match(readFileSync(path.join(root, file), "utf8"), /A8\.3/);
    }
    const task = root === video ? "Nâng cấp engine H3" : "Nâng cấp Script Room";
    const command = read(root, ".codex/hooks.json").hooks.UserPromptSubmit[0].hooks[0].command;
    const prompt = invoke(command, nested, payload(task)).out.hookSpecificOutput.additionalContext;
    const initial = invoke(agy["sbp-task-router"].PreInvocation[0].command, nested, pre(task)).out;
    assert.equal(initial.injectSteps[0].systemMessage.systemMessage, prompt);
    assert.match(prompt, /V\/agent-system\/ARCHITECTURE_IMPACT\.md/);
    assert.match(prompt, /V\/agent-system\/ARCHITECTURE_MAINTENANCE\.md/);
    assert(!advice("Góp ý phần kết E047").includes("ARCHITECTURE_MAINTENANCE"));
    assert(!advice("Góp ý phần kết E047").includes("ARCHITECTURE_IMPACT"));
  });
  const prompt = "Góp ý phần kết E047 PRIVATE, đừng sửa kịch bản";
  for (const config of [".codex/hooks.json", ".claude/settings.json"]) {
    test(path.basename(root) + " " + config + " resolves from nested cwd", () => {
      const {hooks} = read(root, config);
      assert(hooks.SessionStart.length && hooks.PostToolUse.length);
      const {out, err} = invoke(hooks.UserPromptSubmit[0].hooks[0].command, nested, payload(prompt));
      assert.equal(err, "");
      assert.deepEqual(out, {hookSpecificOutput: {hookEventName: "UserPromptSubmit", additionalContext: advice(prompt)}});
      assert.match(out.hookSpecificOutput.additionalContext, /story.review \[S, inspect\]/);
    });
  }
  test(path.basename(root) + " Antigravity injects only on initial invocation", () => {
    const command = agy["sbp-task-router"].PreInvocation[0].command;
    const call = input => invoke(command, path.join(root, ".agents"), input).out;
    assert.deepEqual(call(pre(prompt)), {injectSteps: [{systemMessage: {systemMessage: advice(prompt)}}]});
    assert.deepEqual(call(pre(prompt, 1)), {});
    assert.deepEqual(call({...pre(prompt), rootConversationId: "a", conversationId: "b"}), {});
  });
}

test("unknown, oversized and mismatched inputs stay quiet, malformed input is recoverable", () => {
  const command = "node agent-system/router/hook.mjs";
  for (const input of [payload("PRIVATE"), payload("story.review" + "x".repeat(4097)), {prompt: "story.review"}])
    assert.deepEqual(invoke(command, video, input).out, {});
  const r = spawnSync(process.execPath, ["agent-system/router/hook.mjs"], {cwd: video, input: "{PRIVATE", encoding: "utf8"});
  assert.equal(r.status, 0);
  assert.deepEqual(JSON.parse(r.stdout), {});
  assert.match(r.stderr, /WARN/);
  assert(!r.stderr.includes("PRIVATE"));
});

test("advice stays bounded, distinguishes decisions, and omits unrelated reading", () => {
  for (const {id} of createRouter().list()) {
    const context = advice(id);
    assert(context.length <= 1800 && context.includes(id));
    assert(!context.includes("Thiếu "), id);
  }
  assert.match(advice("Duyệt Outline, hoàn thiện kịch bản"), /story.approve.*story.write/s);
  assert.match(advice("Duyệt Outline, hoàn thiện kịch bản"), /EDITOR.*SCREENWRITER/s);
  assert.match(advice("story.create"), /WRITER/);
  assert.match(advice("story.review"), /--story H3-E###/);
  assert.match(advice("story.lock"), /Codex.*Claude/);
  assert.match(advice("Duyệt"), /kịch bản hoàn chỉnh gồm khóa, giao Drive và cập nhật Tracker/);
  assert.match(advice("production.preview"), /DIRECTOR → PRODUCTION/);
  for (const id of ["story.lock", "story.approve", "ops.publish"])
    assert.match(advice(id), /quyết định riêng/);
  assert.match(advice("Dựng lại cảnh 4"), /production.preview, render.patch/);
  assert(!advice("Dựng thử Part 1, không đăng video").includes("ops.publish"));
  assert(!advice("story.review").includes("H2"));
  assert.match(advice("story.resume"), /tools\/handoff.mjs/);
  assert.match(advice("production.ingest"), /agent-system\/handoff.mjs/);
  assert(!advice("camera.fix").includes("handoff.mjs"));
  assert.match(advice("h2.maintain"), /Episode pass summaries/);
});

test("V resolves a relocated room with spaces and reports missing documents there", t => {
  const moved = mkdtempSync(path.join(tmpdir(), "SBP relocated "));
  t.after(() => {
    assert.equal(path.dirname(path.resolve(moved)), path.resolve(tmpdir()));
    assert(path.basename(moved).startsWith("SBP relocated "));
    rmSync(moved, {recursive: true, force: true});
  });
  const query = () => invoke("node agent-system/router/hook.mjs", video, payload("story.review"),
    {SBP_SCRIPT_ROOM: moved}).out.hookSpecificOutput.additionalContext;
  for (const file of ["CLAUDE.md", "rules/v7/README.md", "rules/owner_notes.md", "stories/README.md", "rules/v7/06_NARRATION_DIALOGUE.md", "rules/v7/09_EDITORIAL_REVIEW.md"]) {
    mkdirSync(path.dirname(path.join(moved, file)), {recursive: true});
    writeFileSync(path.join(moved, file), "test");
    if (file === "CLAUDE.md") assert.match(query(), /Thiếu S\/rules\/v7\/README.md/);
  }
  assert(query().includes("S=" + moved));
  assert(!query().includes("Thiếu "));
});

test("missing roots honor explicit selections without switching worktrees", () => {
  const missing = path.join(video, "__absent A4__");
  const fromV = "node agent-system/router/hook.mjs";
  const fromS = "node tools/agent-router.mjs --hook";
  const query = payload("Góp ý phần kết PRIVATE");
  const output = invoke(fromV, video, query, {SBP_SCRIPT_ROOM: missing}).out;
  assert.match(output.hookSpecificOutput.additionalContext, /Thiếu .*SBP_SCRIPT_ROOM/);
  const fallback = invoke(fromS, room, query, {SBP_REPO: missing});
  assert.deepEqual(fallback.out, {});
  assert.match(fallback.err, /SBP_REPO.*CLAUDE.md/);
  assert.equal(invoke(fromS, room, query, {SBP_SCRIPT_ROOM: missing}).out.hookSpecificOutput.additionalContext,
    advice("story.review"));
});
