# Dựng demo H3 từ nguồn hiện tại

Chạy từ thư mục gốc của bản mã đã hợp nhất. Dùng mã tập hoặc đường dẫn thư mục tập và số cảnh trong kịch bản. Máy cần có Node, phụ thuộc của pipeline, FFmpeg, HyperFrames, atlas đã dựng và thư viện âm thanh cục bộ.

```powershell
node pipeline/run.mjs demo H3-E902 --scene 1 --workers 3
node pipeline/run.mjs demo H3-E902 --scene 4 --build-only
```

Mặc định lệnh xuất một phim 16:9. Cờ `--build-only` dừng sau khi kiểm tra HyperFrames và mã engine. Mỗi lần chạy dùng thư mục mới `episodes/_h3_demo_s<n>-*`, giữ nguyên bản dựng trước và các cảnh làm tay trong tập gốc.

1. Đọc `episode.json`, `timeline.json` và `voice/narration.wav` của tập. Bản thu phải có mốc thời gian thật. Trình biên dịch chỉ dựng cảnh đã chọn với `--stages-only --sets-local`.
2. Dựng lại nhân vật, lời thoại, khẩu hình, môi trường và âm thanh. Film và Lighting V2 theo thiết lập của cảnh. Mã xe được nhắc trong lời thoại dùng mốc của bản thu. Tiếng động đã đặt ở cửa có thể khiến người đứng gần phản ứng nếu họ đang rảnh.
3. Kiểm tra cảnh, đóng gói engine và chạy HyperFrames. So sánh SHA-256 của cây tệp engine đã đóng gói với nguồn hiện tại. Nếu khác, lệnh dừng trước khi xuất phim.
4. Xem `demo.json` trong thư mục mới để biết đường dẫn cảnh, mã kiểm tra engine, thời lượng, số góc máy, chế độ ánh sáng, số câu có khẩu hình và bản đồ theo lời. Phim nằm trong `<stage>/renders/demo.mp4`. Đọc `compile_report.md` để xem các điểm cần duyệt trong bản biên dịch tự động.

## Phạm vi áp dụng

Cảnh 1 của E902 dùng phần dàn cảnh đã lưu trong mã nguồn của tập và lần lượt áp dụng [đợt 1](h3-e902-pilot.md), [đợt 2](h3-e902-phase2.md), [đợt 3](h3-e902-phase3.md). Bản C có 29 góc máy. Bản D dùng cùng diễn xuất để kiểm tra góc rộng. Mốc 80,964 giây và vị trí riêng của các diễn viên chỉ áp dụng cho bản thu này.

Các cảnh khác dùng trình biên dịch chung. Khi một cảnh phụ thuộc vào trạng thái của cảnh trước, cần dựng các cảnh liên quan trong cùng lần biên dịch để kiểm tra tính liên tục. Để làm việc trên bản đã chỉnh tay, tiếp tục dùng quy trình `compile` và `build` của tập. Lệnh `render` riêng dùng bản đã dựng sẵn.

Mã nguồn nằm trong Git. Bản thu, thư viện nội bộ và phim xuất nằm trên máy dựng.
