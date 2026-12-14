#!/usr/bin/env node
// W7 loader test: a city layout (city-layout.mjs) drawn by the H3 engine (channel/h3/engine/city.js + items.js).
//   node pipeline/atlas/city-view.mjs BEL_downtown            → channel/atlas/build/city/BEL_downtown.png (the test sheet)
//   node pipeline/atlas/city-view.mjs BEL_downtown --serve    → orbit view in a browser (http://127.0.0.1:4322/…)
//   … --dump    also print the page's info line (timings, tiles, colliders, anchors, item checks)
import {current, assetFile, modelIds} from './current/catalogue.mjs';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ROOT } from './lib.mjs';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const name = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--port') || 'BEL_downtown', serve = args.includes('--serve');
if (!current().resolve(name)) { console.error(`no layout ${name} — run: node pipeline/atlas/downtown-build.mjs`); process.exit(1); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.webp': 'image/webp' };
const OK = ['channel/atlas/kit', 'channel/atlas/ground', 'channel/atlas/vendor', 'channel/h3'].map((p) => path.join(ROOT, p));
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/channel/atlas/kit/models/index.json') {
    res.writeHead(200, {'content-type':'application/json','cache-control':'no-store'});
    res.end(JSON.stringify(modelIds()));
    return;
  }
  const asset = urlPath.startsWith('/channel/atlas/build/') && assetFile(urlPath,current());
  const file = asset || path.normalize(path.join(ROOT,urlPath));
  if ((!asset && !OK.some((d) => file.startsWith(d + path.sep))) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(serve ? Number(opt('--port', 4322)) : 0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/channel/h3/viewer/city.html?layout=${name}${process.env.HIDE ? `&hide=${encodeURIComponent(process.env.HIDE)}` : ''}`;   // HIDE=<regex>: debug, hide meshes by name
if (serve) console.log(`H3 city view: ${url}   (Ctrl+C to stop)`);
else {
  const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
  const outDir = path.join(ROOT, 'channel/atlas/build/city'); fs.mkdirSync(outDir, { recursive: true });
  const png = path.join(outDir, `${name}.png`);
  const flags = ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader', '--window-size=2400,6200', '--virtual-time-budget=240000'];
  try {
    await promisify(execFile)(CHROME, [...flags, `--screenshot=${png}`, url + '&sheet=1'], { timeout: 420000 });
    if (args.includes('--dump')) {
      const { stdout } = await promisify(execFile)(CHROME, [...flags, '--dump-dom', url + '&sheet=1'], { timeout: 420000, maxBuffer: 1 << 28 });
      const m = stdout.match(/<div id="sub">([^<]*)<\/div>/), e = stdout.match(/<div id="err"[^>]*>([^<]*)<\/div>/);
      console.log(m ? m[1].replace(/&quot;/g, '"') : '(no info)'); if (e && e[1]) console.log('ERROR: ' + e[1]);
    }
    console.log(png);
  } catch (e) { console.error(`city view failed: ${e.message.split('\n')[0]}`); process.exitCode = 1; }
  server.close();
}
