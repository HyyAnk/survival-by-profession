# P0k — physical rehearsal

## Tay người và tiếp xúc trong bản thử H3

Dùng cùng nguồn E047 đã khóa và thư mục mới. Mỗi lệnh biên dịch dưới đây chỉ chọn một cảnh. S38 thuộc phần 7.

```powershell
$review = 'episodes/H3-E047_riot_police_officer_zombie/reviews/hand-take'
foreach ($pair in @(@(1,4),@(7,38),@(10,52))) {
  node pipeline/h3/compile-scene.mjs H3-E047 --finger-contact --film-acting --rehearse --film-props --film-sets --sets-local --stages-only --scenes $pair[1] --out "$review/part-$($pair[0])"
}
node --input-type=module -e "import {buildH3Episode} from './pipeline/h3/build.mjs'; for(const id of ['part-1/stages/s04_bayfront_gate','part-7/stages/s38_olympic_stadium','part-10/stages/s52_west_landing']) await buildH3Episode('$review/'+id,{skipCheck:true})" review
python pipeline/h3/film-props/rehearsal/inspect_frames.py $review 4 38 52
node pipeline/h3/film-props/rehearsal/report.mjs $review
node --test pipeline/h3/compile/film-acting/*.test.mjs pipeline/h3/film-props/rehearsal/rehearsal.test.mjs
```

Cảnh thông thường mới do `compile-scene.mjs` biên dịch đặt `handModel = "grouped"` cho người Rig D. Bản lưu cũ thiếu trường này và bản đối chứng `--rehearse` không kèm `--finger-contact` giữ mẫu cũ. Bản thử có `filmActing.hands = "grouped"` hoặc `hold.fingers` tiếp tục dùng tay mới. Đám đông giữ mẫu riêng. Chỉ dẫn bấm đồng hồ và móc ngón của E047 cần bộ cờ diễn tập ở trên. Xem [kiến trúc H3](h3-architecture.md) để biết thứ tự xử lý tay.

Khi đổi hệ tay chung, chạy lại toàn bộ kiểm thử bên trên. Dùng bản sao cảnh với `handModel = "grouped"` để kiểm tra thêm `_h3_wave9_desk` khi tì tay, `_h3_wave4_pairs` khi đỡ nhau đứng dậy và ôm, `_h3_wave5b_climb` khi bám thang và dây. Xem cả lúc chạm, giữ, buông và tua ngược qua `turn_dead`. Kiểm tra riêng từng tay khi bên kia đang giữ đồ. Kiểm thử thư viện chỉ xác nhận dữ liệu và tư thế ở các pha lấy mẫu.

Kiểm tra ảnh và đoạn chuyển động ở S04 khi trao loa, luồn dây, khởi động đồng hồ, S38 khi nghe và kéo dây, S52 khi giữ nút, móc rồi buông ngón út. Mỗi lần sửa engine cần đóng gói và chụp lại. `skipCheck` chỉ bỏ lượt kiểm tra ngoài của Hyperframes.

Khi thiếu chỉ định, hai thao tác bấm đồng hồ dùng ngón trỏ. Chỉ dẫn nội bộ `pressFinger: "thumb"` dùng khi lời kể nêu rõ ngón cái. Ở S04 kiểm tra ngón cái và ngón trỏ kẹp hai mặt vỏ, mở ra rồi đưa ngón trỏ đến nút, bấm và nhấc lên. Các mẫu `carry` đo theo thân tròn, đĩa sau và gờ trên màn hình. Các mẫu `buttonPath` đo đầu ngón trước, trong và sau khi bấm. Ở S52 câu s10_052 giữ ngón cái trên nút suốt cùng một động tác. Biên dịch lại bản thử cũ để có chỉ dẫn này. Không thêm trường vào truyện đã khóa.

Xem góc rộng khi vừa ngồi, lúc bấm và sau khi rời tay. Tay phải Evan tựa mặt ghế, ba tay còn lại nghỉ trên đùi khi rảnh. Trong `s52-hold.json`, các mẫu `support` đo cả khối ngón và ngón cái. Với ghế, đo theo chiều cao mặt ghế. Với đùi, chiếu các đỉnh bàn tay theo pháp tuyến của đùi lên tam giác trang phục đã biến dạng. Khoảng hở âm cho biết độ lấn ước tính. Xem thêm góc bên để kiểm tra mép ghế và phát hiện ngón lọt sau gối.

Ở S04, `leadIn` kiểm tra vỏ đồng hồ trước, đúng lúc và sau khi bắt đầu nâng 40 ms. Khi có tương tác tay, `inspect_frames.py` ghi thêm `frames/<stage>-motion.json` ở 24 hình/giây. Bảng trong `rehearsal.md` cho biết lúc cổ tay dịch chuyển xa nhất, xoay nhanh nhất và gập nhiều nhất. Đo trong không gian cảnh nên bước chân và chuyển động thân cũng góp vào kết quả. Xem video quanh các đỉnh này. Báo cáo cũ thiếu dữ liệu chuyển động vẫn đọc được.

Để rà thư viện, chạy `node pipeline/h3/compile/film-acting/hand-sheets.mjs "$review/catalog"` với thư mục đích chưa tồn tại. Cần Python và Pillow. Mỗi clip có một pha đại diện, hai vóc dáng, hai góc và hai bên tay. Tra pha và tên clip trong `index.json`. Góc gập trên 75° được đánh dấu để xem lại cùng cẳng tay, vật và các hiệu chỉnh trong cảnh.

Khi kiểm tra hai người, dùng `contacts` loại `hold` để bắt tay, đi nắm tay hoặc dìu lưng. Với bế và cõng cần `motion.ride` và cặp clip tương ứng như trong `_h3_wave4_pairs`. Thử thêm lúc tay bận và khi tua lùi.

Với hai người đứng hoặc đi cạnh nhau cùng hướng, thêm `clasp` vào một `hold` của cảnh dựng nếu cần chỉ định chính xác. Bảng dùng tay trái của người thứ nhất. Đảo cả L và R khi đổi bên. Giữ nguyên khoảng vào và ra của `hold`, không đặt độ lệch riêng. Đây là dữ liệu dàn cảnh, không thêm chỉ dẫn vào truyện.

| Chỉ định | limb | point | hand |
| --- | --- | --- | --- |
| `clasp: "wrist"` giữ cổ tay | handL | handR | grip |
| `clasp: "shoulder"` đặt lên vai | handL | shoulderR | open |
| `clasp: "interlace"` đan ngón | handL | handR | grip |

Thử `drink_bottle` với chai nước đóng nắp ở tay phải và tay trái rảnh. Xem góc bên khi nắp rời cổ chai và khi miệng chai chạm môi. Thử `desk_write` và `desk_sign` với bút mở ở tay phải, mặt bàn trong `support.table` và giấy dày 1 mm. Động tác không vẽ mực lên giấy. Kiểm tra tay tì ván ở `_h3_wave7_survival` trong cả pha nhấc lẫn giữ. Chỉ dẫn cầm riêng và vật ngoài phạm vi đã đo vẫn dùng cách gắn cũ.

### Rà một khoảng thời gian bất kỳ

Với cảnh đã đóng gói dùng tay mới, chọn đường dẫn JSON chưa tồn tại. Bỏ `--start` và `--end` để kiểm tra cả cảnh.

```powershell
python pipeline/h3/film-props/rehearsal/inspect_hands.py "$review/part-10/stages/s52_west_landing" --start 149 --end 172 --fps 24 --out "$review/seat-audit.json"
```

Lệnh chỉ tính các hình trong khoảng đã chọn, gồm đầu và loại trừ cuối. Mã thoát 0 khi đã thấy tay và không có cảnh báo, 1 khi cần xem lại hoặc không thấy tay, 2 khi đầu vào hoặc bản dựng lỗi. Trong `rehearsal.md`, mục cảnh báo còn tính cả những lượt tua kiểm chứng. Mỗi mục giữ sai lệch lớn nhất của một tay trên một mục tiêu. `overflow` cho biết đã vượt 64 mục.

Xem lại khi sai mẫu người hoặc zombie, cổ tay gập quá 75°, sai ngón bấm, trượt nút hoặc lệch mặt nút quá 2 mm. Khi đã tì ổn định, kiểm tra độ lệch quá 6 mm ở đùi, ghế, tay vịn và bàn theo lưới 4 lần/giây ở 24 hình/giây. Với vật có hồ sơ cầm, kiểm tra lệch điểm cầm quá 5 mm hoặc sai độ co quá 12 điểm phần trăm. Bước này bỏ qua lúc trao, cầm hai tay, uống và viết. Kiểm tra bằng hình ở các pha đó. Phép đo móc ngón, dây và bề mặt quần áo chi tiết vẫn nằm trong lượt diễn tập riêng.

Số đo dùng mét trong JSON. Kiểm tra đỉnh lưới gần tâm nút và độ sâu theo trục nút trên phần mặt gồ. Đo hai ngón út bằng tâm và bán kính các tiết diện sau biến dạng. Kiểm tra cả độ chồng dọc trục nối vai để loại trường hợp chạm đầu ngón. Sai số âm là độ lấn ước tính. Cán loa dùng bán kính nội suy và dây dùng tiết diện cuối vòng. Đây là ước lượng ở các khung lấy mẫu, chưa xét mọi tam giác, lớp áo hoặc mọi khung hình. Đối chiếu cả ảnh góc máy khi số đo đạt ngưỡng.

## Đợt 20 · Diễn xuất nhân vật

Để kiểm tra bản đã chốt, dùng [quy trình tay người](#tay-người-và-tiếp-xúc-trong-bản-thử-h3) với `--finger-contact`. Lệnh dưới đây tái hiện riêng bản đối chứng Đợt 20 dùng tay cũ. Chọn thư mục mới và giữ cùng nguồn, cùng phiên bản máy dựng cho mỗi lần chụp.

```powershell
$review = 'episodes/H3-E047_riot_police_officer_zombie/reviews/acting-take'
node pipeline/h3/compile-scene.mjs H3-E047 --film-acting --rehearse --film-props --film-sets --sets-local --stages-only --parts 10 --out "$review/part-10"
node --input-type=module -e "import {buildH3Episode} from './pipeline/h3/build.mjs'; await buildH3Episode('$review/part-10/stages/s52_west_landing',{skipCheck:true})" review
python pipeline/h3/film-props/rehearsal/inspect_frames.py $review 52
node pipeline/h3/film-props/rehearsal/report.mjs $review
node --test pipeline/h3/compile/film-acting/film-acting.test.mjs
```

- `compile_report.json` ghi `stages[].acting` với số nhịp diễn, số câu được xử lý và mã các câu bỏ qua. Các câu đã có cử động phức tạp, nghe qua thiết bị theo chỉ dẫn giọng hoặc đứng xa hơn 3,6 m giữ cách diễn cũ. Việc nhận diện dựa trên dữ liệu dàn cảnh và cách nói.
- `scene.filmActing` là dữ liệu nội bộ. Thứ tự ưu tiên là tiếp xúc đã dàn dựng rồi mới đến thoại. Mắt vào trước vai, người nghe phản ứng sau khi lời bắt đầu. Đồng hồ dừng theo câu 048 của phần 10, giữ trạng thái khi tua và không tự đặt một số giây chưa có trong kịch bản.
- Khi kiểm tra toàn tập, đóng gói S04, S07, S31, S38, S50 và S52. Chạy lệnh chụp không kèm số cảnh. Sau khi đổi engine cần đóng gói và chụp lại. Báo cáo kiểm tra mã băm cảnh, khoảng cách tay, tư thế khi tua ngược và hướng đầu trước và sau ba câu ở ghế đá. Trục đo của ghế này là Z. Xem lại ảnh và phim để đánh giá biểu cảm, ngón tay, độ mượt và bố cục.

## Đợt 19 · Diễn tập trên cảnh H3

Đây là bước diễn tập trong bối cảnh đã dựng của E047. Phép thử P0k ở phần sau vẫn dùng cho phương án khối kiến trúc. Giữ nguyên bản khóa và Atlas. Chọn thư mục mới bên dưới `reviews/`.

```powershell
$review = 'episodes/H3-E047_riot_police_officer_zombie/reviews/rehearsal-take'
node pipeline/h3/compile-scene.mjs H3-E047 --rehearse --film-props --film-sets --sets-local --stages-only --parts 1 --out "$review/part-1"
node --input-type=module -e "import {buildH3Episode} from './pipeline/h3/build.mjs'; for(const id of ['s04_bayfront_gate','s07_competition_pool']) await buildH3Episode('$review/part-1/stages/'+id,{skipCheck:true})" review
python pipeline/h3/film-props/rehearsal/inspect_frames.py $review 4 7
node pipeline/h3/film-props/rehearsal/report.mjs $review
node --test pipeline/h3/film-props/rehearsal/rehearsal.test.mjs
```

Khi rà toàn tập, tạo các thư mục `part-<n>` với các phần không trùng nhau. Đóng gói các cảnh có `scene.rehearsal` (S04, S07, S31, S38, S50). Bỏ danh sách số cảnh khi chụp toàn bộ. `skipCheck` bỏ lần kiểm tra Hyperframes bên ngoài, bước kiểm tra dữ liệu cảnh của H3 vẫn chạy. Trình kiểm tra dùng Chromium không giao diện và không điều khiển màn hình.

- `compile_report.json` lưu `stages[].rehearsal`. Đường đi lấy mẫu cách nhau tối đa 8 cm với bán kính 24 cm trên mặt bằng. Kiểm tra ranh phòng và khối hộp tĩnh theo trục. Hai đường vòng thử ở S11 và S30 chỉ thay thế đường bị chắn khi còn đủ thời gian đứng chờ và không gặp vật cản mới. S31 dùng lối bên bàn. S50 đặt hai người và điểm rơi trong phạm vi mặt cầu.
- `scene.rehearsal` lưu các khoảng diễn theo giây cục bộ và người giữ đạo cụ. S04 dùng lại nhịp trao gốc. S07 loại cử chỉ nghe điện thoại khi gọi qua loa. S38 kéo phần dây mềm rồi trả về hình dạng ban đầu. S50 chuyển tư thế sau khi trao loa. Không thay đổi thời lượng câu, mốc cắt, thoại hoặc âm thanh.
- `rehearsal.md` và `rehearsal.json` tách ảnh còn thiếu, tia nhìn bị chắn, sai vị trí tay và đường đi bị chặn. Mã thoát 1 nghĩa là còn điểm chưa đạt, 2 là lỗi đầu vào. Sau khi đổi cảnh, đóng gói rồi chụp lại. Các ngưỡng tại `evidence.mjs` dùng để sàng lọc ảnh của tập. Độ lệch loa được đo so với điểm đích phía trước tấm che mặt.
- Phép đo tay tại một mốc không chứng minh toàn bộ động tác. Kiểm tra thêm vật chuyển động, đám đông, chi tiết trong suốt, giao cắt ngón tay, mặt đỡ và độ rõ của hình trong bản dựng. Các mục khảo sát trong hồ sơ Đợt 16 vẫn được liệt kê riêng.

## P0k · Blockout

Run from the project root after [P0j](h3-venue-variants.md). The CLI reads the episode and a generated variant bundle. Only the redirected reports are written.

```powershell
node pipeline/h3/venue-fit.mjs variants pipeline/h3/venue/fit/fixtures/script.json episodes/_venue_hospital/h3/clean/plan.json > variants.json
node pipeline/h3/venue-fit.mjs rehearse pipeline/h3/venue/fit/fixtures/script.json variants.json > rehearsal.json
node --test pipeline/h3/venue/fit/*.test.mjs
```

The [API](../pipeline/h3/venue/fit/rehearse.mjs) accepts `rehearse(requirements, candidates, options)`. Supply P0h output and the array `variants.candidates`. For a specific scene use e.g. `{scenes:{1:{fov:60,aspect:16/9,seconds:50,starts:{you:0}}}}`. Camera field of view is vertical in degrees. Times are seconds. Omit a time budget to measure travel without a proposed cut length.

## Reading the result

- Structural comparison is recomputed. Only checks flagged for rehearsal can change from unknown to pass or fail. Additional movement failures block the scene. Prior positive reports in the input are ignored. The candidate version hashes its actual plan, geometry and blockout.
- Inspect `sites[].candidates[].scenes[].proof`. Each actor route includes `points`, corresponding `times` and total `seconds`. Camera poses expose `pos`, `look`, `fov` and, on a tracking take, `t`. Sightlines record the two actors' foot positions and crossed panes. Camera or visibility failures include the measured issue.
- `rehearsed` means each site has a physically viable candidate, excluding the pending revisit check. A site without such a candidate blocks the rehearsal. `ready` and `selected` still require all mandatory checks, including continuity. The sample has a pending hospital return. Exit 0 means the report was produced and exit 2 indicates invalid input.

## Measurements and limits

All tests use the P0j metre-space blockout, including all floors in one coordinate system. Each route checks foot support and body clearance at intervals of at most 10 cm with a 54 cm standing width. Head clearance is 1.86 m. Speeds are 1.35 m/s on foot, 2.8 m/s for running and 1 m/s on rising or descending segments. The transfer check schedules two travellers two seconds apart unless the script supplies its own routes. Concurrent paths check closest horizontal separation on each shared time interval. Crowd capacity uses standing positions with 85 cm spacing outside these paths.

The gallery test checks eye-to-eye lines in both directions and projects head, foot and shoulder bounds with a Three.js perspective camera. It tests visibility at eye and chest height. The exhibit camera checks all eight corners and the centre for occlusion along a full orbit. Consecutive camera points are spaced at most 30 cm apart. A continuous transfer uses the actor's eye path with a 9 cm camera clearance. This is a first-person geometric rehearsal in one loaded volume. It is not a finished tracking shot or character animation.

The default lens is 60° at 16:9. Measurements use axis-aligned proxy boxes and standing silhouettes. They do not guarantee moving-limb clearance or final render visibility. Recheck after populating the set, keep the proxy and rendered geometry in sync and review important shots visually. Unsupported actions remain unresolved.
