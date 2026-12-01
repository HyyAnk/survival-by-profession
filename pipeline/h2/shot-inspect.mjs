#!/usr/bin/env node
// shot-inspect — one or more shots of the CURRENT part files, summarised in a few lines each (token pass 4, 2026-12-01).
// Agents used to dump a shot with `node -e` / `sed` / `python << EOF` (a heavy fight shot = ~1,500 lines, ~9k tokens; 1,021 such dumps
// in one week). This prints the line it draws, the plate / camera, one line per object / crowd and one line per actor with its whole
// `do` list as `t step` items — ~150 tokens a shot. Read-only. Edit the shot in its part file afterwards (json-compact keeps it short).
//
//   node pipeline/h2/shot-inspect.mjs <ep dir> sh_s1_014[,sh_s1_015] | sh_s1_010..sh_s1_020 | --part N
//        [--file h2/parts/_fight_F04.json]   read the shot from this fragment / part file (default: h2/parts/pNN.json, fragments last)
//        [--who you,mercer]                  only these actors
//        [--raw]                             the stage itself (compact JSON) instead of the summary
//        [--width 220]                       cut lines at this many chars (0 = never)
import fs from "node:fs";
import path from "node:path";
import { compactJson } from "../lib/common.mjs";

const argv = process.argv.slice(2);
const opt = (k, d = null) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] != null ? argv[i + 1] : d; };
const VALUED = ["--file", "--who", "--width", "--part"];
const pos = argv.filter((a, i) => !a.startsWith("--") && !VALUED.includes(argv[i - 1]));
const dir = path.resolve(pos[0] || "");
const want = pos[1] || "";
const PART = opt("--part"), FILE = opt("--file"), WHO = opt("--who") ? new Set(opt("--who").split(",")) : null, RAW = argv.includes("--raw");
const WIDTH = Number(opt("--width", 220));
if (!fs.existsSync(path.join(dir, "shots.json")) || (!want && !PART)) {
  console.error("usage: shot-inspect.mjs <ep dir> <id[,id] | from..to> | --part N  [--file h2/parts/_x.json] [--who a,b] [--raw] [--width 220]");
  process.exit(2);
}
const readDoc = (p) => { const d = JSON.parse(fs.readFileSync(p, "utf8")); return Array.isArray(d) ? { shots: d } : d; };
const plan = readDoc(path.join(dir, "shots.json"));
const order = plan.shots.map((s) => s.id), meta = Object.fromEntries(plan.shots.map((s) => [s.id, s]));

// where each shot's stage lives: the part files (pNN, then `_*.json` fragments — join-parts lets fragments win), or --file only
const src = {};
const pdir = path.join(dir, "h2", "parts");
const files = FILE ? [path.isAbsolute(FILE) ? FILE : path.join(dir, FILE)]
  : fs.existsSync(pdir) ? [...fs.readdirSync(pdir).filter((f) => /^p\d+\.json$/.test(f)).sort(), ...fs.readdirSync(pdir).filter((f) => /^_fight_.*\.json$/.test(f)).sort()].map((f) => path.join(pdir, f)) : [];
for (const f of files) {
  let doc; try { doc = readDoc(f); } catch (e) { console.error(`skip ${path.basename(f)}: ${e.message}`); continue; }
  for (const s of doc.shots || []) if (s && s.id) src[s.id] = { shot: s, file: path.basename(f) };
}

let ids;
if (PART) ids = order.filter((id) => meta[id].story_part === Number(PART));
else if (want.includes("..")) { const [a, b] = want.split(".."); const i = order.indexOf(a), j = order.indexOf(b); if (i < 0 || j < 0) { console.error(`unknown id in ${want}`); process.exit(2); } ids = order.slice(i, j + 1); }
else ids = want.split(",").filter(Boolean);

const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const r = (n) => (typeof n === "number" ? Math.round(n * 100) / 100 : n);
const cut = (s, n) => (n && s.length > n ? s.slice(0, n - 1) + "…" : s);
const isPt = (v) => Array.isArray(v) && v.length >= 2 && v.length <= 3 && v.every((x) => typeof x === "number");
// a value in a few chars: numbers rounded, points as [x,y], polygons / long lists as their count, objects as {k v …}
const short = (v, room = 60) => {
  if (v === true) return "";
  if (v == null || typeof v !== "object") return typeof v === "string" ? v : String(r(v));
  if (isPt(v)) return `[${v.map(r).join(",")}]`;
  if (Array.isArray(v)) {
    if (v.length > 4 && v.every((p) => isPt(p))) return `[${v.length} pts]`;
    return cut(`[${v.map((x) => short(x, 24)).join(" ")}]`, room);
  }
  return cut(`{${Object.entries(v).map(([k, x]) => (x === true ? k : `${k} ${short(x, 24)}`)).join(" ")}}`, room);
};
const kv = (o, drop = []) => Object.entries(o).filter(([k]) => !drop.includes(k)).map(([k, v]) => (v === true ? k : `${k}=${short(v)}`)).join(" ");
// one `do` step: `9.87 go→[910,718] dur 1.45 in` — the key verb first, its fields after
const step = (q) => {
  const t = typeof q.t === "string" ? q.t : r(q.t);
  const parts = Object.entries(q).filter(([k]) => k !== "t").map(([k, v]) => {
    if (v === true) return k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const { to, ...rest } = v;
      return `${k}${to !== undefined ? "→" + short(to) : ""}${Object.keys(rest).length ? " " + Object.entries(rest).map(([a, b]) => (b === true ? a : `${a} ${short(b, 30)}`)).join(" ") : ""}`;
    }
    return `${k} ${short(v)}`;
  });
  return `${t} ${parts.join(" ")}`;
};
const camLine = (c) => {
  if (!c) return "cam none";
  if (Array.isArray(c.keys)) {
    const k = c.keys, a = k[0], b = k[k.length - 1];
    return `cam ${k.length} keys ${short(a[1])}@${r(a[0])} → ${short(b[1])}@${r(b[0])}${c.ease ? " " + c.ease : ""}${Object.keys(c).length > 2 ? " " + kv(c, ["keys", "ease"]) : ""}`;
  }
  return `cam ${kv(c)}`;
};

const out = [];
for (const id of ids) {
  const m = meta[id], hit = src[id];
  if (!m) { out.push(`${id}: not in shots.json`); continue; }
  let s = hit && hit.shot, note = "";
  if (s && s.takeOf && !s.stage) { const master = src[s.takeOf]; note = ` · member of take ${s.takeOf}`; s = master && master.shot; }
  out.push(`${id} · ${mmss(m.start)} · ${r(m.dur)} s · p${m.story_part} sc${m.scene}${(m.tags || []).length ? " · " + m.tags.join(",") : ""}${hit ? " · " + hit.file : " · no part file"}${note}`);
  out.push(`  "${m.clause || m.narration || ""}"`);
  if (!s || !s.stage) { if (m.layout && m.layout !== "full") out.push(`  layout ${m.layout}`); continue; }
  const st = s.stage;
  if (RAW) { out.push(compactJson(s, { width: 140 }).split("\n").map((l) => "  " + l).join("\n")); continue; }
  if (Array.isArray(s.take)) out.push(`  take ${s.take.join(",")}`);
  if (s.cut) out.push(`  cut: ${s.cut}`);
  out.push(`  plate ${st.plate}${st.framing ? " · " + st.framing : ""} · ${camLine(st.cam)}${Object.keys(st).filter((k) => !["plate", "framing", "cam", "actors", "objects", "crowds", "crowd", "motion"].includes(k)).map((k) => ` · ${k}${st[k] === true ? "" : " " + short(st[k], 50)}`).join("")}`);
  for (const o of st.objects || []) out.push(`  obj ${o.type || "?"} ${kv(o, ["type"])}`);
  for (const c of [].concat(st.crowds || [], st.crowd || [])) out.push(`  crowd ${kv(c)}`);
  for (const a of st.actors || []) {
    if (WHO && !WHO.has(a.who) && !WHO.has(a.key)) continue;
    const name = `${a.key && a.key !== a.who ? a.key + "=" : ""}${a.who}${a.variant ? "@" + a.variant : ""}`;
    const xy = a.x != null ? ` (${r(a.x)},${r(a.y)}${a.s != null ? " s" + r(a.s) : ""}${a.face != null ? " f" + a.face : ""})` : "";
    const rest = kv(a, ["who", "key", "variant", "x", "y", "s", "face", "do"]);
    out.push(`  ${name}${xy}${rest ? " " + rest : ""}`);
    if ((a.do || []).length) out.push(`     do: ${a.do.map(step).join(" · ")}`);
  }
}
console.log(out.map((l) => (l.includes("\n") ? l : cut(l, WIDTH))).join("\n"));
