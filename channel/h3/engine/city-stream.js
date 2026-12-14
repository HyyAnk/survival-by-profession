// One cooperative builder per active tile. The published level never contains half a building.
export function createTileStream(build, noInk, limit = 144) {
  const jobs = new Map(), recent = new Map();
  const key = (tile, level) => tile.key + "/" + level;
  function request(tile, level) {
    const id = key(tile, level);
    if (tile.levels[level]) return;
    if (!jobs.has(id)) jobs.set(id, { tile, level, iterator: build(tile, level) });
    return jobs.get(id);
  }
  function step(job) {
    const { tile, level, iterator } = job;
    const id = key(tile, level);
    try {
      if (!iterator.next().done) return false;
      if (level < 2) recent.set(id, { tile, level });
      return true;
    } catch (error) {
      jobs.delete(id);
      throw error;
    } finally {
      if (tile.levels[level]) jobs.delete(id);
    }
  }
  function ensure(tile, level) {
    const job = request(tile, level);
    if (job) while (!step(job)) { /* synchronous film and collision path */ }
  }
  function pump(ms, visible) {
    // A turn or a teleport invalidates queued work. Never discard a completed level.
    for (const [id, job] of jobs) if (visible && !visible.has(id)) {
      job.iterator.return();
      jobs.delete(id);
    }
    const end = performance.now() + ms;
    for (const job of jobs.values()) {
      while (performance.now() < end) if (step(job)) break;
      if (performance.now() >= end) break;
    }
  }
  function forget(tile) {
    for (let level = 0; level <= 2; level++) {
      const id = key(tile, level);
      jobs.get(id)?.iterator.return();
      jobs.delete(id);
      recent.delete(id);
    }
  }
  function trim(protectedLevels = new Set()) {
    if (recent.size <= limit) return;
    const removed = new Set();
    for (const [id, { tile, level }] of recent) {
      if (recent.size <= limit) break;
      if (protectedLevels.has(id) || (tile.group.visible && tile.shown === level)) continue;
      const group = tile.levels[level];
      group.traverse(o => {
        removed.add(o);
        o.geometry?.dispose();
        if (o.userData.citySign) { o.material.map?.dispose(); o.material.dispose(); }
      });
      tile.group.remove(group);
      tile.levels[level] = null;
      if (tile.shown === level) tile.shown = -1;
      recent.delete(id);
    }
    for (let i = noInk.length - 1; i >= 0; i--) if (removed.has(noInk[i])) noInk.splice(i, 1);
  }
  return { ensure, request, pump, forget, trim, key, get pending() { return jobs.size; } };
}

// A route is an ordered set of actual camera samples, including FOV and clipping planes.
export async function warmRoute(cameras, visit, { signal, progress, yieldFrame = () => new Promise(resolve => setTimeout(resolve, 0)) } = {}) {
  const tasks = new Map();
  let deadline = performance.now() + 12;
  for (const camera of cameras) {
    signal?.throwIfAborted();
    visit(camera, (id, run) => tasks.set(id, run));
    if (performance.now() > deadline) { await yieldFrame(); deadline = performance.now() + 12; }
  }
  let done = 0;
  progress?.(0, tasks.size);
  for (const run of tasks.values()) {
    signal?.throwIfAborted();
    run();
    progress?.(++done, tasks.size);
    if (performance.now() > deadline) { await yieldFrame(); deadline = performance.now() + 12; }
  }
  signal?.throwIfAborted();
  return new Set(tasks.keys());
}
