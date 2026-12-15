import assert from "node:assert/strict";
import {test} from "node:test";
import {spawnSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {loadRegistry} from "../registry/index.mjs";
import {compileCatalog} from "./catalog.mjs";
import {createRouter} from "./index.mjs";

const registry = loadRegistry();
const router = createRouter();
const data = JSON.parse(readFileSync(new URL("../task-routes.json", import.meta.url), "utf8"));
const ids = q => router.route(q).plans?.map(plan => plan.id);

test("every registered component and domain can be reached using a valid route ID", () => {
  const plans = router.list().map(item => router.lookup(item.id));
  assert.deepEqual(new Set(plans.map(p => p.component)), new Set(Object.keys(registry.components)));
  for (const p of plans) {
    assert.deepEqual(ids(p.id), [p.id]);
    assert.equal(p.repo, registry.component(p.component).repo);
    assert.equal(p.guide, "agent-system/domains/" + p.domain + ".md");
    assert(p.required.length > 0);
    assert(p.required.every(d => d.status !== "proposal"));
  }
});

test("S0A: each task has a validated role independent of its permissions and its checkout", () => {
  const cases = [
    ["Hôm nay chúng ta viết một câu chuyện mới", ["WRITER"]],
    ["Sửa kết thúc E047", ["EDITOR"]],
    ["Duyệt Story Outline và viết hoàn thiện kịch bản", ["EDITOR"], ["SCREENWRITER"]],
    ["Góp ý phần kết, kiểm tra từ sảnh có nhìn thấy người trên tầng ba không?", ["EDITOR"], ["DIRECTOR"]],
    ["Dựng thử cảnh mở đầu để tôi xem", ["DIRECTOR", "PRODUCTION"]],
    ["Sửa lỗi góc máy", ["ENGINEER"]],
    ["Kiểm tra bản nháp", ["REVIEWER"]],
  ];
  for (const [prompt, ...expected] of cases)
    assert.deepEqual(router.route(prompt).plans.map(p => p.roles), expected, prompt);
  const list = router.list();
  for (const r of list) assert.deepEqual(r.roles, router.lookup(r.id).roles);
  list[0].roles.length = 0;
  assert(router.lookup(list[0].id).roles.length);
  for (const roles of [null, [], ["OWNER"], ["WRITER", "WRITER"]]) {
    const bad = structuredClone(data);
    bad.routes["story.create"].roles = roles;
    assert.throws(() => compileCatalog(bad, registry), /roles/);
  }
});

test("A8.1 follows engineering edits across domains and keeps story work independent", () => {
  const reading = plan => plan.required.filter(d => d.id === "architecture-impact");
  for (const id of ["engine.develop", "compiler.fix", "script.parser", "dashboard.develop", "room.rules"]) {
    const refs = reading(router.lookup(id));
    assert.deepEqual(refs.map(d => [d.repo, d.path, d.status]),
      [["video", "agent-system/ARCHITECTURE_IMPACT.md", "active"]], id);
  }
  for (const id of ["story.create", "story.revise", "story.approve", "story.write", "story.dashboard",
    "story.export", "world.route", "production.build", "ops.doctor"])
    assert.deepEqual(reading(router.lookup(id)), [], id);

  const future = structuredClone(data);
  future.routes["engine.example"] = {...future.routes["engine.develop"], match: ["example"]};
  const rules = future.routes["engine.example"];
  for (const mode of ["edit", "inspect"]) {
    rules.mode = mode;
    const plan = compileCatalog(future, registry).get("engine.example");
    assert.equal(reading(plan).length, mode === "edit" ? 1 : 0);
  }
});

test("A8.1 inspection never infers an edit from the feature under review", () => {
  const result = router.route("Đánh giá ảnh hưởng kiến trúc khi nâng cấp engine H3");
  assert.equal(result.advisory, true);
  assert.deepEqual(result.plans.map(p => [p.id, p.mode]), [["ops.impact", "inspect"]]);
  assert.deepEqual(ids("Đánh giá tác động kiến trúc rồi sửa góc máy"), ["ops.impact", "camera.fix"]);
  assert.deepEqual(ids("Đừng sửa góc máy, chỉ kiểm tra ảnh hưởng kiến trúc"), ["ops.impact"]);
});

test("A8.2 finds unregistered items without inferring a negated operation", () => {
  assert.deepEqual(ids("Tim module chua dang ky"), ["ops.doctor"]);
  assert.deepEqual(ids("Kiểm tra tính năng chưa đăng ký, đừng đăng video"), ["ops.doctor"]);
  assert.equal(router.route("Đừng quét thành phần chưa đăng ký").status, "unknown");
});

test("each phrase selects its own route in isolation with required subject", () => {
  for (const [id, rule] of Object.entries(data.routes)) {
    for (const phrase of rule.match) {
      const query = rule.context ? phrase + " " + rule.context[0] : phrase;
      assert.deepEqual(ids(query), [id], query);
    }
  }
});

test("resume remains read-only and separate from writing, locking and production", () => {
  const [plan] = router.route("Tiếp tục câu chuyện H3-E047").plans;
  assert.equal(plan.id, "story.resume");
  assert.equal(plan.mode, "inspect");
  assert.equal(plan.repo, "room");
  assert.deepEqual(ids("Viết tiếp kịch bản H3-E047"), ["story.write"]);
  assert.deepEqual(ids("Tiến độ tập H3-E047"), ["production.status"]);
  assert.deepEqual(ids("Xem bàn giao, đừng khóa tập"), ["story.resume"]);
});

test("review, revision and full draft preserve separate story decisions", () => {
  assert.deepEqual(ids("Kiểm tra Story Outline"), ["story.review"]);
  assert.deepEqual(router.route("Duyệt").candidates, ["story.approve", "story.lock"]);
  assert.deepEqual(ids("Duyệt kịch bản v03"), ["story.lock"]);
  assert.deepEqual(ids("Duyệt Outline"), ["story.approve"]);
  assert.equal(router.route("Chưa duyệt kịch bản").plans, undefined);
  assert.deepEqual(ids("Đã duyệt kịch bản chưa?"), ["story.resume"]);
  assert.deepEqual(ids("Kiểm tra bản khóa"), ["story.check"]);
  assert(router.lookup("story.check").required.some(d => d.id === "room-current"));
  const [review] = router.route("Góp ý phần kết E047, đừng sửa kịch bản").plans;
  assert.equal(review.mode, "inspect");
  assert.equal(review.repo, "room");
  assert(review.required.every(d => d.repo === "room"));
  assert.deepEqual(ids("Viết lại kết thúc của E047"), ["story.revise"]);
  const approval = router.route("Duyệt Outline, hoàn thiện kịch bản");
  assert.equal(approval.status, "review");
  assert.deepEqual(approval.plans.map(p => p.id), ["story.approve", "story.write"]);
  assert.equal(approval.advisory, true);
  const copy = approval.plans[1].optional.find(d => d.id === "copy-series-sequel-h3");
  assert.equal(copy.source, "series-sequel-h3");
  assert.equal(copy.repo, "room");
});

test("feasibility, building a venue, and preview carry distinct constraints", () => {
  const [fit] = router.route("Từ sảnh có nhìn thấy người trên tầng ba không?").plans;
  assert.equal(fit.mode, "inspect");
  assert.equal(fit.id, "story.feasibility");
  assert(fit.required.some(d => d.id === "h3-venue-rehearsal"));
  assert.match(fit.boundary, /Không bind/);
  assert.deepEqual(ids("Thiết kế bệnh viện"), ["venue.create"]);
  assert.deepEqual(ids("Lập kế hoạch phim trường E047"), ["production.design"]);
  const [preview] = router.route("Dựng thử Part 1, không đăng lên YouTube").plans;
  assert.equal(preview.id, "production.preview");
  assert.match(preview.input, /voice\/narration.wav/);
  assert.deepEqual(ids("Dựng E047"), ["production.build"]);
});

test("phrase boundaries, normalization, ordered steps and collisions", () => {
  assert.deepEqual(ids("DỰNG THỬ cảnh 4".normalize("NFD")), ["production.preview"]);
  assert.deepEqual(ids("SUA GOC MAY roi dung thu canh 1"), ["camera.fix", "production.preview"]);
  assert.deepEqual(ids("sửa lỗi parser kịch bản"), ["script.parser"]);
  assert.deepEqual(ids("sản xuất video"), ["production.build"]);
  assert.deepEqual(ids("hiển thị địa hình"), ["city.fix"]);
  assert.deepEqual(ids("cameraman"), undefined);
  assert.equal(router.route("sửa góc máy ánh sáng").status, "ambiguous");
  assert.deepEqual(router.route("Dựng lại cảnh 4").candidates, ["production.preview", "render.patch"]);
  assert.equal(router.route("Sửa góc máy và ánh sáng").status, "multiple");
});

test("no guessed action for unsupported, unknown or suppressed clauses", () => {
  for (const q of ["", null, "xử lý việc đó", "unknown.id", "Không khóa kịch bản và đăng video", "Đừng dựng thử"])
    assert.equal(router.route(q).status, "unknown", q);
  for (const q of ["Tạo tập H2 mới", "Tạo Shorts H3", "H3 trailer"])
    assert.equal(router.route(q).status, "unsupported", q);
  assert.deepEqual(ids("Sửa góc máy H2-E046"), ["h2.maintain"]);
  assert.deepEqual(ids("Chuẩn bị đăng video"), ["ops.metadata"]);
  for (const q of ["Khóa kịch bản", "Đăng video lên YouTube", "Phát hành Atlas", "Duyệt Outline"])
    assert.equal(router.route(q).status, "review", q);
});

test("invalid source, section, reference class, route and missing guide are rejected", () => {
  for (const ref of ["absent", "h3-demo#Not here", "script-h3-bridge#2. Bảy đề xuất", "series-sequel", "audit-a0"]) {
    const bad = structuredClone(data);
    bad.routes["story.review"].read = [ref];
    assert.throws(() => compileCatalog(bad, registry));
  }
  const bad = structuredClone(data);
  bad.routes["story.review"].component = "missing";
  assert.throws(() => compileCatalog(bad, registry), /Unknown component/);
  delete bad.domains.operations;
  assert.throws(() => compileCatalog(bad, registry), /coverage/);
});

test("read-only lookup returns independent plans", () => {
  const plan = router.lookup("production.preview");
  plan.required.pop();
  assert.notDeepEqual(plan, router.lookup(plan.id));
  assert.throws(() => router.lookup("inexistent"), RangeError);
});

test("CLI emits JSON only to stdout, handles candidates and runs outside the checkout", () => {
  const cli = fileURLToPath(new URL("route.mjs", import.meta.url));
  for (const [q, code, status] of [["--list", 0, "list"], ["story.review", 0, "matched"],
    ["Đăng video", 2, "review"], ["Không rõ", 2, "unknown"]]) {
    const result = spawnSync(process.execPath, [cli, q], {cwd: tmpdir(), encoding: "utf8"});
    assert.equal(result.status, code, result.stderr);
    assert.equal(JSON.parse(result.stdout).status, status);
    assert.match(result.stderr, /STEP:summary/);
  }
});
