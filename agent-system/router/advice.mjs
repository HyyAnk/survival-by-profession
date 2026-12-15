import {statSync} from "node:fs";
import path from "node:path";
import {roomRoot, video} from "../registry/roots.mjs";
import {createRouter} from "./index.mjs";
import {needsDecision} from "./match.mjs";

const labels = {video: "V", room: "S"};
const review = "Đối chiếu bản vừa trình. Duyệt kịch bản hoàn chỉnh gồm khóa, giao Drive và cập nhật Tracker. Duyệt Outline chỉ áp dụng cho Outline. Đăng video là quyết định riêng.";
const header = "Gợi ý A3, không cấp quyền. Chỉ làm theo yêu cầu hiện tại.";
const maxLength = 1800;

// Only catalogue content and local checkout locations may enter the model context.
export function advice(prompt) {
  const result = createRouter().route(prompt);
  if (result.status === "unknown") return "";
  if (result.status === "unsupported") return header + " " + result.reason;
  if (result.status === "ambiguous")
    return header + " Phân biệt " + result.candidates.join(", ") + ". " + review;

  const roots = {video, room: roomRoot()};
  const used = new Set(["video"]);
  const missing = new Set();
  const readings = new Set();
  const boundaries = new Set();
  const lines = [header];
  if (result.plans.some(p => p.component === "room.story" || p.id === "story.check"))
    lines.push("Bản thảo ở S. Với tập đã có, tra ở V bằng node agent-system/router/route.mjs <task.id> --story H3-E### hoặc đọc ở S bằng node tools/handoff.mjs H3-E###. Đối chiếu cảnh báo và notes.md.");
  if (result.plans.some(p => p.id === "production.ingest"))
    lines.push("Nếu có hồ sơ, đối chiếu tại V bằng node agent-system/handoff.mjs H3-E### --file <bản nhận>.");
  if (result.plans.some(needsDecision)) lines.push(review);
  for (const plan of result.plans) {
    used.add(plan.repo);
    boundaries.add(plan.boundary);
    lines.push(plan.id + " [" + labels[plan.repo] + ", " + plan.mode + "] " + plan.roles.join(" → ") + " · " + plan.scope);
    for (const doc of [{repo: "video", path: plan.guide}, ...plan.required]) {
      used.add(doc.repo);
      const name = labels[doc.repo] + "/" + doc.path;
      if (!statSync(path.join(roots[doc.repo], doc.path), {throwIfNoEntry: false})?.isFile()) missing.add(name);
      readings.add(name + (doc.section ? "#" + doc.section : ""));
    }
  }
  for (const repo of used) lines.push(labels[repo] + "=" + roots[repo]);
  if (missing.size) {
    const hint = [...missing].some(s => s.startsWith("S/")) ? " Kiểm tra SBP_SCRIPT_ROOM." : "";
    lines.push("Thiếu " + [...missing].slice(0, 3).join(", ") + "." + hint + " Hoãn bước cần nguồn đó.");
  }
  const output = [...lines, ...boundaries, "Đọc " + [...readings].join(" · ")].join("\n");
  if (output.length <= maxLength) return output;
  return [header, review, "Tra riêng từng bước theo ID trong A3.",
    result.plans.map(p => p.id).join(", "), missing.size ? "Thiếu nguồn. Kiểm tra hai gốc." : ""].join("\n");
}
