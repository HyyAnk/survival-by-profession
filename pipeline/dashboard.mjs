// Local web dashboard: every episode grouped by build method (H1 / H2) and story (Ep. 1 + Ep. 2), with the upload pack
// (video, titles, description, tags, thumbnails, Shorts), production progress, warnings and upload tracking.
//
//   node pipeline/dashboard.mjs [--port 4317] [--lan] [--open]     (or: node pipeline/run.mjs dashboard; or "Mo Dashboard.bat")
//
// Reads the episode folders live (a new render shows up on refresh). Each episode's scan is cached (memory + a file on C:,
// ~/.cache/sbp/dashboard/scan.json) under a signature of its key files' and folders' mtimes, so a page load re-reads only the
// episodes that changed — a cold D: (HDD) took ~25 s to re-read every shots.json/timeline.json (2026-10-31). "Làm mới" = ?fresh=1. Writes only episodes/<ep>/publish.json — the
// upload status / YouTube link / date the owner sets on the page, and (through youtube.mjs) the API upload result.
// YouTube API: connect the channel (/api/yt/auth → Google → /oauth2callback), one upload at a time from a queue with live
// progress (/api/yt/jobs), schedule / change status / thumbnail, sync back. --lan also listens on the local network (phone).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { EPISODES_DIR, CHANNEL_DIR, loadConfig, readJson, writeJson, parseArgs, seriesTitle, sha, ensureDir, HF_RENDER } from "./lib/common.mjs";
import { qaPending } from "./qa-gate.mjs";
import { parseYoutubeMd, parseShortsMd, parseTrailerMd } from "./lib/upload-notes.mjs";
import * as youtube from "./youtube.mjs";

const args = parseArgs();
const PORT = Number(args.port || 4317);
const HOST = args.lan ? "0.0.0.0" : "127.0.0.1";
const UI_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "dashboard");
const PUBLISH_STATES = ["todo", "uploaded", "scheduled", "published"];
const CACHE_DIR = path.join(os.homedir(), ".cache", "sbp", "dashboard");

const stat = (f) => { try { return fs.statSync(f); } catch { return null; } };
const count = (d, re) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => re.test(f)).length : 0);
function fileInfo(dir, rel) {
  const st = stat(path.join(dir, rel));
  return st ? { path: rel, size: st.size, mtime: st.mtime.toISOString() } : null;
}

function scanEpisode(folder, cfg) {
  const dir = path.join(EPISODES_DIR, folder);
  const ep = readJson(path.join(dir, "episode.json"), null);
  if (!ep?.episode_id) return null;
  const id = ep.episode_id;
  const method = String(ep.method || ep.front?.production_method || ep.front?.build || "H1").toUpperCase();
  const at = (...p) => path.join(dir, ...p);
  const ytJson = readJson(at("youtube.json"), null);
  const report = readJson(at("build_report.json"), null);
  const timeline = readJson(at("timeline.json"), null);
  const shots = readJson(at("shots.json"), null);
  const ytMdF = at("renders", `${id}_youtube.md`), shMdF = at("renders", `${id}_shorts.md`);
  const yt = parseYoutubeMd(stat(ytMdF) && fs.readFileSync(ytMdF, "utf8"));
  const shorts = parseShortsMd(stat(shMdF) && fs.readFileSync(shMdF, "utf8")).map((s) => ({
    ...s, exists: !!(s.file && stat(at(s.file))), coverExists: !!(s.cover && stat(at(s.cover))),
  }));
  const final = fileInfo(dir, `renders/${id}_final.mp4`);
  const clean = fileInfo(dir, `renders/${id}_clean.mp4`);
  // three variants by default; an episode may have up to eight (thumbnail.json → variants, H2-E010 has six)
  const thumbs = [..."ABCDEFGH"].map((v) => ({ variant: v, ...fileInfo(dir, `renders/thumbnails/${id}_thumb_${v}.jpg`) })).filter((t) => t.path);
  const thumbPreview = fileInfo(dir, `renders/thumbnails/${id}_thumb_preview.jpg`);
  const coversPreview = fileInfo(dir, `renders/shorts/covers/${id}_covers_preview.jpg`);
  // H3 trailer Short (pipeline/h3/trailer.mjs): video, notes, six covers A–F to choose from
  const trMdF = at("renders", `${id}_trailer.md`);
  const trNotes = parseTrailerMd(stat(trMdF) && fs.readFileSync(trMdF, "utf8"));
  const trailer = stat(at("trailer", "trailer.json")) || trNotes ? {
    video: fileInfo(dir, `renders/${id}_trailer.mp4`),
    title: trNotes?.title || null, description: trNotes?.description || null, seconds: trNotes?.seconds || null,
    covers: [..."ABCDEF"].map((v) => ({ variant: v, ...fileInfo(dir, `renders/trailer/${id}_trailer_cover_${v}.jpg`) })).filter((c) => c.path),
    preview: fileInfo(dir, `renders/trailer/${id}_trailer_covers_preview.jpg`),
  } : null;
  const nParts = (ep.parts || []).length || 5;
  const duration = report?.duration_s || timeline?.duration || null;

  // ── production progress (same checks as `run.mjs status`) ─────────────────────────────────────────────────────
  const steps = [];
  const step = (key, label, done, total, detail) => steps.push({ key, label, state: total ? (done >= total ? "done" : done > 0 ? "partial" : "todo") : done ? "done" : "todo", detail });
  step("script", "Kịch bản", 1, 0, `${ep.front?.status || "?"}${ep.front?.locked_on ? ` · ${ep.front.locked_on}` : ""}`);
  if (method === "H2") {
    const cast = readJson(at("h2", "cast.json"), null);
    const chars = cast ? Object.values(cast.characters || {}) : [];
    const todo = chars.filter((c) => c.hair?.style === "?").length;
    const pages = count(at("h2", "sheets", "png"), /\.png$/);
    step("cast", "Nhân vật", chars.length && !todo && pages ? 1 : chars.length ? 0.5 : 0, 1, cast ? `${chars.length} nhân vật · ${pages} trang cast book${todo ? ` · ${todo} chưa thiết kế` : ""}` : "chưa chạy h2-init");
  } else {
    const c = readJson(at("cast.json"), {});
    const n = Object.keys(c).length, defined = Object.values(c).filter((x) => x?.look || x?.sheet).length;
    step("cast", "Nhân vật", n ? defined : 0, n || 1, n ? `${defined}/${n} đã thiết kế · ${count(at("cast"), /\.jpg$/)} ảnh` : "chưa có cast.json");
  }
  step("voice", "Giọng đọc", timeline ? 1 : 0, 0, timeline ? `${String(timeline.voice || "").split(":")[0]} · ${((timeline.duration || 0) / 60).toFixed(1)} phút` : "chưa có");
  let qa = null;
  if (shots?.shots) {
    const all = shots.shots;
    if (method === "H2") {
      const full = all.filter((s) => !s.layout || s.layout === "full");
      const planned = full.filter((s) => s.stage).length;
      const stills = full.filter((s) => s.stage && stat(at("images", `${s.id}.jpg`))).length;
      step("plan", "Phân cảnh", planned, full.length, `${planned}/${full.length} cảnh sân khấu`);
      step("images", "Ảnh tĩnh", stills, full.length, `${stills}/${full.length} stills · ${count(at("h2", "plates"), /\.jpg$/)} plates`);
    } else {
      const planned = all.filter((s) => s.prompt || s.image || s.panels?.length || ["card", "fileclosed", "rule"].includes(s.layout)).length;
      // cards / rule cards are drawn in code and `image` shots show another shot's picture: only the rest need their own image
      const pics = all.filter((s) => (["full", "fileopen"].includes(s.layout || "full") && !s.image) || s.panels?.length);
      const imgs = pics.filter((s) => stat(at("images", `${s.id}.jpg`)) || stat(at("images", `${s.id}_p1.jpg`))).length;
      step("plan", "Phân cảnh", planned, all.length, `${planned}/${all.length} shot`);
      step("images", "Ảnh AI", imgs, pics.length, `${imgs}/${pics.length} ảnh`);
      try { qa = qaPending(dir).pending.length; } catch { qa = null; }
    }
  } else {
    step("plan", "Phân cảnh", 0, 0, "chưa có shots.json");
    step("images", method === "H2" ? "Ảnh tĩnh" : "Ảnh AI", 0, 0, "—");
  }
  step("build", "Build", report ? 1 : 0, 0, report ? `${report.built_at?.slice(0, 16).replace("T", " ")} · ${report.anomalies?.length || 0} bất thường` : "chưa build");
  step("render", "Render", final ? 1 : 0, 0, final ? `${(final.size / 1e6).toFixed(0)} MB · ${final.mtime.slice(0, 16).replace("T", " ")}` : "chưa render");
  step("thumbs", "Thumbnail", Math.min(thumbs.length, 3), 3, `${thumbs.length} bản`);
  step("notes", "Ghi chú YouTube", yt ? 1 : 0, 0, yt ? "title · mô tả · tags" : "chưa có _youtube.md");
  step("shorts", "Shorts", shorts.filter((s) => s.exists).length, nParts, `${shorts.filter((s) => s.exists).length}/${nParts} short`);
  if (trailer) step("trailer", "Trailer (H3)", (trailer.video ? 1 : 0) + (trailer.covers.length >= 6 ? 1 : 0) + (trailer.title ? 1 : 0), 3, `${trailer.video ? "đã render" : "chưa render"} · ${trailer.covers.length}/6 thumbnail · ${trailer.title ? "có ghi chú" : "chưa ghi chú"}`);

  // ── warnings: error = breaks the upload, warn = something is stale or missing ─────────────────────────────────
  const warnings = [];
  const w = (level, text, fix) => warnings.push({ level, text, fix });
  for (const a of report?.anomalies || []) w("warn", `Build: ${typeof a === "string" ? a : a.msg || a.message || JSON.stringify(a)}`);
  const builtAt = report?.built_at ? Date.parse(report.built_at) : 0;
  if (final && builtAt && Date.parse(final.mtime) < builtAt) w("warn", "Bản render final cũ hơn lần build gần nhất (nếu lần build đó có thay đổi thì cần render lại)",`node pipeline/run.mjs render ${id}`);
  if (clean && builtAt && Date.parse(clean.mtime) < builtAt) w("warn", "Bản clean (dùng cắt Shorts) cũ hơn lần build gần nhất", `node pipeline/render.mjs ${id} --clean --gpu --workers 4`);
  // Shorts only on request (owner 2026-10-25): the clean twin / missing Shorts matter only once some of this video's Shorts were cut
  if (final && !clean && shorts.some((s) => s.exists)) w("warn", "Chưa có bản clean để cắt Shorts", `node pipeline/render.mjs ${id} --clean --gpu --workers 4`);
  const ytJsonT = stat(at("youtube.json"))?.mtimeMs || 0;
  if (yt && ytJsonT > (stat(ytMdF)?.mtimeMs || 0)) w("warn", "youtube.json đã sửa sau khi tạo ghi chú YouTube", `node pipeline/render.mjs ${id} --notes-only`);
  if (shorts.length && ytJsonT > (stat(shMdF)?.mtimeMs || 0)) w("warn", "youtube.json đã sửa sau khi tạo ghi chú Shorts", `node pipeline/shorts.mjs ${id} --notes-only`);
  if (clean && shorts.some((s) => s.exists && stat(at(s.file)).mtimeMs < Date.parse(clean.mtime))) w("warn", "Shorts được cắt từ bản clean cũ hơn", `node pipeline/run.mjs shorts ${id} --force`);
  if (final && !yt) w("warn", "Chưa có ghi chú YouTube (title/mô tả/tags)", `node pipeline/render.mjs ${id} --notes-only`);
  if (final && thumbs.length < 3) w("warn", `Thiếu thumbnail (${thumbs.length}/3)`, `node pipeline/run.mjs thumbnail ${id}`);
  if (final && shorts.some((s) => s.exists) && shorts.filter((s) => s.exists).length < nParts) w("warn", `Thiếu Shorts (${shorts.filter((s) => s.exists).length}/${nParts})`, `node pipeline/run.mjs shorts ${id}`);
  if (qa) w("warn", `${qa} ảnh chưa qua QA kể từ lần vẽ lại`, `node pipeline/qa-gate.mjs ${id}`);
  if (trailer && !trailer.video) w("warn", "Trailer (H3) chưa render", `node pipeline/run.mjs trailer ${id}`);
  if (trailer?.video && (!trailer.title || trailer.covers.length < 6)) w("warn", `Trailer thiếu ${!trailer.title ? "ghi chú YouTube" : `thumbnail (${trailer.covers.length}/6)`}`, `node pipeline/run.mjs trailer ${id}`);
  if (trailer?.title && trailer.title.length > 100) w("error", `Tiêu đề trailer dài ${trailer.title.length}/100`);
  for (const t of yt?.titles || []) if (t.text.length > 100) w("error", `Tiêu đề dài ${t.text.length}/100: "${t.text.slice(0, 40)}…"`);
  if (yt?.description) {
    if (yt.description.length > 5000) w("error", `Mô tả dài ${yt.description.length}/5000 ký tự`);
    if (/[<>]/.test(yt.description)) w("error", "Mô tả chứa ký tự < hoặc > (YouTube từ chối)");
  }
  if (yt?.tags && yt.tags.length > 500) w("error", `Tags dài ${yt.tags.length}/500 ký tự`);
  if (ytJson?.opening && ytJson.opening.length > 150) w("error", `Câu mở đầu dài ${ytJson.opening.length}/150 ký tự`);
  for (const s of shorts) {
    if (s.seconds > 180) w("error", `Short Part ${s.part} dài ${s.seconds}s (> 180s)`);
    if (s.title && s.title.length > 100) w("error", `Tiêu đề Short Part ${s.part} dài ${s.title.length}/100`);
  }

  const publish = readJson(at("publish.json"), {});
  // something already on YouTube was rendered again after its upload (the uploaded copy is the old one)
  const vYt = publish.video?.yt;
  if (vYt?.videoId && !vYt.gone && final && Date.parse(final.mtime) > Date.parse(vYt.fileMtime || 0) + 1000) w("warn", "Bản render final mới hơn bản đã tải lên YouTube (YouTube không cho thay file — cần tải video mới nếu muốn bản này)");
  for (const s of shorts) {
    const sYt = publish.shorts?.[s.local]?.yt;
    if (sYt?.videoId && !sYt.gone && s.exists && stat(at(s.file)).mtimeMs > Date.parse(sYt.fileMtime || 0) + 1000) w("warn", `Short Part ${s.part} được cắt lại sau khi đã tải lên YouTube`);
    if (sYt?.problem) w("error", `Short Part ${s.part} trên YouTube: ${sYt.problem}`);
  }
  if (vYt?.problem) w("error", `Video trên YouTube: ${vYt.problem}`);
  if (vYt?.thumbError) w("warn", `Thumbnail chưa đặt được trên YouTube: ${vYt.thumbError}`);
  // last time anything happened on this video (home page "Hoạt động gần đây" sort)
  const activity = Math.max(...["episode.json", "shots.json", "timeline.json", "build_report.json", "publish.json", "youtube.json"].map((f) => stat(at(f))?.mtimeMs || 0),
    final ? Date.parse(final.mtime) : 0, trailer?.video ? Date.parse(trailer.video.mtime) : 0);
  return {
    id, folder, method, activity: activity ? new Date(activity).toISOString() : null,
    story: ep.story?.story_id || id, ep: ep.story?.ep || null, oneVideo: !!(ep.one_video || ep.story?.one_video), epTitle: ep.story?.ep_title || ep.front?.ep_title || null,
    days: ep.story?.days || ep.front?.days || null, other: ep.story?.other_episode || null,
    job: ep.front?.profession?.name || null, world: ep.front?.world?.name || null, worldId: ep.front?.world?.id || null,
    title: seriesTitle({ ...ep, method }, cfg) || ep.front?.title || id,
    lockedOn: ep.front?.locked_on || null, sourceDoc: ep.front?.source_doc || null,
    parts: (ep.parts || []).map((p, i) => ({ n: i + 1, title: p.title || p.short_title || null })),
    duration, final, clean, thumbs, thumbPreview, coversPreview,
    youtube: yt, opening: ytJson?.opening || null, hashtags: ytJson?.hashtags || [], question: ytJson?.question || null,
    shorts, trailer, steps, warnings, publish,
    studio: !!stat(at("video", "index.html")), trailerStudio: !!stat(at("trailer", "video", "index.html")),
  };
}

// ── scan cache: an episode is re-read only when one of these changed (file mtime/size; folder mtime = files added/removed) ──
const SIG_FILES = ["episode.json", "youtube.json", "build_report.json", "timeline.json", "shots.json", "publish.json", "cast.json", "h2/cast.json",
  "images/_qa/passed.json", "trailer/trailer.json", "video/index.html", "trailer/video/index.html"];
const SIG_DIRS = ["images", "cast", "h2/plates", "h2/sheets/png"];
// every file in these is stat'ed (renders, thumbnails, Shorts and covers are overwritten in place)
const SIG_LIST = ["renders", "renders/thumbnails", "renders/shorts", "renders/shorts/covers", "renders/trailer"];
const fsp = fs.promises;
const mt = async (f) => { try { const st = await fsp.stat(f); return `${Math.round(st.mtimeMs)}.${st.size}`; } catch { return "-"; } };
async function signature(dir) {
  const parts = await Promise.all([...SIG_FILES, ...SIG_DIRS].map((f) => mt(path.join(dir, f))));
  for (const d of SIG_LIST) {
    const ents = await fsp.readdir(path.join(dir, d), { withFileTypes: true }).catch(() => []);
    const files = ents.filter((e) => e.isFile()).map((e) => e.name).sort();
    parts.push(d, ...(await Promise.all(files.map(async (f) => `${f}:${await mt(path.join(dir, d, f))}`))));
  }
  return sha(parts.join("|"));
}
// the cache is void when the scanner, the notes parser or the channel config (titles) changed
const HERE = path.dirname(fileURLToPath(import.meta.url));
const codeVersion = () => sha([...["dashboard.mjs", "lib/upload-notes.mjs", "lib/common.mjs", "qa-gate.mjs"].map((f) => path.join(HERE, f)), path.join(CHANNEL_DIR, "channel.config.json")]
  .map((f) => stat(f)?.mtimeMs).join("|"));
const SCAN_FILE = path.join(CACHE_DIR, "scan.json");
let scanCache = readJson(SCAN_FILE, null);
let scanning = null;

/** Every episode (cached per episode under its signature); fresh = re-read all. Concurrent calls share one scan. */
function scanAll(fresh = false) {
  if (scanning && !fresh) return scanning;
  const run = (async () => {
    const t0 = Date.now();
    const cfg = loadConfig();
    const ver = codeVersion();
    if (!scanCache || scanCache.version !== ver) scanCache = { version: ver, eps: {} };
    const folders = (await fsp.readdir(EPISODES_DIR, { withFileTypes: true }))
      .filter((d) => d.isDirectory() && !d.name.startsWith("_") && fs.existsSync(path.join(EPISODES_DIR, d.name, "episode.json"))).map((d) => d.name);
    const sigs = await Promise.all(folders.map((f) => signature(path.join(EPISODES_DIR, f))));
    let rescanned = 0;
    const eps = folders.map((f, i) => {
      const hit = scanCache.eps[f];
      if (!fresh && hit?.sig === sigs[i]) return hit.data;
      rescanned++;
      let data;
      try { data = scanEpisode(f, cfg); } catch (e) { data = { id: f, folder: f, error: String(e.message || e) }; }
      scanCache.eps[f] = { sig: sigs[i], data };
      return data;
    }).filter(Boolean);
    for (const f of Object.keys(scanCache.eps)) if (!folders.includes(f)) { delete scanCache.eps[f]; rescanned++; }
    if (rescanned) {
      try { ensureDir(CACHE_DIR); fs.writeFileSync(SCAN_FILE, JSON.stringify(scanCache)); } catch { /* only a cache */ }
    }
    // one video per story (Drive README 2026-10-19): an old Ep. 1 / Ep. 2 folder of a story that now has its one-video build
    // is superseded — kept reachable (its renders and upload status), left out of the counts
    const merged = new Map(eps.filter((e) => e.oneVideo).map((e) => [e.story, e.id]));
    for (const e of eps) {
      delete e.supersededBy;
      if (!e.oneVideo && merged.has(e.story)) e.supersededBy = merged.get(e.story);
    }
    return { scanned_at: new Date().toISOString(), scan_ms: Date.now() - t0, rescanned, episodes: eps };
  })();
  scanning = run;
  run.finally(() => { if (scanning === run) scanning = null; }).catch(() => {});
  return run;
}

// ── small JPEG copies for the page grids (home tiles, thumbnails, covers): ffmpeg once per file version, kept on C: ─────
const THUMB_DIR = path.join(CACHE_DIR, "thumbs");
const thumbJobs = new Map();
let thumbRunning = 0;
const thumbWaiters = [];
function smallImage(file, w) {
  const st = stat(file);
  if (!st?.isFile()) return null;
  const out = path.join(THUMB_DIR, `${sha(`${file}|${st.mtimeMs}|${st.size}|${w}`)}.jpg`);
  if (stat(out)) return out;
  if (thumbJobs.has(out)) return thumbJobs.get(out);
  const job = (async () => {
    // at most 3 ffmpeg at a time (a home page asks for ~30 at once)
    if (thumbRunning >= 3) await new Promise((r) => thumbWaiters.push(r));
    thumbRunning++;
    try {
      ensureDir(THUMB_DIR);
      const tmp = `${out.slice(0, -4)}.${process.pid}.tmp.jpg`;
      const ok = await new Promise((r) => {
        const p = spawn("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", `scale='min(${w},iw)':-2`, "-q:v", "4", tmp], { stdio: "ignore", windowsHide: true });
        p.on("error", () => r(false));
        p.on("close", (c) => r(c === 0));
      });
      if (!ok) return null;
      fs.renameSync(tmp, out);
      return out;
    } catch { return null; } finally {
      thumbRunning--;
      thumbWaiters.shift()?.();
      thumbJobs.delete(out);
    }
  })();
  thumbJobs.set(out, job);
  return job;
}

function epFolder(id) {
  const hit = fs.readdirSync(EPISODES_DIR).find((d) => !d.startsWith("_") && d.toUpperCase().startsWith(String(id).toUpperCase() + "_"));
  if (!hit) throw Object.assign(new Error(`unknown episode ${id}`), { code: 404 });
  return path.join(EPISODES_DIR, hit);
}

const clip = (v, n) => String(v ?? "").slice(0, n);
function cleanEntry(e = {}) {
  return {
    status: PUBLISH_STATES.includes(e.status) ? e.status : "todo",
    url: clip(e.url, 300).trim(),
    date: /^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(e.date || "") ? e.date : "",
    note: clip(e.note, 500),
    // set only by youtube.mjs (API upload): video id, privacy, schedule, thumbnail — kept through page edits
    ...(e.yt && typeof e.yt === "object" ? { yt: e.yt } : {}),
  };
}

function savePublish(id, body) {
  const dir = epFolder(id);
  const f = path.join(dir, "publish.json");
  const cur = readJson(f, {});
  if (body.video) cur.video = cleanEntry({ ...cur.video, ...body.video });
  // the trailer entry also keeps the thumbnail the owner picked (A–F)
  if (body.trailer) cur.trailer = { ...cleanEntry({ ...cur.trailer, ...body.trailer }), cover: /^[A-F]$/.test(body.trailer.cover ?? cur.trailer?.cover ?? "") ? (body.trailer.cover ?? cur.trailer.cover) : "" };
  if (body.shorts) {
    cur.shorts = cur.shorts || {};
    for (const [k, v] of Object.entries(body.shorts)) if (/^\d{1,2}$/.test(k)) cur.shorts[k] = cleanEntry({ ...cur.shorts[k], ...v });
  }
  cur.updated_at = new Date().toISOString();
  writeJson(f, cur);
  return cur;
}

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".mp4": "video/mp4", ".md": "text/plain; charset=utf-8", ".wav": "audio/wav", ".mp3": "audio/mpeg" };

/** Static file with HTTP Range (the final renders are ~1 GB: the player must seek without loading the whole file). */
function sendFile(req, res, file, immutable = false) {
  const st = stat(file);
  if (!st?.isFile()) return send(res, 404, "not found");
  const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
  const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
  // a URL with ?v=<mtime> names one version of the file: the browser keeps it (no re-check on every page load)
  const base = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": immutable ? "max-age=31536000, immutable" : "no-cache", "Last-Modified": st.mtime.toUTCString() };
  if (range) {
    let start = range[1] ? Number(range[1]) : st.size - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : st.size - 1;
    if (start >= st.size || start < 0) return res.writeHead(416, { "Content-Range": `bytes */${st.size}` }).end();
    end = Math.min(end, st.size - 1);
    res.writeHead(206, { ...base, "Content-Range": `bytes ${start}-${end}/${st.size}`, "Content-Length": end - start + 1 });
    if (req.method === "HEAD") return res.end();
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...base, "Content-Length": st.size });
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(file).pipe(res);
}

function send(res, code, body) {
  const json = typeof body !== "string";
  res.writeHead(code, { "Content-Type": json ? MIME[".json"] : "text/plain; charset=utf-8" });
  res.end(json ? JSON.stringify(body) : body);
}

const readBody = (req) => new Promise((ok, bad) => {
  let s = "";
  req.on("data", (c) => { s += c; if (s.length > 1e5) req.destroy(); });
  req.on("end", () => { try { ok(JSON.parse(s || "{}")); } catch (e) { bad(e); } });
});

// ── YouTube API: one upload at a time (a queue), progress kept in memory for the page to poll ─────────────────────
const jobs = [];
let jobSeq = 0;
let queue = Promise.resolve();
const OAUTH_REDIRECT = `http://127.0.0.1:${PORT}/oauth2callback`;

function addUploadJob(id, body) {
  const target = body.target === "video" ? "video" : Number(body.target);
  if (target !== "video" && !(target >= 1 && target <= 99)) throw new Error("target phải là video hoặc số part");
  // one job per video/Short at a time
  const dup = jobs.find((j) => j.ep === id && j.target === target && ["queued", "running"].includes(j.state));
  if (dup) return dup;
  const job = { id: ++jobSeq, ep: id, target, state: "queued", step: "Chờ tới lượt", sent: 0, total: 0, at: body.at || null, privacy: body.privacy || "private", created: new Date().toISOString() };
  jobs.push(job);
  queue = queue.then(async () => {
    job.state = "running";
    job.started = Date.now();
    try {
      const r = await youtube.upload(id, target, {
        privacy: body.privacy, at: body.at, title: body.title, thumb: body.thumb, force: !!body.force,
        onStep: (s) => { job.step = s; },
        onProgress: (a, b) => { job.sent = a; job.total = b; },
      });
      Object.assign(job, { state: "done", step: "Xong", url: r.url, warnings: r.warnings, entry: r.entry });
    } catch (e) {
      Object.assign(job, { state: "error", step: "Lỗi", error: String(e.message || e) });
    }
    job.finished = Date.now();
  });
  return job;
}

async function ytRoute(req, res, p, url) {
  if (p === "/api/yt/status") return send(res, 200, { ...youtube.connection(), redirect: OAUTH_REDIRECT });
  if (p === "/api/yt/jobs") return send(res, 200, jobs.slice(-60));
  if (p === "/api/yt/auth") {
    // the consent page; Google calls back on the loopback address of this server
    res.writeHead(302, { Location: youtube.authUrl(OAUTH_REDIRECT) });
    return res.end();
  }
  if (p === "/oauth2callback") {
    const page = (msg, ok) => `<!doctype html><meta charset="utf-8"><title>YouTube</title><body style="font:16px system-ui;background:#0e1014;color:#e8eaef;padding:40px">
      <h2 style="color:${ok ? "#3fb27f" : "#e5484d"}">${msg.replace(/</g, "&lt;")}</h2><p><a style="color:#5b9cff" href="http://localhost:${PORT}/#/">← Về dashboard</a></p></body>`;
    try {
      if (url.searchParams.get("error")) throw new Error(`Google: ${url.searchParams.get("error")}`);
      const ch = await youtube.finishAuth(url.searchParams.get("code"), url.searchParams.get("state"));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(page(`Đã kết nối kênh ${ch.title}`, true));
    } catch (e) {
      res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(page(`Không kết nối được: ${e.message}`, false));
    }
  }
  if (req.method !== "POST") return false;
  if (p === "/api/yt/whoami") {
    const ch = await youtube.whoami();
    return send(res, 200, ch);
  }
  if (p === "/api/yt/disconnect") { youtube.disconnect(); return send(res, 200, { ok: true }); }
  let m;
  if ((m = p.match(/^\/api\/yt\/upload\/([\w-]+)$/))) {
    epFolder(m[1]);
    const body = await readBody(req);
    const list = Array.isArray(body.items) ? body.items : [body];
    return send(res, 200, list.map((b) => addUploadJob(m[1], b)));
  }
  if ((m = p.match(/^\/api\/yt\/sync\/([\w-]+)$/))) return send(res, 200, await youtube.sync(m[1]));
  if ((m = p.match(/^\/api\/yt\/setstatus\/([\w-]+)$/))) {
    const b = await readBody(req);
    return send(res, 200, await youtube.setStatus(m[1], b.target, { privacy: b.privacy, at: b.at }));
  }
  if ((m = p.match(/^\/api\/yt\/thumb\/([\w-]+)$/))) {
    const b = await readBody(req);
    return send(res, 200, await youtube.setThumbnail(m[1], b.target, b.variant));
  }
  return false;
}

// ── HyperFrames Studio per episode (owner 2026-10-29: a "Mở Studio" button instead of remembering the command) ────────
// One Studio per project, started on the first click (free port from 3101), reused while it runs, stopped with the dashboard.
const studios = new Map();
const portOpen = (port) => new Promise((ok) => {
  const c = net.connect(port, "127.0.0.1");
  c.on("connect", () => (c.destroy(), ok(true)));
  c.on("error", () => ok(false));
});
async function openStudio(id, which) {
  const dir = epFolder(id);
  const proj = which === "trailer" ? path.join(dir, "trailer", "video") : path.join(dir, "video");
  if (!stat(path.join(proj, "index.html"))) throw new Error(`Chưa có project HyperFrames (${path.relative(dir, proj)}) — chạy build trước`);
  const key = `${id}:${which}`;
  const cur = studios.get(key);
  if (cur && (await portOpen(cur.port))) return { url: `http://localhost:${cur.port}`, reused: true };
  const taken = new Set([...studios.values()].map((x) => x.port));
  let port = 3101;
  while (taken.has(port) || (await portOpen(port))) port++;
  const proc = spawn("npx", ["--yes", HF_RENDER, "preview", "--no-open", "--port", String(port)], { cwd: proj, shell: process.platform === "win32", stdio: "ignore", windowsHide: true });
  studios.set(key, { port, proc });
  for (let i = 0; i < 180 && !(await portOpen(port)); i++) await new Promise((r) => setTimeout(r, 500));
  if (!(await portOpen(port))) throw new Error("Studio không khởi động được sau 90 giây");
  return { url: `http://localhost:${port}`, reused: false };
}
function stopStudios() {
  for (const { proc } of studios.values()) {
    try {
      if (process.platform === "win32") spawn("taskkill", ["/pid", String(proc.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
      else proc.kill();
    } catch {}
  }
  studios.clear();
}
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"]) process.on(sig, () => (stopStudios(), setTimeout(() => process.exit(0), 300)));

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    const p = decodeURIComponent(url.pathname);
    if (p === "/api/episodes") return send(res, 200, await scanAll(url.searchParams.has("fresh")));
    if (p.startsWith("/api/yt/") || p === "/oauth2callback") {
      try {
        if ((await ytRoute(req, res, p, url)) !== false) return;
      } catch (e) {
        return send(res, 400, { error: String(e.message || e), code: e.code || null });
      }
      return send(res, 404, { error: "not found" });
    }
    let m;
    if ((m = p.match(/^\/api\/publish\/([\w-]+)$/)) && req.method === "POST") return send(res, 200, savePublish(m[1], await readBody(req)));
    if ((m = p.match(/^\/api\/open\/([\w-]+)$/)) && req.method === "POST") {
      const dir = epFolder(m[1]);
      const sub = url.searchParams.get("sub") === "renders" ? path.join(dir, "renders") : dir;
      spawn(process.platform === "win32" ? "explorer.exe" : process.platform === "darwin" ? "open" : "xdg-open", [sub], { detached: true, stdio: "ignore" }).unref();
      return send(res, 200, { ok: true });
    }
    if ((m = p.match(/^\/api\/studio\/([\w-]+)$/)) && req.method === "POST") {
      try {
        return send(res, 200, await openStudio(m[1], url.searchParams.get("which") === "trailer" ? "trailer" : "video"));
      } catch (e) {
        return send(res, 400, { error: String(e.message || e) });
      }
    }
    if (p.startsWith("/files/")) {
      // /files/<episode folder>/<path inside it>: only inside episodes/, never outside (no ..)
      const file = path.resolve(EPISODES_DIR, "." + p.slice(6));
      if (!file.startsWith(EPISODES_DIR + path.sep)) return send(res, 403, "forbidden");
      const versioned = url.searchParams.has("v");
      // ?w=<px>: a small copy of a picture for grids (the original when ffmpeg fails)
      const w = Number(url.searchParams.get("w"));
      if (w >= 64 && w <= 1920 && /\.(jpe?g|png)$/i.test(file)) {
        const small = await smallImage(file, Math.round(w));
        if (small) return sendFile(req, res, small, versioned);
      }
      return sendFile(req, res, file, versioned);
    }
    const ui = path.resolve(UI_DIR, "." + (p === "/" ? "/index.html" : p));
    if (!ui.startsWith(UI_DIR + path.sep)) return send(res, 403, "forbidden");
    return sendFile(req, res, ui);
  } catch (e) {
    send(res, e.code === 404 ? 404 : 500, { error: String(e.message || e) });
  }
});

server.on("error", (e) => {
  console.error(e.code === "EADDRINUSE" ? `Port ${PORT} is busy: the dashboard is probably already running → http://localhost:${PORT}` : String(e));
  process.exit(1);
});
server.listen(PORT, HOST, () => {
  const url = `http://localhost:${PORT}`;
  console.log(`Survival by Profession dashboard → ${url}${args.lan ? "  (also on the local network)" : ""}`);
  console.log(`episodes: ${EPISODES_DIR}   · Ctrl+C to stop`);
  // --open: the browser once the server listens ("Mo Dashboard.bat")
  if (args.open) spawn(process.platform === "win32" ? "explorer.exe" : process.platform === "darwin" ? "open" : "xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
  // warm the scan cache now, so the first page load does not wait for the disk
  scanAll().then((d) => console.log(`scanned ${d.episodes.length} episodes in ${d.scan_ms} ms (${d.rescanned} re-read)`)).catch(() => {});
});
