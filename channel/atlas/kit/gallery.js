// Kho 3D — review dashboard of every item model (served by pipeline/atlas/item-gallery.mjs). Owner UI, Vietnamese.
import * as THREE from '../../h3/vendor/three.module.js';
import { OrbitControls } from '../../h3/vendor/addons/controls/OrbitControls.js';
import { createH3Renderer, createOutlineComposer } from '../../h3/engine/renderer.js';
import { makeToonGradient } from '../../h3/engine/materials.js';
import { buildModel } from './kit.mjs';
import { buildItem, anchorMarkers, scaleFigure } from './item-three.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const STATUS = { free: ['Chưa dựng', 'var(--free)'], wip: ['Đang làm', 'var(--wip)'], review: ['Chờ duyệt', 'var(--review)'], changes: ['Trả về sửa', 'var(--changes)'], approved: ['Đã duyệt', 'var(--approved)'] };
const GROUPS = { weapon: 'Vũ khí', item: 'Đồ vật', fixture: 'Vật cố định', vehicle: 'Xe nhỏ', vehicle_large: 'Xe lớn', ship_large: 'Tàu lớn', city: 'Nhà / phố (City Kit)' };
const palette = await (await fetch('./palette.json')).json();
const grad = makeToonGradient(), toonCache = new Map();
const toon = (hex) => { if (!toonCache.has(hex)) toonCache.set(hex, new THREE.MeshToonMaterial({ color: hex, gradientMap: grad })); return toonCache.get(hex); };

// ---------- data ----------
let S = null; const MODS = {}, THUMB = {}, ERR = {};
const LIB = new Proxy({}, { get: (_, id) => MODS[id]?.mod });
async function loadMod(id) {
  const m = S.models[id]; if (!m) return null;
  if (MODS[id]?.mtime === m.mtime) return MODS[id].mod;
  try { const mod = await import(`./models/${id}.mjs?t=${m.mtime}`); MODS[id] = { mtime: m.mtime, mod }; delete ERR[id]; return mod; }
  catch (e) { ERR[id] = 'không nạp được: ' + e.message; return null; }
}
function entries() {   // every catalog item + the City Kit models that exist
  const out = S.catalog.map((c) => ({ id: c.id, group: c.group, wave: c.wave, title: c.title, cat: c, h2: c.h2 || [] }));
  for (const id of S.city) if (S.models[id]) out.push({ id, group: 'city', wave: 0, title: id, cat: null, h2: [] });
  for (const e of out) e.status = S.models[e.id]?.status || 'free';
  return out;
}

// ---------- one stage (renderer + toon ink) ----------
function makeStage() {
  const canvas = document.createElement('canvas'), renderer = createH3Renderer(canvas), scene = new THREE.Scene();
  scene.background = new THREE.Color('#d9dfe2');
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 500), composer = createOutlineComposer(renderer, scene, camera, { excludeFromOutline: [], inkStrength: 1 });
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8d949a, 1.15));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun, sun.target);
  const stage = new THREE.Group(); scene.add(stage);
  return { canvas, renderer, scene, camera, composer, sun, stage };
}
function dispose(g) { g.traverse((o) => { o.geometry?.dispose?.(); }); }
function clearStage(st) { for (const o of [...st.stage.children]) { st.stage.remove(o); dispose(o); } }
function frame(st, objs, dir, zoom = 1, controls = null) {
  const box = new THREE.Box3(); for (const o of objs) box.expandByObject(o);
  if (box.isEmpty()) return;
  const c = box.getCenter(new THREE.Vector3()), rad = Math.max(box.getSize(new THREE.Vector3()).length() / 2, 0.05);
  const dist = (rad / Math.tan((st.camera.fov * Math.PI) / 360)) * 1.08 * zoom;
  st.camera.near = Math.max(0.003, dist / 300); st.camera.far = dist * 80; st.camera.updateProjectionMatrix();
  st.camera.position.copy(c).addScaledVector(new THREE.Vector3(...dir).normalize(), dist); st.camera.lookAt(c);
  if (controls) { controls.target.copy(c); controls.update(); }
  lightFor(st, c, rad);
}
function lightFor(st, c, rad) {
  st.sun.position.set(c.x - rad * 3, c.y + rad * 6, c.z + rad * 4); st.sun.target.position.copy(c);
  const sc = st.sun.shadow.camera, e = rad * 2.2; sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = rad * 0.05; sc.far = rad * 30; sc.updateProjectionMatrix();
  st.sun.shadow.bias = -0.0002 * Math.min(1, rad); st.sun.shadow.normalBias = 0.02 * Math.min(1, rad);
}
function groundFor(r, big) {
  const s = Math.max(big * 4, 3), m = new THREE.Mesh(new THREE.BoxGeometry(s, 0.02, s), toon(palette.slots.concrete));
  m.position.set((r.bbox.min[0] + r.bbox.max[0]) / 2, -0.012, (r.bbox.min[2] + r.bbox.max[2]) / 2); m.receiveShadow = true; return m;
}
const bigOf = (r) => Math.max(...[0, 1, 2].map((i) => r.bbox.max[i] - r.bbox.min[i])) || 0.1;

// ---------- thumbnails ----------
const TH = makeStage(), small = document.createElement('canvas'); small.width = 480; small.height = 270;
let queue = [], busy = false;
function wantThumb(id) { if (!queue.includes(id)) queue.push(id); if (!busy) pump(); }
async function pump() {
  busy = true;
  while (queue.length) {
    const id = queue.shift(), mod = await loadMod(id);
    if (mod) {
      try {
        clearStage(TH);
        const b = buildItem(THREE, { mod, meta: mod.meta, palette, LIB, toon, params: { ...(mod.meta.samples?.[0] || {}), name: undefined }, lod: 0 });
        TH.stage.add(b.g); const held = !!S.catalog.find((c) => c.id === id)?.held;
        if (!held) TH.stage.add(groundFor(b.r, bigOf(b.r)));
        frame(TH, [b.g], held ? [1, 0.55, 0.9] : [0.9, 0.5, 1]); TH.composer.render();
        small.getContext('2d').drawImage(TH.canvas, 0, 0, 480, 270); THUMB[id] = { src: small.toDataURL('image/jpeg', 0.85), tris: b.r.tris, mtime: S.models[id].mtime };
      } catch (e) { ERR[id] = 'lỗi khi dựng: ' + e.message; }
    }
    paintCard(id); await new Promise(requestAnimationFrame);
  }
  busy = false;
}

// ---------- grid ----------
const F = { status: 'all', group: 'all', wave: 'all', q: '' };
function visible() {
  const q = F.q.trim().toLowerCase();
  return entries().filter((e) => (F.status === 'all' || e.status === F.status) && (F.group === 'all' || e.group === F.group) && (F.wave === 'all' || String(e.wave) === F.wave)
    && (!q || [e.id, e.title, ...e.h2].some((s) => String(s).toLowerCase().includes(q))));
}
function chips(el, label, key, opts) {
  el.innerHTML = `<span class="lab">${label}</span>` + opts.map(([v, t, n]) => `<span class="chip${F[key] === v ? ' on' : ''}" data-k="${key}" data-v="${v}">${t}${n != null ? `<span class="n">${n}</span>` : ''}</span>`).join('');
}
function drawBars() {
  const all = entries(), n = (f) => all.filter(f).length;
  chips($('#fstatus'), 'Trạng thái', 'status', [['all', 'Tất cả', all.length], ...Object.entries(STATUS).map(([k, [t]]) => [k, t, n((e) => e.status === k)])]);
  const g = $('#fgroup'); chips(g, 'Nhóm', 'group', [['all', 'Tất cả'], ...Object.entries(GROUPS).map(([k, t]) => [k, t, n((e) => e.group === k)])]);
  g.insertAdjacentHTML('beforeend', '<span class="lab">Đợt</span>' + [['all', 'Tất cả'], ['1', 'Đợt 1'], ['2', 'Đợt 2'], ['3', 'Đợt 3']].map(([v, t]) => `<span class="chip${F.wave === v ? ' on' : ''}" data-k="wave" data-v="${v}">${t}</span>`).join(''));
  const items = all.filter((e) => e.group !== 'city');
  $('#sum').textContent = `${items.length} vật thể trong danh mục · ${items.filter((e) => e.status !== 'free').length} đã có file · ${n((e) => e.status === 'review')} chờ duyệt · ${n((e) => e.status === 'approved')} đã duyệt`;
}
document.addEventListener('click', (ev) => { const c = ev.target.closest('.chip'); if (c) { F[c.dataset.k] = c.dataset.v; drawBars(); drawGrid(); } });
$('#q').addEventListener('input', (e) => { F.q = e.target.value; drawGrid(); });
function cardHtml(e) {
  const [st, col] = STATUS[e.status] || [e.status, '#777'], m = S.models[e.id], t = THUMB[e.id];
  const th = ERR[e.id] ? `<div class="err">${esc(ERR[e.id])}</div>` : t ? `<img src="${t.src}" alt="">` : m ? 'đang vẽ…' : 'chưa có file';
  return `<div class="th">${th}</div><span class="badge" style="background:${col}">${st}</span>${e.wave ? `<span class="wave">đợt ${e.wave}</span>` : ''}
    <div class="tx"><div class="id">${esc(e.id)}</div><div class="sub">${esc(e.title)} · ${GROUPS[e.group] || e.group}${m ? ` · ${esc(m.author)}` : ''}${t ? ` · ${t.tris} tam giác` : ''}</div></div>`;
}
function drawGrid() {
  const v = visible(), main = $('#main'); main.innerHTML = '';
  const sections = [['review', 'Chờ duyệt'], ['changes', 'Trả về sửa'], ['wip', 'Đang làm'], ['approved', 'Đã duyệt'], ['free', 'Chưa dựng']];
  for (const [k, title] of sections) {
    const list = v.filter((e) => e.status === k); if (!list.length) continue;
    main.insertAdjacentHTML('beforeend', `<div class="section">${title} (${list.length})</div>`);
    const grid = document.createElement('div'); grid.className = 'grid'; main.appendChild(grid);
    for (const e of list) {
      const d = document.createElement('div'); d.className = `card ${e.status}`; d.id = 'c_' + e.id; d.innerHTML = cardHtml(e); d.onclick = () => openView(e.id); grid.appendChild(d);
      if (S.models[e.id] && THUMB[e.id]?.mtime !== S.models[e.id].mtime) wantThumb(e.id);
    }
  }
  if (!v.length) main.innerHTML = '<p>Không có gì khớp bộ lọc.</p>';
}
function paintCard(id) { const d = document.getElementById('c_' + id), e = entries().find((x) => x.id === id); if (d && e) d.innerHTML = cardHtml(e); }

// ---------- viewer ----------
const V = makeStage(); $('#stagewrap').prepend(V.canvas);
const controls = new OrbitControls(V.camera, V.canvas); controls.enableDamping = true;
let cur = null;   // { id, mod, entry, params, lod, pose, fig, anchors, b, playing }
function viewList() { return visible().filter((e) => S.models[e.id]); }
async function openView(id) {
  const mod = await loadMod(id); if (!mod) { alert(ERR[id] || 'Model này chưa có file.'); return; }
  const entry = entries().find((e) => e.id === id), D = mod.meta.defaults || {};
  cur = { id, mod, entry, params: { ...D, ...(mod.meta.samples?.[0] || {}), name: undefined }, lod: 0, pose: {}, fig: false, anchors: false, playing: false, b: null };
  $('#view').classList.add('on'); rebuild(true); panel();
}
function closeView() { $('#view').classList.remove('on'); cur = null; clearStage(V); }
function rebuild(reframe = false) {
  if (!cur) return;
  clearStage(V);
  let b;
  try { b = buildItem(THREE, { mod: cur.mod, meta: cur.mod.meta, palette, LIB, toon, params: cur.params, lod: cur.lod, pose: cur.pose }); }
  catch (e) { $('#vtitle').textContent = `${cur.id} — LỖI: ${e.message}`; return; }
  cur.b = b; const held = !!cur.entry.cat?.held, objs = [b.g], big = bigOf(b.r);
  if (cur.fig) {
    const fig = scaleFigure(THREE, toon); V.stage.add(fig); objs.push(fig);
    if (held) { b.g.position.set(0.32, 0.95, 0.05); b.g.rotation.y = Math.PI / 2; }
    else fig.position.set(b.r.bbox.max[0] + 0.6, 0, (b.r.bbox.min[2] + b.r.bbox.max[2]) / 2);
  }
  V.stage.add(b.g);
  if (cur.anchors) b.g.add(anchorMarkers(THREE, b.r));
  if (!held || cur.fig) V.stage.add(groundFor(b.r, cur.fig ? Math.max(big, 2) : big));
  if (reframe) frame(V, objs, held && !cur.fig ? [1, 0.55, 0.9] : [0.9, 0.45, 1], 1, controls);
  else { const box = new THREE.Box3(); for (const o of objs) box.expandByObject(o); lightFor(V, box.getCenter(new THREE.Vector3()), Math.max(box.getSize(new THREE.Vector3()).length() / 2, 0.05)); }
  const st = STATUS[S.models[cur.id]?.status] || ['?', '#777'];
  $('#vtitle').innerHTML = `${esc(cur.id)} <span class="badge" style="position:static;background:${st[1]}">${st[0]}</span> <span style="color:var(--mute);font-weight:normal">${esc(cur.entry.title)}</span>`;
  $('#lods').innerHTML = [0, 1, 2].map((l) => `<button class="${l === cur.lod ? 'on' : ''}" data-lod="${l}">LOD${l}</button>`).join('');
}
$('#lods').addEventListener('click', (e) => { const l = e.target.dataset.lod; if (l != null && cur) { cur.lod = Number(l); rebuild(); panel(); } });
function paramRows() {
  const P = cur.mod.meta.params || {}, cat = cur.entry.cat; let h = '';
  for (const [k, v] of Object.entries(P)) {
    const val = cur.params[k];
    if (v.list || v.any) { const l = v.list || cur.mod.meta[v.any] || []; h += `<div class="row2"><label>${k === 'variant' ? 'Biến thể' : k === 'state' ? 'Trạng thái' : esc(k)}</label><select data-p="${k}">${l.map((x) => `<option${x === val ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>`; }
    else if (v.bool) h += `<div class="row2"><label>${esc(k)}</label><input type="checkbox" data-p="${k}"${val ? ' checked' : ''}></div>`;
    else if ('min' in v) h += `<div class="row2"><label>${esc(k)}</label><input type="range" data-p="${k}" min="${v.min}" max="${v.max}" step="${v.step || (v.max - v.min > 10 ? 1 : 0.01)}" value="${val ?? v.min}"><span>${val ?? ''}</span></div>`;
  }
  h += `<div class="row2"><label>Seed (màu)</label><button data-seed="-1">−</button><b>${cur.params.seed ?? 1}</b><button data-seed="1">+</button>${cat ? '' : ''}</div>`;
  h += `<div class="row2"><label>Hiện</label><label><input type="checkbox" id="tFig"${cur.fig ? ' checked' : ''}> người 1.83 m</label><label><input type="checkbox" id="tAnc"${cur.anchors ? ' checked' : ''}> điểm neo</label></div>`;
  return h;
}
function jointRows() {
  const J = cur.b?.r.joints || []; if (!J.length) return '<div class="kv">Không có bộ phận chuyển động.</div>';
  return J.map((j) => { const lo = j.kind === 'spin' ? 0 : j.min, hi = j.kind === 'spin' ? 360 : j.max, v = cur.pose[j.name] ?? j.rest ?? 0, step = j.kind === 'slide' ? (hi - lo) / 100 || 0.001 : 1;
    return `<div class="row2"><label title="${j.kind}${j.parent ? ' · gắn trên ' + j.parent : ''}">${esc(j.name)}</label><input type="range" data-j="${esc(j.name)}" min="${lo}" max="${hi}" step="${step}" value="${v}"><span>${j.kind === 'slide' ? 'm' : '°'}</span></div>`; }).join('')
    + '<div class="row2"><button id="play">▶ Diễn thử mọi khớp</button><button id="rest">Về nghỉ</button></div>';
}
function factRows() {
  const c = cur.entry.cat, r = cur.b?.r; if (!r) return '';
  const dim = [0, 1, 2].map((i) => r.bbox.max[i] - r.bbox.min[i]), want = c?.variants?.[cur.params.variant]?.size;
  const sz = want ? dim.map((d, i) => { const ok = Math.abs(d - want[i]) <= Math.max(0.25 * want[i], 0.02); return `<span class="${ok ? 'ok' : 'bad'}">${d.toFixed(2)}</span>`; }).join(' × ') + ` m <span style="color:var(--mute)">(chuẩn ${want.join(' × ')})</span>` : dim.map((d) => d.toFixed(2)).join(' × ') + ' m';
  const tris = [0, 1, 2].map((l) => { try { return buildModel(cur.mod, { ...cur.mod.meta.defaults, ...cur.params }, l, LIB).tris; } catch { return '?'; } }).join(' / ');
  let h = `<div class="kv"><b>Kích thước</b>${sz}</div><div class="kv"><b>Tam giác</b>${tris} (gần / vừa / xa)</div>`;
  if (c) h += `<div class="kv"><b>Nhóm · đợt</b>${GROUPS[c.group]} · đợt ${c.wave}${c.held ? ' · cầm tay' : ''}</div><div class="kv"><b>Tên bên H2</b>${esc(c.h2.join(', '))}</div><div class="kv"><b>Dùng</b>${esc(c.uses || '')}</div>`;
  h += `<div class="kv"><b>Điểm neo</b>${esc(r.anchors.map((a) => a.name).join(', ') || '—')}</div>`;
  if (c?.must_read) h += `<div class="must" style="margin-top:6px"><b>Phải đọc ra được:</b> ${esc(c.must_read)}</div>`;
  return h;
}
function reviewRows() {
  const notes = S.notes[cur.id] || [], m = S.models[cur.id];
  const hist = notes.map((n) => `<div class="note ${n.verdict}">${n.at.slice(0, 16).replace('T', ' ')} · ${n.verdict === 'approved' ? 'đã duyệt' : 'trả về'}${n.done ? ' · agent đã sửa' : ''}${n.note ? ': ' + esc(n.note) : ''}</div>`).join('');
  return `<div class="kv"><b>Người dựng</b>${esc(m?.author)} · sửa lần cuối ${new Date(m?.mtime).toLocaleString('vi-VN')}</div>${hist}
    <textarea id="note" placeholder="Ghi chú cho agent (bắt buộc khi trả về): cái gì sai, ở biến thể / trạng thái nào…"></textarea>
    <div class="row2"><button class="go" id="approve">✔ Duyệt (A)</button><button class="back" id="reject">↩ Trả về sửa</button></div>
    <div class="row2"><button id="gate">Chạy gate</button><button id="sheet">Tạo tờ preview PNG</button>${m?.sheet ? `<a href="./preview/${cur.id}.png?t=${m.sheet}" target="_blank">Mở tờ PNG</a>` : ''}</div><pre id="out" style="display:none"></pre>`;
}
function panel() {
  if (!cur) return;
  $('#vright').innerHTML = `<div class="blk"><h3>Thông số</h3>${factRows()}</div><div class="blk"><h3>Tuỳ chọn</h3>${paramRows()}</div>
    <div class="blk"><h3>Bộ phận chuyển động</h3>${jointRows()}</div><div class="blk"><h3>Duyệt</h3>${reviewRows()}</div>`;
  const R = $('#vright');
  R.querySelectorAll('[data-p]').forEach((el) => el.addEventListener(el.type === 'range' ? 'change' : 'input', () => {
    const k = el.dataset.p; cur.params[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value; cur.pose = {}; rebuild(k === 'variant'); panel(); }));
  R.querySelectorAll('[data-seed]').forEach((el) => el.onclick = () => { cur.params.seed = Math.max(1, (cur.params.seed ?? 1) + Number(el.dataset.seed)); rebuild(); panel(); });
  R.querySelectorAll('[data-j]').forEach((el) => el.addEventListener('input', () => { cur.playing = false; cur.pose[el.dataset.j] = Number(el.value); cur.b.setJoint(el.dataset.j, Number(el.value)); }));
  const t = (id, f) => { const el = R.querySelector(id); if (el) el.onclick = f; };
  R.querySelector('#tFig').onchange = (e) => { cur.fig = e.target.checked; rebuild(true); };
  R.querySelector('#tAnc').onchange = (e) => { cur.anchors = e.target.checked; rebuild(); };
  t('#play', () => { cur.playing = !cur.playing; cur.t0 = performance.now(); });
  t('#rest', () => { cur.playing = false; cur.pose = {}; rebuild(); panel(); });
  t('#approve', () => review('approved'));
  t('#reject', () => review('changes'));
  t('#gate', () => api('/api/check', 'Đang chạy gate…'));
  t('#sheet', () => api('/api/sheet', 'Đang tạo tờ PNG (khoảng 1 phút)…', true));
}
async function api(url, msg, refresh = false) {
  const out = $('#out'); out.style.display = 'block'; out.textContent = msg;
  const r = await (await fetch(url, { method: 'POST', body: JSON.stringify({ id: cur.id }) })).json(); out.textContent = r.out ?? r.error;
  if (refresh) { await poll(); panel(); }
}
async function review(verdict) {
  const note = $('#note').value;
  if (verdict === 'changes' && !note.trim()) { $('#note').focus(); $('#note').placeholder = 'Cần ghi lý do trả về trước đã.'; return; }
  const r = await (await fetch('/api/review', { method: 'POST', body: JSON.stringify({ id: cur.id, verdict, note }) })).json();
  if (r.error) { alert(r.error); return; }
  const id = cur.id, list = viewList(), i = list.findIndex((e) => e.id === id);
  await poll();
  const nxt = list.slice(i + 1).find((e) => S.models[e.id]?.status === 'review') || list.find((e) => S.models[e.id]?.status === 'review' && e.id !== id);
  if (nxt) openView(nxt.id); else closeView();
}
function step(d) { if (!cur) return; const l = viewList(), i = l.findIndex((e) => e.id === cur.id); if (l.length) openView(l[(i + d + l.length) % l.length].id); }
$('#prev').onclick = () => step(-1); $('#next').onclick = () => step(1); $('#close').onclick = closeView;
$('#view').addEventListener('click', (e) => { if (e.target.id === 'view') closeView(); });
$('#nextReview').onclick = () => { const e = entries().find((x) => x.status === 'review'); if (e) openView(e.id); else alert('Không có model nào đang chờ duyệt.'); };
document.addEventListener('keydown', (e) => {
  if (!cur || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
  if (e.key === 'Escape') closeView(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
  else if (e.key === 'f' || e.key === 'F') rebuild(true); else if (e.key === 'a' || e.key === 'A') review('approved');
});
function loop(now) {
  requestAnimationFrame(loop);
  if (!cur) return;
  if (cur.playing && cur.b) for (const j of cur.b.r.joints) { const k = (Math.sin((now - cur.t0) / 700 - Math.PI / 2) + 1) / 2; cur.b.setJoint(j.name, j.kind === 'spin' ? ((now - cur.t0) / 5) % 360 : j.min + (j.max - j.min) * k); }
  controls.update(); V.composer.render();
}
requestAnimationFrame(loop);

// ---------- live: pick up what the agents write ----------
async function poll() {
  const prev = S; S = await (await fetch('/api/state')).json();
  const changed = prev ? Object.keys(S.models).filter((id) => prev.models[id]?.mtime !== S.models[id].mtime || prev.models[id]?.status !== S.models[id].status) : [];
  const nNew = prev ? Object.keys(S.models).length - Object.keys(prev.models).length : 0;
  if (!prev || changed.length || nNew) { drawBars(); drawGrid(); }
  if (cur && changed.includes(cur.id) && prev.models[cur.id]?.mtime !== S.models[cur.id].mtime) { cur.mod = await loadMod(cur.id) || cur.mod; rebuild(); panel(); }
  $('#live').textContent = `tự cập nhật · ${new Date().toLocaleTimeString('vi-VN')}`;
}
await poll();
setInterval(poll, 8000);
