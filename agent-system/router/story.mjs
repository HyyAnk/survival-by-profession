import path from "node:path";
import {pathToFileURL} from "node:url";
import {roomRoot, video} from "../registry/roots.mjs";

// Resolve only an explicitly selected story. Hooks never load the room or its ledger.
export function parseRequest(args) {
  if (args.some(arg => arg.startsWith("--story="))) throw new Error("Use --story H3-E###.");
  const index = args.indexOf("--story");
  if (index < 0) return {query: args.join(" ")};
  const id = args[index + 1];
  const rest = [...args.slice(0, index), ...args.slice(index + 2)];
  if (!/^H3-E\d{3}$/.test(id ?? "") || rest.some(s => s.startsWith("--")))
    throw new Error("Use [task.id] --story H3-E### once.");
  const query = rest.join(" ") || "story.resume";
  for (const [ref] of query.matchAll(/\b(?:H\d+-)?E\d{3}\b/gi)) {
    if (![id, id.slice(3)].includes(ref.toUpperCase()))
      throw new Error("Conflicting story IDs. Select one story at a time.");
  }
  return {query, id};
}

function attention(record, tasks, query) {
  const findings = [];
  if (record.status === "review")
    return ["Đối chiếu hồ sơ và ghi chú gốc trước khi dùng quyết định đã lưu."];
  const versions = query.matchAll(/\b(?:outline\s+|concept_)v(\d+)\b/gi);
  for (const [, version] of versions) {
    if (record.outline?.file !== "concept_v" + version.padStart(2, "0") + ".md") {
      findings.push("Outline được nhắc tới khác mốc hiện tại. Đối chiếu đúng phiên bản trong lịch sử.");
      break;
    }
  }
  if (record.status === "unrecorded")
    findings.push("Chưa có mốc. Đọc hồ sơ hiện có, không suy ra quyết định từ tên tệp.");
  if (record.pendingFeedback?.length && ["story.approve", "story.write", "story.lock"].some(id => tasks.has(id)))
    findings.push("Đọc góp ý chưa xử lý bằng --review và đối chiếu với quyết định gốc.");
  if (record.workflow === "REVISION" && (tasks.has("story.approve") || tasks.has("story.lock")))
    findings.push("Đang sửa. Xác định bản cần duyệt hoặc khóa trước khi tiếp tục.");
  if (tasks.has("story.create"))
    findings.push("Tập này đã có thư mục. Kiểm tra mã và giữ nguyên các bản có sẵn.");
  if (tasks.has("story.approve") && record.stage !== "outline")
    findings.push(record.approval ? "Đã ghi nhận duyệt. Đối chiếu phiên bản và tránh ghi trùng." :
      "Chưa có Outline chờ duyệt. Đối chiếu hồ sơ gốc.");
  if (tasks.has("story.write") && !record.approval)
    findings.push("Chưa có duyệt cho Outline hiện tại. Đối chiếu và ghi nhận quyết định trước khi viết.");
  if (tasks.has("story.check") && !record.draft)
    findings.push("Chưa có bản nháp đã ghi mốc. Xác định đúng tệp đang viết trước khi kiểm tra.");
  if (tasks.has("story.lock") && record.stage !== "draft")
    findings.push("Kiểm tra bản nháp và trạng thái khóa trước khi bàn giao.");
  if (tasks.has("story.export") && (!record.lock || !record.final))
    findings.push("Chưa có bản khóa đã ghi. Chỉ kiểm tra bằng preview khi có bản thảo.");
  if (tasks.has("production.ingest") && !record.delivery)
    findings.push("Chưa có mốc bàn giao Drive và tracker. Kiểm tra nguồn nhận thực tế.");
  if (record.lock && (tasks.has("story.write") || tasks.has("story.revise") || tasks.has("story.restore")))
    findings.push("Đã có bản khóa. Giữ nguyên bản này và đối chiếu yêu cầu mở lại.");
  return findings;
}

export async function storyContext({id, query}, plans) {
  const tasks = new Set(plans.map(plan => plan.id));
  const ingest = tasks.has("production.ingest");
  const editorial = plans.some(plan => (plan.domain === "script-room" && plan.id !== "room.rules") ||
    plan.id === "story.feasibility");
  if (!ingest && !editorial)
    throw new Error("--story needs a story task or production.ingest.");
  const entry = pathToFileURL(path.join(roomRoot(), "tools/handoff.mjs"));
  const {readStory} = await import(entry);
  const record = await readStory(id, ingest ? video : undefined);
  const {story, status, stage, rev, issues} = record;
  // Keep prose, free-form notes, Drive IDs and the handoff history out of routing results.
  const context = {id, folder: story, status, stage, rev, issueCount: issues.length,
    attention: attention(record, tasks, query), hasOpenItems: Boolean(record.open)};
  if (status === "recorded") {
    context.workflow = record.workflow;
    context.pendingFeedback = record.pendingFeedback?.length ?? 0;
    context.hasOpenItems ||= context.pendingFeedback > 0;
    context.bible = record.bible?.file;
    context.outline = record.outline?.file;
    context.approvalLine = record.approval?.line;
    context.draft = record.draft?.file;
    context.reading = record.writing?.outputs.map(ref => ref.file);
    context.final = record.final?.file;
  }
  if (ingest) context.videoSource = record.comparison.source;
  return context;
}
