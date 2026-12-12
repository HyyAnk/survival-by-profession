// One GPU job at a time, machine-wide (owner 2026-10-24: the 6 GB RTX 3050 freezes with two). Every render and every
// Chatterbox voice run WAITS here until the GPU is free (owner 2026-11-05: wait automatically, never STOP), whichever
// session, IDE (VS Code, Cursor, Antigravity…) or terminal started it.
//
// Two checks, both machine-wide:
//   1. a lock file ~/.cache/sbp/gpu.lock { pid, what, since } held by the job for its whole run (two waiters that see a
//      free GPU at the same moment cannot both start: the file is created exclusively, the loser keeps waiting);
//      a lock whose pid is gone or is no longer node is stale and taken over (a killed render leaves one behind)
//   2. a process scan for GPU work started WITHOUT the lock (a hand-typed `npx hyperframes render`, an older script):
//      chrome-headless-shell, H3 worker browsers (including orphans), `hyperframes render`, tts_chatterbox. Shells and waiters (gpu-guard in their command
//      line) are not jobs.
// Children of the holder see SBP_GPU_HELD in their env and do not wait again (render.mjs → render-chunks.mjs).
//
//   import { acquireGpu } from "./lib/gpu-guard.mjs";  await acquireGpu("render H2-E027 final");
//   node pipeline/lib/gpu-guard.mjs status                       who holds / uses the GPU now
//   node pipeline/lib/gpu-guard.mjs run --what "<label>" -- <cmd> [args…]   wait, hold the lock while <cmd> runs (tts.py)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// tests only: SBP_GPU_LOCK_FILE = another lock file, SBP_GPU_SCAN=0 = ignore the process scan (lock only)
const LOCK = process.env.SBP_GPU_LOCK_FILE || path.join(os.homedir(), ".cache", "sbp", "gpu.lock");
const SCAN = process.env.SBP_GPU_SCAN !== "0";
const POLL_S = Number(process.env.SBP_GPU_POLL_S) || 30, REPORT_S = Number(process.env.SBP_GPU_REPORT_S) || 300; // env: tests
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stamp = () => new Date().toISOString().slice(11, 19);
const say = (m) => console.log(`[${stamp()}] ${m}`);
const dur = (s) => (s < 60 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);

function readLock() {
  try { return JSON.parse(fs.readFileSync(LOCK, "utf8")); } catch { return null; }
}

/** Running GPU jobs that do not hold the lock, plus the name of the lock pid's process ("" = gone). */
function scan(lockPid) {
  if (process.platform !== "win32") {
    const ps = spawnSync("ps", ["-eo", "pid,comm,args"], { encoding: "utf8" }).stdout || "";
    const rows = ps.split("\n").slice(1).map((l) => l.trim()).filter(Boolean);
    const jobs = rows.filter((l) => !/gpu-guard/.test(l) && !/^\d+\s+(bash|sh|zsh)\s/.test(l) && Number(l.split(/\s+/)[0]) !== process.pid)
      .filter((l) => /chrome-headless-shell|--sbp-h3-render-worker|hyperframes\S*\s+render\s|tts_chatterbox/.test(l)).map((l) => l.slice(0, 120));
    const lr = lockPid ? rows.find((l) => Number(l.split(/\s+/)[0]) === lockPid) : null;
    return { jobs, lockName: lr ? lr.split(/\s+/)[1] : "" };
  }
  const q = [
    "$all = Get-CimInstance Win32_Process",
    // H2-E034 2026-11-13: `hyperframes check` leaves a warmCheck.js server (+ its headless Chrome) idling 5 min — not a GPU job
    "$warm = @($all | Where-Object { $_.CommandLine -match 'warmCheck' } | ForEach-Object { $_.ProcessId })",
    "$warm += @($all | Where-Object { $warm -contains $_.ParentProcessId } | ForEach-Object { $_.ProcessId })", // its Chrome, whose own children are the renderers
    `$all | Where-Object { $_.ProcessId -ne $PID -and $_.ProcessId -ne ${process.pid} -and $_.Name -notmatch '^(bash|sh|powershell|pwsh|cmd)(\\.exe)?$' -and $_.CommandLine -notmatch 'gpu-guard|warmCheck' -and ($warm -notcontains $_.ParentProcessId) } |`,
    "  Where-Object { $_.Name -like 'chrome-headless-shell*' -or ($_.Name -match '^(chrome|msedge)(\\.exe)?$' -and $_.CommandLine -match '--sbp-h3-render-worker') -or $_.CommandLine -match 'hyperframes(\\.mjs)?\"?\\s+render\\s' -or $_.CommandLine -match 'tts_chatterbox' } |",
    "  ForEach-Object { \"JOB $($_.ProcessId) $($_.Name)\" }",
    lockPid ? `$l = $all | Where-Object { $_.ProcessId -eq ${lockPid} }; if ($l) { "LOCK $($l.Name)" }` : "",
  ].join("\n");
  const r = spawnSync("powershell", ["-NoProfile", "-Command", q], { encoding: "utf8" });
  const lines = (r.stdout || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return {
    jobs: lines.filter((l) => l.startsWith("JOB ")).map((l) => l.slice(4)),
    lockName: (lines.find((l) => l.startsWith("LOCK ")) || "").slice(5),
  };
}

/** Who is on the GPU now: { holder: lock|null, jobs: [...] } (stale locks reported as null). */
export function gpuStatus() {
  const lock = readLock();
  const s = scan(lock?.pid);
  const jobs = SCAN ? s.jobs : [], lockName = s.lockName;
  const live = lock && /^node(\.exe)?$/i.test(lockName) ? lock : null;
  return { holder: live, stale: lock && !live ? lock : null, jobs };
}

function tryLock(what) {
  fs.mkdirSync(path.dirname(LOCK), { recursive: true });
  try {
    fs.writeFileSync(LOCK, JSON.stringify({ pid: process.pid, what, since: new Date().toISOString(), cwd: process.cwd() }), { flag: "wx" });
    return true;
  } catch (e) {
    if (e.code === "EEXIST") return false;
    throw e;
  }
}

let held = false;
function release() {
  if (!held) return;
  held = false;
  try { if (readLock()?.pid === process.pid) fs.unlinkSync(LOCK); } catch {}
}

/** HyperFrames keeps its own per-user render lock (~/.cache/hyperframes/locks/render.lock { pid }). A render that was killed
 *  leaves it behind, and when Windows reuses that pid for any other process (2026-11-13, H2-E034: a Chrome tab) the next
 *  `hyperframes render` waits forever ("Waiting for another render to finish"). Called right after the GPU lock is won —
 *  the scan has just shown no render running, so any HyperFrames lock left now is stale: move it aside. */
function clearHfLock() {
  if (process.env.SBP_GPU_LOCK_FILE) return; // tests
  const dir = path.join(os.homedir(), ".cache", "hyperframes", "locks"), f = path.join(dir, "render.lock");
  try {
    const l = JSON.parse(fs.readFileSync(f, "utf8"));
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    fs.renameSync(f, `${f}.stale-${stamp}`);
    for (const o of fs.readdirSync(dir)) if (o.startsWith(`render.lock.owner-${l.pid}-`)) fs.rmSync(path.join(dir, o), { force: true });
    say(`stale HyperFrames render lock (pid ${l.pid}, ${l.project || "?"}) moved aside`);
  } catch {} // none, or unreadable
}

/** Wait until the GPU is free, then hold it until this process exits. A child of a holder returns at once. */
export async function acquireGpu(what) {
  if (held) return;
  if (process.env.SBP_GPU_HELD) return; // the parent already holds it
  const t0 = Date.now();
  let lastReport = -Infinity;
  for (;;) {
    const st = gpuStatus();
    if (st.stale) { // the holder died (killed render, closed window): take the lock over
      try {
        if (readLock()?.pid === st.stale.pid) { fs.unlinkSync(LOCK); say(`GPU lock of a finished job (${st.stale.what}, pid ${st.stale.pid}) removed`); }
      } catch {} // its owner removed it in the meantime
    }
    if (!st.holder && !st.jobs.length && tryLock(what)) break;
    const waited = (Date.now() - t0) / 1000;
    if (waited - lastReport >= REPORT_S) {
      lastReport = waited;
      const who = st.holder ? `${st.holder.what} (since ${st.holder.since.slice(11, 16)} UTC, pid ${st.holder.pid})` : st.jobs.slice(0, 3).join("; ") || "another job";
      say(`GPU busy — ${who}. ${what} waits for it (checks every ${POLL_S} s${waited >= 1 ? `, waited ${dur(waited)}` : ""})`);
    }
    await sleep(POLL_S * 1000);
  }
  held = true;
  clearHfLock();
  process.env.SBP_GPU_HELD = String(process.pid);
  process.on("exit", release);
  for (const sig of ["SIGINT", "SIGTERM", "SIGBREAK", "SIGHUP"]) process.once(sig, () => { release(); process.exit(130); });
  const waited = (Date.now() - t0) / 1000;
  if (waited > 5) say(`GPU free after ${dur(waited)} — ${what} starts`);
}

// ---- CLI ----
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (argv[0] === "status") {
    const st = gpuStatus();
    console.log(st.holder ? `held by: ${st.holder.what} (pid ${st.holder.pid}, since ${st.holder.since})` : "lock: free");
    if (st.stale) console.log(`stale lock: ${st.stale.what} (pid ${st.stale.pid} is gone)`);
    console.log(st.jobs.length ? `GPU processes: ${st.jobs.join("; ")}` : "GPU processes: none");
  } else if (argv[0] === "run") {
    const dd = argv.indexOf("--");
    const wi = argv.indexOf("--what");
    const what = wi > 0 && wi < dd ? argv[wi + 1] : "job";
    const cmd = dd >= 0 ? argv.slice(dd + 1) : [];
    if (!cmd.length) { console.error("usage: gpu-guard.mjs run --what <label> -- <cmd> [args…]"); process.exit(1); }
    await acquireGpu(what);
    // Windows (H2-E033 2026-11-11): `npx`, `npm`, `hyperframes` are .cmd shims — spawnSync without a shell cannot start them
    // (ENOENT / EINVAL). Run through the shell there, each argument quoted (paths with spaces).
    const win = process.platform === "win32";
    const q = (a) => (/[\s"&|<>^()]/.test(a) ? `"${String(a).replace(/"/g, '\\"')}"` : a);
    const r = win
      ? spawnSync([cmd[0], ...cmd.slice(1)].map(q).join(" "), { stdio: "inherit", shell: true })
      : spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit" });
    if (r.error) console.error(`gpu-guard run: ${r.error.message}`);
    release();
    process.exit(r.status ?? 1);
  } else {
    console.error("usage: gpu-guard.mjs status | run --what <label> -- <cmd> [args…]");
    process.exit(1);
  }
}
