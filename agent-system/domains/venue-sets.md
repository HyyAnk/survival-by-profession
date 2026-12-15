# Xây công trình

Dùng `venue.create` khi được giao thực hiện. Yêu cầu đánh giá một cảnh chỉ cần [Venue Fit](venue-fit.md).

1. Đọc [bảng và quy trình](../../docs/h3-venue-sets.md), xác nhận ID, vị trí, trạng thái claim và yêu cầu bắt buộc. Phân biệt công việc nền tảng P0 với một công trình.
2. Điều phối viên giao mỗi công trình cho một subagent riêng. Agent đọc [brief](../../pipeline/h3/VENUE_BRIEF.md) và tất cả đầu vào bắt buộc trong đó, nhận đúng module, chỉ làm đơn vị được giao.
3. Kiểm tra mặt bằng và ảnh từng trạng thái. Tối đa hai vòng sửa sau lần kiểm tra đầu. Bàn giao ở trạng thái `review`, gồm ID, đường dẫn ảnh, kết quả kiểm tra và lỗi còn lại.

Không thay đổi trực tiếp bản danh sách được sinh hoặc tự đánh dấu đã phê duyệt.

Với [Đợt 17](../../docs/h3-venue-sets.md#đợt-17--scripted-film-sets), xem ảnh bằng `node pipeline/h3/venue/film-preview.mjs H3-E047 --unit v_aquatics`, sau đó kiểm tra cảnh có diễn viên qua S3 với `--film-sets --sets-local --stages-only --out <tập>/reviews/<lượt>`. Đối chiếu mã nguồn tập và module, các mốc diễn, số lượng xe và đường nhìn. Hai ngoại cảnh đề xuất chỉ dùng trong tập. Ghi riêng lỗi của bản dùng chung khi chạy `venue-check`.
