// SBP Studio — the dashboard page. Data from /api/episodes (pipeline/dashboard.mjs), files from /files/<folder>/<path>.
// Routes: #/  #/h1  #/h2  (home, filtered by method) · #/ep/<episode id> (one video: upload pack, progress, warnings).
"use strict";

const app = document.getElementById("app");
const toastEl = document.getElementById("toast");
const lightbox = document.getElementById("lightbox");
let DATA = null;
let YT = { status: null, jobs: [] }; // YouTube API connection + upload queue (pipeline/youtube.mjs via dashboard.mjs)

const STATUS = {
  todo: "Chưa đăng",
  uploaded: "Đã tải lên",
  scheduled: "Đã lên lịch",
  published: "Đã đăng",
};
const METHOD = {
  H1: { name: "H1 · Ảnh AI", desc: "Mỗi shot một ảnh AI, chuyển động camera trên ảnh tĩnh" },
  H2: { name: "H2 · Hoạt hình", desc: "Nền AI trống + nhân vật que dựng và diễn bằng code" },
};

// ── helpers ──────────────────────────────────────────────────────────────
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtDur = (s) => {
  if (s == null) return "—";
  s = Math.round(s);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const fmtSize = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(2)} GB` : `${Math.round(b / 1e6)} MB`);
const fmtTime = (iso) => (iso ? iso.slice(0, 16).replace("T", " ") : "—");
/** URL of an episode file; w = a small copy that wide (pictures in grids), the original stays for zoom and download. */
const fileUrl = (ep, f, w) => {
  if (!f) return "";
  const rel = typeof f === "string" ? f : f.path;
  const q = [typeof f === "string" ? "" : `v=${Date.parse(f.mtime) || ""}`, w ? `w=${w}` : ""].filter(Boolean).join("&");
  return `/files/${encodeURIComponent(ep.folder)}/${rel.split("/").map(encodeURIComponent).join("/")}${q ? `?${q}` : ""}`;
};
const pub = (ep) => ep.publish?.video?.status || "todo";
const shortPub = (ep, s) => ep.publish?.shorts?.[s.local]?.status || "todo";
const errCount = (ep) => (ep.warnings || []).filter((w) => w.level === "error").length;
const warnCount = (ep) => (ep.warnings || []).length;

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => toastEl.classList.remove("show"), 1600);
}

async function copy(text, what) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // plain http over the LAN has no clipboard API
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast(`Đã copy ${what || ""}`.trim());
}

const COPY = new Map();
let copyId = 0;
/** A copy button: the text is kept in a map (never in an attribute) and copied on click. */
function copyBtn(text, what, label = "Copy") {
  const id = `c${++copyId}`;
  COPY.set(id, { text, what });
  return `<button class="btn small" data-copy="${id}">${esc(label)}</button>`;
}

function countBadge(n, max) {
  return `<span class="count${n > max ? " over" : ""}">${n}/${max}</span>`;
}

// The last answer is kept in the browser: the page draws at once from it, then from the server's (cached) scan.
const SNAP_KEY = "sbp.dashboard.snapshot";
const PREFS_KEY = "sbp.dashboard.prefs";
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or blocked: only a convenience */ } };

async function load(fresh = false) {
  const r = await fetch(`/api/episodes${fresh ? "?fresh=1" : ""}`, { cache: "no-store" });
  DATA = await r.json();
  DATA.stale = false;
  lsSet(SNAP_KEY, DATA);
  await loadYt();
}

// ── home ─────────────────────────────────────────────────────────────────
// home view state (search box, filter, sort, grid/table), remembered per browser
const PREFS = Object.assign({ q: "", filter: "all", sort: "recent", view: "grid", old: false }, lsGet(PREFS_KEY) || {});
const savePrefs = () => lsSet(PREFS_KEY, { ...PREFS, q: "" });

const FILTERS = {
  all: { label: "Tất cả", test: () => true },
  building: { label: "Đang dựng", test: (e) => !e.final },
  ready: { label: "Chờ đăng", test: (e) => e.final && pub(e) !== "published" },
  published: { label: "Đã đăng", test: (e) => pub(e) === "published" },
  warn: { label: "Có cảnh báo", test: (e) => warnCount(e) > 0 },
};
const SORTS = {
  recent: { label: "Hoạt động gần đây", fn: (a, b) => String(b.activity || "").localeCompare(String(a.activity || "")) },
  newest: { label: "Mã tập: mới → cũ", fn: (a, b) => epNum(b) - epNum(a) || b.id.localeCompare(a.id) },
  oldest: { label: "Mã tập: cũ → mới", fn: (a, b) => epNum(a) - epNum(b) || a.id.localeCompare(b.id) },
};
const epNum = (e) => Number(String(e.story || e.id).match(/E(\d+)/)?.[1] || 0);

function ago(iso) {
  const t = Date.parse(iso || "");
  if (!t) return "";
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "vừa xong";
  if (m < 60) return `${m} phút trước`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.round(h / 24);
  return d < 31 ? `${d} ngày trước` : iso.slice(0, 10);
}
const epLabel = (ep) => (ep.oneVideo ? `${(ep.parts || []).length || 10} part` : `Ep. ${esc(ep.ep ?? "?")}${ep.epTitle ? ` · ${esc(ep.epTitle)}` : ""}`);
const stepsDone = (ep) => ep.steps.filter((s) => s.state === "done").length;

/** Tracker strip (one cell per production step, its state as colour, label on hover). */
function tracker(ep) {
  return `<div class="tracker" role="img" aria-label="Tiến độ ${stepsDone(ep)}/${ep.steps.length}">${ep.steps
    .map((s) => `<i class="${s.state}" title="${esc(`${s.label}: ${s.detail}`)}"></i>`).join("")}</div>`;
}

function statusPills(ep) {
  const st = pub(ep);
  const e = errCount(ep), w = warnCount(ep);
  const shortsDone = ep.shorts.filter((s) => shortPub(ep, s) === "published").length;
  return `<span class="pill ${st}">${STATUS[st]}</span>
    ${ep.shorts.length ? `<span class="pill plain">Shorts ${shortsDone}/${ep.shorts.length}</span>` : ""}
    ${ep.trailer?.video ? `<span class="pill plain">Trailer · ${STATUS[ep.publish?.trailer?.status || "todo"]}</span>` : ""}
    ${w ? `<span class="pill ${e ? "error" : "warn"}">${w} cảnh báo</span>` : ""}`;
}

function vCard(ep) {
  const t = ep.thumbs[0];
  return `<a class="vcard" href="#/ep/${encodeURIComponent(ep.id)}">
    <div class="vthumb">${t ? `<img loading="lazy" decoding="async" src="${fileUrl(ep, t, 640)}" alt="">` : `<div class="noimg"><span>${esc(ep.job || ep.id)}</span><small>chưa có thumbnail</small></div>`}
      <span class="mbadge ${ep.method.toLowerCase()}">${ep.method}</span>
      ${ep.duration ? `<span class="dur">${fmtDur(ep.duration)}</span>` : ""}</div>
    <div class="vbody">
      <div class="vmeta"><span class="code">${esc(ep.story || ep.id)}</span><span>${epLabel(ep)}</span>${ep.days ? `<span>Day ${esc(String(ep.days).replace("-", "–"))}</span>` : ""}</div>
      <h3>${esc(ep.job || ep.id)} <span>× ${esc(ep.world || "")}</span></h3>
      <div class="vtitle" title="${esc(ep.title)}">${esc(ep.title)}</div>
      <div class="vprog">${tracker(ep)}<span class="n">${stepsDone(ep)}/${ep.steps.length}</span></div>
      <div class="pills">${statusPills(ep)}</div>
      <div class="vfoot">${ep.activity ? `Cập nhật ${ago(ep.activity)}` : ""}</div>
    </div>
  </a>`;
}

function vRow(ep) {
  const t = ep.thumbs[0];
  const href = `#/ep/${encodeURIComponent(ep.id)}`;
  return `<tr data-href="${href}">
    <td class="c-thumb"><a href="${href}" tabindex="-1">${t ? `<img loading="lazy" decoding="async" src="${fileUrl(ep, t, 320)}" alt="">` : `<span class="noimg-sm"></span>`}</a></td>
    <td class="c-name"><a href="${href}"><b>${esc(ep.job || ep.id)}</b> <span class="muted">× ${esc(ep.world || "")}</span></a>
      <div class="sub"><span class="code">${esc(ep.story || ep.id)}</span> · ${epLabel(ep)}</div></td>
    <td><span class="badge ${ep.method.toLowerCase()}">${ep.method}</span></td>
    <td class="num">${fmtDur(ep.duration)}</td>
    <td class="c-prog">${tracker(ep)}<span class="n">${stepsDone(ep)}/${ep.steps.length}</span></td>
    <td><div class="pills">${statusPills(ep)}</div></td>
    <td class="num muted" title="${esc(fmtTime(ep.activity))}">${ago(ep.activity)}</td>
  </tr>`;
}

function kpi(label, value, total, sub, tone = "") {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return `<div class="kpi ${tone}">
    <div class="k">${label}</div>
    <div class="v">${value}${total != null ? `<small> / ${total}</small>` : ""}</div>
    ${total != null ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ""}
    <div class="s">${sub || "&nbsp;"}</div>
  </div>`;
}

function renderHome(tab) {
  const filter = tab === "h1" ? "H1" : tab === "h2" ? "H2" : null;
  // counts: the current videos only (old Ep. 1 / Ep. 2 of a merged story are not counted twice)
  const eps = DATA.episodes.filter((e) => !e.error && !e.supersededBy && (!filter || e.method === filter));
  const errors = DATA.episodes.filter((e) => e.error);
  const shorts = eps.flatMap((e) => e.shorts.map((s) => shortPub(e, s)));
  const rendered = eps.filter((e) => e.final);
  const hours = rendered.reduce((a, e) => a + (e.duration || 0), 0) / 3600;
  const published = eps.filter((e) => pub(e) === "published").length;
  const scheduled = eps.filter((e) => pub(e) === "scheduled").length;
  const warnEps = eps.filter((e) => warnCount(e)), errEps = eps.filter((e) => errCount(e));
  const storiesN = new Set(eps.map((e) => e.story)).size;
  const byM = (m) => eps.filter((e) => e.method === m).length;
  app.innerHTML = `
    <section class="kpis">
      ${kpi("Video", eps.length, null, `${storiesN} câu chuyện${filter ? "" : ` · H1 ${byM("H1")} · H2 ${byM("H2")}`}`)}
      ${kpi("Đã render", rendered.length, eps.length, `${hours.toFixed(1).replace(".", ",")} giờ video`, "good")}
      ${kpi("Đã đăng", published, eps.length, scheduled ? `${scheduled} đã lên lịch` : "video dài", "blue")}
      ${kpi("Shorts đã đăng", shorts.filter((x) => x === "published").length, shorts.length, "", "blue")}
      ${kpi("Cần xử lý", warnEps.length, null, warnEps.length ? `${errEps.length} tập có lỗi chặn upload` : "không có cảnh báo", warnEps.length ? "alert" : "")}
    </section>
    ${errors.length ? `<p class="note err">Không đọc được: ${errors.map((e) => `${esc(e.folder)} (${esc(e.error)})`).join(", ")}</p>` : ""}
    <section class="toolbar">
      <label class="search"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        <input id="q" type="search" placeholder="Tìm nghề, thế giới, mã tập…" value="${esc(PREFS.q)}" autocomplete="off"></label>
      <div class="seg" id="f-status">${Object.entries(FILTERS).map(([k, f]) => `<button type="button" data-f="${k}" class="${PREFS.filter === k ? "on" : ""}">${f.label}<span class="c">${eps.filter(f.test).length}</span></button>`).join("")}</div>
      <div class="tb-right">
        <select id="sort" aria-label="Sắp xếp">${Object.entries(SORTS).map(([k, s]) => `<option value="${k}"${PREFS.sort === k ? " selected" : ""}>${s.label}</option>`).join("")}</select>
        <div class="seg icons" id="view" aria-label="Kiểu xem">
          <button type="button" data-v="grid" class="${PREFS.view === "grid" ? "on" : ""}" title="Lưới"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill="currentColor"/></svg></button>
          <button type="button" data-v="table" class="${PREFS.view === "table" ? "on" : ""}" title="Bảng"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 5h16v3H4zM4 10.5h16v3H4zM4 16h16v3H4z" fill="currentColor"/></svg></button>
        </div>
      </div>
    </section>
    <div id="list"></div>
    <p class="scaninfo">${DATA.stale ? "Đang cập nhật từ thư mục episodes/…" : `Đọc lúc ${new Date(DATA.scanned_at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} · ${DATA.scan_ms ?? "?"} ms · ${DATA.rescanned ?? 0} tập đọc lại`}</p>`;
  app._home = { filter, eps };
  renderList();
}

/** The video list only (search / filter / sort / view change it without redrawing the toolbar, so the box keeps focus). */
function renderList() {
  const { filter, eps } = app._home;
  const q = PREFS.q.trim().toLowerCase();
  const list = eps
    .filter(FILTERS[PREFS.filter]?.test || (() => true))
    .filter((e) => !q || [e.id, e.story, e.job, e.world, e.title, e.epTitle].some((x) => String(x || "").toLowerCase().includes(q)))
    .sort(SORTS[PREFS.sort]?.fn || SORTS.recent.fn);
  const old = DATA.episodes.filter((e) => !e.error && e.supersededBy && (!filter || e.method === filter));
  const box = document.getElementById("list");
  if (!list.length) box.innerHTML = `<p class="empty">Không có video nào khớp.</p>`;
  else if (PREFS.view === "table") box.innerHTML = `<div class="tablewrap"><table class="vtable">
      <thead><tr><th></th><th>Video</th><th>PP</th><th class="num">Dài</th><th>Tiến độ</th><th>Trạng thái</th><th class="num">Cập nhật</th></tr></thead>
      <tbody>${list.map(vRow).join("")}</tbody></table></div>`;
  else box.innerHTML = `<div class="vgrid">${list.map(vCard).join("")}</div>`;
  if (old.length) box.insertAdjacentHTML("beforeend", `<details class="old-eps"${PREFS.old ? " open" : ""}><summary>Bản 2 tập cũ (đã gộp thành 1 video) · ${old.length}</summary>
      <div class="old-list">${old.map((e) => `<a href="#/ep/${encodeURIComponent(e.id)}"><span class="code">${esc(e.id)}</span> ${esc(e.job || "")}${e.epTitle ? ` · ${esc(e.epTitle)}` : ""}<span class="muted">${e.final ? "" : " · chưa render"}${pub(e) !== "todo" ? ` · ${STATUS[pub(e)]}` : ""}</span></a>`).join("")}</div></details>`);
}

function wireHome() {
  const q = document.getElementById("q");
  q?.addEventListener("input", () => { PREFS.q = q.value; renderList(); });
  app.querySelector("#f-status")?.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-f]");
    if (!b) return;
    PREFS.filter = b.dataset.f;
    app.querySelectorAll("#f-status button").forEach((x) => x.classList.toggle("on", x === b));
    savePrefs();
    renderList();
  });
  app.querySelector("#view")?.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-v]");
    if (!b) return;
    PREFS.view = b.dataset.v;
    app.querySelectorAll("#view button").forEach((x) => x.classList.toggle("on", x === b));
    savePrefs();
    renderList();
  });
  app.querySelector("#sort")?.addEventListener("change", (ev) => { PREFS.sort = ev.target.value; savePrefs(); renderList(); });
  app.querySelector("#list")?.addEventListener("toggle", (ev) => { if (ev.target.matches(".old-eps")) { PREFS.old = ev.target.open; savePrefs(); } }, true);
  // a table row opens its video (the whole row is the target, not only the name)
  app.querySelector("#list")?.addEventListener("click", (ev) => {
    const tr = ev.target.closest("tr[data-href]");
    if (tr && !ev.target.closest("a")) location.hash = tr.dataset.href;
  });
}

// ── episode page ─────────────────────────────────────────────────────────
function segControl(name, value) {
  return `<div class="seg" data-seg="${name}">${Object.entries(STATUS).map(([k, v]) => `<button type="button" data-v="${k}" class="${k === value ? "on" : ""}">${v}</button>`).join("")}</div>`;
}

function secVideo(ep) {
  if (!ep.final) return `<section class="sec" id="video"><div class="sec-head"><h2>Video</h2></div><p class="muted">Chưa render. <code>node pipeline/run.mjs render ${esc(ep.id)}</code></p></section>`;
  const yt = ep.youtube;
  return `<section class="sec" id="video">
    <div class="sec-head"><h2>Video</h2>
      ${ep.clean ? `<div class="seg" id="vsrc"><button type="button" class="on" data-src="final">Final</button><button type="button" data-src="clean">Clean (không chữ)</button></div>` : ""}
    </div>
    <div class="player">
      <div>
        <video id="player" controls preload="metadata" poster="${ep.thumbs[0] ? fileUrl(ep, ep.thumbs[0]) : ""}" src="${fileUrl(ep, ep.final)}"></video>
        <div class="filepath"><code id="vpath">episodes/${esc(ep.folder)}/${esc(ep.final.path)}</code>${copyBtn(`episodes/${ep.folder}/${ep.final.path}`, "đường dẫn", "Copy path")}
          <span id="vmeta">${fmtSize(ep.final.size)} · render ${fmtTime(ep.final.mtime)}</span></div>
      </div>
      <div class="chapters">
        <h3>Chương</h3>
        ${(yt?.chapters || []).map((c) => `<button type="button" data-seek="${c.t}"><span class="t">${fmtDur(c.t)}</span><span>${esc(c.label)}</span></button>`).join("") || `<p class="muted">—</p>`}
        ${yt?.scores ? `<p class="note">Scorecard: ${esc(yt.scores)}</p>` : ""}
      </div>
    </div>
  </section>`;
}

function secPublish(ep) {
  const v = ep.publish?.video || {};
  return `<section class="sec" id="publish">
    <div class="sec-head"><h2>Đăng tải</h2><span class="saved" id="saved-video">Đã lưu</span></div>
    <div class="form-grid" data-pub="video">
      <label>Trạng thái</label><div>${segControl("status", v.status || "todo")}</div>
      <label for="pub-date">Ngày đăng</label><div class="row"><input id="pub-date" type="date" name="date" value="${esc(v.date || "")}" style="max-width:180px"></div>
      <label for="pub-url">Link YouTube</label><div class="row"><input id="pub-url" type="url" name="url" placeholder="https://youtu.be/…" value="${esc(v.url || "")}" style="flex:1;min-width:200px">${v.url ? `<a class="btn small" href="${esc(v.url)}" target="_blank" rel="noopener">Mở</a>` : ""}</div>
      <label for="pub-note">Ghi chú</label><textarea id="pub-note" name="note" placeholder="Thumbnail đang test, giờ đăng, playlist…">${esc(v.note || "")}</textarea>
    </div>
    <p class="note">Lưu vào <code>episodes/${esc(ep.folder)}/publish.json</code>. Trạng thái từng Short nằm ở mục Shorts.</p>
  </section>`;
}

function secTitles(ep) {
  const t = ep.youtube?.titles || [];
  return `<section class="sec" id="titles">
    <div class="sec-head"><h2>Tiêu đề</h2><span class="hint">≤ 100 ký tự · chọn 1</span></div>
    ${t.length ? `<div class="titles">${t.map((x, i) => `<div class="title-row"><span class="i">${i + 1}</span>
      <div class="txt">${esc(x.text)}${x.formula ? `<span class="tag-formula">tiêu đề chính</span>` : ""}</div>
      ${countBadge(x.text.length, 100)}${copyBtn(x.text, "tiêu đề")}</div>`).join("")}</div>` : `<p class="muted">Chưa có ghi chú YouTube.</p>`}
  </section>`;
}

function secDescription(ep) {
  const d = ep.youtube?.description;
  if (!d) return `<section class="sec" id="description"><div class="sec-head"><h2>Mô tả</h2></div><p class="muted">Chưa có. <code>node pipeline/render.mjs ${esc(ep.id)} --notes-only</code></p></section>`;
  // YouTube shows ~150 characters above "…more": mark them
  const fold = Math.min(150, d.indexOf("\n") > 0 ? d.indexOf("\n") : 150);
  return `<section class="sec" id="description">
    <div class="sec-head"><h2>Mô tả</h2>${countBadge(d.length, 5000)}${copyBtn(d, "mô tả", "Copy mô tả")}</div>
    <div class="textbox"><mark>${esc(d.slice(0, fold))}</mark>${esc(d.slice(fold))}</div>
    <p class="note">Phần tô vàng là dòng hiện trước nút "…thêm" trên YouTube. Chương mục đã có thời gian thật.</p>
  </section>`;
}

function secTags(ep) {
  const tags = ep.youtube?.tags;
  return `<section class="sec" id="tags">
    <div class="sec-head"><h2>Tags</h2>${tags ? countBadge(tags.length, 500) + copyBtn(tags, "tags", "Copy tags") : ""}</div>
    ${tags ? `<div class="chips">${tags.split(/,\s*/).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>` : `<p class="muted">Chưa có.</p>`}
    ${ep.hashtags.length ? `<div class="sub-head">Hashtag trên tiêu đề ${copyBtn(ep.hashtags.join(" "), "hashtag")}</div>
      <div class="chips">${ep.hashtags.map((h) => `<span class="chip hash">${esc(h)}</span>`).join("")}</div>
      <p class="note">3 hashtag đầu của mô tả hiện phía trên tiêu đề video (đã nằm sẵn cuối mô tả).</p>` : ""}
  </section>`;
}

function secThumbs(ep) {
  return `<section class="sec" id="thumbs">
    <div class="sec-head"><h2>Thumbnail</h2><span class="hint">1280×720 · dùng "Test &amp; compare" với cả 3</span></div>
    ${ep.thumbs.length ? `<div class="thumbs">${ep.thumbs.map((t) => `<div class="thumb-card"><figure>
      <img loading="lazy" decoding="async" src="${fileUrl(ep, t, 640)}" data-zoom data-zoom-src="${fileUrl(ep, t)}" alt="Thumbnail ${t.variant}">
      <figcaption><span class="v">Bản ${t.variant}</span><span class="row"><a class="btn small" href="${fileUrl(ep, t)}" download="${esc(t.path.split("/").pop())}">Tải</a>${copyBtn(`episodes/${ep.folder}/${t.path}`, "đường dẫn", "Path")}</span></figcaption>
    </figure></div>`).join("")}</div>` : `<p class="muted">Chưa có. <code>node pipeline/run.mjs thumbnail ${esc(ep.id)}</code></p>`}
    ${ep.thumbPreview ? `<div class="sub-head">Xem thử cỡ to + cỡ điện thoại</div><img class="preview-img" loading="lazy" src="${fileUrl(ep, ep.thumbPreview)}" data-zoom alt="Preview">` : ""}
  </section>`;
}

function shortCard(ep, s) {
  const p = ep.publish?.shorts?.[s.local] || {};
  return `<div class="short">
    <div class="media" data-short="${esc(s.file || "")}">
      ${s.coverExists ? `<img loading="lazy" decoding="async" src="${fileUrl(ep, s.cover, 480)}" alt="">` : ""}
      <span class="badge-part">PART ${s.part}</span>${s.seconds ? `<span class="badge-len">${s.seconds}s</span>` : ""}
      ${s.exists ? `<button type="button" class="play" aria-label="Phát Part ${s.part}"><span></span></button>` : ""}
    </div>
    <div class="body">
      <div class="name">Part ${s.part} · ${esc(s.name || "")}</div>
      ${s.title ? `<div class="s-title"><div class="s-title-head">${countBadge(s.title.length, 100)}${copyBtn(s.title, "tiêu đề Short")}</div>${esc(s.title)}</div>` : ""}
      ${s.description ? `<details><summary>Mô tả ${copyBtn(s.description, "mô tả Short")}</summary><div class="textbox">${esc(s.description)}</div></details>` : ""}
      <div class="meta-line">${s.from != null ? `${fmtDur(s.from)}–${fmtDur(s.to)} của video dài` : ""}${s.speed ? ` · ×${esc(s.speed)}` : ""}${s.coverFrame ? ` · khung bìa ${esc(s.coverFrame)}s` : ""}</div>
      <div class="pub" data-pub="short" data-local="${s.local}">
        ${segControl("status", p.status || "todo")}
        <input type="url" name="url" placeholder="Link Short" value="${esc(p.url || "")}">
        <span class="saved">Đã lưu</span>
      </div>
      ${shortYt(ep, s)}
    </div>
  </div>`;
}

function secShorts(ep) {
  return `<section class="sec" id="shorts">
    <div class="sec-head"><h2>Shorts</h2><span class="hint">9:16 · đăng theo thứ tự, đặt Related video = video dài</span></div>
    ${shortsBatch(ep)}
    ${ep.shorts.length ? `<div class="shorts">${ep.shorts.map((s) => shortCard(ep, s)).join("")}</div>` : `<p class="muted">Chưa có. <code>node pipeline/run.mjs shorts ${esc(ep.id)}</code></p>`}
    ${ep.coversPreview ? `<div class="sub-head">Bìa Shorts: điện thoại 9:16 / PC 2:3</div><img class="preview-img" loading="lazy" src="${fileUrl(ep, ep.coversPreview)}" data-zoom alt="Covers preview">` : ""}
  </section>`;
}

// H3 trailer Short: one 9:16 trailer per long video (pipeline/h3/trailer.mjs) — player, notes, the six covers to pick from
function secTrailer(ep) {
  const t = ep.trailer;
  const head = `<div class="sec-head"><h2>Trailer</h2><span class="hint">Short 9:16 giới thiệu video dài · đặt Related video = video dài</span></div>`;
  if (!t) return `<section class="sec" id="trailer">${head}<p class="muted">Chưa có. <code>node pipeline/run.mjs trailer ${esc(ep.id)}</code></p></section>`;
  const p = ep.publish?.trailer || {};
  const chosen = p.cover || "";
  const cover = t.covers.find((c) => c.variant === chosen) || t.covers[0];
  return `<section class="sec" id="trailer">${head}
    <div class="trailer">
      <div class="trailer-media">
        ${t.video ? `<video id="trailer-player" controls preload="metadata" playsinline poster="${cover ? fileUrl(ep, cover) : ""}" src="${fileUrl(ep, t.video)}"></video>
        <div class="filepath"><code>episodes/${esc(ep.folder)}/${esc(t.video.path)}</code>${copyBtn(`episodes/${ep.folder}/${t.video.path}`, "đường dẫn", "Copy path")}<span>${t.seconds ? `${t.seconds}s · ` : ""}${fmtSize(t.video.size)} · render ${fmtTime(t.video.mtime)}</span></div>`
          : `<p class="muted">Chưa render. <code>node pipeline/run.mjs trailer ${esc(ep.id)}</code></p>`}
      </div>
      <div class="trailer-body">
        ${t.title ? `<div class="s-title"><div class="s-title-head">Tiêu đề ${countBadge(t.title.length, 100)}${copyBtn(t.title, "tiêu đề trailer")}</div>${esc(t.title)}</div>` : `<p class="muted">Chưa có ghi chú. <code>node pipeline/h3/trailer.mjs notes ${esc(ep.id)}</code></p>`}
        ${t.description ? `<div class="sub-head">Mô tả ${countBadge(t.description.length, 5000)}${copyBtn(t.description, "mô tả trailer", "Copy mô tả")}</div><div class="textbox">${esc(t.description)}</div>` : ""}
        <div class="pub form-grid" data-pub="trailer" data-cover="${esc(chosen)}">
          <label>Trạng thái</label><div class="row">${segControl("status", p.status || "todo")}<span class="saved" id="saved-trailer">Đã lưu</span></div>
          <label for="tr-date">Ngày đăng</label><div class="row"><input id="tr-date" type="date" name="date" value="${esc(p.date || "")}" style="max-width:180px"></div>
          <label for="tr-url">Link Short</label><div class="row"><input id="tr-url" type="url" name="url" placeholder="https://youtube.com/shorts/…" value="${esc(p.url || "")}" style="flex:1;min-width:200px">${p.url ? `<a class="btn small" href="${esc(p.url)}" target="_blank" rel="noopener">Mở</a>` : ""}</div>
          <label for="tr-note">Ghi chú</label><textarea id="tr-note" name="note" placeholder="Giờ đăng, thumbnail đang test…">${esc(p.note || "")}</textarea>
        </div>
      </div>
    </div>
    <div class="sub-head">Thumbnail trailer — bấm để chọn bản sẽ đăng${chosen ? ` · <b>đã chọn ${esc(chosen)}</b>` : ""}</div>
    ${t.covers.length ? `<div class="trailer-covers">${t.covers.map((c) => `<div class="tcover${c.variant === chosen ? " chosen" : ""}" data-tcover="${c.variant}">
      <img loading="lazy" decoding="async" src="${fileUrl(ep, c, 400)}" alt="Thumbnail trailer ${c.variant}">
      <div class="tcover-cap"><span class="v">${c.variant === chosen ? "✓ " : ""}Bản ${c.variant}</span><span class="row"><button type="button" class="btn small" data-zoom-src="${fileUrl(ep, c)}">Xem</button><a class="btn small" href="${fileUrl(ep, c)}" download="${esc(c.path.split("/").pop())}">Tải</a></span></div>
    </div>`).join("")}</div>` : `<p class="muted">Chưa có thumbnail. <code>node pipeline/h3/trailer.mjs cover ${esc(ep.id)}</code></p>`}
    ${t.preview ? `<div class="sub-head">Xem thử: điện thoại 9:16 / PC 2:3</div><img class="preview-img" loading="lazy" src="${fileUrl(ep, t.preview)}" data-zoom alt="Trailer covers preview">` : ""}
  </section>`;
}

function secProgress(ep) {
  const icon = { done: "✓", partial: "…", todo: "" };
  return `<section class="sec" id="progress">
    <div class="sec-head"><h2>Tiến độ sản xuất</h2><span class="hint">${ep.steps.filter((s) => s.state === "done").length}/${ep.steps.length} bước xong</span></div>
    <div class="steps">${ep.steps.map((s, i) => `<div class="step ${s.state}"><span class="dot">${icon[s.state] || i + 1}</span><div><div class="lbl">${esc(s.label)}</div><div class="det">${esc(s.detail)}</div></div></div>`).join("")}</div>
  </section>`;
}

function secWarnings(ep) {
  const w = ep.warnings;
  return `<section class="sec" id="warnings">
    <div class="sec-head"><h2>Cảnh báo</h2>${w.length ? `<span class="hint">${w.length} mục</span>` : ""}</div>
    ${w.length ? `<div class="warns">${w.map((x) => `<div class="warn-row ${x.level}"><div>${esc(x.text)}
      ${x.fix ? `<div class="fix"><code>${esc(x.fix)}</code>${copyBtn(x.fix, "lệnh")}</div>` : ""}</div></div>`).join("")}</div>` : `<p class="ok-line">Không có cảnh báo.</p>`}
  </section>`;
}

function renderEpisode(id) {
  const ep = DATA.episodes.find((e) => e.id === id);
  if (!ep) {
    app.innerHTML = `<p class="empty">Không tìm thấy tập ${esc(id)}. <a href="#/">← Về trang chính</a></p>`;
    return;
  }
  const other = ep.other && DATA.episodes.find((e) => e.id === ep.other);
  const e = errCount(ep), w = warnCount(ep);
  const toc = [
    ["video", "Video"], ["publish", "Đăng tải"], ["youtube", "YouTube API"], ["titles", "Tiêu đề"], ["description", "Mô tả"], ["tags", "Tags"],
    ["thumbs", "Thumbnail", ep.thumbs.length], ["shorts", "Shorts", ep.shorts.length], ...(ep.trailer ? [["trailer", "Trailer", ep.trailer.covers.length ? `${ep.trailer.covers.length} thumb` : ""]] : []), ["progress", "Tiến độ", `${ep.steps.filter((s) => s.state === "done").length}/${ep.steps.length}`],
    ["warnings", "Cảnh báo", w ? `<span class="n ${e ? "error" : "warn"}">${w}</span>` : ""],
  ];
  app.innerHTML = `
    ${ep.supersededBy ? `<div class="banner">Bản cũ (2 tập) — câu chuyện này đã gộp thành 1 video. <a href="#/ep/${encodeURIComponent(ep.supersededBy)}">Mở ${esc(ep.supersededBy)} →</a></div>` : ""}
    <div class="crumbs"><a href="#/${ep.method.toLowerCase()}">${METHOD[ep.method]?.name || ep.method}</a><span>/</span><span>${esc(ep.story)} · ${esc(ep.job || "")} × ${esc(ep.world || "")}</span></div>
    <header class="ep-head">
      <div>
        <div class="eyebrow">${esc(ep.id)} · ${ep.oneVideo ? "1 video" : `Ep. ${esc(ep.ep ?? "?")}${ep.epTitle ? ` ${esc(ep.epTitle)}` : ""}`}${ep.days ? ` · Day ${esc(ep.days.replace("-", "–"))}` : ""}</div>
        <h1>${esc(ep.title)}</h1>
        <div class="meta">
          <span class="badge ${ep.method.toLowerCase()}">${ep.method}</span>
          <span>${fmtDur(ep.duration)}</span>
          ${ep.final ? `<span>render ${fmtTime(ep.final.mtime)}</span>` : `<span>chưa render</span>`}
          ${ep.lockedOn ? `<span>kịch bản khóa ${esc(ep.lockedOn)}</span>` : ""}
          <span class="pill ${pub(ep)}">${STATUS[pub(ep)]}</span>
        </div>
      </div>
      <div class="actions">
        <button class="btn" data-open="">Mở thư mục</button>
        <button class="btn" data-open="renders">Mở renders</button>
        ${ep.studio ? `<button class="btn" data-studio="video" title="Mở project HyperFrames của video trong Studio">Mở Studio</button>` : ""}
        ${ep.trailerStudio ? `<button class="btn" data-studio="trailer" title="Mở project HyperFrames của trailer trong Studio">Studio trailer</button>` : ""}
        ${ep.sourceDoc ? `<a class="btn" href="${esc(ep.sourceDoc)}" target="_blank" rel="noopener">Kịch bản</a>` : ""}
        ${other && !ep.supersededBy ? `<a class="btn primary" href="#/ep/${encodeURIComponent(other.id)}">Ep. ${esc(other.ep)} ${esc(other.epTitle || "")} →</a>` : ""}
      </div>
    </header>
    <div class="ep-layout">
      <nav class="toc">${toc.map(([k, label, n]) => `<a href="#/ep/${encodeURIComponent(ep.id)}/${k}" data-goto="${k}">${label}${n === undefined || n === "" ? "" : String(n).startsWith("<") ? n : `<span class="n">${n}</span>`}</a>`).join("")}</nav>
      <div>
        ${secVideo(ep)}${secPublish(ep)}${secYoutube(ep)}${secTitles(ep)}${secDescription(ep)}${secTags(ep)}${secThumbs(ep)}${secShorts(ep)}${secTrailer(ep)}${secProgress(ep)}${secWarnings(ep)}
      </div>
    </div>`;
  wireEpisode(ep);
}

// ── episode interactions ─────────────────────────────────────────────────
async function savePublish(ep, body, savedEl) {
  try {
    const r = await fetch(`/api/publish/${encodeURIComponent(ep.id)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error((await r.json()).error || r.status);
    ep.publish = await r.json();
    if (savedEl) {
      savedEl.classList.add("show");
      clearTimeout(savedEl.t);
      savedEl.t = setTimeout(() => savedEl.classList.remove("show"), 1400);
    }
  } catch (e) {
    toast(`Không lưu được: ${e.message}`);
  }
}

function pubPayload(box) {
  const entry = {};
  const on = box.querySelector(".seg button.on");
  if (on) entry.status = on.dataset.v;
  for (const el of box.querySelectorAll("input, textarea")) entry[el.name] = el.value;
  if (box.dataset.pub === "trailer") return { trailer: { ...entry, cover: box.dataset.cover || "" } };
  return box.dataset.pub === "video" ? { video: entry } : { shorts: { [box.dataset.local]: entry } };
}

function wireEpisode(ep) {
  const player = document.getElementById("player");
  // video source toggle (final / clean twin)
  document.getElementById("vsrc")?.addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-src]");
    if (!b || b.classList.contains("on")) return;
    const f = b.dataset.src === "clean" ? ep.clean : ep.final;
    const t = player.currentTime;
    player.src = fileUrl(ep, f);
    player.addEventListener("loadedmetadata", () => { player.currentTime = t; }, { once: true });
    document.querySelectorAll("#vsrc button").forEach((x) => x.classList.toggle("on", x === b));
    document.getElementById("vpath").textContent = `episodes/${ep.folder}/${f.path}`;
    document.getElementById("vmeta").textContent = `${fmtSize(f.size)} · render ${fmtTime(f.mtime)}`;
  });

  for (const box of app.querySelectorAll("[data-pub]")) {
    const saved = box.dataset.pub === "video" ? document.getElementById("saved-video") : box.dataset.pub === "trailer" ? document.getElementById("saved-trailer") : box.querySelector(".saved");
    box.addEventListener("click", (ev) => {
      const b = ev.target.closest(".seg button");
      if (!b) return;
      b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      // marking as published fills today's date when none is set
      const date = box.querySelector('input[name="date"]');
      if (b.dataset.v === "published" && date && !date.value) date.value = new Date().toISOString().slice(0, 10);
      savePublish(ep, pubPayload(box), saved).then(() => box.dataset.pub === "video" && refreshHeadPill(ep));
    });
    box.addEventListener("change", (ev) => {
      if (ev.target.matches("input, textarea")) savePublish(ep, pubPayload(box), saved);
    });
  }

  app.addEventListener("click", onEpisodeClick);
  app._ep = ep;
  updateJobs();
}

function refreshHeadPill(ep) {
  const pill = app.querySelector(".ep-head .meta .pill");
  if (pill) {
    pill.className = `pill ${pub(ep)}`;
    pill.textContent = STATUS[pub(ep)];
  }
}

function onEpisodeClick(ev) {
  const ep = app._ep;
  if (!ep) return;
  const seek = ev.target.closest("[data-seek]");
  if (seek) {
    const p = document.getElementById("player");
    p.currentTime = Number(seek.dataset.seek);
    p.play();
    return;
  }
  const tc = ev.target.closest("[data-tcover]");
  if (tc && !ev.target.closest("a, button")) {
    const box = app.querySelector('[data-pub="trailer"]');
    box.dataset.cover = tc.dataset.tcover;
    app.querySelectorAll("[data-tcover]").forEach((x) => {
      x.classList.toggle("chosen", x === tc);
      x.querySelector(".v").textContent = `${x === tc ? "✓ " : ""}Bản ${x.dataset.tcover}`;
    });
    const player = document.getElementById("trailer-player");
    if (player) player.poster = tc.querySelector("img").src;
    savePublish(ep, pubPayload(box), document.getElementById("saved-trailer")).then(() => toast(`Đã chọn thumbnail trailer ${tc.dataset.tcover}`));
    return;
  }
  const play = ev.target.closest(".short .play");
  if (play) {
    const media = play.closest(".media");
    const s = ep.shorts.find((x) => x.file === media.dataset.short);
    app.querySelectorAll(".short video").forEach((v) => v.pause());
    media.innerHTML = `<video controls autoplay playsinline src="${fileUrl(ep, s.file)}"></video>`;
    return;
  }
  if (onYtClick(ev, ep)) return;
  const open = ev.target.closest("[data-open]");
  if (open) {
    fetch(`/api/open/${encodeURIComponent(ep.id)}${open.dataset.open ? `?sub=${open.dataset.open}` : ""}`, { method: "POST" });
    toast("Đang mở thư mục…");
    return;
  }
  // HyperFrames Studio (owner 2026-10-29): the tab opens at once (no popup block) and goes to the Studio once it answers
  const studio = ev.target.closest("[data-studio]");
  if (studio) {
    const w = window.open("about:blank", "_blank");
    if (w) w.document.write(`<body style="font:16px system-ui;background:#0e1014;color:#e8eaef;padding:40px">Đang mở HyperFrames Studio cho ${esc(ep.id)}… (lần đầu khoảng 10–30 giây)</body>`);
    toast("Đang mở Studio…");
    studio.disabled = true;
    fetch(`/api/studio/${encodeURIComponent(ep.id)}?which=${studio.dataset.studio}`, { method: "POST" })
      .then((r) => r.json())
      .then((r) => {
        if (r.error) throw new Error(r.error);
        if (w) w.location = r.url;
        else window.open(r.url, "_blank");
        toast(r.reused ? "Studio đang chạy — đã mở lại" : "Studio đã mở");
      })
      .catch((e) => {
        if (w) w.close();
        toast(`Không mở được Studio: ${e.message}`);
      })
      .finally(() => (studio.disabled = false));
    return;
  }
  const go = ev.target.closest("[data-goto]");
  if (go) {
    ev.preventDefault();
    document.getElementById(go.dataset.goto)?.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", go.getAttribute("href"));
  }
}

// ── YouTube API (upload, schedule, status) ───────────────────────────────
const PRIV = { private: "Riêng tư", unlisted: "Không công khai", public: "Công khai" };
const privSelect = (v = "private") => `<select name="privacy">${Object.entries(PRIV).map(([k, l]) => `<option value="${k}"${k === v ? " selected" : ""}>${l}</option>`).join("")}</select>`;
const pad2 = (n) => String(n).padStart(2, "0");
/** ISO → value of a datetime-local input (local time). */
const localInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
const fmtLocal = (iso) => localInput(iso).replace("T", " ");
const ytConnected = () => !!YT.status?.connected;
const jobFor = (ep, target) => [...YT.jobs].reverse().find((j) => j.ep === ep.id && String(j.target) === String(target));
const jobActive = (j) => j && (j.state === "queued" || j.state === "running");

async function loadYt() {
  try {
    const [s, j] = await Promise.all([fetch("/api/yt/status", { cache: "no-store" }), fetch("/api/yt/jobs", { cache: "no-store" })]);
    YT.status = await s.json();
    YT.jobs = await j.json();
  } catch {
    YT.status = null;
  }
  renderYtChip();
  if (YT.jobs.some(jobActive)) pollJobs();
}

function renderYtChip() {
  const el = document.getElementById("ytchip");
  if (!el) return;
  const st = YT.status;
  if (!st) { el.innerHTML = ""; return; }
  if (!st.configured) el.innerHTML = `<span class="ytchip off" title="Chưa có OAuth client: ref &amp; docs/.secrets/youtube_client_secret.json">YouTube API: chưa cài</span>`;
  else if (!st.connected) el.innerHTML = `<a class="btn small primary" href="/api/yt/auth">Kết nối YouTube</a>`;
  else el.innerHTML = `<button type="button" class="ytchip on" id="ytdisconnect" title="Đã kết nối ${esc(st.channel?.title || "")} · bấm để ngắt kết nối">
      ${st.channel?.thumbnail ? `<img src="${esc(st.channel.thumbnail)}" alt="" referrerpolicy="no-referrer">` : ""}<span>${esc(st.channel?.title || "YouTube")}</span>${st.expires_at ? `<small class="${Date.parse(st.expires_at) - Date.now() < 86400000 ? "soon" : ""}" title="App OAuth đang ở chế độ Testing: token hết hạn sau 7 ngày, bấm Kết nối lại khi hết">kết nối lại trước ${esc(fmtLocal(st.expires_at).slice(5, 10).split("-").reverse().join("/"))}</small>` : ""}</button>`;
}

function jobHtml(j) {
  if (!j) return "";
  if (j.state === "queued") return `<div class="jobline">Đang chờ tới lượt tải lên…</div>`;
  if (j.state === "running") {
    const pc = j.total ? Math.floor((j.sent / j.total) * 100) : 0;
    const secs = j.started && j.sent ? (Date.now() - j.started) / 1000 : 0;
    const eta = secs > 3 && j.sent < j.total ? Math.round(((j.total - j.sent) / j.sent) * secs) : null;
    return `<div class="jobline"><div class="bar"><i style="width:${pc}%"></i></div>
      <span>${esc(j.step)} · ${pc}%${j.total ? ` · ${fmtSize(j.sent)} / ${fmtSize(j.total)}` : ""}${eta != null ? ` · còn ~${fmtDur(eta)}` : ""}</span></div>`;
  }
  if (j.state === "error") return `<div class="jobline err">Lỗi: ${esc(j.error)}</div>`;
  return `<div class="jobline ok">✓ Đã tải lên <a href="${esc(j.url)}" target="_blank" rel="noopener">${esc(j.url)}</a>${(j.warnings || []).map((w) => `<div class="err">${esc(w)}</div>`).join("")}</div>`;
}

function ytStateLine(y) {
  if (y.gone) return `<span class="pill error">Không còn trên YouTube</span>`;
  const st = y.privacy === "public" ? "published" : y.publishAt ? "scheduled" : "uploaded";
  return `<span class="pill ${st}">${PRIV[y.privacy] || esc(y.privacy)}</span>
    ${y.publishAt && y.privacy !== "public" ? `<span>tự công khai lúc <b>${esc(fmtLocal(y.publishAt))}</b></span>` : ""}
    ${y.processing && y.processing !== "succeeded" ? `<span>xử lý: ${esc(y.processing)}</span>` : ""}
    ${y.problem ? `<span class="err">${esc(y.problem)}</span>` : ""}`;
}

function changeStatusRow(target, y) {
  return `<div class="row yt-change" data-ytform="${target}">
    ${privSelect(y.privacy)}
    <input type="datetime-local" name="at" value="${esc(y.privacy !== "public" ? localInput(y.publishAt) : "")}" title="Hẹn giờ công khai (để trống = theo chế độ bên cạnh)">
    <button type="button" class="btn small" data-yt="setstatus" data-target="${target}">Cập nhật</button>
  </div>`;
}

function secYoutube(ep) {
  const st = YT.status;
  const head = `<div class="sec-head"><h2>YouTube API</h2>${st?.channel ? `<span class="hint">kênh ${esc(st.channel.title)}</span>` : ""}</div>`;
  if (!st) return `<section class="sec" id="youtube">${head}<p class="muted">Không đọc được trạng thái YouTube API.</p></section>`;
  if (!st.configured) return `<section class="sec" id="youtube">${head}<p class="muted">Chưa cài OAuth client. Đặt file <code>youtube_client_secret.json</code> (loại Desktop, tải từ Google Cloud Console) vào <code>ref &amp; docs/.secrets/</code> rồi bấm Làm mới.</p></section>`;
  if (!st.connected) return `<section class="sec" id="youtube">${head}<p class="muted">Chưa kết nối kênh. <a class="btn small primary" href="/api/yt/auth">Kết nối YouTube</a></p></section>`;
  if (!ep.final) return `<section class="sec" id="youtube">${head}<p class="muted">Chưa render video.</p></section>`;
  const y = ep.publish?.video?.yt;
  const long = st.channel?.longUploads && st.channel.longUploads !== "allowed" && (ep.duration || 0) > 900
    ? `<p class="note err">Kênh chưa được tải video dài hơn 15 phút (${esc(st.channel.longUploads)}) — xác minh kênh tại youtube.com/verify trước.</p>` : "";
  const thumbSel = (name) => `<select name="${name}">${ep.thumbs.map((t) => `<option value="${t.variant}"${t.variant === (y?.thumb || "A") ? " selected" : ""}>Bản ${t.variant}</option>`).join("") || `<option value="">(chưa có)</option>`}</select>`;
  let body;
  if (y?.videoId && !y.gone) {
    body = `<div class="yt-done">
      <div class="row"><a class="ytlink" href="${esc(ep.publish.video.url)}" target="_blank" rel="noopener">${esc(ep.publish.video.url)}</a>${ytStateLine(y)}</div>
      <p class="note">“${esc(y.title)}” · tải lên ${esc(fmtTime(y.uploadedAt))}${y.thumb ? ` · thumbnail ${esc(y.thumb)}` : ""}${y.syncedAt ? ` · đồng bộ ${esc(fmtLocal(y.syncedAt))}` : ""}</p>
      <div class="sub-head">Đổi chế độ / giờ công khai</div>${changeStatusRow("video", y)}
      <div class="sub-head">Thumbnail trên YouTube</div>
      <div class="row" data-ytform="video">${thumbSel("variant")}<button type="button" class="btn small" data-yt="thumb" data-target="video">Đặt thumbnail</button>
        <button type="button" class="btn small" data-yt="sync">Đồng bộ trạng thái</button></div>
    </div>`;
  } else {
    const titles = ep.youtube?.titles || [];
    body = `<div class="form-grid" data-ytform="video">
      <label>Tiêu đề</label><select name="title">${titles.map((t, i) => `<option value="${i + 1}"${t.formula ? " selected" : ""}>${esc(t.text)}</option>`).join("")}</select>
      <label>Thumbnail</label><div>${thumbSel("thumb")}</div>
      <label>Chế độ</label><div>${privSelect("private")}</div>
      <label>Hẹn giờ công khai</label><div class="row"><input type="datetime-local" name="at" style="max-width:230px">
        <span class="hint">trống = đăng theo chế độ trên · có giờ = riêng tư tới giờ đó rồi YouTube tự công khai</span></div>
      <label></label><div class="row"><button type="button" class="btn primary" data-yt="upload" data-target="video">Tải video lên YouTube</button>
        <span class="hint">${fmtSize(ep.final.size)} · mô tả, tags, chương lấy từ ghi chú YouTube ở dưới</span></div>
    </div>`;
  }
  return `<section class="sec" id="youtube">${head}${long}${body}<div class="job" data-job="video"></div>
    <p class="note">Mỗi ngày tối đa ~100 lượt tải lên qua API. Không đặt được "Related video" cho Shorts qua API — làm tay trong YouTube Studio.</p></section>`;
}

function shortYt(ep, s) {
  if (!ytConnected()) return "";
  const y = ep.publish?.shorts?.[s.local]?.yt;
  if (y?.videoId && !y.gone) return `<div class="yt-mini">
      <div class="row"><a class="ytlink" href="${esc(ep.publish.shorts[s.local].url)}" target="_blank" rel="noopener">YouTube ↗</a>${ytStateLine(y)}</div>
      <details><summary>Đổi chế độ / giờ</summary>${changeStatusRow(s.local, y)}</details></div>`;
  if (!s.exists) return "";
  return `<div class="yt-mini" data-ytform="${s.local}">
      <div class="row"><input type="datetime-local" name="at" title="Hẹn giờ công khai (trống = theo chế độ)">${privSelect("private")}</div>
      <button type="button" class="btn small primary" data-yt="upload" data-target="${s.local}">Tải Short lên YouTube</button>
      <div class="job" data-job="${s.local}"></div></div>`;
}

function shortsBatch(ep) {
  if (!ytConnected()) return "";
  const left = ep.shorts.filter((s) => s.exists && !(ep.publish?.shorts?.[s.local]?.yt?.videoId && !ep.publish.shorts[s.local].yt.gone));
  if (!left.length) return "";
  const t = new Date(Date.now() + 86400000);
  t.setHours(19, 0, 0, 0);
  return `<div class="yt-batch" data-ytform="batch">
    <b>Lên lịch cả loạt</b> ${left.length} Short chưa tải lên: Short đầu lúc
    <input type="datetime-local" name="at" value="${localInput(t.toISOString())}"> rồi cứ mỗi
    <input type="number" name="every" value="24" min="1" max="168" style="width:64px"> giờ một Short
    <button type="button" class="btn small primary" data-yt="batch">Tải lên + hẹn giờ</button>
  </div>`;
}

function updateJobs() {
  const ep = app._ep;
  if (!ep) return;
  for (const el of app.querySelectorAll("[data-job]")) {
    const j = jobFor(ep, el.dataset.job);
    el.innerHTML = jobHtml(j);
    const btn = el.closest("[data-ytform], .sec, .yt-mini")?.querySelector('[data-yt="upload"]');
    if (btn) btn.disabled = jobActive(j);
  }
}

async function pollJobs() {
  if (pollJobs.t) return;
  const tick = async () => {
    const before = new Map(YT.jobs.map((j) => [j.id, j.state]));
    try { YT.jobs = await (await fetch("/api/yt/jobs", { cache: "no-store" })).json(); } catch { /* server restarting */ }
    const finished = YT.jobs.some((j) => jobActive({ state: before.get(j.id) }) && !jobActive(j));
    if (finished) await rerender();
    else updateJobs();
    pollJobs.t = YT.jobs.some(jobActive) ? setTimeout(tick, 1500) : null;
  };
  pollJobs.t = setTimeout(tick, 800);
}

/** Re-read the episodes and redraw the open page where it was (after an upload / status change). */
async function rerender() {
  const y = window.scrollY;
  await load();
  delete app.dataset.ep;
  route();
  window.scrollTo(0, y);
}

async function ytPost(url, body) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.status);
  return j;
}

const formVals = (box) => Object.fromEntries([...box.querySelectorAll("input, select")].map((el) => [el.name, el.value]));
const toIso = (v) => (v ? new Date(v).toISOString() : "");

function onYtClick(ev, ep) {
  const b = ev.target.closest("[data-yt]");
  if (!b) return false;
  const act = b.dataset.yt;
  const box = b.closest("[data-ytform]") || b.closest(".sec");
  const v = box ? formVals(box) : {};
  const target = b.dataset.target;
  const ch = YT.status?.channel?.title || "kênh";
  const run = async (fn, okMsg) => {
    b.disabled = true;
    try {
      await fn();
      if (okMsg) toast(okMsg);
    } catch (e) {
      alert(`Không thực hiện được:\n${e.message}`);
    }
    b.disabled = false;
  };
  if (act === "upload") {
    const what = target === "video" ? "video dài" : `Short Part ${ep.shorts.find((s) => String(s.local) === target)?.part ?? target}`;
    const mode = v.at ? `riêng tư, tự công khai lúc ${v.at.replace("T", " ")}` : PRIV[v.privacy] || v.privacy;
    if (!confirm(`Tải ${what} lên kênh "${ch}"?\nChế độ: ${mode}`)) return true;
    run(async () => {
      const jobs = await ytPost(`/api/yt/upload/${encodeURIComponent(ep.id)}`, { target, privacy: v.privacy, at: toIso(v.at), title: v.title, thumb: v.thumb });
      YT.jobs.push(...jobs.filter((j) => !YT.jobs.some((x) => x.id === j.id)));
      updateJobs();
      pollJobs();
    }, "Đã đưa vào hàng đợi tải lên");
    return true;
  }
  if (act === "batch") {
    const start = v.at ? new Date(v.at).getTime() : NaN;
    const every = Number(v.every) || 24;
    if (Number.isNaN(start)) { alert("Chọn giờ cho Short đầu tiên"); return true; }
    const left = ep.shorts.filter((s) => s.exists && !(ep.publish?.shorts?.[s.local]?.yt?.videoId && !ep.publish.shorts[s.local].yt.gone)).sort((a, c) => a.local - c.local);
    const items = left.map((s, i) => ({ target: s.local, at: new Date(start + i * every * 3600000).toISOString(), part: s.part }));
    const list = items.map((x) => `Part ${x.part}: ${fmtLocal(x.at)}`).join("\n");
    if (!confirm(`Tải ${items.length} Short lên kênh "${ch}", riêng tư rồi tự công khai:\n${list}`)) return true;
    run(async () => {
      const jobs = await ytPost(`/api/yt/upload/${encodeURIComponent(ep.id)}`, { items: items.map(({ target: t, at }) => ({ target: t, at })) });
      YT.jobs.push(...jobs.filter((j) => !YT.jobs.some((x) => x.id === j.id)));
      updateJobs();
      pollJobs();
    }, `Đã xếp ${items.length} Short vào hàng đợi`);
    return true;
  }
  if (act === "setstatus") {
    const mode = v.at ? `riêng tư, tự công khai lúc ${v.at.replace("T", " ")}` : PRIV[v.privacy];
    if (!confirm(`Đổi trên YouTube thành: ${mode}?`)) return true;
    run(async () => { await ytPost(`/api/yt/setstatus/${encodeURIComponent(ep.id)}`, { target, privacy: v.privacy, at: toIso(v.at) }); await rerender(); }, "Đã cập nhật trên YouTube");
    return true;
  }
  if (act === "thumb") {
    run(async () => { await ytPost(`/api/yt/thumb/${encodeURIComponent(ep.id)}`, { target, variant: v.variant }); await rerender(); }, `Đã đặt thumbnail ${v.variant}`);
    return true;
  }
  if (act === "sync") {
    run(async () => { await ytPost(`/api/yt/sync/${encodeURIComponent(ep.id)}`); await rerender(); }, "Đã đồng bộ từ YouTube");
    return true;
  }
  return false;
}

document.addEventListener("click", async (ev) => {
  if (!ev.target.closest("#ytdisconnect")) return;
  if (!confirm(`Ngắt kết nối kênh "${YT.status?.channel?.title || ""}" khỏi dashboard?`)) return;
  await fetch("/api/yt/disconnect", { method: "POST" });
  await rerender();
  toast("Đã ngắt kết nối YouTube");
});

// ── global: copy buttons, lightbox, routing ──────────────────────────────
document.addEventListener("click", (ev) => {
  const c = ev.target.closest("[data-copy]");
  if (c) {
    ev.preventDefault();
    ev.stopPropagation();
    const item = COPY.get(c.dataset.copy);
    if (item) copy(item.text, item.what);
    return;
  }
  const z = ev.target.closest("[data-zoom], [data-zoom-src]");
  if (z) {
    lightbox.querySelector("img").src = z.dataset.zoomSrc || z.src;
    lightbox.hidden = false;
  }
}, true);
lightbox.addEventListener("click", () => { lightbox.hidden = true; });
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") lightbox.hidden = true; });

function route() {
  // a hash change while the first /api/episodes load is still running: load().then(route) renders it
  if (!DATA) return;
  const h = location.hash.replace(/^#\/?/, "");
  const [kind, id, sec] = h.split("/").map(decodeURIComponent);
  // again once the pictures above have loaded (preview images have no fixed height and push the section down)
  const scrollTo = () => sec && [0, 700, 1600].forEach((ms) => setTimeout(() => document.getElementById(sec)?.scrollIntoView({ block: "start" }), ms));
  // same episode, another section: keep the page (player position, open details) and just scroll
  if (kind === "ep" && id && app.dataset.ep === id) return scrollTo();
  app.removeEventListener("click", onEpisodeClick);
  app._ep = null;
  COPY.clear();
  if (kind === "ep" && id) {
    setTab(null);
    renderEpisode(id);
    app.dataset.ep = id;
    window.scrollTo(0, 0);
    scrollTo();
    document.title = `${id} · SBP Studio`;
    return;
  }
  delete app.dataset.ep;
  const tab = ["h1", "h2"].includes(kind) ? kind : "all";
  setTab(tab);
  renderHome(tab);
  wireHome();
  document.title = "SBP Studio";
}

function setTab(tab) {
  document.querySelectorAll("#tabs a").forEach((a) => a.classList.toggle("on", a.dataset.tab === tab));
}

document.getElementById("refresh").addEventListener("click", async () => {
  await load(true);
  delete app.dataset.ep;
  route();
  toast("Đã đọc lại các tập");
});
window.addEventListener("hashchange", route);

const snap = lsGet(SNAP_KEY);
if (snap?.episodes) {
  DATA = { ...snap, stale: true };
  route();
}
load().then(() => {
  // redraw with the live data, keeping the scroll and an open video page's player untouched when nothing changed
  if (snap?.episodes && JSON.stringify(snap.episodes) === JSON.stringify(DATA.episodes)) {
    const info = app.querySelector(".scaninfo");
    if (info) info.textContent = `Đọc lúc ${new Date(DATA.scanned_at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} · ${DATA.scan_ms} ms · ${DATA.rescanned} tập đọc lại`;
    renderYtChip();
    return;
  }
  const y = window.scrollY;
  delete app.dataset.ep;
  route();
  window.scrollTo(0, y);
}).catch((e) => {
  if (!snap?.episodes) app.innerHTML = `<p class="empty">Không đọc được dữ liệu: ${esc(e.message)}</p>`;
  else toast(`Không đọc được dữ liệu mới: ${e.message}`);
});
