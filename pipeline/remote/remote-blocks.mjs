// Render the missing blocks of the block render cache on the rented PC (2026-11-19, `render-chunks.mjs … render --remote`).
// The home PC writes the block compositions (as a local block render would), zips the built project WITHOUT its sound
// (blocks are picture only), sends it with job.json + remote-job.ps1, starts the job as an Interactive scheduled task in the
// owner's Remote Desktop session (session 0 = SSH hangs with many Chrome workers), and pulls every finished block back while
// the next one renders. Each block is checked (frame count) and stored in the cache exactly like a local one; joining, sound
// and checks stay in render-chunks.mjs at home.
import { renderWorkers } from "../lib/render-workers.mjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { ROOT, log } from "../lib/common.mjs";

const KEY = path.join(os.homedir(), ".ssh", "sbp_render_ed25519");
const SKIP = new Set(["assets/audio", "assets/bgm", "assets/sfx", "renders", "node_modules"]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function conf() {
  const f = path.join(ROOT, "remote-render", "render-pc.json");
  if (!fs.existsSync(f)) throw new Error("no remote-render/render-pc.json — node pipeline/remote/render-pc.mjs set <ip> <user>");
  return JSON.parse(fs.readFileSync(f, "utf8"));
}
const base = (c) => ["-i", KEY, "-o", "BatchMode=yes", "-o", "ConnectTimeout=15", "-o", "StrictHostKeyChecking=accept-new", "-o", "ServerAliveInterval=30"];
function ssh(c, command) {
  const r = spawnSync("ssh", [...base(c), `${c.user}@${c.host}`, command], { encoding: "utf8", maxBuffer: 1 << 26, timeout: 120000 });
  return { ok: r.status === 0, out: (r.stdout || "").replace(/\r/g, ""), err: (r.stderr || "").trim() };
}
function scpTo(c, local, remote) {
  const r = spawnSync("scp", ["-q", ...base(c), local, `${c.user}@${c.host}:${remote}`], { stdio: "inherit" });
  if (r.status !== 0) throw new Error(`scp ${path.basename(local)} → render PC failed`);
}
const scpFrom = (c, remote, local) =>
  new Promise((res) => spawn("scp", ["-q", ...base(c), `${c.user}@${c.host}:${remote}`, local], { stdio: "ignore" }).on("exit", (code) => res(code === 0)));

/** files of the built project a picture-only render needs, relative to SRC */
function projectFiles(SRC) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(path.join(SRC, d), { withFileTypes: true })) {
      const r = d ? `${d}/${e.name}` : e.name;
      if (SKIP.has(r)) continue;
      if (e.isDirectory()) walk(r);
      else if (!/^_(patch)_/.test(e.name)) out.push(r);
    }
  };
  walk("");
  return out;
}

/**
 * blocks: [{ i, name, hash, f0, f1, sig }] whose compositions `name` already exist in SRC.
 * store(b, file) moves a checked block file into the cache. Returns when every block is stored; throws on a failure.
 */
export async function renderBlocksRemote({ EP, SRC, blocks, fps, quality, gpu, workers: requestedWorkers, hf, nframes, store, dlDir }) {
  const workers = renderWorkers(requestedWorkers);
  const c = conf();
  const t0 = Date.now();
  const who = ssh(c, "(query user 2>&1) -join [char]10; '##ok'"); // query user exits 1 even when it lists sessions
  if (!who.ok) throw new Error(`render PC ${c.user}@${c.host} unreachable (${who.err}) — Tailscale on at home and there? rental still running?`);
  if (!/\bActive\b/.test(who.out)) throw new Error("nobody is logged in to the render PC's Remote Desktop — log in (close the window with X, never Sign out), then run again");

  const tmp = fs.mkdtempSync(path.join(dlDir || os.tmpdir(), "_remote_")); // downloads land next to the cache (rename = same drive)
  const JOB = `C:/sbp/jobs/${EP}`;
  const job = {
    episode: EP, workers, quality, gpu, hf, node: process.version,
    blocks: blocks.map((b) => ({ name: b.name, file: `${b.hash}.mp4`, frames: b.f1 - b.f0 })),
  };
  // the same job already there (a home run that stopped while the PC kept rendering): attach to it, do not restart
  const there = ssh(c, `if (Test-Path '${JOB}/job.json') { Get-Content '${JOB}/job.json' -Raw }; '##' + (Get-ScheduledTask sbp-job -ErrorAction SilentlyContinue).State`);
  let attach = false;
  try {
    const old = JSON.parse(there.out.split("##")[0]);
    const st = there.out.split("##").pop().trim();
    attach = JSON.stringify(old.blocks) === JSON.stringify(job.blocks) && old.workers === workers && (st === "Running" || st === "Ready");
  } catch { /* no job there */ }
  if (attach) log("remote: the same job is already on the render PC — attaching to it (finished blocks are just pulled back)");
  else await sendAndStart();

  async function sendAndStart() {
  // 1. pack the project (no sound) and send it
  const list = path.join(tmp, "files.txt"), zip = path.join(tmp, "project.zip");
  fs.writeFileSync(list, projectFiles(SRC).join("\n") + "\n");
  const z = spawnSync(path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe"), ["-a", "-c", "-f", zip, "-C", SRC, "-T", list], { stdio: "inherit" });
  if (z.status !== 0) throw new Error("tar (zip) failed");
  const mb = fs.statSync(zip).size / 1e6;
  fs.writeFileSync(path.join(tmp, "job.json"), JSON.stringify(job, null, 2));
  const prep = ssh(c, `Get-ScheduledTask sbp-job -ErrorAction SilentlyContinue | Stop-ScheduledTask; if (Test-Path '${JOB}') { Remove-Item '${JOB}' -Recurse -Force }; New-Item -ItemType Directory -Force '${JOB}' | Out-Null; 'ok'`);
  if (!prep.ok) throw new Error(`cannot prepare ${JOB}: ${prep.err}`);
  log(`remote: sending the project without sound (${mb.toFixed(0)} MB) ...`);
  const ts = Date.now();
  scpTo(c, zip, `${JOB}/project.zip`);
  scpTo(c, path.join(tmp, "job.json"), `${JOB}/job.json`);
  scpTo(c, path.join(ROOT, "pipeline", "remote", "remote-job.ps1"), `${JOB}/remote-job.ps1`);
  log(`remote: sent in ${((Date.now() - ts) / 1000).toFixed(0)} s (${((mb * 8) / ((Date.now() - ts) / 1000)).toFixed(1)} Mbit/s)`);

  // 2. start the job inside the Remote Desktop session
  const win = JOB.replace(/\//g, "\\");
  const start = ssh(c, [
    `$a = New-ScheduledTaskAction -Execute powershell.exe -Argument '-NoProfile -ExecutionPolicy Bypass -File ${win}\\remote-job.ps1 -Job ${win}' -WorkingDirectory '${win}'`,
    `$p = New-ScheduledTaskPrincipal -UserId '${c.user}' -LogonType Interactive -RunLevel Highest`,
    `$s = New-ScheduledTaskSettingsSet -ExecutionTimeLimit (New-TimeSpan -Hours 12) -AllowStartIfOnBatteries`,
    "Register-ScheduledTask -TaskName sbp-job -Action $a -Principal $p -Settings $s -Force | Out-Null",
    "Start-ScheduledTask sbp-job; 'started'",
  ].join("; "));
  if (!start.ok || !/started/.test(start.out)) throw new Error(`cannot start the job: ${start.err || start.out}`);
  log(`remote: ${blocks.length} block(s), ${workers} workers, rendering in the Remote Desktop session`);
  fs.rmSync(zip, { force: true });
  }

  // 3. poll progress.txt, pull finished blocks (2 downloads at a time) while the rest render
  const byFile = new Map(blocks.map((b) => [`${b.hash}.mp4`, b]));
  const seen = new Set(), stored = new Set(), active = new Set(), queue = [];
  const totalFrames = blocks.reduce((a, b) => a + b.f1 - b.f0, 0);
  let doneFrames = 0, lastReport = 0, failure = null, misses = 0;
  const pull = async (file) => {
    const b = byFile.get(file), local = path.join(tmp, file);
    for (let k = 1; k <= 3; k++) {
      if (await scpFrom(c, `${JOB}/out/${file}`, local)) {
        const n = nframes(local);
        if (n === b.f1 - b.f0) { store(b, local); stored.add(file); log(`remote: block ${b.i + 1} back (${n} frames, ${stored.size}/${blocks.length})`); return; }
        log(`remote: block ${b.i + 1} came back with ${n} frames, expected ${b.f1 - b.f0} — retry ${k}`);
      }
      await sleep(5000);
    }
    failure = `block ${b.i + 1} (${file}) could not be brought back`;
  };
  for (;;) {
    const r = ssh(c, `if (Test-Path '${JOB}/progress.txt') { Get-Content '${JOB}/progress.txt' }; '##' + (Get-ScheduledTask sbp-job).State`);
    if (!r.ok) { if (++misses >= 6) throw new Error(`render PC unreachable for 3 min (${r.err})`); await sleep(30000); continue; }
    misses = 0;
    const lines = r.out.split("\n").map((l) => l.trim()).filter(Boolean);
    for (const l of lines) {
      if (seen.has(l)) continue;
      seen.add(l);
      const m = l.match(/^DONE (\S+) (\d+) ([\d.,]+)/);
      if (m) { doneFrames += Number(m[2]); queue.push(m[1]); log(`remote: rendered ${m[1].slice(0, 8)}… (${m[2]} frames in ${m[3]} s)`); }
      if (/^FAIL/.test(l)) failure = `render PC: ${l}`;
    }
    while (queue.length && active.size < 2) { const f = queue.shift(); const p = pull(f).finally(() => active.delete(p)); active.add(p); }
    if (failure) break;
    const state = (lines.find((l) => l.startsWith("##")) || "").slice(2);
    if (stored.size === blocks.length) break;
    if (state === "Ready" && !lines.includes("ALL DONE") && !queue.length && !active.size && stored.size < blocks.length) { failure = "the job stopped before ALL DONE (see progress.txt there)"; break; }
    if (Date.now() - lastReport > 600000) { // owner: progress in % every ~10 min
      lastReport = Date.now();
      const pct = (100 * doneFrames) / totalFrames, min = (Date.now() - t0) / 60000;
      log(`remote: ${pct.toFixed(0)} % rendered, ${stored.size}/${blocks.length} back, ${min.toFixed(0)} min${pct > 3 ? `, ETA ~${((min * (100 - pct)) / pct).toFixed(0)} min` : ""}`);
    }
    await sleep(15000);
  }
  await Promise.all([...active]);
  if (failure) throw new Error(failure);
  ssh(c, `Remove-Item '${JOB}/out/*.mp4' -Force -ErrorAction SilentlyContinue`);
  fs.rmSync(tmp, { recursive: true, force: true });
  log(`remote: ${blocks.length} block(s) rendered and back in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}
