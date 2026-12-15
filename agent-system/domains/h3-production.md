# Sản xuất H3

Bắt đầu từ [trạng thái tập](../SYSTEM_MAP.md#h3-production). Chọn bước gần nhất có đủ dữ liệu hợp lệ.

Nếu nhận kèm `bridge.json`, theo [hồ sơ S5](../../docs/h3-story-package.md). Đối chiếu bản khóa và chuyển tệp kèm qua `--bridge`. Với `beats`, chạy voice sau mỗi thay đổi mốc. Đối chiếu giọng nhân vật, thời lượng `action`, chủ thể và phản ứng trong `stages[].direction.beats`. Với `spatial`, kiểm tra đường đi, thời gian đến, trao đúng tay và chủ thể trong hình qua `stages[].spatial`, các cảnh báo `interaction` và bản dựng. Với Camera V3, xem `stages[].cinematic`, điểm cắt cận tay, phản ứng và các cảnh báo `camera`. Với Đợt 11, so sánh `closing` và `opening` ở `stages[].performance`, xem lại cảnh báo `partial`, `blocked` và `incompleteFrom` trước khi nối cảnh. Với Đợt 12, đối chiếu `stages[].crowdBehavior`, giờ cửa mở, số người qua và tầm nhìn của người nói. Với Đợt 13, kiểm tra `filmQA.unchecked`, đối chiếu `stages[].filmQA.checks` và `repairs` với khung hình. Sau render xem `<file>.mp4.qa.json`, mở các mốc bị đánh dấu và kiểm tra bản phối cuối. Sau compile, đọc `compile_report.json → bridge.requests` và kiểm tra cảnh làm tay.

Với tập có [hồ sơ A5](../audit/A5.md), đối chiếu ở V trước khi nhập bằng `node agent-system/handoff.mjs H3-E### --file <bản nhận>`. Nếu lệch, giữ nguyên nguồn và xác minh lại. Sau khi nhập, chạy lại không có `--file` để kiểm tra bản cục bộ. Trạng thái dựng theo pipeline hiện hành.

| Tình trạng | Việc tiếp theo |
|---|---|
| Chưa có bản khóa | Giữ ở [phòng viết](script-room.md). Không dùng bản nháp để nhập thử |
| Đã có bản khóa, chưa có nguồn cục bộ | `production.ingest`. Đối chiếu ID và phiên bản. Nếu khác bản đã nhập, giữ nguyên bản cũ đến khi có quyết định |
| Có nguồn, chưa có giọng | `production.voice`, kiểm tra giọng và timeline trước khi biên dịch |
| Dựng tập hoặc đóng gói cảnh đã biên dịch | `production.build` hoặc `production.package`. Đọc báo cáo và kiểm tra snapshot |
| Render còn dở | Đọc `renders/production.json`, chạy lại lệnh ban đầu với `--dry-run --verify-cache` rồi tiếp tục. Chỉ xem là đã xuất xong khi `phase=complete` và tệp QA khớp bản phim |
| Đã có bản render, sửa cục bộ | `render.patch`. Xem phạm vi thay đổi trước. `render.full` dành cho yêu cầu dựng lại toàn bộ |

**Đợt 15 · Nghiệm thu toàn tập**. Khi tập có `staging.json`, đối chiếu mã gói S5, đường xe và mốc âm thanh với bản thu theo [hướng dẫn dựng](../../docs/h3-architecture.md). Chạy `node pipeline/h3/production-pilot.mjs H3-E###` sau khi dựng hoặc vá. Đối chiếu `production-pilot.json` với [hướng dẫn nghiệm thu](../../docs/render-patch-cache.md#h3-production-pilot). Xem các cảnh theo thứ tự, nghe riêng câu bị đánh dấu và kiểm tra thẻ chuyển ngày, số liệu, phần kết. Chủ kênh quyết định nghiệm thu sau khi xem phim.

Thay parser hoặc kiểm tra continuity là thay mã V. Dùng `script.parser` hoặc `continuity.fix` và kiểm tra tác động tới S. Bản phát hành trên kênh thuộc [vận hành](operations.md).
