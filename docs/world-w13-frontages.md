# W13 · Mặt tiền Langwick × Linden

Ngày 13/12/2026. Mở `Mo The Gioi.bat` hoặc [trình xem chính](http://127.0.0.1:4324/) để theo bản mới nhất. W13 dùng `BEL_downtown_w13` trong nhóm Bellhaven downtown. Các liên kết dưới đây đi theo phiên bản mới. Thêm `&exact=1` và chỉ rõ `layout=BEL_downtown_w12` để xem lại W12.

[Greywater Bank](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=walk&cam=535,21.75,-378,542,23.70,-365&hour=11) · [Mill Street Coffee](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=walk&cam=574,21.18,-391,592,23.48,-404&hour=11) · [Bellhaven Tower](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=walk&cam=-101,24.5,48,-117,29.6,25&hour=11)

## Phạm vi

43 công trình có tổng cộng 191 khoang ở mặt chính. Mỗi khoang rộng 4–6 m. Có 11 công trình góc được xử lý cả mặt bên. Bellhaven Tower mở thêm hai mặt hướng ra quảng trường. Phạm vi gồm đoạn đại lộ và các nhánh Linden quanh nút, cả 14 tháp ở bốn lô W12, Bellhaven Tower và hai địa điểm dịch vụ tại 0650 và 0694. Giữ nguyên ranh lô, vị trí nhà, chiều cao, đường, hè và cây của [W12](world-w12-langwick.md).

| Công năng | Số nhà | Lùi cửa | Dấu hiệu nhận biết |
|---|---:|---:|---|
| Ngân hàng | 2 | 1,45 m | Trụ đá có rãnh, viền đồng, máy ATM và dải kính mờ |
| Cửa hàng, phòng khám, ăn uống | 15 | 0,7 m | Tủ kính, quầy, mái bạt, đèn treo, dấu hiệu riêng của phòng khám và hiệu cắt tóc |
| Văn phòng | 25 | 1,85 m | Cửa kính đôi, vách kính hai bên, mái đón treo và khoang kính tầng lửng ở các đế cao |
| Bellhaven Tower | 1 | 2,5 m | Cổng đá cao theo khối đế, nan đồng giật cấp và mái đón rộng |

Tên các địa điểm chính được giữ lại. Tám cửa hàng được đổi tên để tránh trùng biển trên cùng tuyến, bốn văn phòng được đặt tên. Danh sách ở `pipeline/atlas/w13/frontages.mjs`. Không thay đổi danh mục hay địa điểm đã khóa của Atlas V2.

## Cách dựng và kiểm tra

Trình dựng tạo B2 và W12 trong bộ nhớ rồi gắn thông số mặt tiền vào từng công trình được chọn. Trình nạp H3 dùng chính thông số đó để dựng cửa, điểm đứng cách kính 0,9 m, một khối va chạm ở sau cửa và hai khối hai bên sảnh. Số khối va chạm vì vậy lớn hơn số tòa nhà. Đếm công trình theo ID gốc hoặc điểm vào chính. Các mẫu kiến trúc gốc của City Kit giữ nguyên. Với công trình đã bị phá hủy trong cảnh thảm họa, H3 vẫn dùng mô hình hư hại gốc.

```powershell
node pipeline/atlas/downtown-build.mjs
node pipeline/atlas/blocks.mjs BEL_downtown_w13 --check
node --test --test-concurrency=1 pipeline/atlas/w11/pilot.test.mjs pipeline/atlas/w12/pilot.test.mjs pipeline/atlas/w13/frontages.test.mjs pipeline/h3/city-night-lod.test.mjs pipeline/h3/apocalypse-continuity.test.mjs pipeline/h3/apocalypse-traces.test.mjs
```

Kiểm tra cả ba mức chi tiết, vật liệu hợp lệ, giới hạn tam giác, tên cửa hàng, kích thước khoang, đường vào và va chạm. Mỗi lối vào được lấy mẫu cách 12,5 cm ở giữa và hai bên cách trục 40 cm, với bán kính 30 cm. Bộ chọn cửa loại các trục vướng cây, đồ đạc và mặt xe chạy. Kiểm tra H3 lấy cao độ điểm đứng từ bề mặt thực.

Đây là phần ngoại thất. Chưa dựng nội thất đi vào được, mô phỏng mở cửa hay thử cả tuyến bằng nhân vật W14. Tệp `pipeline/atlas/w12/build.mjs` vẫn dựng riêng mốc W12 khi cần đối chiếu.
