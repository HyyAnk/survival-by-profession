import { execFileSync } from "node:child_process";

export function mix(tracks, duration, dest) {
  const inputs = tracks.flatMap(({ file }) => ["-i", file]);
  const filters = tracks.map(({ at, length, level, fade = 0.06, process = "" }, i) => {
    const tail = Math.min(fade, length / 2);
    return (
      "[" +
      i +
      ":a]atrim=duration=" +
      length +
      ",asetpts=PTS-STARTPTS," +
      process +
      "loudnorm=I=" +
      level +
      ":TP=-2:LRA=9,aresample=48000,afade=t=out:st=" +
      (length - tail) +
      ":d=" +
      tail +
      ",adelay=" +
      Math.round(at * 1000) +
      ":all=1[a" +
      i +
      "]"
    );
  });
  // A finite silent first input fixes the mix length even when every cue is delayed.
  filters.push(`anullsrc=r=48000:cl=mono:d=${duration}[clock]`);
  const labels = tracks.map((_, i) => "[a" + i + "]").join("");
  filters.push(
    `[clock]${labels}amix=inputs=${tracks.length + 1}:duration=first:normalize=0,alimiter=limit=0.75:level=false:latency=1[out]`,
  );
  execFileSync(
    "ffmpeg",
    [
      "-nostdin",
      "-v",
      "error",
      "-y",
      ...inputs,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[out]",
      "-ar",
      "48000",
      "-ac",
      "1",
      dest,
    ],
    { windowsHide: true, timeout: 120000 },
  );
}
