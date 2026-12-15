# H3 Character V3

Ngày 12/12/2026. Phạm vi là người sống trong H3 Film. Chế độ Ink giữ cách vẽ cũ. Đặt `world.look.mode` thành `film` để chọn Film rõ ràng hoặc dùng preset ánh sáng Film hiện có. Các bản video đã dựng cần build lại để nhận mã nguồn mới.

## Dùng trong cảnh

- Với mũ ôm đầu `beanie`, thêm `capThumbprints: "#fffef2"` trong cấu hình nhân vật để gắn hai dấu sơn phía sau mũ. Dấu đi cùng mũ khi nhân vật quay đầu. Cảnh thử H3-E047 đặt trực tiếp trong cast, chưa tự suy từ lời kể.

- `cast.actors[id].build` nhận `regular`, `broad`, `lean` hoặc `compact`. Nếu bỏ trống, director chọn ổn định theo ID. Dùng cùng ID hoặc chỉ định cùng build qua các tập. `height` và `hands` có trước vẫn có hiệu lực. Bàn tay mở và khum dùng GLB có sẵn. Khớp đùi và cẳng chân luôn dài bằng nhau để khớp bộ giải chân. Tóc rẽ ngôi và tóc vuốt có thêm mảng nổi.
- `scene.actors[id].exprTracks` dùng giây của cảnh. Ví dụ `{"t0":1,"t1":3.4,"expr":"worried","from":"focused","intensity":0.8,"fade":0.25}`. Cường độ từ 0 đến 1. Mặc định chuyển trong 0,18 giây từ nét liền trước hoặc calm. Đặt fade bằng 0 cho thay đổi tức thời.
- 24 nét ở `channel/h3/engine/face-performance.js` gồm `calm focused curious skeptical`, `smile happy relieved hopeful`, `sad disappointed despair grieving`, `worried uneasy surprised panic`, `annoyed grim furious shout`, `exhausted pain determined dazed`. Chớp mắt là lớp riêng. Các trạng thái đặc biệt như mắt nhắm sau khi gục và biến đổi dùng đường vẽ chuyên biệt.
- Một lượt thoại có thể ghi `{"actor":"a","to":"b","t0":1.5,"t1":3.2,"text":"Wait for me.","manner":"whisper","emotion":"uneasy","reaction":"worried"}`. Người nghe phản ứng sau tối đa 0,22 giây. Câu trả lời được ưu tiên khi có hai lượt chồng nhau. Chọn `listen:false` để tắt nhìn lại và phản ứng của người nghe. Chọn `acting:false` để tắt riêng lớp diễn theo câu. Các lệnh nhìn được đạo diễn đặt trước vẫn ưu tiên.
- Trình biên dịch H3 tự lấy chữ, cách nói và WAV sau khi cắt âm thanh. Với cảnh cũ, bổ sung `text` cho mỗi câu trong `scene.speech` hoặc dùng `--from <episode> --offset <giây>` cho câu tự động. Chạy `node pipeline/h3/speech.mjs <stageDir> --dry-run`, bỏ `--dry-run` để ghi và build lại. Chỉ thêm chữ khi chứa trọn câu đúng với WAV. Câu trộn nhiều người cần khoảng thời gian riêng cho từng người.
- `env` có 30 mức mẫu mỗi giây, mỗi mức từ 0 đến 3. `visemes` có một ký tự mỗi mẫu. R nghỉ, M khép môi M/B/P, F răng môi F/V, A mở, E kéo ngang, O tròn, U chúm, L nâng lưỡi, S sát răng, C cho CH/SH, T cho TH, D cho nhóm phụ âm còn lại. Có thể sửa tay và đặt `visemesHand:true`. Đặt `envHand:true` để giữ đường âm lượng đã vẽ và bỏ qua phân tích tự động.

## Diễn xuất xuyên cảnh

[Đợt 11](h3-story-package.md#đợt-11--character-performance-và-persistent-state) dùng chung `exprTracks`, `eyes` và `motion.add`. S3 áp dụng nét mặt được giữ từ cảnh trước, sau đó xử lý từng nhịp trên đồng hồ thoại trước khi chọn góc máy. Khẩu hình vẫn theo giọng gốc. Đối chiếu `opening`, `records`, `closing` trong `compiled.performance` với nét mặt trước và sau điểm cắt. Kiểm tra cả khi tua ngược và khi nhân vật đang cầm đồ.

## Phạm vi và giới hạn

Windows PowerShell và System.Speech dùng giọng en-US cục bộ để lấy mốc phát âm tham chiếu. Bộ căn thời gian so sánh phổ và năng lượng mỗi 1/60 giây bằng dynamic time warping, giới hạn độ lệch theo khoảng phát tiếng rồi lấy mẫu ở 30 fps. Tham khảo [bảng mã viseme của Microsoft](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-speech-synthesis-viseme). WAV tham chiếu chỉ tồn tại trong thư mục tạm, không thay giọng nhân vật. Thời điểm là ước lượng. Tên riêng, giọng khác vùng, âm lướt nhanh và quãng nghỉ dài cần xem lại khi quay cận. Thiếu giọng Windows, thiếu chữ, câu dài hơn 45 giây hoặc hơn 1.000 ký tự dùng đường âm lượng. Không có WAV lẫn dữ liệu trước đó thì giữ nhịp dự phòng của H3.

Director gom các thay đổi mặt đến khi xác định camera. Mỗi diễn viên dùng lại tối đa một texture động. Người nói trong hình được ưu tiên. Với khung tham chiếu 1080p, tám đầu lớn nhất từ 100 px trở lên được vẽ đầy đủ, trong 18 đầu lớn nhất từ 42 px trở lên giảm bước chi tiết, còn lại dùng mặt lưu sẵn. Bỏ cập nhật mặt ngoài khung. Đám đông nền tiếp tục dùng hệ thống gần, trung và xa riêng. Chưa đo tốc độ render toàn tập.

## Kiểm tra theo thứ tự

| Giai đoạn | Kiểm tra trước khi chuyển bước |
| --- | --- |
| V3.1 | Tỷ lệ, tóc, tay, chân chạm đất, gập người. Bổ sung đối chiếu mắt cá với fkPose khi gập gối trong lượt rà soát cuối |
| V3.2 | 24 nét, pha chuyển, chớp mắt khi nói, kính, tua ngược |
| V3.3 | 12 khẩu hình, âm khép môi, im lặng, WAV E046 với ba lượt thoại và kiểm tra HyperFrames |
| V3.4 | Chớp mắt liên tục, liếc mắt, nhịp thở và khôi phục tư thế khi đóng băng |
| V3.5 | Độ trễ, phản ứng, câu chồng nhau, lệnh tắt, bản dựng hội thoại |
| V3.6 | Ưu tiên người nói, giới hạn theo cỡ hình, tái sử dụng texture, đám đông 96 người trên GPU và tới 384 trên CPU |

Chạy `node --test pipeline/h3/*.test.mjs pipeline/h3/compile/*.test.mjs`, `node --check` cho các module đã sửa và `git diff --check`. Không có lệnh lint hoặc typecheck riêng trong package của pipeline. Thử compiler bằng `node pipeline/h3/compile-scene.mjs H3-E900 --scenes 1 --out scratchpad/h3-character-v3/compiled --estimated-ok --no-draft`. Đầu ra bốn địa điểm có đủ tám lượt thoại với độ dài visemes khớp env. Fixture còn 33 mục cần xử lý về bố trí, di chuyển và đạo cụ, cùng 59 giây cảnh hành động tạm.

## Mẫu dựng

Tệp cục bộ trong `scratchpad/h3-character-v3/`. Hai thư mục `film30` và `dialogue` chứa JSON và WAV để dựng. Lệnh chạy sử dụng khóa GPU của dự án.

```powershell
node pipeline/lib/gpu-guard.mjs run --what "Character V3" -- node pipeline/h3/build.mjs scratchpad/h3-character-v3/film30
node pipeline/lib/gpu-guard.mjs run --what "Character V3" -- python scratchpad/h3-character-v3/review.py new30 film30 --movie
```

- `Character-V3.mp4` là cảnh 30 giây, hai nhân vật, tám lượt thoại bằng Microsoft David và Zira. Hướng dẫn diễn điều khiển hình ảnh. Giọng đọc tổng hợp không tự chuyển thành thì thầm hay quát.
- `Character-V2-vs-V3.mp4` có V2 trái và V3 phải, cùng góc máy và âm thanh, hàng dưới phóng to cùng vùng. V2 là bản sao engine trong workspace lúc bắt đầu. Workspace có thay đổi đồng thời ở các module khác.
- `Character-V3-E046.mp4` là cảnh thử 8,4 giây dùng trích đoạn âm thanh hiện có. Các tệp `final/seek.json`, `new30/seek.json`, `old30/seek.json`, `real/seek.json` ghi sai khác RGB khi quay về mốc đầu của từng mẫu. Các phép đo này chỉ kiểm tra độ lặp tại mốc đã chọn.
