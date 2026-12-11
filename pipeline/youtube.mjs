// YouTube Data API v3: connect the channel (OAuth), upload the long video and the Shorts with the exact text of the
// upload notes, set the thumbnail / Short cover, schedule (private + publishAt), change status later, sync back.
//
//   node pipeline/youtube.mjs auth                      connect the channel (opens the Google consent page in the browser)
//   node pipeline/youtube.mjs whoami                    which channel is connected (+ long-upload permission)
//   node pipeline/youtube.mjs upload <ID> [--short N] [--privacy private|unlisted|public] [--at 2026-10-21T19:00]
//                                       [--title 1|2|3] [--thumb A-H] [--force]
//   node pipeline/youtube.mjs sync <ID>                 read back every uploaded video's status into publish.json
//
// The dashboard (pipeline/dashboard.mjs) imports the same functions: connect, upload with progress, schedule, sync.
// Secrets (never print or commit them): ref & docs/.secrets/youtube_client_secret.json (OAuth client, Desktop type,
// downloaded from Google Cloud Console) and youtube_token.json (refresh token written by `auth`).
// Quota (2026): videos.insert has its own bucket, 100 uploads/day; thumbnails.set 50 + videos.list 1 unit of 10 000/day.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ROOT, episodeDir, loadConfig, readJson, writeJson, parseArgs, isH3Episode } from "./lib/common.mjs";
import { parseYoutubeMd, parseShortsMd, splitTags } from "./lib/upload-notes.mjs";

const SECRETS = path.join(ROOT, "ref & docs", ".secrets");
const CLIENT_FILE = path.join(SECRETS, "youtube_client_secret.json");
const TOKEN_FILE = path.join(SECRETS, "youtube_token.json");
const API = "https://www.googleapis.com/youtube/v3";
const UPLOAD = "https://www.googleapis.com/upload/youtube/v3";
const SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube"];
const CHUNK = 32 * 1024 * 1024; // resumable chunks: a multiple of 256 KiB
const THUMB_MAX = 2 * 1024 * 1024; // thumbnails.set limit

export const PRIVACY = ["private", "unlisted", "public"];

function apiCfg() {
  const y = loadConfig().youtube?.api || {};
  return {
    // Google login hint: kept out of the (public) repo — set SBP_YT_ACCOUNT on this machine
    account: process.env.SBP_YT_ACCOUNT || (y.account && y.account.includes("@") ? y.account : null),
    category_id: String(y.category_id || "1"), // 1 = Film & Animation
    language: y.language || "en",
    synthetic_media: !!y.synthetic_media, // "Altered/synthetic content: No" — stylised animation, nothing realistic
    notify_subscribers: y.notify_subscribers !== false,
    playlists: y.playlists || {}, // { "<world id>": "<playlist id>" } → the long video is added after upload
    // consent app still "Testing" (Google needs a homepage + privacy policy URL to publish it): refresh tokens die after 7 days
    consent_testing: y.consent_testing !== false,
  };
}

// ── OAuth (installed-app flow, loopback redirect + PKCE) ──────────────────────────────────────────────────────────
function clientFile() {
  if (fs.existsSync(CLIENT_FILE)) return CLIENT_FILE;
  // the file as Google names it on download (client_secret_<id>.apps.googleusercontent.com.json)
  const hit = fs.existsSync(SECRETS) && fs.readdirSync(SECRETS).find((f) => /^client_secret.*\.json$/i.test(f));
  return hit ? path.join(SECRETS, hit) : null;
}

function client() {
  const f = clientFile();
  if (!f) throw Object.assign(new Error("Chưa có OAuth client: đặt file client_secret.json (loại Desktop) vào ref & docs/.secrets/youtube_client_secret.json"), { code: "NO_CLIENT" });
  const j = readJson(f);
  const c = j.installed || j.web;
  if (!c?.client_id) throw new Error(`${path.basename(f)} không phải OAuth client JSON`);
  return c;
}

const b64url = (buf) => buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const pending = new Map(); // state → { verifier, redirectUri, at }

/** The Google consent URL; the redirect comes back to `redirectUri` (http://127.0.0.1:<port>/… or http://localhost:<port>/…). */
export function authUrl(redirectUri) {
  const c = client();
  const state = b64url(crypto.randomBytes(18));
  const verifier = b64url(crypto.randomBytes(48));
  pending.set(state, { verifier, redirectUri, at: Date.now() });
  const q = new URLSearchParams({
    client_id: c.client_id, redirect_uri: redirectUri, response_type: "code", scope: SCOPES.join(" "),
    access_type: "offline", prompt: "consent", include_granted_scopes: "true", state,
    code_challenge: b64url(crypto.createHash("sha256").update(verifier).digest()), code_challenge_method: "S256",
  });
  const account = apiCfg().account;
  if (account) q.set("login_hint", account);
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

/** Second half of the flow: the `code` + `state` Google sent to the redirect → token file + the connected channel. */
export async function finishAuth(code, state) {
  const p = pending.get(state);
  if (!p) throw new Error("Phiên đăng nhập không khớp hoặc đã hết hạn — bấm Kết nối lại");
  pending.delete(state);
  const c = client();
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: c.client_id, client_secret: c.client_secret || "", code_verifier: p.verifier, grant_type: "authorization_code", redirect_uri: p.redirectUri }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Google từ chối mã đăng nhập: ${j.error_description || j.error || r.status}`);
  if (!j.refresh_token) throw new Error("Google không trả refresh token — gỡ quyền app ở myaccount.google.com/permissions rồi kết nối lại");
  saveToken({ refresh_token: j.refresh_token, access_token: j.access_token, expiry: Date.now() + (j.expires_in - 60) * 1000, scope: j.scope, connected_at: new Date().toISOString() });
  const ch = await whoami();
  saveToken({ ...readToken(), channel: ch });
  return ch;
}

const readToken = () => readJson(TOKEN_FILE, null);
function saveToken(t) {
  fs.mkdirSync(SECRETS, { recursive: true });
  writeJson(TOKEN_FILE, t);
}

export async function accessToken() {
  const t = readToken();
  if (!t?.refresh_token) throw Object.assign(new Error("Chưa kết nối kênh YouTube — bấm \"Kết nối YouTube\" trên dashboard (hoặc node pipeline/youtube.mjs auth)"), { code: "NO_TOKEN" });
  if (t.access_token && t.expiry > Date.now()) return t.access_token;
  const c = client();
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.client_id, client_secret: c.client_secret || "", refresh_token: t.refresh_token, grant_type: "refresh_token" }),
  });
  const j = await r.json();
  if (!r.ok) {
    // a dead token is removed so the dashboard shows "Kết nối YouTube" again
    if (j.error === "invalid_grant" && fs.existsSync(TOKEN_FILE)) fs.unlinkSync(TOKEN_FILE);
    // invalid_grant = revoked, or the consent screen is still in "Testing" (refresh tokens die after 7 days)
    throw Object.assign(new Error(`Token YouTube hết hiệu lực (${j.error_description || j.error}) — kết nối lại`), { code: j.error === "invalid_grant" ? "NO_TOKEN" : "TOKEN" });
  }
  saveToken({ ...t, access_token: j.access_token, expiry: Date.now() + (j.expires_in - 60) * 1000 });
  return j.access_token;
}

/** Connection state for the dashboard (no secrets). */
export function connection() {
  const t = readToken();
  const testing = apiCfg().consent_testing && t?.connected_at;
  return {
    configured: !!clientFile(), connected: !!t?.refresh_token, channel: t?.channel || null, connected_at: t?.connected_at || null, account: apiCfg().account,
    expires_at: testing ? new Date(Date.parse(t.connected_at) + 7 * 86400000).toISOString() : null,
  };
}

export function disconnect() {
  const t = readToken();
  if (t?.refresh_token) fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(t.refresh_token)}`, { method: "POST" }).catch(() => {});
  if (fs.existsSync(TOKEN_FILE)) fs.unlinkSync(TOKEN_FILE);
}

async function apiError(r) {
  let j = null;
  try { j = await r.json(); } catch { /* not json */ }
  const e = j?.error;
  const reason = e?.errors?.[0]?.reason || e?.status || "";
  const hint = {
    quotaExceeded: "hết quota hôm nay (reset 0h giờ Thái Bình Dương ≈ 14–15h Việt Nam)",
    uploadLimitExceeded: "kênh đã chạm giới hạn số video tải lên trong ngày",
    forbidden: "tài khoản không có quyền với video/kênh này",
    youtubeSignupRequired: "tài khoản Google này chưa có kênh YouTube",
    invalidPublishAt: "giờ hẹn không hợp lệ (phải ở tương lai)",
  }[reason];
  return Object.assign(new Error(`YouTube ${r.status}${reason ? ` ${reason}` : ""}: ${hint || e?.message || r.statusText}`), { status: r.status, reason });
}

async function api(method, url, { json, query } = {}) {
  const u = new URL(url.startsWith("http") ? url : API + url);
  for (const [k, v] of Object.entries(query || {})) if (v != null) u.searchParams.set(k, v);
  const r = await fetch(u, {
    method, headers: { Authorization: `Bearer ${await accessToken()}`, ...(json ? { "Content-Type": "application/json; charset=UTF-8" } : {}) },
    body: json ? JSON.stringify(json) : undefined,
  });
  if (!r.ok) throw await apiError(r);
  return r.status === 204 ? null : r.json();
}

export async function whoami() {
  const j = await api("GET", "/channels", { query: { part: "snippet,status", mine: "true" } });
  const c = j.items?.[0];
  if (!c) throw new Error("Tài khoản này chưa có kênh YouTube");
  return {
    id: c.id, title: c.snippet.title, customUrl: c.snippet.customUrl || null,
    thumbnail: c.snippet.thumbnails?.default?.url || null,
    // videos > 15 min need a verified channel (phone verification): our long videos are ~25 min
    longUploads: c.status?.longUploadsStatus || null,
  };
}

// ── what gets uploaded: the upload notes, exactly as written ─────────────────────────────────────────────────────
const urlOf = (id, short) => (short ? `https://youtube.com/shorts/${id}` : `https://youtu.be/${id}`);

/** target = "video" or a Short's local part number → { file, title, description, tags, thumb, … } from the notes. */
export function uploadPack(epId, target, opts = {}) {
  const dir = episodeDir(epId);
  const ep = readJson(path.join(dir, "episode.json"));
  const id = ep.episode_id;
  const notes = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null);
  const publish = readJson(path.join(dir, "publish.json"), {});
  if (target === "video") {
    const yt = parseYoutubeMd(notes(path.join(dir, "renders", `${id}_youtube.md`)));
    if (!yt?.description) throw new Error(`Chưa có ghi chú YouTube: node pipeline/render.mjs ${id} --notes-only`);
    const i = opts.title != null ? Number(opts.title) - 1 : Math.max(0, yt.titles.findIndex((t) => t.formula));
    const title = yt.titles[i]?.text;
    if (!title) throw new Error(`Không có tiêu đề số ${i + 1}`);
    const variant = String(opts.thumb || "A").toUpperCase();
    return {
      dir, id, ep, short: false, key: "video",
      file: path.join(dir, "renders", `${id}_final.mp4`),
      title, description: yt.description, tags: splitTags(yt.tags),
      thumb: path.join(dir, "renders", "thumbnails", `${id}_thumb_${variant}.jpg`), thumbLabel: variant,
      worldId: ep.front?.world?.id || null,
    };
  }
  if (isH3Episode(dir)) throw new Error(`${id} là tập H3: H3 không làm Short 9:16 (chủ kênh 2026-12-11) — chỉ tải video dài.`);
  const n = Number(target);
  const s = parseShortsMd(notes(path.join(dir, "renders", `${id}_shorts.md`))).find((x) => x.local === n);
  if (!s?.file) throw new Error(`Chưa có Short ${n} trong ${id}_shorts.md: node pipeline/run.mjs shorts ${id}`);
  let description = s.description || "";
  // once the long video is on YouTube, the "Full story" line also carries its link
  const vid = publish.video?.yt?.videoId;
  if (vid && !description.includes(vid)) description = description.replace(/^(▶️ Full story:.*)$/m, `$1\n${urlOf(vid)}`);
  return {
    dir, id, ep, short: true, key: String(n),
    file: path.join(dir, s.file), title: s.title, description, tags: [],
    thumb: s.cover ? path.join(dir, s.cover) : null, thumbLabel: "cover", part: s.part, worldId: ep.front?.world?.id || null,
  };
}

function checkPack(p) {
  const errs = [];
  if (!fs.existsSync(p.file)) errs.push(`không thấy file video ${path.relative(p.dir, p.file)}`);
  if (!p.title) errs.push("không có tiêu đề");
  else if (p.title.length > 100) errs.push(`tiêu đề dài ${p.title.length}/100`);
  if (p.description.length > 5000) errs.push(`mô tả dài ${p.description.length}/5000`);
  if (/[<>]/.test(p.title + p.description)) errs.push("tiêu đề/mô tả có ký tự < hoặc >");
  // YouTube counts a tag with spaces as if quoted (+2)
  const tagLen = p.tags.reduce((n, t) => n + t.length + (/\s/.test(t) ? 2 : 0), 0) + Math.max(0, p.tags.length - 1);
  if (tagLen > 500) errs.push(`tags dài ${tagLen}/500`);
  if (errs.length) throw new Error(errs.join(" · "));
}

// ── publish.json (the dashboard's upload tracking) ────────────────────────────────────────────────────────────────
function editEntry(dir, key, fn) {
  const f = path.join(dir, "publish.json");
  const cur = readJson(f, {});
  const get = () => (key === "video" ? cur.video : cur.shorts?.[key]) || { status: "todo", url: "", date: "", note: "" };
  const next = fn({ ...get() });
  if (key === "video") cur.video = next;
  else (cur.shorts ||= {})[key] = next;
  cur.updated_at = new Date().toISOString();
  writeJson(f, cur);
  return next;
}

/** Dashboard status from the YouTube state: scheduled / published / uploaded (private or unlisted, no date). */
function statusOf(yt) {
  if (yt.gone) return "todo";
  if (yt.privacy === "public") return "published";
  if (yt.publishAt) return "scheduled";
  return "uploaded";
}
const localDate = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function applyYt(entry, yt) {
  entry.yt = yt;
  entry.status = statusOf(yt);
  if (!yt.gone) entry.url = urlOf(yt.videoId, yt.short);
  if (yt.publishAt && yt.privacy !== "public") entry.date = localDate(yt.publishAt);
  else if (yt.privacy === "public" && (yt.publishedAt || yt.publishAt)) entry.date = localDate(yt.publishedAt || yt.publishAt);
  return entry;
}

// ── resumable upload ──────────────────────────────────────────────────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Where the server is in an open session: { done: resource } or { offset }. */
async function sessionOffset(loc, size) {
  const r = await fetch(loc, { method: "PUT", headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Range": `bytes */${size}` }, body: Buffer.alloc(0) });
  if (r.status === 308) {
    const range = r.headers.get("range");
    return { offset: range ? Number(range.split("-")[1]) + 1 : 0 };
  }
  if (r.ok) return { done: await r.json() };
  if (r.status === 404 || r.status === 410) return { expired: true };
  throw await apiError(r);
}

async function resumableUpload(p, body, onProgress) {
  const size = fs.statSync(p.file).size;
  const mtime = fs.statSync(p.file).mtimeMs;
  // an interrupted upload of the same file continues where it stopped (sessions stay open about a week)
  const sessFile = path.join(p.dir, "renders", `.yt_upload_${p.key}.json`);
  let sess = readJson(sessFile, null);
  let offset = 0;
  if (sess && sess.size === size && sess.mtime === mtime && sess.title === body.snippet.title) {
    const s = await sessionOffset(sess.loc, size).catch(() => ({ expired: true }));
    if (s.done) { fs.rmSync(sessFile, { force: true }); return s.done; }
    if (s.expired) sess = null;
    else offset = s.offset;
  } else sess = null;
  if (!sess) {
    const q = new URLSearchParams({ uploadType: "resumable", part: "snippet,status", notifySubscribers: String(apiCfg().notify_subscribers) });
    const r = await fetch(`${UPLOAD}/videos?${q}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Length": String(size), "X-Upload-Content-Type": "video/mp4" },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw await apiError(r);
    sess = { loc: r.headers.get("location"), size, mtime, title: body.snippet.title, started: new Date().toISOString() };
    writeJson(sessFile, sess);
  }
  const fd = fs.openSync(p.file, "r");
  try {
    let fails = 0;
    onProgress?.(offset, size);
    while (true) {
      const len = Math.min(CHUNK, size - offset);
      const buf = Buffer.alloc(len);
      fs.readSync(fd, buf, 0, len, offset);
      let r = null;
      try {
        r = await fetch(sess.loc, { method: "PUT", headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Range": `bytes ${offset}-${offset + len - 1}/${size}` }, body: buf });
      } catch { r = null; } // network drop: ask the server where it is and continue
      if (r && (r.status === 200 || r.status === 201)) {
        fs.rmSync(sessFile, { force: true });
        onProgress?.(size, size);
        return r.json();
      }
      if (r?.status === 308) {
        const range = r.headers.get("range");
        offset = range ? Number(range.split("-")[1]) + 1 : 0;
        fails = 0;
        onProgress?.(offset, size);
        continue;
      }
      if (r && ![500, 502, 503, 504, 429].includes(r.status)) throw await apiError(r);
      if (++fails > 8) throw new Error("Mạng lỗi liên tục, tải lên dừng lại — bấm Tải lên lần nữa để tiếp tục từ chỗ dừng");
      await sleep(Math.min(60000, 1000 * 2 ** fails));
      const s = await sessionOffset(sess.loc, size).catch(() => null);
      if (s?.done) { fs.rmSync(sessFile, { force: true }); return s.done; }
      if (s?.expired) { fs.rmSync(sessFile, { force: true }); throw new Error("Phiên tải lên đã hết hạn — bấm Tải lên lại"); }
      if (s) offset = s.offset;
    }
  } finally {
    fs.closeSync(fd);
  }
}

async function setThumb(videoId, file) {
  let f = file;
  if (fs.statSync(f).size > THUMB_MAX) {
    // over 2 MB: re-encode a smaller JPEG copy (same picture)
    f = path.join(os.tmpdir(), `sbp_thumb_${videoId}.jpg`);
    for (const q of [3, 5, 8]) {
      spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-q:v", String(q), f]);
      if (fs.existsSync(f) && fs.statSync(f).size <= THUMB_MAX) break;
    }
  }
  const r = await fetch(`${UPLOAD}/thumbnails/set?videoId=${videoId}&uploadType=media`, {
    method: "POST", headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "image/jpeg" }, body: fs.readFileSync(f),
  });
  if (!r.ok) {
    const e = await apiError(r);
    // custom thumbnails need a phone-verified channel
    if (r.status === 403) e.message += " (kênh cần xác minh số điện thoại để dùng thumbnail tự chọn: youtube.com/verify)";
    throw e;
  }
}

/** Parse the schedule input: "" → none; "2026-10-21T19:00" (local time) or full ISO → ISO string, must be ≥ 15 min ahead. */
export function parseAt(at) {
  if (!at) return null;
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) throw new Error(`Giờ hẹn không đọc được: ${at}`);
  if (d.getTime() < Date.now() + 15 * 60 * 1000) throw new Error("Giờ hẹn phải sau bây giờ ít nhất 15 phút");
  return d.toISOString();
}

/**
 * Upload the long video (target "video") or one Short (target = local part number).
 * opts: { privacy, at, title (1-based index), thumb (A–H), force, onProgress(sent, total), onStep(text) }
 */
export async function upload(epId, target, opts = {}) {
  const p = uploadPack(epId, target, opts);
  checkPack(p);
  const publishAt = parseAt(opts.at);
  const privacy = publishAt ? "private" : PRIVACY.includes(opts.privacy) ? opts.privacy : "private";
  const prev = readJson(path.join(p.dir, "publish.json"), {});
  const prevYt = (p.key === "video" ? prev.video : prev.shorts?.[p.key])?.yt;
  if (prevYt?.videoId && !prevYt.gone && !opts.force) throw new Error(`Đã tải lên rồi (${urlOf(prevYt.videoId, p.short)}). Dùng "Đổi trạng thái" hoặc --force để tải bản mới.`);
  const cfg = apiCfg();
  const body = {
    snippet: { title: p.title, description: p.description, tags: p.tags.length ? p.tags : undefined, categoryId: cfg.category_id, defaultLanguage: cfg.language, defaultAudioLanguage: cfg.language },
    status: { privacyStatus: privacy, ...(publishAt ? { publishAt } : {}), selfDeclaredMadeForKids: false, containsSyntheticMedia: cfg.synthetic_media, embeddable: true, license: "youtube", publicStatsViewable: true },
  };
  opts.onStep?.("Đang tải video lên");
  const v = await resumableUpload(p, body, opts.onProgress);
  const yt = {
    videoId: v.id, short: p.short, privacy: v.status?.privacyStatus || privacy, publishAt: v.status?.publishAt || publishAt || null,
    title: p.title, uploadedAt: new Date().toISOString(), file: path.relative(p.dir, p.file).replace(/\\/g, "/"),
    fileMtime: new Date(fs.statSync(p.file).mtimeMs).toISOString(), uploadStatus: v.status?.uploadStatus || "uploaded",
  };
  let entry = editEntry(p.dir, p.key, (e) => applyYt(e, yt));
  const warnings = [];
  if (p.thumb && fs.existsSync(p.thumb)) {
    opts.onStep?.("Đang đặt thumbnail");
    try {
      await setThumb(v.id, p.thumb);
      yt.thumb = p.thumbLabel;
    } catch (e) {
      yt.thumbError = e.message;
      warnings.push(`Thumbnail: ${e.message}`);
    }
  }
  const playlist = !p.short && p.worldId && cfg.playlists[p.worldId];
  if (playlist) {
    opts.onStep?.("Đang thêm vào playlist");
    try {
      await api("POST", "/playlistItems", { query: { part: "snippet" }, json: { snippet: { playlistId: playlist, resourceId: { kind: "youtube#video", videoId: v.id } } } });
      yt.playlist = playlist;
    } catch (e) { warnings.push(`Playlist: ${e.message}`); }
  }
  entry = editEntry(p.dir, p.key, (e) => applyYt(e, yt));
  return { entry, warnings, url: urlOf(v.id, p.short) };
}

/** Change privacy / schedule of an uploaded video: { privacy, at } (at = "" clears the schedule). */
export async function setStatus(epId, target, { privacy, at } = {}) {
  const dir = episodeDir(epId);
  const key = target === "video" ? "video" : String(Number(target));
  const pub = readJson(path.join(dir, "publish.json"), {});
  const yt = (key === "video" ? pub.video : pub.shorts?.[key])?.yt;
  if (!yt?.videoId) throw new Error("Video này chưa được tải lên");
  const cur = await api("GET", "/videos", { query: { part: "status", id: yt.videoId } });
  const st = cur.items?.[0]?.status;
  if (!st) throw new Error("Không thấy video trên YouTube (đã bị xoá?)");
  const publishAt = parseAt(at);
  // videos.update replaces the whole status part: send back every field it had
  const next = { ...st, privacyStatus: publishAt ? "private" : PRIVACY.includes(privacy) ? privacy : st.privacyStatus };
  delete next.uploadStatus; delete next.failureReason; delete next.rejectionReason; delete next.madeForKids;
  if (publishAt) next.publishAt = publishAt;
  else delete next.publishAt;
  next.selfDeclaredMadeForKids = st.selfDeclaredMadeForKids ?? false;
  await api("PUT", "/videos", { query: { part: "status" }, json: { id: yt.videoId, status: next } });
  return (await sync(epId)).entries[key];
}

/** Read every uploaded video of the episode back from YouTube into publish.json. */
export async function sync(epId) {
  const dir = episodeDir(epId);
  const pub = readJson(path.join(dir, "publish.json"), {});
  const all = [["video", pub.video], ...Object.entries(pub.shorts || {})].filter(([, e]) => e?.yt?.videoId);
  const entries = {};
  if (!all.length) return { entries };
  const found = new Map();
  for (let i = 0; i < all.length; i += 50) {
    const ids = all.slice(i, i + 50).map(([, e]) => e.yt.videoId).join(",");
    const j = await api("GET", "/videos", { query: { part: "status,snippet,processingDetails", id: ids } });
    for (const v of j.items || []) found.set(v.id, v);
  }
  for (const [key, e] of all) {
    const v = found.get(e.yt.videoId);
    entries[key] = editEntry(dir, key, (cur) => applyYt(cur, v ? {
      ...e.yt, gone: false, privacy: v.status.privacyStatus, publishAt: v.status.publishAt || null,
      publishedAt: v.status.privacyStatus === "public" ? v.snippet.publishedAt : null, title: v.snippet.title,
      uploadStatus: v.status.uploadStatus, problem: v.status.rejectionReason || v.status.failureReason || null,
      processing: v.processingDetails?.processingStatus || null, syncedAt: new Date().toISOString(),
    } : { ...e.yt, gone: true, syncedAt: new Date().toISOString() }));
  }
  return { entries };
}

export async function setThumbnail(epId, target, variant) {
  const p = uploadPack(epId, target, { thumb: variant });
  const pub = readJson(path.join(p.dir, "publish.json"), {});
  const yt = (p.key === "video" ? pub.video : pub.shorts?.[p.key])?.yt;
  if (!yt?.videoId) throw new Error("Video này chưa được tải lên");
  if (!p.thumb || !fs.existsSync(p.thumb)) throw new Error("Không thấy file thumbnail");
  await setThumb(yt.videoId, p.thumb);
  return editEntry(p.dir, p.key, (e) => applyYt(e, { ...e.yt, thumb: p.thumbLabel, thumbError: undefined }));
}

// ── CLI ───────────────────────────────────────────────────────────────────────────────────────────────────────────
async function cliAuth() {
  // loopback redirect on a free port, then wait for Google to call back
  const srv = http.createServer();
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const redirect = `http://127.0.0.1:${srv.address().port}/oauth2callback`;
  const url = authUrl(redirect);
  console.log("Mở trang đăng nhập Google trong trình duyệt… (nếu không tự mở, dán link này vào trình duyệt)\n" + url);
  spawn(process.platform === "win32" ? "explorer.exe" : "xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
  const ch = await new Promise((ok, bad) => {
    srv.on("request", async (req, res) => {
      const u = new URL(req.url, redirect);
      if (u.pathname !== "/oauth2callback") return res.writeHead(404).end();
      try {
        if (u.searchParams.get("error")) throw new Error(`Google: ${u.searchParams.get("error")}`);
        const c = await finishAuth(u.searchParams.get("code"), u.searchParams.get("state"));
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(`<h2>Đã kết nối kênh ${c.title}. Có thể đóng tab này.</h2>`);
        ok(c);
      } catch (e) {
        res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" }).end(`<h2>Lỗi: ${String(e.message).replace(/</g, "&lt;")}</h2>`);
        bad(e);
      }
    });
  });
  srv.close();
  return ch;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  const args = parseArgs();
  const [cmd, id] = args._;
  try {
    if (cmd === "auth") {
      const c = await cliAuth();
      console.log(`✓ Đã kết nối: ${c.title} (${c.id}) · video dài >15 phút: ${c.longUploads}`);
    } else if (cmd === "whoami") {
      const c = await whoami();
      console.log(`${c.title} (${c.id}) ${c.customUrl || ""} · video dài >15 phút: ${c.longUploads}`);
    } else if (cmd === "upload" && id) {
      let last = -1;
      const r = await upload(id, args.short ? Number(args.short) : "video", {
        privacy: args.privacy, at: args.at, title: args.title, thumb: args.thumb, force: !!args.force,
        onStep: (s) => console.log(`· ${s}`),
        onProgress: (a, b) => { const pc = Math.floor((a / b) * 100); if (pc !== last && pc % 5 === 0) { last = pc; console.log(`  ${pc}%  ${(a / 1e6).toFixed(0)}/${(b / 1e6).toFixed(0)} MB`); } },
      });
      for (const w of r.warnings) console.log(`! ${w}`);
      console.log(`✓ ${r.url} · ${r.entry.status}${r.entry.yt.publishAt ? ` · lên lịch ${r.entry.yt.publishAt}` : ""}`);
    } else if (cmd === "sync" && id) {
      const { entries } = await sync(id);
      for (const [k, e] of Object.entries(entries)) console.log(`${k === "video" ? "Video" : `Short ${k}`}: ${e.status} · ${e.yt.privacy}${e.yt.publishAt ? ` · ${e.yt.publishAt}` : ""}${e.yt.gone ? " · KHÔNG CÒN TRÊN YOUTUBE" : ""} · ${e.url}`);
      if (!Object.keys(entries).length) console.log("Chưa có video nào được tải lên từ API.");
    } else {
      console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(0, 9).join("\n"));
      process.exit(1);
    }
  } catch (e) {
    console.error(`✗ ${e.message}`);
    process.exit(e.code === "NO_CLIENT" || e.code === "NO_TOKEN" ? 6 : 1);
  }
}
