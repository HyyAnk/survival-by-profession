// Prime the actual screen shader variants. Restore the live view within the same browser frame.
export async function preparePreview(world, samples, { signal, progress } = {}) {
  const { city, renderer, scene, renderFrame, camera } = world;
  if (!samples.length) throw new RangeError("Empty camera route");
  const stride = Math.max(1, Math.ceil(samples.length / 16));
  const stops = samples.filter((_, i) => i % stride === 0 || i === samples.length - 1);
  let count = 0;
  await city.preload(samples, { signal, progress(n, total) {
    count = total;
    progress?.(n, total + stops.length);
  } });
  try {
    for (const [i, sample] of stops.entries()) {
      signal?.throwIfAborted();
      try {
        city.update(sample);
        renderer.render(scene, sample);
      } finally {
        city.update(camera);
        renderFrame(performance.now(), true);
      }
      progress?.(count + i + 1, count + stops.length);
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
    signal?.throwIfAborted();
  } catch (error) {
    city.releaseRoute();
    throw error;
  }
}

export function adaptivePreview(renderer, camera, mode = "auto") {
  if (!["auto", "fast", "quality"].includes(mode)) mode = "auto";
  const last = camera.position.clone(), rotation = camera.quaternion.clone();
  let until = -Infinity, fast = false;
  function update(now, forceQuality = false) {
    if (last.distanceToSquared(camera.position) > 1e-6 || rotation.angleTo(camera.quaternion) > 0.00002) {
      until = now + 260;
      last.copy(camera.position);
      rotation.copy(camera.quaternion);
    }
    const next = !forceQuality && (mode === "fast" || (mode === "auto" && now < until));
    if (fast !== next) {
      fast = next;
      renderer.setSize(fast ? 1280 : 1920, fast ? 720 : 1080, false);
    }
    return fast;
  }
  let lastShadow = -Infinity;
  function draw(scene, quick, now) {
    const map = renderer.shadowMap;
    const auto = map.autoUpdate;
    try {
      if (quick) {
        map.autoUpdate = false;
        if (now < lastShadow || now - lastShadow >= 100) {
          map.needsUpdate = true;
          lastShadow = now;
        }
      }
      renderer.render(scene, camera);
    } finally { map.autoUpdate = auto; }
  }
  return {
    update, draw,
    get fast() { return fast; },
    get mode() { return mode; },
    set mode(value) { mode = value; },
  };
}
