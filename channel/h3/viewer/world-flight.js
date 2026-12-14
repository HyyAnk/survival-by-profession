import { duration, districtFlight, flightSamples } from "../engine/city-flight.js";

export function bindFlight(world, setMode) {
  const { camera, city, fly, state } = world;
  const button = document.getElementById("flight");
  const status = document.getElementById("flightStatus");
  const bar = document.getElementById("flightProgress");
  const active = city.aerial;
  const pose = active ? districtFlight(world.NAME, city) : null;
  const label = world.NAME === "BEL_downtown_w21" ? "Bay qua Bellhaven" : "Bay toàn cảnh";
  button.textContent = label;
  button.hidden = !active;
  let controller, start, saved;
  const setStatus = text => { status.textContent = text; };
  function stop(message = "") {
    if (!controller) return;
    controller.abort();
    controller = null;
    start = null;
    fly.enabled = state.mode === "fly";
    city.releaseRoute();
    camera.fov = saved.fov;
    camera.near = saved.near;
    camera.updateProjectionMatrix();
    bar.hidden = true;
    button.textContent = label;
    setStatus(message);
  }
  async function play() {
    if (!active || controller) return;
    const task = controller = new AbortController();
    saved = {fov: camera.fov, near: camera.near};
    setMode("fly");
    fly.enabled = false;
    button.textContent = "Hủy chuẩn bị";
    setStatus("Đang kiểm tra đường bay");
    try {
      const samples = flightSamples(camera, city, 30, pose);
      await world.prepareRoute(samples, {signal: task.signal, progress(n,total) {
        if (task.signal.aborted) return;
        bar.hidden = false;
        bar.max = total;
        bar.value = n;
        setStatus("Đang chuẩn bị " + Math.floor(n * 100 / total) + "%");
      }});
      if (controller !== task) return;
      button.textContent = "Dừng bay";
      bar.hidden = true;
      setStatus("");
      start = performance.now();
    } catch (e) {
      if (controller === task) stop(e.message + ". Có thể thử lại.");
    }
  }
  button.onclick = () => controller ? stop() : play();
  for (const id of ["mWalk","mFly","mini","search","pinBtn","pins"]) {
    document.getElementById(id).addEventListener("pointerdown", () => stop());
    document.getElementById(id).addEventListener("click", () => stop(), true);
  }
  document.addEventListener("keydown", e => {
    if (["Escape","w","a","s","d","p","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) stop();
  });
  world.renderer.domElement.addEventListener("pointerdown", () => stop(), true);
  return { play, stop, get busy() { return !!controller; }, tick(now) {
    if (!controller) return false;
    if (start == null) return true;
    const elapsed = (now - start) / 1000;
    pose(camera, elapsed, fly.target);
    if (elapsed >= duration) stop("Đã bay xong");
    return true;
  } };
}
