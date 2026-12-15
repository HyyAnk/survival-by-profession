# Bắt đầu từ yêu cầu của chủ kênh

**Viết ngay trong project Survival by Profession.** Theo [quy trình Script Room](domains/script-room.md), giữ nguyên cuộc trò chuyện và lưu tác phẩm tại S. Tra `node agent-system/router/route.mjs story.create` khi bắt đầu hoặc thêm `--story H3-E###` vào nhiệm vụ khi tiếp nhận hồ sơ đã có.

Tra [nhiệm vụ](router/README.md) bằng ID hoặc câu tiếng Việt, ví dụ `node agent-system/router/route.mjs "Góp ý phần kết E047"`. Đọc `guide` và `required` của bước liên quan. Dùng bảng dưới khi cần phân biệt nhiệm vụ. Các brief bắt buộc trong [AGENTS.md](../AGENTS.md) và quy tắc [CLAUDE.md](../CLAUDE.md) vẫn áp dụng.

| Yêu cầu | Bắt đầu ở đâu |
|---|---|
| Phát triển, thay đổi hoặc bỏ tính năng, công cụ hay quy tắc chung | [Đánh giá A8.1](ARCHITECTURE_IMPACT.md) trước khi sửa, [cập nhật kiến trúc A8.3](ARCHITECTURE_MAINTENANCE.md) trong cùng công việc |
| Cập nhật luật viết và đồng bộ Drive | [Script Room](domains/script-room.md#đồng-bộ-hướng-dẫn) · `room.rules` |
| Viết truyện, góp ý kết thúc, sửa Outline hoặc bản nháp | [Script Room](SYSTEM_MAP.md#script-room) |
| Tra khả năng H3 hoặc đối chiếu nhu cầu của truyện với bản dựng | [A8.4](../docs/h3-story-package.md) qua `script.bridge` hoặc `script.needs` |
| Tiếp tục truyện ở phiên khác hoặc đối chiếu bản khóa | [Hồ sơ bàn giao](audit/A5.md) |
| Kiểm tra hệ thống agent, kết nối hoặc đồng bộ giữa hai kho | [Chẩn đoán chỉ đọc](doctor/README.md) |
| Kiểm tra tương thích tổng thể trước bàn giao tính năng | `ops.compatibility` và [Doctor A8.5](doctor/README.md) |
| Thử lại cách nhận việc, bàn giao Outline và dựng mẫu H3 | [Kiểm thử thực tế A7](audit/A7.md) |
| Kiểm tra từ sảnh có nhìn thấy người ở tầng trên hay không | [Venue Fit](SYSTEM_MAP.md#venue-fit) |
| Lập kế hoạch phim trường và kiểm tra model trước khi quay | [Đợt 16](domains/venue-fit.md) · `production.design` |
| Dựng thử một cảnh hoặc một Part từ bản thu | [Demo](SYSTEM_MAP.md#demo) |
| Nhập bản khóa, làm giọng, dựng tập hoặc vá bản render | [H3 Production](SYSTEM_MAP.md#h3-production) |
| Sửa compiler, chuyển động, camera, âm thanh hoặc hình ảnh | [H3 Engine](SYSTEM_MAP.md#h3-engine) |
| Thay đổi thành phố, đường, địa hình hoặc mẫu vật thể | [World Atlas](SYSTEM_MAP.md#world-atlas) |
| Xây hoặc sửa một địa điểm quay | [Venue Sets](SYSTEM_MAP.md#venue-sets) |
| Bảo trì tập H2 đã hoàn thành | [H2](SYSTEM_MAP.md#h2) |
| Dashboard, kênh, xuất bản hoặc đồng bộ quy tắc | [Operations](SYSTEM_MAP.md#operations) |

Trong Script Room, tra cùng nhiệm vụ bằng `node tools/agent-router.mjs story.review`. Khi nhận gợi ý tự động, đối chiếu với yêu cầu mới nhất. Nếu gợi ý thiếu hoặc đổi việc, tra lại theo ID. Xem [cách kiểm tra kết nối](audit/A4.md) khi thiếu một gốc.

Để tìm mã nguồn, nơi sử dụng hoặc hiệu lực của một mục tài liệu, [tra danh mục theo ID](registry/README.md). Chỉ lấy bản ghi liên quan.

**Trước khi đánh giá hoặc sửa tính năng ở kho video**, dùng `git worktree list` để tìm thư mục chính và kiểm tra `git status -sb` tại đó. Trong worktree phụ, chạy `git rev-list --left-right --count main...HEAD`. Số đầu cho biết bao nhiêu commit của `main` còn thiếu. Nếu có chênh lệch, đối chiếu cả các tệp chưa commit trong thư mục chính trước khi chọn bản làm việc. Dựng lại mẫu từ nguồn đã đối chiếu khi kiểm tra kết quả.

**Trước khi ghi**, kiểm tra thư mục gốc, mã tập hoặc đơn vị đang xử lý và thay đổi đã có trong Git. Với yêu cầu qua nhiều khâu, chuyển sang mục tiếp theo khi có đủ đầu vào. “Duyệt” kịch bản hoàn chỉnh vừa trình yêu cầu khóa đúng bản đó, giao lên Drive và cập nhật Content Tracker ngay. Duyệt Outline hoặc đề xuất chỉ áp dụng cho nội dung ấy. Dựng và đăng video cần yêu cầu riêng.

**Khi bàn giao**, nêu bản nguồn đã dùng, đường dẫn kết quả, kiểm tra đã chạy và điểm còn thiếu. Với tập H3, tra `node agent-system/handoff.mjs H3-E###` ở V hoặc `node tools/handoff.mjs H3-E###` ở S. Nếu chỉ đánh giá, nêu bằng chứng và giới hạn của đánh giá.
