// Read-only adapter. Only the result is written to stdout, even when redirected.
import {styleText} from "node:util";
import {createRouter} from "./index.mjs";
import {needsDecision} from "./match.mjs";
import {roomRoot, video} from "../registry/roots.mjs";
import {parseRequest, storyContext} from "./story.mjs";

const start = Date.now();
const colors = {INFO: "cyan", STEP: ["bold", "blue"], OK: "green", WARN: "yellow", ERROR: ["bold", "red"]};
function log(level, step, message) {
  const label = (style, text) => process.stderr.isTTY ? styleText(style, text) : text;
  process.stderr.write([label("dim", new Date().toISOString()), label(colors[level], "[" + level + "]"),
    "[T:main]", "[STEP:" + step + "]", message].join(" ") + "\n");
}

async function main(args) {
  if (!args.length || args[0] === "--help") {
    process.stdout.write('node agent-system/router/route.mjs --list | --source video|room <path>... | [<task.id> | "<request>"] [--story H3-E###]\n');
    return;
  }
  log("INFO", "start", "config=task-routes.json profiles=0 mode=read-only workers=1 method=local");
  let level = "ERROR", step = "catalog";
  try {
    const total = args.includes("--story") ? 3 : 2;
    log("STEP", step, "1/" + total + " Validate task routes and registry");
    const router = createRouter();
    step = "resolve";
    log("STEP", step, "2/" + total + " Resolve without running any task");
    if (args[0] === "--source") {
      const result = router.sources(args[1], args.slice(2));
      level = result.status === "matched" ? "OK" : "WARN";
      if (level === "WARN") process.exitCode = 2;
      process.stdout.write(JSON.stringify(result, null, 2) + "\n");
      return;
    }
    const {query, id} = parseRequest(args);
    const result = args.length === 1 && query === "--list"
      ? {advisory: true, status: "list", routes: router.list()}
      : router.route(query);
    if (result.plans) {
      result.roots = {video, room: roomRoot()};
      if (id) {
        step = "story";
        log("STEP", step, "3/3 Read selected handoff in Script Room");
        result.story = await storyContext({id, query}, result.plans);
        if (result.story.attention.length || result.plans.some(needsDecision)) result.status = "review";
      }
    }
    const resolved = ["list", "matched", "multiple"].includes(result.status);
    level = resolved ? "OK" : "WARN";
    if (!resolved) process.exitCode = 2;
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } catch (error) {
    const hint = step === "story" ? "Check SBP_SCRIPT_ROOM, tools/handoff.mjs and stories/README.md." :
      "Check --help, task-routes.json and the A2 registries.";
    log("ERROR", step, error.message.split("\n")[0] + " · " + hint);
    process.exitCode = 1;
  } finally {
    log(level, "summary", "total=1 success=" + Number(level === "OK") + " failed=" + Number(level === "ERROR") +
      " skipped=" + Number(level === "WARN") + " retries=0 elapsed=" + (Date.now() - start) + "ms");
  }
}

await main(process.argv.slice(2));
