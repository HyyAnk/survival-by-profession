# W12 · Langwick × Linden và Bellhaven Tower

Đã tích hợp ngày 13/12/2026 vào khu chuẩn `BEL_downtown` trên `main`. Mở `Mo The Gioi.bat` để đồng bộ và xem bản mới nhất. Bản W12 gồm mặt cắt B2 và các thay đổi ô phố dưới đây. Dữ liệu Atlas V2 và W5 vẫn được giữ nguyên.

[Đứng trước ngân hàng](http://127.0.0.1:4324/channel/h3/viewer/world.html?mode=walk&cam=565.13,22.56,-390.45,542.13,30.06,-364.45&hour=11&layout=BEL_downtown) · [Nhìn từ trên cao](http://127.0.0.1:4324/channel/h3/viewer/world.html?mode=fly&cam=-25,192.14,134,-116,116.14,4&hour=11&layout=BEL_downtown)

[Ảnh B2 và W12](<F:/1a Cursor Project/Survival by Profession/scratchpad/w12-langwick/B2-W12.png>) · [Mặt bằng và số tầng](<F:/1a Cursor Project/Survival by Profession/scratchpad/w12-langwick/Mat-bang.png>) · [Video 24 giây](<F:/1a Cursor Project/Survival by Profession/scratchpad/w12-langwick/Langwick-B2-W12.mp4>) · [30 ảnh gốc](<F:/1a Cursor Project/Survival by Profession/scratchpad/w12-langwick/frames>) · [Dữ liệu kiểm tra](<F:/1a Cursor Project/Survival by Profession/scratchpad/w12-langwick/qa>)

## Bố cục

Giữ nguyên ranh lô đã điều chỉnh ở B2. Langwick rộng 32 m, gồm hè thương mại 7 m, lòng đường 20 m và hè phía ngân hàng 5 m. Linden rộng 26 m, gồm hai hè 6 m và lòng đường 14 m. W12 chia lại phần đất xây dựng bên trong ranh này. Bốn lô góc có 92 tòa nhà và một bãi xe, trong đó có 14 tháp văn phòng.

Ở 0450, thay tháp 39 tầng sát góc bằng Greywater Bank 5 tầng, một lối bên hông và Corner Cup 4 tầng hướng ra Linden. Cửa ngân hàng nhìn ra sân đón sâu 6 m, cộng với hè là 11 m đến mép đường. Ở góc đối diện, nâng nhà Mill Street Coffee từ 2 lên 4 tầng. Hạ hai tháp ở hàng sau xuống 8 và 11 tầng, giữ các đỉnh cao đến 37 tầng ở hai cụm phía nam.

Lô 0605 nằm ngoài giao lộ. Khối đế cũ kéo quá ranh ở đầu nhọn, thiếu thân tháp và bị H3 cắt. Tháp mới đặt ở vùng đủ rộng trong lô, tại x = −116,5 m và z = 4 m trong hệ tọa độ downtown. Tọa độ danh nghĩa của Atlas vẫn giữ nguyên. Đế 46 × 42 m cao 13 m, thân dưới 38 × 34 m, thân trên giật cấp. Tổng cộng 45 tầng, cao 180,3 m đến chóp. Giữ trống lối vào chính giữa hai cánh quảng trường có vườn cây, đài nước, tượng và ghế.

## Đối chiếu sau khi H3 nạp

Các mã bên dưới cùng có tiền tố `BEL-FIN-`. Số lượng tính cả bãi xe, loại trừ đạo cụ và khối tạm. Cả bảy lô đều giữ nguyên ID. Số lượng đọc từ H3 khớp dữ liệu đầu vào của từng bản.

| ID B2 → W12 | B2 | W12 | Khối tạm B2 → W12 | Thay đổi chính |
|---|---:|---:|---:|---|
| 0437 → 0437 | 23 | 27 | 4 → 0 | Thêm bốn nhà ở |
| 0441 → 0441 | 24 | 27 | 4 → 0 | Ba nhà ở và một sân có giàn che trên dải đất sâu 7,9 m |
| 0450 → 0450 | 19 | 20 | 0 → 0 | Greywater Bank, Corner Cup và sân đón |
| 0451 → 0451 | 19 | 19 | 0 → 0 | Điều chỉnh số tầng và khoảng mở giữa các tháp |
| 0605 → 0605 | 0 | 1 | 1 → 0 | Bellhaven Tower và quảng trường |
| 0650 → 0650 | 21 | 21 | 0 → 0 | Quán bar The Anchor |
| 0694 → 0694 | 16 | 16 | 0 → 0 | Nhà hàng Lantern Grill |

Bộ sinh cảnh gần và cảnh xa giờ lấy loại dịch vụ từ chuỗi `service`, sau đó đến `filler.kind` và `type`. Cờ `service: true` từng che công năng ở 0450, 0650 và 0694. W12 dùng lại mô hình `shopfront_walkup` và `office_tower` của City Kit. Một số mặt tiền còn lặp. Sảnh, nội thất và mặt đứng riêng cho ngân hàng chưa nằm trong phạm vi thử này.

## Kiểm tra

- Đối chiếu 17 tệp đầu vào, 109 ánh xạ địa điểm và bốn địa điểm đã khóa. Kiểm tra W11 và W12 đạt 15/15. Dựng lại cho cùng SHA-256 của layout. Không có cặp nhà chồng nhau, vượt ranh hoặc lấn lòng đường trong toàn bộ layout downtown W12.
- Bộ nạp Three.js giữ đủ 1.685 đối tượng xây dựng và bãi xe. Kiểm tra đế, hai đoạn thân và chóp ở cả ba mức chi tiết. H3 không thiếu mô hình, không cắt khối nào và vẫn lọc ba đạo cụ cũ ngoài vùng thử như B2. Hình học đường ở hai bản cùng có 298.538 tam giác.
- Chụp cùng 15 góc máy mỗi bản trong H3 lúc 11 giờ, trời quang. Video không âm thanh, 1920 × 1080, 24 khung/giây, bốn đoạn 6 giây. Mỗi cảnh lần lượt chiếu B2 rồi W12.

## Hiệu năng tại góc tiến vào nút

Đo thời gian dựng khung hình với `gl.finish()` ở 1920 × 1080 sau mười khung khởi động. Mỗi ô là trung vị / p90, đơn vị ms. Các lượt mở Chrome riêng cho từng bản có độ biến động lớn ngay cả với bản B2.

| Thứ tự | Số mẫu mỗi bản | B2 | W12 |
|---|---:|---:|---:|
| B2 → W12 | 60 | 17,1 / 20,0 | 32,0 / 34,7 |
| W12 → B2 | 60 | 32,7 / 34,5 | 37,7 / 47,3 |
| B2 → W12 | 180 | 17,1 / 18,2 | 32,8 / 37,3 |

Để giảm ảnh hưởng của việc khởi động từng trình duyệt riêng, chạy liên tục B2 → W12 → B2 trong cùng một phiên Chrome, 120 mẫu mỗi lượt. Kết quả lần lượt là **18,1 / 20,6**, **16,7 / 18,1** và **17,9 / 19,4 ms**. Ở góc này W12 vẽ 6.843.689 tam giác so với 6.800.570 của B2 (+0,63%), số lệnh vẽ lần lượt là 4.295 và 4.296. Các số này tính trên mọi lượt vẽ của một khung hình trong thư mục `qa/paired`. Lượt đo cùng phiên không tái hiện mức chậm ở những lần chạy riêng. Cần đo thêm trên tuyến di chuyển trước khi áp dụng đại trà.

## Dựng lại

Tại thư mục dự án chính, `Mo The Gioi.bat` tự chạy lệnh dựng đầu tiên khi có `BEL_downtown_w5`. Bản dựng dùng W5 downtown đã duyệt, bóng địa hình W5, `build/lots.json` và sáu tệp `build/streets` khớp `versions/v2`. Các bước B2 và W12 chạy nối tiếp trong bộ nhớ. Không cần tệp thử từ worktree khác. Nếu dữ liệu W5 thay đổi làm mất các công trình được chọn theo mã sinh, phải đối chiếu lại trước khi phát hành.

```powershell
node pipeline/atlas/w12/build.mjs
node --test pipeline/atlas/w11/pilot.test.mjs pipeline/atlas/w12/pilot.test.mjs
node pipeline/atlas/blocks.mjs BEL_downtown_w12 --check
git diff --check
```

Bản chuẩn ở `channel/atlas/build/layout/BEL_downtown_w12.json`. Dùng `trial.lots` và số đo H3 để đối chiếu các công trình, do thống kê của W5 mô tả đầu vào. Cảnh xa và bóng địa hình cùng tên được chuẩn bị trước, sau đó mới cập nhật layout. Trình xem tự nhận thay đổi khi chạy lệnh dựng trong lúc đang mở. Nếu dữ liệu trùng khớp, thời điểm sửa tệp được giữ nguyên để tránh tải lại. URL có `exact=1` và những tập phim đã chỉ đích danh phiên bản cũ vẫn giữ phiên bản đó.
