# W0 và W11 · Langwick × Linden

Xem tiếp [B2 · Vỉa hè bất đối xứng và sân đón](world-w11-b2.md).

Bản thử ngày 13/12/2026 trên nhánh `codex/w11-langwick`. Đây là mốc duyệt tỷ lệ phố tại Bellhaven của [đề xuất V3](world-v3-proposal.md). Chưa phát hành Atlas V3. Dùng layout W5 của V2 làm đầu vào cố định, giữ nguyên mạng đường, seed 1, khung 1.600 × 1.100 m và vị trí giao lộ (569,09 m, −386,42 m).

## Kết quả

| Bản | Langwick | Linden | Diện tích bốn lô giảm | Tam giác đường | Trung vị / p90 |
|---|---|---|---:|---:|---:|
| [A](http://127.0.0.1:16589/channel/h3/viewer/world.html?exact=1&mode=walk&cam=485,23,-382,585,26,-381&hour=11&layout=BEL_downtown_w5) | 22 m, 4 làn | 22 m, 4 làn | 0 | 292.318 | 12,4 / 15,1 ms |
| [B](http://127.0.0.1:16589/channel/h3/viewer/world.html?exact=1&mode=walk&cam=485,23,-382,585,26,-381&hour=11&layout=BEL_W11_B) | 32 m, 6 làn | 26 m, 4 làn | 5.152,64 m² | 297.549 | 12,1 / 12,7 ms |
| [C](http://127.0.0.1:16589/channel/h3/viewer/world.html?exact=1&mode=walk&cam=485,23,-382,585,26,-381&hour=11&layout=BEL_W11_C) | 36 m, 6 làn, đảo 4 m | 26 m, 4 làn | 6.937,28 m² | 298.047 | 11,9 / 12,9 ms |

**Đề xuất B cho Langwick.** C dùng thêm 1.784,64 m² cho cùng 20 m xe chạy. Tách hai chiều bằng dải giữa hợp với các trục cảnh quan có mặt bằng rộng. Diện tích tính theo ranh lô đã lùi, kể cả khoảng trống bên đoạn thu làn. Đây không phải toàn bộ diện tích mặt đường trải nhựa.

[Ảnh so sánh](<F:/1a Cursor Project/Survival by Profession/scratchpad/w11-langwick/Langwick-ABC.jpg>) · [Video 21 giây](<F:/1a Cursor Project/Survival by Profession/scratchpad/w11-langwick/Langwick-ABC.mp4>) · [Ranh lô](<F:/1a Cursor Project/Survival by Profession/scratchpad/w11-langwick/Lo-dat.png>) · [Các khung gốc](<F:/1a Cursor Project/Survival by Profession/scratchpad/w11-langwick/frames>) · [Hồ sơ kiểm tra](<F:/1a Cursor Project/Survival by Profession/scratchpad/w11-langwick/qa>)

Chụp trực tiếp từ H3, 1920 × 1080, 11 giờ, trời quang, kiểu tranh vẽ và viền mặc định. Video không âm thanh gồm 3 lượt 140 m, mỗi lượt 168 khung tại 24 fps. Máy cao 2,75 m, lệch tim 4,8 m, FOV dọc 54°. Đo 60 lần render tại góc tiến vào nút sau khi làm nóng, gọi gl.finish mỗi khung. Số liệu dùng để phát hiện tăng tải trong lần thử này. Chênh lệch vài ms giữa các lượt chưa đủ để kết luận phương án nào nhanh hơn.

## Phạm vi đã kiểm tra

- W0 lưu dấu SHA-256 của 9 tệp đầu vào, phiên bản mã gốc, khung tọa độ và kết quả B/C trong `channel/atlas/build/trial/w11/manifest.json`. Kiểm tra 109 ánh xạ địa điểm, 4 địa điểm featured của H3-E903 và 3 tuyến V2 dài 6,84 / 11,77 / 16,14 km. B và C không đổi tim đường hoặc đồ thị định tuyến.
- W11 thử mặt cắt đối xứng trên hai đoạn thẳng. Langwick giữ đủ bề rộng trong 312 m và thu dần 60 m mỗi đầu. Linden giữ đủ bề rộng trong 78 m và thu dần trước hai nút tiếp theo. Hai bên đều có hè 6 m tại đoạn mở rộng. Bố trí lại vạch hướng đi, đèn, biển, bó vỉa, ram dốc và điểm đặt nhân vật. Hai làn ngoài cho phép đi thẳng hoặc rẽ.
- Giữ đủ 84 tòa nhà và một bãi xe trên các lô BEL-FIN-0437, 0441, 0450, 0451. Đổi kích thước theo bước của từng mô hình, giữ số tầng và seed. Tám khối tạm trong bốn lô được thu thêm 10% mỗi chiều để chừa khoảng ghép nhà. Dời 140 vật thể vỉa hè và loại 5 khỏi vùng nút ở B, tương ứng 139 và 6 ở C.
- Cả ba bản không thiếu mô hình và loader không loại tòa nhà nào. Cùng tồn tại một khối đế Bellhaven Tower ở BEL-FIN-0605 vượt ranh và lấn đường, ngoài khu thử. Loader cắt khối đế này và lọc 3 đạo cụ trên mỗi bản. Để W12 xử lý công năng ngân hàng và tháp.
- Chỉ thử giao lộ cùng mức. Chưa áp dụng vào máy sinh toàn vùng, cầu, hầm, luồng xe, cảnh phim hoặc các thành phố khác. Đảo lát đá là mặt đi bộ nhô cao. Chưa mô phỏng xe leo lề. Dùng lại cảnh xa và bóng địa hình V2 vì vùng đổi nằm trong khu gần và địa hình không đổi.

## Dựng lại

Chạy tại worktree thử, với thư mục nguồn riêng chứa layout và dữ liệu cảnh xa, bóng địa hình của W5. Trình tạo chỉ ghi vào thư mục build của worktree thử. Nếu thay phiên bản đầu vào, tạo một worktree thử mới để giữ đối chứng.

```powershell
node pipeline/atlas/w11/build.mjs "F:/1a Cursor Project/Survival by Profession"
node --test pipeline/atlas/w11/pilot.test.mjs
node pipeline/atlas/blocks.mjs BEL_downtown_w5 --check
node pipeline/atlas/blocks.mjs BEL_W11_B --check
node pipeline/atlas/blocks.mjs BEL_W11_C --check
```

Kết quả 6/6 bài kiểm tra đạt, không bỏ qua. Đã chạy kiểm tra cú pháp Node, Prettier cho tệp mới và `git diff --check`. Kiểm tra hình học dùng cả trình dựng Three.js và chỉ mục W5. Tệp thời gian lưu năm góc máy của từng bản. Mở lại viewer khi cần bằng `node pipeline/atlas/world-view.mjs --port 16589` nếu cổng đã trống. Liên kết A/B/C ở bảng trên trỏ tới máy cục bộ.

Để quay lại bản gốc, chọn A hoặc mở viewer ở checkout chính. Không phải phục hồi tệp Atlas.
