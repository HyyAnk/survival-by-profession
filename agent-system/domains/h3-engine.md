# Phát triển H3

Với [WP5](../../docs/h3-character-v3.md#wp5--dựng-thử-bốn-nghề), chạy `node --test pipeline/h3/pilot/wardrobe-demo.test.mjs`, rồi dựng thử bằng `node pipeline/h3/pilot/wardrobe-demo.mjs`. Đọc lại kết quả từ bản đóng gói và xem chuyển động, kính, mũ bảo hộ và cảnh trở lại bếp trên MP4.

Với [WP4](../../docs/h3-character-v3.md#wp4--kiểm-tra-phụ-kiện), kiểm tra `compiled.accessoryPlan`, `filmQA.accessories` và bản dựng cuối. Chạy `node --test pipeline/h3/compile/wardrobe-*.test.mjs pipeline/h3/compile/hat-motion.test.mjs pipeline/h3/film-qa.test.mjs`. Thử cả mốc sai, tay bận, hồi tưởng và cảnh quay lại phòng.

Với [WP3](../../docs/h3-character-v3.md#wp3--tháo-và-rơi-mũ), chạy `node --test pipeline/h3/compile/hat-motion.test.mjs`. Xem tay chạm vành, tóc lộ ra, quỹ đạo, đáy mũ trên sàn và tua ngược qua mốc rời đầu. Đối chiếu cả cảnh quay lại phòng khi vai đã rời đi.

Với [phụ kiện nghề nghiệp WP1](../../docs/h3-character-v3.md#wp1--phụ-kiện-nghề-nghiệp), so `look`, `cast.json` và `accessoryRoles` đầu cảnh. Kiểm tra tóc khi tua qua `wardrobeEvents` và khi dựng riêng cảnh sau. Chạy `node --test pipeline/h3/profession-accessories.test.mjs pipeline/h3/part/continuity.test.mjs`. Tra [WP2](../../docs/h3-character-v3.md#wp2--diễn-tiến-trang-phục) khi cần kiểm tra thời điểm bỏ mũ.

Tái hiện bằng mã tập, cảnh và mốc thời gian. Giữ một yếu tố thay đổi mỗi lần đối chiếu.

- Dữ liệu đầu vào sai → truy từ bản nguồn, timeline và `compiler.fix`. Đừng chữa lỗi chung bằng cách sửa bản đóng gói.
- Dữ liệu đúng nhưng hình sai → phân biệt bố cục (`camera.fix`), nhân vật (`character.fix`), chuyển động (`animation.motion`), đám đông (`crowd.fix`) và ánh sáng (`lighting.fix`).
- Thành phố hiển thị sai → `city.fix` nếu dữ liệu phát hành đúng. Nếu sai từ dữ liệu, xem [Atlas](world-atlas.md).
- Với [nắng qua cửa](../../docs/h3-window-sun.md) và [vật liệu nội thất](../../docs/h3-surface-layers.md), so cùng giờ và thời tiết trong Film và trình xem Phim trường. Biên dịch và đóng gói lại cảnh cũ để nhận dữ liệu mới từ compiler.
- Âm sai → so thời gian trên lời thu và bản phối trước khi chọn `audio.fix`. Hiệu ứng cảnh thuộc `h3.fx`.

Với [đám đông và lối đi](../../docs/h3-story-package.md#đợt-12--đám-đông-và-lối-đi), kiểm tra nhóm CAST, lịch `crowds[].behavior`, mốc cửa và số người qua trong `compiled.crowdBehavior`. Chạy `node --test pipeline/h3/crowd-flow.test.mjs agent-system/acceptance/crowd.test.mjs` rồi xem góc rộng và người nói.

Với [phản ứng Z13](../../docs/h3-zombie-v3.md#z13--phản-ứng-trước-khi-đuổi), xem mốc phát hiện của nhóm hoặc khoảng nghỉ trước `z_chase` của vai riêng. Chạy `node --test pipeline/h3/zombie-reaction.test.mjs` và kiểm tra đầu, vai, chân trụ rồi bước đầu ở góc ngang và góc quay ngược.

Với [đổi đích Z14](../../docs/h3-zombie-v3.md#z14--đổi-đích-theo-tiếng-động), đối chiếu thời gian và vị trí nguồn trong cảnh, vật cản, người đang bị đuổi và lịch diễn. Chạy `node --test pipeline/h3/zombie-hearing.test.mjs`, xem lại hai lần đổi hướng và tua qua mốc đầu.

Với [tìm kiếm Z15](../../docs/h3-zombie-v3.md#z15--tìm-kiếm-khi-mất-dấu-âm-thanh), chạy `node --test pipeline/h3/zombie-search.test.mjs`. Xem chân khi dừng, đầu và vai khi đảo hướng, tư thế sau khi hết tiếng và khi có tiếng mới giữa nhịp. Tua lại qua cả hai lần nghe.

Với [đường vòng Z16](../../docs/h3-zombie-v3.md#z16--đường-vòng-tới-nguồn-âm), chạy `node --test pipeline/h3/zombie-route.test.mjs`. So hướng nhìn với nguồn âm và hướng bước với cửa. Xem lại ở góc rộng, kiểm tra hai mép cửa, trạng thái cửa lúc nghe, vật cản và tiếng mới giữa đường.

Với [chờ cửa Z17](../../docs/h3-zombie-v3.md#z17--chờ-cửa-mở), so lúc nghe, lúc dừng, lúc cửa mở hết và lúc thôi tìm. Chạy `node --test pipeline/h3/zombie-route.test.mjs pipeline/h3/crowd-flow.test.mjs`. Kiểm tra cánh cửa, chân trụ, tiếng mới và tua ngược qua lúc mở.

Với [cào cửa Z18](../../docs/h3-zombie-v3.md#z18--cào-cửa-khi-chờ), chạy `node --test pipeline/h3/zombie-scratch.test.mjs`. Kiểm tra móng trên mặt cửa từ bước cuối, hai nhịp kéo xuống, chân trụ và lúc rút tay. Đối chiếu với `motion.scratch: false` và tua ngược qua lúc cửa bắt đầu mở.

Với [tiếng cào Z19](../../docs/h3-zombie-v3.md#z19--tiếng-cào-thu-hút-đám-đông), chạy `node --test pipeline/h3/zombie-foley.test.mjs pipeline/h3/impact-foley.test.mjs`. So hai mốc `scratch` trong bản phối với tay, kiểm tra âm khi cắt ngắn, rồi đối chiếu hướng quay và điểm dừng của nhóm khi bật và tắt `motion.scratchRadius`.

Với [vai riêng nghe tiếng cào Z20](../../docs/h3-zombie-v3.md#z20--vai-riêng-nghe-tiếng-cào), chạy `node --test pipeline/h3/zombie-listeners.test.mjs`. Kiểm tra hai vai cùng nghe, đổi thứ tự khai báo, bật tắt `motion.hearScratches` và cho cửa mở sau nhịp cào. Chỉ vai nghe được âm ban đầu mới biết đích sau cửa.

Khi [ngoại hình vai nền](../../docs/h3-zombie-wardrobe.md#phân-bổ-trong-đám-đông) bị lặp, kiểm tra `cast.json`, `scene.crowds[].wardrobeCuts` và `filmQA.wardrobe`. Từ hai vai nền cùng xuất hiện phải có ít nhất hai phom áo. Chạy `node --test pipeline/h3/zombie-context.test.mjs pipeline/h3/film-qa.test.mjs`, so cùng mốc ở góc rộng và qua điểm cắt.

Khi màu áo lấn át nhân vật chính, đối chiếu `filmQA.colour`, `wardrobeDyes` và `video/wardrobe-review.json`. Chạy `node --test pipeline/h3/wardrobe-review/colour.test.mjs` và so ảnh cùng góc máy, ánh sáng, thời điểm. Giữ màu nghề nghiệp và màu có chủ đích trong truyện.

Nếu áo nhân vật chính sai màu nghề, so `protagonist.look`, `profession.name` và `cast.actors.you`. Tra [quy tắc màu áo chính](../../docs/h3-zombie-wardrobe.md#vai-có-tên) và chạy `node --test pipeline/h3/compile/hero-wardrobe.test.mjs pipeline/h3/profession-accessories.test.mjs`. Tách màu đạo cụ và sọc áo khỏi màu nền đồng phục.

Với [diễn xuất xuyên cảnh](../../docs/h3-story-package.md#đợt-11--character-performance-và-persistent-state), kiểm tra `compiled.performance` và dòng gốc trước khi sửa rig. Đối chiếu nét mặt, ánh mắt và tay cầm đồ qua điểm cắt. Chạy `node --test pipeline/h3/performance-state.test.mjs agent-system/acceptance/performance.test.mjs`.

Với [khiên H3](../../docs/h3-stance-carry.md), chạy `node --test pipeline/h3/prop-motion.test.mjs pipeline/h3/prop-pair.test.mjs pipeline/h3/prop-audit.test.mjs`. Trong [trình xem](../../docs/h3-prop-review.md), so tay trái, điểm tì cẳng tay và dây đeo lưng khi đứng, đi, chạy và ngồi. Kiểm tra tay phải độc lập và tua lùi qua các mốc đổi tư thế. Khi trò chuyện, kiểm tra cả người nói và người nghe ở tư thế nghỉ bên vai, sau đó thử cảnh buộc giữ khiên phía trước.

Với [bàn tay Rig D](../../docs/h3-venue-rehearsal.md#tay-người-và-tiếp-xúc-trong-bản-thử-h3), chạy `node --test pipeline/h3/compile/film-acting/*.test.mjs` và dùng `inspect_hands.py` trên cảnh mới đóng gói. Xem góc bên khi chạm, giữ và buông. Đối chiếu ngón bấm, tay đang cầm đồ, mặt tựa và mốc đổi mẫu khi tua ngược qua `turn_dead`.

Với Camera V3, tra `stages[].cinematic` theo mã dòng và đối chiếu `framing`, `framingWarnings` cùng cảnh trước và sau điểm cắt. Kiểm tra hai tay, hướng nhìn và chủ thể phát thoại. Đọc [quy tắc chọn góc](../../docs/h3-story-package.md#đợt-10--cinematic-camera-v3).

Chạy kiểm thử ở module và [kiểm chứng trên bản mới](../SYSTEM_MAP.md#h3-engine). Báo phần đã tái hiện, đầu ra và giới hạn còn lại.
