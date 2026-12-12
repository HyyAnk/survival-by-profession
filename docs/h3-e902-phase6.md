# H3 · Đợt 6 · Camera quan sát

## Quy tắc dùng chung

Các cảnh mới đi qua trình biên dịch S3. Góc đặt tay và bộ máy chuyên dụng cho xe vẫn dùng thiết lập đã có. Kiểm tra bố cục áp dụng cho cả góc đặt tay.

| Phần | Quyết định |
| --- | --- |
| 6A | Chọn nhóm cần thấy, lấy mẫu vị trí xuyên suốt hành động, giữ người nghe trong khung khi biết người đối thoại |
| 6B | Chọn một tiêu cự cho cả cú máy. Tính khoảng lùi theo chiều sâu của phòng và khoảng nhân vật tiến về máy |
| 6C | So sánh hai phía trục và hướng đi ở điểm cắt, thử góc khác khi người trong nhóm che nhau và mở khung khi mối nguy thay đổi |
| 6D | Gộp lời đáp hoặc hành động liên tục cùng chủ thể. Giữ điểm cắt khi đổi chủ thể, chuyển hồi tưởng hay có điểm nhấn |
| 6E | Chỉ tự chọn cận mặt cho phản ứng một người có nhãn `beat`, dài 0,75–2,5 giây. Chừa ít nhất 3 giây giữa các lần nhấn. Ngân sách cận và đặc tả là 10% thời lượng |
| 6F | Kiểm tra kích thước chiếu lên màn hình, phần đầu bị cắt, che khuất, cận liên tiếp và các điểm cắt có thể trùng thông tin |

Bộ dựng dùng chiều cao khung theo mét ở vị trí chủ thể rồi chọn ống kính. Trong phòng hẹp có thể dùng 24–28 mm. Khi có chỗ lùi, hệ thống ưu tiên 35 mm cho hành động, 35–50 mm cho đối thoại và tối đa 65 mm cho phản ứng. Nếu khoảng lùi vẫn thiếu, quy trình kiểm tra tường và góc khuất của H3 tiếp tục xử lý.

## Đọc báo cáo

Trong `compile_report.json`, mỗi cảnh có `framing` và `framingWarnings` của bản biên dịch tự động. Với bản đã dàn lại, chạy `cam-gate.mjs` trực tiếp tại thư mục của bản đó. Tần suất mặc định là 4 mẫu/giây. Kiểm thử tích hợp H dùng 30 mẫu/giây.

Cỡ cảnh được ước lượng theo đường kính đầu lớn nhất nhìn thấy chia cho chiều cao hình. Các ngưỡng lần lượt là 12%, 17,5%, 23,5% và 36% để chuyển từ toàn cảnh rộng sang toàn thân, trung rộng, trung và cận. Phép đo sử dụng vị trí khớp, bán kính đầu, đường nhìn qua mô hình tường và độ che giữa các đầu. Đặc tả vật thể dùng nhãn `emphasis: "detail"`. Nếu không thấy đầu và không có nhãn, mẫu vào `unclassified`. Tỷ lệ cận đo được có thể vượt ngân sách do người khác đi sát ống kính. Các cảnh báo này phục vụ duyệt phim. Cần xem hình để đánh giá tay, đạo cụ, mép cửa và các vật cản nhỏ.

## Bản H của E902

[Lệnh demo](h3-demo.md) tạo lại bản G từ nguồn trước khi dựng H trong cùng lần chạy. Dữ liệu H giữ nguyên nhân vật, bối cảnh, khẩu hình, bản thu và tiếp xúc của G. Các góc máy cố định theo vị trí diễn xuất của E902 trong `pilot/phase6.mjs` dùng chung bộ chọn tiêu cự và giới hạn đặc tả. Khi dựng H, lệnh demo dùng góc nghe, tiếng động và nhạc nền của G. Các cảnh khác tiếp tục dựng âm thanh theo camera của chính cảnh đó.

| Diễn biến | G | H |
| --- | ---: | ---: |
| Số cú máy trong 80,964 giây | 29 | 20 |
| Thời lượng trung bình | 2,79 giây | 4,05 giây |
| Đặc tả khe cửa | 4,15 giây | 1,84 giây |
| Cú máy từ 65,61 đến 71,39 giây | 3 | 1 |

Cảnh H giới thiệu hành lang trước khi nhấn vào đôi tay. Cú cắt tại giây 53,78 chuyển từ góc nhìn cửa mở sang trục dọc hành lang để thấy đường chạy. Bộ kiểm tra có thể báo `CAM_REPEAT` vì chủ thể và kích thước gần giống nhau.

```powershell
node pipeline/run.mjs demo H3-E902 --scene 1 --workers 3
$env:H3_DEMO_TAKES = 'episodes/_h3_demo_s1-XXXXXX/takes'
node --test pipeline/h3/camera-direction.test.mjs pipeline/h3/pilot/phase6.test.mjs
node pipeline/h3/cam-gate.mjs "$env:H3_DEMO_TAKES/H" --verbose
Remove-Item Env:H3_DEMO_TAKES
```

Thay `XXXXXX` bằng hậu tố của lần dựng cần kiểm tra. Cảnh 4 trong cùng tập là ví dụ dùng trọn quy trình tự động.
