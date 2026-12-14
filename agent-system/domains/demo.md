# Dựng thử

`production.preview` dùng cùng bản thu, timeline và mã tập. Phân biệt số cảnh toàn tập với số Part. Nếu yêu cầu chỉ nói “đoạn mở đầu”, đối chiếu chỉ mục trước khi chọn.

- Muốn xem phim → xuất demo theo [hướng dẫn](../../docs/h3-demo.md). Muốn kiểm tra đóng gói → dùng `--build-only`.
- Thiếu bản thu hoặc timeline → nêu tệp thiếu. Chỉ chuyển sang [sản xuất](h3-production.md) nếu yêu cầu bao gồm bổ sung đầu vào.
- Đọc `demo.json` để đối chiếu cảnh, thời lượng, mã engine và thư mục thực. Với Part, kiểm tra trạng thái đi qua các cảnh. Không coi cảnh báo của một cảnh trước là lỗi của cảnh được chọn.

Bàn giao đường dẫn mới và những điểm chưa kiểm tra bằng mắt hoặc tai. Không thay phim chính.
