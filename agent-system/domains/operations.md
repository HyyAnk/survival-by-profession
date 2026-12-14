# Vận hành

- `ops.compatibility` chạy [A8.5](../doctor/README.md) bằng `node agent-system/doctor.mjs --compatibility --json` ở V hoặc `node tools/doctor.mjs --compatibility --json` ở S. Đọc kết luận, cảnh báo và bước bị chặn. Chỉ chạy kiểm thử trên dữ liệu tạm. Không tự duyệt nội dung, chạm hồ sơ thật hoặc khởi chạy sản xuất.

- `ops.maintain` áp dụng [A8.3](../ARCHITECTURE_MAINTENANCE.md) cho yêu cầu cập nhật kiến trúc. Khi sửa tính năng, agent thực hiện cùng quy trình ngay trong nhiệm vụ đó. Dùng `--source` để tra trách nhiệm và `--discovery` để đối chiếu chênh lệch.

- `ops.impact` dùng để [đánh giá ảnh hưởng kiến trúc](../ARCHITECTURE_IMPACT.md) theo yêu cầu chỉ đọc. Khi triển khai tính năng, thực hiện đánh giá trong chính nhiệm vụ phát triển.

- `ops.doctor` kiểm tra tổng thể ở V bằng `node agent-system/doctor.mjs` hoặc ở S bằng `node tools/doctor.mjs`. [Đọc báo cáo](../doctor/README.md) trước khi đề xuất sửa. Chỉ thêm `--story H3-E###` khi cần đối chiếu hồ sơ của một tập cụ thể.

- Xem dữ liệu qua `dashboard.view`. Khi phát triển giao diện, dùng `dashboard.develop`, lập kế hoạch tương tác trước khi sửa và kiểm tra cả trạng thái chờ, lỗi, thử lại và cập nhật đồng thời.
- `ops.registry` đối chiếu danh mục A2. `ops.sync` kiểm tra nguồn thật ở hai gốc. Chỉ báo đồng bộ trong phạm vi đã kiểm tra. Phân biệt thiếu nguồn và khác nội dung.
- `ops.metadata` chuẩn bị tài liệu cục bộ. `ops.publish` chỉ áp dụng khi có yêu cầu đăng rõ ràng. Đối chiếu đúng tài khoản, kênh, tập, bản phim, lịch và chế độ hiển thị. Nếu kết quả mạng không rõ, tra trạng thái trước khi thử lại.

Theo [quy tắc vận hành](../SYSTEM_MAP.md#operations). Không đưa bí mật vào yêu cầu tra cứu, nhật ký hoặc báo cáo.
