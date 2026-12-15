import { HANDHELD } from "../engine/prop-catalog.js";
import { preloadRigAssets } from "../engine/assets.js";

const el = (id) => document.getElementById(id);
const canvas = document.querySelector("canvas");
if (matchMedia("(max-width: 600px)").matches) el("view").value = "quarter";
const fields = ["outfit", "item", "hand", "base", "stance", "mood", "variant", "right"];
for (const [id, [label]] of Object.entries(HANDHELD)) el("right").append(new Option(label, id));
const choices = {
  Súng: { pistol: "Súng ngắn", carbine: "Súng dài" },
  "Cận chiến": { bat: "Gậy", axe: "Rìu", knife: "Dao", baton: "Dùi cui", hammer: "Búa", riot_shield: "Khiên" },
  "Đồ vật": { ...Object.fromEntries(Object.entries(HANDHELD).map(([id, [title]]) => [id, title])), crate: "Thùng" },
};
for (const [group, items] of Object.entries(choices)) {
  const options = document.createElement("optgroup");
  options.label = group;
  for (const [key, label] of Object.entries(items)) options.append(new Option(label, key));
  el("item").append(options);
}
const warnings = {
  invalid: "Dữ liệu khớp lỗi",
  wristL: "Cổ tay trái gập nhiều",
  wristR: "Cổ tay phải gập nhiều",
  gapL: "Kiểm tra tiếp xúc tay trái",
  gapR: "Kiểm tra tiếp xúc tay phải",
  head: "Có thể chạm đầu",
  body: "Có thể xuyên thân",
  arm: "Có thể chạm cẳng tay",
  cuff: "Cẳng tay lệch khỏi quai khiên",
  leg: "Có thể chạm chân",
  hand: "Có thể chạm tay còn lại",
  pack: "Có thể xuyên ba lô",
  jump: "Đạo cụ đổi vị trí đột ngột",
  conflict: "Trùng lớp điều khiển tay",
};
let renderer,
  palette,
  request = 0,
  ready = false,
  playing = false,
  last = 0,
  frame;
let time = Number(el("time").value);
function pause() {
  playing = false;
  cancelAnimationFrame(frame);
  el("play").textContent = "Phát";
}
function draw() {
  el("key").hidden = !el("points").checked;
  const legend = ["pistol", "carbine"].includes(el("item").value) ? "Tay · xanh" : "Tay · xanh / Điểm neo · cam";
  if (el("key").textContent !== legend) el("key").textContent = legend;
  if (!ready) {
    el("clock").value = time.toFixed(2).replace(".", ",") + " / 6 s";
    return;
  }
  const flags = renderer.draw(time, el("view").value, el("close").checked, el("points").checked);
  const message = flags.length ? flags.map((f) => warnings[f]).join(" · ") : "Chưa thấy bất thường";
  if (el("report").textContent !== message) el("report").textContent = message;
  el("report").classList.toggle("warning", !!flags.length);
  el("clock").value = time.toFixed(2).replace(".", ",") + " / 6 s";
  el("time").value = String(time);
}
function tick(now) {
  if (!playing) return;
  time = (time + Math.max(0, (now - last) / 1000) * Number(el("speed").value)) % 6;
  last = now;
  draw();
  frame = requestAnimationFrame(tick);
}
function toggle() {
  if (!ready || playing) return pause();
  playing = true;
  el("play").textContent = "Tạm dừng";
  last = performance.now();
  frame = requestAnimationFrame(tick);
}
function status(text, failed = false) {
  ready = false;
  el("play").disabled = true;
  el("loading").hidden = false;
  el("loading").classList.toggle("busy", !failed);
  el("loading").querySelector("span").textContent = text;
  el("retry").hidden = !failed;
  el("report").classList.toggle("warning", failed);
  el("report").textContent = failed ? "Chưa có khung hình" : "Đang chờ hình";
}
async function loadKit(ids) {
  if (!palette) {
    const response = await fetch("/atlas/kit/palette.json", { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw Error("Palette " + response.status);
    palette = await response.json();
  }
  const models = await Promise.all(
    ids.map(async (id) => {
      const mod = await import("/atlas/kit/models/" + id + ".mjs?review=" + (retries.get(id) || 0));
      return [id, mod];
    }),
  );
  return { palette, LIB: Object.fromEntries(models) };
}
function modelIds() {
  const id = el("item").value;
  const right = el("right").value;
  return id === "riot_shield" && right ? [id, right] : [id];
}
async function load() {
  const token = ++request;
  const config = Object.fromEntries(fields.map((key) => [key, el(key).value]));
  const changeHand = Object.hasOwn(HANDHELD, config.item);
  for (const key of ["variant", "right"]) el(key).parentElement.hidden = config.item !== "riot_shield";
  el("stance").options[0].textContent = config.item === "riot_shield" ? "Đeo lưng" : "Cầm thường";
  const rest = el("stance").querySelector('[value="rest"]');
  if (config.item === "riot_shield" && !rest) {
    el("stance").add(new Option("Nghỉ bên vai", "rest"), 1);
  } else if (config.item !== "riot_shield" && rest) {
    if (config.stance === "rest") el("stance").value = config.stance = "carry";
    rest.remove();
  }
  el("stance").parentElement.hidden = config.item === "crate";
  if (config.item === "crate") config.stance = "carry";
  el("handRow").hidden = !changeHand;
  if (!changeHand) config.hand = config.item === "riot_shield" ? "L" : "R";
  pause();
  status("Đang tải mô hình…");
  let timer;
  try {
    const limit = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error("Timeout")), 20000);
    });
    const native = config.item === "pistol" || config.item === "carbine";
    const [, kit, { reviewRenderer }] = await Promise.race([
      Promise.all([preloadRigAssets(), native ? null : loadKit(modelIds()), import("./prop-renderer.js")]),
      limit,
    ]);
    if (token !== request) return;
    renderer ??= reviewRenderer(canvas);
    renderer.change(config, kit);
    ready = true;
    el("loading").hidden = true;
    el("play").disabled = false;
    draw();
  } catch (error) {
    if (token !== request) return;
    pause();
    console.error(error);
    status("Không tải được mô hình", true);
  } finally {
    clearTimeout(timer);
  }
}
for (const key of fields) el(key).addEventListener("change", load);
for (const key of ["points", "view", "close"]) el(key).addEventListener("change", draw);
const retries = new Map();
el("retry").onclick = () => {
  for (const id of modelIds()) retries.set(id, (retries.get(id) || 0) + 1);
  load();
};
el("play").onclick = toggle;
el("time").oninput = () => {
  pause();
  time = Number(el("time").value);
  draw();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
new ResizeObserver(draw).observe(canvas);
load();
