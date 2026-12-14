# Phát triển H3

Tái hiện bằng mã tập, cảnh và mốc thời gian. Giữ một yếu tố thay đổi mỗi lần đối chiếu.

- Dữ liệu đầu vào sai → truy từ bản nguồn, timeline và `compiler.fix`. Đừng chữa lỗi chung bằng cách sửa bản đóng gói.
- Dữ liệu đúng nhưng hình sai → phân biệt bố cục (`camera.fix`), nhân vật (`character.fix`), chuyển động (`animation.motion`), đám đông (`crowd.fix`) và ánh sáng (`lighting.fix`).
- Thành phố hiển thị sai → `city.fix` nếu dữ liệu phát hành đúng. Nếu sai từ dữ liệu, xem [Atlas](world-atlas.md).
- Với [nắng qua cửa](../../docs/h3-window-sun.md) và [vật liệu nội thất](../../docs/h3-surface-layers.md), so cùng giờ và thời tiết trong Film và trình xem Phim trường. Biên dịch và đóng gói lại cảnh cũ để nhận dữ liệu mới từ compiler.
- Âm sai → so thời gian trên lời thu và bản phối trước khi chọn `audio.fix`. Hiệu ứng cảnh thuộc `h3.fx`.

Chạy kiểm thử ở module và [kiểm chứng trên bản mới](../SYSTEM_MAP.md#h3-engine). Báo phần đã tái hiện, đầu ra và giới hạn còn lại.
