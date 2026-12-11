# Transport & Special Vehicles Engine (Watercraft, Rail/Train, Helicopter)

Tài liệu thiết kế và đặc tả kỹ thuật cho hệ thống phương tiện đặc biệt trong H3 (`channel/h3/engine/`), hoạt động **pure-function of `t` (100% seek-safe)**, tương thích hoàn toàn với `director.js`, `motion-carry.js`, `motion-board.js`, `city.js`, `fx-scene.js`, và `fx-foley.mjs`.

---

## 1. Kiến trúc tổng thể & Lớp dùng chung (`vehicle-geo.js`, `motion-vehicle.js`, `director.js`)

### Phân loại phương tiện (`vehicleKind(spec)`)
| Kind | Model IDs | Hệ tọa độ gốc | Cơ chế đặt khung (`vehicleFrame`) |
|---|---|---|---|
| `road` / `bike` | `car`, `pickup`, `van`, `truck`, `bus`, `emergency`, `motorbike` | Tyres at `y = 0`, `+Z` nose | `vehicleGroundSeat` + `twoWheelLean` + stunts |
| `watercraft` | `small_boat`, `big_boat`, `cruise_ship` | Waterline `y = 0`, `+Z` bow | `watercraftSeat` (4-point `waterWaveAt` buoyancy, planing squat/heel, moored sway, boarding dip) |
| `rail` | `train` (`commuter`, `metro`) | Rail top `y = 0` (flange bottom), `+Z` cab | `railFrame` (2-bogie chord pinning trên 3D rail spline, multi-car consist offset, subtle cant) |
| `aircraft` | `helicopter` (`utility`, `transport`), `small_plane`, `cargo_plane`, `airliner` | Skid/tyre bottoms `y = 0`, `+Z` nose | `aircraftFrame`: helicopter hover/flare/bank vs fixed-wing runway roll, takeoff rotation, climb AoA, flare, touchdown derotation, coordinated bank |

### Nâng cấp lớp dùng chung
1. **3D Path & Elevation (`motion-vehicle.js`)**:
   - Hỗ trợ `pos: [x, y, z]` hoặc `{ pos: [x, z], y | alt }` trong cả chế độ `straightAt` lẫn `curve: true` (`driveLine` + `planOf`).
   - Lưu `tab.y` (nội suy mượt theo `s(t)`) và `tab.vy` trong bảng 120 Hz. Các xe đường bộ chỉ dùng `y` khi không có `_ground`; tàu hỏa và trực thăng đọc trực tiếp `y` 3D.
2. **Đo hình học chuyên biệt (`vehicle-geo.js`)**:
   - `geo.hull` (đã có): `gunwaleY`, `floorY`, `deckY`, `boardZ`, `planing`, `draft`, `freeboard`.
   - `geo.rail`: `bogieF`, `bogieR`, `floorY`, `carLen`, `bodyEndF`, `bodyEndR`, `doorSlide`, `doors` (`doors_l1..r2`), `poles` (các cột vịn bên trong toa).
   - `geo.aircraft`: `floorY`, `skidY`, `rotorMain` (`pivot`, `radius`), `rotorTail` (`pivot`, `radius`), `winch` (`pivot`, `maxDrop`), `doors` (`door_l`, `door_r`), `cabinBench`.
3. **Đèn phương tiện (`createVehicleLights`)**:
   - Tự động gắn `SpotLight` / `PointLight` tại `light_head*` / `light_mast` khi `spec.lights !== false` (tắt khi `wrecked` / `burnt` / `blackout`), phục vụ tàu hỏa trong hầm/đêm, trực thăng tìm kiếm ban đêm, tàu tuần tra.

---

## 2. Watercraft Engine (Thuyền — Hoàn thiện phần còn thiếu)

Hiện đã có sẵn: `water.js` (`waterWaveAt`), `watercraft-fx.js` (Kelvin bow V-wake, prop wash, mooring ropes, `watercraftSpray`), `clips/watercraft.js`, `motion-vehicle.js` (`watercraftSeat`, `resolveMooring`, `nearestBerth`, `jointAt` cho `radar`/`motor`/`oar_l`/`oar_r`).

Các phần cần hoàn thiện:
1. **`channel/h3/engine/motion-board-water.js`**:
   - Mở rộng `board` / `alight` cho `IS_WATERCRAFT`:
     - Tự động nhận diện chênh lệch độ cao giữa bến (`dock_port`/`dock_stbd` hoặc `city.quays`/`piers` hoặc `spec.dockY`) với sàn thuyền `floorY`:
       - Thuyền nhỏ (`small_boat`), bậc thấp ($\Delta y < 0.75\text{ m}$): `boat_step_in` / `boat_step_out` (tự mirror `_m` theo mạn trái/phải).
       - Kè đá cao ($\Delta y \ge 0.75\text{ m}$): `boat_climb_in` / `boat_climb_out`.
       - Tàu lớn (`big_boat`, `cruise_ship`): `boat_board_deck` / `boat_alight_deck` qua `enter_side` / `gangway_l`/`r`.
     - Tự động ghi auto-joint `_boardDip` và `_boardRoll` để thuyền tròng trành/lún nhẹ đúng lúc chân người bước lên mạn hoặc xuống lòng thuyền (`watercraftSeat` đã đọc sẵn hai kênh này!).
     - Tự động gắn `reach` tay vào `gunwale_l`/`gunwale_r` khi bước, và gắn `oar_grip_l`/`oar_grip_r` (cho `rowboat`/`raft` với `boat_sit_row`) hoặc `helm_l`/`helm_r` (cho `skiff`/`rib`/`big_boat` với `boat_sit_helm`/`boat_stand_helm`).
     - Hỗ trợ `_rideFloor` khi đứng trên boong `big_boat` / `cruise_ship`.
2. **Đấu nối `director.js`**:
   - Nạp `_water` (`city.waterAt`) và `_berths` (`city.quays` + `city.piers` đổi sang tọa độ scene) vào các spec `IS_WATERCRAFT`.
   - Khởi tạo `createWatercraftFx(sceneSpec.vehicles, excludeFromOutline)` và gọi `watercraftFx.apply(t)` mỗi frame.
3. **Foley (`pipeline/h3/fx-foley.mjs`)**:
   - Nhịp mái chèo đập nước khi `oar_l`/`oar_r` chuyển động và `speed > 0.12`.
   - Tiếng máy thủy / tiếng rẽ nước theo tốc độ; tiếng dây neo kẽo kẹt khi neo bến.

---

## 3. Rail / Train Engine (`channel/h3/engine/rail.js` & `motion-board-rail.js`)

### Mục tiêu cốt lõi
1. **Di chuyển bám ray (3D Rail Spline & Two-Bogie Pinning)**:
   - Hỗ trợ `scene.rails: [{ id, points: [[x, y, z], ...], round: 25, closed: false, gauge: 1.44, style: "commuter" | "metro", platforms: [...] }]`.
   - Nếu `train` dùng `path` trực tiếp (`curve: true`, không khai báo `scene.rails`), tự động sinh rail spline tương ứng để vẽ ray và bám ray.
   - Đường cong $C^1$ mượt (fillet cong tại các góc + nội suy độ cao mượt theo chiều dài cung `s`), tra cứu theo độ dài cung `sampleRail(spline, s) -> { x, y, z, yaw, pitch, kappa }`.
   - **Bám ray bằng 2 giá chuyển hướng (Bogie Chord Pinning)**:
     - Tại thời điểm $t$, vị trí toa $i$ trên ray là $s_i(t)$.
     - Lấy mẫu $\mathbf{P}_F = \text{sampleRail}(s_i + z_{\text{bogieF}})$ và $\mathbf{P}_R = \text{sampleRail}(s_i + z_{\text{bogieR}})$.
     - Tâm toa $\mathbf{P}_C = \frac{1}{2}(\mathbf{P}_F + \mathbf{P}_R)$, hướng $\mathbf{D} = \text{normalize}(\mathbf{P}_F - \mathbf{P}_R)$ $\Rightarrow$ `yaw`, `pitch` khớp tuyệt đối hai giá bánh xe lên hai thanh ray trên mọi khúc cua & dốc!
2. **Nối khớp nhiều toa tàu uốn theo đường cong (Multi-Car Consist & Articulated Bellows)**:
   - Hỗ trợ 2 cách khai báo trong `scene.vehicles`:
     - **Consist gọn**: `{ id: "train1", model: { id: "train", variant: "commuter", cab: true }, rail: "lineA", consist: { cars: 3, gap: 0.48, tailCab: true }, path: [...], stops: [...] }` → tự động sinh `train1` (toa đầu), `train1_car2` (toa giữa `cab: false`), `train1_car3` (toa cuối `cab: true`, quay đầu `-Z` hoặc hướng xuôi).
     - **Liên kết thủ công**: `{ id: "car2", model: "train", coupleTo: { vehicle: "train1", gap: 0.48 } }`.
   - Khoảng cách dọc đường cong $s_{i+1}(t) = s_i(t) - (L_i/2 + \text{gap} + L_{i+1}/2)$ đảm bảo các toa giữ đúng khoảng hở vật lý theo chiều dài cung dù uốn qua khúc cua gắt.
   - **Khớp nối đàn hồi giữa các toa (`createRailArticulation`)**: sinh lưới ống xếp cao su (gangway bellows nhiều đốt) và thanh móc nối (coupler bar) co giãn/uốn cong động giữa mặt sau toa $i$ và mặt trước toa $i+1$ theo từng frame (100% seek-safe).
3. **Đóng mở cửa toa theo timeline (`doors_l1`, `doors_l2`, `doors_r1`, `doors_r2`)**:
   - Hỗ trợ 3 mức điều khiển:
     - `stops`: `[{ tArrive, tDepart, side: "l" | "r" | "both", doors: ["l1","l2"], openDelay: 0.35, closeBefore: 0.45, openDur: 0.85 }]` — tự động mở cửa sau khi dừng hẳn và đóng xong trước khi tàu chạy!
     - `doors`: `[{ t0, t1, side: "l" | "r" | "both" | ["l1", "r2"], cars?: [0, 1], openDur: 0.85, closeDur: 0.85 }]`.
     - `joints.doors_l1` (ghi đè thủ công bằng keyframe).
   - **Khóa an toàn (Safety Interlock)**: mặc định không cho cửa mở khi `|speed| > 0.25 m/s` (trừ khi `forceDoors: true` cho cảnh hành động cạy cửa).
4. **Dựng hình đường ray & sân ga 3D (`createRailTracks`)**:
   - Hai thanh ray thép tại `x = ±0.72 m` (đỉnh ray ở `y = 0.00` khớp bánh có gờ của `train.mjs`), tà vẹt `InstancedMesh` dọc đường cong, nền đá ba-lát (`ballast`), ray điện thứ 3 (cho `metro`) hoặc cột điện trên cao (cho `commuter`), và sân ga (`platforms`) cao bằng sàn toa (`~1.0 m`) để hành khách bước thẳng qua cửa toa.
5. **Lên xuống toa & đứng/ngồi trong toa (`clips/rail.js` + `motion-board-rail.js`)**:
   - `board: [{ t, vehicle, door: "l1"|"l2"|"r1"|"r2", onto: "aisle"|"seat", spot?, pole?: true }]` và `alight: [...]`.
   - Các clip: `train_step_in`, `train_step_out`, giữ nguyên tương thích với `stand_ride_pole` + `sit_ride`.
6. **Foley (`fx-foley.mjs`)**: tiếng lộc cộc mối ray theo `speed`, tiếng rít phanh khi giảm tốc dừng ga, tiếng còi tàu, tiếng xì/chuông đóng mở cửa khí nén.

---

## 4. Helicopter / Aircraft Engine (`channel/h3/engine/motion-heli.js`)

1. **Bay 3D & Tư thế khí động học (`aircraftFrame`)**:
   - Đọc waypoint 3D `[x, y, z]` (hoặc `{ pos, y | alt }`).
   - Khi đậu trên mặt đất (`y <= groundY + 0.03`, `speed < 0.1`): đứng vững trên hai thanh trượt (`skids`), không rung.
   - Khi bay / treo (`hover`):
     - Dao động treo nhẹ đa tần số tất định (biên độ giảm dần theo tốc độ bay).
     - Chúi mũi theo tốc độ tiến (`pitch ~ -speed`) + ngóc đầu hãm phanh (`flare` khi giảm tốc mạnh).
     - Nghiêng thân vào vòng cua (`bank ~ -atan(v^2 * kappa / g)`).
2. **Cánh quạt quay, khởi động & Đĩa mờ chuyển động (`heliRotorAt`, `createHeliFx`)**:
   - Timeline `rotors`: `[{ t, state: "off" | "spool" | "idle" | "flight" | "autorotate" }]` (hoặc `rpm` keyframe).
   - Tích phân góc quay $\theta(t) = \int_0^t \omega(\tau)\,d\tau$ giải tích/bảng 100% seek-safe cho cả `rotor_main` (trục Y) và `rotor_tail` (trục X).
   - **Rotor Blur Disc**: lưới đĩa mờ bán trong suốt có vệt cánh quạt & viền vàng đầu cánh gắn vào `rotor_main` và `rotor_tail`, tăng dần độ mờ đục khi `rpm > 0.35`, tắt Sobel outline (`noInk`).
3. **Cửa trượt, Tời cứu hộ (`winch`) & Dây cáp dài**:
   - Cửa trượt `door_l`, `door_r` điều khiển theo timeline / boarding.
   - `winch` slide `0..maxDrop`: hỗ trợ kéo dài vượt quá `winchDrop` mặc định của model bằng đoạn cáp thép động gắn vào cần cẩu, có lắc nhẹ con lắc theo gia tốc trực thăng.
   - Hành khách/người được cứu có thể `ride: [{ vehicle, seat: "winch" }]` với clip `heli_winch_hang`.
4. **Ngồi lái, cabin & lên xuống (`clips/aircraft.js` + `motion-board-heli.js`)**:
   - Clips: `heli_pilot` (hai tay giữ cần lái cyclic & collective), `heli_cabin_sit`, `heli_board`, `heli_alight`, `heli_winch_hang`.
5. **FX & Foley**:
   - Vòng bụi / sóng nước thổi từ luồng gió cánh quạt (`downwash`) khi bay thấp `< 14 m` gần mặt đất hoặc mặt nước (`fx-scene.js` / `motion-heli.js`).
   - Tiếng cánh quạt đập gió + động cơ tua-bin theo `rpm` và độ cao.

- **4.2 Fixed-Wing Aircraft & Cabin Interior Engine** → chi tiết tại [docs/fixed-wing-aircraft-engine.md](fixed-wing-aircraft-engine.md):
  - Hỗ trợ đầy đủ `small_plane` (`cessna`, `twin_prop`, `bizjet`, `floatplane`), `cargo_plane` (`turboprop_cargo`, `jet_cargo`, `fighter`), `airliner` (`narrowbody`, `widebody`).
  - Quỹ đạo đường băng (taxi/takeoff rotation/climb/approach/flare/touchdown/derotation), thu/thả càng đáp tự động (`gear_f/l/r`, `gear_door_*`), khói lốp + vệt cao su chạm đất, thang lên máy bay / cầu trượt thoát hiểm, và bộ prefab nội thất khoang hành khách (`aircraft_cabin`, `galley_cart`) + clip phi công / tiếp viên.

---

## 5. In-Vehicle & Vehicle-Tracking Camera Rig (`channel/h3/engine/vehicle-cam.js`)

Hệ thống camera gắn trên/trong phương tiện, hoạt động **100% pure-function of `t` (seek-safe)** trong cả Browser (`director.js`) lẫn Node (`cam-gate.mjs`, `fx-foley.mjs`, `camera-kit.js`), tự động tính tọa độ nội thất từ `vehicleGeo(spec)` và `vehicleScale(spec)` (tương thích cả xe lái bên `+X` như `car` lẫn `-X` như `pickup`, `van`, `truck`, `bus`, `emergency`, `military`, `helicopter`):

### Khai báo trong `scene.json → camera.shots[]`
```jsonc
// Camera đặt trong khoang lái / cabin
{
  "t0": 0.0, "t1": 4.5,
  "frame": {
    "vehicle": "carA",
    "rig": "backseat" | "windscreen" | "dash" | "driver_pov" | "passenger" | "cockpit" | "cabin" | "helm" | "aisle" | "over_shoulder",
    "seat": "seat_driver",         // tùy chọn ghi đè ghế gốc
    "shoulder": "left" | "right",    // tùy chọn hướng qua vai (mặc định tự chọn phía vào tâm cabin)
    "lookAt": "road" | "driver" | "passenger" | "rear" | "<actorId>" | [x, y, z],
    "horizon": 0.55,                 // 0 = khóa cứng theo roll/pitch thân xe, 1 = cân bằng chân trời
    "damping": 0.09,                 // cửa sổ làm mượt rung lắc (s)
    "glassOpacity": 0.18             // độ mờ kính khi nhìn từ trong cabin (hoặc glass: false để ẩn kính)
  },
  "lens": "wide"
}

// Camera bám theo xe chuyển động (tọa độ tương đối theo hướng đầu xe)
{
  "t0": 14.5, "t1": 16.0,
  "frame": { "vehicle": "carA", "rig": "chase" | "hood" | "side" | "fender" | "wheel" | "quarter" | "orbit" | "overhead", "from": 165, "dist": 7.2, "height": 2.3 },
  "move": { "from": 132, "dist": 6.2, "height": 1.9 },
  "follow": "track"                  // "track" (bám theo xe), "pan" (tripod cố định lia theo xe), "lock" (gắn cứng vào khung xe)
}
```

### Xử lý kỹ thuật chuyên biệt
- **Sobel Outline qua kính trong (`glass_clear`)**: `createVehicle()` tự động đưa các mesh kính trong suốt (`transparent && depthWrite === false`) vào `excludeFromOutline` (`noInk`) để nét viền mực Sobel ngoài đường, zombie và người lái không bị bề mặt kính che mất; đồng thời `director.js` điều chỉnh mượt độ mờ kính cabin và `camera.near = 0.04` trong các shot nội thất để tránh cắt mép taplo/ghế.
- **Đèn phương tiện thống nhất (`createVehicleLights` & `applyVehicleLights`)**: tự động gắn `SpotLight`/`PointLight` tại `light_head*`, `light_mast`, `light_roof` (đèn chớp khẩn cấp) khi `spec.lights` hoặc `spec.searchlight` bật, và tự động tắt khi xe chuyển sang `wrecked` / `burnt` / `blackout` hoặc keyframe `lights`.
- **Auto-foley & Gate**: `cam-gate.mjs`, `validate.mjs` và `fx-foley.mjs` hỗ trợ đầy đủ `frame.vehicle`, `frame.rig`, đóng mở cửa xe keyframe (`joints.door_*`), và tiếng động cơ tăng tốc (`engine`).

---

## 6. Kế hoạch kiểm chứng (Verification Gates)

- **Chống hồi quy (Regression)**: Chạy `node pipeline/h3/motion-check.mjs` và tất cả `--probe` trên các stage Wave 6 hiện có (`_h3_wave6_vehicles`, `_h3_wave6b_board`, `_h3_wave6b_climb`, `_h3_wave6c_bikes`, `_h3_wave6c_stunts`, `_h3_wave6d_combat`, `_h3_wave6e_dead_car`) để đảm bảo 0 thay đổi ngoài ý muốn.
- **4 Test Stages chuyên biệt + Gate**:
  1. `pipeline/h3/motion-watercraft.mjs` → `episodes/_h3_watercraft_test/` (`validate`, `motion-check`, `build`, `fx-seek-check`, `snapshot`).
  2. `pipeline/h3/motion-rail.mjs` → `episodes/_h3_rail_test/` (tàu 3 toa nối khớp qua đường cong chữ S + lên dốc + dừng ga đóng mở cửa theo timeline + hành khách lên xuống & bám cột; `validate`, `motion-check`, `build`, `fx-seek-check`, `snapshot`).
  3. `pipeline/h3/motion-heli.mjs` & `pipeline/h3/motion-aircraft.mjs` → `episodes/_h3_heli_test/` & `episodes/_h3_aircraft_test/` (trực thăng khởi động cánh quạt + đĩa mờ + bay 3D nghiêng cua + treo hạ tời `winch` / thang dây + nhảy nóc nhà + hạ cánh).
  4. `pipeline/h3/motion-vehicle-cam.mjs` → `episodes/_h3_vehicle_cam_test/` (`backseat`, `windscreen`, `dash`, `wheel`, `chase` arc trên cả `car` lái `+X` và `pickup` lái `-X`; `validate`, `motion-check`, `build`, `fx-seek-check`, `snapshot`).
