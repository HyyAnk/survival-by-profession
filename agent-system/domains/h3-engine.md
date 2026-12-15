# Phát triển H3

Tái hiện bằng mã tập, cảnh và mốc thời gian. Giữ một yếu tố thay đổi mỗi lần đối chiếu.

- Dữ liệu đầu vào sai → truy từ bản nguồn, timeline và `compiler.fix`. Đừng chữa lỗi chung bằng cách sửa bản đóng gói.
- Dữ liệu đúng nhưng hình sai → phân biệt bố cục (`camera.fix`), nhân vật (`character.fix`), chuyển động (`animation.motion`), đám đông (`crowd.fix`) và ánh sáng (`lighting.fix`).
- Thành phố hiển thị sai → `city.fix` nếu dữ liệu phát hành đúng. Nếu sai từ dữ liệu, xem [Atlas](world-atlas.md).
- Với [nắng qua cửa](../../docs/h3-window-sun.md) và [vật liệu nội thất](../../docs/h3-surface-layers.md), so cùng giờ và thời tiết trong Film và trình xem Phim trường. Biên dịch và đóng gói lại cảnh cũ để nhận dữ liệu mới từ compiler.
- Âm sai → so thời gian trên lời thu và bản phối trước khi chọn `audio.fix`. Hiệu ứng cảnh thuộc `h3.fx`.

Với [đám đông và lối đi](../../docs/h3-story-package.md#đợt-12--đám-đông-và-lối-đi), kiểm tra nhóm CAST, lịch `crowds[].behavior`, mốc cửa và số người qua trong `compiled.crowdBehavior`. Chạy `node --test pipeline/h3/crowd-flow.test.mjs agent-system/acceptance/crowd.test.mjs` rồi xem góc rộng và người nói.

Với [diễn xuất xuyên cảnh](../../docs/h3-story-package.md#đợt-11--character-performance-và-persistent-state), kiểm tra `compiled.performance` và dòng gốc trước khi sửa rig. Đối chiếu nét mặt, ánh mắt và tay cầm đồ qua điểm cắt. Chạy `node --test pipeline/h3/performance-state.test.mjs agent-system/acceptance/performance.test.mjs`.

Với [khiên H3](../../docs/h3-stance-carry.md), chạy `node --test pipeline/h3/prop-motion.test.mjs pipeline/h3/prop-pair.test.mjs pipeline/h3/prop-audit.test.mjs`. Trong [trình xem](../../docs/h3-prop-review.md), so tay trái, điểm tì cẳng tay và dây đeo lưng khi đứng, đi, chạy và ngồi. Kiểm tra tay phải độc lập và tua lùi qua các mốc đổi tư thế. Khi trò chuyện, kiểm tra cả người nói và người nghe ở tư thế nghỉ bên vai, sau đó thử cảnh buộc giữ khiên phía trước.

Với Camera V3, tra `stages[].cinematic` theo mã dòng và đối chiếu `framing`, `framingWarnings` cùng cảnh trước và sau điểm cắt. Kiểm tra hai tay, hướng nhìn và chủ thể phát thoại. Đọc [quy tắc chọn góc](../../docs/h3-story-package.md#đợt-10--cinematic-camera-v3).

Chạy kiểm thử ở module và [kiểm chứng trên bản mới](../SYSTEM_MAP.md#h3-engine). Báo phần đã tái hiện, đầu ra và giới hạn còn lại.
