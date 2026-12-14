import {parseArgs, styleText} from "node:util";
import {diagnose} from "./doctor/index.mjs";

const started = Date.now();
const colors = {INFO: "cyan", STEP: ["bold", "blue"], OK: "green", WARN: "yellow", ERROR: ["bold", "red"]};
const levels = {ok: "OK", warning: "WARN", skipped: "WARN", error: "ERROR", running: "STEP"};
function log(level, step, message) {
  const label = (style, text) => process.stderr.isTTY ? styleText(style, text) : text;
  process.stderr.write([label("dim", new Date().toISOString()), label(colors[level], "[" + level + "]"),
    "[T:main]", "[STEP:" + step + "]", message.replace(/[\r\n]+/g, " ")].join(" ") + "\n");
}

function progress(check, index, total) {
  const {id, status, summary, issues, warnings, action} = check;
  log(levels[status], id, index + "/" + total + " " + summary);
  for (const problem of issues.slice(0, 4)) log("ERROR", id, problem);
  for (const warning of warnings.slice(0, 4)) log("WARN", id, warning);
  if (issues.length > 4 || warnings.length > 4) log("INFO", id, "Xem danh sách đầy đủ với --json.");
  if (action && status !== "skipped") log("INFO", id, action);
}

async function main() {
  const usage = "node agent-system/doctor.mjs [--json] [--strict] [--discovery | --compatibility | --story H3-E###]";
  const {values, tokens} = parseArgs({tokens: true, options: {json: {type: "boolean"}, strict: {type: "boolean"},
    story: {type: "string"}, discovery: {type: "boolean"}, compatibility: {type: "boolean"}, help: {type: "boolean"}}});
  if (tokens.length !== Object.keys(values).length || [values.discovery,values.compatibility,values.story!==undefined].filter(Boolean).length>1 ||
      (values.story !== undefined && !/^H3-E\d{3}$/.test(values.story))) throw new Error(usage);
  if (values.help) { process.stdout.write(usage + "\n"); return; }
  log("INFO", "start", "config=agent-system profiles=0 method=local "+(values.compatibility ?
    "workers=6 mode=compatibility" : "workers=1 mode=read-only"));
  log("STEP", "diagnose", "Kiểm tra hai kho và cấu hình agent");
  const report = await diagnose({story: values.story, discoveryOnly: values.discovery,
    compatibility:values.compatibility,strict:values.strict,progress});
  const {ok, warning, error, skipped, total} = report.totals;
  const exitCode = report.gate?.exitCode ?? (report.status === "error" ? 1 : values.strict && warning ? 2 : 0);
  if (report.gate) log(["OK","ERROR","WARN"][exitCode],"A8.5",report.gate.decision);
  if (values.json) process.stdout.write(JSON.stringify({...report, exitCode}, null, 2) + "\n");
  log(levels[report.status], "summary", `total=${total} success=${ok} warnings=${warning} failed=${error} skipped=${skipped} retries=0 elapsed=${Date.now() - started}ms`);
  process.exitCode = exitCode;
}

main().catch(() => {
  log("ERROR", "doctor", "Kiểm tra tham số bằng --help và các module trong agent-system/doctor/.");
  if (process.argv.includes("--json")) process.stdout.write(JSON.stringify({schema: 1, mode: "read-only",
    status: "error", exitCode: 1, error: "doctor-failed"}) + "\n");
  process.exitCode = 1;
});
