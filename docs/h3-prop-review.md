# H3 • Kế hoạch và nghiệm thu diễn xuất với đạo cụ

Làm tuần tự. Mỗi bước phải qua thử nghiệm của bước đó và các bước trước trước khi chuyển tiếp. Chỉ thay đổi hoạt hình, giữ nguyên mô hình Atlas và các hành động đã biên đạo.

| Bước | Đầu ra | Điều kiện chuyển bước |
|---|---|---|
| P0 | Một quy ước phân lớp cho Viewer và cảnh tự dựng. Tách quyền điều khiển từng bàn tay. | So sánh cùng clip, thời điểm, rig. Kiểm tra tay bận, lớp trống và clip đổi phạm vi. |
| P1 | Kiểm tra cổ tay và tiếp xúc trên rig D, làm mềm đoạn nối của tay áo, giữ điểm đã khóa. | Đo trên rig thật và kiểm tra hình trước/sau, không làm lệch điểm tiếp xúc hoặc biến dạng khớp. |
| P2 | Rà lại bốn nhóm đạo cụ, bổ sung tư thế đời thường còn thiếu và phân biệt hai bên. | Mọi clip trong bảng phải tồn tại, chạy ra tư thế hữu hạn. Kiểm tra cả hai tay và ngoại lệ đạo cụ đã cất. |
| P3 | Chuyển trạng thái, nhường tay, phục hồi sau hành động, đồng bộ với di chuyển. | Chạy đứng, đi, chạy, ngồi. So sánh tua ngược, các mốc giao nhau, kiểm tra không giật hoặc giữ lớp cũ. |
| P4 | Sáu sắc thái, nhịp thở, thay đổi trọng tâm, độ trễ theo trọng lượng. | Kiểm tra tính xác định, pha khác nhau theo nhân vật, biên độ có giới hạn và không trượt chân. |
| P5 | Công cụ duyệt nhiều góc, so sánh và cảnh báo hình học. | Kiểm thử tự động, mở lại Viewer, kiểm tra khung hình và thao tác desktop, mobile, bàn phím, lỗi và phục hồi. |
| P6 | Khiên và đạo cụ ở tay còn lại. | Tái hiện trên cảnh biên dịch, sửa tiếp xúc từng tay, đối chiếu Viewer với cảnh thật rồi kiểm tra hồi quy. |

## P6 · Trình tự kiểm tra

1. Đo cả hai tay từ khung đầu trên cảnh biên dịch với khiên trong hoặc tròn, tay phải trống, cầm bộ đàm hoặc đèn pin. Ghi lại lỗi trước khi sửa.
2. Giữ phạm vi điều khiển riêng cho từng tay. Kiểm tra tư thế đầu, chuyển động nâng và hạ, tua ngược, một lớp diễn xuất thân và các động tác nền. Giữ nguyên ngưỡng cảnh báo.
3. Trong Viewer, khi chọn khiên mới hiện loại khiên và vật ở tay phải. Đổi một lựa chọn sẽ dừng phát, giữ thời điểm, tải các mô hình cùng lúc và chỉ hiện kết quả mới nhất. Khi lỗi cho phép thử lại cả bộ. Đồng bộ góc nhìn, hai điểm chạm và cảnh báo trên máy tính lẫn điện thoại.
4. Đối chiếu với kết quả biên dịch, chạy lại bộ kiểm thử và kiểm tra hình ảnh, bàn phím, màn hình hẹp, lỗi tải và chuyển lựa chọn nhanh.

## Luồng duyệt

Chọn nhân vật, đạo cụ, trạng thái, chuyển động và sắc thái. Cập nhật cùng lúc các góc nhìn, thời gian và cảnh báo từ một mẫu animation. Phát chậm, tạm dừng, tua, đổi góc, bật điểm tiếp xúc hoặc so sánh ở cùng thời điểm. Desktop hiển thị các góc cạnh nhau, điện thoại ưu tiên khung hình và điều khiển cảm ứng. Tải cục bộ có trạng thái chờ, báo lỗi và thử lại. Chỉ giữ kết quả mới nhất. Không gửi dữ liệu, không thay đổi tập phim.

## Kết quả ngày 13 tháng 12 năm 2026

| Giai đoạn | Kết quả |
|---|---|
| P0 | Đạt. Hai bài kiểm tra phân lớp và bàn tay. Viewer và compiler dùng cùng clip và quy tắc phân lớp. |
| P1 | Đạt. 12 bài tích lũy gồm khớp, tay áo, bảo toàn vị trí và hướng tiếp xúc. |
| P2 | Đạt. 14 bài tích lũy. Có thêm 32 clip cho 8 món đồ, mỗi món hai bên và hai trạng thái. |
| P3 | Đạt. 16 bài tích lũy. Có kiểm tra nhường tay, phục hồi và tua lại trên bốn nền chuyển động. |
| P4 | Đạt. 17 bài tích lũy. Sáu sắc thái, kiểm tra chân và biến thể theo nhân vật. |
| P5 | Đạt. 41 bài gồm hồi quy khớp, chân, diễn xuất và 10.608 lần lấy mẫu với rig D. |
| P6 | Đạt. 93.960 khung hình từ cảnh biên dịch và 17.328 mẫu bổ sung cho sáu sắc thái trong Viewer. Đối chiếu cả hai tay khi chuyển tư thế và tua ngược. |

Mở bằng **Mo H3 Viewer.bat**, chọn **Cầm nắm & đạo cụ** hoặc vào [trang duyệt](http://localhost:4318/viewer/props.html). Chọn **So sánh** để kiểm tra cùng khung hình. Cột trái mô phỏng lớp gốc khi tắt hiệu chỉnh trên rig hiện tại. Đây không phải bản lưu nguyên engine cũ. Bật **Cận tay** để xem rõ khớp. Đổi cấu hình sẽ tạm dừng tại thời điểm hiện hành.

- Trên cảnh mới, các đoạn tự sinh có trường clipMask để engine theo phạm vi của clip. Khi tay kia đang bận, trường này tắt và mỗi tay giữ lớp riêng. Các cảnh cũ đã đóng gói cần biên dịch và dựng lại để nhận thay đổi.
- Trường motion.propMood nhận relaxed, alert, tense, startled, exhausted hoặc injured. Nếu bỏ trống, tư thế quyết định sắc thái. Nhịp thở và độ trễ theo trọng lượng là điều chỉnh diễn xuất theo thời gian, không mô phỏng động lực học vật rắn.
- Bài kiểm tra chính dùng trang phục người sống sót, 17 mẫu, 4 động tác nền, 11 mốc tư thế và 145 mốc từ 0 đến 6 giây ở 24 hình/giây. Thùng có cùng tư thế cho cả hai trạng thái. Bài kiểm tra lỗi nhân tạo kiểm tra cả nhảy khung và xung đột lớp.
- Cảnh báo dựa trên góc khớp, tâm bàn tay, điểm neo nếu có, khoảng cách đến vùng bao và các điểm thăm dò ở đầu, thân, cẳng tay, ba lô, đùi, gối và cẳng chân. Khi mỗi tay cầm một món, mỗi mô hình còn được kiểm tra với lòng bàn tay bên kia. Phép đo không bao phủ từng ngón tay, nếp vải, mọi cặp bề mặt đạo cụ hay tương tác với môi trường.
- Đã thử bằng Chrome qua Playwright ở 320, 375, 390, 768, 1024 và 1350 px, gồm chuyển trang từ Viewer, bàn phím, tua, tốc độ, lỗi tải, thử lại và phản hồi cũ khi đổi món.

## P6 · Khiên và tay phải

Chọn **Nghỉ bên vai** để xem tư thế trò chuyện. Từ chính diện chỉ thấy cạnh khiên bên vai trái, mặt và ngực nhân vật để thoáng. Từ góc bên thấy cả mặt khiên. Khi đổi lượt nói, tay trái vẫn bám tay cầm và cẳng tay vẫn tì vào đệm.

Trong Viewer, chọn **Khiên**, chọn **Loại khiên** và **Tay phải**, rồi chọn **Chuyển qua lại**. Hai lần đổi tư thế bắt đầu ở giây 1,50 và 4,30. Bật **Điểm chạm** và **Cận tay** để xem đồng thời cả hai bàn tay. Trên điện thoại, trang mở ở góc ¾, có thể đổi sang ba góc hoặc so sánh.

Khiên luôn ở tay trái khi sẵn sàng. Kiểm tra nắm tay ở tay cầm, cẳng tay sát đệm và mép dưới cách đầu gối. Khi đi và chạy, nhìn từ phía trước để so độ cao cổ tay với khuỷu tay ngay dưới vai trái. Nhìn từ bên cạnh để kiểm tra khiên vẫn dựng dọc lúc thân chúi về trước. Khi đeo lưng, tay trái được tự do. Lúc chuyển trạng thái, xem khiên đi vòng ngoài vai trái và quai khép quanh tay áo. Thử tua ngược qua cả hai mốc. Xem [quy tắc gắn khiên](h3-stance-carry.md).

- Cảnh biên dịch gồm 2 loại khiên × 9 lựa chọn tay phải × 3 trang phục × 4 động tác nền × 3 chế độ × 145 mốc ở 24 hình/giây. Tay phải để trống hoặc cầm thường một trong tám món gồm đèn pin, bộ đàm, điện thoại, chai nước, chìa khóa, túi, can và cờ lê. Không còn cảnh báo trong bộ này. Khi đã nắm, tâm tay cách điểm neo dưới 0,000001 m trên rig. Kiểm tra riêng khoảng cách từ trục cẳng tay tới đệm.
- Bài bổ sung dùng khiên và bộ đàm với trang phục người sống sót, 2 loại khiên × 6 sắc thái × 4 động tác nền × 361 mốc ở 60 hình/giây. Từng tổ hợp khác cần kiểm tra riêng khi dựng cảnh.
- Đã thử đổi hai mẫu, chọn bằng bàn phím, phát, tua, tải chậm, lỗi mô hình thứ hai, thử lại và loại phản hồi cũ trên Chrome. Kiểm tra bố cục ở 320, 375, 390, 600, 768, 1024 và 1390 px.

## Chạy lại

Từ thư mục dự án, chạy các lệnh sau.

    node --test pipeline/h3/prop-pair.test.mjs pipeline/h3/prop-motion.test.mjs pipeline/h3/prop-audit.test.mjs pipeline/h3/arm-joints.test.mjs pipeline/h3/foot-contact.test.mjs pipeline/h3/film-contact.test.mjs pipeline/h3/character-life.test.mjs pipeline/h3/body-audit.test.mjs
    node pipeline/h3/viewer.mjs --port 4318

Không cần cài thêm gói. Trang duyệt dùng Three.js và mô hình cục bộ đã có.
