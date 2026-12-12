# H3 · Đợt thử 1 trên E902

Bản thử tách biệt, dùng giọng đã thu. Không ghi vào các thư mục tập gốc. Mục tiêu là kiểm tra thời điểm tiết lộ, vị trí người theo bối cảnh và phản ứng với một sự kiện âm thanh. Chỉ hai đoạn ngắn ở đồn và đoạn bản đồ được chọn để duyệt.

## Nguồn và cách chạy

Dùng [lệnh demo](h3-demo.md) để dựng mới. Để kiểm tra riêng đợt 1, chạy từ thư mục gốc của dự án.

```powershell
node pipeline/h3/pilot/prepare.mjs
node --test pipeline/h3/pilot/e902.test.mjs pipeline/h3/pilot/pilot.test.mjs
node pipeline/h3/build.mjs episodes/_h3_pilot/control
node pipeline/h3/build.mjs episodes/_h3_pilot/custody
```

Nguồn là kịch bản và giọng thu trong `episodes/H3-E902_s3_fixture`. Mỗi lần chạy biên dịch lại cảnh 1 và 4, áp dụng dàn cảnh từ `custody-set.mjs` và `custody-performance.mjs`, rồi ghi hai mẫu cùng `analysis.json` vào `episodes/_h3_pilot`. Trình biên dịch mặc định dùng mốc lời cho mã xe được nhắc trong bản thu. Dùng `--no-timed-trackers` khi cần đối chiếu hành vi cũ.

## Phiếu dựng và tiêu chí kiểm tra

| Nguồn | Điều phải nghe và thấy | Điều giữ lại hoặc giới hạn |
|---|---|---|
| s04 · s1_043 · 20,070 s | Người kể miêu tả bản đồ, các điểm xe hiện trên bản đồ | Chưa hiện mã U-9 hay cảnh báo mất tín hiệu |
| s04 · s1_044 · 24,770 s | Teo báo U-9 chưa về, hiện mã xe | Chưa báo mất tín hiệu |
| s04 · s1_045 · 26,573 s | Teo nói định vị đã tắt, hiện cảnh báo | Chưa gắn Danny với xe |
| s04 · s1_046–047 | Nhân vật chính nhận ra xe của Danny, Rhona suy ra Danny còn ở ngoài | Không tự thêm lời, không tự kết luận số phận Danny |
| s01 · s1_002 · 0–6,5 s | Lời mở đầu và hai người ngồi trên băng ghế mới | Hai vị trí ngồi được suy ra từ chiều rộng, tư thế và hướng ghế |
| s01 · s1_007 · 25,2–29,3 s | Tay vươn qua ô cửa, đầu ở phía trong | Đo cả hai mặt cánh cửa với bán kính xương cẳng tay và đầu |
| s01 · s1_008 · 30,080 s | Một tiếng cửa, ba phản ứng cách nhau, nhóm đang bận giữ động tác | Ba người phản ứng do đạo diễn chỉ định. Những người khác không tự động quay lại |

Mốc cho U-9 theo đầu câu của bản thu, chưa căn từng từ. Mốc tiếng cửa là lựa chọn dàn dựng ở đầu câu s1_008. Nguồn tiếng được lấy từ `channel/audio/sfx/el/bay-door-boom.mp3`. Khoảng cách tính bằng mét, đo ở 30 hình/giây. Kiểm tra tư thế theo xương và thể tích gần đúng của rig D. Không dùng kết quả này để kết luận mọi bề mặt da, tóc, ngón tay và quần áo đều không giao nhau.

## Phạm vi đã thử

- Bản đồ ở lớp đồ họa và hai màn hình 3D dùng chung mốc. Nhận biết một mã xe và một số câu báo mất tín hiệu tiếng Anh. Khi có nhiều xe hoặc đại từ mơ hồ cần xem lại bằng tay.
- Ghế đôi và cửa có ô mở được xử lý ở bước chuẩn bị riêng của E902. Bộ điều phối sự kiện sinh hướng nhìn từ danh sách người nghe và báo lỗi nếu có xung đột. Các góc chẩn đoán trong bản thử được chọn bằng tay.
- Chỉ trích các khoảng nửa kín [0, 6,5) và [25,2, 34,6) của s01, [20, 34,4) của s04. Phần giờ phim ở giữa đã được bỏ có chủ ý trong bản soát. Chưa kiểm định toàn Part, chưa có phép thử nối chuyển động sang agent khác, chưa đo mức tiết kiệm token.

Bỏ thư mục thử trong quy trình sản xuất và biên dịch không có cờ thử để quay về luồng cũ. Không cần chuyển đổi truyện hoặc thu giọng lại.
