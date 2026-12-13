// H3 animation review dashboard: one page to watch every H3 demo (rendered mp4 or the live, seekable composition),
// see which moves play when, and mark each demo OK / needs work / broken with time-stamped notes.
// Writes only channel/h3/anim_review.json (and episodes/<demo>/video/ when the owner presses "Dựng lại").
// Usage: node pipeline/h3/anim-dashboard.mjs [--port 4330] [--open]   (or "Mo Animation.bat")
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { groups as postureGroups, preview } from "./wave9/stages.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const EPS = path.join(ROOT, "episodes");
const PAGE = path.join(ROOT, "pipeline", "h3", "anim-dashboard.html");
const REVIEW = path.join(ROOT, "channel", "h3", "anim_review.json");
const ROADMAP = path.join(ROOT, "channel", "h3", "moves-roadmap.md");
const ENGINE = path.join(ROOT, "channel", "h3", "engine");
const args = process.argv.slice(2);
const port = Number(args[args.indexOf("--port") + 1]) || 4330;

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json", ".css": "text/css", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg",
  ".wav": "audio/wav", ".m4a": "audio/mp4", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".bin": "application/octet-stream",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf", ".wasm": "application/wasm",
};

// ---- groups: first matching rule wins (order = order on the page) ----
const GROUPS = [
  { key:"wave9", label:"Tư thế và mặt đỡ (Wave 9)", test:/^_h3_wave9_/ },
  { key: "wave8", label: "Bơi, lái xe và nhảy dù (Wave 8)", test: /^_h3_wave8_/ },
  { key: "fight", label: "Đánh nhau (Wave 1)", test: /wave1b|combat|contact|fall_test|pile|system_fight|motion_test/ },
  { key: "guns", label: "Súng (Wave 2)", test: /wave2|shot_test/ },
  { key: "acting", label: "Diễn xuất đời thường (Wave 3)", test: /wave3|acting_test/ },
  { key: "move", label: "Hai người · di chuyển (Wave 4–5)", test: /wave4|wave5|pace|hazard|mocap/ },
  { key: "fx", label: "Hiệu ứng · máy quay · cảnh", test: /fx_test|break|camera|cutaway|closeup|city|bridge|sky/ },
  { key: "rig", label: "Nhân vật (dáng, tóc, quần áo)", test: /rig3|cast_showcase|wardrobe|hero/ },
  { key: "slice", label: "Cảnh phim thử (E046)", test: /^H3-/ },
];
const VI = {
  ...Object.fromEntries(postureGroups.map(([id,label])=>["_h3_wave9_"+id,label])),
  _h3_wave8_water: "Bơi và lặn",
  _h3_wave8_road: "Tài xế và hành khách",
  _h3_wave8_air: "Rơi tự do và bung dù",
  _h3_wave8_context: "Cử chỉ và phản ứng dưới nước",
  _h3_wave8_rescue: "Kéo người và bám cầu tàu",
  _h3_wave8_strokes: "Duyệt từng kiểu bơi",
  _h3_wave8_gestures: "Duyệt cử chỉ",
  _h3_wave8_poses: "Duyệt tư thế trên không",
  _h3_wave8_driver: "Duyệt động tác lái ô tô",
  _h3_wave8_passenger: "Duyệt phản ứng hành khách",
  _h3_wave8_bike: "Duyệt động tác lái xe máy",
  _h3_wave1b_dead: "Xác sống: đập cửa, cúi xuống xác, bò dưới đất, gục vào tường",
  _h3_wave1b_living: "Người sống: đỡ, đòn tay chân, gậy, dao, ngã, đứng dậy",
  _h3_combat_test: "Đòn đánh tay đôi với xác sống",
  _h3_contact_test: "Đòn chạm trúng: tay / chân / vũ khí chạm đúng chỗ",
  _h3_fall_test: "Các kiểu ngã theo từng loại đòn",
  _h3_pile_test: "Xác chồng lên nhau, giẫm lên xác",
  _h3_system_fight: "Hệ thống đánh: khựng đòn, nhịp, cấp độ chiến đấu",
  _h3_motion_test: "Chuỗi thử chuyển động tổng hợp",
  _h3_wave2_guns: "Súng dài, nạp đạn, súng ngắn, báng súng",
  _h3_wave2_move: "Vừa đi vừa bắn, lăn vào chỗ nấp, bật lên bắn",
  _h3_shot_test: "Phản ứng khi trúng đạn (đầu, thân, chân)",
  _h3_wave3_acting: "Sợ hãi, mệt / bị thương, mở cửa, bê đồ",
  _h3_acting_test: "Đứng, ngồi, nằm, cử chỉ đời thường",
  _h3_wave4_pairs: "Hai người: dìu, khiêng, kéo, đỡ nhau",
  _h3_wave5_moving: "Đi lại: leo, trèo, nhảy, chạy",
  _h3_pace_test: "Tốc độ: đi, chạy, xác sống lang thang / đuổi",
  _h3_hazard_test: "Chướng ngại và nguy hiểm trên đường",
  _h3_mocap_reel: "Tổng hợp chuyển động mocap",
  _h3_fx_test: "Lửa, nổ, khói",
  _h3_break_test: "Kính vỡ, cửa vỡ, tường vỡ",
  _h3_camera_kit_test: "Bộ góc máy",
  _h3_cutaway_test: "Cảnh chèn (cutaway)",
  _h3_closeup: "Cận cảnh",
  _h3_hero_motion: "Làm nổi nhân vật chính khi chuyển động",
};

const readJson = (f, d = null) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const mtime = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };

function newestIn(dir) {
  let best = 0;
  const walk = (d) => {
    let list = [];
    try { list = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else best = Math.max(best, mtime(p));
    }
  };
  walk(dir);
  return best;
}

// every clip that starts in the scene: [{ t, clip, actor, layer }] + contact markers (falls, hits)
function sceneMarks(scene) {
  const moves = [];
  const seen = new Set();
  for (const [actor, a] of Object.entries(scene?.actors || {})) {
    const m = a?.motion || {};
    for (const [layer, arr] of Object.entries(m)) {
      if (!Array.isArray(arr)) continue;
      for (const s of arr) {
        if (!s || typeof s.clip !== "string") continue;
        const t = Number(s.t0 ?? s.t ?? 0);
        const key = actor + "|" + s.clip + "|" + t.toFixed(2);
        if (seen.has(key)) continue;
        seen.add(key);
        moves.push({ t, clip: s.clip, actor, layer });
      }
    }
  }
  moves.sort((a, b) => a.t - b.t);
  const events = (scene?.contacts || [])
    .filter((c) => typeof c.t === "number")
    .map((c) => ({ t: c.t, kind: c.kind, actor: c.actor, cause: c.cause, zone: c.zone }))
    .sort((a, b) => a.t - b.t);
  return { moves, events };
}

function listDemos() {
  const review = readJson(REVIEW, {}) || {};
  const engineAt = newestIn(ENGINE);
  const out = [];
  for (const id of fs.readdirSync(EPS)) {
    if (!/^_h3_|^H3-/.test(id)) continue;
    const dir = path.join(EPS, id);
    if (!fs.statSync(dir).isDirectory()) continue;
    const scene = readJson(path.join(dir, "scene.json"));
    const multi = readJson(path.join(dir, "h3_episode.json"));
    const renders = fs.existsSync(path.join(dir, "renders"))
      ? fs.readdirSync(path.join(dir, "renders")).filter((f) => /\.(mp4|webm)$/i.test(f))
        .map((f) => ({ name: f, at: mtime(path.join(dir, "renders", f)), mb: +(fs.statSync(path.join(dir, "renders", f)).size / 1e6).toFixed(1) }))
        .sort((a, b) => a.at - b.at)
      : [];
    const sheets = fs.existsSync(path.join(dir, "snapshots"))
      ? fs.readdirSync(path.join(dir, "snapshots")).filter((f) => /\.(jpg|png)$/i.test(f)).sort((a, b) => {
        const ca = /contact/.test(a), cb = /contact/.test(b);
        return ca === cb ? a.localeCompare(b, undefined, { numeric: true }) : ca ? -1 : 1;
      })
      : [];
    const liveAt = mtime(path.join(dir, "video", "index.html"));
    const group = (GROUPS.find((g) => g.test.test(id)) || GROUPS[GROUPS.length - 1]).key;
    const { moves, events } = sceneMarks(scene);
    out.push({
      id, group,
      title: scene?.title || multi?.title || id,
      vi: VI[id] || "",
      duration: Number(scene?.duration || multi?.duration || 0),
      renders, sheets,
      live: liveAt > 0, liveAt, stale: liveAt > 0 && engineAt > liveAt, canBuild: !!scene,
      moves, events,
      review: review[id] || null,
    });
  }
  const order = GROUPS.map((g) => g.key);
  out.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || (b.renders.length > 0) - (a.renders.length > 0) || a.id.localeCompare(b.id));
  return { groups: GROUPS.map(({ key, label }) => ({ key, label })), demos: out, engineAt };
}

// moves-roadmap.md → waves with rows { n, move, names, status: have|part|missing, note }
function roadmap() {
  let md = "";
  try { md = fs.readFileSync(ROADMAP, "utf8"); } catch { return { waves: [] }; }
  const waves = [];
  let cur = null;
  for (const line of md.split(/\r?\n/)) {
    const h = line.match(/^## (.+)/);
    if (h) {
      cur = /^Wave/i.test(h[1]) ? { title: h[1], rows: [] } : null;
      if (cur) waves.push(cur);
      continue;
    }
    if (!cur || !/^\|\s*\d+/.test(line)) continue;
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
    const statusCell = cells[cells.length - 1] || "";
    const status = /^\*\*have\*\*/i.test(statusCell) ? "have" : /^\*\*part\*\*/i.test(statusCell) ? "part" : "missing";
    const names = [...new Set([...(cells[1] + " " + statusCell).matchAll(/`([a-z0-9_]+)`/gi)].map((m) => m[1]))];
    cur.rows.push({
      n: cells[0], move: cells[1].replace(/`/g, ""), uses: cells.length > 4 ? cells[3] : "",
      status, note: statusCell.replace(/\*\*/g, "").replace(/`/g, ""), names,
    });
  }
  return { waves: waves.filter((w) => w.rows.length) };
}

function saveReview(body) {
  const { id, verdict, note, version } = body || {};
  if (!id || !/^[\w.-]+$/.test(id)) throw new Error("bad id");
  const all = readJson(REVIEW, {}) || {};
  if (!verdict && !note) delete all[id];
  else all[id] = { verdict: verdict || "", note: note || "", version: version || "", at: new Date().toISOString() };
  fs.writeFileSync(REVIEW, JSON.stringify(all, null, 1) + "\n");
  return all[id] || null;
}

const building = new Map(); // id -> { running, log, ok }
function startBuild(id) {
  if (!/^[\w.-]+$/.test(id) || !fs.existsSync(path.join(EPS, id, "scene.json"))) throw new Error("không có scene.json");
  if (building.get(id)?.running) return building.get(id);
  const st = { running: true, log: "", ok: null };
  building.set(id, st);
  const p = spawn(process.execPath, [path.join(ROOT, "pipeline", "h3", "build.mjs"), path.join("episodes", id), "--skip-check"], { cwd: ROOT });
  const add = (d) => { st.log = (st.log + d).slice(-4000); };
  p.stdout.on("data", add); p.stderr.on("data", add);
  p.on("close", (code) => { st.running = false; st.ok = code === 0; });
  return st;
}

function sendFile(req, res, file) {
  let st;
  try { st = fs.statSync(file); } catch { res.writeHead(404); return res.end("not found"); }
  if (st.isDirectory()) { res.writeHead(404); return res.end("not found"); }
  const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
  const range = req.headers.range && req.headers.range.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1;
    res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${st.size}`, "Accept-Ranges": "bytes", "Content-Length": end - start + 1, "Cache-Control": "no-store" });
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { "Content-Type": type, "Content-Length": st.size, "Accept-Ranges": "bytes", "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(res);
}

const json = (res, obj, code = 200) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); };
const readBody = (req) => new Promise((ok) => { let b = ""; req.on("data", (d) => (b += d)); req.on("end", () => { try { ok(JSON.parse(b || "{}")); } catch { ok({}); } }); });

const server = http.createServer(async (req, res) => {
  let url = decodeURIComponent((req.url || "/").split("?")[0]);
  try {
    const lab=url.match(/^\/ep\/(_h3_wave9_\w+)\/video\/lab\/([\w,.-]+)\/(.+)$/);
    if(lab) {
      const spec=lab[3].match(/^assets\/(scene|cast|world)\.json$/);
      if(spec) return json(res,preview(lab[2])[spec[1]]);
      url="/ep/"+lab[1]+"/video/"+lab[3];
    }
    if (url === "/" || url === "/index.html") return sendFile(req, res, PAGE);
    if (url === "/api/demos") return json(res, listDemos());
    if (url === "/api/postures") return json(res,postureGroups.map(([id,label,clips])=>({
      id,label,clips:clips.map(c=>({name:c.name,label:c.label,kind:c.support?.kind??"seat",desk:!!c.desk,height:c.support?.height}))
    })));
    if (url.startsWith("/api/postures/")) {
      try { return json(res,preview(url.slice("/api/postures/".length))); }
      catch(error) { return json(res,{error:error.message},400); }
    }
    if (url === "/postures.js") return sendFile(req,res,path.join(ROOT,"pipeline","h3","wave9","postures.js"));
    if (url === "/api/roadmap") return json(res, roadmap());
    if (url === "/api/review" && req.method === "POST") return json(res, { ok: true, review: saveReview(await readBody(req)) });
    const b = url.match(/^\/api\/build\/([\w.-]+)$/);
    if (b && req.method === "POST") return json(res, startBuild(b[1]));
    if (b) return json(res, building.get(b[1]) || { running: false });
    const m = url.match(/^\/ep\/([\w.-]+)\/(.+)$/);
    if (m) {
      const base = path.join(EPS, m[1]);
      const file = path.resolve(base, m[2].endsWith("/") ? m[2] + "index.html" : m[2]);
      if (!file.startsWith(base + path.sep) || !/^(video|renders|snapshots)[\\/]/.test(path.relative(base, file))) {
        res.writeHead(403); return res.end("forbidden");
      }
      return sendFile(req, res, file);
    }
    res.writeHead(404); res.end("not found");
  } catch (e) {
    json(res, { error: String(e.message || e) }, 500);
  }
});

server.listen(port, "127.0.0.1", () => {
  const url = `http://localhost:${port}/`;
  console.log(`[ANIM DASHBOARD] ${url}`);
  if (args.includes("--open")) spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
});
