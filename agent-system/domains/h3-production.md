# Sản xuất H3

[Bản thử WP5](../../docs/h3-demo.md#wp5--bốn-mũ-nghề-nghiệp) dùng riêng cho kiểm tra phụ kiện qua hai Part. Đối chiếu cảnh nguồn và cảnh đã dàn góc máy. Duyệt màu áo, khung hình và âm thanh riêng với kết quả kiểm tra mũ.

Với [WP4](../../docs/h3-character-v3.md#wp4--kiểm-tra-phụ-kiện), xem `filmQA.accessories` và `gaps.json`. Sửa lỗi chặn ở nguồn dựng trước khi đóng gói. Duyệt điểm cắt, công dụng bảo hộ và khung hình ở các mốc `review`. Giữ nguyên bản khóa và cảnh đã sửa tay. Không bỏ mũ tự động theo đồng hồ.

Với [WP3](../../docs/h3-character-v3.md#wp3--tháo-và-rơi-mũ), so `hatMotions` với `cast.json` và dòng nguồn. Kiểm tra `gaps` nếu thiếu tay trống, thời gian, chỗ đáp hoặc bản dựng cảnh trước. Chạy `node --test pipeline/h3/compile/hat-motion.test.mjs pipeline/h3/compile/wardrobe-episode.test.mjs` và `node pipeline/h3/validate.mjs <stage>`.

Với [diễn tiến trang phục WP2](../../docs/h3-character-v3.md#wp2--diễn-tiến-trang-phục), kiểm tra `wardrobeProgression` trong báo cáo toàn tập rồi so `cast.json` trước và sau điểm cắt. Xem lại các mục `review` và cảnh giữ nguyên có kế hoạch thay đổi. Dùng `node --test pipeline/h3/compile/wardrobe-*.test.mjs pipeline/h3/part/continuity.test.mjs` để thử cả chế độ dựng riêng cảnh và Part.

Sau khi nhập H3, đọc [kế hoạch phim trường](../../docs/h3-venue-script-fit.md) trong `production-design.md` trước khi bố trí diễn viên. Sau khi biên dịch, tra `h3/production-design.md` và đối chiếu các cảnh chưa kiểm chứng. Khi có `production-design` trong danh sách duyệt pilot, xử lý từng địa điểm bị ảnh hưởng trước khi nghiệm thu.

Bắt đầu từ [trạng thái tập](../SYSTEM_MAP.md#h3-production). Chọn bước gần nhất có đủ dữ liệu hợp lệ.

**Bàn tay Rig D**. Cảnh S3 mới tự dùng `handModel: "grouped"`. Bản lưu cũ thiếu trường này giữ tay cũ. Muốn nhận mẫu mới, biên dịch lại từ nguồn và đóng gói vào thư mục riêng. Bấm nút mặc định bằng ngón trỏ, chỉ chuyển sang ngón cái khi có chỉ định. Kiểm tra [tiếp xúc và đổi mẫu khi biến thành zombie](../../docs/h3-venue-rehearsal.md#tay-người-và-tiếp-xúc-trong-bản-thử-h3) bằng `inspect_hands.py` và xem hình ở lúc chạm, giữ và rời tay.

Nếu đóng gói báo `CROWD_WARDROBE`, tra [hai phom trang phục cùng khung hình](../../docs/h3-zombie-wardrobe.md#phân-bổ-trong-đám-đông) theo góc máy và mốc lỗi trong `filmQA.wardrobe`. Sửa từ nguồn, giữ nguyên nhận diện qua cảnh và kiểm tra lại bản đóng gói.

Với màu áo, xem `video/wardrobe-review.json` sau khi đóng gói có kiểm tra. Nếu còn `review`, xem lại các mốc có xung đột hoặc không đo được. Bản dựng thử `--skip-check` bỏ qua kiểm tra ảnh. Cảnh cũ cần biên dịch lại để có `filmQA.colour`.

Nếu gặp `HERO_WARDROBE`, biên dịch lại và kiểm tra [đồng phục nhân vật chính](../../docs/h3-zombie-wardrobe.md#vai-có-tên) theo nghề. Giữ nguyên màu vàng ở phụ kiện và chi tiết, không dùng làm nền cả áo.

Khi kiểm tra [highlight nhân vật chính](../../docs/h3-architecture.md#hero-highlight), đối chiếu `world.hero` ở cảnh S3 và bản đóng gói. Cảnh có `you` mặc định bật viền và quầng sáng. Giữ cấu hình riêng hoặc `hero: false` khi biên dịch lại cùng cảnh. So góc rộng với cảnh cận vì độ sáng tự giảm khi nhân vật chiếm phần lớn khung hình.

Nếu nhận kèm `bridge.json`, theo [hồ sơ S5](../../docs/h3-story-package.md). Đối chiếu bản khóa và chuyển tệp kèm qua `--bridge`. Với `beats`, chạy voice sau mỗi thay đổi mốc. Đối chiếu giọng nhân vật, thời lượng `action`, chủ thể và phản ứng trong `stages[].direction.beats`. Với `spatial`, kiểm tra đường đi, thời gian đến, trao đúng tay và chủ thể trong hình qua `stages[].spatial`, các cảnh báo `interaction` và bản dựng. Với Camera V3, xem `stages[].cinematic`, điểm cắt cận tay, phản ứng và các cảnh báo `camera`. Với Đợt 11, so sánh `closing` và `opening` ở `stages[].performance`, xem lại cảnh báo `partial`, `blocked` và `incompleteFrom` trước khi nối cảnh. Với Đợt 12, đối chiếu `stages[].crowdBehavior`, giờ cửa mở, số người qua và tầm nhìn của người nói. Với Đợt 13, kiểm tra `filmQA.unchecked`, đối chiếu `stages[].filmQA.checks` và `repairs` với khung hình. Sau render xem `<file>.mp4.qa.json`, mở các mốc bị đánh dấu và kiểm tra bản phối cuối. Sau compile, đọc `compile_report.json → bridge.requests` và kiểm tra cảnh làm tay.

Với tập có [hồ sơ A5](../audit/A5.md), đối chiếu ở V trước khi nhập bằng `node agent-system/handoff.mjs H3-E### --file <bản nhận>`. Nếu lệch, giữ nguyên nguồn và xác minh lại. Sau khi nhập, chạy lại không có `--file` để kiểm tra bản cục bộ. Trạng thái dựng theo pipeline hiện hành.

| Tình trạng | Việc tiếp theo |
|---|---|
| Chưa có bản khóa | Giữ ở [phòng viết](script-room.md). Không dùng bản nháp để nhập thử |
| Đã có bản khóa, chưa có nguồn cục bộ | `production.ingest`. Đối chiếu ID và phiên bản. Nếu khác bản đã nhập, giữ nguyên bản cũ đến khi có quyết định |
| Có nguồn, chưa có giọng | `production.voice`, kiểm tra giọng và timeline trước khi biên dịch |
| Dựng tập hoặc đóng gói cảnh đã biên dịch | `production.build` hoặc `production.package`. Đọc báo cáo và kiểm tra snapshot |
| Render còn dở | Đọc `renders/production.json`, chạy lại lệnh ban đầu với `--dry-run --verify-cache` rồi tiếp tục. Chỉ xem là đã xuất xong khi `phase=complete` và tệp QA khớp bản phim |
| Đã có bản render, sửa cục bộ | `render.patch`. Xem phạm vi thay đổi trước. `render.full` dành cho yêu cầu dựng lại toàn bộ |

**Đợt 15 · Nghiệm thu toàn tập**. Khi tập có `staging.json`, đối chiếu mã gói S5, đường xe và mốc âm thanh với bản thu theo [hướng dẫn dựng](../../docs/h3-architecture.md). Chạy `node pipeline/h3/production-pilot.mjs H3-E###` sau khi dựng hoặc vá. Đối chiếu `production-pilot.json` với [hướng dẫn nghiệm thu](../../docs/render-patch-cache.md#h3-production-pilot). Xem các cảnh theo thứ tự, nghe riêng câu bị đánh dấu và kiểm tra thẻ chuyển ngày, số liệu, phần kết. Chủ kênh quyết định nghiệm thu sau khi xem phim.

**Đợt 17 · Dựng phim trường theo tập**. Theo [hướng dẫn công trình](venue-sets.md), tách ảnh khảo sát ban ngày khỏi các cảnh quay theo giờ trong truyện. Khi chạy thử S3, dùng thư mục riêng dưới `reviews/`, giữ nguyên bản dựng chính và kiểm tra các tệp `world.json`, `scene.json` cùng báo cáo thiết kế.

**Đợt 18 · Đạo cụ theo kịch bản**. Làm theo [quy trình đạo cụ E047](../../docs/h3-film-props.md). Chạy kiểm tra từng mẫu, biên dịch thử với `--film-props --film-sets --sets-local` và thư mục riêng trong `reviews/`. Đối chiếu `compiled.filmProps`, trạng thái đăng ký của mẫu và hình ảnh khi chạy cảnh. Chuyển các lần trao đồ quá xa sang diễn tập Đợt 19.

**Đợt 20 · Diễn xuất nhân vật**. Khi thử E047 với hệ tay đã chốt, thêm `--film-acting --finger-contact` vào lệnh diễn tập và chọn thư mục mới. Chỉ bỏ `--finger-contact` khi cần đối chứng với tay cũ. Đóng gói S04, S38 và S52, chụp các mốc và chạy lại [báo cáo diễn tập](../../docs/h3-venue-rehearsal.md#tay-người-và-tiếp-xúc-trong-bản-thử-h3). So sánh cùng thời điểm và cùng bản tiếng. Kiểm tra ngón trỏ bấm ở S04, tay kéo dây ở S38, ngón cái được chỉ định ở S52, tư thế nghỉ và nhịp móc rồi buông ngón út.

**Đợt 19 · Diễn tập không gian**. Theo [hướng dẫn diễn tập E047](../../docs/h3-venue-rehearsal.md), thêm `--rehearse` khi biên dịch thử. Đóng gói các cảnh có nhịp diễn, kiểm tra bằng `inspect_frames.py`, chạy `report.mjs` và xem ảnh trong `rehearsal.md`. Đối chiếu khoảng cách, người giữ, đường nhìn và mốc cắt. Chỉ xác nhận những động tác đã có bằng chứng.

Thay parser hoặc kiểm tra continuity là thay mã V. Dùng `script.parser` hoặc `continuity.fix` và kiểm tra tác động tới S. Bản phát hành trên kênh thuộc [vận hành](operations.md).
