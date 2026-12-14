# H3 · Nắng qua cửa sổ

## Phạm vi

H3 Film và trình xem Phim trường dùng chung `channel/h3/engine/window-sun.js`. Bản dựng mới tự dùng đèn `keyDir` sẵn có khi khung cửa trùng lỗ mở trên tường và có hộp giới hạn phòng. Không cần sửa từng venue. Một cảnh đã đóng gói cần build lại. Cảnh không có sky cần biên dịch lại để nhận thời tiết từ S3 nếu chưa lưu `lighting.weather`.

- Trạng thái trời lấy từ `world.sky` với đường thời gian, hoặc giờ và thời tiết trong `world.lighting` khi phòng không có bầu trời. Góc phương vị tính theo độ, ưu tiên `world.sky.sun.yaw`, mặc định đổi `world.city.yaw` từ radian. Mái vòm và đèn dùng cùng hướng.
- Tường, trần, song cửa, cánh cửa, ván chắn và kính đặt `clear: false` chặn nắng theo hình học. Giữ kính trong khi `clear` để mặc định. Biên mở phục vụ máy quay `studioFront` được khép riêng trong lượt vẽ bóng. Khi máy quay tạm ẩn kiến trúc, bóng vẫn còn. `cut.shadows: false` chủ động bỏ bóng của vật thể bị ẩn.
- Mưa và trời âm u loại bỏ nắng trực tiếp. Mất điện không tắt mặt trời. Cảnh đêm tĩnh giữ cách chiếu sáng cũ. Trong cảnh tua từ ngày sang đêm, nắng giảm về 0. Tầng ngầm, nội thất tàu, bên ngoài, cảnh dựng phim ink/cine và cảnh không có cửa hợp lệ giữ cách cũ.
- Đặt `world.look.windowSun = false` để đối chiếu. Tôn trọng `world.sky.sun.shadow = false`. Không cần thêm đèn riêng cho từng ô cửa. Độ phân giải bản đồ bóng của Film theo đèn cũ, mặc định 2048 cho trình xem.
- Phạm vi này gồm ánh sáng trực tiếp và bóng. Ánh khuếch tán bên cửa trong trình xem vẫn là xấp xỉ. Chưa có GI nhiều lần nảy hoặc tán xạ thể tích qua cửa. Phòng rất lớn dùng chung bản đồ bóng nên các thanh mảnh có thể kém rõ hơn.

## Kiểm chứng

Chạy từ gốc dự án bằng Node.

```powershell
node --test pipeline/h3/window-sun.test.mjs pipeline/h3/film-*.test.mjs pipeline/h3/venue/environment.test.mjs pipeline/h3/cutaway-extension.test.mjs pipeline/h3/venue/pilot-geometry.test.mjs pipeline/h3/venue/platform.test.mjs
```

Bộ thử cục bộ ở `scratchpad/window-sun`. Phòng gym thuộc mẫu police_station, hai cửa sổ phía trước, một nhân vật, bốn góc 16:9. Dùng đèn S3 và bầu trời của cảnh mẫu, đặt 7h36 và yaw −55° để nắng rọi sâu vào phòng. Hai phiên bản dùng cùng giờ, hướng, bố cục, động tác và ống kính. Đo Chrome headless trên RTX 3050, ANGLE D3D11, qua gpu-guard, xen kẽ hai bản theo ABBA rồi BAAB, bỏ 6 khung đầu mỗi lượt, đo 30 khung từ hf-seek đến đọc pixel. Trung vị và p90 của 120 mẫu mỗi bản lần lượt là 5,70 / 6,77 ms khi tắt và 5,30 / 6,00 ms khi bật. Chi phí dao động theo lượt, chưa tính nén phim, không suy ra tăng tốc toàn hệ thống.

Tua qua nhiều góc rồi trở về khung ban đầu cho ảnh PNG trùng khớp ở cả 11 trường hợp, gồm trời mưa, mất điện, cửa chắn ván, kính đục, đêm và đổi giờ. Trình xem chạy riêng trên cùng dữ liệu mẫu ở 1440 × 900 và 390 × 844, kiểm tra ẩn hiện tường, mái, nhân vật và thay đổi thời tiết. Chưa đo toàn bộ thành phố hoặc phim dài.
