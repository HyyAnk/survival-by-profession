import {discover} from "./index.mjs";
import {loadRegistry} from "../index.mjs";
import {video, roomRoot} from "../roots.mjs";
import {inspectRoots} from "../../doctor/sources.mjs";

// Keep source names, text and edits out of hook output. Only verified numbers enter agent context.
function notice() {
  const roots = {video, room: roomRoot()};
  const retry = "A8.2 chưa quét đủ hai kho. Kiểm tra lại bằng Doctor --discovery.";
  try {
    if (inspectRoots(roots).issues.length) return retry;
    const result = discover(loadRegistry(), roots);
    if (result.issues.length) return retry;
    const count = result.warnings.length;
    return count ? "A8.2 phát hiện " + count + " chênh lệch. " +
      "Xem Doctor --discovery --json và cập nhật kiến trúc liên quan theo A8.3 trước khi bàn giao." : "";
  } catch {
    return retry;
  }
}

export function afterEdit(agy) {
  const message = notice();
  if (!message) return {};
  if (agy) return {injectSteps: [{systemMessage: {systemMessage: message}}]};
  return {hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: message}};
}
