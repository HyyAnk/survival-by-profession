#!/usr/bin/env node
// Headless stills + frame cost of the "Xem Thế Giới" viewer (docs/world-ground.md "Viewer" / "Painted look").
//   node pipeline/atlas/world-shot.mjs --port 4325 --layout BEL_oldharbor_w5 --shots shots.json --out <dir> [--q look=flat] [--tag after]
// shots.json: [{ "name": "park", "cam": [x, y, z, tx, ty, tz], "mode": "fly" | "walk", "hour": 12 }]
// Needs a running world-view server (node pipeline/atlas/world-view.mjs --port N). Drives Chrome over the DevTools
// protocol: one page per shot, waits for window.__world, lets the city build its near tiles, then saves <out>/<tag>_<name>.png
// and times renderFrame on the GPU (gl.finish after each frame) → <out>/<tag>_timing.json (ms per frame, median of 60).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const PORT = Number(opt('--port', 4324)), LAYOUT = opt('--layout', 'BEL_oldharbor_w5'), OUT = path.resolve(opt('--out', '.')), TAG = opt('--tag', 'shot');
const EXTRA = opt('--q', ''), SHOTS = JSON.parse(fs.readFileSync(opt('--shots'), 'utf8')), W = Number(opt('--w', 1600)), H = Number(opt('--h', 900));
fs.mkdirSync(OUT, { recursive: true });
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'sbp-shot-'));
const dbg = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${dbg}`, `--user-data-dir=${prof}`, '--hide-scrollbars', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json(); const p = l.find((t) => t.type === 'page'); if (p) return p; } catch {} await sleep(250); }
  throw new Error('chrome did not start');
}
function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl); let id = 0; const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { const [ok, ko] = wait.get(d.id); wait.delete(d.id); d.error ? ko(new Error(d.error.message)) : ok(d.result); } };
  const open = new Promise((r) => (ws.onopen = r));
  return { open, send: (method, params = {}) => new Promise((ok, ko) => { const i = ++id; wait.set(i, [ok, ko]); ws.send(JSON.stringify({ id: i, method, params })); }), close: () => ws.close() };
}
const evalJs = async (c, expr) => { const r = await c.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };

const timing = {};
try {
  const t = await target(); const c = cdp(t.webSocketDebuggerUrl); await c.open;
  await c.send('Page.enable'); await c.send('Runtime.enable');
  await c.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  for (const s of SHOTS) {
    const u = `http://127.0.0.1:${PORT}/channel/h3/viewer/world.html?layout=${LAYOUT}&mode=${s.mode || 'fly'}&cam=${s.cam.join(',')}&hour=${s.hour ?? 12}&weather=${s.weather || 'clear'}&live=0${EXTRA ? '&' + EXTRA : ''}`;
    await c.send('Page.navigate', { url: u });
    let ok = false;
    for (let i = 0; i < 240; i++) { await sleep(500); try { ok = await evalJs(c, '!!window.__world'); } catch {} if (ok) break; const err = await evalJs(c, 'document.getElementById("err")?.textContent || ""').catch(() => ''); if (err) throw new Error(err); }
    if (!ok) throw new Error(`timeout loading ${s.name}`);
    await sleep(Number(s.settle ?? 2500));   // near tiles build on the first frames
    // frame cost: 60 frames of renderFrame, each closed by gl.finish (the GPU work counted)
    const ms = await evalJs(c, `(async () => { const W = window.__world, gl = W.renderer?.getContext?.(); if (!W.renderFrame) return null;
      const run = async (n) => { const out = []; for (let i = 0; i < n; i++) { const a = performance.now(); W.renderFrame(a); gl?.finish(); out.push(performance.now() - a); await new Promise((r) => setTimeout(r, 0)); } return out.sort((x, y) => x - y); };
      await run(40);   // warm-up: the near tiles build their level, shaders compile
      const A = await run(120), B = await run(120), pick = A[A.length >> 1] <= B[B.length >> 1] ? A : B;   // two passes, the steadier one
      return { median: +pick[pick.length >> 1].toFixed(2), p90: +pick[Math.floor(pick.length * 0.9)].toFixed(2) }; })()`);
    await sleep(300);
    await evalJs(c, 'for (const id of ["mini", "minimap", "hud"]) { const e = document.getElementById(id); if (e) e.style.visibility = "hidden"; } document.querySelectorAll("#view > :not(canvas)").forEach((e) => (e.style.visibility = "hidden")); 1');
    const r = await evalJs(c, 'JSON.stringify((() => { const b = document.querySelector("#view canvas").getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; })())');
    const shot = await c.send('Page.captureScreenshot', { format: 'png', clip: { ...JSON.parse(r), scale: 1 } });   // the 3-D view only (no panel)
    const f = path.join(OUT, `${TAG}_${s.name}.png`); fs.writeFileSync(f, Buffer.from(shot.data, 'base64'));
    const info = await evalJs(c, 'JSON.stringify({ paint: window.__world.city.paint?.stats?.() || null, tris: window.__world.renderer?.info?.render?.triangles })').catch(() => null);
    timing[s.name] = { ms, ...(info ? JSON.parse(info) : {}) };
    console.log(`${f}  ${ms ? `${ms.median} ms (p90 ${ms.p90})` : ''}`);
  }
  fs.writeFileSync(path.join(OUT, `${TAG}_timing.json`), JSON.stringify(timing, null, 1));
  c.close();
} catch (e) { console.error('world-shot failed:', e.message); process.exitCode = 1; }
finally { chrome.kill(); await sleep(300); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }
