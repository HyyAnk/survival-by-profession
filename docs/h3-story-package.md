# S5 · Hồ sơ sản xuất H3

Hợp đồng chạy hiện tại giữa Script Room (S) và video (V). [Tài liệu cầu nối cũ](script-h3-bridge.md) lưu lịch sử thiết kế. Đọc `S/rules/writing/H3_BRIDGE.md` cho phần việc của agent viết.

## Nguồn và bằng chứng

Tra `node tools/bridge.mjs brief WP5` tại S. `proof.wardrobe` chỉ áp dụng cho [bản thử bốn nghề](h3-demo.md#wp5--bốn-mũ-nghề-nghiệp). Mức `demo` cần bản WP5 mới nhất có MP4 và số đo khớp, cùng dấu kiểm nguồn, engine, báo cáo và ba cảnh đã đóng gói. Khi thiếu bằng chứng hoặc chỉ chạy `--build-only`, mức cao nhất là `compiler`. Bằng chứng cảnh đơn vẫn dùng đường dẫn riêng. Không dùng kết quả WP5 để tự đóng yêu cầu của một cảnh trong truyện.

Tại S, tra `node tools/bridge.mjs brief WP4` để xem `wardrobe`. [WP1](h3-character-v3.md#wp1--phụ-kiện-nghề-nghiệp) phân loại phụ kiện và giữ tóc. [WP2](h3-character-v3.md#wp2--diễn-tiến-trang-phục) chọn điểm chuyển giữa các cảnh. [WP3](h3-character-v3.md#wp3--tháo-và-rơi-mũ) có thể dựng lời kể như `You take off your police cap.` hoặc `Rhona's pilot cap falls off.` Nêu rõ người đội và món cần giữ. [WP4](h3-character-v3.md#wp4--kiểm-tra-phụ-kiện) báo khi cần xem lại thời gian đội mũ, lý do bỏ đồ bảo hộ và góc máy. Người dựng xử lý cảnh báo trong báo cáo dựng, giữ nguyên bản khóa. Gói S5 giữ nguyên.

Tra `node tools/bridge.mjs brief "bàn tay"` tại S để xem khả năng `hands`. Cảnh S3 mới dùng tay người Rig D và đổi sang tay zombie khi biến đổi. Khi bấm nút, mặc định dùng ngón trỏ. Nếu ngón cái có ý nghĩa với câu chuyện thì nêu rõ trong hành động. Các chi tiết như đan ngón, đặt tay lên vai và giữ cổ tay cần [dàn cảnh và xem lại điểm chạm](h3-venue-rehearsal.md#tay-người-và-tiếp-xúc-trong-bản-thử-h3). Mức `compiler` xác nhận bước chọn mẫu tay. Người dựng vẫn phải kiểm tra từng động tác. Giữ `clasp` và `pressFinger` ở phía bản dựng, không thêm trường vào truyện hay gói S5.

Đợt 20 dùng mã câu, người nói, người nghe và cách nói đã có để [thử diễn xuất](h3-venue-rehearsal.md#đợt-20--diễn-xuất-nhân-vật). Hướng nhìn, phản ứng và tiếp xúc tay thuộc bản dựng nội bộ. Cảnh ghế đá dùng riêng cho E047. Gói S5 giữ nguyên.

Đợt 19 dùng lại mã câu và mốc thời gian đã giao để [diễn tập không gian](h3-venue-rehearsal.md). `scene.rehearsal` thuộc máy dựng, không thêm trường bắt buộc vào gói S5. Bằng chứng hình ảnh chỉ có hiệu lực cho đúng phiên bản cảnh đã chụp.

Đợt 18 dùng `props[].id`, `item`, `look` và mã câu thoại của bản đã khóa để [dựng thử đạo cụ](h3-film-props.md). Mã tài sản trong gói S5 giữ nguyên. `localReview` chỉ là bằng chứng trong báo cáo thiết kế tại máy dựng. Chỉ tính mẫu có sẵn trong thư viện khi danh mục Atlas và module cùng khớp.

Đợt 16 thêm [kế hoạch phim trường](h3-venue-script-fit.md) tại `data.venues.design` của gói S5. Các gói phiên bản 2 trước đây vẫn đọc được. Khi nhập, giữ yêu cầu riêng của cảnh và dòng thời gian trong `bridge.scenes` nếu có, rồi đối chiếu lại danh mục tại máy dựng. Kiểm tra `locations[].visits[].requirements`, nguồn và các mục chưa đo. Kế hoạch không cấp quyền thay đổi địa điểm.

S gọi `pipeline/h3/bridge/index.mjs` tại V. Chỉ đọc trong lúc đánh giá. Cùng parser H3, bộ kiểm tra kịch bản, Atlas, layout và từ điển chuyển động với pipeline. Mỗi Situation Bar tạo một cảnh có nguồn dòng, Part, ngày, người có mặt, địa điểm, thoại, lời kể, gợi ý hành động và cảm xúc. Bỏ recap, scorecard và coda khỏi luồng trạng thái mới. Hồi ức và cảnh ngoài trục thời gian được tách riêng. Ý đồ ưu tiên ghi chú agent, rồi hành động trong kế hoạch S4 đúng Part, thứ tự và ngày, rồi chỉ dẫn sân khấu. Nếu thiếu, yêu cầu rà lại.

Danh mục nêu đường dẫn hiện thực, điểm gọi compiler và bằng chứng bản dựng riêng biệt. Chỉ ghi nhận các phép đo cụ thể từ demo gần nhất khi có HTML, engine trùng dấu kiểm, báo cáo biên dịch đúng tập, cảnh và thời lượng. Đối chiếu số shot và lỗi camera, thoại và số khẩu hình. `null` nghĩa là chưa chứng minh. Không suy ra đã render, đã duyệt hình ảnh hay mọi cảnh cùng loại đều chạy được. Tên trong City Kit, Atlas và từ điển compiler chỉ là gợi ý tra cứu.

Demo cảnh đơn ghi `compile_report.json` cạnh `demo.json`. Cảnh dựng qua quy trình Part đặt báo cáo trong `source/`. Nếu thiếu báo cáo hoặc có cả hai bản trong cùng thư mục demo, cầu nối không xác nhận số liệu. Dựng lại cảnh trong thư mục mới bằng [lệnh demo](h3-demo.md).

## A8.4 · Đồng bộ năng lực và phản hồi cảnh

Mục `dialogue` bao gồm [chỉ dẫn dựng Đợt 8](#đợt-8--chỉ-dẫn-từng-nhịp). [Thử nghiệm ngày 30 H3-E047](h3-demo.md#ngày-30-h3-e047) vẫn dùng tệp riêng `pilot/day30_v01.json`. Không nhập tệp thử đó vào S5.

Nguồn duy nhất là bảng `features` trong `pipeline/h3/bridge/capabilities.mjs` ở V. Mỗi hàng JSON gồm nhóm, ID ổn định, mô-đun, dấu hiệu compiler hoặc `null`, từ khóa, tên tiếng Việt, gợi ý kể chuyện và giới hạn cần thử. Cập nhật hàng cùng tính năng. Chỉ thêm phép đo trong `evidence.mjs` khi có dữ liệu đối chiếu được. Đăng ký ID trong `agent-system/registry/discovery/features.json` và thử cả trường hợp không có bằng chứng. Doctor kiểm tra cấu trúc tĩnh, không đánh giá chất lượng gợi ý.

Tại S, `node tools/bridge.mjs brief "mất điện"` lấy dữ liệu mới mỗi lần chạy. `catalog` có thêm đường dẫn, điểm gọi và dấu kiểm. Phân tích mã tĩnh có thể bỏ sót cách gọi gián tiếp. Demo là bằng chứng lịch sử của một cảnh với engine trùng khớp. Không khẳng định bản compiler hiện tại đã tạo demo đó. Không có demo hợp lệ thì bỏ mức demo. Thiếu V thì hoãn đối chiếu.

`node tools/bridge.mjs gaps H3-E###` đọc bản thảo hiện hành qua preview. `node tools/bridge.mjs gaps <bridge.json> --report <compile_report.json>` đối chiếu gói đã khóa với mã H3 hiện tại và báo cáo có cùng tập và SHA-256 của gói. Có thể bỏ `--report` để chỉ đối chiếu danh mục. Lệnh chỉ đọc. `changes` so ID, nguồn trực tiếp, hướng dẫn, điểm nối và demo. `compilerChanged` so riêng tệp compile-scene, không bao quát phụ thuộc gián tiếp. Gói cũ thiếu dấu kiểm có `incompleteBaseline` và có thể có `compilerChanged: null`. Vẫn đọc envelope phiên bản 2. Xuất lại khi nguồn thay đổi có thể sinh gói mới, giữ nguyên gói cũ.

`requests` phân biệt `origin` từ kịch bản và compiler, giữ mức ưu tiên, Part, cảnh, dòng nếu có và ý đồ. `features[].line` tùy chọn phải thuộc cảnh. Mức `current` không đóng yêu cầu, kể cả với thao tác đã đo ở demo khác. `coverage.missing` và `coverage.kept` chỉ ra cảnh chưa chạy hoặc được giữ nguyên. Không suy ra cảnh đạt từ danh sách trống. Xử lý cách dựng trước. Chuyển lại S3 nếu phải đổi nội dung đã duyệt. Không tự động sửa, nhập nguồn hoặc dựng lại.

## Đợt 8 · Chỉ dẫn từng nhịp

Đọc `scenes[].reading` khi preview. Máy dùng nhãn, tên, thoại và từ điển để gợi ý vai trò từng câu, chủ thể, người nghe, chuyển động và chỗ cần đọc lại. Agent đối chiếu với mục đích cảnh, điều khán giả cần hiểu, hành động thực sự diễn ra và hậu quả. Máy không tự viết lại lời kể, không đoán người được gọi bằng đại từ mơ hồ và không tự kéo dài cảnh theo số động từ.

Trong `draft_vNN.bridge.json` của đúng bản, giữ `draftHash`, `intent`, `events`, `features` và các cảnh đã có. Thêm `beats` vào từng cảnh cần chỉ đạo. Ví dụ dưới đây minh họa các mã dòng giả định.

```json
{"n":1,"intent":"June tiếp nhận việc điểm danh.","beats":[
  {"line":"s1_002","actor":"you","visual":"You point.","intent":"Nhường lượt","detail":"Dòng cuối còn trống"},
  {"after":"s1_003","seconds":2.4,"actor":"june","visual":"June nods.","react":"you","focus":"june","sound":"Paper rustle"}
]}
```

- `line` gắn một hành động vào thời gian của một câu kể. Bản thu và chữ gốc giữ nguyên. `visual` là mô tả diễn xuất tiếng Anh dùng để dựng thay cho nội dung lời kể. Khi dựng thoại, dùng người nói và người nghe của dòng thoại. Muốn giữ lại phản ứng sau thoại thì dùng `after`.
- `after` trỏ tới một câu kể, thoại hoặc bar trong cùng cảnh. `seconds` là số giây dương với độ phân giải mili giây. Các nhịp cùng mốc diễn ra theo thứ tự đã ghi, sau khoảng nghỉ có sẵn. Chúng mang mã riêng như `s1_003_a1`, không đổi số dòng thu, không cộng từ, không phát giọng hoặc khẩu hình. Thời lượng trong preview là ước tính. Đo lại bằng timeline sau thu.
- Bắt buộc có `actor` và `visual`. Dùng ID nhân vật trong frontmatter, nhân vật chính giữ ID `you`. `react` hướng ánh nhìn của người khác về chủ thể. `focus` chọn người cần thấy. Kiểm tra riêng khi có xe, hành động phức tạp hoặc vị trí bị khuất. `detail` chuyển thành yêu cầu kiểm tra hình quan trọng. `sound` ghi yêu cầu âm thanh cho người dựng, chưa tự tạo SFX.
- Kịch bản kênh giữ ngôi hai hiện tại. Gói có chỉ dẫn nhịp tách giọng thoại chính khỏi giọng kể trên toàn tập. Kịch bản thử độc lập có thể ghi `narration_mode: third_person` và tên nhân vật chính, dùng tên đầu làm nhãn thoại nếu không trùng. Không tự chuyển ngôi bản đã duyệt. Gói cũ thiếu `beats` và không chọn chế độ thử giữ cách thu cũ. Giữ nguyên chỉ đạo giọng chỉnh tay.
- Khi mốc thay đổi, nhập lại đúng gói rồi chạy lại voice trước compile. Đọc `compile_report.json → stages[].direction.beats` và `scene.json → compiled.direction` theo thời gian cục bộ và chỉ số shot từ 0. Kiểm tra `gaps` theo dòng. Với cảnh đã dựng tay được giữ lại, đối chiếu riêng với timeline mới. Mã khung hình và chuyển động chỉ là bằng chứng dữ liệu. Xem render để kiểm tra che khuất và nhịp diễn.

Chạy `node --test agent-system/acceptance/direction.test.mjs` tại V. Đặt `$env:H3_DIRECTION_AUDIO='1'` để thử Kokoro bằng giọng thật của mô hình cục bộ và giữ cảnh mẫu ở `episodes/_h3_demo_direction-*`.

## Đợt 9 · Đường đi và trao đạo cụ

Trong mỗi nhịp Đợt 8, thêm đúng một chỉ dẫn `spatial` khi vị trí hoặc người giữ đồ quyết định ý nghĩa của cảnh. Giữ `visual` cho người dựng. Chỉ dẫn có cấu trúc được ưu tiên khi chọn động tác. Không có `spatial` thì dùng cách dựng cũ.

```json
{"after":"s9_172","seconds":3.2,"actor":"you","visual":"You hand June the radio.","focus":"june","react":"june",
 "spatial":{"to":"june","give":"depot_set","fromHand":"R","toHand":"L","start":"giver"}}
```

- `{"mark":"desk"}` đi tới điểm đứng của mốc trong set. `{"to":"june"}` tiến lại và quay về phía nhau. Chọn ID có trong cảnh. S3 tìm đường trên mặt sàn tầng trệt theo vùng, tường, cửa, đồ đạc có kích thước và vị trí nhân vật. Nếu thiếu thời gian, kiểm tra số giây tối thiểu trong `gaps`.
- Để trao đồ, thêm `give` là ID riêng trong `props` cùng hai tay `L` hoặc `R`. Hỗ trợ mẫu cầm một tay thuộc nhóm `radio` (trừ `field_radio`), `phone`, `keys`, `paperwork`, `bottle`, `flashlight`. Mặc định người trao phải đang cầm đúng món. Chỉ dùng `start:"giver"` khi lịch ngày đã ghi kết quả, đúng món đang ở đúng tay người nhận và tay người trao trống. Thao tác này khôi phục đầu cảnh cục bộ. Các lần trao tiếp theo theo thứ tự thời gian trong cảnh, không ghi ngược vào lịch ngày. Ghi rõ từng lần chuyển của cùng món.
- Trong `compile_report.md` và `compile_report.json → stages[].spatial` hoặc `scene.json → compiled.spatial`, đối chiếu `line`, đường XZ theo mét, `arrive` và `contact` theo giây của cảnh. `blocked` dừng nhịp trước khi đi hay đổi tay. `review` giữ thao tác đã tạo nhưng cảnh báo về người giữ, hai chủ thể trong shot hoặc khoảng cách cổ tay trên 0,18 m. `planned` là kết quả lập kế hoạch. Xem render để đánh giá độ khớp của bàn tay và che khuất. Chuyển tầng, đám đông di động, xe và cảnh có biên đạo riêng cần kiểm tra riêng.

Chạy `node --test agent-system/acceptance/spatial.test.mjs` ở V. Đặt `$env:H3_SPATIAL_AUDIO='1'` để tạo và giữ cảnh mẫu có tiếng Kokoro tại `episodes/_h3_demo_spatial-*`.

## Đợt 10 · Cinematic Camera V3

Khi cảnh có chỉ dẫn `beats`, S3 kiểm tra thêm góc máy theo chuyển động đã dựng. Mặc định, một lần trao đồ thành công có thể được quay từ trung cảnh hai người sang cận tay rồi sang người nhận. Nếu góc hiện tại đã đủ rõ, có thể giữ nguyên. Cảnh không có chỉ dẫn tiếp tục dùng cách dựng trước. Không đổi thoại, thời lượng hay vị trí diễn viên để lấy góc.

Mỗi nhịp nhận thêm trường `camera` tùy chọn. Đây là ví dụ đi kèm nhịp trao đồ Đợt 9.

```json
{"after":"s9_172","seconds":3.2,"actor":"you","visual":"You hand June the radio.","focus":"june","camera":"detail",
 "spatial":{"to":"june","give":"depot_set","fromHand":"R","toHand":"L","start":"giver"}}
```

| Giá trị | Ý đồ |
|---|---|
| `hold` | Giữ cách quay hiện tại, bỏ qua việc đổi góc của V3 trên cú máy này |
| `follow` | Lia từ máy đứng, giữ đầu và chân nhân vật di chuyển trong khung. Dùng với một người, có thể kèm `spatial.mark` |
| `reaction` | Ưu tiên người ở `focus` hoặc chính `actor` trong nhịp riêng. Tách khỏi nhịp hai người `spatial.to` |
| `detail` | Đề nghị cận hai tay khi trao đúng món qua `spatial.give`. Trường văn bản `detail` của Đợt 8 vẫn là ghi chú cần người xem lại |

Cảnh cận trao đồ bắt đầu 0,52 giây trước và kết thúc 0,36 giây sau mốc tiếp xúc. S3 thử góc cùng phía trục, kiểm tra hình chiếu cổ tay ở năm thời điểm và tránh cắt ngang thoại. Tính cả các điểm nhấn cận đã đặt, giới hạn 10% thời lượng và giữ khoảng cách 3 giây. Giữ góc cũ khi góc cận không đủ rõ hoặc không đủ thời gian. Không ghi đè máy đặt tay, góc xe hay hồi tưởng.

Đọc `compile_report.md`, `stages[].cinematic` và `scene.json → compiled.cinematic` theo dòng và chỉ số cú máy từ 0. `planned` ghi phương án đã chọn, `held` ghi lý do giữ góc cũ, `review` yêu cầu kiểm tra lại độ rõ sau các bước chỉnh máy. Yêu cầu rõ ràng không thực hiện được trả về `gaps` loại `camera`. `handSpan` là tỷ lệ ngang giữa hai cổ tay so với chiều rộng ảnh lúc trao. Phép đo chưa xác nhận từng ngón tay hoặc toàn bộ đạo cụ đều hiện rõ. Xem render tại điểm cắt.

Chạy `node --test pipeline/h3/camera-direction.test.mjs pipeline/h3/cinematic.test.mjs agent-system/acceptance/spatial.test.mjs`.

## Đợt 11 · Character Performance và Persistent State

Dùng `performance` cho `actor`, `reaction` cho `react` hoặc người ở `spatial.to`. Ví dụ sau mở rộng nhịp trao đồ ở trên. Trong kịch bản, một khoảng im lặng có thể đủ để người xem nhận ra June sợ nghe câu trả lời.

```json
{"after":"s9_172","seconds":3.2,"actor":"you","visual":"You hand June the radio.","camera":"detail",
 "spatial":{"to":"june","give":"depot_set","fromHand":"R","toHand":"L","start":"giver"},
 "performance":{"pose":"exhausted","intensity":0.8,"gaze":"down"},
 "reaction":{"pose":"worried","gesture":"hesitate","gaze":"down","persist":"day"}}
```

- `pose` bắt buộc, chọn một tên trong `HUMAN_POSES` ở [face-performance.js](../channel/h3/engine/face-performance.js). `intensity` từ 0 đến 1, mặc định 1. Phản ứng trễ 0,16 giây sau lúc trao đồ, lúc đến nơi hoặc đầu nhịp nếu không có di chuyển.
- `gaze` gồm `down`, `left`, `right`, `steady`, `blink` theo mặt nhân vật. `gesture` gồm `hesitate`, `sag_forward`, `catch_breath`, `appeal`, `listen_left`, `listen_right`. Hai chỉ dẫn này chỉ diễn một lần. S3 ưu tiên biểu cảm đã đặt riêng, động tác tiếp xúc và thoại.
- Bỏ `persist` để diễn trong nhịp rồi trở lại nét mặt trước đó. Dùng `day` đến hết ngày, `episode` đến hết tập. Chỉ dẫn lưu mới thay chỉ dẫn cũ của cùng người. Với `clear`, diễn nét mặt yêu cầu rồi trở về nét mặc định, xóa trạng thái đã lưu. Hồi tưởng, mở đầu tách thời gian và recap không truyền trạng thái sang tuyến chính.
- Đạo cụ có tên trao thành công ở Đợt 9 theo đúng người và tay trong cùng ngày. S3 đối chiếu mốc cuối của đạo cụ và tôn trọng chỉ dẫn tay viết riêng. Nếu tay bận hoặc quyền giữ đồ mâu thuẫn, xem cảnh báo `performance`. Sang ngày mới dùng lại trang bị của ngày đó.

Đọc `reading[].performers` trong S5 để biết ý đồ. Đối chiếu `stages[].performance` của báo cáo S3 với `compiled.performance` trong cảnh. `opening` và `closing` lưu nét mặt và đạo cụ cùng dòng gốc. `records` ghi thời gian theo giây, `applied` khi đã tạo chỉ dẫn, `partial` khi thiếu ánh mắt hoặc cử chỉ và `blocked` khi không diễn được. Các nhịp tương tác cần xem lại không truyền kết quả chưa xác minh. Xem bản dựng để đánh giá độ rõ, nhịp diễn và hướng mắt.

Khi chạy `--scenes` hoặc `--parts`, S3 đối chiếu chuỗi nguồn và kết quả cảnh trước. Nếu có `incompleteFrom`, dựng lại từ cảnh được báo, kiểm tra riêng cảnh đã làm tay. Không xóa cảnh làm tay để bỏ cảnh báo. Chạy `node --test pipeline/h3/performance-state.test.mjs agent-system/acceptance/performance.test.mjs` ở V. Đặt `$env:H3_PERFORMANCE_AUDIO='1'` để giữ mẫu hai cảnh có tiếng ở `episodes/_h3_demo_performance-*`.

## Đợt 12 · Đám đông và lối đi

Với [Z13](h3-zombie-v3.md#z13--phản-ứng-trước-khi-đuổi), chừa một nhịp để zombie ngẩng đầu, xoay người rồi mới lao tới. [Z14](h3-zombie-v3.md#z14--đổi-đích-theo-tiếng-động) cho zombie rảnh đổi hướng tới nơi vừa phát tiếng. Có thể kể cảnh nhân vật gây tiếng ở một nơi rồi lặng lẽ rời đi. Ghi rõ nơi phát tiếng và thời điểm trong chỉ đạo cảnh. Khi dựng, hiệu ứng cần có tọa độ hoặc vai phát tiếng. Từ khóa `sound` trong nhịp truyện chưa tự đặt nguồn. Đám đông nhìn thấy mục tiêu người sống vẫn ưu tiên đuổi người đó.

[Z15](h3-zombie-v3.md#z15--tìm-kiếm-khi-mất-dấu-âm-thanh) cho zombie dừng nghe và nhìn quanh nơi vừa phát tiếng. Chừa khoảng bốn giây sau khi nó đến nếu cần thấy trọn nhịp. Một tiếng từ hướng khác có thể cắt ngang.

[Z16](h3-zombie-v3.md#z16--đường-vòng-tới-nguồn-âm) cho zombie vòng qua bàn hoặc chạy qua cửa đang mở tới nơi phát tiếng ở phòng bên trên cùng tầng. Ghi rõ nơi gây tiếng và trạng thái cửa khi zombie nghe thấy. Với hành lang dài hoặc cầu thang, cần chỉ đạo đường đi riêng.

[Z17](h3-zombie-v3.md#z17--chờ-cửa-mở) cho zombie dừng nghe trước cửa đóng. Nếu cửa mở trong lúc nó còn chú ý, nó có thể đi tiếp tới chỗ vừa phát tiếng. Chừa khoảng ba đến bốn giây kể từ lúc nó dừng và ghi rõ ai hoặc điều gì làm cửa mở. Zombie không tự mở khóa.

[Z18](h3-zombie-v3.md#z18--cào-cửa-khi-chờ) cho một zombie vai riêng đưa tay lên cào cửa đặc trong lúc chờ. Chừa khoảng hai giây sau khi dừng để thấy hai nhịp cào. Cửa phải trong tầm tay, mở về phía bên kia. Đám đông vẫn dùng Z17 khi chờ.

[Z19](h3-zombie-v3.md#z19--tiếng-cào-thu-hút-đám-đông) tự phối tiếng móng kéo trên cửa. Nếu muốn tiếng cào kéo thêm zombie đến, chỉ rõ nhóm nào nghe được. Khi dàn cảnh, đặt `motion.scratchRadius` theo mét trên vai cào cửa. Nhóm nghe được sẽ tìm đến cửa, kể cả khi chúng không nghe thấy tiếng động ban đầu.

[Z20](h3-zombie-v3.md#z20--vai-riêng-nghe-tiếng-cào) cho zombie vai riêng đang rảnh nghe cùng tiếng cào và chạy tới bên khung cửa. Nêu rõ con nào nghe âm ban đầu và con nào chỉ nghe tiếng cào. Con chỉ nghe tiếng cào sẽ dừng lại nghe bên cửa kể cả khi cửa mở. Đặt `motion.hearScratches: false` nếu một vai vẫn cần nghe các âm khác nhưng phải bỏ qua tiếng cào.

S5 nhận `crowd` trên nhịp Đợt 8. Dùng đúng tên nhóm nền trong `% CAST`, kể cả phần chỉ số lượng. Đặt `count` từ 2 đến 120 cho nhóm chưa ghi số. Số đã ghi trong kịch bản được ưu tiên, không thay thế vai có tên. Thiếu nhóm, sai số người hoặc nhóm đang dùng vai tiền cảnh riêng cần kiểm tra lại. Cảnh không dùng `crowd` giữ cách dựng cũ.

```json
{"line":"s8_063","actor":"nell","visual":"Nell waits.",
 "crowd":{"group":"waiting families","count":16,"action":"listen","responders":4}}
```

- `listen` hướng người nghe về `actor` sau độ trễ riêng. Không ghi `responders` thì cả nhóm được chỉ dẫn. Nếu giới hạn số người, bộ mô phỏng ưu tiên người ở gần và cần đổi hướng. Đây là số người được chọn. Cần xem hình để biết bao nhiêu người hiện rõ.
- `queue` cần mã `door` của cửa bản lề hoặc cửa đôi tầng trệt. Nhóm xếp theo khoảng cách, một hoặc hai người mỗi hàng tùy độ rộng. Chừa lối cho cánh cửa, giữ vị trí nhân vật đặt tay. Chỉ dẫn nhóm duy trì tới nhịp tiếp theo của nhóm trong cảnh.
- `pass` đợi cửa mở và giải phóng từng hàng. `open:true` cho phép tạo chuyển động mở cửa đóng hoặc hé. Không tự mở cửa khóa, ghi đè lịch đóng hoặc thay điều khiển của phim trường. Khi cần tay người chạm cửa, dàn động tác riêng và kiểm tra trên hình.

Ví dụ hai nhịp liên tiếp trong phòng chờ có `families` ở CAST và cửa `er_doors` trong bối cảnh.

```json
[
  {"after":"s1_003","seconds":4.6,"actor":"june","visual":"June watches the line.",
   "crowd":{"group":"families","count":12,"action":"queue","door":"er_doors"}},
  {"after":"s1_003","seconds":10,"actor":"june","visual":"June nods.",
   "crowd":{"group":"families","action":"pass","door":"er_doors","open":true}}
]
```

Đối chiếu `reading[].crowd` với `stages[].crowdBehavior` và `compiled.crowdBehavior`. `t` là giây bắt đầu nhịp, `ready` là lúc có thể phản ứng. Với `pass`, S3 đo giao cắt ngưỡng cửa trên mô phỏng theo nhịp 0,1 giây. Đọc `crossed`, `firstCross`, `lastCross` cùng `count`. `blocked` chỉ ra nhịp không thể lập kế hoạch, `review` báo đi sớm hoặc chưa qua đủ. Kiểm tra thêm che khuất, vật cản, khoảng trống phía bên kia và âm thanh. Chưa hỗ trợ hành trình nhiều tầng hay lưu vị trí từng người nền qua cảnh.

Tại V chạy `node --test pipeline/h3/crowd-flow.test.mjs agent-system/acceptance/crowd.test.mjs`. Đặt `$env:H3_CROWD_AUDIO='1'` để giữ cảnh thử có tiếng trong `episodes/_h3_demo_crowd-*`.

## Đợt 13 · Automated Film QA

Sau khi biên dịch, xem `h3/compile_report.md` và `compile_report.json → filmQA`. Đếm cảnh thực sự kiểm tra ở `checked` và cảnh giữ nguyên hoặc ngoài phạm vi ở `unchecked`. `partial` nghĩa là thiếu cảnh, `review` cần người xem, `blocked` có lỗi camera. Kiểm tra cả `unchecked` khi báo cáo có lỗi. `pass` chỉ áp dụng cho các phép đo đã chạy.

- Trong `stages[].filmQA.checks`, đối chiếu dòng, shot và giây tính từ đầu cảnh. Với chủ thể được chỉ định, kiểm tra mặt người nói và người phản ứng trong ít nhất 80% mẫu. Với nhóm `listen` có số người đáp nhỏ hơn sĩ số, so sánh `expected`, `turned` và `visible`. Một lượt được tính là nhìn thấy khi góc quay đạt 30° và đầu người đó hiện rõ trong ít nhất hai mẫu.
- `repairs` lưu giá trị máy trước và sau cùng phép đo ban đầu. Máy chỉ thử sửa cảnh tự dựng phù hợp và kiểm tra lại góc, trục, độ che và vùng nhìn. `film-qa` trong danh sách việc cần làm chỉ ra dòng còn vướng. Giữ nhịp kể và lời thoại đã chốt.
- Sau render, đọc `<file>.mp4.qa.json` bên cạnh phim. `mix` ghi phép đo trước sửa và bản thử nếu có. Dùng `node pipeline/h3/verify-render.mjs "<file>.mp4" --audio --qa` để kiểm tra lại phim có âm thanh. Dùng `--no-audio` cho cảnh câm. Lệnh cập nhật báo cáo, giữ nguyên MP4. `incomplete` yêu cầu chạy lại sau khi xử lý lỗi đọc hoặc đo.
- Xem hình ở các mốc tối, đen, đứng hình và nghe khoảng lặng trước khi quyết định chỉnh. Kết quả hình học không xác nhận được ánh sáng, hướng mắt, ý nghĩa của quãng nghỉ hay vật che trong từng pixel. Không tự tăng sáng cảnh mất điện hay chèn lời kể vào đoạn im lặng.

## Kiểm tra không gian

`fit` dùng [yêu cầu địa điểm](h3-venue-requirements.md), so sánh mặt bằng, diễn tập và kiểm tra lịch sử. `--candidates` nhận mảng hoặc kết quả variants chứa `candidates`. Có thể so sánh ứng viên chỉ có plan. Chỉ diễn tập ứng viên có cả blockout và geometry. `--rehearsal` nhận tùy chọn theo cảnh của công cụ rehearsal. Đối chiếu từng site, timeline và proof, kể cả khi phương án khác đã qua. Tuyến đường dùng atlas-route giữa các điểm liên tiếp đã biết. Khoảng cách giả định hoặc không tìm được đường cần rà.

Khi có registry cục bộ được cấp riêng, `--bindings` dùng loadVisit chỉ đọc. Dữ liệu dùng đối chiếu là chính đầu vào fit hoặc `venueInput` trong kết quả phân tích. Sai mã tập, nội dung, phiên bản hoặc hình học thì không nhận bằng chứng. Một variant diễn tập đạt chưa phải binding. S5 không sửa Atlas, không nhận công trình và không thay kế hoạch phim trường.

## Liên tục và yêu cầu

Ghi chú gắn với SHA-256 bản thảo. Mỗi sự kiện có dòng chứng minh, domain, subject, field, value và tùy chọn before. Dùng chuỗi có nghĩa, mã chủ thể ổn định trong series. Bảy domain gồm `character`, `knowledge`, `relationship`, `prop`, `building`, `vehicle`, `world`. Ví dụ, `before: "unknown"` chỉ khớp khi có giá trị đó trong sổ. Thiếu dữ kiện không đồng nghĩa nhân vật chưa biết. Lưu sự kiện đầu tiên có chứng cứ, kiểm tra điều kiện trước ở lần thay đổi sau. Mâu thuẫn được giữ trong conflicts và không thay thế trạng thái cũ.

Máy lấy trạng thái có căn cứ từ ngày, CAST, cách nói, loadout có mã prop, khu vực, cửa và fortify. Agent rà nghĩa lời thoại, kiến thức, sức khỏe, quan hệ và nhận dạng cùng một người, xe hay vật qua nhiều cảnh. `continuity.parts` giữ đầu mỗi Part. Tập sau chỉ nhận trạng thái cuối từ gói khóa đúng series, prev và thứ tự, không còn xung đột. Yêu cầu ghi rõ cảnh hoặc dòng khi có, ưu tiên story, production, optional. Kiểm tra cả các cảnh báo, nhu cầu frontmatter và khoảng trống compiler. Không có bộ suy luận hiểu hết văn xuôi.

## Nhập tại V

Sau khi được phép sản xuất, thực hiện [kiểm tra hồ sơ](../agent-system/domains/h3-production.md) với đúng bản nhận từ Drive. Khi có gói S5, dùng hai tệp cùng nguồn với lệnh sau.

```text
node pipeline/ingest.mjs --file <ID>_script_final.md --bridge <bridge.json> --folder <folder>
```

Envelope `sbp.h3-bridge/2` giữ mã SHA-256 của JSON data. Ingest kiểm tra dấu kiểm, bản khóa, mã tập và sơ đồ cảnh trước khi tạo thư mục tập hoặc cập nhật usage. Dấu kiểm phát hiện sai phiên bản, không xác thực người phê duyệt. Đối chiếu hồ sơ A5 và quyết định gốc riêng. Nếu thiếu tệp kèm trong một gói đã biết, lấy lại đúng phiên bản. Luồng cũ không có gói vẫn dùng ingest thông thường.

Tiếp tục voice → compile → build → snapshot → render theo quy trình H3. Compiler nhận `episode.json.bridge`, đưa chỉ dẫn và biến động vào `scene.json.storyBrief` ở cảnh tạo mới, giữ nguyên cảnh làm tay. Đọc `compile_report.json → bridge.requests` để xem cả yêu cầu chưa kiểm chứng và gaps thật. Chỉ dẫn là dữ liệu cho đạo diễn, chưa tự điều khiển máy quay hoặc thay đổi hình học, vật lý và diễn xuất. Giữ cổng voice-first. Không dùng thời gian ước tính cho tập thật.
