// Contact sheets for reviewing shot images (labels: shot id, duration, cast).
//   node pipeline/review.mjs <E###> [--per 12] [--cols 4]
// → episodes/<ep>/images/_review/contact_01.jpg ...
//   --new: only frames drawn this run (skips `reuse` copies and reframes) → _review/new_01.jpg ...
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { episodeDir, readJson, parseArgs, ensureDir, log } from "./lib/common.mjs";

const args = parseArgs();
const dir = episodeDir(args._[0]);
const per = Number(args.per || 12);
const cols = Number(args.cols || 4);
const plan = readJson(path.join(dir, "shots.json"));
const out = ensureDir(path.join(dir, "images", "_review"));
const prefix = args.new ? "new" : "contact";
for (const f of fs.readdirSync(out)) if (f.startsWith(prefix + "_")) fs.unlinkSync(path.join(out, f));

const tiles = [];
for (const s of plan.shots) {
  if (s.layout === "card" || s.layout === "rule") continue; // drawn by the composition
  if (args.new && (s.reuse || s.image)) continue;
  const files = s.layout?.startsWith("split") ? (s.panels || []).map((_, k) => `${s.id}_p${k + 1}`) : [s.image || s.id];
  // show what the camera ends on: a focus/reframe shot is cropped to its final framing
  const z = s.focus ? Math.max(1, s.focus.end ?? (s.focus.start !== undefined && s.focus.start < (s.focus.zoom ?? 1.6) ? s.focus.zoom ?? 1.6 : (s.focus.zoom ?? 1.6) * 1.05)) : 1;
  const crop = z > 1 ? `crop=iw/${z.toFixed(3)}:ih/${z.toFixed(3)}:iw*${(s.focus.x ?? 0.5).toFixed(3)}*(1-1/${z.toFixed(3)}):ih*${(s.focus.y ?? 0.5).toFixed(3)}*(1-1/${z.toFixed(3)}),` : "";
  const tag = s.image ? `  REFRAME of ${s.image.replace("sh_", "")} x${z.toFixed(1)}` : s.base ? `  base ${s.base.replace("sh_", "")}` : "";
  for (const f of files) tiles.push({ file: path.join(dir, "images", `${f}.jpg`), crop, label: `${s.image ? s.id : f}  ${s.dur}s  ${(s.cast || []).join("+")}${tag}` });
}
const font = "C\\:/Windows/Fonts/arialbd.ttf";
const esc = (t) => t.replace(/\\/g, "\\\\").replace(/:/g, "\\:").replace(/'/g, "").replace(/%/g, "\\%");
for (let p = 0; p * per < tiles.length; p++) {
  const page = tiles.slice(p * per, (p + 1) * per);
  const inputs = [];
  const filters = [];
  page.forEach((t, i) => {
    const exists = fs.existsSync(t.file);
    if (exists) inputs.push("-i", t.file);
    else inputs.push("-f", "lavfi", "-i", "color=c=0x552222:s=480x270:d=1");
    filters.push(`[${i}:v]${exists ? t.crop || "" : ""}scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2,drawbox=y=0:w=480:h=26:color=black@0.7:t=fill,drawtext=fontfile='${font}':text='${esc(exists ? t.label : t.label + "  MISSING")}':x=6:y=5:fontsize=15:fontcolor=white[t${i}]`);
  });
  const rows = Math.ceil(page.length / cols);
  while (filters.length < rows * cols) {
    const i = filters.length;
    inputs.push("-f", "lavfi", "-i", "color=c=0x111111:s=480x270:d=1");
    filters.push(`[${i}:v]null[t${i}]`);
  }
  const layout = filters.map((_, i) => `${(i % cols) * 480}_${Math.floor(i / cols) * 270}`).join("|");
  const graph = `${filters.join(";")};${filters.map((_, i) => `[t${i}]`).join("")}xstack=inputs=${filters.length}:layout=${layout}`;
  const file = path.join(out, `${prefix}_${String(p + 1).padStart(2, "0")}.jpg`);
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...inputs, "-filter_complex", graph, "-frames:v", "1", "-q:v", "3", file], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  log(file);
}
