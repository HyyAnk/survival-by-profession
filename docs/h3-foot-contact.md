# Cổ chân và tiếp đất trong H3

## Cách kiểm tra

Chạy từ thư mục gốc của dự án. Lệnh đầu kiểm tra từng clip độc lập. Hai lệnh tiếp theo kiểm tra cả chuyển động nối cảnh, tiếp xúc và địa hình.

```powershell
node pipeline/h3/motion-check.mjs --feet-library --fps 60 --strict-feet --json feet-library.json
node pipeline/h3/motion-check.mjs episodes/_h3_motion_test --fps 60 --strict-feet --json feet-scene.json
node pipeline/h3/motion-check.mjs episodes/_h3_wave5_moving --fps 60 --strict-feet --json feet-moving.json
node --test pipeline/h3/shoe-skin.test.mjs pipeline/h3/foot-contact.test.mjs pipeline/h3/foot-audit.test.mjs
```

Với `--strict-feet`, lệnh trả mã lỗi khi một chỉ số vượt ngưỡng. Lượt quét thư viện cũng trả mã lỗi nếu có clip không thể chạy. Xem `clips[clip].peaks` trong báo cáo thư viện hoặc `actors[id].feet.peaks` trong báo cáo cảnh. Mỗi đỉnh khác 0 ghi bên chân và thời điểm tính bằng giây.

| Chỉ số | Ngưỡng | Cách đo |
| --- | ---: | --- |
| `rimMm` | 5 mm | Khoảng cách ngang từ tâm miệng giày đến trục cẳng chân sau khi áp dụng góc gập và nghiêng |
| `sinkMm` | 3 mm | Độ xuyên sâu nhất của các đỉnh đế giày GLB so với mặt đỡ |
| `driftMm` | 5 mm | Dịch chuyển ngang giữa hai mẫu liên tiếp khi chân đã khóa hoàn toàn, trừ lúc đang bước hoặc với chân |
| `popDeg` | 14° | Bước đổi góc gập và nghiêng đột ngột lớn hơn 2,2 lần bước lân cận lớn nhất cộng 7° |

Giữ cùng tần số lấy mẫu khi so sánh các lần chạy. Chuyển động lặp được chạy hai chu kỳ. Lớp thân trên và lớp cộng thêm được ghép với tư thế đứng. Clip độc lập không có đủ bối cảnh của từng cảnh phim, đặc biệt khi tương tác với nhân vật khác, xe, thang hoặc mặt đỡ chuyển động. Kiểm tra thêm cảnh đã dựng khi thay đổi các tiếp xúc này.

## Khi thay mẫu giày

- `shoe-skin.js` gắn đế và mũi vào bàn chân, đồng thời cho miệng giày đi theo cẳng chân. Bản đám đông giảm số đỉnh trước khi gắn trọng số. `skinmesh.js` thu nhỏ phần cuối cẳng chân nằm trong giày.
- `foot-contact.js` giữ kích thước và đường bao đế theo hệ tọa độ cổ chân. Đo lại khi thay `shoe.glb`. `motion-ik.js`, dáng đi, cầu thang và bóng tiếp xúc dùng chung kích thước này.
- `foot-audit.mjs` đo trực tiếp trên mẫu giày. Khi đổi chiều cao miệng giày, kiểm tra lại vùng chọn đỉnh và các bài thử cận cảnh cho cả hai bên chân.
