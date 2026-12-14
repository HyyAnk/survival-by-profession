// UserPromptSubmit, PreInvocation and separate PostToolUse discovery handlers.
// The wire format owns stdout. Never echo input or include it in a diagnostic.
import {advice} from "./advice.mjs";

function response(input) {
  const agy = input?.hookEventName === "PreInvocation";
  if (agy) {
    // Injected steps persist. Skip tool-loop continuations and child conversations.
    if (input.invocationNum !== 0 || (input.rootConversationId && input.rootConversationId !== input.conversationId))
      return {};
  } else if (input?.hook_event_name !== "UserPromptSubmit") return {};
  const prompt = agy ? input.lastUserInput : input.prompt;
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 4096) return {};
  const context = advice(prompt);
  if (!context) return {};
  return agy ? {injectSteps: [{systemMessage: {systemMessage: context}}]}
    : {hookSpecificOutput: {hookEventName: "UserPromptSubmit", additionalContext: context}};
}

async function routeInput() {
  let body = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) {
    body += chunk;
    if (body.length > 1024 * 1024) throw new RangeError();
  }
  return response(JSON.parse(body));
}

let output = {};
try {
  const mode = process.argv.at(-1);
  if (mode === "--discovery" || mode === "--discovery-agy") {
    // The scan uses only the checkout. Do not parse edits, prompts or tool output.
    process.stdin.resume();
    const {afterEdit} = await import("../registry/discovery/hook.mjs");
    output = afterEdit(mode === "--discovery-agy");
  } else output = await routeInput();
} catch {
  process.stderr.write(new Date().toISOString() + " [WARN] [T:main] [STEP:route] Check hook input and A3 catalogue. Use START_HERE.md.\n");
}
process.stdout.write(JSON.stringify(output) + "\n");
