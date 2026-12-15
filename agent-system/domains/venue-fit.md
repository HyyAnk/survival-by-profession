# Đánh giá khả năng dựng

Với `production.design`, đọc [kế hoạch phim trường](../../docs/h3-venue-script-fit.md) và chạy `node pipeline/h3/venue-fit.mjs design <episode.json>`. Thêm `--compiled` để đối chiếu các cảnh ở `h3/stages`. Xem cả địa điểm chưa có mã, vị trí mới và cảnh thiếu bằng chứng. Chỉ cập nhật báo cáo trong tập, không thay bản khóa hay Atlas.

Dùng `story.feasibility` cho câu hỏi về không gian. Ghi lại ai cần thấy ai, từ đâu, ở thời điểm nào và yêu cầu nào quyết định tình tiết.

| Đầu vào | Kết luận cho phép |
|---|---|
| Chỉ có lời kể | Nêu điều kiện cần đo. Chưa đủ bằng chứng về vị trí thật |
| Có yêu cầu và mặt bằng | So sánh phòng, kết nối, kích thước. Báo từng yêu cầu bắt buộc chưa đạt |
| Có phương án hình học | Kiểm tra đường nhìn hai chiều, vật cản, thời gian di chuyển và camera trong đúng phương án |

Dùng [quy trình chỉ đọc](../SYSTEM_MAP.md#venue-fit). Nêu rõ địa điểm, phiên bản, kết quả và giới hạn. Nếu phải xây thêm, chuyển yêu cầu sang [Venue Sets](venue-sets.md) khi có nhiệm vụ xây. Không tự thay địa điểm của câu chuyện.
