// Home side of the rented render PC (2026-11-19). Connection over Tailscale + SSH with the key ~/.ssh/sbp_render_ed25519
// (setup-render-pc.ps1 on the rented PC trusts only that key). Settings in remote-render/render-pc.json.
//
//   node pipeline/remote/render-pc.mjs set <tailscale-ip> <user>   remember the PC (a blank PC each rental: run again)
//   node pipeline/remote/render-pc.mjs test                        log in, show user / GPU / CPU / RAM / free disk
//   node pipeline/remote/render-pc.mjs run "<powershell command>"  run one command there
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, parseArgs } from "../lib/common.mjs";

const args = parseArgs();
const CONF = path.join(ROOT, "remote-render", "render-pc.json");
const KEY = path.join(os.homedir(), ".ssh", "sbp_render_ed25519");
const stop = (m) => { console.error(`STOP: ${m}`); process.exit(1); };

export function sshArgs(c) {
  return ["-i", KEY, "-o", "BatchMode=yes", "-o", "ConnectTimeout=15", "-o", "StrictHostKeyChecking=accept-new", "-o", "ServerAliveInterval=30", `${c.user}@${c.host}`];
}
export function readConf() {
  if (!fs.existsSync(CONF)) stop(`no ${path.relative(ROOT, CONF)} — run: node pipeline/remote/render-pc.mjs set <tailscale-ip> <user>`);
  return JSON.parse(fs.readFileSync(CONF, "utf8"));
}
export function remote(c, command, opts = {}) {
  return spawnSync("ssh", [...sshArgs(c), command], { encoding: "utf8", stdio: opts.inherit ? "inherit" : "pipe", maxBuffer: 1 << 26 });
}

const cmd = args._[0];
if (cmd === "set") {
  const [host, user] = args._.slice(1);
  if (!host || !user) stop("set <tailscale-ip> <user>");
  // a blank PC each rental has new host keys: forget the old ones for this address
  spawnSync("ssh-keygen", ["-R", host], { stdio: "ignore" });
  fs.mkdirSync(path.dirname(CONF), { recursive: true });
  fs.writeFileSync(CONF, JSON.stringify({ host, user, set: new Date().toISOString() }, null, 2));
  console.log(`render PC = ${user}@${host}`);
} else if (cmd === "test") {
  const c = readConf();
  const ps = [
    "'user: ' + (whoami)",
    "'session: ' + [Diagnostics.Process]::GetCurrentProcess().SessionId",
    "'GPU: ' + (nvidia-smi --query-gpu=name,driver_version,memory.total,utilization.gpu --format=csv,noheader)",
    "$p = Get-CimInstance Win32_Processor | Select-Object -First 1; 'CPU: ' + $p.Name.Trim() + ' | ' + $p.NumberOfLogicalProcessors + ' threads'",
    "'RAM GB: ' + [math]::Round((Get-CimInstance Win32_OperatingSystem).TotalVisibleMemorySize / 1MB)",
    "Get-PSDrive -PSProvider FileSystem | Where-Object Free | ForEach-Object { 'disk ' + $_.Name + ': ' + [math]::Round($_.Free / 1GB) + ' GB free' }",
  ].join("; ");
  const t = Date.now();
  const r = remote(c, ps);
  if (r.status !== 0) stop(`ssh ${c.user}@${c.host} failed (${r.status}): ${(r.stderr || "").trim()}\n  Is Tailscale on at home and on the PC? (tailscale status)`);
  console.log(`connected to ${c.user}@${c.host} in ${((Date.now() - t) / 1000).toFixed(1)} s\n${r.stdout.trim()}`);
} else if (cmd === "run") {
  const r = remote(readConf(), args._.slice(1).join(" "), { inherit: true });
  process.exit(r.status ?? 1);
} else if (cmd) stop(`unknown command ${cmd} (set | test | run)`);
else console.log("node pipeline/remote/render-pc.mjs set <ip> <user> | test | run \"<command>\"");
