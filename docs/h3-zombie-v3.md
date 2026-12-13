# H3 Zombie V3

Xem [Tối ưu đám đông Z7–Z12](h3-zombie-performance.md) để chọn mức chi tiết và đọc số đo hiện tại.

Xem [Trang phục và nhận diện zombie](h3-zombie-wardrobe.md) cho các bước Z6.1–Z6.8, gồm kiểu miệng, đồng phục, sự kiện mất phụ kiện và phân bổ vai theo phòng. Số đo ở trang này thuộc bản Z6 trước khi thêm trang phục theo địa điểm.

H3 Film dùng chung rig D cho zombie có vai riêng và đám đông ở cự ly gần. Mục tiêu là giữ được nhân vật qua các lần đổi cỡ cảnh, đồng thời cho người xem nhận ra lúc zombie nghe động, đuổi theo hoặc ngừng hoạt động.

## Cách dùng trong cảnh

- Bật `world.look.mode = "film"`. Khi biên dịch vai zombie, giữ nguyên ID giữa các cảnh. [Bộ chọn ngoại hình](../channel/h3/engine/zombie-looks.js) chỉ điền phần còn thiếu sau khi đọc mô tả. Khi cần khớp tuyệt đối giữa hai cảnh, dùng lại dữ liệu cast đã chốt.
- Với đám đông, giữ nguyên ID nhóm và thứ tự thành viên. Kiểu tóc và phom áo dựa trên cặp `crowdId`, `localIdx`. Giữ nguyên seed và thông số nhóm để giữ màu, chiều cao và chuyển động. Với nhân vật cần theo dõi lâu, dùng `handoffs` trỏ tới vai có ngoại hình xác định.
- Trong cấu hình rig của zombie Film, có thể chọn tông da bằng `zTone` từ 0 đến 3, mẫu nứt bằng `zCrack` và mẫu gấu áo rách bằng `zTear` từ 0 đến 5. Đây là chỉ số mẫu. Vết rách chỉ áp dụng cho trang phục có hỗ trợ mép rách. Không có cơ chế tự phân hủy theo ngày.
- Để biến đổi tại chỗ, bắt đầu bằng vai người sống. Clip phát `turn_pale` rồi `turn_dead`. Nhân vật giữ tóc, kính và quần áo. Cảnh biến đổi dùng tông da chuyển tiếp mặc định. Các biến thể da và vết rách của vai zombie có sẵn không tự áp lên áo quần người sống.

## Sáu giai đoạn đã kiểm tra theo thứ tự

| Giai đoạn | Kết quả | Kiểm tra |
| --- | --- | --- |
| Z1 · Nhận diện | Tái sử dụng rig theo đúng ngoại hình. Vai có cast riêng giữ phom và chiều cao trước khi tách khỏi nhóm. | Gần → trung → gần, đổi thứ tự cấp rig, tua qua mốc chuyển vai |
| Z2 · Trạng thái | Thêm `infected`, `dead_idle`, `dead_alert`, `dead_chase`. Giữ các nét vồ, cắn, mất thị lực và nhắm mắt. | Bảy nét mặt, chuyển đổi rồi tua ngược, kiểm tra ánh mắt |
| Z3 · Biến thể | 12 phối hợp tóc và trang phục, 8 phom, 16 màu áo, 4 tông da, 6 mẫu nứt, 6 mẫu rách và 5 mức chiều cao cho vai riêng. | Hai nhóm sáu mẫu, kiểm tra mặt trước và lưng |
| Z4 · Cự ly | Sáu phối hợp cho đám đông Film. Mức trung dùng chung hình học theo mẫu, cấp vùng lưu xương theo số thành viên. Mức xa dùng ảnh tóc và mắt đơn giản hóa. | Gần, trung, xa, tắt ánh mắt rồi quay lại gần |
| Z5 · Diễn xuất | Hai kiểu lê bước chiếm tổng 35%, đứng chờ 25%, lắng nghe 15%, kéo chân 15%, đảo mắt tìm hướng 10%. Dáng và ngoại hình được chọn độc lập. | Kiểm tra hướng quay đầu, chân trụ, độ trễ phản ứng và hai cảnh mô phỏng |
| Z6 · Nghiệm thu | Dựng 12, 96 và 384 thành viên, kiểm tra ánh sáng ngày, ngược sáng, góc rộng, phản ứng và tua. | Dựng lại cảnh Film có chuyển vai, kiểm tra HyperFrames, xuất và giải mã 420 khung hình |

Mức gần dùng rig đầy đủ. Khi hết chỗ gần, thành viên thường còn trong khoảng trung được vẽ bằng instancing. Vai đã có ngoại hình riêng dùng rig đầy đủ trong phạm vi hiển thị, có thể làm số rig vượt `maxNear`. Ở xa, tóc trở thành mảng màu trên đầu và độ chi tiết quần áo giảm.

## Kết quả đo tại 1280 × 720

Đo trên WebGL trong cảnh thử riêng. Mỗi dòng lấy trung vị 7 lần cập nhật và vẽ ở góc ban ngày sau khi khởi động, có đồng bộ bằng `readPixels`. Cấu hình thử dùng `maxNear = 16`, `lodDist = [8, 80]`, `midDist = 19` để thấy đủ ba mức. Số lượng là số thành viên chuyển cho bộ dựng, có thể bao gồm người ngoài khung hình.

| Bản | Gần / trung / xa | Tam giác | Lượt vẽ | Texture xương (byte) | ms/khung |
| --- | --- | ---: | ---: | ---: | ---: |
| V3 · 12 | 12 / 0 / 0 | 1 003 618 | 159 | 25 472 | 3,7 |
| Trước · 96 | 16 / 80 / 0 | 7 591 582 | 216 | 608 256 | 8,3 |
| V3 · 96 | 16 / 80 / 0 | 3 677 106 | 273 | 203 968 | 10,2 |
| Trước · 384 | 16 / 155 / 213 | 14 223 114 | 234 | 2 433 024 | 12,9 |
| V3 · 384 | 16 / 154 / 214 | 6 484 226 | 291 | 815 552 | 15,4 |

Ở 384 thành viên, số tam giác giảm khoảng 54% và dung lượng texture xương giảm 66,5%. Số lượt vẽ tăng 57 và thời gian trung vị tăng 2,5 ms. Nếu cần tối ưu tiếp, ưu tiên gộp lượt vẽ ở mức trung rồi đo lại cùng góc máy. Phép đo chỉ tính bộ nhớ của texture xương, chưa đo tổng VRAM hay tốc độ xuất cả tập. Bản đối chiếu được lưu trước cả một số thay đổi song song của rig người sống.

Hai cảnh mô phỏng 60 và 66 thành viên có 0 khung lệch khi tua và 0 cặp dưới ngưỡng khoảng cách của bộ kiểm tra. Ở cảnh Film chuyển vai, khung 9,95 giây trước và sau khi tua khớp hoàn toàn. Trong ba bài đo WebGL, độ lệch lớn nhất khi trở về góc ban ngày là 1/255.

## Chạy lại

Từ thư mục gốc, chạy các kiểm tra sau.

```powershell
node --test pipeline/h3/zombie-*.test.mjs pipeline/h3/character-*.test.mjs pipeline/h3/film-*.test.mjs pipeline/h3/cutaway-extension.test.mjs
node pipeline/h3/crowd-check.mjs episodes/_h3_crowd_test
node pipeline/h3/crowd-check.mjs episodes/_h3_crowd_living_test
```

Bộ hình, dữ liệu đo, bản sao cảnh thử và video nằm trong thư mục cục bộ `scratchpad/h3-z3-review/` ngoài Git. Khi còn thư mục này, có thể chạy lại từng phép đo GPU bằng các lệnh sau, thay `Z6-384` bằng `Z6-12` hoặc `Z6-96` theo quy mô.

```powershell
node pipeline/lib/gpu-guard.mjs run --what "H3 Zombie 384" -- python scratchpad/h3-z3-review/review.py Z6-384
node pipeline/lib/gpu-guard.mjs run --what "H3 Zombie movie" -- python scratchpad/h3-z3-review/reel.py
```

Video duyệt 14 giây gồm nhóm 12, cảnh chuyển vai và biến đổi trong nhà, nhóm 96 rồi nhóm 384. Các cảnh đám đông dùng nền thử để dễ so sánh dáng. Các tập đã xuất vẫn giữ nguyên. Biên dịch lại để áp dụng lựa chọn ngoại hình tự động mới cho vai chưa được chốt.
