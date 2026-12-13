# Đề xuất World Atlas V3 · Từ giao lộ Bellhaven đến sáu thành phố

Ngày 13/12/2026 · Bản đề xuất để duyệt. W11–W15 là tên các chặng dự kiến. [Roadmap hiện hành](world-roadmap.md) và Atlas V2 vẫn giữ nguyên. Thử trong nhánh hoặc worktree riêng theo phân công hiện hành. Chỉ phiên phụ trách Atlas mới phát hành phiên bản được duyệt.

## Quyết định đầu tiên

Chọn mặt cắt cho Langwick Boulevard và Linden Avenue trước khi thay đổi toàn bộ mạng đường. Giữ tim đường trong thử nghiệm đầu, dựng đủ bốn góc phố và một đoạn rẽ vào đường nhỏ. So sánh cả góc người đi bộ lẫn góc bám xe gần với video `ref & docs/references video 4 city/r1.mp4`. Các kích thước dưới đây là phương án thiết kế H3, không phải số đo từ clip.

| Phương án | Langwick | Linden | Mục đích |
|---|---|---|---|
| A · V2 | 22 m, 4 làn | 22 m, 4 làn | Mốc đối chiếu, lòng đường 13 m, hè mỗi bên 4,5 m |
| B · Ưu tiên thử | 32 m, 6 làn | 26 m, 4 làn | Langwick có 20 m xe chạy liền và hai hè 6 m. Linden có 14 m xe chạy và hai hè 6 m |
| C · Đại lộ có dải giữa | 36 m, 6 làn | Như B | Giữ nguyên phần xe chạy và hè của B, thêm dải giữa 4 m có khoảng mở tại nút |

Phương án B cần thêm 5 m mỗi bên Langwick và 2 m mỗi bên Linden nếu giữ tim. C cần thêm 7 m mỗi bên Langwick. Tính lại ranh lô và dựng lại nhà trước khi render. Không lấy diện tích bằng cách cắt vỉa hè. Chỉ thử 8 làn, tổng rộng khoảng 42–50 m, trên trục có đủ đất và vai trò kết nối rõ ràng sau khi duyệt B/C.

## Mốc 0 · Khóa đối chứng và bảo toàn địa điểm

- Lưu phiên bản mã, đầu vào, seed, khung tọa độ, giờ, thời tiết, FOV, kích thước ảnh và thời gian khung hình. Dành một tên riêng cho từng bản thử. Không ghi đè `BEL_downtown_w5` hoặc `versions/v2`.
- Hai trục V2 là `BEL-S123` và `BEL-S58`. Tâm giao gần (569, −386) m trong layout downtown hiện tại. Dựng tối thiểu 200 m theo Langwick và đủ sâu theo Linden để qua ngã tư. Phạm vi tính toán gồm trọn các lô chịu ảnh hưởng và hai đầu nối tới nút kế tiếp.
- Theo dõi bốn lô góc V2 `BEL-FIN-0437`, `0441`, `0450`, `0451`. Lô 0450 có `filler.kind = bank` nhưng layout hiện ghi `what = true`. Kiểm tra cả các lô 0650 và 0694 có cùng biểu hiện. Bellhaven Tower ở `BEL-FIN-0605` là điểm kiểm tra khác, ngoài giao lộ mẫu.
- Đối chiếu [quy tắc Atlas](world-atlas.md) với `usage.json` mỗi lần chạy. H3-E903 đang khóa `BEL-police`, `BEL-park`, `BEL-busdepot`, `BEL-ferry`. Giữ ID, tên, vị trí, công năng và hình dạng. Kiểm tra toàn bộ 109 ánh xạ trong `venue_sites` và các địa điểm được thêm sau mốc này.
- Đường kiểm tra V2 qua `atlas-route.mjs` lần lượt dài 6,84 km từ đồn cảnh sát đến công viên, 11,77 km từ công viên đến bến xe và 16,14 km từ bến xe đến bến phà. Đây là ba cặp kiểm tra kết nối, không quy định thứ tự cảnh phim. Báo chênh lệch, điều tra thay đổi lớn và chặn phát hành khi mất đường.

**Đầu ra** — Bản đồ các lô chịu ảnh hưởng, danh sách địa điểm cần bảo toàn, ảnh A và kết quả kiểm tra V2. Lệnh `node pipeline/atlas/blocks.mjs BEL_downtown_w5 --check` hiện báo một khối đế ở 0605 vừa vượt ranh vừa lấn đường. Không có cặp công trình chồng nhau trong báo cáo này.

## W11 · Mạng đường và giao lộ

1. **W11a · Dữ liệu.** Giữ phân loại chức năng `arterial`. Thêm mặt cắt theo tuyến hoặc đoạn, gồm số làn mỗi hướng, bề rộng làn, hè hai bên, dải giữa, phần phụ và cách chuyển tiếp. Tính tổng bề rộng từ các phần. Một nguồn dữ liệu dùng cho [chia lô](../pipeline/atlas/streets.mjs), [xuất layout](../pipeline/atlas/city-layout.mjs) và [dựng phố](../channel/h3/engine/city-streets.js). Layout V2 thiếu trường mới vẫn dựng như cũ.
2. **W11b · Đường thử riêng.** `streets-city.mjs --plan=… --tag=…` đã hỗ trợ xuất thử vào `build/trial`. `city-layout.mjs` hiện ưu tiên dữ liệu đóng băng. Bổ sung cách chọn rõ nguồn thử và thư mục đích trước khi tích hợp 3D. Kiểm tra phiên bản đầu vào cho W5, cảnh xa, tuyến đường và bản dựng tập. Báo lỗi nếu thiếu dữ liệu thử để tránh ghép lẫn V2 với V3.
3. **W11c · Hình học.** Tạo lại đa giác đường, hè, đảo và khoảng mở. Sinh vạch theo số làn thực, vạch dừng, lối sang đường và đèn theo mép đường mới. Khi đổi mặt cắt, xử lý vuốt nối, lối vào cầu và hầm, va chạm, cao độ và vùng đi bộ. Cập nhật khóa bộ nhớ đệm cho mọi thuộc tính thay đổi hình học, kể cả khi tổng bề rộng giữ nguyên.

**Duyệt 1** — So A/B/C với cùng vật liệu, ánh sáng và camera. Bản đồ nhìn từ trên cho thấy đủ làn, hè liên tục và lối qua đảo. Đi qua cả bốn nhánh không vướng cột hoặc mép đường. Hai lần tạo cùng đầu vào cho cùng hình học. V2 vẫn mở được. Chốt mặt cắt trước khi làm mặt tiền chi tiết.

## W12 · Ô phố, cao độ công trình và landmark

- Chia lại các lô từ ranh đường mới. Nếu chạm địa điểm đã khóa, chọn mặt cắt hẹp hơn hoặc dịch tuyến trong vùng có thể thay đổi. Ghi bảng đối chiếu ID cũ và mới cho các lô có thay đổi.
- Sửa cách chọn công năng để cờ `service: true` không thay thế loại dịch vụ. Giữ ngân hàng tại góc 0450. Phối hợp khối nhà trung tầng, chân tháp và khoảng lùi theo cả dãy. Đặt tháp theo cụm và giữ khoảng mở ở quảng trường.
- Ở 0605, kiểm tra đa giác đế, tìm vị trí thân tháp trong vùng thực sự đủ rộng và xác minh cả đế lẫn thân nằm trong lô. Chỉ tính landmark thành công khi đã có thân tháp. Nếu không đặt được, báo lỗi kèm ID và bản đồ vị trí. Không để loader cắt mất phần sai rồi coi như đạt.

**Duyệt 2** — Trong phạm vi mẫu và 0605, không có nhà chồng nhau, vượt lô hay lấn đường. Không mất công năng hoặc landmark. Không còn khối tạm trống mặt đứng trên tuyến quay. So số công trình trước và sau khi loader lọc để phát hiện trường hợp bị bỏ âm thầm.

## W13–W15 · Hình ảnh ở tầm người

| Chặng | Việc làm trước | Bằng chứng để duyệt |
|---|---|---|
| W13 · Kiến trúc | Chia chân tháp thành khoang 4–6 m, làm sảnh lùi, cửa kính, mái che và hai mặt tiền ở góc. Đồng bộ công năng, tên và hình dáng cửa hàng | Che chữ vẫn nhận ra cửa vào ngân hàng, cửa hàng và sảnh văn phòng. Lối vào khớp điểm neo nhân vật, không bị cây hoặc vật dụng chắn |
| W14 · Không gian phố | Phân vùng lối đi, cây, đèn, ghế, điểm đón xe và biển hướng dẫn. Phân biệt đại lộ với phố phụ. Chạy thử bằng nhân vật H3 | Đi bộ qua góc phố, sang đường và rẽ vào phố phụ. Không xuyên vật thể, nhảy cao độ hoặc mất dấu lối vào khi đổi mức chi tiết |
| W15 · Vật liệu và ánh sáng | Giữ đá sáng và kính xanh của Bellhaven. Thử gạch ấm, chiều sâu kính, bóng tiếp xúc và ánh hắt từ sảnh. So bật/tắt phản chiếu vũng nước có sẵn trong `sky.js` | Ảnh ngày, hoàng hôn, đêm mưa và mất điện. Nhân vật rõ trên nền phố, mặt đường ướt có vùng phản sáng hợp lý, không còn ánh hắt từ nguồn đã tắt |

**Duyệt 3** — Xem một lượt liên tục từ phố nhỏ ra đại lộ rồi qua giao lộ, một góc bám xe, một góc từ trên cao và một cảnh H3 đã build. So cùng máy và cấu hình bằng `world-shot.mjs` qua `gpu-guard.mjs`. Đề xuất điều tra nếu p90 thời gian khung hình tăng quá 15% so với A trong cùng điều kiện. Đo riêng thời gian render cảnh phim. Tắt riêng hiệu ứng tốn chi phí nếu chưa đạt.

## Mở rộng và phát hành

1. **Bellhaven toàn khu** — Lập bản đồ phân cấp theo trục nối ga, khu tài chính, cầu, bến và trung tâm quận. Kiểm tra liên tục từ downtown sang Old Harbor. So bản đồ, hình phố, cảnh xa và các tuyến kiểm tra. Không mở rộng đồng loạt 170 tuyến arterial.
2. **Thử địa hình khác** — Ironvale cho đường công nghiệp và nút giao, Kestrel cho địa hình hẹp và cầu. Sau đó Aldercrest, Saltmere và Thornwood với mặt cắt riêng theo quận. Đánh giá từng thành phố trên các layout W5 hiện có, bổ sung góc khó nơi cần thiết.
3. **Chạy song song hai phiên bản** — Tạo V3 dạng draft trong môi trường riêng. Kiểm tra ID, địa điểm, tuyến đi, lô, cầu/hầm, cảnh xa, bóng địa hình, điểm neo và các tập đã dùng V2. Dựng lại một cảnh V2 từ đúng tài nguyên V2, so với đối chứng. Chỉ sau khi chủ dự án duyệt mới cập nhật changelog và đóng băng V3 theo quy trình Atlas.
4. **Quay lại** — Giữ nguyên bộ V2 gồm layout, mô hình, cấu hình dựng, tài nguyên đã tạo và phiên bản mã tương ứng. Nếu phát hiện lỗi, chọn lại bộ V2 cho cảnh bị ảnh hưởng. Sửa trong bản nháp kế tiếp, không sửa trực tiếp dữ liệu đã đóng băng.

**Mốc giao đầu tiên** — Một bản đồ trước/sau, ba góc trùng camera cho mỗi phương án A/B/C, một lượt đi qua nút, bảng thay đổi lô và thời gian khung hình. Chỉ cần quyết định chọn B, C hoặc điều chỉnh tỷ lệ ở bước này. Việc đổi mặc định toàn vùng được xét sau khi có kết quả sáu thành phố.
