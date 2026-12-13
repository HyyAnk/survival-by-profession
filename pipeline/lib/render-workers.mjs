// Shared by local capture, the fallback renderer and jobs sent to a render PC.
export const MAX_RENDER_WORKERS = 4;

export function renderWorkers(value) {
  const count = Number(value);
  return Number.isFinite(count)
    ? Math.min(MAX_RENDER_WORKERS, Math.max(1, Math.trunc(count)))
    : MAX_RENDER_WORKERS;
}

export function blockWorkers(limit, frames, fps) {
  return Math.min(renderWorkers(limit), Math.max(1, Math.ceil(frames / (15 * fps))));
}
