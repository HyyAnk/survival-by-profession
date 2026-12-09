# Danh sách model riêng: vũ khí · phương tiện · vật thể (đề xuất, 2026-12-09)

> **Bản chuẩn để dựng (2026-12-09):** danh mục máy đọc `channel/atlas/kit/items.json` (57 model, thông số thật, neo, khớp,
> trạng thái), quy chuẩn `docs/item-models.md`, brief cho agent `pipeline/atlas/ITEM_BRIEF.md`, model mẫu `flashlight`.
> File này là phần giải thích vì sao chọn và thứ tự ưu tiên.

Nguồn: số lần dùng thật trong `shots.json` + `h2/cast.json` của **15 tập H2 còn trên máy** (E019, E020, E030, E033, E035,
E037–E040, E042–E046, SP01), cộng tên trong `pipeline/h2/ENGINE_INDEX.md` (445 prop · 66 loại xe · 22 tàu · 11 tàu hoả ·
564 vật thể sân khấu) và các tập cũ đã xoá khỏi máy (E001–E018, E021–E028: lính cứu hoả, phi công, tàu, xe buýt, xe tăng,
cẩu…). Cột **Dùng** = `số tập / 15 · số lượt` (một lượt = một lần xuất hiện trong một shot).

So với H3 hiện có: súng dài chung một kiểu (`makeLongGun`), 4 vũ khí cận chiến dựng bằng ống / hộp (`bat`, `pipe`,
`machete`, `knife`), 3 xe hộp (`car`, `van`, `pickup` trong `motion-vehicle.js`), vài prefab cảnh đồn cảnh sát. City Kit
(`channel/atlas/kit/wanted.json`) mới có `vehicle_parked_kit` (xe đậu làm cảnh, tĩnh). Mọi thứ dưới đây là phần còn thiếu.

## 0. Chuẩn chung cho một model prop / xe / vũ khí

Một model "kỹ lưỡng" ở đây khác prop H2 ở chỗ nó phải **dùng được trong tay và trong cảnh 3D**, không chỉ đẹp:

1. **Tỉ lệ thật (mét)**, đặt cạnh người 1.83 m để kiểm.
2. **Điểm neo** đặt tên cố định: `grip_r`, `grip_l` (tay chính / tay đỡ), `tip` hoặc `strike` (điểm chạm của đòn — reach-check
   cần), `muzzle` + `eject` (súng), `seat_*`, `door_*`, `wheel_*`, `hitch` (xe), `handle`, `spout`, `lid` (đồ dùng).
3. **Bộ phận chuyển động** là nút riêng có trục xoay đúng: cò, khoá nòng / bơm / trượt, băng đạn tháo được; cửa xe, bánh
   lái được, nắp capo, cửa hậu; nắp hộp, quai xô, nút đèn pin.
4. **Trạng thái**: mới / cũ bẩn / hỏng; xe thêm đâm móp, cháy, lật, bỏ hoang (kính vỡ, lốp xẹp). Đồ chứa: rỗng / đầy.
5. **3 mức LOD** như City Kit (cầm tay cận cảnh · trung · xa), không chữ, không logo, không số (luật look H2 5.9 + luật kênh),
   màu theo **palette slot**.
6. **Một model = một họ**: tham số + seed cho ra nhiều biến thể (ví dụ `shotgun` → pump / double-barrel / sawn-off), giống
   luật "family, not a template" của City Kit.
7. **Gate + tờ xem trước** như `model-check` / `model-preview` (kích thước, neo đủ, tam giác trong ngân sách, cầm trong tay
   người mẫu ở 3 tư thế).

Ưu tiên: **A** = gần như tập nào cũng cần (làm trước) · **B** = dùng thường xuyên / vũ khí theo nghề phổ biến · **C** = món
"chủ lực" của một nghề, làm khi kịch bản có nghề đó (theo yêu cầu).

## 1. Vũ khí

### 1a. Súng (súng xuất hiện ở 13/15 tập; `gunfire` 12/15 · 2 088 lượt)

| Model | Tên H2 gốc | Dùng | Chi tiết cần có | Ưu tiên |
|---|---|---|---|---|
| `shotgun` (họ) | `shotgun`, `sawn_off` | 13/15 · 972 + 290 prop | pump (bơm trượt), 2 nòng bẻ gãy nạp đạn, sawn-off; vỏ đạn văng, nạp từng viên; dây đeo | **A** |
| `pistol` (họ) | `pistol`, `silenced`, `revolver` | 10/15 · 573 + 264 | khối trượt lùi khi bắn, băng đạn rút / lắp, bao súng (`holster`), ống giảm thanh, revolver ổ quay | **A** |
| `carbine` (họ súng trường tấn công) | `carbine`, `low_ready`, `rifle_slung` | 6/15 · 2 109 + 801 | băng cong rời, tay cầm trước, ống ngắm đỏ (`sight_hud`), đèn gắn, dây đeo 1 điểm / 2 điểm; tư thế đeo sau lưng / trước ngực | **A** |
| `rifle` (súng săn / bắn tỉa) | `rifle`, `marksman`, `scope` | 6/15 · 384 + 35 | khoá nòng kéo tay, ống ngắm dài, chân chống, tầm nhìn qua ống ngắm (H2 `sight_hud`) | **B** |
| `flare_pistol` | `flare_pistol`, `flare_shot` | 2/15 | nòng to bẻ gãy, viên pháo sáng bay + khói | B |
| `crossbow` + `bow` (họ cung) | `crossbow`, `compound_bow`, `longbow`, `arrow` | 2/15 + tập E024 Hunter | dây cung căng / nhả, mũi tên cắm vào vật (đã có luật `arrow` pre-stuck) | B |
| `mounted_mg` | `mg_post`, `hmg`, `belt_mg`, `belt_box` | 1/15 + E021/E025/E032 | chân ba càng / gắn xe, băng đạn dây, nòng nóng | C |
| `grenade` (họ ném) | `grenade`, `flashbang`, `smoke_can`, `molotov` | 2/15 + blasts guide | chốt rút, cần bật, chai molotov giẻ cháy | B |
| Phụ kiện súng | `magazine`, `shell_box`, `ammo_can`, `holster`, `chest_rig` | 3–5/15 | hộp đạn mở nắp, băng đạn đơn, hộp đạn quân sự | B |

### 1b. Vũ khí cận chiến & dụng cụ làm vũ khí

Luật đánh (`docs/fight-rules.md`) cần **điểm chạm** chính xác và cách cầm 1 tay / 2 tay cho từng món — đây là lý do chính phải
làm model riêng thay vì "ống + hộp".

| Model | Tên H2 gốc | Dùng | Chi tiết cần có | Ưu tiên |
|---|---|---|---|---|
| `axe` (họ) | `fire_axe`, `hatchet`, `felling_axe`, `splitting_axe`, `crash_axe` | 5/15 · 401 + 141 + 158 + 39 | lưỡi + chuôi búa ngược, cán dài / ngắn, cầm 2 tay; cắm vào gỗ / cửa | **A** |
| `pry_bar` (họ) | `crowbar`, `halligan`, `pry_bar`, `steel_bar`, `track_bar` | 6/15 · 406 + 244 + 98 | đầu cong / đầu chĩa (halligan), thanh thép tròn; điểm bẩy cửa | **A** |
| `knife` (họ) | `combat_knife`, `cleaver`, `machete`, `bread_knife`, `cake_knife` | 6/15 · 121 + 279 + 34 | bao dao, cầm xuôi / ngược, lưỡi rộng (dao chặt) | **A** |
| `baton` (họ) | `baton`, `riot_baton`, `walking_stick`, `staff`, `conduit_staff` | 6/15 · 276 + 243 | gậy tay cầm chữ T, gậy chống, gậy dài 2 tay | **A** |
| `wrench` (họ) | `wrench`, `spanner`, `wheel_brace`, `impact_wrench` | 4/15 · 349 + 142 | cờ lê dài, tuýp chữ thập tháo bánh | B |
| `hammer` (họ) | `hammer`, `sledgehammer`, `pickaxe` | 3/15 | búa đinh, búa tạ 2 tay, cuốc chim | B |
| `pole_tool` (họ) | `boat_hook`, `pitchfork`, `spade`, `knife_pole`, `catch_pole`, `ranging_pole` | 4/15 · 181 + 85 | cán dài 2 tay, đầu móc / chĩa / xẻng; luật `pin` / `fend` cần đầu chính xác | B |
| `riot_shield` | `riot_shield` | 2/15 · 1 364 lượt | khiên trong suốt (alpha), quai tay, trạng thái nứt / cháy xém (`crack`, `scorch`) | B |
| `bat` | `bat`, `cricket_bat`, `golf_club` | E031 + 1/15 | gậy bóng chày gỗ / nhôm, gậy cricket, gậy golf | B |
| `bolt_cutters` + `chain` + `padlock` | cùng tên | 3–6/15 | kìm cộng lực 2 tay mở / kẹp; xích + khoá cắt đứt được | B |
| `sword` | `sword`, `kunai`, `shuriken` | E034 Ninja, E023 | katana + bao, phi tiêu | C |

## 2. Phương tiện

H2 có 66 loại xe nhưng đều là hình 2-D / 3-D giả; trong 15 tập: `vehicle` 12/15 · 1 987 lượt. Một xe "kỹ lưỡng" cần: cửa
mở được (người ra vào), ghế + vô lăng (người ngồi trong thấy qua kính), bánh lái + quay, đèn pha / đèn hậu / đèn ưu tiên,
hư hỏng (móp, kính vỡ, cháy, lật — H2 đã có `bus.overturned`, `van_down`), và cùng model đó làm **xe đậu tĩnh** cho City Kit.

### 2a. Đường bộ dân dụng — ưu tiên A (gần như mọi kịch bản thành phố)

| Model | Tên H2 gốc | Dùng | Ghi chú |
|---|---|---|---|
| `car` (họ: sedan, hatchback, coupe) | `car`, `saloon`, `roadster` | 4/15 + nhiều tập cũ | xe chủ lực của cảnh phố; biến thể bỏ hoang |
| `pickup` | `pickup`, `pickup_old`, armored pickup | 3/15 · 240 | thùng sau chở người / đồ, cửa hậu, bản bọc thép (E042 `hatch`) |
| `van` | `van`, `van_down`, `catering_van` | 5/15 · 74 | cửa trượt hông + cửa sau 2 cánh |
| `suv` | `suv` | 1/15 | |
| `bus` (họ) | `bus`, `minibus`, `school_bus` | 3/15 + E013 | cửa gấp, hàng ghế bên trong, lật |
| `truck` (họ) | `lorry`, `box_truck`, `flatbed_ramp`, `tow_truck`, `recovery` | 2/15 + nhiều | đầu kéo + thùng thay được, thùng hộp cửa cuốn |
| `motorbike` (họ) | `cruiser`, `dirt_bike`, `motorbike`, `police_bike`, `scooter` | 1/15 · 453 + 149 | người ngồi lái; E042 đã cần nhảy, trượt, giá súng |
| `bicycle` | `bicycle` | 1/15 | |

### 2b. Xe công vụ / khẩn cấp — ưu tiên B (nghề cảnh sát, y tế, cứu hoả, an ninh hay gặp)

| Model | Tên H2 gốc | Ghi chú |
|---|---|---|
| `police_car` | `police_car` | đèn ưu tiên nháy, lưới ngăn ghế sau; không chữ / số (luật look) |
| `ambulance` | `ambulance` | cửa sau + băng ca trượt ra |
| `fire_engine` | `fire_engine` (E001, E007) | thang, vòi cuộn, khoang dụng cụ mở |
| `riot_van` + `water_cannon` | E046 · 362 + 48 lượt | lồng chắn kính, vòi rồng xoay + tia nước |
| `security_truck` / `swat_truck` / `armoured` | E015, E036 | xe chở tiền / bọc thép, cửa sau dày |

### 2c. Quân sự — ưu tiên C (nghề lính, đặc nhiệm)

`humvee` (E040 · 91), `army_truck` (37), `apc`, `tank` (E025 — tháp pháo xoay, nòng nâng, xích chạy), `iron_beast` (E042 xe ủi
bọc thép, `plow_crush`).

### 2d. Máy móc công trường / nông trại — ưu tiên C

`forklift`, `reach_truck`, `dozer`, `combine` + máy kéo (E038 Farmer), `line_truck` xe gầu nâng (E037 Electrician · 28),
`mobile_crane` / cẩu tháp (E028), `pallet_jack`.

### 2e. Đường thuỷ — ưu tiên B (thành phố cảng Saltmere, Bellhaven; boat 5/15 · 219)

`skiff` / `tender` / xuồng cao su (họ thuyền nhỏ, mái chèo `oar`), `houseboat` (2/15 · 101), `trawler`, `patrol_boat`,
`ferry`, tàu lớn (`hospital_ship`, du thuyền E043 — làm như một set nội thất riêng). Cần: mặt nước cắt thân, mũi / đuôi,
lan can, thang dây, neo, `mooring`.

### 2f. Đường sắt & hàng không — ưu tiên C (theo nghề)

`commuter` / metro (E011, E044: cửa trượt, toa trong, `headsign` không chữ), `utility_heli` / `transport_heli` (cửa trượt,
cánh quạt quay, dây thả), `airliner` (E009, E041: thường là set cabin), `fighter` (E022), `bizjet`.

## 3. Đồ dùng sinh tồn & đạo cụ hay cầm

Đây là nhóm **dùng nhiều nhất** — hầu như tập nào cũng có. Nhiều món gộp được thành một model họ có tham số.

| Model (họ) | Tên H2 gốc | Dùng | Chi tiết cần có | Ưu tiên |
|---|---|---|---|---|
| `flashlight` | `torch`, `hard_hat_lamp`, `glow_stick` | 14/15 · 1 091 prop + 372 | chùm sáng là đèn thật (spot light), bật / tắt, gắn súng | **A** |
| `food_can` | `tin`, `box_tins`, `biscuit_tin`, `jar`, `honey_jar` | 14/15 · 311 + 143 | lon kín / mở nắp, khay lon, hũ | **A** |
| `bottle` | `bottle_water`, `bottle`, `steel_bottle`, `wine_bottle`, `oil_bottle` | 12/15 · 319 | nắp vặn, mực nước, rót (`pour`) | **A** |
| `container_bucket` | `bucket`, `bucket_full`, `pot`, `water_drum`, `jug` | 14/15 · 91 + 132 | quai xoay, đầy / rỗng, rót | **A** |
| `crate` (họ hộp) | `crate`, `water_crate`, `bread_crate`, `cold_crate`, `ammo_can`, cardboard box | 11/15 · 183 + 91 | nắp mở, xếp chồng, bê 2 tay (`pair_carry`) | **A** |
| `fuel_can` | `jerrycan`, `fuel_can`, `gas_canister` | 10/15 · 587 + 135 | vòi rót, nắp, đổ xăng thành vệt (`fuel_sheet`, `path_fire`) | **A** |
| `first_aid` | `first_aid_box`, `doctor_bag`, `bandage_roll`, `iv_bag`, `stretcher` | 10/15 · 141 | hộp mở nắp lấy băng, túi bác sĩ, cáng (2 người khiêng) | **A** |
| `bag` (họ túi) | `sack`, `shopping_bag`, `canvas_bag`, `sports_bag`, `kit_bag`, `backpack`, `bin_bag` | 11/15 · 99 + 90 + 112 | quai đeo / xách, phồng theo đồ bên trong, mở miệng | **A** |
| `phone` + `tablet` + `laptop` | `phone`, `tablet`, `laptop`, `phone_ui` | 11/15 · 116 | **màn hình sống** (texture chat / bản đồ theo luật "màn hình luôn đọc được"), mở nắp laptop | **A** |
| `radio` | `walkie`, `radio`, `handset`, `chest_radio`, `belt_radio` | 7/15 · 151 | ăng-ten, nút bấm nói (`radio_talk`), gắn ngực / thắt lưng | B |
| `keys` | `key_ring`, `key`, `ignition_key`, `key_card`, `padlock` | 8/15 · 267 | chùm chìa, thẻ từ, ổ khoá mở được | B |
| `camp_cook` | `camp_stove`, `pot`, `kettle`, `mug`, `mug_tin`, `pan`, `lantern`, `candle` | 5–8/15 | lửa bếp (lửa là FX thật), đèn bão sáng thật | B |
| `binoculars` | `binoculars`, `telescope` | 7/15 · 63 | nâng lên mắt, góc nhìn ống nhòm (`binocular_view`) | B |
| `paperwork` | `notebook`, `clipboard`, `map`, `logbook`, `envelope`, `marker`, `chalk` | 6/15 · 190 + 102 | trang lật, chữ viết rõ (luật "giấy luôn đọc được") | B |
| `rope` | `rope_hank`, `rope`, `cable_coil`, `chain` | 6/15 · 80 | cuộn / thả / buộc — cần rope mô phỏng đơn giản | B |
| `car_battery` + `cables` | `car_battery`, `cable_jack` | 6/15 · 44 | kẹp bình, tia lửa | B |
| `blanket` | `blanket`, `foil_blanket`, `towel_cloth` | 7/15 | vải gấp / trùm người (như garment Blender) | B |
| `ladder` | `ladder`, `rope_ladder`, `scaffold_tube` | 4/15 | thang gấp, thang dây — leo được (anchor bậc) | B |
| `wheelchair` / `trolley` | `wheelchair`, `trolley`, `kitchen_trolley`, `xcart` | 2–4/15 | bánh xoay, đẩy | C |

## 4. Vật thể cảnh có tương tác (không cầm tay)

| Model | Tên H2 gốc | Dùng | Chi tiết cần có | Ưu tiên |
|---|---|---|---|---|
| `door` (họ) | `hinge`, `slidedoor`, `rolldoor`, `shutter`, `swing_leaf`, `cell_doors` | 15/15 · 1 879 + 109 + 192 | cửa gỗ / kính / thép / song sắt, mở / đóng / khoá / bị phá; H3 đã có `hinged_door`, `roller_shutter`, `cell_door` — cần gộp thành họ và khớp khung cửa City Kit (anchor `entrance`) | **A** |
| `furniture` (họ chắn cửa) | `furniture`, `barricade`, `shelf`, `sofa`, `chair`, `bench`, `bed_frame` | 8/15 · 384 | đẩy / lật / chồng thành chướng ngại; bàn, ghế, tủ, kệ siêu thị, giường | **A** |
| `barrier` (họ) | `crowd_barrier`, `road_barrier`, `concrete_barrier`, `guardrail_beam`, `pallet`, sandbag | 2–6/15 · 274 | rào sắt di động, khối bê tông, pallet; nấp đạn (vết đạn `chips`) | B |
| `fence_gate` | `gate_row`, `bunk_gate`, `fence_b` | nhiều | hàng rào lưới / song sắt, cổng trượt — leo qua được (`obstacles`) | B |
| `utility_panel` | `breaker`, `hand_wheel`, `keypad`, `isolator_knob` | 3/15 | tủ điện mở cửa + cầu dao gạt, van tay quay, bàn phím số | B |
| `cctv` + `searchlight` | `cctv`, `searchlight`, `light_beam` | 4/15 + 2/15 | H3 có `cctv_dome`; thêm camera cần, đèn pha quay | C |
| `tent` / `camp` | `tent`, `camp_tent`, `bonfire`, `rain_tarp` | 2/15 · 166 | lều mở cửa, lửa trại | C |
| `generator` / `fuel_drum` / `propane_heater` | `machine_run`, `propane_heater`, `tin_fire` | 5/15 | máy nổ rung, thùng phuy đốt lửa | C |

## 5. Thứ tự đề xuất

1. **Đợt 1 (A — dùng ở ≥ 10/15 tập):** `shotgun`, `pistol`, `carbine`, `axe`, `pry_bar`, `knife`, `baton`, `flashlight`,
   `food_can`, `bottle`, `container_bucket`, `crate`, `fuel_can`, `first_aid`, `bag`, `phone`, `door`, `furniture`, và xe
   `car` / `pickup` / `van` / `bus` / `truck` / `motorbike` (bản lái được, dùng lại làm `vehicle_parked_kit`).
2. **Đợt 2 (B):** súng săn, cung, lựu đạn, phụ kiện đạn; cờ lê, búa, dụng cụ cán dài, khiên, kìm cộng lực; xe cảnh sát,
   cứu thương, cứu hoả, xe chống bạo động; thuyền nhỏ; radio, chìa khoá, bếp dã ngoại, ống nhòm, giấy tờ, dây, thang;
   rào chắn, cổng, tủ điện.
3. **Đợt 3 (C — theo kịch bản):** xe quân sự, máy công trường / nông trại, tàu lớn, tàu hoả, máy bay, trực thăng, kiếm,
   súng máy — làm khi kịch bản có nghề đó, trước bước lập kế hoạch (như "engine gap scan" của H2).
