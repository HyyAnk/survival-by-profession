# H3 Film · Đám đông Z7–Z12

## Chọn cấu hình cho cảnh

Giữ `maxNear: 6` khi nhân vật nền có thể đi sát ống kính. Để dành rig đầy đủ cho các vai riêng trong cảnh đông, đặt `maxNear: 0` cho tất cả các nhóm zombie nền. Mức trung vẫn có xương, biểu cảm và đồng phục. Bàn tay, giày, nếp áo và chi tiết mặt được giản lược. Không dùng thiết lập này để thay vai diễn cận mặt.

`maxNear` là giới hạn dùng chung theo loại người sống hoặc zombie. Bộ dựng lấy giá trị lớn nhất của các nhóm cùng loại và giới hạn ở 16. Vai có `actorLook` dùng rig riêng ngoài số này cho tới khi chuyển vai. Nhân vật được khai báo trong cast vẫn do bộ dựng diễn viên quản lý. Màu, nghề và trang phục của nhân vật đã có danh tính được ưu tiên.

## Quy tắc và kiểm tra từng bước

| Bước | Thay đổi | Kiểm tra trước khi chuyển bước |
| --- | --- | --- |
| Z7 | Dùng chiều cao chiếu lên khung hình, tiêu cự, độ phân giải và tỷ lệ người | 58 bài qua. Góc rộng, tele, rất xa và quay lại góc đầu |
| Z8 | Chỉ cập nhật chuỗi khớp ảnh hưởng đến lưới, phụ kiện và bóng tiếp xúc. Nội suy chân trụ từ 128 mẫu mỗi chu kỳ đi lê và đuổi | 59 bài qua. So sánh trên 1.062 mẫu, sai số độ cao dưới 2 mm. Giữ diễn xuất thân trên riêng |
| Z9 | Gộp biểu cảm và ánh mắt theo mẫu mặt, ghép các chi tiết trái phải cùng vật liệu, chỉ truyền phần thuộc tính instance đang dùng | 59 bài qua. Cảnh 384 giảm từ 261 xuống 227 lượt vẽ ở bước này. Quần áo bệnh viện ở mức trung dùng lưới nhẹ hơn |
| Z10 | Bỏ dựng hình ngoài khung sau khi lấy trạng thái mô phỏng. Kiểm tra cả hướng chiếu của bóng | 60 bài qua. Khi lia máy, 362/384 thành viên nằm ngoài vùng cần vẽ. Trở về góc chính khớp từng pixel |
| Z11 | Giãn thời điểm đổi mức theo từng người, khớp chân rig D, sửa đường nối tóc phía gáy, giảm sáng mắt từ xa, thay đổi dáng vai và giảm trùng kiểu ở vị trí xuất phát | 61 bài qua. Đối chiếu trước, sau, toàn cảnh, trang phục và chuyển vai |
| Z12 | Dựng lại các cảnh, đo hai phiên bản và kiểm tra tua | 177 bài H3 qua, gồm 63 bài nhân vật và zombie. Video 1080p dài 24,2 giây, giải mã đủ 726 khung |

Các mức danh nghĩa là trên 250 pixel cho rig đầy đủ, từ 100 pixel cho rig dùng chung, từ 40 pixel cho mô hình phân khớp và dưới 40 pixel cho hình thể tối giản. Chiều cao tham chiếu là dáng đứng. Mỗi người có hệ số cố định lệch tối đa 6% để cả hàng không đổi mức cùng lúc. Vẫn có thể thấy thay đổi đường viền khi một người vượt ngưỡng. Các động tác đặc biệt như ngã và nằm bất động luôn giữ ít nhất mô hình phân khớp.

`lodDist[1]` giới hạn phạm vi hiển thị, mặc định 80 m. `midDist` nếu khai báo sẽ chặn mức trung ở cự ly đó. Đặt `screenLod: false` để dùng cự ly gần trong `lodDist[0]` và cự ly trung mặc định 40 m. Cách gọi cũ chỉ truyền vị trí máy quay và chế độ Ink tiếp tục dùng cự ly. `frustumCull: false` tắt việc loại theo khung hình cho từng nhóm. Khi có phản chiếu nước, cấu hình phản chiếu vũng nước, mưa, tuyết hoặc đèn cục bộ đổ bóng, hệ thống giữ cả nhân vật ngoài khung trong phạm vi hiển thị.

## Số đo ngày 13/12/2026

WebGL trên RTX 3050, Chrome headless qua ANGLE D3D11, khử răng cưa bật. Ghi thời gian cập nhật đám đông, vẽ và đồng bộ bằng `readPixels`. Mỗi góc có 12 khung khởi động và 35 mẫu đo. Bảng dùng trung vị lượt nhìn chính đầu tiên ở 1280 × 720, đơn vị ms/khung. Bản trước và sau với 16 rig gần được chạy nối tiếp theo từng quy mô. Hai cột 6 và 0 là các lần chạy bổ sung. Mục tiêu áp dụng cho trung vị.

| Zombie | Trước, 16 | Sau, 16 | Sau, 6 mặc định | Sau, 0 nền | Mục tiêu |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 12 | 6,0 | 6,3 | 5,2 | 3,8 | ≤ 4 |
| 96 | 14,2 | 10,2 | 9,3 | 6,7 | ≤ 8 |
| 384 | 26,5 | 15,4 | 12,0 | 11,2 | ≤ 12 |
| 768 | 42,5 | 16,3 | 14,8 | 15,4 | ≤ 20 |
| 1.024 | 42,2 | 16,8 | 15,8 | 15,5 | ≤ 28 |
| 96 bệnh viện | 17,3 | 11,9 | 10,9 | 7,4 | Đo riêng |

Với 16 rig gần, cảnh 12 người vẫn vẽ 159 lượt, toàn bộ ở mức đầy đủ. Lần đo này chậm hơn 0,3 ms. Ở 384 người, CPU cập nhật đám đông giảm từ 13,7 xuống 3,4 ms, số tam giác từ 12,67 triệu xuống 7,51 triệu. Cảnh bệnh viện giảm từ 12,06 triệu xuống 5,14 triệu tam giác. Sai lệch tối đa khi quay lại góc chính là 1/255 mỗi kênh.

Tốc độ dao động giữa các lần đo. Với 384 người và 6 rig gần, p95 là 31,4 ms. Các con số trung vị không đảm bảo mọi khung đều đạt mốc. Bài đo riêng không bật bóng bản đồ hoặc bộ tổng hợp Film. Không dùng kết quả này để suy ra thời gian xuất cả tập.

### Bellhaven ở 1920 × 1080

Dùng cùng bản thành phố `BEL_downtown`, 96 zombie công sở, 1 vai chính, `maxNear: 8`, khói, bóng 2048 và bộ tổng hợp Film. Chỉ thay các mô-đun nhân vật giữa hai lượt. Tắt phần thành phố xa, dữ liệu bóng địa hình dựng sẵn và phản chiếu nước. Trung vị giảm từ 46,6 xuống 28,7 ms, p95 từ 52,3 xuống 32,1 ms. Phép đo gồm cập nhật và vẽ đồng bộ, chưa tính mã hóa video.

Tua lại trên phố, cảnh biến đổi và bốn bối cảnh trang phục cho sai lệch trung bình bằng 0 ở các khung kiểm tra. Ba cảnh mô phỏng 60, 66 và 96 thành viên có 0 khung trạng thái lệch và 0 cặp đứng quá gần theo ngưỡng của `crowd-check`.

## Chạy lại

Từ thư mục gốc, dùng môi trường Python của H3 có Playwright và Pillow, cùng FFmpeg trong PATH.

```powershell
node --test pipeline/h3/*.test.mjs pipeline/h3/compile/*.test.mjs
node pipeline/h3/crowd-check.mjs episodes/_h3_crowd_test
node pipeline/h3/crowd-check.mjs episodes/_h3_crowd_living_test
node pipeline/lib/gpu-guard.mjs run --what "Crowd 720p" -- python pipeline/h3/crowd-benchmark.py --max-near 6 --out scratchpad/crowd-review
```

Để đo ghép cặp, thêm `--before` kèm đường dẫn tới thư mục engine đã lưu và đặt cùng `--max-near` cho cả hai. Kết quả bao gồm JSON từng góc, ảnh PNG và video thử 384 người. Bộ đo báo lỗi nếu mất thành viên, WebGL báo lỗi hoặc lệch trên 2/255 khi tua lại.

Bản duyệt cục bộ nằm ngoài Git tại `scratchpad/h3-z7-opt/`. Video tổng hợp là `Z12-film.mp4`. Các tệp `before-*.json`, `Z12-*.json`, `default/` và `background/` lưu số đo. Thư mục `street/` giữ cảnh Bellhaven đã dựng. Các tệp `Z7.mp4` đến `Z12.mp4` lưu góc máy di chuyển ở từng bước.
