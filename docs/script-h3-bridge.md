# Cầu nối Kịch bản ↔ H3 — đề xuất (bản nháp, chờ chủ kênh duyệt)

Ngày: 2026-12-10. Trạng thái: **ĐỀ XUẤT**, đang áp dụng dần. Đã quyết (chủ kênh 2026-12-10):
- **Đ1 thoại = dòng riêng** `NAME (cách nói, to X): "…"` — đã làm: parser, `pipeline/dialogue-voices.mjs`, luật cho người viết
  `docs/script-agent-dialogue-prompt.md`.
- **Hệ thống video được ghi lên Drive** (bỏ luật "Drive chỉ đọc") — gói sản xuất ở `03_Production_Pack/` trên Drive
  (folder id `1VbLgE8aBgCJQTcmLnGZ5A7HjJ8ay_vt8`; hiện có `00_PACK_README.md`, `Rule_Dialogue_Lines.md`, `ATLAS_BIBLE.md`,
  `Script_H3_Bridge_Proposal.md` — làm mới bằng cách tải bản mới lên; connector không sửa được nội dung file chủ kênh tạo).
- **S0 + Đ2 + Đ6** (chủ kênh "làm tiếp" 2026-12-10) — đã làm: ingest nhận `H3` (run.mjs mới chạy status / voice cho H3),
  `home_city` + `building_map[].site | new` + `needs` kiểm bằng `pipeline/lib/atlas-sites.mjs` (ingest + `tools/check.mjs` phòng viết),
  `pipeline/script-needs.mjs` tra cái đã có (atlas types, items.json, moves-roadmap); luật `docs/script-agent-places-needs-prompt.md`.
  Sau đó ("Việc nhỏ của Đ2 + Đ5"): `usage.json` featured khi ingest bản khoá H3, `pipeline/atlas/atlas-route.mjs` (đường thật trên
  mạng đường atlas + phố, km / giờ / tên đường), Đ5 (`[BEAT]`, `% SHOW`, kiểm tra `lib/continuity.mjs`, luật `docs/script-agent-continuity-prompt.md`).
  Đ3 + Đ4 phía kịch bản (2026-12-10): `building_map[].layout { zones, marks, doors }` trong frontmatter, `% STAGE` theo mốc, `props[].item`,
  `loadout` theo tay, `fortify` → `pipeline/lib/layout.mjs` → `episode.json → h3`; luật `docs/script-agent-layout-continuity-prompt.md`.
  **S3 trình biên dịch cảnh** (2026-12-10) — đã làm, đọc `episode.json → h3` (Đ3/Đ4 thật):
  `node pipeline/run.mjs compile | build | snapshot | render <H3 id>`, chi tiết + số đo ở "S3 — trạng thái" cuối file.
  Chưa làm: phần còn lại của Đ7, S4.

Nguồn đã đọc: Drive `00_README.md` (22/11), `Writing Rules v6` (v6.3), tracker tab Venues; repo
`docs/h3-architecture.md`, `docs/h3-slice-e046-p1.md`, `docs/world-atlas.md`, `channel/atlas/ATLAS_BIBLE.md`,
`pipeline/lib/script.mjs`, `voice/direction.json`, các `<ID>_layout.md` từ E035.

---

## 1. Hiện trạng: hai công đoạn nói chuyện qua người đọc lại

| Kịch bản đang cho | H3 cần | Ai lấp khoảng trống hôm nay |
| --- | --- | --- |
| Lời kể ngôi "you", câu thoại nằm lẫn trong câu kể (`"They're in custody!" the custody sergeant shouts.`) | Ai nói, nói câu nào, lúc nào → giọng, khẩu hình, máy quay đặt vào người nói | Viết tay `voice/direction.json`; H3 chưa có lip-sync (gap #17 slice E046) |
| `building_map` = tên + 1 câu tả; Situation Bar `PLACE` tự do | Một nơi cụ thể trong World Atlas (lot / landmark id), phòng, kích thước, cửa, cầu thang | Người dựng tự nghĩ ra ("Halvern" không có trong atlas) |
| `% STAGE` theo màn hình: LEFT / RIGHT / FAR / NEAR | Toạ độ thế giới (mét), mốc trong phòng; máy quay 3D đổi góc thì LEFT/RIGHT đổi nghĩa | Đọc `_layout.md` (không có code nào đọc file này) |
| Đạo cụ, động tác viết văn xuôi | Tên item trong `items.json`, tên clip động tác (moves-roadmap) | Đoán gần đúng (gap #4–#12: thay đạn, khiên, còng, cầu thang…) |
| Gia cố, cửa mở/đóng, xác nằm lại… nằm rải rác trong câu kể | Trạng thái của nơi chốn theo ngày | Người dựng tự theo dõi |
| Kịch bản cần nơi chốn / đồ vật mới | Biết TRƯỚC để làm model / atlas-fit trước khi dựng | Phát hiện giữa lúc dựng |

Hệ quả đo được: dựng H3 bằng tay tốn ≈ **5k token / giây phim** (slice E046) → một tập 45 phút ≈ 14M token.
Phần lớn số đó là *quyết định lại những điều người viết đã biết* (ai ở đâu, ai nói, đi từ đâu tới đâu).
Mỗi thông tin kịch bản ghi có cấu trúc là một việc H3 không phải đoán.

**Kết luận: đồng ý hoàn toàn — đây là đòn bẩy lớn nhất của H3.** Nguyên tắc đề xuất:

1. **Kịch bản vẫn là truyện**: người viết không bao giờ viết mét, giây hay tên camera. Chỉ thêm *ý đồ* bằng
   từ vựng chung (id nhân vật, id nơi chốn, mốc phòng, tên đạo cụ, kiểu cảnh).
2. **Một bộ từ vựng chung, sinh từ repo**: atlas, item, động tác, giọng → "Gói sản xuất" cho người viết.
3. **Hai chiều**: kịch bản → H3 (ý đồ), H3 → kịch bản (cái gì đã có sẵn, cái gì đắt). Cái kịch bản cần mà chưa
   có → danh sách `needs` được làm TRƯỚC khi dựng.
4. **Tương thích ngược**: mọi trường mới là tuỳ chọn; kịch bản v6 vẫn ingest được (H3 khi đó đoán như hôm nay).

---

## 2. Bảy đề xuất

### Đ1. Thoại có người nói (ưu tiên cao nhất)

Câu thoại tách thành dòng riêng, có id người nói, đọc bằng giọng nhân vật; câu kể giữ ngôi "you":

```
The sergeant slams the cage door behind the last prisoner.
SERGEANT (shouts): "They're in custody!"
LENA (quiet, to you): "Then why is the door still shaking?"
You put your shoulder to the bars.
```

- Frontmatter mỗi nhân vật có `id` + `voice: { sex, age, tone }` (vd `{ sex: F, age: 30, tone: "dry, calm" }`).
- Thêm `(to <id>)` khi cần biết nói với ai → máy quay tự chọn hai người / qua vai (OTS), nhân vật quay mặt đúng.
- Câu thoại ≤ 12 từ (đã có trong B2), bỏ "she said" (luật chủ kênh 28/11 đã yêu cầu).
- H3/pipeline nhận được: `direction.json` sinh tự động, khẩu hình theo đúng người nói, máy quay khung người nói,
  phụ đề Shorts biết ai nói. Đây là việc chủ kênh nêu ví dụ đầu tiên và tiết kiệm nhiều nhất.

### Đ2. Nơi chốn lấy từ World Atlas — viết trên bản đồ thật

- `building_map` mỗi mục thêm `site:` = id atlas (`BEL-HOS-012`, `ALD-dam`) hoặc `new: { type, city, near }`.
- Situation Bar `PLACE` khớp tên một mục `building_map` (ingest kiểm).
- Frontmatter `home_city:` (ví dụ Bellhaven — tập H3 đầu tiên đã định ở Bellhaven).
- Người viết đọc `ATLAS_BIBLE.md` (đã có, 705 dòng: thành phố, quận, đường, cầu, khoảng cách, thời gian đi bộ /
  xe / xe đạp, landmark theo nghề, venue → site). Bảng Venues V001–V109 của tracker đã map sang site
  (`atlas.json → venue_sites`), nên random picker vẫn dùng được, chỉ thêm cột `Atlas site`.
- Hồi 2 (Breakout) là hành trình: người viết vẽ tuyến A → B trên bản đồ, khoảng cách và số ngày đi hợp lý
  (công cụ mới `atlas-route.mjs A B --mode foot|car|bike` → km, giờ, cầu / sông phải qua, ảnh bản đồ tuyến).
- Khi khoá kịch bản: mọi site được dùng ghi vào `channel/atlas/usage.json` = `featured` → thành canon, tập sau
  gặp lại đúng nơi đó (thế giới liên tục giữa các tập, sequel tự nhiên).

### Đ3. Layout sheet thành dữ liệu + `% STAGE` theo mốc

`<ID>_layout.md` (có từ E035, đã rất tốt: kích thước, sự thật cố định, bảng camera A–Q) chuyển sang dạng máy
đọc được — vẫn markdown nhưng có một khối dữ liệu:

```
zones:  [ { id: lobby, state: held }, { id: cells, state: lost } ]
marks:  [ { id: cage_door, zone: cells }, { id: desk, zone: lobby }, { id: stairs_up, zone: lobby } ]
doors:  [ { id: front_shutter, kind: roller }, { id: cage_door, kind: bars } ]
```

- `% STAGE` viết theo mốc: `dead from front_shutter · you at desk (cover) · exit stairs_up · baton right hand`.
  LEFT/RIGHT vẫn chấp nhận (H2 cũ), nhưng mốc không đổi nghĩa khi máy quay 3D đổi góc.
- H3 dựng phòng từ khối này (prefab + mốc = điểm đứng / lối vào) thay vì người dựng tự đặt 60 prefab.
- Bảng camera A–Q không cần nữa với H3: máy quay lấy từ mốc + ý đồ cảnh (Đ5).
- **Đã làm (2026-12-10)**: khối nằm trong frontmatter, mỗi nơi một `layout:` dưới mục `building_map` của nó — không ở `<ID>_layout.md`,
  vì file kịch bản khoá là file duy nhất pipeline đọc, `% STAGE` được kiểm theo layout của nơi trong cùng lần parse, và một file thì
  không lệch nhau. Định dạng + ví dụ: `docs/script-agent-layout-continuity-prompt.md`.

### Đ4. Đạo cụ, động tác, trạng thái — sổ liên tục

- `props:` (đã có, hiện bị bỏ qua) → mỗi đạo cụ có `item:` = id trong `channel/atlas/kit/items.json`.
- `loadout` (v6.2, đã bắt buộc) → H3 đọc trực tiếp: ai cầm gì ngày nào, tay nào.
- Mới: `fortify:` danh sách `{ day, zone, what, broken_day? }` — rào chắn, bẫy, cửa hàn. A4 đã yêu cầu "gia cố
  được thử thách ở cảnh sau"; ghi thành dữ liệu thì H3 đặt đúng vật đó vào mọi cảnh từ ngày dựng tới ngày vỡ.
- Người viết dùng **danh mục động tác** (tiếng Anh thường: "kicks the door", "reloads", "drags him by the
  collar"…) sinh từ moves-roadmap: viết bằng động tác đã có thì rẻ; động tác chưa có thì vẫn viết, nhưng nó tự
  rơi vào `needs` (Đ6).

### Đ5. Ý đồ cảnh quay & tính liền mạch (viết cho máy quay, không viết máy quay)

Không thêm tên ống kính. Chỉ vài luật viết giúp phim liền mạch:

1. **Một cảnh = một dòng chảy ở một nơi** (luật "one place = one take" của H2 đưa lên tầng kịch bản): trong một
   Situation Bar, nhân vật không dịch chỗ nếu câu không nói; ai vào phải nói vào từ đâu (mốc / cửa), ai ra
   phải nói ra đâu.
2. **Câu chuyển cảnh**: giữa hai nơi khác nhau có một câu "đường đi" (đi qua đâu, bằng gì) hoặc một bước nhảy
   thời gian rõ ràng → H3 dựng bản đồ tuyến / cảnh xe chạy / card thời gian thay vì cắt cụt.
3. **Nhãn nhịp nhấn**: `[BEAT]` trên ≤ 15 % số câu (khoảnh khắc đáng slow-mo / cận cảnh / góc đặc biệt; chủ kênh
   12-09: góc điện ảnh chỉ ở nhịp nhấn). Câu không có nhãn → máy quay êm mặc định. `[WIDE]` giữ nguyên.
4. **Cảnh nói dài** (≥ 15–20 s chỉ nói): người viết đánh dấu một vật / bản đồ / sơ đồ đang được nói tới
   (`% SHOW · the canal map`) → motion graphic hoặc cảnh chèn (luật chủ kênh 28/11).
5. **Câu nhìn được**: mỗi câu kể một việc nhìn thấy được (đã có ở `[FIGHT]`, mở rộng cho cảnh thường).

### Đ6. `needs` — kịch bản đặt hàng cho H3 (chiều ngược lại)

Frontmatter mới, người viết tự điền khi dùng thứ chưa có trong Gói sản xuất:

```
needs:
  - { kind: place, what: "flooded underground car park", city: BEL, day: 33 }
  - { kind: item,  what: "riot shield with a cracked visor" }
  - { kind: move,  what: "two people carry a stretcher up a stair" }
```

- Ingest chuyển `needs` thành việc: `place` → `atlas-fit.mjs` (W9) + model; `item` → hàng chờ ITEM_BRIEF;
  `move` → moves-roadmap. Làm theo lô **trước** khi dựng (giống engine gap scan của H2, nhưng sớm hơn một bước:
  ngay lúc khoá kịch bản).
- Người viết thấy "giá" trước: Gói sản xuất đánh dấu cái gì đã có (rẻ) và cái gì sẽ thành việc mới (đắt) — không
  cấm, chỉ để chọn có ý thức.

### Đ7. Gói sản xuất (H3 → người viết) + kiểm tra kịch bản sớm

`node pipeline/script-pack.mjs` sinh một thư mục gọn cho người viết:

| File | Nội dung |
| --- | --- |
| `ATLAS_BIBLE.md` | đã có; thêm cột "đã dùng ở tập nào" từ `usage.json` |
| `CAST_REGISTRY.md` | nhân vật đã xuất hiện (sequel, cameo), màu / kiểu tóc đã dùng (luật chống lặp A5) |
| `PROPS.md` | item có sẵn, tên gọi thường |
| `MOVES.md` | động tác có sẵn, tiếng Anh thường, theo nhóm |
| `VOICES.md` | các giọng có sẵn (giới, tuổi, chất giọng) |

và `node pipeline/script-check.mjs <file.md>`: kiểm bản nháp (site không tồn tại, người nói chưa có giọng, mốc
`% STAGE` không có trong layout, đạo cụ ngoài danh mục mà không ghi `needs`, hành trình nhanh hơn tốc độ atlas,
gia cố biến mất không lý do). Chạy được TRƯỚC khi khoá → sửa ở chữ thay vì sửa ở hình.

---

## 3. Lộ trình đề xuất

| Bước | Việc | Kịch bản phải đổi? |
| --- | --- | --- |
| **S0** | Ingest nhận `production_method: H3`; map `building_map` → site qua tracker Venues; sinh nháp `direction.json` từ câu có ngoặc kép (đoán người nói) | Không |
| **S1** | Viết Writing Rules **v7-H3** (phụ lục của v6: Đ1 thoại, Đ2 site, Đ3 mốc, Đ4 props/fortify, Đ5 nhịp, Đ6 needs) + prompt cho script agent `docs/script-agent-h3-prompt.md`; ingest + `script-check` hiểu định dạng mới | Có, chỉ thêm |
| **S2** | `script-pack.mjs`, `atlas-route.mjs`, layout dạng dữ liệu, `usage.json` ghi khi khoá | Không |
| **S3** | Trình biên dịch cảnh: kịch bản v7 → khung `scene.json` (nơi, cast, thoại + thời gian theo giọng, vị trí theo mốc, máy quay theo nhịp) → người / agent chỉ còn dựng trận đánh và cao trào | Không |
| **S4** | Thử trên một tập (đề xuất: tập H3 đầu tiên ở Bellhaven), đo token / giây so với slice E046 (5k), chỉnh luật | — |

S3 là chỗ tiết kiệm lớn nhất, nhưng chỉ làm được khi S1 đã cho dữ liệu có cấu trúc — nên S1 đi trước.

---

## 4. Cần chủ kênh quyết

1. ~~Kiểu viết thoại~~ — **đã quyết 2026-12-10: dòng riêng.**
2. ~~Người viết làm việc ở đâu~~ — **đã quyết 2026-12-10: Claude Code, "phòng viết"** `F:/1a Cursor Project/SBP Script Room`
   (CLAUDE.md riêng, đọc repo video, `tools/check.mjs` dùng parser của ingest + đếm theo Writing Rules v6). Câu cũ:
   **Người viết làm việc ở đâu**: vẫn phiên Claude riêng trên Drive (Gói sản xuất được copy lên Drive) hay một
   phiên Claude Code trong repo này (đọc atlas, chạy `script-check` trực tiếp; file final vẫn khoá lên Drive)?
3. ~~Ghi lên Drive~~ — **đã quyết 2026-12-10: được ghi** (thư mục `03_Production_Pack/`, và mọi file / dữ liệu khác khi cần).
4. **Tập thử nghiệm** cho v7-H3.

---

## S3 — trạng thái (2026-12-10)

**Đã có.** `pipeline/h3/compile-scene.mjs` (+ `pipeline/h3/compile/{layout,set,lexicon}.mjs`), nối vào `run.mjs`: H3 chạy
`ingest → voice → compile → build → snapshot → render` (render: khoá GPU, ≤ 4 worker; các lệnh H2 không đổi). Mô tả đầy đủ:
`docs/h3-architecture.md` "Scene compiler". Mỗi Situation Bar = một stage (một nơi = một cảnh liền): set dựng từ layout (phòng,
mốc, cửa, đồ đạc, đèn theo giờ, gia cố theo ngày), cast rig D từ `look` + tay cầm theo ngày, vị trí theo `% STAGE` mốc, đi lại
theo động từ của câu, thoại (quay mặt người nghe, `talk`, `speech`), máy quay calm từ camera kit, accent chỉ trên `[BEAT]`,
cổng camera chạy ngay trong compiler. Phần tay: `todo` (fight có bản nháp súng / đòn để stage vẫn build, `% SHOW`) + `gaps.json`
(như Đ6 `needs`). Stage có `"hand": true` hoặc todo `done_by` không bao giờ bị biên dịch đè.

**Mẫu chứng minh.** Fixture `pipeline/fixtures/H3-E902_script_final.md` (E046 Part 1 cảnh 1–3 + phòng điều khiển, viết lại theo
định dạng H3: thoại, `[BEAT]`, `% SHOW`, `building_map[].layout`, `% STAGE` theo mốc, `props` / `loadout` / `fortify`) →
`episodes/H3-E902_s3_fixture/` (lần chạy đầu với bộ đọc tạm: `episodes/H3-E900_s3_fixture/`, có trận đánh s01 dựng tay + render):
4 nơi, 187.7 s; biên dịch ≈ 10 s CPU, **0 token**; 128.7 s (69 %) tự động, 59.0 s là 2 trận đánh (todo). Build + hyperframes check
qua, snapshot + render (`H3-E900_s3_fixture/renders/H3-E900_final.mp4`, 187.7 s, render 329 s = 1.75× với 4 worker GPU; bản render
trước lần sửa cuối "giữ cửa trong khung cutaway" — sửa đó đã build + snapshot lại, chưa render lại). Nhìn ảnh 3 vòng (agent h2-look) → sửa compiler sau mỗi vòng: sàn ngoài set,
ghế dưới người ngồi, ngồi sàn tránh đồ đạc, khoảng cách 0.8 m (cả ở đích đi bộ), xác chết không đi xuyên cửa đóng, cảnh rộng
ống kính rộng + góc cao, khung trận đánh theo vị trí lúc quay.

**Đo token** (hand work còn lại, so với slice E046 ≈ 5k token / s):

| | token | giây phim | token / s |
| --- | --- | --- | --- |
| Biên dịch (máy) | 0 | 128.7 (phần không đánh) | **0** |
| Trận đánh s01 dựng tay trên nháp (1 agent, 2 validate + 1 build + 1 snapshot, 8 phút) | 168.9k | 27.6 | **6.1k** |
| Một vòng nhìn ảnh (h2-look, ~13 khung) | 65–78k | 187.7 | 0.4k |
| **Ước cho mẫu** (2 trận × 6.1k/s + 1 vòng nhìn) | ≈ 430k | 187.7 | **≈ 2.3k (−54 %)** |
| Ước cho 1 tập 45 phút, ~20 % là đánh (540 s × 6.1k + ~15 vòng nhìn) | ≈ 4.3M | 2 700 | **≈ 1.6k (−68 %; thủ công ≈ 14M)** |

Trận đánh vẫn đắt như dựng tay (6.1k/s ≈ 5k/s): tiết kiệm đến từ phần không đánh (≈ 0). Bước tiếp theo để giảm tiếp: một
"fight generator" từ `% STAGE` + câu (nhịp chạy 160 %, khoảng cách, góc bắn) để agent chỉ còn chỉnh — v1 đã có (mục 4 dưới);
token / giây của trận đánh khi agent chỉ chỉnh trên bản sinh: chưa đo (đo ở pilot H3-E047).

**Compiler CHƯA làm được (pilot H3-E047 cần):**
1. **Kích thước / vị trí** — Đ3/Đ4 thật đã gộp và được đọc (`compile/layout.mjs`, 2026-12-10), nhưng kịch bản không ghi mét nên cỡ phòng,
   thứ tự phòng và chỗ đặt mốc / cửa là đoán (danh sách `ASSUME` trong báo cáo). Pilot cần: mặt bằng thật của site (atlas / City Kit) hoặc
   một "prefab layout" cho loại nơi thường gặp (đồn cảnh sát, bệnh viện…), để bộ đọc chỉ còn đặt mốc vào đó.
2. **Nội thất thật** — set là hộp đơn giản đặt các phòng thành một dãy; chưa dùng mặt bằng atlas / City Kit, chưa có ngoại cảnh
   (phố, mái nhà: places ngoài trời đang thành phòng 10 × 8 m + gap).
3. **Cửa** — cửa bản lề ở tường bất kỳ, cửa đôi mở / hé, cửa phòng giam mở ra ngoài: chưa có trạng thái mở trong prefab → xác chết
   chờ sau cửa trong bản nháp, agent đánh nhau mở cửa (agent s01 phải tự khoét tường + cửa).
4. **Trận đánh** — **fight generator v1 đã có** (2026-12-10, `pipeline/h3/compile/fight.mjs`, mô tả: `docs/h3-architecture.md`
   "Fight generator v1"): chia câu theo mệnh đề, xác lao tới ở 160 % (canh tới đúng lúc câu sau ra đòn, tới sớm thì vồ, không đứng chờ),
   bắn theo khoảng cách (~5 m, trong tầm, trước khi tới; sát mặt khi câu nói vậy), ngã theo `ballistics.js` (đầu / chân → bò / thân),
   đòn cận chiến = `attack` `meet` `auto`, tránh bắn qua đồng đội, camera theo người ra đòn + xác đang lao tới, ghi chú `todo.generated.notes`.
   Fixture H3-E902: s01 5 phát / 5 chết, s02 12 xác (9 phát + 4 đòn baton), fight-check sạch, pop ít hơn bản nháp cũ. Còn thiếu:
   lùi / né / đòn hụt cho ORDINARY, đòn mồi, lăn sấp trước khi bò (moves-roadmap.md); bố cục quá xa so với câu vẫn chỉ được ghi chú.
5. **Đám đông** > 12 thân (60 tù nhân → 12), **khiên** treo dẹt trên clip motion core (thiếu clip cầm khiên), **màn hình** tối
   (chưa có prefab màn hình sáng / động), lớp **`% SHOW`** (motion graphic / insert) chưa có trong H3, **gõ phím / quấn xích**
   chưa có clip, tai nghe (`headset`) chưa có trên rig.
6. **Miệng** — `speech` chưa có envelope: `pipeline/h3/speech.mjs` (phiên khác, chưa commit) — `run.mjs compile` tự chạy nó khi có.
7. **Âm thanh** — chỉ có lời dẫn; chưa foley / ambience / SFX cho H3; chưa có scorecard + thẻ hồ sơ kết H3.
8. **Nhịp đi lại** — câu ngắn mà quãng đường dài được báo gap nhưng chưa tự đổi sang chạy / bỏ bước; người đứng gần xác chết
   trước trận đánh (s01: 21.8 s trong 2 m) chưa bị bắt.
9. Cửa bản lề (`wood` / `steel` / `glass` → prefab `hinged_door`) chưa dùng: prefab có khung cố định theo một hướng tường — cần sửa engine trước.

