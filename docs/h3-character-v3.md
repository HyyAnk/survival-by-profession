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

## WP1 · Phụ kiện nghề nghiệp

S3 đọc trang phục từ `look` và `outfit`. Với nhân vật chính và vai có tên ngoài nhóm extras, `cast.actors[id].accessoryRoles` mô tả công dụng của các món đang mặc ở **đầu cảnh**. Bản cũ và vai không có món phù hợp có thể thiếu trường này. Không dùng nó để quyết định một món còn hiện ở giây nào. Trong cảnh, đọc `wardrobeEvents` như trước.

| Mô tả trong look | Khóa Rig D | Công dụng |
| --- | --- | --- |
| `police cap`, `pilot's cap`, `peaked cap` | `peakedCap` | `identity` nhận diện nghề |
| `chef's hat`, `toque` | `chefHat` | `identity` nhận diện nghề |
| `firefighter helmet`, `hard hat` | `hardhat` | `protective` bảo hộ |
| `flight helmet` | `helmet` | `protective` bảo hộ |
| `tie`, `lanyard`, `apron` | `tie`, `lanyard`, `apron` | `restrictive` có thể vướng |
| `backpack`, `beanie` | `backpack`, `beanie` | `utility` còn công dụng |
| `glasses` | `glasses` | `essential` cần thiết. Kính ghi rõ `safety glasses` thuộc nhóm bảo hộ |

Tách các món bằng dấu phẩy. Với `cap` chung, dùng `front.profession.name` của vai chính hoặc `who` của vai phụ để nhận diện mũ đồng phục cảnh sát, bảo vệ, phi công và đầu bếp. Mũ ghi rõ `baseball cap` vẫn là đồ dùng thông thường. Nghề không tự thêm mũ. Áo và giày của bộ `fireCrew` thuộc nhóm bảo hộ. Danh mục và danh sách món có thể ẩn nằm tại [wardrobe-accessories.js](../channel/h3/engine/wardrobe-accessories.js).

Ví dụ với `look: "white chef's hat, brown bob, apron"`, đặt `wardrobeEvents: [{scene: 3, at: 2, lose: [chefHat]}]` trên nhân vật để ẩn mũ từ giây thứ hai của cảnh 3. Tóc và màu tóc theo ID khi thiếu mô tả. `bald` hoặc `hair: null` giữ đầu hói. Với cast viết tay cũ thiếu tóc, Rig D dùng tóc ngắn khi có sự kiện mất mũ. Dựng lại các cảnh từ cùng nguồn để nhận đủ dữ liệu.

WP1 không tự tạo sự kiện, không mô phỏng tay tháo hoặc vật rơi. Kê-pi cảnh sát và phi công dùng chung mẫu. Mũ cứu hỏa dùng mẫu mũ bảo hộ của `fireCrew`. Kiểm tra trước, sau mốc, tua ngược và dựng riêng cảnh sau bằng `node --test pipeline/h3/profession-accessories.test.mjs`.

## WP2 · Diễn tiến trang phục

S3 lập kế hoạch từ toàn bộ các cảnh có thời gian trước khi chọn `--scenes` hoặc `--parts`. Mặc định áp dụng cho nhân vật chính và vai có danh tính trong CAST. Giữ nguyên tệp nguồn. Vai nền, nhóm đông, giọng nói từ xa và vai đã chết không tạo mốc mới. Cảnh hồi tưởng, mở đầu ngoài trục thời gian và cảnh minh họa không nhận hoặc tạo thay đổi tự động của tuyến chính.

| Tình huống | Xử lý tại đầu cảnh phù hợp kế tiếp |
| --- | --- |
| Rời nơi làm việc | Bỏ mũ nhận diện và tạp dề nếu có |
| Chạy thoát hoặc chui qua chỗ hẹp | Bỏ mũ nhận diện, cà vạt, dây thẻ và tạp dề đang vướng |
| Ngã hoặc va chạm | Chỉ xét mũ nhận diện |
| Đã nghỉ nhiệm vụ ở nhà hoặc nơi trú ẩn, không có dấu hiệu nguy hiểm | Có thể bỏ `hardhat` nếu CAST ghi rõ như `off duty`. Các mũ bảo hộ khác cần chỉ định |
| Chưa có lý do hoặc điểm chuyển phù hợp | Giữ nguyên. Mũ nhận diện từ 45 giây cảnh có mặt trở lên được đánh dấu `review` |

S3 nhận một số cụm hành động tiếng Anh của đúng chủ thể trong lời kể, chỉ dẫn diễn hoặc CAST. Ví dụ `You sprint outside.` ở bếp lúc 08:00, sau đó sang phố lúc 08:03. Hệ thống đổi ở đầu cảnh phố nếu thời gian đã trôi qua vượt thời lượng cảnh bếp hơn 15 giây. Một cảnh vắng mặt hoặc chuyển ngày cũng có thể tạo khoảng trống. Sang ngày mới ngoài nơi làm việc sau ít nhất 15 giây giới thiệu có thể kết thúc vai trò nhận diện. Đổi góc máy, Part hoặc địa điểm đơn thuần không tạo khoảng trống.

Chỉ định `wardrobeEvents[].lose` giữ quyền quyết định cho từng món trong toàn tập. CAST như `cap off` đặt trạng thái ngay đầu cảnh. WP3 có thể diễn hành động rõ như `You take off your cap.` ngay trong cảnh. Mô tả vẫn đội ở cảnh sau được ưu tiên. Khi có `continuityChanges` đổi cả bộ đồ, S3 để người dựng quản lý vai đó. Đặt `wardrobeAuto: false` trong frontmatter hoặc trên một nhân vật để tắt suy luận. Kính cận và đồ hữu dụng giữ nguyên.

Xem `compile_report.json.wardrobeProgression` hoặc mục **Occupational accessories** trong báo cáo Markdown để tra vai, món, cảnh và lý do. Trong `scene.json`, `compiled.wardrobeProgression.losses` ghi các món đã bỏ của vai có mặt. Cảnh tách dòng thời gian có `isolated: true` bỏ qua danh sách này. Đối chiếu `cast.json` và `continuity.json` ở điểm cắt. Biên dịch lại cảnh cũ để nhận thay đổi. Bản sửa tay được giữ nguyên và báo chênh lệch kế hoạch. Kiểm tra với `node --test pipeline/h3/compile/wardrobe-*.test.mjs pipeline/h3/part/continuity.test.mjs`.

## WP3 · Tháo và rơi mũ

Trong lời kể, `You take off your police cap.` yêu cầu tay chạm vành, nhấc rồi buông mũ. `Rhona's pilot cap falls off.` cho mũ rơi trực tiếp. S3 cũng có thể chọn mũ nhận diện khi chính người đội ngã. Mũ bảo hộ cần lời kể hoặc chỉ định rõ để rơi trong cảnh. Các chuyển cảnh vì rời nơi làm việc hoặc chạy thoát vẫn theo WP2. Hành động ở lần xuất hiện cuối có thể dùng `actionOnly` để giữ mũ trên đầu đến đúng mốc.

Người dựng có thể thêm sự kiện vào `wardrobeEvents` của một vai sống có tên.

```json
{"scene": 3, "at": 2.4, "lose": ["chefHat"], "motion": "remove", "hand": "L"}
```

`at` tính bằng giây từ đầu cảnh, đúng lúc mũ rời đầu. Với `remove`, tay bắt đầu vươn trước 0,52 giây và buông sau 0,56 giây. Bỏ `hand` để chọn tay trống. Với `fall`, mũ rơi ngay. Dùng được cho `cap`, `peakedCap`, `chefHat`, `beanie`, `hardhat` và `helmet`. Sự kiện cũ thiếu `motion` chỉ đổi trạng thái. Chỉ định không hợp lệ dừng biên dịch. Nếu hành động tự suy luận thiếu tay, thời gian hoặc chỗ đáp, S3 ghi `gaps` và giữ mốc WP2 nếu có.

Kiểm tra `scene.json.hatMotions`, `cast.json` và mục **Hat motion** trong báo cáo. Mũ rời dùng lại mẫu đang đội, xoay, nảy nhẹ rồi nằm trên sàn. Trình dựng tính quỹ đạo từ tư thế buông và đích đã chọn. Cần xem lại cảnh đông người hoặc nền phức tạp vì chưa có va chạm liên tục với mọi vật chuyển động. Chưa tự nhặt lại hoặc đặt lên bàn.

Khi quay lại cùng phòng, bản ghi `resting` giữ tọa độ, màu và kích thước qua cả Part. Có thể đặt `continuityChanges[scene].room` cho các cảnh dùng chung hệ tọa độ. Cảnh hồi tưởng tách khỏi lịch sử phòng. Dựng riêng phần sau cần bản dựng cảnh nguồn trong cùng thư mục đầu ra để khôi phục vị trí. Nếu thiếu, S3 báo cần dựng lại cảnh nguồn và vẫn giữ trạng thái mất mũ của nhân vật.

Chạy `node --test pipeline/h3/compile/hat-motion.test.mjs pipeline/h3/compile/wardrobe-*.test.mjs` rồi kiểm tra `node pipeline/h3/validate.mjs <stage>` và xem hình trước, trong, sau động tác và khi tua ngược.

## WP4 · Kiểm tra phụ kiện

Cho khán giả nhận ra nghề nghiệp ở phần giới thiệu. Sau đó, chọn hành động có lý do hoặc khoảng thời gian được lược đi để bỏ mũ đã hết tác dụng. Giữ đồ bảo hộ khi còn nguy hiểm và tôn trọng chi tiết đã ghi trong truyện. Giữ nguyên bản khóa khi xử lý cảnh báo dựng.

Đọc `stages[].filmQA.accessories` trong `compile_report.json`, phần **Automated Film QA** trong báo cáo Markdown và `gaps.json`. Cảnh giữ nguyên không được tính là vừa kiểm tra. Kiểm tra cụ thể bằng `node pipeline/h3/validate.mjs <stage>`.

| Mức | Mã | Cách xử lý |
| --- | --- | --- |
| `blocked` | `WARDROBE_ENTRY`, `WARDROBE_LOOK`, `WARDROBE_TIME`, `WARDROBE_RETURN` | So trạng thái đầu cảnh, màu mũ, tóc, kính, mốc mất món và lần xuất hiện sau. Kiểm tra cả mũ mặc định đi kèm đồng phục |
| `blocked` | `HAT_MOTION`, `HAT_PLACEMENT`, `HAT_ROOM` | Kiểm tra đúng tay trống, một mốc rời đầu, thời gian đáp, mẫu mũ và tọa độ trong phòng. Dựng lại cảnh nguồn và cảnh quay lại |
| `review` | `HAT_DURATION`, `HAT_PROTECTION` | Xem xét mũ nhận diện chưa có điểm bỏ sau ít nhất 45 giây cảnh có mặt, hoặc mũ bảo hộ bị mất khi bối cảnh còn nguy hiểm. Đây là gợi ý theo tình huống |
| `review` | `HAT_COVERAGE`, `HAT_STAGING` | Xem đúng dòng, góc máy và thời gian. Nếu thiếu tay trống, chỗ đáp hoặc thời gian, kiểm tra phương án chuyển cảnh WP2 |
| `review` | `HAT_SOURCE`, `WARDROBE_RETAINED` | Dựng lại cảnh nguồn nếu thiếu lịch sử. Với cảnh giữ nguyên, đối chiếu bản dựng thủ công và kế hoạch mới trước khi sử dụng |

S3 ghi `compiled.accessoryPlan` làm mốc đối chiếu trước khi hoàn tất cảnh. Bước đóng gói đọc lại dữ liệu thực tế, kể cả với `--skip-check`. Bản cũ thiếu kế hoạch vẫn dùng kiểm tra hiện có. Hồi tưởng và đoạn trích không ghi đè lịch sử tuyến chính. Khi dựng riêng một Part, tọa độ mũ đã rơi ở Part trước dựa trên bản dựng nguồn có sẵn.

`coverage` ước lượng đầu nhân vật có trong hình lúc mũ rời đầu và tay buông mũ. Vẫn cần xem khung hình để kiểm tra ngón tay, vật che, tóc, sàn và va chạm. Khi sửa, cập nhật nguồn dựng rồi biên dịch lại. Chạy `node --test pipeline/h3/compile/wardrobe-*.test.mjs pipeline/h3/compile/hat-motion.test.mjs pipeline/h3/film-qa.test.mjs`.

## WP5 · Dựng thử bốn nghề

[Bản thử WP5](h3-demo.md#wp5--bốn-mũ-nghề-nghiệp) dùng cùng `wardrobeEvents`, `hatMotions` và lịch sử phòng với S3. Chạy `node --test pipeline/h3/pilot/wardrobe-demo.test.mjs` để kiểm tra cả trường hợp thay mũ, mất kính, mũ theo nhân vật sang phòng khác và góc máy che người. Khi xuất phim, lệnh đọc lại ba cảnh trong gói cuối, đối chiếu thời điểm mất mũ khi tua hai chiều và đo lại khung hình. Từng vai vẫn cần kiểm tra riêng khi đổi truyện hoặc bối cảnh.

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
