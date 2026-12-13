# Kiểm tra khớp toàn thân H3

Chạy từ thư mục gốc của dự án với Node.js. Báo cáo JSON cho biết clip, khớp và giây có sai số cao nhất. Lệnh trả mã lỗi khi có clip vượt ngưỡng hoặc không chạy được.

```powershell
node pipeline/h3/body-check.mjs --fps 60 --json body-library.json
node --test pipeline/h3/body-audit.test.mjs pipeline/h3/*-joints.test.mjs
```

Mỗi clip dùng một rig D thật. Clip có tiền tố `z_` dùng zombie, các clip khác dùng người. Dáng chuẩn mặc áo ngắn tay và quần dài. Cấu hình động tác độc lập giống [kiểm tra bàn chân](h3-foot-contact.md), gồm hai chu kỳ cho động tác lặp. So sánh các lần chạy ở cùng tần số, mặc định 60 khung hình/giây.

| Chỉ số | Ngưỡng | Phép đo |
| --- | ---: | --- |
| `fkMm` | 0,01 mm | Khoảng cách giữa 17 điểm trên rig sau khi áp tư thế và kết quả động học thuận (FK) trong hệ tọa độ nhân vật |
| `fkDeg` | 0,01° | Sai lệch hướng của 17 khớp tương ứng, gồm đầu, hai bàn tay và hai bàn chân |
| `helperDeg` | 30° | Bước xoay cục bộ của xương phụ giữa hai mẫu khi khớp điều khiển chỉ xoay tối đa 5° |

Trước khi lấy mẫu, chương trình kiểm tra chỉ số xương và tổng trọng số trên các lưới gắn vào bộ xương tư thế A. Với mỗi xương phụ trong 13 xương ở vai, hông, khuỷu, cổ tay, gối, eo, ngực và cổ, chương trình chọn đỉnh có trọng số cao nhất. Mỗi khung hình phải có hướng xương phụ chuẩn hóa và tọa độ hữu hạn ở các đỉnh này. Khi thay bố cục bộ xương, đồng bộ bảng `drivers` trong `body-audit.mjs` với `rig3.js` và `skinmesh.js`.

Phép kiểm tra xương phụ chỉ tìm chuyển động đột ngột khi khớp điều khiển xoay chậm. Động tác nhanh, tiếp xúc giữa nhiều người, xuyên vải, địa hình và chuyển cảnh cần xem thêm qua cảnh đã dựng. Các bài thử `*-joints.test.mjs` đo độ co của lưới tại những tư thế gập sâu.
