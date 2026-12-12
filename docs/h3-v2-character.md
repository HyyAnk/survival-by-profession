# H3 01 · Character V2

## Kế hoạch trước triển khai · 12/12/2026

Mục tiêu là đọc rõ nét diễn khi nói, cúi, xoay và di chuyển ở khung 16:9, giữ đầu tròn, thân que, màu nhận diện và đồ mặc trơn. Không thêm chữ, logo, huy hiệu, túi, sọc, phụ kiện, râu hay khối bụng. Dùng ảnh concept làm tham khảo ánh sáng và mảng lớn. Bản Film v1 đang có trong workspace là mốc so sánh.

| Người phụ trách | File độc quyền | Công việc |
| --- | --- | --- |
| Subagent wardrobe | `channel/h3/engine/hair3.js`, `skinmesh.js`, module riêng về tóc/vải nếu cần, `pipeline/h3/character-wardrobe.test.mjs` | Tạo mảng tóc, hướng bắt sáng và nếp vải theo tư thế trên lưới hiện có. Giữ hình dáng, màu và đường lui của GLB, SDF, đồ rách. Kiểm thử CPU. |
| Subagent expression | `channel/h3/engine/character-expression.js`, `pipeline/h3/character-expression.test.mjs` | Thiết kế nét mắt, mày, miệng theo biểu cảm và mức thoại 0–3, giữ kênh chết, kính và trạng thái nhắm mắt. Kiểm thử CPU. |
| Phiên chính | `channel/h3/engine/rig3.js`, `character-material.js`, `crowd.js` khi cần, test tích hợp riêng, tài liệu này và scratch | Nối rig, vật liệu và các mức đám đông, cô lập cache, dựng đối chiếu và đánh giá hình thật. |

### Phụ thuộc và các mốc

1. Lưu riêng engine v1 đang chạy, đọc hợp đồng `shared.cinematic`, cache hình học, `richFace`, `setExpr`, `setTalk`, biến hình từ xương và nhóm instancing. Không sửa motion, speech, director, stage gốc, atlas hay tài liệu chung.
2. Thống nhất với hai subagent các tham số tuỳ chọn mặc định tắt. Film chọn V2 tại lúc tạo nhân vật. Khi tắt, dùng lại đường cũ. Dữ liệu phụ thuộc vào trạng thái hiện tại, không tích phân theo thời gian hoặc dùng ngẫu nhiên mỗi lần dựng.
3. Nối từng phần vào rig D. Kiểm tra cấp gần, trung và xa, đặc biệt shader dùng chung, giới hạn biến hình, màu áo từng người, chuyển sống/chết và phục hồi khi tua ngược. Không tăng lượt vẽ cho từng nếp vải hoặc lọn tóc.
4. Chạy kiểm thử Node cho module mới và Film v1, kiểm tra cú pháp và diff. Dựng bằng H3 trên bản sao JSON trong `scratchpad/h3-v2-character/`. Dùng `pipeline/lib/gpu-guard.mjs` cho mọi lượt GPU. Đối chiếu cùng ánh sáng, ống kính, thời điểm và góc máy, chụp lại sau khi tua.
5. Xem cận mặt, toàn thân, cúi/xoay, người sống và zombie, các cỡ đám đông. Nghiệm thu khi không vỡ hình, không thêm chi tiết bị cấm, chuyển nét thoại rõ, không lẫn cache Film/kiểu cũ, kết quả lặp ổn định và không lỗi shader. Ghi rõ phạm vi mẫu, lệnh chạy, kết quả và điểm yếu bên dưới.

### Quay lại

Chọn `world.look.mode = "ink"` hoặc `--no-film` rồi build lại để tắt Film. Để so với Film v1, dùng bản sao `scratchpad/h3-v2-character/before/engine/` trong composition thử. Nếu cần gỡ riêng V2, đảo đúng các đoạn nối và module của phiên này sau khi đối chiếu thay đổi đồng thời, không khôi phục cả cây Git.

## Kết quả triển khai

Hai subagent đã hoàn thành các phần được giao. Phiên chính đã kết nối vào rig D và kiểm tra bản dựng H3. Các thay đổi nằm trong `channel/h3/engine/`.

| File | Hành vi đã kiểm tra |
| --- | --- |
| `hair3.js`, `rig3.js` | Tạo mảng theo hướng chải trên các kiểu tóc ngắn và dài. Giữ đường chân tóc, nón và khăn. Tóc dài và đuôi ngựa tính lại khi tư thế thay đổi rất nhỏ. Chỏm tóc zombie dùng chung một lưới với tóc chính trong Film. |
| `skinmesh.js` | Dùng lại 11 kênh biến dạng và trọng số xương. Vai áo nhấc theo cánh tay, nếp xiên tại khuỷu và gối, vải dồn ở eo khi cúi. Hỗ trợ mẫu GLB, áo tạo bằng trường khoảng cách, áo rách và áo ngoài. |
| `character-material.js` | Tăng độ phân biệt các mảng tóc tối và nếp áo bằng ánh sáng trực tiếp đã tính bóng. Giữ màu gốc, dùng cùng chương trình shader và không thêm lượt hậu kỳ. |
| `character-expression.js`, `rig3.js` | Điều chỉnh độ nghiêng và độ cong của mày, mí mắt, dáng miệng theo trạng thái. Khi có thoại, mức 0–3 thay đổi miệng và giữ nét mắt. Với zombie, khớp khẩu hình và ánh mắt theo động tác cắn. Không phát âm khi đã gục. |
| `crowd.js` | Gần máy quay, sửa vật liệu mặt bị sao chép khiến cập nhật biểu cảm không đến được lưới hiển thị. Dùng cùng biến thể tóc theo seed ở gần và trung. Vẽ tóc trên texture đầu người sống ở xa. Đặt góc cổ chân trung tính cho nhóm gần để tránh ma trận NaN ở cả hai kiểu hiển thị. Chỉ Film điều chỉnh góc gập hông và đầu gối khi co người để giày không chìm. Không đổi quỹ đạo hoặc mô phỏng đám đông. |

### Kiểm thử

- `node --test pipeline/h3/character-*.test.mjs pipeline/h3/film-look.test.mjs pipeline/h3/cutaway-extension.test.mjs pipeline/h3/compile/dressing-age.test.mjs` đạt 40/40. Nhật ký ở `scratchpad/h3-v2-character/tests.log`. Ba file mới là `character-expression.test.mjs`, `character-wardrobe.test.mjs` và `character-integration.test.mjs` trong `pipeline/h3/`.
- Đã kiểm tra mẫu GLB thật, biến dạng trên áo rách, kính, nháy mắt, mức thoại qua `applySpeech`, trạng thái gục, mắt phát sáng và tua ngược. Đám đông CPU gồm 0, 1, 12, 96 và 384 thành viên, có đổi người trong cùng một vị trí hiển thị và ra khỏi tầm nhìn.
- `node --check` đạt với sáu file engine và các test nhân vật. `git diff --check` đạt trên các file đã được Git theo dõi thuộc phần nhân vật. Pipeline không định nghĩa lệnh lint, formatter hoặc typecheck riêng cho các module JS này.

### Đối chiếu hình và tua ngược

Toàn bộ đường dẫn dưới đây tính từ `scratchpad/h3-v2-character/`. Đã đối chiếu SHA-256 của sáu module nhân vật giữa mã nguồn và cả hai bản dựng. Mỗi bộ ba JSON trong bản dựng trùng với mẫu gốc tương ứng.

- Chạy `node pipeline/lib/gpu-guard.mjs run --what "Character review" -- node pipeline/h3/build.mjs scratchpad/h3-v2-character/<stage>` lần lượt cho `gym15` và `control`. Cả hai qua HyperFrames 0.9.28, thời lượng 15 và 43,765 giây.
- Chạy `node pipeline/lib/gpu-guard.mjs run --what "Character final A-B" -- python scratchpad/h3-v2-character/review.py --movie`. Chrome headless chỉ dùng một luồng dựng, chờ tín hiệu H3 sẵn sàng, không ghi nhận lỗi shader. Bên v1 thay đúng năm file có trước phiên bằng mã trong `before/engine/`. Bên V2 dùng bản dựng mới. Bài thử `studio.js` dùng trực tiếp rig D và bộ hiển thị đám đông của bản dựng.
- Chạy `& ./scratchpad/h3-v2-character/compose.ps1`. Đã dùng FFprobe xác nhận `Character-V2-AB.mp4` là H.264, 1920 × 1080, 30 fps, 360 khung, 12 giây, không tiếng. Đã giải mã toàn bộ bằng FFmpeg và xem lại cả bốn đoạn. Mỗi đoạn phát chậm 0,5×, bên trái là nhân vật Film v1, bên phải là V2. Hàng dưới phóng to cùng một vùng.

| Mốc video | Mẫu | Nhận xét |
| --- | --- | --- |
| 0–3 giây | `v2/face-0.5.png` | Nét cau mày và hoảng hốt khác nhau, dáng miệng theo mức thoại, mắt zombie mở theo hàm. |
| 3–6 giây | `v2/body-0.5.png`, `v2/body-0.75.png` | Cúi và xoay. Nếp eo bớt đều, đổi theo tư thế. Ở đỉnh cúi, tay ngoài cùng bên trái chạm mép khung thử. |
| 6–9 giây | Phòng điều hành 32,77–34,24 giây | Mái tóc sáng tách mảng khi quay đầu, miệng giữ nét căng lúc nói. Mẫu này dùng nhịp thoại mặc định do JSON không có `env`. |
| 9–12 giây | Cửa gym 4,35–5,82 giây | Vẫn đọc được đôi mắt sau lưới kính. Kiểu tóc zombie nhất quán hơn giữa các khoảng cách. Áo tối ít nổi nếp khi nhân vật đứng thẳng. |

Hai ảnh `v2/crowd-0.png` và `v2/crowd-1.png` kiểm tra riêng 96 nhân vật, có người sống và zombie ở cả ba khoảng cách. Sau sửa, tóc còn hiện ở hàng gần và xa, bàn chân người co mình hiện đủ. Sai khác lớn nhất khi quay lại cùng thời điểm trong `seek.json` là 0/255 ở mặt, đám đông, phòng điều hành và cửa gym của V2, 1/255 ở bài thử toàn thân. Đây là kiểm tra theo mẫu, chưa đo thông lượng toàn tập.

### Phạm vi và giới hạn

- Chọn V2 bằng `shared.cinematic` hiện có. Không thêm cờ tắt riêng cho nhân vật trong Film. Khi cần so từng phần, bản dựng thử dùng mã nhân vật trước phiên cho phía trái và mã mới cho phía phải, giữ nguyên toàn bộ module khác trong cùng một cặp.
- Nhóm trung dùng rig instancing với tóc và mặt, bỏ biến dạng nếp vải theo thiết kế sẵn có. Nhóm xa dùng hình đơn giản và một mặt cố định cho mỗi loại. Khi director chỉ gửi `blink`, miệng theo mức thoại trung tính trong lúc chớp mắt. `turn.js` vẫn gọi mặt zombie kiểu cũ khi nhân vật biến đổi ngay trong cảnh.
- Cảnh gốc `s02_gym_doors` dài 55,082 giây không qua kiểm tra camera. Cửa mất tường đỡ ở các đoạn 19,720–21,132, 25,942–29,462, 32,992–37,292 và 37,292–44,772 giây. Đoạn cuối còn có hai nhân vật bị tường che. Đã dùng `s02_gym_doors__view` dài 15 giây với cả ba JSON trùng SHA-256 với mẫu gym Film v1. Bản này còn 9 cảnh báo che khuất tại 2–4, 10–11,5 và 14–15 giây. Không sửa góc máy, tập gốc hoặc bộ kiểm tra.
- Ở phòng điều hành, khung 31,4 giây bị vật cầm tay che mặt người nói. Dùng thêm khung 30 và 33,3 giây để đọc khuôn mặt, giữ nguyên bố cục gốc. Không thay đổi `speech.js`, motion lõi, atlas, tài liệu chung hoặc các phiên khác.
