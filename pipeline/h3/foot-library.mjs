import { writeFile } from "node:fs/promises";
import { styleText } from "node:util";
import "../../channel/h3/engine/clips/index.js";
import { clipNames, getClip } from "../../channel/h3/engine/motion.js";
import { dimsForRig } from "../../channel/h3/engine/motion-ik.js";
import { compileTrack, evalTrack, worldJoints } from "../../channel/h3/engine/motion-track.js";
import { footAudit, limits, shoeProbe } from "./foot-audit.mjs";

const styles = { INFO: "cyan", STEP: ["bold", "blue"], WARN: "yellow", ERROR: ["bold", "red"], OK: "green" };
export function footLog(level, step, message) {
  const time = styleText("dim", new Date().toISOString().slice(11, 19));
  console.info(`${time} ${styleText(styles[level], "[" + level + "]")} [STEP:${step}] ${message}`);
}

export function preview(clip, dimensions) {
  const zombie = clip.name.startsWith("z_");
  const dims = dimensions ?? dimsForRig("d", { zombie });
  const duration = clip.dur * (clip.kind === "cycle" ? 2 : 1);
  const seg = { t0: 0, clip: clip.name, fade: 0 };
  // Isolated aquatic clips require an explicit waterline, as they do in scenes.
  if (clip.aquatic) seg.water = 0;
  const spec = { segs: [seg] };
  if (clip.climb || clip.climbDownOn) {
    seg.ladder = { base: 0 };
    if (clip.climbDownOn || clip.climb.dir < 0) spec.start = { pos: [0, 0], y: 2 };
  }
  if (clip.kind === "additive" || clip.mask === "upper") {
    spec.segs = [{ t0: 0, clip: zombie ? "z_idle" : "idle_alert" }];
    spec[clip.kind === "additive" ? "add" : "upper"] = [seg];
  } else if (clip.kind === "cycle" && !clip.climb && clip.stride) {
    seg.to = [0, Math.abs(clip.stride) * dims.k * dims.scale * 2];
    seg.arrive = duration;
    seg.through = true;
  }
  return compileTrack(spec, { duration, dims, zombie });
}

export async function scanLibrary(fps, output) {
  const start = performance.now(), names = clipNames();
  const report = { fps, limits, mode: "isolated clips on reference ground", clips: {}, errors: {}, flagged: [] };
  footLog("INFO", "setup", `${names.length} clips · ${fps} fps · rig D · local GLB · serial`);
  const probe = await shoeProbe();
  for (const [i, name] of names.entries()) {
    try {
      const track = preview(getClip(name));
      const audit = footAudit(track, probe);
      for (let f = 0; f <= Math.ceil(track.duration * fps); f++) {
        const t = Math.min(track.duration, f / fps);
        const res = evalTrack(track, t);
        audit.sample(t, res, worldJoints(track, res));
      }
      report.clips[name] = audit.result;
      if (audit.result.flags.length) report.flagged.push(name);
    } catch (error) {
      report.errors[name] = error.message;
      footLog("ERROR", name, `${error.message} · check the clip in its stage`);
    }
    if ((i + 1) % 100 === 0) footLog("STEP", "sample", `${i + 1}/${names.length} · review ${report.flagged.length}`);
  }
  const failed = Object.keys(report.errors).length;
  const flagged = report.flagged.length;
  if (output) await writeFile(output, JSON.stringify(report, null, 2) + "\n");
  else for (const name of report.flagged) footLog("WARN", name, report.clips[name].flags.join(", "));
  const seconds = ((performance.now() - start) / 1000).toFixed(1);
  footLog(failed ? "ERROR" : flagged ? "WARN" : "OK", "summary",
    `total ${names.length} · passed ${names.length - failed - flagged} · review ${flagged} · failed ${failed} · skipped 0 · retries 0 · ${seconds}s`);
  return report;
}
