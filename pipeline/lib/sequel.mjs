// H2-E033 engine pass R (2026-11-11) — sequel helpers (docs/series-sequel.md): the previous episode's closing case-file card, rebuilt
// with EXACTLY the inputs its own build used (pipeline/build.mjs "fileclosed"), so the sequel's `series_open` card opens on that frame.
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson } from "./common.mjs";

/** The sequel block of an episode: { id, name, part, prev, offset } or null. */
export function seriesOf(ep) {
  const s = ep?.story?.series || ep?.front?.series;
  return s && s.prev ? s : null;
}

const scoreText = (s) => `${s.index ?? "?"}/${s.profile != null || s.index > 10 ? 100 : 10}`; // = build.mjs scoreText

/**
 * The previous episode's "File closed." card, as its build drew it.
 * → { dir, id, shotId, dur, stampAt, closeAt, at, portrait, photos, lines, label, world, total }
 *   portrait / photos = absolute image paths ("" when missing); at = the card's local time of the frame the sequel opens on
 *   (the last frame before the master fade-out: `endFade` = channel.config edit.end_fade_s).
 */
export function prevFileCard(prevId, endFade = 3.4) {
  const dir = episodeDir(prevId);
  const ep = readJson(path.join(dir, "episode.json"));
  const plan = readJson(path.join(dir, "shots.json"));
  const tl = readJson(path.join(dir, "timeline.json"));
  const F = ep.front || {};
  const JOB = String(F.profession?.name || "").toUpperCase();
  const s = plan.shots.find((x) => x.layout === "fileclosed");
  if (!s) throw new Error(`${prevId}: no fileclosed shot in shots.json`);
  const narr = tl.entries.filter((e) => e.kind === "narration");
  const line = narr.find((e) => s.lines.includes(e.id));
  const stampAt = (line ? line.end - s.start : 1.0) + 0.08;
  const imgOf = (id) => { const reuse = plan.shots.find((x) => x.id === id)?.image; const p = path.join(dir, "images", `${reuse || id}.jpg`); return fs.existsSync(p) ? p : ""; };
  const pics = plan.shots.filter((x) => (x.layout === "full" || !x.layout) && !x.image && fs.existsSync(path.join(dir, "images", `${x.id}.jpg`)));
  const chosen = [pics[0], pics.find((x) => x.tags?.includes("TWIST")) || pics[Math.floor(pics.length / 2)], pics[pics.length - 1]].filter(Boolean);
  const sc = plan.shots.find((x) => x.layout === "scorecard");
  const S = F.scores || {};
  const dur = s.end - s.start;
  const total = tl.duration ?? plan.shots[plan.shots.length - 1].end;
  const closeAt = Math.max(1.3, stampAt - 0.8);
  const at = Math.max(Math.min(dur, total - endFade - s.start), stampAt + 0.5);
  return {
    dir, id: ep.episode_id, shotId: s.id, dur, stampAt, closeAt, at, total,
    world: String(F.world?.id || "").toUpperCase(),
    portrait: sc ? imgOf(sc.id) : "",
    photos: chosen.map((x) => imgOf(x.id)),
    photoIds: chosen.map((x) => x.id),
    lines: [`SUBJECT ..... ${JOB}`, `WORLD ....... ${String(F.world?.name || "").toUpperCase()}`, `VERDICT ..... ${String(S.label || "").toUpperCase()} · ${scoreText(S)}`],
    label: [`SUBJECT: ${JOB}`, `WORLD: ${String(F.world?.name || "").toUpperCase()}`, "SURVIVAL BY PROFESSION"],
    music: plan.music_cues || [],
  };
}

/** Times of the series_open beats for a card of `dur` seconds (overridable per shot: shot.series_open = { bars, open, dive, type }). */
export function seriesOpenTimes(dur, typeAt, o = {}) {
  const dive = Math.max(0.6, Math.min(0.95, o.dive_dur ?? 0.85));
  const diveAt = o.dive ?? Math.max(2.6, dur - dive);
  const bars = o.bars || [Math.min(1.25, diveAt - 1.6), Math.min(1.65, diveAt - 1.2)];
  const openAt = o.open ?? Math.min(Math.max(bars[1] + 0.4, 2.0), diveAt - 0.6);
  return { bars, openAt, diveAt, diveDur: Math.min(dive, dur - diveAt), typeAt: o.type ?? (typeAt != null ? typeAt : openAt + 0.2) };
}
