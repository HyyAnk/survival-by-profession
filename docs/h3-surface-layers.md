# H3 V3.2 · Vật liệu nội thất và dấu vết thời gian

## Sử dụng

H3 Film tự bật lớp bề mặt khi dựng nội thất. Trình xem Phim trường dùng chung quy tắc vật liệu. Biên dịch và build lại cảnh cũ để nhận cả ngày truyện, loại phòng và mã dựng mới. Cảnh cũ thiếu dữ liệu thời gian vẫn có vân bề mặt khi build lại, mặc định không sinh thêm lớp xuống cấp theo ngày.

- Đặt `world.look.surfaceLayers = false` để quay về vật liệu cũ. Nắng V3.1 và lớp màu, decal của hệ trang trí cũ hoạt động độc lập.
- Dùng `--no-aging` khi chạy `pipeline/h3/compile-scene.mjs` hoặc đặt `"aging": false` trong tệp trạng thái trang trí để giữ vân, mạch gạch và phản ứng với mưa hiện tại, đồng thời tắt hao mòn tự sinh. Các vết bẩn được tác giả đặt sẵn vẫn còn.
- `dressStage` ghi `world.surfaceState` vào bản dựng của cảnh. Ngày, mức suy tàn, seed và loại phòng lấy từ quy trình dựng hiện có. Các góc máy cùng địa điểm dùng chung seed. Không lưu hao mòn vào kho trang trí gốc. Tua ngược và hồi tưởng lấy mẫu lại theo thời điểm cảnh.
- Phòng có ngày dương dùng mức suy tàn của tập phim, độ ẩm tích lũy tăng sau ngày 2. Khi ngày bằng 0 hoặc bị thiếu, các trạng thái xem trước `abandoned`, `looted`, `overrun`, `barricaded` cung cấp mức cũ tương ứng. Trạng thái sạch bắt đầu ở 0.

## Bề mặt và môi trường

`surface-profile.js` đọc hộp phòng, tên và loại phòng, cửa và thiết bị nước. Hai mặt vách có thể khác nhau. Phòng vệ sinh được nhận diện qua tên, loại hoặc thiết bị đặc trưng. Gạch tường 20 cm cao đến 1,6 m và gạch sàn 32 cm chỉ phủ những bề mặt phù hợp. Gỗ, gạch xây và linoleum giữ hoàn thiện riêng. Trần, mặt cắt không chiếu sáng và bản đồ vật liệu tùy chỉnh ngoài danh sách không nhận lớp tường, sàn mới.

`surface-layers.js` gắn lớp sau khi thiết lập bóng kiến trúc. `surface-shader.js` điều chỉnh màu, pháp tuyến và độ bóng trong lượt vẽ Phong. Các lớp gồm lỗ rỗ, mạch gạch, bong sơn, bụi, rêu mốc, vệt chảy dưới bậu, vết mòn gần cửa, vân gỗ, gỉ thép, màng bẩn trên kính và cặn sứ. Đồ nội thất City Kit dùng nhãn gỗ và kim loại trên từng mesh. Bồn rửa và bồn cầu dùng màu sứ chính của cụm. Vân kiến trúc bám theo mét trong cảnh, chi tiết chuyển động bám theo UV hoặc tọa độ cục bộ.

- Mỗi cảnh dùng chung một texture dữ liệu RGBA 256 × 256 do `surface-grain.js` sinh xác định, 256 KiB trước mipmap. Không thêm hình học, collider, đèn hay lượt hậu kỳ toàn màn hình. Texture được giải phóng khi đóng cảnh.
- Tối đa 4 nguồn mỗi nhóm gần tâm phòng nhất, gồm cửa đi, thiết bị nước, ô cửa mất kính và các bậu trên mỗi vách. Mưa và thiết bị nước có ngân sách riêng. Sàn nhận mưa cục bộ khi ô cửa có `glass: false` tiếp giáp đúng một phòng trong nhà. Kính mờ vẫn chắn mưa. Lượng mưa lấy từ trạng thái bầu trời tại từng khung hình.
- Vệt mòn là ước lượng thị giác theo vị trí và thời gian. Chưa có mô phỏng dòng chảy, hướng gió, lịch sử lượng nước, độ kín của ván chắn hay đếm bước chân. Cửa và thiết bị được lấy mẫu khi nạp cảnh. Chất liệu của nhân vật, ngoại cảnh và các món đồ chưa được gắn nhãn giữ nguyên.

## Kiểm chứng

```powershell
node --test pipeline/h3/surface-layers.test.mjs pipeline/h3/compile/dressing-age.test.mjs pipeline/h3/compile/interior-detail.test.mjs pipeline/h3/apocalypse-continuity.test.mjs pipeline/h3/window-sun.test.mjs pipeline/h3/film-*.test.mjs pipeline/h3/cutaway-extension.test.mjs pipeline/h3/venue/*.test.mjs
```

109 kiểm thử đạt. Bài kiểm tra đường ra vào theo góc xoay cần dữ liệu đã dựng `channel/atlas/build/layout/BEL_police.json`. Worktree kiểm thử dùng bản sao tạm của layout từ thư mục chính. Bộ mẫu hình ảnh dùng mặt bằng thử của `police_station`, không gắn thành phố. Các cảnh qua `buildSet`, `dressStage`, `buildH3Episode` và Chrome WebGL chạy qua GPU guard. Mẫu giữ điện bình thường, 8h15, góc mặt trời phù hợp từng phòng. Các cặp so sánh giữ nguyên máy quay và ánh sáng.

12 cấu hình, 4 góc mỗi cấu hình. Ở lượt cuối, cả 12 ảnh khi tua trở lại trùng PNG đầu. Ngày 60 tắt hao mòn trùng ngày 0 ở cả 4 góc. Các lượt thử trước có sai khác nhỏ không lặp lại, kể cả trên bản tắt lớp mới. Trình xem chạy trên dữ liệu mẫu ở 1440 × 900 và 390 × 844, kiểm tra ẩn hiện mái, tường, nhân vật, đổi giờ và mưa. Video mẫu dài 18 giây, 1920 × 1080, 30 hình/giây.

| Cảnh | V3.1 trung vị / p90 | V3.2 trung vị / p90 |
| --- | --- | --- |
| Phòng vệ sinh | 8,25 / 12,79 ms | 8,00 / 11,59 ms |
| Phòng điều khiển | 7,30 / 10,49 ms | 6,35 / 8,00 ms |

Chrome headless, ANGLE D3D11 trên RTX 3050, 1080p, một worker. Mỗi cảnh đo ba lượt ABBA rồi BAAB, bỏ 6 khung làm nóng và đo 30 khung mỗi lần, tổng 360 mẫu mỗi phiên bản. Thời gian từ `hf-seek` đến `readPixels` gồm chờ GPU, không tính mã hóa. Một số lượt riêng chậm hơn khi bật. Kết quả phụ thuộc tải máy, chưa đủ để kết luận tăng tốc hay dự báo chi phí cho toàn bộ phim.
