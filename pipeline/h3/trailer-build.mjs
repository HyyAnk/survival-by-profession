// H3 trailer build: trailer.json → edit → trailer/video/ (HyperFrames, 1080×1920).
// Picture: every shot is cut from its Muse clip, graded, scaled to 1080×1920 with an optional punch-in, and joined with
// black gaps into ONE picture file. Sound: music pieces, SFX and voice lines premixed into ONE wav (music+SFX ducked
// under the voice, −14 LUFS). The HyperFrames project only lays the code-set type and white flashes over the picture.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, readJson, ensureDir, log } from "../lib/common.mjs";

const W = 1080, H = 1920, FPS = 30;

function ff(args, what) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`${what}: ${r.stderr.slice(-800)}`);
}
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function buildTrailer(dir, plan, opts = {}) {
  const T = path.join(dir, "trailer");
  const E = plan.edit;
  const B = path.join(T, "build");
  const V = path.join(T, "video");
  ensureDir(B);
  ensureDir(path.join(V, "assets"));
  ensureDir(path.join(V, "compositions"));
  const clipFile = (id) => (plan.test_clips?.[id] ? path.join(T, plan.test_clips[id]) : path.join(T, "clips", `${id}.mp4`));

  // ---- picture: shots + black gaps, one segment file each, then concat
  const shots = [...E.shots].sort((a, b) => a.at - b.at);
  const segs = [];
  let t = 0;
  const black = (d) => {
    const f = path.join(B, `seg_${String(segs.length).padStart(2, "0")}_black.mp4`);
    ff(["-f", "lavfi", "-i", `color=black:s=${W}x${H}:r=${FPS}:d=${d.toFixed(3)}`, "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", f], "black");
    segs.push(f);
  };
  for (const s of shots) {
    if (s.at - t > 0.01) black(s.at - t);
    let src = clipFile(s.clip);
    const still = path.join(T, "keys", `${s.clip}.jpg`);
    const draft = !fs.existsSync(src) && opts.draft;
    if (draft) src = fs.existsSync(still) ? still : null;
    if (!draft && !fs.existsSync(src)) throw new Error(`missing clip ${s.clip} (${src}) — --draft uses the keyframe`);
    if (draft && !src) { black(s.dur); t = s.at + s.dur; continue; }
    const [s0, s1] = s.punch || [1, 1];
    const S = `(${s0}+${(s1 - s0).toFixed(4)}*min(t/${s.dur},1))`;
    const rate = s.rate || 1;
    const vf = [
      `trim=start=${s.from || 0}:duration=${(s.dur * rate).toFixed(3)}`, "setpts=(PTS-STARTPTS)/" + rate,
      `fps=${FPS}`,
      `scale=w='trunc(${W}*${S}/2)*2':h='trunc(${H}*${S}/2)*2':eval=frame:flags=lanczos`,
      // x / y (0 … 1) anchor a punch-in, e.g. on the action in a corner, or to keep a Muse anomaly out of frame
      `crop=${W}:${H}:(iw-${W})*${s.x ?? 0.5}:(ih-${H})*${s.y ?? 0.5}`,
      // trailer grade: a touch more contrast and colour, darker edges
      "eq=contrast=1.07:saturation=1.08:gamma=0.97", "vignette=angle=PI/5", "unsharp=5:5:0.4",
      "format=yuv420p",
    ].join(",");
    const f = path.join(B, `seg_${String(segs.length).padStart(2, "0")}_${s.clip}.mp4`);
    ff([...(draft ? ["-loop", "1", "-framerate", String(FPS), "-t", String((s.from || 0) + s.dur * rate + 0.5)] : []), "-i", src, "-an", "-vf", vf, "-t", s.dur.toFixed(3), "-c:v", "libx264", "-preset", "fast", "-crf", "16", f], `shot ${s.clip}`);
    segs.push(f);
    t = s.at + s.dur;
  }
  if (E.duration - t > 0.01) black(E.duration - t);
  const list = path.join(B, "concat.txt");
  fs.writeFileSync(list, segs.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"));
  ff(["-f", "concat", "-safe", "0", "-i", list, "-c", "copy", path.join(V, "assets", "picture.mp4")], "concat");
  log(`picture: ${shots.length} shots, ${segs.length} segments → video/assets/picture.mp4`);

  // ---- sound: music + SFX bus ducked under the voice bus, then −14 LUFS
  const lib = readJson(path.join(ROOT, "channel", "audio", "library.json"));
  const sfxFile = (n) => {
    const it = lib.items.find((x) => x.id === n);
    if (!it) throw new Error(`sfx ${n} not in the library`);
    return path.join(ROOT, "channel", "audio", it.file);
  };
  const inputs = [], bed = [], voice = [];
  const add = (file, o, bus) => {
    const i = inputs.length / 2;
    inputs.push("-i", file);
    const ms = Math.round(o.at * 1000);
    const chain = [`aresample=48000`, "aformat=channel_layouts=stereo"];
    if (o.from || o.dur) chain.push(`atrim=start=${o.from || 0}${o.dur ? `:duration=${o.dur}` : ""}`, "asetpts=PTS-STARTPTS");
    if (o.fade_in) chain.push(`afade=t=in:d=${o.fade_in}`);
    if (o.fade_out && o.dur) chain.push(`afade=t=out:st=${Math.max(0, o.dur - o.fade_out)}:d=${o.fade_out}`);
    chain.push(`volume=${o.vol ?? 1}`, `adelay=${ms}|${ms}`);
    bus.push(`[${i}:a]${chain.join(",")}[a${i}]`);
    return `[a${i}]`;
  };
  const bedTags = [], voiceTags = [];
  for (const m of E.music) bedTags.push(add(path.join(ROOT, E.music_dir, m.file), m, bed));
  for (const s of E.sfx) if ((s.vol ?? 1) > 0) bedTags.push(add(sfxFile(s.name), s, bed));
  for (const v of E.voice) voiceTags.push(add(path.join(dir, "voice", "lines", `${v.id}.wav`), { at: v.at, vol: 1.0 }, voice));
  const fc = [
    ...bed, ...voice,
    `${bedTags.join("")}amix=inputs=${bedTags.length}:normalize=0:dropout_transition=0,apad=whole_dur=${E.duration}[bed]`,
    `${voiceTags.join("")}amix=inputs=${voiceTags.length}:normalize=0,volume=1.6,apad=whole_dur=${E.duration},asplit=2[vo][vk]`,
    // owner standard: every line ≥ 13 dB over the background
    `[bed][vk]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=350:makeup=1[duck]`,
    `[duck][vo]amix=inputs=2:normalize=0,atrim=duration=${E.duration},alimiter=limit=0.95:level=false[pre]`,
  ].join(";");
  const pre = path.join(B, "mix_pre.wav");
  ff([...inputs, "-filter_complex", fc, "-map", "[pre]", "-ar", "48000", pre], "mix");
  // one loudnorm pass lands ~1 LU off on a trailer's hits: measure, then trim the gain to −14 LUFS
  const norm = path.join(B, "mix_norm.wav");
  ff(["-i", pre, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", norm], "loudnorm");
  const meas = spawnSync("ffmpeg", ["-i", norm, "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const I = Number([...meas.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()?.[1] ?? -14);
  ff(["-i", norm, "-af", `volume=${(-14 - I).toFixed(2)}dB,alimiter=limit=0.89:level=false`, "-ar", "48000", path.join(V, "assets", "mix.wav")], "gain");
  log(`sound: ${E.music.length} music piece(s), ${E.sfx.length} sfx, ${E.voice.length} voice line(s) → video/assets/mix.wav`);

  // ---- HyperFrames project
  fs.writeFileSync(path.join(V, "index.html"), rootHtml(plan));
  fs.writeFileSync(path.join(V, "compositions", "type.html"), typeHtml(plan));
  if (!fs.existsSync(path.join(V, "hyperframes.json"))) fs.writeFileSync(path.join(V, "hyperframes.json"), JSON.stringify({ name: "trailer" }, null, 2));
  log(`HyperFrames project → ${V}`);
}

function rootHtml(plan) {
  const D = plan.edit.duration;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <title>Trailer</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #000; }
      #main { position: relative; width: 100%; height: 100%; overflow: hidden; background: #000; }
      #pic { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; z-index: 1; }
      .fontload { position: absolute; left: -9999px; top: 0; opacity: 0; }
      .fontload .g { font-family: "League Gothic", sans-serif; } .fontload .m { font-family: "IBM Plex Mono", monospace; font-weight: 700; }
    </style>
  </head>
  <body>
    <div id="main" data-composition-id="main" data-start="0" data-duration="${D}" data-width="${W}" data-height="${H}" data-fps="${FPS}">
      <video id="pic" class="clip" src="assets/picture.mp4" data-start="0" data-duration="${D}" data-track-index="0" muted playsinline></video>
      <div id="host-type" data-composition-id="type" data-composition-src="compositions/type.html" data-start="0" data-duration="${D}" data-track-index="1" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="z-index: 2"></div>
      <audio id="mix" class="clip" src="assets/mix.wav" data-start="0" data-duration="${D}" data-track-index="2" data-volume="1"></audio>
      <div class="fontload"><span class="g">A</span><span class="m">A</span></div>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
}

// ---- the type layer: every word on screen, set in code (never drawn by Muse)
function typeHtml(plan) {
  const E = plan.edit;
  const els = [], tw = [];
  E.text.forEach((x, n) => {
    const id = `t${String(n).padStart(2, "0")}`;
    const end = x.dur;
    const at = x.at;
    const out = (sel, d = 0.18) => tw.push(`tl.to("${sel}", { opacity: 0, filter: "blur(10px)", duration: ${d}, ease: "power2.in" }, ${(at + end - d - 0.04).toFixed(3)});`);
    if (x.kind === "counter") {
      els.push(`<div id="${id}" class="clip counter" data-start="${at}" data-duration="${end}"><div class="ctr-in"${x.top ? ` style="top:${x.top}px"` : ""}><div class="ctr-label">${esc(x.label)}</div><div class="ctr-num">${esc(x.value)}</div><div class="ctr-bar"></div></div></div>`);
      // switch-on flicker, the number lands from a blur, the red bar draws out
      tw.push(`tl.fromTo("#${id} .ctr-in", { opacity: 0 }, { keyframes: [{ opacity: 1, duration: 0.03 }, { opacity: 0.25, duration: 0.04 }, { opacity: 1, duration: 0.03 }, { opacity: 0.5, duration: 0.03 }, { opacity: 1, duration: 0.04 }] }, ${at});`);
      tw.push(`tl.fromTo("#${id} .ctr-num", { scale: 1.25, filter: "blur(14px)" }, { scale: 1, filter: "blur(0px)", duration: 0.45, ease: "expo.out" }, ${at});`);
      tw.push(`tl.fromTo("#${id} .ctr-bar", { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "power4.out" }, ${(at + 0.1).toFixed(3)});`);
      out(`#${id} .ctr-in`);
    } else if (x.kind === "line") {
      const lines = x.lines.map((l, i) => `<div class="ln ${i === x.accent ? "acc" : ""} ${i === x.lines.length - 1 ? "big" : ""}">${l.split(" ").map((w) => `<span class="w">${esc(w)}</span>`).join(" ")}</div>`).join("");
      els.push(`<div id="${id}" class="clip line${x.pos === "top" ? " top" : ""}" data-start="${at}" data-duration="${end}"><div class="shade"></div><div class="lines">${lines}</div></div>`);
      tw.push(`tl.fromTo("#${id} .shade", { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power2.out" }, ${at});`);
      tw.push(`tl.fromTo("#${id} .w", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.14, stagger: 0.08, ease: "power2.out" }, ${at});`);
      out(`#${id} .lines`);
      tw.push(`tl.to("#${id} .shade", { opacity: 0, duration: 0.2 }, ${(at + end - 0.22).toFixed(3)});`);
    } else if (x.kind === "card") {
      let k = 0;
      const lines = x.lines.map((l, i) => `<div class="ln ${i === x.accent ? "acc" : ""}"${x.size ? ` style="font-size:${x.size}px"` : ""}>${l.split(" ").map((w) => `<span class="w w${k++}">${esc(w)}</span>`).join(" ")}</div>`).join("");
      els.push(`<div id="${id}" class="clip card" data-start="${at}" data-duration="${end}"><div class="lines">${lines}</div></div>`);
      if (x.words) x.words.forEach((wt, i) => tw.push(`tl.fromTo("#${id} .w${i}", { opacity: 0, filter: "blur(10px)", scale: 1.08 }, { opacity: 1, filter: "blur(0px)", scale: 1, duration: 0.16, ease: "power3.out" }, ${(at + wt).toFixed(3)});`));
      else tw.push(`tl.fromTo("#${id} .lines", { opacity: 0, scale: 1.18, filter: "blur(16px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.35, ease: "expo.out" }, ${at});`);
      out(`#${id} .lines`);
    } else if (x.kind === "title") {
      els.push(`<div id="${id}" class="clip title" data-start="${at}" data-duration="${end}"><div class="ti-k">${esc(x.kicker)}</div><div class="ti-1">${esc(x.lines[0])}</div><div class="ti-2"${x.size2 ? ` style="font-size:${x.size2}px"` : ""}>${esc(x.lines[1])}</div><div class="ti-rule"></div></div>`);
      tw.push(`tl.fromTo("#${id} .ti-1", { opacity: 0, scale: 1.35, filter: "blur(18px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 1.1, ease: "expo.out" }, ${at});`);
      tw.push(`tl.fromTo("#${id} .ti-k", { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: "power4.out" }, ${(at + 0.45).toFixed(3)});`);
      tw.push(`tl.fromTo("#${id} .ti-2", { opacity: 0, filter: "blur(10px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.5, ease: "power3.out" }, ${(at + 0.75).toFixed(3)});`);
      tw.push(`tl.fromTo("#${id} .ti-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power4.out" }, ${(at + 0.6).toFixed(3)});`);
      out(`#${id}`, 0.25);
    } else if (x.kind === "end") {
      els.push(`<div id="${id}" class="clip endc" data-start="${at}" data-duration="${end}"><div class="en-1">${esc(x.lines[0])}</div><div class="en-2">${esc(x.lines[1])}</div><div class="en-play"><svg viewBox="0 0 100 100" width="150" height="150"><circle cx="50" cy="50" r="46" fill="#C8102E"/><path d="M40 30 L72 50 L40 70 Z" fill="#F4EEDF"/></svg></div></div>`);
      tw.push(`tl.fromTo("#${id} .en-1", { opacity: 0, filter: "blur(12px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.3, ease: "power3.out" }, ${at});`);
      tw.push(`tl.fromTo("#${id} .en-2", { opacity: 0, filter: "blur(12px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.3, ease: "power3.out" }, ${(at + 0.15).toFixed(3)});`);
      tw.push(`tl.fromTo("#${id} .en-play", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.6)" }, ${(at + 0.35).toFixed(3)});`);
    }
  });
  (E.flashes || []).forEach((f, i) => {
    els.push(`<div id="fl${i}" class="clip flash" data-start="${f}" data-duration="0.2"><div class="fl-in"></div></div>`);
    tw.push(`tl.fromTo("#fl${i} .fl-in", { opacity: 0.9 }, { opacity: 0, duration: 0.17, ease: "power2.out" }, ${f});`);
  });
  return `<!doctype html>
<html lang="en">
  <head><meta charset="UTF-8" /><title>Trailer type</title></head>
  <body>
    <template id="type-template">
      <style>
#type { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
#type .clip { position: absolute; inset: 0; }
/* Shorts UI: every word inside the band y 168–1330, nothing under the right-hand rail */
#type .counter .ctr-in { position: absolute; left: 0; right: 0; top: 230px; display: flex; flex-direction: column; align-items: center; }
#type .ctr-label { font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 46px; letter-spacing: 0.5em; padding-left: 0.5em; color: #F4EEDF; text-shadow: 0 4px 18px rgba(0,0,0,0.9); }
#type .ctr-num { font-family: "League Gothic", sans-serif; font-size: 330px; line-height: 0.9; color: #F4EEDF; text-shadow: 0 10px 40px rgba(0,0,0,0.85), 0 0 2px #000; }
#type .ctr-bar { width: 260px; height: 10px; background: #C8102E; margin-top: 14px; transform-origin: 50% 50%; }
#type .line .shade { position: absolute; left: 0; right: 0; top: 860px; height: 620px; background: linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.62) 45%, rgba(0,0,0,0.62) 70%, rgba(0,0,0,0) 100%); }
#type .line .lines { position: absolute; left: 70px; right: 70px; bottom: 600px; text-align: center; }
#type .ln { font-family: "League Gothic", sans-serif; color: #F4EEDF; line-height: 0.95; letter-spacing: 0.02em; text-shadow: 0 8px 30px rgba(0,0,0,0.9); }
#type .line.top .shade { top: 120px; height: 560px; }
#type .line.top .lines { bottom: auto; top: 250px; }
#type .line .ln { font-size: 118px; }
#type .line .ln.big { font-size: 176px; }
#type .ln.acc { color: #E8263C; }
#type .w { display: inline-block; }
#type .card .lines { position: absolute; left: 60px; right: 60px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding-bottom: 260px; }
#type .card .ln { font-size: 150px; }
#type .card .ln.acc { font-size: 210px; }
#type .title { display: flex; flex-direction: column; align-items: center; justify-content: center; padding-bottom: 260px; }
#type .ti-k { font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 40px; letter-spacing: 0.34em; padding: 10px 22px 10px 32px; color: #F4EEDF; background: #C8102E; margin-bottom: 18px; }
#type .ti-1 { font-family: "League Gothic", sans-serif; font-size: 330px; line-height: 0.88; color: #F4EEDF; white-space: nowrap; }
#type .ti-2 { font-family: "League Gothic", sans-serif; font-size: 150px; line-height: 1; color: #F4EEDF; letter-spacing: 0.06em; }
#type .ti-rule { width: 620px; height: 8px; background: #C8102E; margin-top: 26px; transform-origin: 50% 50%; }
#type .endc { display: flex; flex-direction: column; align-items: center; justify-content: center; padding-bottom: 260px; }
#type .en-1 { font-family: "League Gothic", sans-serif; font-size: 190px; line-height: 0.95; color: #F4EEDF; }
#type .en-2 { font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 50px; letter-spacing: 0.3em; padding-left: 0.3em; color: #F4EEDF; margin-top: 10px; }
#type .en-play { margin-top: 50px; }
#type .flash .fl-in { position: absolute; inset: 0; background: #FFFFFF; }
      </style>
      <div id="type" data-composition-id="type" data-width="${W}" data-height="${H}" data-duration="${E.duration}">
${els.map((e) => "        " + e).join("\n")}
      </div>
      <script>
        const tl = gsap.timeline({ paused: true });
${tw.map((e) => "        " + e).join("\n")}
        window.__timelines = window.__timelines || {};
        window.__timelines["type"] = tl;
      </script>
    </template>
  </body>
</html>
`;
}
