// HyperFrames segmented capture gives each worker one SEGMENT (HF_SEGMENT_FRAMES, default 3000 frames = 100 s at 30 fps).
// A render shorter than workers × 3000 frames therefore left workers idle: a ~90 s block of the render cache was ONE segment
// = one worker whatever --workers said (found 2026-11-19 on the rented PC: 11.3 fps at 4 workers → 35 fps with 4 segments).
// segmentEnv() splits a short render into one segment per worker; long renders keep 3000 (same segment plan, --resume intact).
export const HF_DEFAULT_SEGMENT_FRAMES = 3000;

export function segmentFrames(frames, workers) {
  const w = Math.max(1, Math.floor(Number(workers) || 1));
  return Math.min(HF_DEFAULT_SEGMENT_FRAMES, Math.max(30, Math.ceil(Number(frames) / w)));
}

/** env for one `hyperframes render` of `frames` frames on `workers` workers; an explicit HF_SEGMENT_FRAMES in the caller's env wins */
export function segmentEnv(env, frames, workers) {
  if (process.env.HF_SEGMENT_FRAMES) return env;
  return { ...env, HF_SEGMENT_FRAMES: String(segmentFrames(frames, workers)) };
}

/** the --workers value inside a flags array */
export const workersOf = (flags) => Number(flags[flags.indexOf("--workers") + 1]) || 1;
