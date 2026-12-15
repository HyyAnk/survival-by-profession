# Dựng demo H3 từ nguồn hiện tại

Chạy từ thư mục gốc của bản mã đã hợp nhất. Dùng mã tập hoặc đường dẫn thư mục tập và số cảnh trong kịch bản. Máy cần có Node, phụ thuộc của pipeline, FFmpeg, HyperFrames, atlas đã dựng và thư viện âm thanh cục bộ.

```powershell
node pipeline/run.mjs demo H3-E902 --scene 1 --workers 3
node pipeline/run.mjs demo H3-E902 --scene 4 --build-only
node pipeline/run.mjs demo H3-E902 --part 1 --workers 3
```

Mặc định lệnh xuất một phim 16:9. Cờ `--build-only` dừng sau khi kiểm tra HyperFrames và mã engine. Mỗi lần chạy dùng thư mục mới `episodes/_h3_demo_s<n>-*`, giữ nguyên bản dựng trước và các cảnh làm tay trong tập gốc.

1. Đọc `episode.json`, `timeline.json` và `voice/narration.wav` của tập. Bản thu phải có mốc thời gian thật. Với cảnh độc lập, trình biên dịch dựng cảnh đã chọn với `--stages-only --sets-local`.
2. Dựng lại nhân vật, lời thoại, khẩu hình, môi trường và âm thanh. Film và Lighting V2 theo thiết lập của cảnh. Mã xe được nhắc trong lời thoại dùng mốc của bản thu. Tiếng động đã đặt ở cửa có thể khiến người đứng gần phản ứng nếu họ đang rảnh.
3. Kiểm tra cảnh, đóng gói engine và chạy HyperFrames. So sánh SHA-256 của cây tệp engine đã đóng gói với nguồn hiện tại. Nếu khác, lệnh dừng trước khi xuất phim.
4. Xem `demo.json` trong thư mục mới để biết đường dẫn cảnh, mã kiểm tra engine, thời lượng, số góc máy, chế độ ánh sáng, số câu có khẩu hình và bản đồ theo lời. Phim nằm trong `<stage>/renders/demo.mp4`. Đọc `compile_report.md` để xem các điểm cần duyệt trong bản biên dịch tự động.

## WP5 · Bốn mũ nghề nghiệp

Chạy tại V bằng `node pipeline/h3/pilot/wardrobe-demo.mjs`. Cờ `--build-only` dừng sau khi kiểm tra bản đóng gói. Cần bộ giọng Kokoro cục bộ trong `~/.cache/hyperframes/tts` cùng các công cụ dựng H3. Mỗi lần chạy tạo `episodes/_h3_demo_wardrobe-*`. Mã H3-E999 chỉ nằm trong dữ liệu thử. Không lấy đầu vào từ tập đã khóa hay ghi lên Drive.

Lệnh đo chín câu đọc, biên dịch cùng lúc ba cảnh, chạy nối hai Part rồi dàn góc máy trên bản sao. S3 quyết định thời gian, tay, chỗ đáp và trang phục. Xem `renders/demo.mp4` ở ba đoạn sau.

| Cảnh | Điều cần thấy |
|---|---|
| Bếp, Part 1 | Cảnh sát tháo mũ, kính còn nguyên. Đầu bếp nhấc mũ trắng. Mũ phi công tự rơi |
| Đường phố, Part 1 | Ba người đã bỏ mũ vẫn để đầu trần. Không có mũ dưới chân. Sam giữ mũ cứu hỏa khi còn khói |
| Trở lại bếp, Part 2 | Ba mũ nằm đúng chỗ cũ. Sam chỉ tháo mũ sau lời kể xác nhận không khí đã trong. Kết cảnh có bốn mũ trên sàn |

Đối chiếu `source/compile_report.md` của bản tự động với `video/assets/places/*/scene.json` sau khi dàn máy. Bảy mốc trong `demo.json` kiểm tra khung hình khi mũ rời đầu và khi tay buông mũ. Chúng không đo độ chính xác của từng ngón tay. Xem riêng `video/wardrobe-review.json` về màu áo và `renders/demo.mp4.qa.json` về chất lượng tệp. Bản thử dùng phòng mẫu và giọng tổng hợp, chỉ minh họa các hành động này.

## Dựng cả Part

Xem [Đợt 7 và quy tắc kế thừa](h3-e902-phase7.md). Khi chọn một Part, phim nằm trong thư mục mới `episodes/_h3_demo_p<n>-*/renders`. Cảnh 2–4 của E902 cũng đi qua bước nối Part khi xuất riêng để giữ trạng thái từ các cảnh trước.

## Phạm vi áp dụng

Cảnh 1 của E902 lần lượt áp dụng [đợt 1](h3-e902-pilot.md), [đợt 2](h3-e902-phase2.md), [đợt 3](h3-e902-phase3.md), [đợt 4](h3-e902-phase4.md), [đợt 5](h3-e902-phase5.md) và [đợt 6](h3-e902-phase6.md). Lệnh xuất bản H với 20 cú máy, giữ [quy tắc tiếp xúc](h3-solid-contacts.md) và âm thanh của G. Dữ liệu C, góc rộng D, E, F và G vẫn có trong thư mục `takes`. Mốc 80,964 giây, ánh sáng phòng và vị trí riêng của các diễn viên chỉ áp dụng cho bản thu này.

Khi biên dịch cảnh mới, S3 ưu tiên góc trung và góc rộng, chọn tiêu cự theo không gian, duy trì trục hành động và kiểm tra cỡ hình thực tế. Xem [cách đọc báo cáo camera](h3-e902-phase6.md).

Khi biên dịch cảnh mới, S3 bật `motion.contactBalance` để giữ khoảng cách giữa hai đầu, nhấc chân khi đổi hướng và chuyển chân trụ ở các cú xoay gắt đủ điều kiện. Các bản đã lưu thiếu cờ này giữ cách xử lý cũ.

S3 cũng bật `motion.solidContacts` cho từng nhân vật. Chỉ hai zombie còn hoạt động mới được chồng tối đa 10% độ dày phần mỏng hơn. Mức cho phép với người, thi thể và đồ vật là 0%.

Ở các cảnh mới, S3 thêm chuyển động mắt khi người rảnh nghe tiếng cửa và nhịp chững vai khi đi hoặc chạy tới điểm dừng đủ lâu. Khi có lời thoại, cử chỉ hoặc tiếp xúc trùng thời gian, bộ dựng ưu tiên phần đã dàn cảnh. Chuyển động mắt cần chế độ Film.

Các cảnh khác dùng trình biên dịch chung. Khi một cảnh phụ thuộc vào trạng thái của cảnh trước, cần dựng các cảnh liên quan trong cùng lần biên dịch để kiểm tra tính liên tục. Để làm việc trên bản đã chỉnh tay, tiếp tục dùng quy trình `compile` và `build` của tập. Lệnh `render` riêng dùng bản đã dựng sẵn.

Mã nguồn nằm trong Git. Bản thu, thư viện nội bộ và phim xuất nằm trên máy dựng.

## Ngày 30 H3-E047

Thử nghiệm giới hạn ở cảnh cửa kính trong Outline v01 của Làn về. Từ V chạy

```powershell
node pipeline/h3/pilot/narrated-preview.mjs "../SBP Script Room/stories/H3-E047/pilot/day30_v01.json"
```

Thêm `--build-only` để kiểm tra trước khi render. Cần bộ Kokoro của HyperFrames trong `~/.cache/hyperframes/tts` gồm synth-v3.py, model và voices, cùng Python có kokoro_onnx, soundfile và thư viện âm thanh cục bộ. Mỗi lần tạo một `episodes/_h3_demo_day30-*` mới. Kiểm tra `clock.json`, `demo.json`, `renders/demo.mp4` và chạy `node pipeline/h3/validate.mjs <thư-mục>`.

Tệp S dùng `h3-narrated-preview/1`, đối chiếu SHA-256 của Outline đi kèm. Mỗi nhịp có ID và chỉ dẫn hình ảnh. Thời lượng `narration` và `dialogue` lấy từ WAV cộng khoảng nghỉ `after`. Chỉ `dialogue` tạo khẩu hình cho nhân vật có giọng riêng. `action` dùng `seconds`, không gửi cho TTS. Vì vậy khi thay câu đọc, các mốc sau nó dịch cùng nhau. Nếu thiếu giọng, sai phiên bản, sai thứ tự hoặc ngắn hơn chuyển động, phải điều chỉnh nguồn hay dàn cảnh rồi dựng lại.

Các ID gọi dàn cảnh viết tay trong `day30-stage.mjs` và hiệu ứng trong `preview-audio.mjs`. Trường `visual` dành cho đạo diễn đọc. Mô hình cửa sổ và bãi xe chỉ để thử điểm nhìn, bộ đàm cầm tay thay cho loa. Không suy ra Venue Fit, khả năng tự dàn cảnh từ văn xuôi hoặc hỗ trợ ngôi thứ ba trong trình nhập tập. Không tạo bản khóa, ghi Tracker hay thay đổi demo chuẩn.
