// Transient performances are played through motion.actions. The same mask governs blending and conflict checks.
import { armTo } from "./vehicles.js";

function beat(name, label, dur, poses, expr, release = []) {
  const keys = poses.map(([u, pose]) => ({ u, pose, ease: "inOut" }));
  const mask = Object.fromEntries(keys.flatMap(k => Object.keys(k.pose).map(key => [key, 1])));
  return { name, label, dur, keys, mask, performance: true, release, expr, kind: "oneshot" };
}

const head = (yaw, pitch = -0.1, tilt = 0) => ({ headRot: [pitch, yaw, tilt] });
function look(id, label, yaw, pitch, dur = 1.45) {
  return beat(id, label, dur, [[0, head(0)], [0.31, head(yaw, pitch, -yaw * 0.09)],
    [0.57, head(0.94 * yaw, pitch + 0.06)], [0.94, head(0)]]);
}
const torso = (pitch, roll, yaw = 0) => ({
  lowSpineRot: [0.3 + pitch * 0.42, yaw * 0.42, roll * 0.42],
  upChestRot: [0.1 + pitch * 0.58, yaw * 0.58, roll * 0.58],
});
function react(id, label, pitch, roll, yaw, dur, expr) {
  return beat(id, label, dur, [[0, torso(0, 0)], [0.25, torso(pitch, roll, yaw)],
    [0.52, torso(pitch * 0.68, roll * 0.74, yaw)], [0.78, torso(-pitch * 0.17, -roll * 0.18)], [1, torso(0, 0)]], expr);
}
function hand(id, label, side, dur, path, expr) {
  const sign = side === "L" ? 1 : -1;
  return beat(id, label, dur, path.map(([u, x, y, z, twist = 0]) => [u, {
    ...armTo(side, [sign * x, y, z], [sign, -0.68, -0.3]),
    ["wrist" + side]: [twist, 0, 0.09 * sign],
  }]), expr, ["hand" + side]);
}
const rim = [0, 0.17, 0.02, 0.36];
const lap = [0, 0.14, -0.26, 0.29];
const low = [0, 0.24, -0.34, 0.12];
const arc = (origin, mid, end) => [origin, [0.29, ...mid], [0.48, ...end], [0.67, ...end], [0.95, ...origin.slice(1)]];
const reach = (id, label, s, origin, mid, end, dur = 1.48) => hand(id, label, s, dur, arc(origin, mid, end));
export const CABIN_CLIPS = [
  look("drive_mirror_l", "Nhìn gương trái", 0.72, -0.08),
  look("drive_mirror_r", "Nhìn gương phải", -0.81, -0.09),
  look("drive_mirror_center", "Liếc gương giữa", -0.32, -0.34, 1.03),
  look("drive_dials", "Nhìn bảng đồng hồ", 0, 0.29, 0.92),
  look("drive_blind_l", "Ngoái qua vai trái", 1.38, 0.01, 1.86),
  look("drive_blind_r", "Ngoái qua vai phải", -1.38, 0.01, 1.86),
  hand("drive_shift", "Chuyển số", "R", 1.24, [rim, [0.28, 0.29, -0.12, 0.34],
    [0.45, 0.32, -0.26, 0.32], [0.61, 0.31, -0.25, 0.21, -0.27], [0.96, ...rim.slice(1)]]),
  reach("drive_panel", "Chạm bảng điều khiển", "R", rim, [0.25, 0.04, 0.37], [0.32, -0.04, 0.49]),
  reach("drive_window", "Chạm nút kính cửa", "L", rim, [0.29, -0.12, 0.29], [0.37, -0.26, 0.19]),
  reach("drive_regrip_l", "Đổi vị trí tay trái", "L", rim, [0.21, 0.12, 0.3], [0.08, 0.15, 0.38], 0.89),
  reach("drive_regrip_r", "Đổi vị trí tay phải", "R", rim, [0.21, 0.11, 0.3], [0.09, 0.15, 0.38], 0.88),
  react("drive_brace", "Gồng người khi phanh", 0.31, 0, 0, 1.18, "grim"),
  react("drive_accel", "Ngả lưng tăng tốc", -0.17, 0, 0, 1.31, "focused"),
  react("drive_swerve_l", "Nghiêng khi tránh trái", 0.09, 0.23, 0.14, 1.38, "focused"),
  react("drive_swerve_r", "Nghiêng khi tránh phải", 0.09, -0.23, -0.14, 1.38, "focused"),
  react("ride_bump", "Xóc người qua ổ gà", 0.16, -0.08, 0, 0.71, "grim"),
  react("ride_lurch", "Hành khách chúi về trước", 0.43, -0.04, 0, 1.37, "panic"),
  react("ride_turn_back", "Xoay người về ghế sau", 0.11, 0.03, 0.92, 2.23, "focused"),
  reach("ride_handle", "Vươn tay lên tay vịn", "R", lap, [0.29, 0.12, 0.25], [0.32, 0.4, 0.09], 2.31),
  reach("ride_belt", "Kéo đai qua ngực", "L", lap, [-0.19, 0.12, 0.16], [0.21, -0.23, 0.14], 1.91),
  reach("ride_dash", "Chống tay phía trước", "L", lap, [0.23, -0.03, 0.33], [0.23, -0.01, 0.52]),
  look("bike_check_l", "Quan sát bên trái trên xe máy", 1.1, -0.31),
  look("bike_check_r", "Quan sát bên phải trên xe máy", -1.1, -0.31),
  react("bike_balance_l", "Dịch trọng tâm trái", 0.26, -0.22, 0.06, 1.6, "focused"),
  react("bike_balance_r", "Dịch trọng tâm phải", 0.26, 0.22, -0.06, 1.6, "focused"),
  react("bike_absorb", "Nhún người qua gờ", 0.42, 0, 0, 0.86, "grim"),
];

export const CONTEXT_CLIPS = [
  look("scan_sky", "Ngước tìm trên cao", 0.42, -0.89, 2.1),
  look("scan_below", "Cúi nhìn phía dưới", -0.31, 0.72, 1.82),
  beat("scan_horizon", "Quan sát đường chân trời", 2.65, [[0, head(0)], [0.26, head(0.94)], [0.72, head(-0.87)], [1, head(0)]]),
  beat("water_breath", "Ngửa đầu thở gấp", 1.8, [[0, head(0)], [0.24, head(0, -0.44)], [0.54, head(0, 0.16)], [0.78, head(0, -0.33)], [1, head(0)]], "grim"),
  reach("shade_eyes", "Che mắt nhìn xa", "R", low, [0.32, 0.24, 0.21], [0.1, 0.43, 0.28], 2.21),
  reach("shield_spray", "Che mặt tránh nước", "L", low, [0.28, 0.1, 0.23], [-0.04, 0.31, 0.27]),
  reach("wipe_brow", "Lau trán", "R", low, [-0.11, 0.37, 0.27], [0.24, 0.36, 0.24]),
  reach("wipe_water", "Vuốt nước trên mặt", "L", low, [0.08, 0.4, 0.28], [0.03, 0.15, 0.31]),
  reach("hold_strap_l", "Giữ quai trái", "L", low, [0.29, 0.14, 0.21], [0.16, 0.11, 0.14], 2.36),
  reach("hold_strap_r", "Giữ quai phải", "R", low, [0.29, 0.14, 0.21], [0.16, 0.11, 0.14], 2.36),
  reach("water_edge_l", "Vươn tới mép bờ trái", "L", low, [0.3, 0.16, 0.27], [0.23, 0.07, 0.51]),
  reach("water_edge_r", "Vươn tới mép bờ phải", "R", low, [0.3, 0.16, 0.27], [0.23, 0.07, 0.51]),
  reach("rescue_reach", "Chìa tay cứu người", "R", low, [0.26, 0.04, 0.33], [0.1, -0.19, 0.5], 2.46),
  reach("call_across", "Đưa tay lên miệng gọi", "L", low, [0.3, 0.16, 0.23], [0.13, 0.27, 0.28], 1.83),
  hand("signal_help", "Vẫy tay cầu cứu", "R", 2.31, [low, [0.22, 0.34, 0.57, 0.05],
    [0.4, 0.26, 0.62, 0.16], [0.58, 0.51, 0.52, 0.08], [0.74, 0.26, 0.62, 0.16],
    [0.88, 0.46, 0.26, 0.18], [1, ...low.slice(1)]], "panic"),
];
