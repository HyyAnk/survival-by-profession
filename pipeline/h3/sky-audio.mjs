/**
 * Sky & weather sound (world.sky, channel/h3/engine/sky.js): one stem `sky_weather.wav` for an H3 composition —
 * a rain bed (a heavier downpour bed crossfades in for storms), a wind bed (gales, blizzards) and thunder on every
 * lightning flash of the picture (skyFlashTimes: the same list the engine draws). Gains follow the sky keys.
 * Indoor skies (`indoor: true`) are heard through the walls (low-passed). `sky.sound: false` = no stem.
 * Levels: beds at the ambience gap level, thunder at the loud class (pipeline/lib/sfxmix.mjs MIX), before the render's
 * −14 LUFS master.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { MIX, measureLufs } from "../lib/sfxmix.mjs";

const pick = (lib, ids, root) => ids.map((id) => lib.find((x) => x.id === id)).filter((it) => it && fs.existsSync(path.join(root, "channel", "audio", it.file)));
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** piecewise-linear ffmpeg volume expression through [[t, gain], …] (flat-collapsed + balanced tree) */
function envExpr(pts) {
  // Collapse flat runs so constant weather doesn't build hundreds of redundant if() branches
  const simp = [];
  for (let i = 0; i < pts.length; i++) {
    if (i > 0 && i < pts.length - 1 && Math.abs(pts[i][1] - pts[i - 1][1]) < 5e-4 && Math.abs(pts[i + 1][1] - pts[i][1]) < 5e-4) continue;
    simp.push(pts[i]);
  }
  if (!simp.length) return "0.0000";
  if (simp.every(([, g]) => Math.abs(g - simp[0][1]) < 5e-4)) return simp[0][1].toFixed(4);
  const leaf = (i) => {
    const [t0, g0] = simp[i], [t1, g1] = simp[i + 1];
    return t1 > t0 && Math.abs(g1 - g0) >= 5e-4
      ? `${g0.toFixed(4)}+(${(g1 - g0).toFixed(4)})*(t-${t0.toFixed(3)})/${(t1 - t0).toFixed(3)}`
      : g0.toFixed(4);
  };
  const build = (lo, hi) => {
    if (lo === hi) return leaf(lo);
    const mid = (lo + hi) >> 1;
    const tSplit = simp[mid + 1][0].toFixed(3);
    return `if(lt(t,${tSplit}),${build(lo, mid)},${build(mid + 1, hi)})`;
  };
  const tail = simp[simp.length - 1];
  return `if(lt(t,${tail[0].toFixed(3)}),${build(0, simp.length - 2)},${tail[1].toFixed(4)})`;
}

/**
 * → { file, flashes, layers } written to `outFile`, or null when the sky makes no sound.
 */
export async function buildSkyAudio({ root, world, duration, outFile }) {
  const spec = world.sky;
  if (!spec || spec.sound === false) return null;
  const { skyTimeline, skyFlashTimes } = await import(pathToFileURL(path.join(root, "channel", "h3", "engine", "sky.js")).href);
  const lib = JSON.parse(fs.readFileSync(path.join(root, "channel", "audio", "library.json"), "utf8")).items;
  const chDir = path.join(root, "channel");
  const at = skyTimeline(spec), D = duration;
  const inten = spec.intensity ?? 1;

  // the curve is sampled at the keys and every 0.5 s between them (the engine eases; this follows it closely enough)
  const ts = new Set([0, D]);
  for (let t = 0; t < D; t += 0.5) ts.add(+t.toFixed(3));
  for (const k of spec.keys || []) if (k.t >= 0 && k.t <= D) ts.add(k.t);
  const times = [...ts].sort((a, b) => a - b);
  const st = times.map((t) => at(t));
  const layers = [
    { ids: ["amb-rain-heavy-night", "amb-storm-downpour"], gain: (s) => Math.pow(clamp01((s.rain * inten) / 1.2), 0.7) * (1 - 0.6 * clamp01((s.rain * inten - 1.4) / 0.8)) },
    { ids: ["amb-storm-downpour", "amb-storm-roof"], gain: (s) => clamp01((s.rain * inten - 1.3) / 0.8) },
    { ids: ["amb-wind", "amb-roof-wind", "amb-apron-wind"], gain: (s) => clamp01((Math.hypot(...s.wind) - 1.8) / 2.8) * 0.9 + clamp01(s.snow - 1) * 0.2 },
  ].map((L) => ({ ...L, item: pick(lib, L.ids, root)[0], pts: times.map((t, i) => [t, Math.min(1, L.gain(st[i]))]) }))
    .filter((L) => L.item && L.pts.some(([, g]) => g > 0.01));

  const flashes = skyFlashTimes(spec, D);
  const near = pick(lib, ["wx-thunder-crack-a", "wx-thunder-crack-b", "thunder-crack-near", "fol-wx-thunder-near-1"], root);
  const far = pick(lib, ["wx-thunder-far", "thunder-distant", "fol-wx-thunder-far-1"], root);
  const claps = flashes.map((f, i) => {
    const isNear = f.k >= 0.9 && near.length;
    const set = isNear ? near : far.length ? far : near;
    if (!set.length) return null;
    const delay = isNear ? 0.12 + hash(i * 7.7) * 0.45 : 0.8 + hash(i * 3.3) * 1.6;   // light first, then the sound
    return { item: set[i % set.length], t: f.t + delay, target: isNear ? MIX.loud.gap : MIX.normal.gap - 3 };
  }).filter((c) => c && c.t < D);
  if (!layers.length && !claps.length) return null;

  const args = ["-hide_banner", "-loglevel", "error", "-y"];
  const parts = [], labels = [];
  let n = 0;
  const lowpass = spec.indoor ? ",lowpass=f=900" : "";
  for (const L of layers) {
    const src = path.join(chDir, "audio", L.item.file);
    const g = MIX.ambience.gap - measureLufs(chDir, src);
    args.push("-stream_loop", "-1", "-i", src);
    parts.push(`[${n}:a]atrim=0:${D.toFixed(3)},asetpts=N/SR/TB,aresample=48000,aformat=channel_layouts=stereo,volume=${g.toFixed(1)}dB${lowpass},volume='${envExpr(L.pts)}':eval=frame[a${n}]`);
    labels.push(`[a${n}]`); n++;
  }
  for (const c of claps) {
    const src = path.join(chDir, "audio", c.item.file);
    const g = c.target - measureLufs(chDir, src) - (spec.indoor ? 4 : 0);
    const ms = Math.round(c.t * 1000);
    args.push("-i", src);
    parts.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${g.toFixed(1)}dB${lowpass},afade=t=in:d=0.01,adelay=${ms}|${ms}[a${n}]`);
    labels.push(`[a${n}]`); n++;
  }
  parts.push(`${labels.join("")}amix=inputs=${labels.length}:normalize=0:duration=longest,atrim=0:${D.toFixed(3)},afade=t=in:d=0.4,afade=t=out:st=${Math.max(0, D - 0.6).toFixed(3)}:d=0.6,alimiter=limit=0.89[out]`);
  args.push("-filter_complex", parts.join(";"), "-map", "[out]", "-ar", "48000", "-ac", "2", outFile);
  const r = spawnSync("ffmpeg", args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`sky audio failed: ${r.stderr.slice(-800)}`);
  return { file: path.basename(outFile), flashes, layers: layers.map((L) => L.item.id), claps: claps.map((c) => `${c.item.id}@${c.t.toFixed(2)}`) };
}
