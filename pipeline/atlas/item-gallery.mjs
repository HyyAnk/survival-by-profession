#!/usr/bin/env node
// "Kho 3D" — the review dashboard of every item model (City Kit v2, docs/item-models.md): a grid of all 57 catalog entries
// with live 3-D thumbnails, an orbit viewer with variants / states / joints / LOD / anchors, the catalog facts, and the
// owner's review buttons. Updates by itself while agents build (polls the models folder).
//   node pipeline/atlas/item-gallery.mjs [--port 4321] [--open]        (or "Mo Kho 3D.bat")
// Model review writes: a model's meta.status (approved / changes) and channel/atlas/kit/review_notes.json (the notes agents read).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { ROOT } from './lib.mjs';
import { venueRoutes } from './venue-gallery/routes.mjs';

const args = process.argv.slice(2), PORT = Number(args[args.indexOf('--port') + 1]) || 4321;
const KIT = path.join(ROOT, 'channel', 'atlas', 'kit'), MODELS = path.join(KIT, 'models'), NOTES = path.join(KIT, 'review_notes.json');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
const SERVE = [KIT, path.join(ROOT, 'channel/atlas/ground'), path.join(ROOT, 'channel/atlas/vendor'), path.join(ROOT, 'channel/h3/textures'), path.join(ROOT, 'channel/h3/models'), path.join(ROOT, 'channel', 'h3', 'vendor'), path.join(ROOT, 'channel', 'h3', 'engine')];
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const ID = /^[a-z0-9_]+$/;

function state() {
  const catalog = readJson(path.join(KIT, 'items.json'), { models: [] }).models, wanted = readJson(path.join(KIT, 'wanted.json'), { models: [] }).models;
  const models = {};
  for (const f of fs.existsSync(MODELS) ? fs.readdirSync(MODELS).filter((x) => x.endsWith('.mjs')) : []) {
    const id = f.slice(0, -4), file = path.join(MODELS, f), src = fs.readFileSync(file, 'utf8'), png = path.join(KIT, 'preview', `${id}.png`);
    models[id] = {
      status: (src.match(/\bstatus:\s*['"](\w+)['"]/) || [])[1] || '?', author: (src.match(/\bauthor:\s*['"]([^'"]+)['"]/) || [])[1] || '',
      group: (src.match(/\bgroup:\s*['"](\w+)['"]/) || [])[1] || '', mtime: Math.round(fs.statSync(file).mtimeMs),
      sheet: fs.existsSync(png) ? Math.round(fs.statSync(png).mtimeMs) : 0,
    };
  }
  return { catalog, city: wanted.map((w) => w.id), models, notes: readJson(NOTES, {}) };
}

function setStatus(id, status) {
  const file = path.join(MODELS, `${id}.mjs`), src = fs.readFileSync(file, 'utf8');
  if (!/\bstatus:\s*['"]\w+['"]/.test(src)) throw new Error('no status in meta');
  fs.writeFileSync(file, src.replace(/\bstatus:\s*['"]\w+['"]/, `status: '${status}'`));
}
const body = (req) => new Promise((ok) => { let s = ''; req.on('data', (c) => { s += c; if (s.length > 1e5) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { ok({}); } }); });
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': TYPES['.json'], 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const run = (script, id, timeout) => new Promise((ok) => execFile(process.execPath, [path.join(ROOT, 'pipeline', 'atlas', script), id], { cwd: ROOT, timeout, maxBuffer: 4e6 }, (e, out, err) => ok(((out || '') + (err || '')).trim() || (e ? e.message : ''))));

const serveVenues = venueRoutes(ROOT, {body,json});
const server = http.createServer(async (req, res) => {
  try {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    if (url === '/venues' || url === '/venues/' || url === '/venues/pilot') {
      res.writeHead(302, { Location:'/channel/atlas/kit/venues/index.html' + (url==='/venues/pilot'?'#pilot':'') });
      return res.end();
    }
    if (url === '/api/venues' || url.startsWith('/api/venues/')) return await serveVenues(req,res,url);
    if (url === '/channel/atlas/kit/models/index.json')
      return json(res,200,fs.readdirSync(MODELS).filter(f=>f.endsWith('.mjs')).map(f=>f.slice(0,-4)));
    if (url === '/') { res.writeHead(302, { Location: '/channel/atlas/kit/gallery.html' }); return res.end(); }
    if (url === '/api/state') return json(res, 200, state());
    if (req.method === 'POST' && url.startsWith('/api/')) {
      const b = await body(req), id = String(b.id || '');
      if (!ID.test(id) || !fs.existsSync(path.join(MODELS, `${id}.mjs`))) return json(res, 400, { error: 'unknown model ' + id });
      if (url === '/api/review') {   // the owner's verdict: approved, or back to the agent with a note
        const verdict = b.verdict === 'approved' ? 'approved' : 'changes', note = String(b.note || '').slice(0, 4000);
        if (verdict === 'changes' && !note.trim()) return json(res, 400, { error: 'a note is needed to send it back' });
        setStatus(id, verdict);
        const notes = readJson(NOTES, {}); (notes[id] ||= []).push({ at: new Date().toISOString(), verdict, note, done: false });
        fs.writeFileSync(NOTES, JSON.stringify(notes, null, 2));
        return json(res, 200, { ok: true, status: verdict });
      }
      if (url === '/api/check') return json(res, 200, { out: await run('model-check.mjs', id, 120000) });
      if (url === '/api/sheet') return json(res, 200, { out: await run('model-preview.mjs', id, 240000) });
      return json(res, 404, { error: 'no such api' });
    }
    const file = path.resolve(ROOT, '.' + url);
    if (!SERVE.some((d) => file.startsWith(d + path.sep)) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { json(res, 500, { error: e.message }); }
});
server.listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}/`;
  console.log(`[KHO 3D] ${url}`);
  if (args.includes('--open')) spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
});
