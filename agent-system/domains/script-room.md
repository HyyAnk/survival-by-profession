# Script Room

Chủ kênh làm việc tại **Survival by Profession**. Có thể dùng một cuộc trò chuyện cho mỗi truyện và mở cuộc trò chuyện sản xuất riêng khi cần. Agent tự tìm kho, đọc ghi chú và lưu mốc. Không yêu cầu chủ kênh chuyển project, nhập lệnh hay kể lại câu chuyện.

## Đồng bộ hướng dẫn

Tra `room.rules`. Sau mỗi thay đổi luật hoặc hướng dẫn chung, kể cả thay đổi nguồn V được sao chép vào `rules/repo/`, chạy tại S `node tools/sync-agents.mjs`, `node tools/sync-agents.mjs --check` và `python -B tools/drive_sync/sync.py`. Phiên Claude dùng kết nối Drive để tạo bản mới trong [Writing Rules v7](https://drive.google.com/drive/folders/1ngANCCFWBJS9K52yXQFd0rdPzuIkB9Jr), đọc lại và xác minh năm tệp. Chỉ kiểm tra trạng thái cục bộ thì thêm `--check`. Không cần khóa hoặc xuất bản tập.

Windows chạy tác vụ `SBP Script Room Drive Sync` sau mỗi năm phút khi người dùng đăng nhập. Tác vụ dùng Python 3 và Node trên máy, gọi Claude Code khi có thay đổi. Xem `.local/drive-sync/activity.log`, biên nhận `verified.json` và phần chờ `pending.json` tại S. Khi kết nối trở lại, chạy lại cùng lệnh hoặc chờ đợt kế tiếp. Giữ bản cũ. Không dùng tác vụ này để thay thế năm tài liệu nguồn của Drive.

## Nhận việc từ project chung

Khi chủ kênh muốn mở giao diện, tra `story.dashboard` và [Dashboard S7](../audit/S7.md). Chạy `Mo Script Room.bat` tại V hoặc `node tools/dashboard.mjs` tại S. Mở thư viện nếu chưa xác định tập. Bản gắn nhãn **Minh họa** có hồ sơ riêng.

Khi địa điểm quyết định tình tiết hoặc đã có bản thảo, dùng `script.bridge` và đọc `S/rules/writing/H3_BRIDGE.md`. Agent giữ dữ liệu cảnh riêng. Đọc `scenes[].reading` và dùng `beats` cho diễn xuất đồng thời với lời kể hoặc hành động có thời lượng riêng. Chỉ đưa vấn đề làm đổi câu chuyện vào phần cần chủ kênh quyết định. Khi có yêu cầu đóng gói bản đã khóa, dùng `story.export` theo [hợp đồng S5](../../docs/h3-story-package.md).

1. Tại V, tra `node agent-system/router/route.mjs story.create` cho truyện mới. Với truyện đã có, tra đúng nhiệm vụ, ví dụ `node agent-system/router/route.mjs story.review --story H3-E047`. Nếu chưa rõ mã, xem `node agent-system/handoff.mjs --list` rồi đối chiếu ngữ cảnh. Không đoán tập gần nhất. Chỉ dùng mã khi xác định được một truyện.
2. Đọc `roots.room`, `roles`, `required` và `story` nếu có. Chạy lệnh của S tại chính gốc S. Codex đọc thêm `S/AGENTS.md`. Nếu S không truy cập được, báo rõ phần thiếu, giữ góp ý trong cuộc trao đổi và hoãn ghi. Không tạo kho hoặc thư mục truyện thay thế ở V.
3. Đọc đúng tệp và `notes.md` tại `story.folder`. Nếu có `attention`, `hasOpenItems` hoặc dấu hiệu lệch phiên bản, xem hồ sơ đầy đủ trước khi viết. Lưu thay đổi bằng công cụ của S theo `stories/README.md`. Đọc lại mốc sau khi lưu. Nếu có xung đột, đối chiếu bản mới trước khi tiếp tục.

| Vai trò | Việc cần làm |
|---|---|
| WRITER | Dùng kết quả chọn nghề theo quy tắc S. Viết Outline tiếng Việt đến kết thúc, tách thông số dựng khỏi bản đọc |
| EDITOR | Phân biệt đọc, đề nghị sửa và quyết định duyệt. Gắn góp ý đúng bản, giữ lịch sử |
| SCREENWRITER | Khi có duyệt và yêu cầu viết, hoàn thiện bản tiếng Anh theo Outline. Tự kiểm tra từng Part |
| REVIEWER | Đối chiếu bản nháp với quyết định đã lưu và đọc cảnh báo theo đúng giai đoạn |
| DIRECTOR | Khi câu chuyện cần kiểm chứng địa điểm, tra [Venue Fit](venue-fit.md). Đưa ảnh hưởng lên tình tiết về cuộc trao đổi |
| PRODUCTION | Dựng [bản thử](demo.md) khi đã đủ dữ liệu. Nhập tập theo [quy trình H3](h3-production.md) từ bản khóa đã bàn giao |
| ENGINEER | Khi được yêu cầu sửa công cụ hoặc engine, tra hướng dẫn kỹ thuật của nhiệm vụ đó |

Vai trò thay đổi theo từng bước trong cùng cuộc trò chuyện. Chỉ mở tài liệu kỹ thuật liên quan khi phát sinh câu hỏi cụ thể. Ví dụ, nếu tình tiết phụ thuộc tầm nhìn từ sảnh lên tầng ba, đối chiếu chứng cứ ở V rồi trở lại S. Khi chỉ hỏi ý kiến, trình bày điều đã biết và điểm chưa chắc. Chỉ sửa Outline khi được yêu cầu. Khi sửa, ghi nhu cầu dựng còn mở trong hồ sơ tập.

## A8.4 · Tình tiết cần H3

Khi đang tạo, sửa hay viết sâu một tình tiết, tra `node tools/bridge.mjs brief <từ-khóa>` ở S nếu cách dựng có thể ảnh hưởng ý đồ. Giữ gợi ý và giới hạn trong công việc nội bộ. Tra `script.needs` và chạy `node tools/bridge.mjs gaps H3-E###` trên bản đã ghi. Khi đối chiếu gói khóa, dùng đường dẫn `bridge.json` và thêm `--report` nếu có báo cáo đúng gói. Đọc [quy tắc đối chiếu](../../docs/h3-story-package.md) trước khi kết luận. Agent xử lý vấn đề dựng, chỉ đưa quyết định làm đổi truyện về chủ kênh.

## Phiên bản và quyết định

Theo `S/stories/REVISIONS.md` và [S3](../audit/S3.md). `story.feedback` lưu góp ý thật, `story.compare` đọc lịch sử, khác biệt hoặc ảnh hưởng, `story.restore` khôi phục thành bản mới khi đã rõ yêu cầu và phiên bản. Tại S tra `node tools/handoff.mjs H3-E### --review`. Xem `workflow`, `pendingFeedback` và quyết định gốc. Đọc lại góp ý chung bằng `--shared`, thêm `--series <mã>` nếu là phần tiếp. Chỉ hỏi ý kiến thì không ghi. Không tự chuyển phê duyệt khi khôi phục Outline.

Chọn mục theo `S/rules/v7/README.md`. Với Outline dùng 01–06, 09 và `S/rules/outline/README.md` cho [quy trình S2](../audit/S2.md). Khi góp ý đọc 06 và 09, khi sửa kiểm tra thêm 02 và 08. Giữ ngôi thứ hai ở hiện tại trong Outline và bản dịch (“bạn”), kịch bản và lời dẫn (“you”). Rà riêng điểm nhìn ở S2 và R6. Giữ ngôi ba cho hồ sơ, tên hoặc ID cho chỉ dẫn dựng. Bản tiếng Anh dùng 05–09. Phần 10 dành cho định dạng bản thảo và bàn giao. Bài thử `S/rules/v7/EXAMPLE.md` chỉ minh họa cách kể, không phải dữ liệu tập hay mẫu bắt buộc.

Theo `S/rules/v7/09_EDITORIAL_REVIEW.md`, so ít nhất năm ý tưởng khi tạo truyện hoặc đổi tiền đề. Đối chiếu kỳ vọng, điều kiện cần sửa và bằng chứng cho điểm chất lượng trước khi gửi Outline và sau khi biên tập bản tiếng Anh. Giữ đánh giá nội bộ, tách khỏi điểm nghề và quyết định duyệt.

Tra `S/rules/current.md` khi ví dụ cũ khác quy tắc đang dùng. Dùng `node tools/check.mjs <chế-độ> <tệp.md> --json` ở S. Với `concept` và `outline`, agent đọc văn xuôi và nhận xét, công cụ không quyết định chất lượng. Dùng `draft` sau mỗi Part đã viết, `final` sau khi hoàn thiện, `production` cho bản đã khóa. Mã 2 yêu cầu đọc vấn đề, mã 1 báo lỗi thực thi. Mã 0 không thay thế duyệt nội dung.

**Tiếp nhận truyện** → `story.resume`. Tại S chạy `node tools/handoff.mjs H3-E###` rồi đối chiếu `status`, `issues`, phiên bản và ghi chú thực tế. Nếu chưa có mốc, đọc hồ sơ hiện có. Chỉ dùng `--history` khi cần truy vết. Khi người dùng đã yêu cầu viết, tiếp tục công việc sau khi đối chiếu.

- **Chủ kênh muốn hiểu toàn truyện** → `story.create`. Đọc kết quả chọn nghề và ghi chú. Kể liền mạch bằng tiếng Việt đến tận kết thúc, chỉ ra lựa chọn nghề nghiệp, biến cố và cái giá. Với bản mới, nghiên cứu trước, lưu `bible_vNN.md` nội bộ, viết `concept_vNN.md` tiếng Việt bảy mục, tự trả lời tám câu và chạy `node tools/check.mjs outline <đường-dẫn-concept> --s2` tại S. Chỉ gửi bản đọc. Giữ dữ liệu dựng ngoài bản đọc.
- **Đang góp ý** → `story.review` cho nhận xét, `story.revise` khi có yêu cầu sửa. Trước khi thay một chi tiết, tìm những phần đã dùng nó, nhất là lời hứa, điều nhân vật biết và kết cục. Khi sửa Outline, giữ bản trước, cập nhật cặp Outline và Bible cùng số mới. Chỉ ghi mốc cho Outline.
- **Đã duyệt và yêu cầu viết** → xác định bản được duyệt qua `story.approve`, sau đó `story.write`. Tra Bible cùng số nếu có, ưu tiên bản duyệt và quyết định gốc. Theo `S/rules/writing/README.md` và [S4](../audit/S4.md). Dùng `tools/write.mjs` tại S để lập kế hoạch, kiểm từng Part. Riêng v01 hoàn chỉnh, giao bản đọc có mốc thời gian cho một subagent mới không kèm lịch sử, đối chiếu từng nhận xét và sửa trước khi trình. Chạy lại `prepare`, rà R1–R10 kèm bằng chứng cho mười câu hỏi khán giả và xuất bản đọc cùng báo cáo khác biệt. Giữ bản làm việc trong thư mục phiên viết đến khi hoàn tất. Chỉ quay lại chủ kênh khi quyết định sáng tạo đã duyệt cần đổi.
- **Chuẩn bị bàn giao** → `story.check`, `script.score` hoặc `script.needs` theo dữ liệu có sẵn. Theo quyết định ngày 14/12/2026 tại `S/rules/owner_notes.md`, khi chủ kênh nói “Duyệt” cho kịch bản hoàn chỉnh vừa trình, thực hiện ngay `story.lock`, giao bản khóa lên Drive và cập nhật Content Tracker. Không hỏi lại. Giữ bản trước, xác minh tệp tải lại và đọc lại liên kết đúng tập. Duyệt Outline, phương án hoặc góp ý chưa phải lệnh khóa kịch bản. Dựng và đăng video cần yêu cầu riêng. Theo phân công của S, Codex và Antigravity chuẩn bị đường dẫn bản nháp, phiên bản, bằng chứng và điểm còn mở cho Claude. Trước `ready` và `lock`, lập `draft_vNN.fights.json` theo mục 09–10 của S. Mỗi [FIGHT] cần xác nhận tiêu diệt trong tối đa bốn dòng và 36 từ. Giữ một nhịp giằng co. Tách nguy hiểm, thoát thân và Mass Kill. Rà nghĩa từng trích dẫn, nhắm toàn phim khoảng 80 phút trở xuống. Chỉ báo đã khóa hoặc đã giao khi kiểm tra được kết quả tương ứng.

Sau thay đổi, lưu mốc theo `S/stories/README.md`. Ghi việc còn mở khi chuyển phiên. Tách lời chủ kênh khỏi đề xuất của agent. Tra [phân quyền S và V](../SYSTEM_MAP.md#script-room) và [kiểm tra bàn giao](../audit/A5.md).
