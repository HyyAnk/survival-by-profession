#!/usr/bin/env node
// City Kit preview sheet (the picture every model is judged by): near view, a street of the samples, the 3 LODs,
// the 6 city themes — drawn with the H3 engine's own toon + ink look.
//   node pipeline/atlas/model-preview.mjs <id> [--city BEL] [--sample 2]   → channel/atlas/kit/preview/<id>.png (--sample: another sample as the hero)
//   node pipeline/atlas/model-preview.mjs --street [--city BEL] [--seed 1]  → preview/street_<CITY>.png: a whole street of every model
//   node pipeline/atlas/model-preview.mjs --serve [--port 4319]  → keep the page open for orbiting in a browser
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ROOT } from './lib.mjs';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const serve = args.includes('--serve'), street = args.includes('--street'), city = opt('--city', 'BEL'), seed = opt('--seed', '1'), sample = opt('--sample', '0'), damage = opt('--damage', ''), id = args.find((a, i) => !a.startsWith('--') && !['--city', '--port', '--seed', '--sample', '--damage'].includes(args[i - 1]));
const ITEM_IDS = new Set(fs.existsSync(path.join(ROOT, 'channel', 'atlas', 'kit', 'items.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'channel', 'atlas', 'kit', 'items.json'), 'utf8')).models.map((m) => m.id) : []);   // item sheets are taller
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]), file = path.normalize(path.join(ROOT, rel));
  const ok = (file.startsWith(path.join(ROOT, 'channel', 'atlas', 'kit')) || file.startsWith(path.join(ROOT, 'channel', 'h3', 'vendor')) || file.startsWith(path.join(ROOT, 'channel', 'h3', 'engine'))) && fs.existsSync(file) && fs.statSync(file).isFile();
  if (!ok) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(serve ? Number(opt('--port', 4319)) : 0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/channel/atlas/kit/preview.html`;

if (serve) { console.log(`City Kit preview: ${base}?id=<model>&city=BEL   (Ctrl+C to stop)`); }
else {
  if (!street && (!id || !fs.existsSync(path.join(ROOT, 'channel', 'atlas', 'kit', 'models', `${id}.mjs`)))) { console.error('usage: model-preview.mjs <id> [--city BEL] — no such model'); process.exit(1); }
  const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
  if (!CHROME) { console.error('Chrome / Edge not found'); process.exit(1); }
  const outDir = path.join(ROOT, 'channel', 'atlas', 'kit', 'preview'); fs.mkdirSync(outDir, { recursive: true });
  const png = street ? path.join(outDir, `street_${city}${seed === '1' ? '' : '_' + seed}${damage ? '_dmg_' + damage : ''}.png`) : path.join(outDir, `${id}${sample === '0' ? '' : '_s' + sample}${city === 'BEL' ? '' : '_' + city}${damage ? '_dmg_' + damage : ''}.png`);
  const dmgQ = damage ? `&damage=${damage}` : '';
  const url = street ? `${base.replace('preview.html', 'street.html')}?city=${city}&seed=${seed}${dmgQ}` : `${base}?id=${id}&city=${city}&sample=${sample}${dmgQ}`;
  try {
    await promisify(execFile)(CHROME, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader',
      `--window-size=2400,${street ? 2340 : ITEM_IDS.has(id) ? 5600 : /^bridge/.test(id) ? 9800 : damage === 'all' ? 3700 : 3140}`, `--virtual-time-budget=${/^bridge/.test(id) ? 300000 : 90000}`, `--screenshot=${png}`, url], { timeout: /^bridge/.test(id) ? 600000 : 180000 });
    if (fs.statSync(png).size < 300000) { console.error(`preview is blank — the page threw an error; open it to see why: node pipeline/atlas/model-preview.mjs --serve → ${url}`); process.exitCode = 1; }
    else console.log(png);
  } catch (e) { console.error(`preview failed: ${e.message.split('\n')[0]}`); process.exitCode = 1; }
  server.close();
}
