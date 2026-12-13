# W11 · Langwick × Linden · B2

[Đi bộ bên cửa hàng](http://127.0.0.1:16589/channel/h3/viewer/world.html?exact=1&mode=walk&cam=581.204,21.22,-398.912,602.204,21.82,-405.412&hour=11&layout=BEL_W11_B2) · [Đối chứng B](http://127.0.0.1:16589/channel/h3/viewer/world.html?exact=1&mode=walk&cam=581.204,21.22,-398.912,602.204,21.82,-405.412&hour=11&layout=BEL_W11_B) · [Ảnh so sánh](<F:/1a Cursor Project/Survival by Profession/scratchpad/w11-langwick/Langwick-B-B2.png>) · [Video 24 giây](<F:/1a Cursor Project/Survival by Profession/scratchpad/w11-langwick/Langwick-B-B2.mp4>) · [Ảnh gốc và kết quả kiểm tra](<F:/1a Cursor Project/Survival by Profession/scratchpad/w11-langwick/B2>)

Thử ngày 13/12/2026 trên nhánh `codex/w11-langwick`. B2 giữ tim đường, 20 m xe chạy, sáu làn và tổng bề rộng 32 m của B. Hè phía bắc tăng 1 m, phía nam giảm 1 m. Hai đầu Langwick vẫn thu dần về hè 4,5 m trong 60 m mỗi đầu. Linden giữ 26 m và bốn làn. Atlas V2 và các layout A/B/C giữ nguyên.

| Đoạn đủ bề rộng | Sát nhà | Lối đi | Cây và tiện ích | Tổng mỗi bên |
|---|---:|---:|---:|---:|
| Langwick · Bắc, cửa hàng | 2 m | 3 m | 2 m | 7 m |
| Langwick · Nam, văn phòng | 1 m | 2,5 m | 1,5 m | 5 m |
| Linden · Hai bên | 1,5 m | 3 m | 1,5 m | 6 m |

B2 thêm bốn bàn ngoài Mill Street Coffee, ghế và bồn cây trên sân đón, cọc thấp tại Linden, ô cây có song chắn ở hè hẹp, dải lát phân vùng và gạch cảnh báo ở tám đầu dốc. Mặt đi bộ tại vạch sang đường hạ từ 13 cm xuống 2 cm. Điểm đặt nhân vật mặc định nằm giữa dải đi bộ ở đoạn đủ bề rộng, có thể chỉ định khoảng cách khác.

Sân đón của BEL-FIN-0450 sâu 6 m, rộng 25,7 m, nằm trên đất công trình. Cộng hè công cộng, khoảng đi bộ từ mép đường sâu 11 m. Mô hình tháp tạm được giảm chiều sâu từ 34 xuống 28 m, giữ tường sau. Hình thức ngân hàng, mặt kính và thiết kế sảnh dành cho bước kiến trúc. Một khối văn phòng ở BEL-FIN-0441 phải thu thêm một bước 2 m để vừa lô. Giữ 84 tòa nhà, một bãi xe, số tầng, mã sinh và tám khối nền tạm. Tổng đất dành theo ranh bốn lô là 5.158,71 m² so với 5.152,64 m² của B. Chênh 6,07 m² do hai phía có chiều dài ranh khác nhau và làm tròn tọa độ.

## Kiểm tra

- 8/8 bài kiểm tra đạt. Đo lối đi ở hai mép và giữa dải mỗi 0,5 m trên các nhánh đủ rộng, kiểm tra khoảng chiếm chỗ của đạo cụ, tám dốc, vị trí cửa chính của bốn công trình góc, hình học đường và ranh lô. Video đi theo camera cao 1,65 m. Chưa chạy mô phỏng đám đông hay va chạm toàn thân.
- Bốn layout cùng có cảnh báo cũ về khối đế BEL-FIN-0605 vượt ranh và lấn đường ở ngoài khu thử. Không có chồng lấn giữa các khối. B và B2 đều không thiếu mô hình, không loại tòa nhà, cùng cắt một khối đế và loại ba đạo cụ ngoài khu thử.
- Chụp bằng H3 ở 11 giờ, trời quang, tranh vẽ và viền mặc định. Cùng 13 góc máy và hai đường đi bộ. Video 1920 × 1080, 24 khung/giây, không âm thanh, chuyển bản mỗi 6 giây.
- Lượt đo ghép cặp tại góc tiến vào nút, 60 mẫu sau khởi động, trung vị / p90 của B là 31,2 / 34,1 ms và B2 là 33,9 / 39,6 ms. Số tam giác đường tăng từ 297.549 lên 298.538. Chi phí khung hình biến động theo tải máy, cần đo lại trước khi nhân rộng.
- Đối chiếu 9 dấu SHA-256 của nguồn với lần thử A/B/C. B2 ghi riêng `channel/atlas/build/trial/w11/manifest-b2.json`. Không ghi đè manifest cũ.

## Dựng lại trong worktree W11

```powershell
node pipeline/atlas/w11/build.mjs "F:/1a Cursor Project/Survival by Profession" --b2
node --test pipeline/atlas/w11/pilot.test.mjs
node pipeline/atlas/blocks.mjs BEL_W11_B2 --check
```

Bộ kiểm tra tích hợp dùng cả B và C. Nếu dựng từ đầu, chạy lệnh build một lần không có `--b2` để tạo hai đối chứng trước. Mở viewer bằng `node pipeline/atlas/world-view.mjs --port 16589` khi cần.
