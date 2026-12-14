import {test} from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {readFileSync, statSync} from "node:fs";
import path from "node:path";
import {roomRoot, video} from "../registry/roots.mjs";
import {createRouter} from "../router/index.mjs";

const router = createRouter();
const roots = {room: roomRoot(), video};
// Hold expectations separately from the editable phrase catalogue. No task is executed here.
const cases = [
  ["Viết câu chuyện mới", "story.create", "room.story", "edit", "writing-principles"],
  ["Sửa kết thúc E047", "story.revise", "room.story", "edit", "stories"],
  ["Kiểm tra cảnh này dựng được không", "story.feasibility", "venue.fit", "inspect", "h3-venue-compare"],
  ["Dựng thử Part 1", "production.preview", "h3.demo", "build", "h3-demo"],
  ["Thiết kế bệnh viện", "venue.create", "venue.sets", "edit", "venue-brief"],
  ["Cải thiện dáng đi", "animation.motion", "h3.motion", "edit", "h3-foot-contact"],
  ["Nâng cấp thành phố", "world.develop", "world.atlas", "edit", "world-roadmap"],
  ["Sửa lỗi góc máy", "camera.fix", "h3.camera", "edit", "h3-architecture"],
  ["Render lại cảnh", "render.patch", "h3.render", "build", "render-patch-cache"],
  ["Xây dựng dashboard", "dashboard.develop", "ops.dashboard", "edit", "dashboard"],
];

for (const [prompt, id, component, mode, document] of cases) {
  test(prompt + " → " + id, () => {
    const result = router.route(prompt);
    assert.equal(result.status, "matched");
    assert.equal(result.advisory, true);
    const repo = component === "room.story" ? "room" : "video";
    const [plan] = result.plans;
    assert.deepEqual(result.plans.map(p => [p.id, p.component, p.mode, p.repo]), [[id, component, mode, repo]]);
    assert(statSync(path.join(roots[repo], plan.entry)));
    assert(readFileSync(path.join(video, plan.guide), "utf8").trim());
    assert(plan.required.some(doc => doc.id === document));
    for (const doc of plan.required) {
      assert(["active", "reference"].includes(doc.status), doc.id);
      assert(statSync(path.join(roots[doc.repo], doc.path)).size > 0, doc.id);
      if (repo === "room") assert.equal(doc.repo, "room");
    }
    for (const field of ["scope", "boundary", "verify", "output", "input"]) assert(plan[field].trim());
  });
}

for (const root of Object.values(roots)) {
  test(path.basename(root) + " · both prompt formats return the expected reading for all ten requests", () => {
    const isRoom = root === roots.room;
    const entry = isRoom ? ["tools/agent-router.mjs", "--hook"] : ["agent-system/router/hook.mjs"];
    for (const [prompt, id, , , document] of cases) {
      const query = "PRIVATE · " + prompt;
      const plan = router.lookup(id);
      const expected = plan.required.find(d => d.id === document).path;
      for (const payload of [{hook_event_name: "UserPromptSubmit", prompt: query},
        {hookEventName: "PreInvocation", lastUserInput: query, invocationNum: 0}]) {
        const result = spawnSync(process.execPath, entry, {cwd: root, input: JSON.stringify(payload),
          env: {...process.env, SBP_REPO: video, SBP_SCRIPT_ROOM: roots.room}, encoding: "utf8", timeout: 5000});
        assert.equal(result.status, 0, result.stderr);
        const body = JSON.parse(result.stdout);
        const context = payload.prompt ? body.hookSpecificOutput?.additionalContext :
          body.injectSteps?.[0]?.systemMessage?.systemMessage;
        assert(context?.includes(id) && context.includes(plan.guide) && context.includes(expected), prompt);
        assert(context.includes("không cấp quyền") && !context.includes("Thiếu "), prompt);
        assert(!(result.stdout + result.stderr).includes("PRIVATE"));
      }
    }
  });
}

test("editorial questions, deferred decisions, multiple tasks and exclusions", () => {
  const checks = [
    ["Tôi muốn đọc toàn bộ câu chuyện trước khi duyệt Outline", "matched", "story.review"],
    ["Gửi tôi xem trọn câu chuyện từ đầu đến cuối rồi tôi mới duyệt Outline", "matched", "story.review"],
    ["Tôi muốn đọc toàn bộ câu chuyện, rồi tôi mới duyệt Outline", "matched", "story.review"],
    ["Cho tôi xem đề cương, sau đó tôi mới duyệt Outline", "matched", "story.review"],
    ["Tôi muốn đọc Outline trước khi duyệt", "matched", "story.review"],
    ["Tôi muốn xem lại bản nháp trước khi khóa kịch bản", "matched", "story.review"],
    ["Cho tôi đọc lại Outline trước khi quyết định", "matched", "story.review"],
    ["Tôi chưa duyệt kịch bản, chỉ muốn xem toàn bộ Outline", "matched", "story.review"],
    ["Tôi chưa duyệt Outline, chỉ góp ý phần kết", "matched", "story.review"],
    ["Kiểm tra xem E047 đã khóa kịch bản chưa?", "matched", "story.resume"],
    ["Đã duyệt Outline chưa?", "matched", "story.resume"],
    ["Outline đã duyệt chưa?", "matched", "story.resume"],
    ["Kịch bản được khóa chưa?", "matched", "story.resume"],
    ["Đã duyệt nội dung chưa nhỉ?", "matched", "story.resume"],
    ["Tập H3-E047 đã khóa chưa?", "matched", "story.resume"],
    ["Tôi duyệt Outline v02, bạn viết hoàn thiện câu chuyện luôn nhé", "review", "story.approve", "story.write"],
    ["Duyệt outline này rồi viết trọn câu chuyện, chưa khóa tập", "review", "story.approve", "story.write"],
    ["Tôi duyệt đề cương, viết hết câu chuyện", "review", "story.approve", "story.write"],
    ["Chưa duyệt Outline, đừng viết tiếp kịch bản", "unknown"],
    ["Từ sảnh nhìn lên tầng ba được không?", "matched", "story.feasibility"],
    ["Cảnh này dựng được không nhỉ?", "matched", "story.feasibility"],
    ["Tập E047 đã duyệt Outline chưa vậy?", "matched", "story.resume"],
    ["Không đăng video, chỉ chuẩn bị mô tả YouTube", "matched", "ops.metadata"],
    ["Sửa góc máy rồi dựng thử cảnh 4, đừng đăng video", "multiple", "camera.fix", "production.preview"],
    ["Dựng lại cảnh 4", "ambiguous", "production.preview", "render.patch"],
    ["Tạo tập H2 mới", "unsupported"],
  ];
  for (const [query, status, ...ids] of checks) {
    const result = router.route(query);
    assert.equal(result.status, status, query);
    assert.deepEqual(result.plans?.map(p => p.id) ?? result.candidates, ids, query);
  }
});
