// Shorts — one vertical 9:16 video per script part ("### Part N · Title"), cut from the finished long video.
// Template (learned from the reference shorts): the 16:9 frame sits full-width in the middle, a blurred and
// darkened copy of the same frame fills the background, a header above reads "PART N" + the series line in
// yellow, and a closing card asks viewers to follow for the next part (the last part points to the full video).
// H1 text layer (owner 2026-10-17): when renders/<EP>_clean.mp4 exists (`render.mjs --clean`: the same video without the
// Situation Bar / FILE NOTE tab / LESSON strip), the short uses it and sets that text (video/text_layer.json) in the
// upper band, between the header and the picture, so no text sits on the 16:9 frame. Full-screen cards stay pictures.
//
//   node pipeline/shorts.mjs <E###> [--parts 1,2] [--force]   (--parts = Short numbers; youtube.json → short_plan splits/trims parts)
//   → episodes/<ep>/renders/shorts/E###_part01.mp4 … + E###_shorts.md (titles, descriptions)
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { episodeDir, loadConfig, readJson, parseArgs, ensureDir, log, storyParts, seriesTitle, noVerticalForH3 } from "./lib/common.mjs";
import { shortUnits } from "./lib/short-units.mjs";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));

const args = parseArgs();
const dir = episodeDir(args._[0]);
noVerticalForH3(dir, "shorts");
const CFG = loadConfig();
// GPU encode (NVENC) when channel.config video.gpu_encode is on (owner asked 2026-10-18 to use the GPU where it helps)
const VENC = CFG.video?.gpu_encode ? ["-c:v", "h264_nvenc", "-preset", "p5", "-rc", "vbr", "-cq", "19", "-b:v", "0", "-pix_fmt", "yuv420p"] : ["-c:v", "libx264", "-preset", "medium", "-crf", "19"];
const SC = { width: 1080, height: 1920, font: "C:/Windows/Fonts/arialbd.ttf", end_card_s: 2.6, max_s: 180, lufs: -14, ...(CFG.shorts || {}) };
const ep = readJson(path.join(dir, "episode.json"));
const plan = readJson(path.join(dir, "shots.json"));
const tl = readJson(path.join(dir, "timeline.json"));
const EP = ep.episode_id;
const long0 = path.join(dir, "renders", `${EP}_final.mp4`);
const cleanMp4 = path.join(dir, "renders", `${EP}_clean.mp4`);
const layerPath = path.join(dir, "video", "text_layer.json");
// the clean render must come from the same build as the text layer
const useLayer = !args["no-layer"] && fs.existsSync(cleanMp4) && fs.existsSync(layerPath) && fs.statSync(cleanMp4).mtimeMs >= fs.statSync(layerPath).mtimeMs;
const long = useLayer ? cleanMp4 : long0;
const LAYER = useLayer ? readJson(layerPath).items || [] : [];
if (!useLayer && fs.existsSync(layerPath)) log(`note: no current text-free render — bars and FILE NOTE stay inside the 16:9 frame (band layout: node pipeline/render.mjs ${EP} --clean)`);
if (!fs.existsSync(long)) {
  console.error(`STOP: ${path.relative(dir, long)} does not exist — render the long video first (node pipeline/run.mjs render ${EP}).`);
  process.exit(2);
}
const parts = ep.parts || [];
if (!parts.length) {
  console.error(`STOP: the script has no "### Part N · Title" headings, so there is nothing to cut. (Script format v2 defines the parts.)`);
  process.exit(2);
}
const outDir = ensureDir(path.join(dir, "renders", "shorts"));
const tmp = ensureDir(path.join(outDir, "_tmp"));
const want = args.parts ? new Set(String(args.parts).split(",").map(Number)) : null;

// Series line: "Zombie × Doctor · Part 1: The Night Shift" → "ZOMBIE × DOCTOR"
const series = (p) => String(p.short_title || "").split(/\s+·\s+(?:Ep\.\s*\d+\s+)?Part\b/i)[0].trim() || `${ep.front.world?.name || ""} × ${ep.front.profession?.name || ""}`;


const ff = (a, what) => {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...a], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${what}: ${r.stderr.slice(-600)}`);
};
const esc = (p) => p.replace(/\\/g, "/").replace(/:/g, "\\:");
const textFile = (name, s) => {
  const f = path.join(tmp, name);
  fs.writeFileSync(f, s, "utf8");
  return esc(f);
};

/**
 * ASS captions for one short: each narration line (exact start/end from timeline.json) is split into
 * 1–3-word chunks at punctuation; a chunk's share of the line follows its letter count. Big bold white
 * text with a black outline, a small pop-in per chunk, numbers in yellow.
 */
function captionsAss(t0, t1, { W, H, y, layerY = null, cuts = [] }) {
  const ts = (t) => {
    const c = Math.max(0, Math.round(mapCut(t, cuts) * 100));
    return `${Math.floor(c / 360000)}:${String(Math.floor(c / 6000) % 60).padStart(2, "0")}:${String(Math.floor(c / 100) % 60).padStart(2, "0")}.${String(c % 100).padStart(2, "0")}`;
  };
  const max = SC.caption_words || 5;
  const maxChars = SC.caption_chars || 24;
  // lead-ins shown on their own, pale yellow, without the trailing ":" / ","
  const LEAD = /^(File note|For the record|The limit|Its limit|(?:[A-Z][\w-]*(?: [\w-]+)?'s )?[Rr]ule \w+|(?:First|Second|New) problem)[:,]\s+/i;
  const ev = [];
  // lines inside a cut span (short_plan.skip) are not captioned
  const inCut = (e) => cuts.some(([a, b]) => (e.start + e.end) / 2 - t0 > a && (e.start + e.end) / 2 - t0 < b);
  for (const e of tl.entries.filter((x) => x.kind === "narration" && x.start >= t0 - 0.05 && x.end <= t1 + 0.05 && !inCut(x))) {
    let body = lineText(e).replace(/[“”]/g, '"');
    const chunks = [];
    const lead = body.match(LEAD);
    if (lead) {
      chunks.push({ words: lead[1].split(/\s+/), lead: true });
      body = body.slice(lead[0].length);
    }
    let cur = [];
    for (const w of body.split(/\s+/).filter(Boolean)) {
      cur.push(w);
      if (cur.length >= max || /[,.;:!?]["']?$/.test(w) || cur.join(" ").length >= maxChars) (chunks.push({ words: cur }), (cur = []));
    }
    if (cur.length) chunks.push({ words: cur });
    const weight = (c) => c.words.join(" ").replace(/[^\w]/g, "").length + 2 * c.words.length;
    const total = chunks.reduce((a, c) => a + weight(c), 0);
    let t = e.start;
    for (const c of chunks) {
      const d = ((e.end - e.start) * weight(c)) / total;
      let text = c.words
        .map((w) => w.replace(/[{}\\]/g, ""))
        .join(" ")
        .replace(/\.(["']?)$/, "$1") // no full stop at the end of a caption
        .replace(/\s+"$/, '"');
      if (c.lead) text = `{\\c&H9EE6F5&}${text}`;
      else text = text.replace(/(\S*\d\S*)/g, "{\\c&H42C5F5&}$1{\\c&HFFFFFF&}");
      ev.push(`Dialogue: 0,${ts(t - t0)},${ts(t + d - t0 + 0.04)},Cap,,0,0,0,,{\\an5\\pos(${W / 2},${y})\\fad(60,0)}${text}`);
      t += d;
    }
  }
  // text layer in the upper band: the Situation Bar (paper-white strip) above the FILE NOTE (manila tab)
  if (layerY) for (const x of LAYER.filter((x) => x.kind !== "lesson" && x.start < t1 && x.start + x.dur > t0)) {
    const a = Math.max(0, x.start - t0), b = Math.min(t1 - t0, x.start + x.dur - t0);
    const txt = String(x.text).replace(/[{}\\]/g, "");
    if (x.kind === "bar") ev.push(`Dialogue: 1,${ts(a)},${ts(b)},Bar,,0,0,0,,{\\an5\\pos(${W / 2},${layerY.bar})\\fad(120,120)}${txt}`);
    else ev.push(`Dialogue: 1,${ts(a)},${ts(b)},Fact,,0,0,0,,{\\an5\\pos(${W / 2},${layerY.fact})\\fad(120,120)}{\\c&H1E1E1E&}${txt}`);
  }
  return `[Script Info]
ScriptType: v4.00+
PlayResX: ${W}
PlayResY: ${H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Bar,Courier New,40,&H001E1E1E,&H001E1E1E,&H00E3EEF2,&H00E3EEF2,-1,0,0,0,100,100,1,0,3,12,0,5,40,40,0,1
Style: Fact,Courier New,36,&H001E1E1E,&H001E1E1E,&H00A0D3E8,&H00A0D3E8,-1,0,0,0,100,100,0,0,3,12,0,5,40,40,0,1
Style: Cap,${SC.caption_font || "Arial Black"},${SC.caption_size || 68},&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,1,0,1,5,2,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${ev.join("\n")}
`;
}

const md = [`# ${EP} — Shorts`, "", `Cut from \`${path.basename(long)}\` · one short per script part. Upload in order; each ends on the part's cliffhanger.`, "On upload: set **Related video** = the full episode (the Short shows a tappable link to it).", ""];
// SEO text for each Short: the part's own hook first (the line shown under the Short), where it sits in the
// story, a pointer to the full video, then hashtags (#shorts first; the list comes from youtube.json).
const ytPath = path.join(dir, "youtube.json");
const Y = fs.existsSync(ytPath) ? readJson(ytPath) : {};
// one Short per part, or per piece of a split part (youtube.json → short_plan, lib/short-units.mjs)
const units = shortUnits(ep, plan, tl, Y);
// story-wide numbering (Part 1–10 over Ep. 1 + Ep. 2): header, title, description and end card; only the story's last part points to the full video
const SP = storyParts(ep);
const partOffset = SP.offset;
const sn = (u) => u.n + partOffset;
const totalShorts = SP.total + units.length - parts.length;
const isLastShort = (u) => u === units[units.length - 1] && SP.isStoryEnd(u.part.n);
const inUnit = (u) => (e) => e.start >= u.start - 0.05 && e.start < u.end - 0.05;
// a line re-worded for the voice (owner's local change, e.g. H2-E010 s1_002 "superstar") shows its spoken words:
// youtube.json → short_plan.captions { "<line id>": "text" }
const lineText = (e) => Y.short_plan?.captions?.[e.id] || e.text;
const seenTitles = new Map();
// a part a little over the Shorts limit plays slightly faster (≤ 5 %, voice pitch kept by atempo) instead of losing story
function speedFor(dur) {
  const room = SC.max_s - 0.3 - SC.end_card_s;
  return dur > room && dur / room <= (SC.max_speedup ?? 1.05) ? +(dur / room).toFixed(4) : 1;
}
// one-video parts run up to ~480 words (2026-10-20, H1-E003 Part 1: 191 s). When even ×1.05 is not enough, the Short first drops
// SILENT spans (no narration plays there): the full-screen day cards after the part's first one, then the still tails of the
// status cards and rule cards (their first 2 s, with the stamp / the rule, stay). Parts that fit get no cuts (byte-for-byte as before).
// Returns [[a, b], …] in Short-local seconds (before the speed-up).
// The shots short_plan.skip names (2026-10-25) are always left out, before any silent card.
function cutsFor(u, start, end) {
  const dur = end - start;
  const room = (SC.max_s - 0.3 - SC.end_card_s) * (SC.max_speedup ?? 1.05);
  const cuts = (u.skip || []).map(([a, b]) => [a - start, b - start]);
  if (dur - cutLen(cuts) <= room) return cuts;
  let need = dur - cutLen(cuts) - room + 0.05;
  const free = (a, b) => !cuts.some(([x, y]) => a < y && b > x);
  const bars = tl.entries.filter((e) => e.kind === "bar" && e.day_card && e.start > start + 0.5 && e.start < end - 1);
  for (const b of bars) {
    if (need <= 0) break;
    if (!free(b.start - start, b.start - start + b.day_card)) continue;
    cuts.push([b.start - start, b.start - start + b.day_card]);
    need -= b.day_card;
  }
  const cards = (type) => tl.entries.filter((e) => e.kind === "card" && e.card?.type === type && e.start > start && e.end < end);
  for (const c of [...cards("status"), ...cards("rule")]) {
    if (need <= 0) break;
    const len = Math.min(need, c.end - c.start - 2.0);
    if (len < 0.3 || !free(c.end - start - len, c.end - start)) continue;
    cuts.push([c.end - start - len, c.end - start]);
    need -= len;
  }
  return cuts.sort((x, y) => x[0] - y[0]);
}
// Short-local time after the cuts (before the speed-up)
const mapCut = (t, cuts) => t - cuts.reduce((a, [x, y]) => a + Math.max(0, Math.min(y, t) - x), 0);
const cutLen = (cuts) => cuts.reduce((a, [x, y]) => a + y - x, 0);
// Short title (owner 2026-10-19): "<Job> in <World> · Part P · Day N: <Cover Hook> #tags" — P runs 1–10 over the story, N = the day the part opens on (the Situation
// Bar in force at its first line) instead of "Ep. 1 Part 1: <part title>", and the cover hook (youtube.json → short_covers.text)
// in Title Case instead of the part title. No hook → "· Part P · Day N" alone; over 100 characters → the hook is dropped.
function partDay(u) {
  // the cold open (owner 2026-11-18) is a later day told first: the Part 1 Short is titled by its story day (Day 0), not the cold open's
  const first = tl.entries.find((e) => e.kind === "narration" && inUnit(u)(e) && !["COLD", "EXHIBIT"].some((t) => (e.tags || []).includes(t))) || tl.entries.find((e) => e.part === u.part.n);
  const bars = tl.entries.filter((e) => e.kind === "bar" && !e.cold && !e.exhibit &&(first ? e.start <= first.start + 0.01 : e.part === u.part.n));
  const bar = bars[bars.length - 1] || tl.entries.find((e) => e.kind === "bar" && e.part === u.part.n);
  const m = String(bar?.text || "").match(/\bDAY\s+(\d+)/i);
  return m ? Number(m[1]) : bar?.day ?? null;
}
const SMALL = new Set("a an and as at but by for from in into nor of on or the to up with".split(" "));
const titleCase = (s) =>
  String(s).trim().replace(/[.!]+$/, "").split(/\s+/).map((w, i, a) => (i && i < a.length - 1 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1))).join(" ");
function shortTitle(u, tags) {
  const p = u.part;
  // one-video stories (Drive README 2026-10-19, owner chose 2026-10-20): the title is the script's parts[].short_title
  // ("<Job> in <World> · Part N: <Part title>"), the world hashtags after it when they fit in 100 characters
  if ((ep.one_video || ep.story?.one_video) && p.short_title && u.pieces === 1 && u.n === p.n) {
    const t = [p.short_title, ...tags].join(" ");
    return t.length <= 100 ? t : p.short_title;
  }
  const day = partDay(u);
  const hook = (Y.short_covers || []).find((c) => c.part === u.n)?.text;
  const head = `${series(p)} · Part ${sn(u)}${day == null ? "" : ` · Day ${day}`}`;
  const withHook = [`${head}${hook ? `: ${titleCase(hook)}` : ""}`, ...tags].join(" ");
  if (!hook) log(`! short ${u.n}: no youtube.json → short_covers text, the Short title has no hook`);
  return withHook.length <= 100 ? withHook : [head, ...tags].join(" ");
}
function shortNotes(u, out, start, end, dur) {
  const p = u.part;
  const skipped = (e) => u.skip.some(([a, b]) => e.start >= a - 0.01 && e.start < b);
  const hook = tl.entries.filter((e) => e.kind === "narration" && inUnit(u)(e) && !skipped(e)).slice(0, 2).map(lineText).join(" ");
  // the world's channel hashtags (channel.config.json → youtube.world_tags): after the title and in the description
  const WT = CFG.youtube?.world_tags?.[String(ep.front.world?.id || "").toUpperCase()] || {};
  const title = shortTitle(u, WT.short_title || []);
  if (seenTitles.has(title)) log(`! short ${u.n}: same Short title as short ${seenTitles.get(title)} — give it a different short_covers text`);
  seenTitles.set(title, u.n);
  const world = String(ep.front.world?.name || "").toLowerCase().replace(/\W+/g, "");
  const tags = [...new Set([...(Y.shorts_tags || ["#shorts", "#survival", ...(world ? [`#${world}`] : [])]), ...(WT.short_desc || [])])];
  const isLast = isLastShort(u);
  const desc = [
    hook,
    "",
    `Part ${sn(u)} of ${totalShorts}: ${u.title}. ${isLast ? "The final part." : `Next: Part ${sn(u) + 1}. Follow so you don't miss it.`}`,
    `▶️ Full story: ${seriesTitle(ep, CFG) || (Y.titles || [ep.front.title])[0]}`,
    "",
    tags.join(" "),
  ].join("\n");
  const cuts = cutsFor(u, start, end), cut = cutLen(cuts);
  const sp = speedFor(dur - cut), total = (dur - cut) / sp + SC.end_card_s;
  const fence = "```";
  return [
    `## Part ${sn(u)} · ${u.title}`,
    "",
    `- File: \`renders/shorts/${path.basename(out)}\` · ${total.toFixed(0)} s · ${start.toFixed(1)}–${end.toFixed(1)} s of the long video${cuts.length ? ` · ${cut.toFixed(1)} s cut (${cuts.length} span${cuts.length > 1 ? "s" : ""}${u.skip.length ? `, ${u.skip.length} left-out shot${u.skip.length > 1 ? "s" : ""}` : ""})` : ""}${sp > 1 ? ` · plays at ×${sp}` : ""}${total > SC.max_s ? ` · ⚠️ over ${SC.max_s} s` : ""}`,
    `- Title (${title.length}/100): **${title}**${title.length > 100 ? " ⚠️ too long" : ""}`,
    ...(() => {
      // covers from short-covers.mjs: upload the jpg if the channel has "Upload thumbnail" for Shorts, else pick that frame in the app
      const cf = path.join(outDir, "covers", "covers.json");
      const c = fs.existsSync(cf) ? readJson(cf).find((x) => x.part === u.n) : null;
      // covers.json holds the frame time in the uncut, unsped part: map it through the cuts and the speed-up
      const at = c ? +(mapCut(c.frame_at_s, cuts) / sp).toFixed(1) : null;
      return c ? [`- Cover: \`${c.cover}\` · or in the YouTube app pick the frame at **${at} s**`] : [];
    })(),
    "- Description:",
    "",
    fence,
    desc,
    fence,
    "",
  ];
}
for (const u of units) {
  const p = u.part;
  const out = path.join(outDir, `${EP}_part${String(u.n).padStart(2, "0")}.mp4`);
  const { start, end } = u;
  const dur = end - start;
  if (want && !want.has(u.n)) {
    // --parts: the other parts are not cut again, but keep their notes (E###_shorts.md lists every part)
  } else if (args["notes-only"]) {
    // --notes-only: rewrite E###_shorts.md without cutting again
  } else if (fs.existsSync(out) && !args.force) {
    log(`skip short ${u.n} (exists; --force to redo)`);
  } else {
    const cuts = cutsFor(u, start, end), keepDur = dur - cutLen(cuts);
    const sp = speedFor(keepDur);
    if (cuts.length) log(`short ${u.n}: ${dur.toFixed(1)} s → ${cutLen(cuts).toFixed(1)} s cut (${cuts.map(([a, b]) => `${a.toFixed(1)}–${b.toFixed(1)}`).join(", ")})`);
    if (sp > 1) log(`short ${u.n}: ${keepDur.toFixed(1)} s → plays at ×${sp} to stay under ${SC.max_s} s`);
    // the kept spans are trimmed and joined first (short audio fades at each join), then framed as usual
    const keep = [];
    for (let i = 0, a = 0; i <= cuts.length; i++) {
      const b = i < cuts.length ? cuts[i][0] : dur;
      if (b - a > 0.05) keep.push([a, b]);
      if (i < cuts.length) a = cuts[i][1];
    }
    const pre = cuts.length
      ? `[0:v]split=${keep.length}${keep.map((_, i) => `[kv${i}]`).join("")};[0:a]asplit=${keep.length}${keep.map((_, i) => `[ka${i}]`).join("")};` +
        keep.map(([a, b], i) => `[kv${i}]trim=${a.toFixed(3)}:${b.toFixed(3)},setpts=PTS-STARTPTS[sv${i}];[ka${i}]atrim=${a.toFixed(3)}:${b.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st=${Math.max(0, b - a - 0.06).toFixed(3)}:d=0.06[sa${i}];`).join("") +
        `${keep.map((_, i) => `[sv${i}][sa${i}]`).join("")}concat=n=${keep.length}:v=1:a=1[cv][ca];`
      : "";
    const V0 = cuts.length ? "[cv]" : "[0:v]", A0 = cuts.length ? "[ca]" : "[0:a]";
    const W = SC.width, H = SC.height, FH = Math.round((W * 9) / 16), FY = Math.round((H - FH) / 2);
    const font = esc(SC.font);
    const head = textFile(`p${u.n}_head.txt`, `PART ${sn(u)}`);
    // header: PART N, then the series name and the part title on two lines (split at the "·")
    const subA = textFile(`p${u.n}_subA.txt`, series(p).toUpperCase());
    const subB = textFile(`p${u.n}_subB.txt`, String(u.title).toUpperCase());
    // each line fits the 1080 px width on its own (Arial Bold caps ≈ 0.68 em per character)
    const fit = (t, max) => Math.max(26, Math.min(max, Math.floor((W - 90) / (t.length * 0.68))));
    const sizeA = fit(series(p), 46), sizeB = fit(String(u.title), 56);
    const isLast = isLastShort(u);
    // closing card (owner 2026-10-25): "NEXT" above a big yellow "PART N", an arrow that shoots in with speed streaks, then
    // nudges forward while three chevrons light up in turn; the story's last Short points to the full video instead
    const endA = textFile(`p${u.n}_endA.txt`, isLast ? SC.final_line_1 || "The full story is on YouTube" : SC.next_label || "NEXT");
    const endB = textFile(`p${u.n}_endB.txt`, isLast ? SC.final_line_2 || "Survival by Profession · link in bio" : (SC.next_part || "PART {n}").replace("{n}", sn(u) + 1));
    // captions in the empty lower third (most Shorts are watched muted)
    const assFile = path.join(tmp, `p${u.n}.ass`);
    // with a text layer the header moves up so the bar and the FILE NOTE fit between it and the picture
    const HY = useLayer ? { head: 214, a: 330, b: 392, bar: FY - 150, fact: FY - 74 } : { head: FY - 300, a: FY - 178, b: FY - 112 };
    fs.writeFileSync(assFile, captionsAss(start, end, { W, H, y: Math.round(FY + FH + (H - FY - FH) * (SC.caption_pos ?? 0.2)), layerY: useLayer ? HY : null, cuts }), "utf8");
    const subs = SC.captions === false ? "" : `subtitles=filename='${esc(assFile)}':fontsdir='${esc(SC.fonts_dir || "C:/Windows/Fonts")}',`;
    // 1) body: blurred cover background + full-width frame + header + captions
    const body = path.join(tmp, `p${u.n}_body.mp4`);
    ff(
      [
        "-ss", start.toFixed(3), "-t", dur.toFixed(3), "-i", long,
        "-filter_complex",
        pre +
          `${V0}split=2[a][b];` +
          `[a]scale=-2:${H},crop=${W}:${H},boxblur=28:2,eq=brightness=-0.16:saturation=0.85[bg];` +
          `[b]scale=${W}:${FH}[fg];` +
          `[bg][fg]overlay=0:${FY},` +
          `drawtext=fontfile='${font}':textfile='${head}':fontcolor=white:fontsize=92:x=(w-text_w)/2:y=${HY.head}:shadowcolor=black@0.6:shadowx=3:shadowy=3,` +
          `drawtext=fontfile='${font}':textfile='${subA}':fontcolor=0xF5C542:fontsize=${sizeA}:x=(w-text_w)/2:y=${HY.a}:shadowcolor=black@0.6:shadowx=2:shadowy=2,` +
          `drawtext=fontfile='${font}':textfile='${subB}':fontcolor=white:fontsize=${sizeB}:x=(w-text_w)/2:y=${HY.b}:shadowcolor=black@0.6:shadowx=2:shadowy=2,` +
          subs +
          (sp > 1 ? `setpts=PTS/${sp},` : "") +
          `fps=30,format=yuv420p[v];` +
          `${A0}${sp > 1 ? `atempo=${sp},` : ""}afade=t=in:d=0.15,afade=t=out:st=${Math.max(0, keepDur / sp - 0.5).toFixed(3)}:d=0.5[au]`,
        "-map", "[v]", "-map", "[au]", ...VENC, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", body,
      ],
      `short ${u.n} body`,
    );
    // 2) closing card
    const card = path.join(tmp, `p${u.n}_end.mp4`);
    const fb = esc(SC.end_font || "C:/Windows/Fonts/ariblk.ttf");
    let cardIn, cardFx;
    if (isLast) {
      cardIn = [];
      cardFx =
        `[0:v]drawtext=fontfile='${font}':textfile='${endA}':fontcolor=white:fontsize=66:x=(w-text_w)/2:y=(h/2)-90,` +
        `drawtext=fontfile='${font}':textfile='${endB}':fontcolor=0xF5C542:fontsize=40:x=(w-text_w)/2:y=(h/2)+10,format=yuv420p[v]`;
    } else {
      if (!fs.existsSync(path.join(tmp, "arrow.png"))) spawnSync("python", [path.join(here, "short_arrow.py"), tmp]);
      const ax = `(W-w)/2-90`;
      const X = `if(lt(t\,0.45)\,${ax}-820*pow(1-t/0.45\,3)\,${ax}+30*sin(2*PI*1.6*(t-0.45)))`;
      const chev = textFile(`chev.txt`, ">");
      const chevron = (dx, ph) => `drawtext=fontfile='${fb}':textfile='${chev}':fontcolor=0xF5C542:fontsize=150:x=w/2+${dx}:y=h/2+120:alpha='if(lt(t,0.6),0,max(0.12,1-3*abs(mod(t*1.6,1)-${ph})))'`;
      cardIn = ["-i", path.join(tmp, "arrow.png"), "-i", path.join(tmp, "streak.png")];
      cardFx =
        `[0:v]drawtext=fontfile='${fb}':textfile='${endA}':fontcolor=white:fontsize=100:x=(w-text_w)/2:y=h/2-330+18*exp(-9*t):alpha='min(1,t/0.22)',` +
        `drawtext=fontfile='${fb}':textfile='${endB}':fontcolor=0xF5C542:borderw=7:bordercolor=black:fontsize='if(lt(t,0.12),2,170+80*exp(-11*(t-0.12))*cos(18*(t-0.12)))':x=(w-text_w)/2:y=h/2-200-(text_h-170)/2:enable='gte(t,0.12)'[t0];` +
        `[t0][3:v]overlay=x='${X}-440':y=H/2+60:enable='lt(t,0.5)'[t1];[t1][2:v]overlay=x='${X}':y=H/2+60[t2];` +
        `[t2]${chevron(200, 0.17)},${chevron(290, 0.5)},${chevron(380, 0.83)},format=yuv420p[v]`;
    }
    ff(
      [
        "-f", "lavfi", "-i", `color=c=0x1C1C1E:s=${W}x${H}:r=30:d=${SC.end_card_s}`,
        "-f", "lavfi", "-i", `anullsrc=r=48000:cl=stereo`,
        ...cardIn,
        "-filter_complex", cardFx,
        "-map", "[v]", "-map", "1:a", "-t", String(SC.end_card_s), ...VENC, "-c:a", "aac", "-b:a", "192k", card,
      ],
      `short ${u.n} end card`,
    );
    // 3) join + loudness
    const list = path.join(tmp, `p${u.n}_list.txt`);
    fs.writeFileSync(list, `file '${body.replace(/\\/g, "/")}'\nfile '${card.replace(/\\/g, "/")}'\n`);
    ff(["-f", "concat", "-safe", "0", "-i", list, "-c:v", "copy", "-af", `loudnorm=I=${SC.lufs}:TP=-1.5:LRA=11`, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", out], `short ${u.n} join`);
    const total = keepDur / sp + SC.end_card_s;
    log(`✓ short ${u.n} · ${total.toFixed(1)}s · ${path.relative(dir, out)}${total > SC.max_s ? `  ! longer than ${SC.max_s}s (YouTube Shorts limit)` : ""}`);
  }
  md.push(...shortNotes(u, out, start, end, dur));
}
fs.writeFileSync(path.join(dir, "renders", `${EP}_shorts.md`), md.join("\n"));
fs.rmSync(tmp, { recursive: true, force: true });
log(`shorts notes → renders/${EP}_shorts.md`);
