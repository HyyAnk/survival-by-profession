# H3 · Đợt 7.5 · Gym Doors

## Dựng lại từ bản thu

```powershell
node pipeline/run.mjs demo H3-E902 --part 1 --workers 3
```

Bản dựng lấy dữ liệu từ tập gốc. Dùng `--scene 2` để chỉ xuất Gym Doors. Cả hai lệnh đi qua bước dàn dựng của E902. Nếu chỉ chạy `compile-scene.mjs`, kết quả là bản nháp tự động.

## Trình tự kiểm tra

| Phần | Thay đổi | Cách kiểm tra |
| --- | --- | --- |
| 7.5A | Khi cơ thể chạm cánh cửa mỏng, giữ hướng đẩy theo tâm người | Thử hai phía của cánh và tua ngược |
| 7.5B | Dùng chung khoảng hiện diện từ `showAt` đến trước `hideAt` cho hiển thị, tiếp xúc và đám đông | So sánh đầu, hông và hai tay với cảnh không có nhân vật ẩn |
| 7.5C | Phân biệt tổng số đã đến và số mới đến. Xếp hàng theo bề rộng cửa, tìm lại người gần khi mất mục tiêu | Kiểm tra tổng số, đường bị chặn, thời điểm chuyển từ đám đông sang vai riêng |
| 7.5D | Giữ cửa và tường chứa cửa. Đổi góc nếu bị che | Thử ẩn tường, đo tâm cửa và hai ô kính ở từng khung hình |
| 7.5E | Cố định vị trí máy, giới hạn chuyển động lia, giữ tiêu cự trong mỗi cú | So sánh khi tua thẳng và tua ngược, thử một khung hình rung |
| 7.5F | Dàn dựng lại 13 cú máy, đường đi, chuyển động cửa và lượt Pruitt quay về | Kiểm tra 1.652 khung hình với hai cánh cửa chuyển động và xem lại MP4 |

## Quy ước dùng lại

Một địa điểm có thể khai báo `storyAnchors` là mảng mã vật thể trong `world.prefabs`. Cửa đôi phòng tập và cửa trọng tâm của sơ đồ tòa nhà được nhận tự động. Khi có vật thể trọng tâm, cảnh lia máy thông thường lấy hướng đầu và cuối theo vị trí diễn xuất rồi nội suy trên chân máy cố định. Cú máy có chuyển động do tác giả chỉ định vẫn giữ chuyển động riêng.

Trạng thái vật lý độc lập với việc máy có nhìn thấy nhân vật hay không. Người khuất sau tường vẫn hiện diện. Hai zombie đang hoạt động được chồng tối đa 10% theo quy tắc khoảng cách của bộ giải. Tỷ lệ này không áp dụng cho người, xác nằm yên hoặc đồ vật.

Trong E902, 12 zombie tuyến trước cộng với 48 vai nền tạo thành 60 người trong lời kể. Ba nhân vật ở hàng sau ngã theo lực dồn của đám đông. Pruitt lấy xích ở chân cầu thang và mang trở lại. Phần đi xuống kho được lược qua theo thời lượng bản thu. Các quyết định riêng này nằm ở `pipeline/h3/pilot/gym-blocking.mjs` và `gym-coverage.mjs`.

## Kiểm định

Đặt `$demo` thành đường dẫn tới thư mục demo mới tạo.

```powershell
$env:H3_DEMO_PART = Join-Path $demo 'h3/p01'
$env:H3_DEMO_TAKES = Join-Path $demo 'source/takes'
node --test pipeline/h3/part/gym-review.test.mjs pipeline/h3/pilot/phase75.test.mjs pipeline/h3/part/e902.test.mjs pipeline/h3/part/continuity.test.mjs pipeline/h3/pilot/solid-take.test.mjs pipeline/h3/pilot/phase6.test.mjs pipeline/h3/camera-direction.test.mjs pipeline/h3/demo-source.test.mjs
```

Phép thử quỹ đạo báo lỗi nếu tâm người dịch từ 16 cm trở lên trong một khung hình. Nó dùng tường hai bên và hình học cánh cửa động. Phép chiếu ba điểm kiểm tra cửa có nằm trong khung hình. Hai phép thử này không xác nhận được mọi điểm tiếp xúc giữa da, tay áo, vật cầm và bối cảnh.

Hàm `reviewFrames` trong `pipeline/h3/part/frame-review.mjs` dùng FFmpeg đọc MP4. Hàm so sánh ba khung hình liên tiếp ở 480 × 270, bỏ qua điểm cắt. Một điểm được tính nếu độ sáng đổi hơn 18 mức so với cả hai khung kề và hai khung kề lệch nhau dưới 6 mức. Những khung có ít nhất 1% số điểm như vậy cần xem lại. Hiệu ứng sáng ngắn cũng có thể tạo cảnh báo. Ngược lại, chớp hình nhỏ hoặc kéo dài nhiều khung có thể lọt qua.
