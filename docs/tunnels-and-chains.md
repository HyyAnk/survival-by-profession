# W6 Tunnels, Graded-Unit Bridge Chains & W5/W3 City Expansion — Kế hoạch & Đặc tả Kỹ thuật

Tài liệu thiết kế chi tiết cho giai đoạn hoàn thiện **W6 (Tunnels + Graded-Unit Chains)** và mở rộng **W5/W3 (City Kit models + Block Generator công nghiệp/cảng/nhà ở)** trong hệ thống World Atlas H3.

---

## 1. W6 — Graded-Unit Chains (Cầu nối dài & Cầu uốn cong theo đốt)

### 1.1 Vấn đề hiện tại (`city-bridge-kit.js`)
- `claimRun(run)` trước đây từ chối mọi đoạn vượt nước có `span > 400 m` (`"over 400 m"`) hoặc độ lệch cong `dev > 30 m` (`"bend"`), ví dụ:
  - `ALD-S0` (Greywater Highway, 597 m), `ALD-S53` (đoạn cong 161 m, `dev = 56 m`).
  - `IRV-S0` (1224 m), `IRV-S14` (433 m), `IRV-S63` (2490 m), `IRV-S70` (405 m), `IRV-S114` (564 m).
- Những đoạn này bị rơi về `city-bridges.js` (hình học thô, thiếu `walks`, không có vỉa hè/lan can `bridge_kit`).
- Nhánh rẽ giao với cầu sẵn có (ví dụ nhánh nối từ Bay Expressway vào Narrows Bridge) bị coi là `dead end` trên mặt nước.

### 1.2 Kiến trúc chuỗi đốt có độ dốc (`claimChain` trong `channel/h3/engine/city-bridge-kit.js`)
1. **Phân đoạn đường cong & dài**:
   - Trích xuất polyline đoạn vượt nước + vùng chuyển tiếp hai đầu trên bờ (`~65 m` mỗi đầu).
   - Đơn giản hóa & chia nhỏ thành các dây cung `[P_0, ..., P_K]`:
     - Độ lệch dây cung tối đa `<= 2.2 m`.
     - Chiều dài mỗi đốt `w` nằm trong `[40 m, 240 m]` (đốt dài bị chia đều; góc rẽ tại mỗi khớp `|Δθ| <= 16°`, các góc gắt được chêm đốt chuyển tiếp ngắn `40 m`).
2. **Đường trắc dọc (`yProfile`)**:
   - Đảm bảo tĩnh không dưới cầu: `clear = freeway ? 12 : (span > 400 ? 9 : 6.5) m`.
   - Độ dốc dọc mỗi đốt `|grade| <= 0.045` (4.5%, dưới ngưỡng gate 6%).
   - Mỗi đốt dùng `bridge_kit` (`kind: 'viaduct'`, `deck`, `grade`, `ground: onLand ? 'land' : 'water'`). Nếu giữa đoạn dài có nhịp chính thẳng `120–360 m` (góc hai đầu `<= 6°`), có thể đặt `arch` hoặc `truss` làm nhịp chính.
   - Hai đầu bờ kết nối xuống mặt đất qua `gradeDown` + `ramp` (≤ 10 m rise).
   - **Nối nhánh vào cầu có sẵn (`tieA` / `tieB`)**: Nếu đầu đoạn ngập nước nằm trong bán kính `28 m` quanh một `walkAt` cầu kit đã đặt, lấy cao độ đích từ mặt cầu đó và neo thẳng vào không coi là `dead end`.
3. **Khớp nối nêm cong (Mitered Expansion-Joint Wedges — zero Z-fighting, zero gap)**:
   - Tại mỗi khớp nối giữa đốt `k-1` và đốt `k` có góc rẽ `|Δθ| > 0.5°`, hai đầu đốt được lùi dọc trục `pull = (BF + 0.15) * tan(|Δθ| / 2)` để mép trong không giao cắt/Z-fighting.
   - `city-bridge-kit.js` sinh hình học nêm khớp nối (`KB.wedges`) khớp chính xác mặt cắt `bridge_kit` (`asphalt`, `concrete`, `sidewalk`, `metal_dark`, `line`), kèm `walks` (`road`, `walk_l`, `walk_r`) vào `KB.grid` và collider lan can dọc mép ngoài.
   - `city-ground.js` dựng mesh từ `KB.wedges`; `city-streets.js` nhận toàn bộ polyline `line: P_chain` để trải nhựa + vạch kẻ liên tục qua mọi khúc cua.

---

## 2. W6 — Tunnels (Hầm đường bộ & Hầm đường sắt/Metro)

### 2.1 Nguồn dữ liệu hầm
1. **Atlas features (`type: "tunnel"`)**:
   - `F-corrintunnel` (Corrin Tunnel, Route 1, `carries: ["road"]`, dài 4.02 km).
   - `F-metrotunnel` (Narrows Metro Tunnel, Red Line, `carries: ["metro"]`, dài 3.70 km).
   - `F-rivertunnel` (Saltmere River Tunnel, Harbor Line, `carries: ["metro"]`, dài 3.04 km).
   - `pipeline/atlas/city-layout.mjs` trích xuất `terrain.tunnels` vào mọi file layout.
2. **Layout explicit (`layout.tunnels`)**: Cho phép layout hoặc cảnh thử nghiệm khai báo trực tiếp hầm đường bộ/đường sắt/metro (`{ id, kind: "road"|"rail"|"metro", line, road?, cls?, bores?, portalA?, portalB?, depth? }`).
3. **Rail splines H3 (`scene.rails[].tunnels` trong `channel/h3/engine/rail.js`)**: Hỗ trợ `tunnels: [{ s0, s1, style, lights, portal }]` trực tiếp trên đường cong ray 3D của cảnh quay H3 (tàu hỏa/metro đi xuyên hầm cong, đèn hầm + vòm hầm + cột/gân đồng bộ với `createRailTracks`).

### 2.2 Kiến trúc 3D & Cắt địa hình (`channel/h3/engine/city-tunnels.js` + `city-ground.js` + `city-streets.js`)
1. **Cửa hầm & Đường dẫn vào hầm (Approach Cut + Portals)**:
   - Bên ngoài mỗi cửa hầm (`approachLen ~ 30–50 m`): hạ/cắt lưới nền `ground:base` trong `city-ground.js` dọc hành lang dẫn vào hầm (`roadY` hạ dần xuống cao độ sàn cửa hầm), hai bên là **tường chắn cánh (retaining wing walls)** vát từ cao độ mặt đất tự nhiên xuống sàn hầm.
   - Tại miệng cửa hầm (`0..14 m` vào trong núi): bỏ các tam giác lưới địa hình chắn ngang miệng cửa hầm; dựng **tường đầu cửa hầm (portal headwall)** cao quá đỉnh mái hầm + phủ vào sườn núi, kèm **vòng cổ hầm (collar/hood)** ăn sâu `18 m` vào lòng núi để che kín hoàn toàn khe tiếp giáp địa hình từ mọi góc nhìn (trên không & mắt người).
2. **Lòng hầm (Bore Interior)**:
   - **Hầm đường bộ**: mặt cắt vòm bê tông hoặc hộp chữ nhật (`hClear = 5.4 m`), các vòng gân gia cố mỗi `10 m`, vỉa hè thoát hiểm `+0.13 m` hai bên có gờ chắn/lan can, mặt đường nhựa + vạch kẻ đường, dải đèn trần hầm (`lamp_glow`, nối vào `city.glow` khi đêm/tối), hốc kỹ thuật/quạt thông gió.
   - **Hầm đường sắt/metro**: lòng hầm vòm/hộp đơn hoặc đôi (`hClear = 5.6 m`), nền đường ray (`ballast`/bê tông), tà vẹt, 2 thanh ray thép `1.44 m`, ray điện thứ 3 (metro) hoặc giá treo điện (rail), hành lang bảo trì nâng cao bên hông (`+0.85 m`), đèn vách hầm.
3. **Tích hợp bề mặt, đường phố & va chạm**:
   - `city-streets.js`: nhận `tunnels: KT.stretches` để **xóa phần đường/vỉa hè/vạch kẻ trên mặt núi phía trên đoạn hầm chìm** (`[sPortalA, sPortalB]`), chỉ giữ đường dẫn nối vào tận cửa hầm!
   - `city.js` / `city-ground.js`: cung cấp `tunnelAt(x, z)`, cập nhật `surfaceAt` trên đường dẫn cửa hầm, và cung cấp `ground: "tunnel"` trong `director.js` cho nhân vật/xe chạy sâu bên trong lòng hầm.
   - `colliders`: tường đầu cửa hầm, tường cánh, tường vách hầm và trần hầm (`y0 = ceilingY`).
   - `city.tunnels`: danh sách điểm nhảy cho `world-view.js` ("Xem Thế Giới") và hàng `"Tunnels"` trên `city-view.mjs`.

---

## 3. W5 / W3 — Mở rộng thành phố

### 3.1 W3 City Kit Models mới (`channel/atlas/kit/models/`)
5 model chiến lược được xây dựng chuẩn `kit.mjs` v1/v2, `palette.json` slots, `>= 8 mm` separation (zero Z-fighting), 3 LODs, đa dạng phong cách theo `CITY_MIX`:
1. `yard_kit` (`prop`, pri 2): hàng rào (`picket`, `panel`, `chain_link`, `hedge`), nhà kho vườn (`shed`), mái che xe (`carport`), sân gạch (`patio`), hồ bơi (`pool`), thùng rác công nghiệp (`dumpster`), kiện hàng (`pallets`), bến bốc dỡ (`loading_bay`).
2. `apartment_block` (`building`, pri 1): chung cư 3–8 tầng cho `residential_dense` (5+ styles: brick walkup, modernist slab, courtyard U-wing, balcony terraced, timber loft; `CITY_MIX` 6 thành phố).
3. `warehouse_shed` (`large`, pri 1): nhà kho công nghiệp/cảng (khung thép tiền chế, mái tôn/sawtooth, cửa cuốn bốc hàng, bồn/ống thông gió, bến xe tải).
4. `parking_garage` (`building`, pri 1): nhà để xe nhiều tầng mở sàn cho khu `downtown` (cột, lan can từng tầng, ram dốc lên xuống, buồng vé, biển hiệu).
5. `metro_station_entrance` (`building`, pri 3): lối lên xuống ga tàu điện ngầm trên vỉa hè/quảng trường (mái kính/thép hoặc đá cổ điển, cầu thang chìm, cột đèn hiệu metro) — gắn trực tiếp với mạng lưới hầm metro W6.

### 3.2 W5 Block Generator & Layout Writer (`pipeline/atlas/blocks.mjs`, `blocks/*.mjs`, `city-layout.mjs`)
1. **`pipeline/atlas/blocks/industrial.mjs`** (mới): phủ kín `industrial` và `port` (vốn bị `blocks.mjs` bỏ qua `return null` ở Ironvale, Kestrel, Saltmere, Thornwood, Aldercrest):
   - `warehouse`, `factory_shed`, `truck_yard`, `workshop`, `container_yard`, `vacant_lot`.
   - Sắp xếp `warehouse_shed` (hoặc `@shed`), bãi xe tải, xếp container theo dãy có lối xe chạy, bến bốc dỡ, pallet, dumpster, hàng rào lưới thép `yard_kit`, cây bụi/cỏ dại ở `vacant_lot`.
2. **Nâng cấp `houses.mjs` & `inner.mjs`**: tích hợp `yard_kit` (hàng rào ranh giới lô đất, nhà kho vườn, carport, sân patio, hồ bơi, dumpster, pallet, bến bốc dỡ).
3. **Nâng cấp `city-layout.mjs`**:
   - Xuất `terrain.tunnels` từ `atlas.features`.
   - Hỗ trợ đầy đủ `industrial`, `port`, `apartment_block`, `warehouse_shed`, `parking_garage`, `big_box_store` trong `mixFor(lot)`.
4. **Mở rộng bộ layout chuẩn + `_w5.json`**: sinh và chạy W5 cho `IRV_industrial`, `SLT_harbor`, `ALD_corrin` (bổ sung cùng `ALD_river`, `BEL_downtown`, `BEL_oldharbor`, `KES_narrows`).
