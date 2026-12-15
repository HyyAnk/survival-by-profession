# Đợt 18 · Đạo cụ theo kịch bản

## Chạy thử H3-E047

Dùng bản thu và nguồn E047 đã khóa. Chọn một tên thư mục mới cho mỗi lượt kiểm tra. Bỏ `--scenes` để kiểm tra toàn tập.

```powershell
node pipeline/h3/film-props/check.mjs stopwatch
node pipeline/h3/film-props/check.mjs megaphone
node pipeline/h3/compile-scene.mjs H3-E047 --film-sets --film-props --sets-local --stages-only --scenes 4,5,7,31,32,33,38,45,46,49,50,52 --out episodes/H3-E047_riot_police_officer_zombie/reviews/prop-review
node --test pipeline/h3/film-props/film-props.test.mjs
```

Kiểm tra mẫu dùng bộ kiểm định Atlas trên bản sao tại `episodes/_prop_<id>`. Xem ảnh ở `channel/atlas/kit/preview/<id>.png` bên trong bản sao. Giữ quy trình một người phụ trách từng mẫu theo [quy định Atlas](item-models.md). Chỉ chủ thư viện duyệt và nhập mẫu vào danh mục chung.

## Dữ liệu và kiểm tra

- Kế hoạch E047 kế thừa khóa nguồn của Đợt 17. Khi đổi kịch bản cần đối chiếu lại địa điểm, mã câu, thời gian và người giữ trước khi cập nhật kế hoạch.
- `compile_report.json` ghi mã và SHA-256 của từng mẫu trong `filmProps`. Mỗi cảnh dùng `compiled.filmProps` và `items` để lưu vật thể, biến thể, câu liên quan, người giữ và động tác. Khi mẫu thay đổi, biên dịch lại trước khi đóng gói. Bộ dựng kiểm tra trùng tên, mã mẫu, biến thể, trạng thái và phiên bản trước khi đưa mẫu vào bộ tài sản cục bộ.
- `production-design.json` giữ `available` và `missingAssets` theo Atlas. `assets[].localReview` ghi riêng bằng chứng của bản thử. Nhánh sản xuất thông thường vẫn kiểm tra thiếu model như trước.
- Đồng hồ chuyển từ tay Nell sang cổ tay trái Evan. LCD theo thời gian dựng, gồm điểm nhảy thời gian ở S46. Khi không có số đếm đáng tin cậy, màn hình dùng dấu gạch hoặc chỉ báo RUN. Dây đeo hiện là hình học cố định. Nhạc, tiếng chuông và lời kể do đường âm thanh hiện hành quản lý.
- Loa của Ray và loa bến xe là hai vật riêng. Đối chiếu S31 với S32–33, phân biệt tiếng còi S45 và lần đổi tay ở S50. Đối chiếu số 6 sau kính xe, sổ xanh, bút dạ đen nắp trắng và bộ đàm vàng với đúng biến thể. Kiểm tra người cầm ở từng điểm cắt.
- `transfers` ghi khoảng cách giữa hai vị trí diễn dự kiến. Trên 1,35 m, thử cắt trong khoảng 1,5 giây quanh câu gốc, hoặc đánh dấu `reblock` nếu thiếu điểm cắt. Đây là ngưỡng dựng thử của tập. Đợt 19 cần đo tiếp xúc bàn tay, dây đeo, mặt bàn, lối đi và tầm nhìn qua góc máy thật.

Khi Atlas đã nhận một mẫu, chuyển kế hoạch sang mã đã duyệt và bỏ mục cục bộ tương ứng. Bộ dựng sẽ chặn việc ghi đè mẫu cùng mã.
