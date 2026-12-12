# H3 03 · Lighting V2

## Kế hoạch ngày 12-12-2026

Mục tiêu là cho ánh đỏ ở cửa gym, ánh xanh màn hình và ánh ấm đèn bàn lan tới bề mặt gần nguồn, giữ rõ mắt, da và vai áo. Bóng mềm bám tư thế. Chỉ có tán xạ khi có nguồn phù hợp và môi trường có bụi hoặc sương mưa. Giữ 1920 × 1080, không thêm lượt vẽ toàn cảnh, bộ đệm toàn màn hình hay lịch sử khung hình.

| Người phụ trách | Phạm vi riêng | Đầu ra và phụ thuộc |
| --- | --- | --- |
| bounce | channel/h3/engine/film-bounce.js và pipeline/h3/film-bounce.test.mjs | Ước lượng phản xạ khuếch tán từ đèn đang bật, giới hạn số nguồn. Dùng vị trí và pháp tuyến trong hệ tọa độ camera, cập nhật theo đèn Three.js sau seek. |
| shadows | channel/h3/engine/contact-shadow.js và pipeline/h3/film-contact.test.mjs | Làm mềm bóng theo khoảng cách thân người với mặt đỡ, cho cả rig lẫn đám đông, giữ chế độ cũ và quyền tắt. |
| shader_qa | pipeline/h3/film-lighting-shader.test.mjs | Kiểm thử CPU qua composer với camera, đèn thật và renderer giả. Kiểm tra tắt, mất điện, shader, đổi góc và tua ngược. |
| Phiên chính | docs/h3-v2-lighting.md, film-look.js, film-composite.js, renderer.js, module film-scatter.js, film-look.test.mjs | Chính sách, tia sáng, tích hợp, chụp và đo GPU. Chỉ nối đoạn lighting ở director.js hoặc prefabs.js nếu thiếu dữ liệu. Tận dụng checkFilmLook của validator. |

## Các mốc và nghiệm thu

1. Đọc quy tắc, ghi nhận thay đổi v1 chưa commit, xem mẫu và tạo bộ so sánh cô lập ở scratchpad/h3-v2-lighting/. Giữ cùng dữ liệu, mã ngoài lighting, camera và thời điểm cho hai bên. Không ghi vào atlas hay tập gốc.
2. Thống nhất world.look.lightingV2 (false hoặc đối tượng có các khóa bounce, contact, shafts). Mặc định bật cho Film, giữ chính sách ink/cine. Ánh hắt và tán xạ dùng lại độ sâu, pháp tuyến, màu tuyến tính. Nguồn vô hình, cường độ 0 và blackout không sinh ánh hắt hay tia. Không tạo đèn đi theo người. Bóng vẫn theo world.contactShadow.
3. Kiểm tra Node cho policy, nguồn tắt, số nguồn, bóng, schema, seek, shader và hồi quy v1. Dựng lại bản thử, kiểm tra canvas thật trong Chrome qua Playwright headless. Mọi lượt GPU chạy tuần tự bằng pipeline/lib/gpu-guard.mjs. Không thay render/cache, sky, rig hoặc chuyển động.
4. Xem trước/sau ở gym 5,3 s, control 30 s, phố mưa đêm 17,5 s và mẫu mất điện. Xem thêm góc rộng và thời điểm lân cận. Kiểm tra bóng, mắt, da, nền và chi tiết tối. Đo trung vị 30 khung sau làm nóng kèm đọc pixel trên cùng GPU. Mục tiêu chi phí tăng không quá 10% ở hai cảnh chính, báo chênh lệch và nhiễu nếu vượt. Đối chiếu ảnh sau khi tua qua góc khác, mục tiêu sai lệch trung bình mỗi kênh dưới 0,05/255, không lỗi WebGL. Ghi rõ phần chưa kiểm chứng.
5. Kiểm tra diff và phạm vi file. Khi cần quay lại đặt world.look.lightingV2 = false và build lại stage. Có thể tắt từng hiệu ứng. Giữ nguyên MP4 cũ, không xóa cache, reset, stash, commit hay push.

## Cách dùng

Giữ nguyên stage để dùng Lighting V2 theo preset Film. Cấu hình dưới đây giữ ánh hắt và bóng mềm, bỏ tán xạ. Đặt cả `lightingV2` thành `false` để so với Film v1. Riêng `contact: false` trả bóng về cách tính v1. Đặt `world.contactShadow = false` để không vẽ bóng tiếp xúc. `world.look.ao` và `world.look.bloom` vẫn điều khiển độc lập.

```json
{
  "look": {
    "mode": "film",
    "lightingV2": { "bounce": true, "contact": true, "shafts": false }
  }
}
```

## Cách tính và giới hạn

- Khi khởi tạo, `film-bounce.js` chọn tối đa bốn đèn điểm đang có cường độ dương, ưu tiên nguồn có màu và công suất lớn. Sau lượt vẽ màu, shader nhận vị trí trong hệ camera, năng lượng và hướng lên. Nguồn tắt, bị ẩn hoặc khác lớp camera không góp ánh sáng. Việc giữ cố định danh sách giúp một đèn nhấp nháy không thay thế đèn khác giữa các khung hình. Đèn khởi tạo tắt rồi mới bật không có ánh hắt V2.
- Mỗi nguồn cho một vùng phản xạ khuếch tán ước lượng phía dưới đèn, giới hạn trong tầm đèn và tối đa 7 m. Bề mặt nhận sáng theo pháp tuyến và màu đã chiếu sáng. Ngoài trời dùng thêm màu trời, màu đất và cường độ của HemisphereLight hiện tại, điều chỉnh theo độ ướt. Không thêm nguồn riêng cho nhân vật.
- `film-scatter.js` ước lượng một chùm sáng từ đèn điểm trên cao đầu tiên phù hợp bằng ba vùng mật độ Gaussian. Tia nhìn dừng ở độ sâu bề mặt, không dùng nhiễu hay lịch sử. Nội thất tối hoặc chạng vạng mặc định có bụi nhẹ. Ban ngày trong phòng có thể bật rõ ràng. Ngoài trời cần mưa, tuyết hoặc tầm nhìn ngắn và đèn phù hợp. Mặt trời, biển, nền trời và vật liệu chỉ vẽ hình bóng đèn không tự sinh tia.
- Đây là xấp xỉ. Không truy vết vật cản từ đèn đến vùng hắt, nên có thể lọt màu qua vách mỏng hoặc lệch ở kính không ghi độ sâu. Chọn một nguồn tia cố định có thể bỏ qua đèn gần hơn ở góc máy khác. Chế độ mất điện toàn phần ngắt ánh hắt và tia, chặn đèn tự động ở cửa gym và ánh hắt của tường màn hình. Đèn trực tiếp khai báo riêng vẫn theo stage để giữ nguồn khẩn cấp. Không sửa sky, cache, chuyển động, nhân vật hay dữ liệu atlas.

## Kiểm thử

- `node --test pipeline/h3/film-*.test.mjs pipeline/h3/character-material.test.mjs pipeline/h3/cutaway-extension.test.mjs pipeline/h3/compile/dressing-age.test.mjs` đạt 35/35. Các bài mới kiểm tra tắt từng hiệu ứng, schema, mặt đèn, thay đổi nguồn, hướng camera, mưa đêm, tua lại, bóng rig và crowd, số lượt vẽ và bộ đệm. `node --check` đạt trên các file JS/MJS liên quan, `git diff --check` đạt với cảnh báo chuẩn hóa CRLF của prefabs.js.
- `node pipeline/h3/validate.mjs scratchpad/h3-v2-lighting/<stage>` đạt với gym, control và street. Cảnh gym còn 9 cảnh báo CAM_BLOCKED từ v1 ở 2–4 s, 10–11,5 s và 14–15 s. Không chỉnh camera hoặc chuyển động trong phiên này.

## Kết quả hình ảnh

Bộ thử nằm trong [scratchpad/h3-v2-lighting](../scratchpad/h3-v2-lighting/). Sao chép ba composition của h3-film-review, gọi lại `stageEngine` từ `pipeline/h3/build.mjs` cho từng thư mục video/assets. Cách này giữ nguyên địa hình đã dựng, tránh khởi động tác vụ ghi dữ liệu atlas. Đã đối chiếu SHA-256 của chín file engine liên quan với ba bản chạy. Cả hai bên dùng cùng engine và stage trong từng lượt. Bên trái đặt `world.look.lightingV2 = false`, bên phải dùng mặc định. Các phiên khác đã thay đổi một số chi tiết nhân vật và môi trường giữa hai lần dựng. Không so hiệu năng hoặc ảnh của hai vòng khác nhau với nhau.

Lệnh thu khung qua Chrome headless là `node pipeline/lib/gpu-guard.mjs run --what "Lighting V2 final A-B" -- python scratchpad/h3-v2-lighting/review.py v1,v2 gym control street blackout movie`. Chờ H3 sẵn sàng, làm nóng ở 0,05 s, gửi sự kiện hf-seek vào composition, lấy canvas thật. Cả 8 lượt hoàn tất, không lỗi shader hoặc trang. Ba cặp gym, control và street trùng từng pixel khi tua về mốc đầu. Blackout V2 lệch tối đa 1/255, trung bình mỗi kênh dưới 0,000001/255. Kiểm tra màu bằng `python scratchpad/h3-v2-lighting/metrics.py`, hộp đo và giá trị RGB lưu trong script và [metrics.json](../scratchpad/h3-v2-lighting/metrics.json).

| Mốc | V1 | V2 | Quan sát |
| --- | --- | --- | --- |
| Gym 5,3 s | [Gốc](../scratchpad/h3-v2-lighting/v1/gym-5.3.png) | [Mới](../scratchpad/h3-v2-lighting/v2/gym-5.3.png) | Sau vòng chỉnh, mặt đèn đỏ có vành tối và gân. Bớt phủ đỏ lên cửa, giữ rõ hai mắt sau kính. Phần vai và lưng vẫn tối. |
| Control 30 s | [Gốc](../scratchpad/h3-v2-lighting/v1/control-30.png) | [Mới](../scratchpad/h3-v2-lighting/v2/control-30.png) | Má người bên trái từ RGB 79/117/134 lên 82/125/144. Má người trực từ 179/162/143 lên 188/168/147. Không có pixel chạm 254 trong các vùng má. Góc 8 s còn thiên xanh ở hai người gần màn hình. |
| Mưa đêm 17,5 s | [Gốc](../scratchpad/h3-v2-lighting/v1/street-17.5.png) | [Mới](../scratchpad/h3-v2-lighting/v2/street-17.5.png) | Áo từ RGB 6/12/22 lên 10/17/31. Bầu trời và mặt đường ở vùng đo giữ nguyên. Chân vẫn khó tách khỏi nền tối. Không giả lập tia từ vật liệu phát sáng của đèn phố. |
| Mất điện 5,3 s | [Gốc](../scratchpad/h3-v2-lighting/v1/blackout-5.3.png) | [Mới](../scratchpad/h3-v2-lighting/v2/blackout-5.3.png) | Mẫu từ gym, bỏ đèn điểm, dùng độ sáng nền theo preset mất điện S3, tắt các đèn và báo động. Quầng xanh sau cửa biến mất. Test CPU kiểm tra thêm trường hợp mất điện nhưng alarm vẫn ghi true. |

[Video đối chiếu](../scratchpad/h3-v2-lighting/H3-Lighting-V2-AB.mp4) dài 16 giây, không âm thanh. Từ 0–4 s là hai mốc nội thất, 4–12 s phát song song gym 4–12 s và control 26–34 s, 12–16 s là phố đêm và mất điện. Đã xem mẫu chuyển động, khung rộng và cận cảnh. FFprobe xác nhận 1920 × 1080, 30 fps, 480 khung. FFmpeg giải mã toàn bộ không báo lỗi. Đây là kiểm tra hình ảnh trực tiếp trên canvas. Không chạy lại cả tập hoặc đo thời gian mã hóa phim dài.

## Chi phí trên RTX 3050

Lượt chụp liên tiếp cho control dao động mạnh (51,40 và 31,80 ms). Để giảm sai lệch do thứ tự chạy, đã đo lại bằng `node pipeline/lib/gpu-guard.mjs run --what "Lighting V2 serial timing" -- python scratchpad/h3-v2-lighting/bench.py`. Một Chrome headless, ANGLE D3D11, một lần vẽ tại mỗi thời điểm, 1920 × 1080. Thứ tự V1–V2–V2–V1 rồi V2–V1–V1–V2. Mỗi đợt bỏ 6 khung khởi động và lấy 30 khung kế tiếp. Mỗi mẫu tính từ lúc gửi hf-seek đến khi đọc xong một pixel WebGL. [Số đo gốc](../scratchpad/h3-v2-lighting/interleaved.json) gồm 120 mẫu mỗi bản mỗi cảnh.

| Cảnh | Trung vị Film v1 | Trung vị Lighting V2 | Chênh lệch |
| --- | ---: | ---: | ---: |
| Gym | 38,50 ms | 38,10 ms | −1,04% |
| Control | 29,75 ms | 29,85 ms | +0,34% |
| Mưa đêm | 21,00 ms | 21,90 ms | +4,29% |
| Mất điện | 32,00 ms | 31,10 ms | −2,81% |

Hai cảnh chính nằm trong mục tiêu tăng tối đa 10%. Chênh lệch nhỏ có thể do dao động thiết bị. Không suy ra V2 tăng tốc hoặc đảm bảo tốc độ phát thời gian thực từ các lần đo này. Không chạy lại HyperFrames check toàn phần vì dùng trực tiếp composition đã dựng và thay engine bằng stageEngine. Bản chạy đã được xác nhận qua Chrome/WebGL thật.

## Phạm vi hoàn tất

Ba subagent đã hoàn tất phần việc trong bảng. Phiên chính chỉnh thêm `film-surfaces.js` để mặt đèn có gân và mipmap, nối lựa chọn ở `prefabs.js` và truyền cờ bóng tại một lệnh gọi trong `director.js`. Validator dùng sẵn `checkFilmLook`, không cần thay `validate.mjs`. Các bản thử, log và script QA chỉ nằm trong scratchpad/h3-v2-lighting/. Không thay đổi tập gốc, tài liệu chung, atlas, lịch sử Git hoặc bộ nhớ đệm sản xuất.
