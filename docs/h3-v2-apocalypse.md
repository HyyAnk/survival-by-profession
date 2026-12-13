# H3 04 · Apocalypse V2

## Kế hoạch ngày 12-12-2026

Mục tiêu là đọc được thời gian đã qua ở cùng một địa điểm W01 trong khuôn hình 16:9. Dấu đi lại và tiếp xúc xuất hiện trước, giấy và vật liệu cũ dần, mảng ẩm và cây cỏ lan muộn hơn. Tính lại từ ngày truyện và định danh ổn định, độc lập với thứ tự dựng, camera và lịch sử trình phát.

### Phạm vi và phân công

| Người phụ trách | File được ghi | Trách nhiệm |
| --- | --- | --- |
| Subagent `interior_time` | `pipeline/h3/compile/dressing-age.mjs`, `pipeline/h3/compile/dressing-age.test.mjs` | Tách nhịp mòn theo phòng, dấu sử dụng tích lũy trên chi tiết có sẵn. Bảo toàn giao diện, màu chỉ định và sự kiện add/remove |
| Subagent `exterior_time` | `channel/h3/engine/city-weathering.js` | Vệt ẩm, bụi và mảng xanh bám chân tường theo vị trí thực, dùng vật liệu toon hiện có, không thêm hình học |
| Subagent `continuity` | `pipeline/h3/apocalypse-continuity.test.mjs` | Kiểm thử CPU độc lập qua hợp đồng công khai, quay lại địa điểm, tua, seed, nguồn sự kiện và bất biến bố trí ngoại cảnh |
| Phiên điều phối H3 04 | Tài liệu này, `channel/h3/engine/city-disaster.js`, điểm nối disaster tối thiểu trong `city.js`, `city-paint.js` và test riêng nếu cần | Chuẩn hóa công tắc, nối lớp vật liệu, phân bố cỏ theo vị trí, kiểm tra tích hợp, dựng và đọc ảnh |

### Phụ thuộc và ranh giới

- Đã đối chiếu AGENTS, CLAUDE phần H3, phản hồi chủ dự án, world-roadmap, world-disaster và h3-film-upgrade. Checkout dùng chung có 60 mục thay đổi khi bắt đầu. Giữ các sửa đổi Film v1 kể cả file chưa được Git theo dõi. Bản đối chiếu ban đầu nằm trong `scratchpad/h3-v2-apocalypse/baseline/`.
- S3 truyền ngày, seed địa điểm và zones vào dressStage. Giữ nguyên dressing.mjs, kho chi tiết gốc và các phòng dùng chung. Tệp .state.json và timeline hiện hành quyết định thay đổi do tác giả viết. Không suy diễn phá cửa, sập nhà, thay đổi xác sống hoặc chặn đường từ thời gian.
- createCity đã có lớp D1–D5 tự tạo hư hại và cụm vật thể theo ngày. So sánh V2 với v1 **cùng ngày và cùng cấu hình** để phát hiện mọi thay đổi va chạm. Tách rõ lớp cũ trong kiểm thử. Giữ nguyên damage, hotspots, clear, blackout và các mức do tác giả đặt. Chỉ chỉnh bề mặt và cỏ, không sửa atlas, tập gốc hay hệ thống ánh sáng.
- Dùng `aging: false` trong trạng thái phòng hoặc `--no-aging` khi biên dịch nội thất. Với thành phố, `world.city.disaster.aging: false` giữ đường hiển thị v1. Không có disaster hoặc Day 0 mặc định phải sạch.

### Mốc và tiêu chí nghiệm thu

1. Ghi nhận hiện trạng, lưu bản đối chiếu và chốt chủ sở hữu file trước khi sửa. Mọi dựng thử ở `scratchpad/h3-v2-apocalypse/`.
2. Triển khai độc lập ba nhánh công việc trên CPU. Các mẫu ở Day 0/1/3/7/15/30/60 không được đổi vị trí khi tăng tuổi. Kiểm tra cùng seed, khác seed, ngày sớm sau ngày muộn, đổi phòng rồi trở về, trạng thái cùng ngày, dữ liệu sai và tắt lớp.
3. Đọc lại từng điểm nối, kiểm tra biến thể shader và mặt nạ cỏ. Chạy node --check, node --test cho các module liên quan, kiểm tra diff. Kiểm tra kết quả cũ và mới trên cùng dữ liệu, không thêm colliders, không ghi vào kho gốc.
4. Validate và build stage H3 thật trong thư mục thử. Dùng pipeline/lib/gpu-guard.mjs cho từng lượt dùng GPU, làm nóng trước khi lấy ảnh. Xem cặp ảnh cùng thời điểm, kiểm tra tua lại, lỗi WebGL và kích thước 16:9. Ghi lại lệnh, kết quả và giới hạn bên dưới.

### Quay lại

Tắt từng lớp bằng các công tắc trên rồi biên dịch lại nội thất và dựng lại stage. Để rút mã, so sánh với baseline, chỉ gỡ các đoạn tích hợp của phiên này, khôi phục phần nội thất v1 và gỡ module mới khi không còn import. Không chép đè cả file dùng chung hoặc phục hồi toàn bộ checkout.

## Kết quả triển khai

Ba subagent đã hoàn tất theo phân công. Phiên điều phối bổ sung `channel/h3/engine/city-overgrowth.js` để giữ công thức cỏ tách khỏi mã dựng thành phố.

- **Nội thất**. Dấu giày, tay và thảm cửa tích lũy trước. Phòng có độ ẩm cao bắt đầu thấm sau ngày 2, phòng khô sau ngày 6. Giấy rời dưới sàn ố nhanh hơn giấy treo. Các mảnh tường trên cùng mặt phẳng dùng chung độ cũ. Không thêm vật thể, không dịch chuyển dấu trong kho. Giữ màu đã đặt, vết nứt, ký hiệu đếm ngày, biển thoát hiểm và các prefab tác giả thêm.
- **Ngoại cảnh**. Dùng tọa độ layout và chiều cao tương đối của đỉnh trên mô hình để vệt chảy và rêu bám chân công trình kể cả nền dốc. Tường, mái và ống khói dùng cùng shader ở ba mức chi tiết. Cỏ mọc thành cụm trên các điểm đủ điều kiện của mặt nạ vỉa hè và khe đường sẵn có. Seed cùng mã thành phố cố định tâm cụm. Mật độ v1 đạt trần ở ngày 40, độ phủ và chiều cao của V2 tiếp tục đổi đến ngày 60. Không thêm lượt dựng toàn màn hình. Nhóm vật liệu tường tách khỏi các vật thể trùng màu nên có thể tăng số lệnh vẽ, với một số thực 32 bit bổ sung trên mỗi đỉnh đủ điều kiện.
- **Sự kiện và điều khiển**. Timeline của tệp trạng thái địa điểm vẫn là nguồn cho add/remove theo ngày và thứ tự ghi. Để áp dụng thay đổi phòng cần biên dịch lại S3. Thành phố lấy ngày khi nạp stage. Tua trong một cảnh không làm thời gian truyện trôi thêm. Công tắc aging của nội thất và thành phố độc lập.

### Tách lớp v1

Các cụm xe, đổ vỡ, hỏa hoạn và vật cản sinh theo ngày đã có trong D2/D4. V2 không thay thuật toán hoặc gọi thêm bộ sinh này. Khi chỉ muốn hao mòn và cây cỏ, sử dụng cấu hình dưới đây trong `world.city.disaster` và chỉ giữ các hotspot thật sự được viết trong kịch bản. Đặt mật độ bằng 0 không xóa các hotspot chỉ định. D4 cho phép hotspot bỏ qua vùng clear, nên cần kiểm tra vị trí do tác giả đặt.

```json
{
  "world": "W01",
  "day": 60,
  "seed": 7,
  "aging": true,
  "density": { "traffic": 0, "debris": 0, "damage": 0, "bodies": 0 }
}
```

### Đo trên bản thử

Mọi đường dẫn thử dưới đây tính từ `scratchpad/h3-v2-apocalypse/`. Thử nghiệm dùng bản sao S3 H3-E902 đổi các thanh ngày thành Day 60. Hai lượt biên dịch dùng `node pipeline/h3/compile-scene.mjs scratchpad/h3-v2-apocalypse/fixture --out <v1 hoặc v2> --sets-local --no-plan --no-draft --scenes 4`. Trình biên dịch xuất bốn cảnh. Cả bốn kho chi tiết có SHA-256 giống nhau trước và sau. Hai bản phòng điều hành có cùng cast, scene và 30 prefab, chỉ khác màu và độ đậm khi so sánh dữ liệu. Đã tắt interiorDetail cho mẫu V2 để loại ảnh hưởng của phiên đang làm chi tiết bàn. Bản S3 còn 6 khoảng trống và 59 giây cảnh đánh nhau tạm của dữ liệu thử.

Mẫu phòng điều hành từ cùng kho v7, chưa lọc theo camera. Kết quả đảo thứ tự ngày giống hệt. Dữ liệu đầy đủ ở `trace-days.json`.

| Ngày | Độ đậm vết giày | Dấu tay | Vệt nước | Màu phủ giấy dưới sàn |
| --- | ---: | ---: | ---: | --- |
| 0 | 0,727 | 0,600 | 0,700 | #ffffff |
| 1 | 0,751 | 0,630 | 0,700 | #ffffff |
| 3 | 0,765 | 0,647 | 0,700 | #ffffff |
| 7 | 0,795 | 0,683 | 0,710 | #fefdfc |
| 15 | 0,828 | 0,724 | 0,743 | #f9f6f1 |
| 30 | 0,876 | 0,781 | 0,793 | #ede3d4 |
| 60 | 0,933 | 0,851 | 0,865 | #d3b893 |

### Kiểm thử và ảnh đối chiếu

- `node --check` trên cả 8 file JS/MJS của phiên và `git diff --check` trên các điểm nối đã qua. Không có lệnh formatter hay kiểm tra kiểu riêng trong package của pipeline. Lượt chạy cuối của nhóm kiểm thử dưới đây đạt 39/39, gồm 13 kiểm thử nội thất và liên tục. Xem `results.txt`.

```powershell
node --test pipeline/h3/compile/dressing-age.test.mjs pipeline/h3/apocalypse-continuity.test.mjs pipeline/h3/film-look.test.mjs pipeline/h3/character-material.test.mjs pipeline/h3/cutaway-extension.test.mjs pipeline/h3/compile/interior-detail.test.mjs
```

- Đã so sánh ngày tăng, đảo thứ tự, ghé phòng khác rồi trở lại, cùng và khác seed, ghi đè cùng ngày, xóa sự kiện, màu và dấu do tác giả đặt, dữ liệu sai và công tắc tắt. Mô hình shopfront_walkup giữ nguyên neo, va chạm và số tam giác ở ba mức chi tiết trong cả 7 ngày khi tắt mật độ D2/D4. Khi bật bộ sinh v1, kết quả bố trí cùng ngày và seed giống hệt giữa hai chế độ aging, kể cả checkpoint chỉ định.
- Biên dịch lần ba với `--no-aging` vào `off/` bỏ lớp hao mòn trong cả 4 báo cáo, giữ hình học phòng điều hành. `node pipeline/h3/validate.mjs <stage>` đạt ở phố và cả 4 stage S3. Nhật ký `s0*-validate.log` ghi 51 cảnh báo của các cảnh S3, gồm 26 CAM_CUT, 13 CAM_BLOCKED, 10 CAM_RHYTHM, 1 CAM_AXIS và 1 SPEAKER_BACK. Không chỉnh camera hay diễn xuất của cảnh gốc.
- **Bellhaven**. Dùng bản sao _h3_disaster_test với 3 góc quay trên cùng một phố, trời nhiều mây, ánh sáng cố định, mật độ D2/D4 bằng 0, tắt FX và không đặt hotspot. Đã tắt far cho các bản thử để tránh tạo lại dữ liệu atlas. Dùng bóng địa hình có sẵn. Dựng lại qua `buildH3Episode` của `pipeline/h3/build.mjs`, qua HyperFrames 0.9.28 check. Đã kiểm tra lại SHA-256 của cả năm file engine trong bản dựng.
- Dùng `acquireGpu` của `pipeline/lib/gpu-guard.mjs` và Chrome headless qua Playwright trên RTX 3050/ANGLE. Chờ buildReady, làm nóng ở 0,05 giây, đọc canvas 1920 × 1080. Mỗi lượt chỉ thay world của bản thử. Không ghép lớp chữ giao diện hay âm thanh. Đã xem [tuần đầu](../scratchpad/h3-v2-apocalypse/first-week.png), [các mốc đến ngày 60](../scratchpad/h3-v2-apocalypse/days-0-60.png) và [phố v1/V2](../scratchpad/h3-v2-apocalypse/street-AB.png). Ở 10 giây, mảng xanh trên tường bên phải ban đầu có mép quá đều. Đã tách thành cụm nhỏ có khoảng hở và tô đậm gốc cỏ, sau đó dựng và kiểm tra lại.
- Tại 2 giây, mức lệch tuyệt đối trung bình RGB so với Day 0 lần lượt là 0 / 0,70 / 1,09 / 1,72 / 2,46 / 3,70 / 5,14 trên thang 255. Đây là thay đổi tổng hợp của cả lớp cũ và mới. So riêng V2 với v1 cùng Day 60, mức lệch là 2,37 tại 2 giây, 2,09 tại 6 giây và 2,73 tại 10 giây. Tua 2 → 6 → 10 → 2 giây khớp từng điểm ảnh ở cả hai bản. Xem `street-delta.json` và `frames/`.
- **Phòng điều hành** đã qua HyperFrames 0.9.28 check, 43,765 giây. Cùng nền mất điện Day 60, tắt lớp V2 ngoài phố để chỉ xét nội thất. Tua 30 → 8 → 17,5 → 30 giây khớp từng điểm ảnh ở cả v1, V2 và `--no-aging`. Ở [17,5 giây](../scratchpad/h3-v2-apocalypse/control-AB.png) bảng trực ngả vàng còn bản đồ giữ nguyên. Chênh RGB trung bình toàn ảnh giữa v1 và V2 là 0,85/255, riêng vùng bảng trực là 2,38/255. Ở 30 giây, nhân vật chiếm phần lớn khuôn hình nên chênh lệch chỉ 0,22/255. Xem `control-delta.json`. Khi đóng trang sau khi lấy ảnh, máy chủ thử cục bộ ghi nhận kết nối bị ngắt trong lúc truyền tệp. Cả ba lượt đã trả đủ ảnh, không có lỗi trình duyệt hoặc WebGL.

### Giới hạn

Thay đổi tuần đầu và trong phòng tối khá nhẹ. Cỏ mọc theo mặt nạ có sẵn ở chế độ painted, các khối xa thay thế tòa nhà không có chi tiết rêu. Phòng thiếu dấu đi lại trong kho gốc không tự có thêm dấu. Chưa đo tốc độ dựng cả tập hay kiểm tra các thành phố còn lại trên GPU. Bộ sinh D2/D4 cũ vẫn có thể đổi vị trí vật thể giữa các ngày nếu bật. Những ảnh trên chỉ dùng để xét lớp bề mặt trong hai cảnh thử.

## V2.1 · Kế hoạch dấu vết thảm họa

Mục tiêu là nhận ra những gì đã xảy ra tại từng địa điểm ngay ở tầm trung, đồng thời duy trì hình ảnh 16:9 và quy tắc không máu của kênh. Dùng bụi than, bùn khô đen nâu và vệt cọ xát. Không thay Atlas, tập gốc, hình học hay bộ sinh va chạm. Mọi bản thử ở `scratchpad/h3-v2-apocalypse/v21/`.

| Mốc | Người phụ trách | Việc thực hiện và điều kiện đạt |
| --- | --- | --- |
| 1 | Điều phối | Đọc lại các điểm nối hiện hành. Lưu bản đối chiếu. Phân biệt bụi tự nhiên với kính vỡ và cháy cần chứng cứ. Chuẩn hóa công tắc và sự kiện theo ngày trong city-disaster.js và module trạng thái mới |
| 2A | exterior_time | city-trace-glass.js vẽ kính bám bụi, rạn phân nhánh, vỡ từng phần và ô tối còn mảnh ở mép. Giữ hướng vết nứt khi chuyển mức |
| 2B | interior_time | city-trace-marks.js vẽ dấu bàn tay than có ngón, vệt trượt, bùn loang và muội cháy dựng đứng bằng nền trong suốt. Không tự gắn sự kiện cho địa điểm |
| 2C | continuity | city-trace-road.js và test riêng. Phủ vệt lốp, dầu, bụi trên nhựa đường theo tọa độ layout, tránh vạch kẻ, nước và lớp lát vỉa hè. Không thêm lưới |
| 3 | Điều phối | Nối tối thiểu ở city.js. Gắn hình vào mặt kính, tường bằng tọa độ từng mặt trong nhóm vật liệu sẵn có. Kế thừa sự kiện burn/looting và mức damage, hỗ trợ mốc thời gian do tác giả ghi theo lô và loại nhà. Giữ màu, ánh sáng và lớp rêu v2. Tránh lặp dày đặc |
| 4 | Điều phối | Kiểm thử công tắc, cùng và khác seed, thứ tự ngày, sửa chữa, trạng thái lỗi, vùng trống, đổi góc, neo, va chạm và ba mức chi tiết. Chạy lại nhóm kiểm thử V2, validate, build và xem ảnh có khóa GPU. Đối chiếu cùng camera, tua A → B → A, ghi kết quả thực tế |

Kính và cháy chỉ xuất hiện theo hư hại có sẵn hoặc sự kiện tác giả. Không dùng tuổi cảnh để tự làm vỡ thêm kính. Dấu tay, bụi và đường bẩn biến đổi theo vị trí và ngày. Day 0 sạch. Tắt riêng bằng `world.city.disaster.traces: false` để quay về V2, hoặc `aging: false` để tắt cả hai. Khi cần rút mã, so sánh bản sao đầu phiên, bỏ riêng các điểm nối và module V2.1, giữ toàn bộ sửa đổi khác.

## V2.1 · Kết quả triển khai ngày 12-12-2026

Ba subagent đã giao các module kính, dấu bám và đường phố theo phân công. Phần điều phối bổ sung `city-trace-state.js` để đọc sự kiện, `city-trace-facade.js` để chọn mặt nhận dấu và `city-trace-material.js` để ghép hình vào vật liệu toon. Hai điểm tích hợp là `city-disaster.js` và `city.js`. Không sửa dữ liệu Atlas, tập gốc, ánh sáng hay hình học của City Kit.

- Bụi, bùn nâu đen, dấu tay than có vệt trượt và độ bẩn mặt đường phụ thuộc vị trí, seed và tuổi cảnh. Giữ quy tắc không máu của kênh. Dấu tay chọn tường cạnh cửa hoặc ô kính bên cạnh. Sau lần đọc ảnh đầu đã bỏ dấu tay lặp ngang hàng và tách muội khỏi bùn để hai vết cùng tồn tại.
- Mức hư hại hiện có từ 1 hoặc vùng `looting` cho phép rạn kính. Từ mức 2 cho phép vỡ một phần và muội. Vùng `burn` thêm muội. Sự kiện cụ thể ưu tiên hơn các suy luận này. V2.1 không sinh thêm hư hại kết cấu. D2/D4 cũ vẫn chạy theo cấu hình riêng.
- Tái dùng mặt đường, tường và kính. Bảng ảnh 2048 × 2048 chứa 16 ô dùng chung, tạo khi cần. Trên mặt tiền, mỗi lớp cần bốn số thực 32 bit cho một đỉnh của nhóm vật liệu tương ứng. Trên nhựa đường dùng thêm một số thực cho khoảng cách ngang đến làn xe. Màu kính phát sáng ban đêm được giảm theo độ che phủ của mảnh vỡ.

### Cấu hình mẫu

Đặt đoạn dưới tại `world.city.disaster`. Mẫu đầy đủ ở [world.json của cảnh thử](../scratchpad/h3-v2-apocalypse/v21/street/world.json). Lịch này chỉ dùng minh họa, không ghi vào tập phim. Phải dùng cả `lot` lẫn `buildingSeed` từ `place[].p.seed` vì nhiều cửa hàng cùng mẫu có thể nằm trong một lô.

```json
{
  "world": "W01",
  "day": 30,
  "seed": 7,
  "traces": true,
  "density": { "damage": 0, "traffic": 0, "debris": 0, "bodies": 0 },
  "surfaceEvents": [
    { "day": 1, "lot": "BEL-FIN-0523", "buildingSeed": 5834, "glass": "cracked", "marks": true },
    { "day": 3, "lot": "BEL-FIN-0523", "buildingSeed": 5834, "glass": "partial" },
    { "day": 7, "lot": "BEL-FIN-0523", "buildingSeed": 5834, "scorch": true },
    { "day": 30, "lot": "BEL-FIN-0523", "buildingSeed": 5834, "glass": "shattered" },
    { "day": 60, "lot": "BEL-FIN-0523", "buildingSeed": 5834, "glass": "intact", "marks": false, "scorch": false }
  ]
}
```

Nạp lại cảnh sau khi đổi ngày. Xử lý sự kiện đến ngày hiện tại theo thứ tự thời gian, cùng ngày theo thứ tự ghi. Trường bỏ trống kế thừa giá trị gần nhất. `marks` điều khiển cả dấu tay và bùn, `scorch` điều khiển muội. `intact` chỉ gỡ lớp kính vỡ V2.1, vẫn còn bụi tự nhiên và không khôi phục ô kính đã biến mất trong D2. Ngày 60 trong ví dụ minh họa việc sửa chữa do tác giả đặt. Nếu không có sự kiện này, vết vỡ sẽ còn nguyên.

### Kiểm chứng

- [48/48 kiểm thử đạt](../scratchpad/h3-v2-apocalypse/v21/results.txt) với Node. Có kiểm tra hai cửa hàng cùng lô, sự kiện ngược ngày, cùng ngày, sửa chữa, seed, ngày 0, tắt lớp, điểm nóng lệch gốc tọa độ, bỏ qua khu vực trống, va chạm, neo và số tam giác ở ba mức chi tiết. Kiểm tra cú pháp và `git diff --check` đạt. SHA-256 của 11 file engine trong bản dựng trùng bản nguồn.

```powershell
node --test pipeline/h3/compile/dressing-age.test.mjs pipeline/h3/apocalypse-continuity.test.mjs pipeline/h3/apocalypse-traces.test.mjs pipeline/h3/apocalypse-road.test.mjs pipeline/h3/film-look.test.mjs pipeline/h3/character-material.test.mjs pipeline/h3/cutaway-extension.test.mjs pipeline/h3/compile/interior-detail.test.mjs
node pipeline/h3/validate.mjs scratchpad/h3-v2-apocalypse/v21/street
```

- Cảnh thử 12 giây, 4 góc máy, một nhân vật. Validate và `buildH3Episode` qua HyperFrames 0.9.28 check. Dùng khóa `acquireGpu`, Chrome headless, RTX 3050/ANGLE, canvas 1920 × 1080. Chụp ở 2, 4, 7, 10 giây rồi quay lại 2 giây. Bộ mẫu theo ngày chụp 2 → 4 → 2 giây. Lần đầu chạy thêm cảnh tự động, chương trình chụp ảnh xóa khóa sự kiện hai lần. Đã sửa chương trình thử và chạy lại cả cảnh tự động lẫn ban đêm. [Cả 10 trường hợp](../scratchpad/h3-v2-apocalypse/v21/verification.json) khớp từng điểm ảnh khi tua lại, không có lỗi WebGL trong các lượt hoàn tất.
- Đã xem [tuần đầu](../scratchpad/h3-v2-apocalypse/v21/first-week.png), [ngày 7–60](../scratchpad/h3-v2-apocalypse/v21/later-days.png), [mặt tiền trước và sau](../scratchpad/h3-v2-apocalypse/v21/surface-AB.png), [vệt đường](../scratchpad/h3-v2-apocalypse/v21/road-AB.png) và [tự động so với sự kiện, cảnh đêm](../scratchpad/h3-v2-apocalypse/v21/auto-night.png). Mức chênh RGB trung bình giữa V2 và V2.1 ở 2, 4, 7 và 10 giây lần lượt là 7,33 / 12,86 / 1,54 / 0,46 trên thang 255. Dấu tay đọc rõ nhất ở cận cảnh, vệt đường nhẹ hơn kính và muội.

### Giới hạn V2.1

Lớp mới áp dụng cho mặt tiền City Kit ở mức gần và trung, kính hộp chữ nhật thẳng đứng phía trước tầng thấp và tường đủ rộng. Vùng tối mô phỏng kính vỡ, không mở lối mới. Mảnh dưới đất chỉ phủ lên vỉa hè của tối đa sáu shopfront_walkup gần gốc cảnh trong 95 m và bỏ qua cửa hàng có D2 tạo hư hại tự động. Cháy trên đường lấy tối đa sáu vùng burn đầu tiên. Phòng dựng riêng tiếp tục dùng V2 và timeline nội thất hiện có. Chưa đo chi phí GPU trên cả tập hay xác nhận hình ảnh ở mọi thành phố.
