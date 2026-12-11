# Fixed-Wing Aircraft & Cabin Interior Engine (`small_plane`, `cargo_plane`, `airliner`)

Tài liệu thiết kế và đặc tả kỹ thuật cho hệ thống **Máy bay cánh bằng (Fixed-Wing Aircraft Engine)** và **Nội thất khoang hành khách (Aircraft Cabin Interior)** trong H3 (`channel/h3/engine/`). Hoạt động **100% pure-function of `t` (seek-safe)**, tương thích hoàn toàn với `director.js`, `vehicle-geo.js`, `motion-vehicle.js`, `motion-aircraft.js`, `motion-board.js`, `motion-carry.js`, `vehicle-cam.js`, `cutaway.js`, `fx-scene.js`, và `fx-foley.mjs`.

---

## 1. Phân loại & Hình học (`vehicle-geo.js` + nâng cấp Models)

### Phân loại (`vehicleKind` & predicates)
- `HELI_IDS = Set(["helicopter"])` → `IS_HELICOPTER(spec)`
- `FIXED_WING_IDS = Set(["small_plane", "cargo_plane", "airliner"])` → `IS_FIXED_WING(spec)`
- `AIRCRAFT_IDS = Set(["helicopter", "small_plane", "cargo_plane", "airliner"])` → `IS_AIRCRAFT(spec)`
- Tỉ lệ mặc định `VEHICLE_SCALE`: `small_plane: 1`, `cargo_plane: 1`, `airliner: 1` (đúng kích thước thực theo mét).

### Nâng cấp 3 Model (`small_plane.mjs`, `cargo_plane.mjs`, `airliner.mjs`)
Mặc định ở trạng thái nghỉ (`rest: 0`), toàn bộ càng đáp hạ xuống chạm `y = 0` và cửa khoang càng mở, giữ nguyên 100% bounding box và `model-check.mjs` hiện tại:
1. **`small_plane.mjs`**:
   - `cessna`: càng cố định có bọc bánh (không thu). `floatplane`: phao nổi (không bánh).
   - `twin_prop`, `bizjet`: bọc cụm càng trước (`gear_f`, trục X thu gập vào mũi) và càng chính (`gear_l`, `gear_r`, trục Z thu gập vào cánh/bụng) bên ngoài spin joint `wheel_f`, `wheel_l`, `wheel_r`, kèm cửa khoang càng `gear_door_f`, `gear_door_l`, `gear_door_r`.
2. **`cargo_plane.mjs`** (`turboprop_cargo`, `jet_cargo`, `fighter`):
   - Bọc càng đáp `gear_f`, `gear_l`, `gear_r` (chứa `wheel_*` bên trong) và tách cửa khoang càng `gear_door_f`, `gear_door_l`, `gear_door_r`.
3. **`airliner.mjs`** (`narrowbody`, `widebody`):
   - Bọc càng đáp `gear_f` (thu vào bụng mũi), `gear_l`, `gear_r` (thu ngang vào bụng gốc cánh), tách `gear_door_f`, `gear_door_l`, `gear_door_r`.

### Đo hình học `geo.plane` (`vehicle-geo.js`)
- `variant`, `hasFloats`, `retractable`
- `props`: mảng các khớp quay `/^(prop|fan)/` (`{ name, pivot, radius, isFan }`) đo bán kính thực từ mesh.
- `gears`: `{ gear_f, gear_l, gear_r }`, `gearDoors`: `{ gear_door_f, gear_door_l, gear_door_r }`, `wheels`: `{ wheel_f, wheel_l, wheel_r }` (tâm bánh, `wheelR`, `zMain`, `zNose`).
- `doors`: thông số cửa lên xuống (`door_l`, `door_r`, `door_fl`, `door_rl`, `canopy`, `ramp`, `cargo_door`) gồm `yDoorBot`, `zMid`, `side`, `max`.

---

## 2. Quỹ đạo chạy đà đường băng & Khí động học (`motion-vehicle.js`)

Khác với trực thăng (chúi mũi tiến, treo rung tại chỗ), máy bay cánh bằng tuân theo động học đường băng & bay cố định cánh:
1. **Taxi & Chạy đà (Ground Roll, `hAGL <= 0.15 m`)**:
   - Bám mặt đất/đường băng (`vehicleGroundSeat`), không có rung treo trực thăng (`hoverBob = 0`), không nghiêng cánh (`roll = 0`).
   - Bánh xe (`wheel_f/l/r`) quay theo quãng đường lăn bánh trên mặt đất (`wheelSpinAt`); sau khi rời đất (`hAGL > 0.25 m`), bánh giảm tốc quay chậm dần về 0 trong 1.5 s.
2. **Ngóc mũi cất cánh (Rotation `Vr` → Liftoff) & Leo cao (Climb)**:
   - Hệ tọa độ H3: `+Z` là mũi máy bay, `+X` sang trái, `+Y` hướng lên → quay quanh `+X` với góc **âm (`pitch < 0`) là ngóc mũi lên (nose-UP)**, góc **dương (`pitch > 0`) là chúi mũi xuống (nose-DOWN)**.
   - Engine tự động phát hiện thời điểm rời đất (`tLift`: chuyển từ `hAGL <= 0.18` sang `hAGL > 0.28` với tốc độ tiến `speed >= 8 m/s`):
     - Trong cửa sổ `[tLift - 1.35s .. tLift]`, mũi ngóc dần lên đến góc rotation (`-0.12 .. -0.18 rad`, ~7–10°).
     - Khi đang bay lên (`vy > 0.25`), thân giữ góc leo theo đường bay `pitch = -atan2(vy, max(speed, 1)) - aoa`.
     - Khi bay bằng (`|vy| <= 0.25`, `hAGL > 1.0`), giữ góc tấn dương nhẹ `-0.025 rad`.
3. **Tiếp cận (Approach) → Kéo mũi hãm (Landing Flare) → Chạm đất & Hạ mũi (Touchdown & Derotation)**:
   - Tự động phát hiện thời điểm chạm đất (`tTouch`: từ `hAGL > 0.22 m` xuống `hAGL <= 0.12 m` với `speed >= 6 m/s`).
   - Khi hạ thấp gần đường băng (`hAGL < 4.5 m`, `vy < -0.25`), máy bay thực hiện **flare** ngóc mũi nhẹ (`-0.09 .. -0.13 rad`) để bánh chính chạm đất trước.
   - Sau `tTouch`, mũi hạ êm xuống đường băng (derotation trong ~1.2 s) về góc mặt đất `gPitch`.
4. **Nghiêng cánh vào vòng cua (Coordinated Bank)**:
   - Khi rời mặt đất (`airK > 0.05`), nghiêng cánh theo gia tốc hướng tâm `roll = -airK * clamp(atan(v^2 * kappa / 9.81 * bankK), -maxBank, maxBank)` (`maxBank = 0.62 rad`, riêng `fighter` lên tới `0.85 rad`).
5. **Cánh quạt / Động cơ phản lực & Blur Disc (`rotorRpmAt` + `attachRotorBlurDiscs`)**:
   - Hỗ trợ `spec.throttle` / `spec.rotor` hoặc tự động suy từ tốc độ chạy đà / bay (`0.22` taxi → `1.0` takeoff/climb).
   - Gắn đĩa mờ chuyển động trục `Z` (`axisMode: "z"`) tại tất cả `prop_*` và `fan_*` ở `LOD0/1`, tắt Sobel ink (`noInk`), độ mờ tăng mượt theo `rpm`.

---

## 3. Hệ thống Thu / Thả Càng Đáp (`gearAt` trong `motion-vehicle.js`)

Hàm thuần `gearAt(spec, t) -> { deploy: 0..1, door: 0..1 }` (`1` = hạ khóa càng, `0` = thu gọn vào khoang):
- **3 chế độ điều khiển**:
  1. `spec.gear = 0 | 1` (cố định) hoặc `[[t, val, ease], ...]` (keyframe `0..1`).
  2. `spec.joints.gear_*` (ghi đè trực tiếp theo góc độ).
  3. **Tự động (`spec.gear !== false`, mặc định `"auto"`)**:
     - Khi chạy trên đường băng (`hAGL < 1.2 m`): `deploy = 1`, `door = 1` (càng hạ, cửa khoang càng mở).
     - Sau cất cánh (`t >= tLift + 0.7s` khi `hAGL > 2.5 m`): mở/giữ cửa khoang, thu càng `1 -> 0` trong `gearDur` (mặc định `2.6 s`), rồi đóng cửa khoang càng (`door: 1 -> 0`) ngay khi càng vừa thu gọn (`0.9 s`).
     - Trước hạ cánh (`t >= tTouch - 5.2s`): mở cửa khoang càng (`0 -> 1` trong `0.8 s`), thả càng `0 -> 1` trong `2.6 s` trước khi chạm bánh.

---

## 4. Khói Lốp Chạm Đất, Vệt Cao Su & Foley (`motion-aircraft.js`, `fx-scene.js`, `fx-foley.mjs`)

1. **Khói lốp & Vệt trượt đường băng (`aircraftTouchdownEvents` & `aircraftTouchdownFx`)**:
   - Quét quỹ đạo `IS_FIXED_WING` (trừ `floatplane`) để lấy danh sách sự kiện chạm đất `[{ id, t, speed, posL, posR, yaw, groundY }]` (hoặc nhận thêm `spec.touchdowns` / `scene.fx` `kind: "tire_smoke"`).
   - Tại `posL`, `posR` (bánh chính trái/phải chạm đất):
     - Sinh chùm hạt khói trắng-xám (`pools.dust`, màu `[0.84, 0.85, 0.87]`, `life: 0.75..1.5 s`) phụt ngược về sau theo vận tốc chạm đất trong cửa sổ `[tTouch, tTouch + 0.85 s]`.
     - `createAircraftDecor`: sinh vệt cao su đen (`skidMarks`) song song hai càng chính in trên mặt đường băng tại `groundY + 0.014 m`, hiện ra chính xác từ `tTouch` (seek-safe).
   - Với `floatplane` chạm mặt nước: sinh bọt nước bắn (`pools.water`).
2. **Auto-Foley (`fx-foley.mjs`)**:
   - Dùng trực tiếp các âm thanh có sẵn trong `channel/audio/library.json`:
     - Chạm đất: `plane-touchdown` / `jet-touchdown-squeal` / `fol-jet-touchdown-1` + `jet-reverse-roar` (khi giảm tốc đảo chiều lực đẩy trên `airliner`/`cargo_plane`).
     - Cất cánh / bay qua / taxi: `small-plane-engine-start`, `small-plane-drone`, `small-plane-pass-low`, `jet-engine-spool-up`, `jet-taxi-roar`, `jet-takeoff-roar`, `jet-pass-far`.
     - Cầu trượt thoát hiểm & thang: `slide-inflate-bang`, `fol-slide-release-1`, `jet-bridge-steps`.

---

## 5. Thang Lên Xuống, Cầu Trượt Thoát Hiểm & Boarding (`motion-aircraft.js`, `clips/aircraft.js`)

1. **Đạo cụ 3D đồng bộ (`createAircraftDecor`)**:
   - **Thang lên máy bay di động (`stairs`)**: `spec.stairs: { door: "fl" | "rl" | "l", showAt?, hideAt?, rollAway?: [t0, t1] }` (hoặc tự bật khi có `board`/`alight` `how: "stairs"`). Tự động đo chiều cao ngưỡng cửa (`yDoorBot`) dựng xe thang bánh lốp, bậc thang, lan can hai bên và sàn chiếu nghỉ áp sát thân máy bay.
   - **Cầu trượt thoát hiểm bơm hơi (`escapeSlide`)**: `spec.escapeSlide: { door: "fl" | "rl", deployAt, dur?: 1.3 }` (hoặc tự bật khi `alight` dùng `how: "slide"`). Dựng máng trượt phao vàng/cam hai ống thành từ ngưỡng cửa chạm mặt đất `y = 0`, nở `0 -> 1` seek-safe theo `deployAt`.
2. **Mở rộng `expandAircraftMoves` + Clips (`clips/aircraft.js`)**:
   - Hỗ trợ `IS_FIXED_WING` trong `board` / `alight`:
     - `how: "stairs"` (hoặc mặc định cho `airliner` / `cargo_plane` crew door): `plane_board_stairs` / `plane_alight_stairs` (đi lên/xuống bậc thang, vịn lan can, bước qua cửa vào `seat_driver` / `seat_cabin`).
     - `how: "step"` (mặc định cho `small_plane` `cessna` / `twin_prop` / `bizjet`): `plane_board_step` / `plane_alight_step`.
     - `how: "slide"`: `plane_slide_evac` (ngồi trượt dọc theo máng phao thoát hiểm xuống đường băng rồi `land_roll` / chạy thoát).
     - `how: "ramp"` (cửa hậu `cargo_plane`): đi thẳng theo `ramp` lên/xuống khoang hàng `cargo`.

---

## 6. Hệ thống Nội thất Khoang Hành Khách (`cabin-interior.js` + `prefabs.js`)

Cung cấp bộ prefab dựng sẵn trong `world.json → prefabs[]` phục vụ riêng cho các cảnh **Phi công (Cockpit)** và **Tiếp viên hàng không / Hành khách (Cabin)**:
1. **Prefab `aircraft_cabin`**:
   - `variant`: `"narrowbody"` (3+3 một lối đi `0.76 m`), `"widebody"` (2+4+2 hai lối đi), `"bizjet"` (ghế club đối diện 1+1 + bàn gập).
   - `rows` (số hàng ghế, mặc định 6), `pitch` (khoảng cách hàng, mặc định `0.86 m`), `pos`, `rotY`/`yaw`.
   - `cockpit: true | false`: gắn khoang lái phía trước (2 ghế phi công, cần lái yoke, bàn ga center pedestal, glare shield, 3 màn hình PFD/ND/EICAS phát sáng, vách ngăn & cửa an ninh buồng lái `hinged_door` mở được).
   - `galley: true | false`: khoang bếp tiếp viên phía trước (quầy pha chế, tủ đẩy, ghế tiếp viên jumpseat).
   - `lights`: `"normal"` | `"emergency"` (đèn trần dịu + dải đèn sàn dẫn lối thoát hiểm) | `"off"`.
   - **Cutaway & Colliders**: Thân vỏ tách nhóm `leftWall`, `rightWall`, `ceiling` (gồm hộc hành lý trên cao `overhead_bins`) tương thích `cutaway.js` (`hideSides`), tự đăng ký collider sàn (`surface`), ghế và vách (`solid`) để giữ lối đi thông thoáng không kẹt/lọt chân.
2. **Prefab `galley_cart`**:
   - Xe đẩy phục vụ của tiếp viên có bánh xe, tay đẩy ở hai đầu (`y ~ 0.94 m`), ngăn khay, hỗ trợ di chuyển theo `path: [[t, x, y, z, yaw], ...]` trên lối đi.
3. **Bộ Clip Nghề Phi công & Tiếp viên (`clips/aircraft.js`)**:
   - `plane_sit_pilot` (hai tay giữ yoke & cần ga)
   - `cabin_sit_passenger` (ngồi ghế khoang hành khách)
   - `cabin_brace` (tư thế gập người ôm đầu chống va đập)
   - `cabin_cart_push` (đẩy xe phục vụ dọc lối đi hẹp)
   - `cabin_serve` (cúi phục vụ hành khách bên hàng ghế)
   - `cabin_bin_reach` (vươn tay mở/đóng hộc hành lý trên cao)
   - `cabin_safety_brief` (đứng hướng dẫn an toàn đầu khoang)
