#!/usr/bin/env node
// "Xem Thế Giới" — walk / fly through a city layout with the H3 engine and pin review notes (docs/world-ground.md "Viewer").
//   node pipeline/atlas/world-view.mjs [--port 4324] [--open]     → http://127.0.0.1:4324/   (Mo The Gioi.bat)
//   node pipeline/atlas/world-view.mjs --pins [layout] [--all]    → the review pins as text (open ones; --all = fixed too)
// Pins live in channel/atlas/review/<layout>.json (+ <layout>/<id>.jpg, the view when the pin was set). Local only:
// the server listens on 127.0.0.1 and writes nothing but those review files.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { exec } from 'node:child_process';
import { ROOT } from './lib.mjs';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const LAYOUTS = path.join(ROOT, 'channel/atlas/build/layout'), REVIEW = path.join(ROOT, 'channel/atlas/review');
const PORT = Number(opt('--port', 4324));
const safeName = (n) => /^[A-Za-z0-9_-]{1,64}$/.test(n || '') ? n : null;
const pinFile = (name) => path.join(REVIEW, `${name}.json`);
const readPins = (name) => { try { return JSON.parse(fs.readFileSync(pinFile(name), 'utf8')); } catch { return { layout: name, pins: [] }; } };
const writePins = (name, doc) => { fs.mkdirSync(REVIEW, { recursive: true }); fs.writeFileSync(pinFile(name), JSON.stringify(doc, null, 1)); };
const layoutNames = () => fs.readdirSync(LAYOUTS).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();

// ---------- --pins: a text list for agents ----------
if (args.includes('--pins')) {
  const one = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--port');
  const all = args.includes('--all');
  const names = one ? [one] : (fs.existsSync(REVIEW) ? fs.readdirSync(REVIEW).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : []);
  let n = 0;
  for (const name of names) {
    const pins = readPins(name).pins.filter((p) => all || p.status !== 'fixed');
    for (const p of pins) {
      n++;
      console.log(`${name} ${p.id} [${p.status}] at ${p.at.map((v) => v.toFixed(1)).join(', ')}${p.road ? ` · road ${p.road}` : ''}${p.lot ? ` · lot ${p.lot}` : ''}${p.layer ? ` · mesh ${p.layer}` : ''} · ${p.hour ?? 12}h ${p.weather || 'clear'}`);
      console.log(`   "${p.note}"${p.fix_note ? `  — fix: ${p.fix_note}` : ''}`);
      if (p.thumb) console.log(`   view: ${path.join(REVIEW, p.thumb)}`);
      console.log(`   open: http://127.0.0.1:${PORT}/channel/h3/viewer/world.html?layout=${name}&pin=${p.id}`);
    }
  }
  if (!n) console.log(all ? 'no pins' : 'no open pins');
  process.exit(0);
}

// ---------- the server ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.webp': 'image/webp', '.ktx2': 'image/ktx2', '.hdr': 'application/octet-stream', '.css': 'text/css' };
const OK = ['channel/atlas/kit', 'channel/atlas/build/layout', 'channel/atlas/ground', 'channel/atlas/vendor', 'channel/atlas/review', 'channel/h3'].map((p) => path.join(ROOT, p));
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
const readBody = (req) => new Promise((ok, bad) => { let s = ''; req.on('data', (c) => { s += c; if (s.length > 8e6) { bad(new Error('too big')); req.destroy(); } }); req.on('end', () => ok(s)); });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), p = decodeURIComponent(url.pathname);
  try {
    if (p === '/' || p === '/index.html') { res.writeHead(302, { location: '/channel/h3/viewer/world.html' }); res.end(); return; }
    if (p === '/api/layouts') {
      return send(res, 200, layoutNames().map((name) => {
        const st = fs.statSync(path.join(LAYOUTS, `${name}.json`));
        const open = readPins(name).pins.filter((q) => q.status !== 'fixed').length;
        return { name, mb: +(st.size / 1e6).toFixed(1), made: st.mtime.toISOString(), open_pins: open };
      }));
    }
    const m = p.match(/^\/api\/pins\/([^/]+)$/);
    if (m) {
      const name = safeName(m[1]); if (!name || !layoutNames().includes(name)) return send(res, 404, { error: 'no layout' });
      if (req.method === 'GET') return send(res, 200, readPins(name));
      if (req.method !== 'POST') return send(res, 405, { error: 'GET or POST' });
      const body = JSON.parse(await readBody(req) || '{}'), doc = readPins(name);
      if (body.action === 'add') {
        const pin = body.pin || {};
        const next = 1 + doc.pins.reduce((mx, q) => Math.max(mx, Number(String(q.id).slice(1)) || 0), 0);
        const id = `p${String(next).padStart(3, '0')}`;
        const clean = {
          id, status: 'open', note: String(pin.note || '').slice(0, 2000), made: new Date().toISOString(),
          at: (pin.at || [0, 0, 0]).slice(0, 3).map(Number), cam: pin.cam || null, mode: pin.mode || 'fly',
          hour: pin.hour ?? 12, weather: pin.weather || 'clear', road: pin.road || null, lot: pin.lot || null, layer: pin.layer || null,
        };
        if (typeof pin.thumb === 'string' && pin.thumb.startsWith('data:image/jpeg;base64,')) {
          const dir = path.join(REVIEW, name); fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, `${id}.jpg`), Buffer.from(pin.thumb.split(',')[1], 'base64'));
          clean.thumb = `${name}/${id}.jpg`;
        }
        doc.pins.push(clean); writePins(name, doc);
        console.log(`pin ${name} ${id}: ${clean.note}`);
        return send(res, 200, clean);
      }
      const pin = doc.pins.find((q) => q.id === body.id); if (!pin) return send(res, 404, { error: 'no pin' });
      if (body.action === 'update') {
        if (body.status === 'open' || body.status === 'fixed') { pin.status = body.status; if (body.status === 'fixed') pin.fixed = new Date().toISOString(); else delete pin.fixed; }
        if (typeof body.note === 'string') pin.note = body.note.slice(0, 2000);
        if (typeof body.fix_note === 'string') pin.fix_note = body.fix_note.slice(0, 2000);
        writePins(name, doc); return send(res, 200, pin);
      }
      if (body.action === 'delete') {
        doc.pins = doc.pins.filter((q) => q !== pin); writePins(name, doc);
        if (pin.thumb) fs.rmSync(path.join(REVIEW, pin.thumb), { force: true });
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { error: 'action = add | update | delete' });
    }
    const file = path.normalize(path.join(ROOT, p));
    if (!OK.some((d) => file.startsWith(d)) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return send(res, 404, 'not found', 'text/plain');
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { send(res, 500, { error: String(e.message || e) }); }
});
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Cổng ${PORT} đang bận — trang có thể đã mở sẵn: http://127.0.0.1:${PORT}/` : e.message); process.exit(1); });
server.listen(PORT, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${PORT}/`;
  console.log(`Xem Thế Giới: ${url}   (Ctrl+C để tắt)`);
  if (args.includes('--open')) exec(`start "" "${url}"`);
});
