# H3 Wave 9 · Tư thế và mặt đỡ

Thực hiện tuần tự. Mỗi mốc chạy lại toàn bộ kiểm thử Wave 9, chỉ ghi đạt khi không có lỗi. Giữ nguyên dữ liệu tập phim cũ và engine H2. Không sửa nội thất Atlas. Dùng rig D, mét, giây, hướng +Z, lấy mẫu tuyệt đối để tua được.

| Mốc | Công việc | Điều kiện chuyển tiếp |
| --- | --- | --- |
| P0 | Chuẩn hoá mặt đỡ theo từng đoạn chuyển động, đổi hệ tọa độ, căn hông và bàn chân, xử lý mặt nằm | Kiểm tra dữ liệu sai, chiều cao, góc xoay, chân và thân, tua ngược, hồi quy giày |
| P1 | Thư viện ngồi, đệm, gác chân, tay vịn, mép ghế | Đo nhiều chiều cao ghế và nhân vật, chuyển động vòng lặp, chân tự do |
| P2 | Ngửa, nghiêng hai bên và sấp trên sàn hoặc giường | Kiểm tra hướng thân, các điểm chịu lực, không xuyên mặt đỡ |
| P3 | Chuyển giữa đứng, ngồi, nằm, trở mình, chống tay và quỳ | Đầu cuối khớp, đo chuyển động 60 Hz, kiểm tra chuỗi hai chiều |
| P4 | Bàn và ghế, điểm đặt tay, hoạt động khi ngồi | Kiểm tra tầm với, khoảng đầu gối, tay theo chiều cao bàn, tương tác |
| P5 | Ngồi đất, bậc, dốc, tựa lưng và mặt gồ ghề | Mẫu nhiều điểm, từ chối mặt không phù hợp, kiểm tra độ xuyên |
| P6 | Thở, đổi tư thế nhỏ, cảm xúc | Phát lại đúng theo thời gian, không trôi điểm tựa |
| P7 | Kịch bản S3, venue và Mở Animation | Biên dịch ý định cụ thể, tương thích cũ, kiểm tra nhóm demo và giao diện |
| P8 | Dựng và xem 6 demo 16:9, đo cả thư viện, chạy hồi quy | Video đọc được, kiểm tra khung hình, báo cáo phạm vi và giới hạn |

## Luồng xem thử

Chọn nhóm → chọn cảnh → phát hoặc tua → đổi cảnh. Dùng trạng thái tải, lỗi, dựng lại, cập nhật và ghi chú sẵn có của Mở Animation. Giữ thao tác bàn phím và cảm ứng, kiểm tra desktop lẫn mobile. Thông số mặt đỡ do scene cung cấp. Kiểm tra lỗi cấu hình khi biên dịch, tránh thay đổi cảnh đang xem khi thử dữ liệu sai.

## Nhật ký nghiệm thu

| Mốc | Kết quả đạt trước khi chuyển tiếp |
| --- | --- |
| P0 | Kiểm thử Wave 9 và tiếp xúc chân đạt với điểm tựa thế giới, góc xoay, tỉ lệ nhân vật và dữ liệu sai |
| P1 | 15 tư thế ngồi. Kiểm tra vòng lặp, mép ghế, tay vịn, gác chân, đệm lún và chân thả tự do |
| P2 | 24 tư thế nằm. Đo khoảng cách cơ thể và đế giày tới sàn hoặc nệm theo bốn hướng thân |
| P3 | 22 chuyển động hai chiều. Đo đầu, hông, tay và chân ở 60 Hz, kiểm tra điểm đầu và cuối |
| P4 | 17 động tác tại bàn và kéo đẩy ghế. Kiểm tra độ cao cổ tay, khoảng trống đầu gối, vị trí ghế và vùng va chạm khi tua |
| P5 | 10 tư thế theo địa hình. Kiểm tra bậc, dốc nhiều hướng, chân bắt chéo và vị trí chống tay |
| P6 | 10 cử động bổ sung và 7 trạng thái. Kiểm tra phát lặp, tua lại và độ ổn định điểm tựa |
| P7 | Tích hợp S3, venue và Mở Animation. Kiểm tra đủ 98 lựa chọn, dữ liệu cũ, mặt đỡ bị thiếu và cấu hình sai |
| P8 | Đã dựng, xem khung hình đại diện của 6 cảnh, kiểm tra tiếp xúc và chạy hồi quy. Đã sửa trượt chân, tay xuyên thân, vai giật, trở mình từ nằm sấp và cách tính mép bàn khi bàn xoay |

## Cách dùng

Trong **Mở Animation**, chọn một cảnh Wave 9 rồi mở **Thử tư thế**. Chọn động tác và chỉnh các thông số hiện ra theo ngữ cảnh. Chiều cao trong giao diện dùng cm, độ dốc dùng %, góc nhìn dùng độ. Bấm **Xem thử** để chạy riêng một nhân vật. Cảnh gốc giữ nguyên. Nếu bàn quá thấp, nâng mặt bàn hoặc hạ ghế rồi thử lại.

Đoạn sau đặt trong `actors.you.motion.segs` cho nhân vật ngồi gõ phím trên ghế cao 42 cm.

```json
{
  "t0": 0, "clip": "desk_type", "mood": "alert",
  "support": {
    "kind": "seat", "at": [0, 0.42, 0], "floor": 0,
    "table": { "height": 0.76, "edge": 0.31 }
  }
}
```

- `support.kind` nhận `seat`, `bed`, `ground` hoặc `stand`. `at` là điểm đỡ XYZ trong thế giới, `floor` là cao độ sàn. Khi bỏ `at`, dùng `height` tính từ sàn ở vị trí nhân vật. Đơn vị là mét.
- `width`, `depth`, `back`, `armrest`, `sink`, `footrest` mô tả ghế theo nhu cầu từng clip. Với ghế trượt, đặt `chair` theo ID ghế, `at` theo vị trí ban đầu, `travel` theo quãng trượt và `yaw` theo radian.
- `table.height` đo từ sàn tới mặt trên. `table.edge` là khoảng cách về phía trước từ hông tới mép làm việc. `table.thickness` mặc định 0,04 m. Khi ghép bàn theo S3 hoặc venue, hai bên cần chừa mỗi bên 18 cm cho tay. Phép tính dùng hướng thực của ghế và bàn.
- `mood` nhận `relaxed`, `sleep`, `tired`, `alert`, `pain`, `cold` hoặc `unconscious`. Có thể chọn riêng lớp cử động `rest_*` trong `motion.add`.
- Với đất, `slope: [dx, dz]` là độ dốc dọc hai trục cục bộ của nhân vật. Khi có địa hình và bỏ cả `at` lẫn `slope`, bộ căn tư thế lấy mẫu trên lưới 3 × 5. Nếu độ dốc tổng hợp vượt 42% hoặc chênh lệch phần dư vượt 4,5 cm, chuyển điểm đặt nhân vật sang vị trí phù hợp rồi dựng lại.

Ví dụ một phần tử của `venueActions` khi nhân vật đã ở cạnh giường có điểm `rest`. Đổi ID theo nội thất trong cảnh. Với động tác tại bàn, dùng `op: "sit"`, `target` là ID ghế và `table` là ID bàn trong cùng phòng.

```json
{"op":"rest","actor":"you","target":"room__bed","posture":"lie_prone","mood":"relaxed","t0":0,"t1":4}
```

## Nghiệm thu P8

- 69/69 kiểm thử đạt. Toàn bộ 98 clip được lấy mẫu ở 60 Hz để kiểm tra tay với đầu, ngực và hông, độ liên tục ở vai và kết quả khi tua. Sáu cảnh kiểm tra thêm lưới giày GLB. Kiểm tra chân toàn thư viện H3 đạt 918/918 clip ở 60 Hz.
- Sáu MP4 1920 × 1080, 30 hình/giây. Bản ghép `episodes/_h3_wave9_seating/Wave9-review.mp4` dài 46 giây, 1.380 khung hình, không có âm thanh. Xem ảnh lấy mẫu mỗi giây ở sáu cảnh đại diện. Các phép đo 60 Hz trên sáu cảnh ghi nhận độ trượt tối đa của chân trụ 0,56 mm mỗi bước lấy mẫu.
- Chrome headless ở 1366 × 880 và 390 × 844. Đã thử phát, chuyển cảnh, bàn phím, danh sách rỗng, mất kết nối, thử lại, sửa chiều cao ghế, góc nhìn 180° và dốc 15%.
- Biên dịch bản sao tạm của H3-E900 với hai câu thử. Kết quả là `lie_prone` ở 0,80 giây và `prone_to_right` ở 11,15 giây. Báo cáo lần chạy cuối còn 13 mục về bố trí, thời gian di chuyển và phần hành động dàn dựng riêng của cảnh thử. Phạm vi nghiệm thu S3 ở đây chỉ gồm hai câu thử.
- S3 nhận các mẫu tiếng Anh cụ thể trong `pipeline/h3/compile/postures.mjs`. Với ý định khác, chỉ định clip và mặt đỡ trực tiếp. Động tác lật trang hoặc đẩy đồ cần đường chuyển động riêng cho đạo cụ. Chưa xem thủ công mọi tổ hợp kích thước, góc máy và địa hình.

## Chạy lại từ thư mục dự án

```powershell
node --test --test-reporter=spec pipeline/h3/wave9/*.test.mjs pipeline/h3/venue/actions.test.mjs pipeline/h3/venue/components.test.mjs pipeline/h3/foot-contact.test.mjs pipeline/h3/foot-audit.test.mjs pipeline/h3/shoe-skin.test.mjs pipeline/h3/film-contact.test.mjs pipeline/h3/wave8.test.mjs pipeline/h3/prop-motion.test.mjs
node pipeline/h3/motion-check.mjs --feet-library --fps 60 --strict-feet
node pipeline/h3/motion-wave9.mjs
Get-ChildItem -Directory episodes/_h3_wave9_* | ForEach-Object {
  node pipeline/h3/motion-check.mjs $_.FullName --fps 60 --strict-feet
  if ($LASTEXITCODE) { throw $_.Name }
  node pipeline/h3/build.mjs $_.FullName
  if ($LASTEXITCODE) { throw $_.Name }
}
```

Lệnh tạo demo ghi lại JSON của sáu thư mục thử trong `episodes/`. Lệnh build tạo bản xem trực tiếp. Video MP4 là sản phẩm render riêng trên máy và nằm ngoài Git.
