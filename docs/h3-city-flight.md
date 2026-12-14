# Bay toàn cảnh H3

## Xem và xuất phim

Sau khi chạy `node pipeline/atlas/downtown-build.mjs` trong thư mục dự án chính, chạy lệnh sau rồi mở [Bellhaven lúc 18 giờ 30](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=fly&cam=1050,490,15,252,35,-315&hour=18.5). Nếu máy chủ ở cổng 4324 đang phục vụ checkout này thì dùng ngay liên kết.

```powershell
node pipeline/atlas/world-view.mjs --port 4324
```

Chọn **Bay qua Bellhaven**. Bấm lại hoặc nhấn Escape để hủy chuẩn bị hay dừng bay. Các khu chính trong bản phát hành chung có nút **Bay toàn cảnh**. Riêng BEL_downtown_w21 có đường hạ thấp dọc Langwick đã kiểm tra. Các khu khác bay vòng trên cao theo đỉnh công trình của khu. Đường bay có thể bị từ chối khi kiểm tra phát hiện địa hình hoặc công trình chắn đường.

- **Tự động** giảm xuống 720p trong chuyển động và trả về 1080p khi đứng yên 260 ms. Chế độ nhanh bỏ qua viền, cỏ cận cảnh và giới hạn cập nhật bản đồ bóng ở khoảng 10 lần/giây. Chế độ chi tiết giữ 1080p.
- Dùng `preview=auto|fast|quality`, `aerial=0` để tắt giao diện bay và diện mạo mới, `traffic=0` để tắt xe gần. `day=12` khởi tạo ngày thảm họa thứ 12. `blackout=1` tắt nguồn điện. [Xem Langwick ngày 12](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&cam=183,37,-389.9,39,31,-391&hour=18.5&day=12).
- Dựng tập phim dùng `world.city.aerial: true` và `world.city.traffic: true` khi muốn bật. Cảnh cũ mặc định giữ thiết lập cũ. Hiệu ứng viền mới dùng bộ dựng viền H3 tiêu chuẩn. Bộ dựng cine có đường xử lý riêng.
- Dữ liệu mô hình khu lân cận do máy chủ Viewer cấp qua `/api/districts?host=...`. Để dùng cùng dữ liệu trong engine độc lập, truyền các hàng vào `farCity.districts`. Khi thiếu dữ liệu, engine giữ lớp cảnh xa đã được dựng sẵn.

Xuất Bellhaven W21 từ Viewer bằng Chrome, Python Playwright và FFmpeg, với đường dẫn MP4 mới. Video 12 giây, 1920 × 1080, 24 fps, hai mẫu thời gian mỗi khung, không âm thanh. Lệnh dùng đồng hồ cố định và camera đã kiểm tra, không quay màn hình.

```powershell
python pipeline/atlas/flight/render.py --port 4324 --hour 18.5 Bellhaven-Langwick.mp4
```

## Nhật ký bảy giai đoạn

1. **Chuẩn bị cảnh**. Đã chia việc dựng ô thành bước theo vật thể, giữ mức đã vẽ đến khi mức mới hoàn tất. Ngân sách mềm 3 ms mỗi khung cho hàng đợi tương tác. Giới hạn mềm 144 mức gần và trung, miễn trừ các mức đang hiển thị hoặc đường bay đang giữ. Mức nền cùng lớp xa có bộ nhớ riêng. `city.preload` nhận danh sách camera, tín hiệu hủy và hàm báo tiến độ. Viewer làm nóng thêm các biến thể shader tại các điểm dọc đường bay. Hai lần đo tuyến cũ 210 bước sau chuẩn bị đạt 35,0 và 31,8 fps, không dựng thêm mức mới.
2. **Mái và mặt đứng**. Dùng lưới ô cửa có lọc theo kích thước điểm ảnh, màu kính theo góc, khe mái và cụm thiết bị trên phần sàn trống của ba họ nhà. Bỏ qua sân đáp và hư hại. Không thay thư viện mô hình được duyệt.
3. **Ánh sáng**. Màu trời lúc chạng vạng, ánh sáng cửa sổ theo cụm, sương theo chiều sâu và giảm viền ở xa. Đối chiếu ban ngày, chạng vạng, đêm và mất điện.
4. **Cảnh giữa các khu**. Quy đổi tọa độ về gốc khu hiện tại, khớp biên lô và thay khối nền bằng khối công trình cùng vị trí ở các mức. Có vùng đệm chuyển mức khi bay tự do. Thử di chuyển hai chiều qua Old Harbor. Hệ thống ghép hình khối trên không, chưa tải đầy đủ vỉa hè, nội thất và va chạm của khu bên cạnh.
5. **Đường máy**. Lấy mẫu đường cong 12 giây, kiểm tra địa hình và khối va chạm trước khi chạy. Bellhaven đã qua 721 mẫu ở 60 Hz. Kiểm tra phát, hủy, phát lại, bàn phím, giao diện 1440 × 900 và 390 × 844. Bản xuất 288 khung.
6. **Hoạt động đô thị**. Ba mẫu xe dùng chung hình học trên một đoạn trục chính đủ dài mỗi khu. Vị trí theo thời gian, có thể tua ngược. Bỏ qua đường đóng, vùng chừa trống và cảnh thảm họa. Xe nền chưa mô phỏng mạng giao thông, rẽ, nhường đường hay va chạm với diễn viên. Viewer dùng lớp sự cố sẵn có của H3. Thử ngày 12 ở Bellhaven cho sáu nguồn khói và không có xe di chuyển.
7. **Sáu thành phố**. Thử 361 điểm mỗi tuyến và vẽ ở 0, 6, 12 rồi quay về giây 6. Không có mô hình thiếu trong các góc đã kiểm tra. Ở lượt đo Bellhaven có xe lúc 18 giờ 30, Chrome headless trên RTX 3050 đạt trung bình 36,3 fps sau chuẩn bị, p95 32,3 ms, tối đa 36,7 ms. Đây là một lượt đo của tự động 720p, không bảo đảm mức này khi tự đi đến nơi chưa tải hoặc khi xuất phim.

| Cảnh | Lô từ khu khác khớp với cảnh xa | Tuyến có xe |
| --- | ---: | --- |
| BEL_downtown_w21 | 195 | BEL-S123 |
| SLT_downtown_w21 | 165 | SLT-S68 |
| IRV_downtown_w21 | 307 | IRV-S70 |
| THW_downtown_w21 | 195 | THW-S51 |
| ALD_river_w21 | 0 | ALD-S3 |
| KES_narrows_w21 | 0 | KES-S54 |

Số 0 chỉ việc dùng cảnh xa chuẩn cho toàn bộ phần ngoài khu. Dữ liệu 6 khu là mẫu thử, chưa kiểm định bằng hình ảnh từng khu trong bản nháp.

## Kiểm thử

```powershell
node --test "pipeline/atlas/flight/*.test.mjs" pipeline/h3/city-night-lod.test.mjs "pipeline/h3/apocalypse-*.test.mjs" "pipeline/h3/film-*.test.mjs"
git diff --check
```
