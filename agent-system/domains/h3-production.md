# Sản xuất H3

Bắt đầu từ [trạng thái tập](../SYSTEM_MAP.md#h3-production). Chọn bước gần nhất có đủ dữ liệu hợp lệ.

Nếu nhận kèm `bridge.json`, theo [hồ sơ S5](../../docs/h3-story-package.md). Đối chiếu bản khóa và chuyển tệp kèm qua `--bridge`. Sau compile, đọc `compile_report.json → bridge.requests` và kiểm tra cảnh làm tay.

Với tập có [hồ sơ A5](../audit/A5.md), đối chiếu ở V trước khi nhập bằng `node agent-system/handoff.mjs H3-E### --file <bản nhận>`. Nếu lệch, giữ nguyên nguồn và xác minh lại. Sau khi nhập, chạy lại không có `--file` để kiểm tra bản cục bộ. Trạng thái dựng theo pipeline hiện hành.

| Tình trạng | Việc tiếp theo |
|---|---|
| Chưa có bản khóa | Giữ ở [phòng viết](script-room.md). Không dùng bản nháp để nhập thử |
| Đã có bản khóa, chưa có nguồn cục bộ | `production.ingest`. Đối chiếu ID và phiên bản. Nếu khác bản đã nhập, giữ nguyên bản cũ đến khi có quyết định |
| Có nguồn, chưa có giọng | `production.voice`, kiểm tra giọng và timeline trước khi biên dịch |
| Dựng tập hoặc đóng gói cảnh đã biên dịch | `production.build` hoặc `production.package`. Đọc báo cáo và kiểm tra snapshot |
| Đã có bản render, sửa cục bộ | `render.patch`. Xem phạm vi thay đổi trước. `render.full` dành cho yêu cầu dựng lại toàn bộ |

Thay parser hoặc kiểm tra continuity là thay mã V. Dùng `script.parser` hoặc `continuity.fix` và kiểm tra tác động tới S. Bản phát hành trên kênh thuộc [vận hành](operations.md).
