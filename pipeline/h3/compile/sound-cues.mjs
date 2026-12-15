import path from "node:path";
import { CHANNEL_DIR, readJson } from "../../lib/common.mjs";
import { mix } from "../mix-tracks.mjs";

export function soundCues(cues, lines, duration, library) {
  return cues.map(({ line, name, offset = 0, length, level, edge = "end" }) => {
    const cue = lines.find((l) => l.id === line);
    const item = library.find((s) => s.type === "sfx" && s.id === name);
    if (!cue || !item || !["start", "end"].includes(edge))
      throw new Error("Unresolved sound cue " + line + " " + name);
    if (![offset, length, level].every(Number.isFinite) || level < -60 || level > -12 || length <= 0)
      throw new Error("Invalid sound settings at " + line);
    const at = (edge === "start" ? cue.a : cue.b) + offset;
    if (at < 0 || at >= duration) throw new Error("Sound cue outside the scene at " + line);
    return {
      name,
      line,
      at,
      level,
      length: Math.min(length, duration - at),
      file: path.join(CHANNEL_DIR, "audio", item.file),
    };
  });
}

export function addSoundCues(scene, cues, lines, dir) {
  if (!cues?.length) return;
  const library = readJson(path.join(CHANNEL_DIR, "audio", "library.json"));
  const tracks = soundCues(cues, lines, scene.duration, library.items);
  mix(tracks, scene.duration, path.join(dir, "audio", "cues.wav"));
  scene.audio.fx = "cues.wav";
  scene.foley = true;
  scene.sfx = tracks.map(({ name, line, at, length }) => ({ name, line, at, dur: length }));
}
