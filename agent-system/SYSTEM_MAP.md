# Bản đồ hệ thống

[Tra nhiệm vụ](router/README.md) · [Tra thành phần](registry/README.md) · [Thành phần](components.json) · [Tài liệu](documents.json). Trường `domain` trong danh mục là mã mục trên trang này, ví dụ `h3-engine`.

| Gốc | Dữ liệu do gốc này quản lý | Cách nhận diện |
|---|---|---|
| **V** · Survival by Profession | Pipeline, H3, World Atlas, bản sản xuất và công cụ | Thư mục cha của `agent-system/`, có `pipeline/run.mjs` |
| **S** · SBP Script Room | Ý tưởng, góp ý, phiên bản truyện và bản viết cuối | Repository riêng, có `stories/README.md` và `tools/check.mjs`. Tra `roots.room` từ [lệnh điều hướng](router/README.md) |

**Luồng dữ liệu** · S lưu bản viết → chủ kênh quyết định khóa → bàn giao qua Drive → V nhập bản khóa vào `episodes/<tập>/source/` → giọng và timeline → compiler → dựng và kiểm tra hình → render. Compiler dùng dữ liệu Atlas và các mẫu công trình. Engine H3 diễn cảnh đã biên dịch.

Các đường dẫn lệnh tính từ gốc của từng mục. Dùng `git rev-parse --show-toplevel` để xác nhận checkout. Các công cụ ở S đọc V theo `SBP_REPO`. A2 và hook ở V tìm S theo `SBP_SCRIPT_ROOM`. Mặc định hai thư mục nằm cạnh nhau. Đường dẫn tương đối tính từ gốc đặt công cụ. Chỉ trỏ đến checkout tin cậy vì công cụ S chạy mã từ V. Khi đổi worktree, kiểm tra cả hai chiều và quyền đọc của ứng dụng.

**Khi tài liệu khác nhau**, tra quy tắc sáng tác theo thứ tự ưu tiên trong `S/CLAUDE.md`, lệnh hiện hành theo README và mã thực thi tại V. Phân biệt yêu cầu của chủ kênh với hành vi thực tế của công cụ. Báo cáo thử nghiệm, đề xuất và ảnh chụp kiểm toán chỉ mô tả phạm vi và thời điểm của chúng.

## Script Room

- **Giao diện đọc duyệt** · [Dashboard S7](audit/S7.md) mở bằng `Mo Script Room.bat` ở V. Tra `story.dashboard` và `S/DASHBOARD.md`. Hồ sơ S3 tại S vẫn là nguồn quyết định.

[Nhận việc từ project chung](domains/script-room.md) · Khi chuyển cuộc trò chuyện, dùng mã tập và hồ sơ ở S để tìm lại phiên bản đã duyệt.

**Đồng bộ hướng dẫn.** V → bản sao quy tắc tại S → `tools/drive_sync/sync.py` → phiên Claude Code → `01_Story_System/Writing Rules v7 - Script Room` trên Drive. Mỗi phiên bản gồm bốn bản đọc và ZIP nguồn, xác nhận bằng SHA-256 sau tải lại. Hướng ngược từ năm tài liệu nền vẫn theo `rules/drive_sources.json`. Xem [quy trình](domains/script-room.md#đồng-bộ-hướng-dẫn).

**Gốc S.** Đọc `CLAUDE.md`, `rules/owner_notes.md`, `stories/README.md` và hồ sơ đúng tập trong `stories/<ID>_<job>_<venue>/`. Chọn mục theo `rules/v7/README.md`. Dùng 01–06, 09 và `rules/outline/README.md` để viết [Outline S2](audit/S2.md), 06 và 09 để nhận xét. Giữ ngôi thứ hai trong bản kể tiếng Việt (“bạn”) và tiếng Anh (“you”), ngôi thứ ba trong hồ sơ nội bộ. Bản đọc `concept_vNN.md` và hồ sơ nội bộ `bible_vNN.md` cùng số. Tra World Card, Matrix hoặc phần tiếp theo khi cần. Khi định dạng bản tiếng Anh và bàn giao, dùng 10 và tra đúng mục của v6.8 cùng README trên bản sao Drive.

- **Chuyển phiên** · Đọc [hồ sơ A5](audit/A5.md) theo ID. S lưu các mốc trong `stories/<tập>/handoff/`. Quyết định gốc nằm trong `notes.md`. Khi phiên bản thay đổi, đối chiếu lại trước khi dựa vào quyết định cũ.
- **Góp ý kết thúc** · Đối chiếu `notes.md` với phiên bản được nhắc tới. Nếu chỉ hỏi ý kiến, trả nhận xét. Nếu yêu cầu sửa, lưu phiên bản kế tiếp và ghi quyết định đúng phạm vi. Kiểm tra chi tiết đã gieo, số phận nhân vật, kết thúc và phần đã duyệt. Không mở luồng sản xuất để đánh giá văn bản.
- **Góp ý và duyệt** · Theo [S3](audit/S3.md) và `S/stories/REVISIONS.md`. Tra `--review` tại S khi đổi phiên. Dùng `--impact` và `--diff` để kiểm tra trước và sau khi sửa. Khôi phục luôn tạo bản mới.
- **Viết trọn truyện** · Sau duyệt và yêu cầu viết, theo [S4](audit/S4.md) tại `S/rules/writing/README.md`. Kiểm từng Part nội bộ. Với v01, giao trọn bản cho subagent độc lập rồi xử lý nhận xét. Rà R1–R10 gồm phản biện từ góc nhìn khán giả, gửi bản đọc và báo cáo. Không tự khóa.
- **Kết nối H3** · [S5](audit/S5.md) dùng `script.bridge` để kiểm tra và `story.export` để đóng gói bản đã khóa tại S. Đọc [hợp đồng bàn giao](../docs/h3-story-package.md) trước khi nhập tại V. Đợt 8 đưa `scenes[].direction.beats` từ hồ sơ S5 vào lời kể, nhịp không lời và `compile_report.json` theo từng dòng. Đợt 9 đưa `beats[].spatial` qua S3 để dựng đường đi và trao đạo cụ. Xem `stages[].spatial` và phản hồi `interaction` theo dòng.
- **A8.4** · `brief` tại S đọc trực tiếp năng lực, gợi ý và giới hạn từ V. `gaps` đối chiếu yêu cầu từng cảnh với danh mục hiện tại và báo cáo biên dịch cùng gói. Tra `script.needs` để kiểm tra phía sản xuất. [Cập nhật khi phát triển tính năng](ARCHITECTURE_MAINTENANCE.md).
- **Kiểm tra theo giai đoạn** · Đọc `S/rules/current.md`. Tại S chạy `node tools/check.mjs <chế-độ> <tệp.md> --json`. Dùng concept hoặc outline cho văn xuôi, draft cho phần đã viết, final cho toàn bài trước khóa, production cho bản khóa. Đọc cảnh báo và mục hoãn. Xem [đối chiếu S0B](audit/S0B.md).
- **Bàn giao** · S kiểm `draft_vNN.fights.json` theo bản thảo tại `ready` và `lock` bằng `tools/handoff/fights.mjs`. Đây là bằng chứng biên tập nội bộ, không đổi hợp đồng ingest hay nhập lại tập cũ. V là nguồn chỉ đọc trong lúc viết. `rules/repo/` là bản sao. `tools/check.mjs` dùng trực tiếp [parser của V](../pipeline/lib/script.mjs). Khi chủ kênh yêu cầu khóa, làm theo mục Lock của S về phiên Claude, Drive và tracker. Không lấy bản nháp thay `<ID>_script_final.md`.

## Venue Fit

**Lập kế hoạch phim trường H3** · `production.design` sử dụng [Đợt 16](../docs/h3-venue-script-fit.md). S5 trả kế hoạch trong `venues.design`. Khi nhập tập và khi biên dịch, V tự tạo báo cáo riêng cho từng bước. Chỉ xem các yêu cầu đã đo là có bằng chứng. Công đoạn xây công trình thuộc Venue Sets.

**Gốc V, chỉ đánh giá.** Đọc [quy trình chọn bối cảnh](../docs/h3-venue-script-fit.md) và [đầu vào](../docs/h3-venue-requirements.md). Nếu mới có văn xuôi, nêu điều cần đo và dữ liệu còn thiếu. Không cần nhập tập để góp ý.

1. Với JSON đã có, dùng `node pipeline/h3/venue-fit.mjs compare <episode.json> <plan.json>` để [đối chiếu mặt bằng](../docs/h3-venue-compare.md). Đọc lý do ở từng địa điểm, `ready` và `selected`. Mã 0 chỉ xác nhận đã tạo báo cáo.
2. Để kết luận về tầm nhìn, xem [kiểm tra hình học](../docs/h3-venue-rehearsal.md). Khi có gói phương án, dùng `node pipeline/h3/venue-fit.mjs rehearse <episode.json> <variants.json>`. Đọc `proof.sightlines`, camera và đường đi đúng cảnh. Ghi rõ kết quả thuộc phương án nào. Một phương án thử đạt chưa chứng minh công trình hiện tại đạt.

Hai lệnh trả báo cáo ra stdout. Không gọi `bind`, nhận xây công trình hay ghi vào Atlas khi chỉ kiểm tra.

## Demo

[Thử bốn mũ nghề nghiệp WP5](../docs/h3-demo.md#wp5--bốn-mũ-nghề-nghiệp) chạy riêng tại V với giọng đọc cục bộ. Không cần mã tập hay bản khóa của S.

[Thử nhịp kể H3-E047 ngày 30](../docs/h3-demo.md#ngày-30-h3-e047) đọc riêng tệp pilot tại S và tạo bản thu thử tại V. Không đổi trạng thái duyệt hay nguồn sản xuất.

**Gốc V.** Theo [hướng dẫn demo](../docs/h3-demo.md). Xác nhận đúng tập, số cảnh hoặc Part và đủ `episode.json`, `timeline.json`, `voice/narration.wav` có thời gian thật. Nếu thiếu, báo chính xác đầu vào cần bổ sung. Không dùng bản thu của tập khác.

Chạy `node pipeline/run.mjs demo <ID> --scene <n>` hoặc thay `--scene` bằng `--part`. Lệnh tạo thư mục mới `episodes/_h3_demo_*`. Đọc `demo.json`, báo cáo biên dịch và xem phim trong thư mục mới. Cờ `--build-only` chỉ kiểm tra bản dựng, không xuất MP4. Giữ nguyên bản gốc và các lần dựng trước.

Riêng [E902](../docs/h3-e902-phase7.md), chọn cảnh 2–4 vẫn dựng lại các cảnh trong Part để kế thừa trạng thái. Đối chiếu cảnh được giao với `demo.json` trước khi quy cảnh báo của cả Part cho cảnh đó.

## H3 Production

**Gốc V.** Tập mới dùng H3, W01, một video 16:9. Đọc [quy trình tập H3](../README.md) và [quy tắc Drive, nhập, giọng và âm thanh](../docs/episode-start.md). Dùng mã H3 cho tập mới dù một số ví dụ cũ ghi H2.

- **Nhập** · `node pipeline/ingest.mjs --file <ID>_script_final.md` dùng bản đã khóa. Lệnh ghi dữ liệu tập và có thể cập nhật lịch sử địa điểm. Mã 2 cần xem lỗi đầu vào, mã 3 báo khác bản đã nhập. Không tự dùng `--force`. Thay đổi trên Drive không tự chuyển vào bản sản xuất.
- **Dựng** · Xác nhận tập bằng `node pipeline/run.mjs status <ID>`. Tiếp tục từ bước cần thiết trong README. Kiểm tra bản thu, `h3/compile_report.md`, cảnh cần can thiệp và ảnh trước khi render. Đợt 13 ghi tầm nhìn và thay đổi máy trong `filmQA` của báo cáo biên dịch. Đợt 14 lưu tiến độ theo khối và phần âm thanh trong `renders/production.json`. Khi `phase=complete`, kiểm tra phim và `.mp4.qa.json` trong `renders/`. Nếu vá phim, theo [render cache](../docs/render-patch-cache.md) và xem trước phạm vi bằng `patch <ID> --dry-run`.

## H3 Engine

**Gốc V.** Đọc đúng mục trong [kiến trúc H3](../docs/h3-architecture.md). Nếu dữ liệu cảnh đã sai, truy từ [compiler](../pipeline/h3/compile-scene.mjs) vào `pipeline/h3/compile/`. Nếu dữ liệu đúng nhưng diễn xuất, hình hoặc âm sai, kiểm tra module tương ứng trong `channel/h3/engine/` và bước đóng gói ở `pipeline/h3/`. Dữ liệu trong thư mục build là đầu ra.

[Đám đông và lối đi](../docs/h3-story-package.md#đợt-12--đám-đông-và-lối-đi) nhận nhóm từ CAST và nhịp S5. S3 lập lịch, kiểm tra cửa và đếm người qua. Film dùng cùng bộ mô phỏng để dựng `crowds[].behavior`.

[Diễn xuất xuyên cảnh](../docs/h3-story-package.md#đợt-11--character-performance-và-persistent-state) đi từ chỉ dẫn S5 đến mắt, mặt và cử chỉ của S3. Báo cáo `stages[].performance` nối nét mặt và đạo cụ qua các cảnh trong tập.

[Cinematic Camera V3](../docs/h3-story-package.md#đợt-10--cinematic-camera-v3) dùng chuyển động sau dàn cảnh để chỉnh góc và cắt theo tương tác. S3 ghi quyết định từng dòng ở `stages[].cinematic`, sau đó kiểm tra hình trên bản dựng.

Chạy kiểm thử của module đã sửa, `node pipeline/h3/validate.mjs <thư-mục-cảnh>` trên cảnh phù hợp và [dựng thử](#demo) để kiểm tra kết quả trên mã mới. Phân biệt lựa chọn riêng trong `pipeline/h3/pilot/` với khả năng chung của engine.

## World Atlas

**Gốc V.** Trước khi làm việc với `channel/atlas/`, đọc [World roadmap](../docs/world-roadmap.md) và brief đúng pha. Theo quyền sở hữu, quy trình nhận việc và kiểm tra của pha đó. Giữ nguyên bản đóng băng, chỉ sửa nguồn được giao. Chọn bản phát hành từ `channel/atlas/build/current.json`.

Khi nhiệm vụ bao gồm phát hành thế giới, theo `docs/world-current.md` trên checkout chung. Xác nhận có `pipeline/atlas/current/catalogue.mjs` và `publish.mjs`. Lệnh `node pipeline/atlas/downtown-build.mjs` phát hành cả thế giới. Sau đó chạy `node --test "pipeline/atlas/current/*.test.mjs"` và kiểm tra trong viewer. Nếu thiếu nguồn phát hành, đối chiếu checkout trước khi chạy.

## Venue Sets

**Gốc V.** Theo [World roadmap](../docs/world-roadmap.md), [Venue sets](../docs/h3-venue-sets.md) và [brief của đơn vị](../pipeline/h3/VENUE_BRIEF.md). Xác định đơn vị bằng `node pipeline/h3/venue-board.mjs --unit <ID>`. Danh mục gốc là `channel/atlas/venue_sets.json`, danh sách Markdown được sinh tự động.

Điều phối viên giao mỗi công trình cho một subagent riêng. Agent nhận đúng `pipeline/h3/compile/venues/<id>.mjs`, chạy `node pipeline/h3/venue-check.mjs <ID>`, kiểm tra mặt bằng và ảnh, tối đa hai vòng sửa. Bàn giao ở trạng thái `review` kèm lỗi còn lại theo brief. Các pha nền tảng có quy trình riêng trong [AGENTS.md](../AGENTS.md).

## H2

**Gốc V, chỉ bảo trì tập đã hoàn thành.** Đọc [các brief bắt buộc theo công việc](../AGENTS.md) và mục H2 runbook trong [CLAUDE.md](../CLAUDE.md). Nếu cần nhập lại tập cũ, dùng `--legacy-h2` với lệnh ingest. Sửa nguồn trong `channel/h2/src/`, chạy `node pipeline/run.mjs h2-bundle` và kiểm tra lại cảnh theo brief. Không chỉnh trực tiếp `rig.js` hoặc `stage.js` đã sinh.

## Operations

- **Tương thích trước bàn giao** · `ops.compatibility` dùng [Doctor A8.5](doctor/README.md) để đối chiếu V và S, chạy kiểm thử tách biệt và phát hiện nguồn thay đổi giữa lượt kiểm tra. Agent triển khai chịu trách nhiệm chạy và đọc kết quả.

- **Duy trì kiến trúc** · [A8.3](ARCHITECTURE_MAINTENANCE.md) gắn việc cập nhật bản đồ, phụ thuộc và hướng dẫn với thay đổi tính năng. Dùng `ops.maintain` cho nhiệm vụ bảo trì riêng. Tra [theo đường dẫn](router/README.md#tra-theo-tệp) để biết thành phần, nơi sử dụng và nhiệm vụ liên quan.
- **Ranh giới nguồn** · Thư mục clip thuộc `h3.motion`, các bộ dựng thế giới theo đợt thuộc `world.release`, công cụ phòng quay thuộc `venue.sets` và phần đánh giá độ phù hợp sâu hơn thuộc `venue.fit`. Trong thư mục hỗn hợp của engine và thư viện dùng chung, tra cứu theo từng tệp.

- **Thay đổi tính năng** · Mọi agent áp dụng [đánh giá ảnh hưởng A8.1](ARCHITECTURE_IMPACT.md). Tra `ops.impact` khi chỉ cần đánh giá phạm vi.
- **Phát hiện thiếu sót** · [A8.2](registry/README.md#phát-hiện-thiếu-sót-a82) tự kiểm tra sau thao tác sửa có hook. Lệnh `node agent-system/doctor.mjs --discovery` ở V và `node tools/doctor.mjs --discovery` ở S dùng chung bộ quét.

- **Chẩn đoán** · [Agent Doctor](doctor/README.md) kiểm tra hai chiều, nguồn đọc, liên kết, cấu hình và bản sao. Chạy khi cần xác định lỗi hoặc sau khi thay đổi hạ tầng agent. Không dùng kết quả làm bằng chứng chủ kênh đã duyệt.

- **Gốc V** · [Dashboard](../docs/dashboard.md) quản lý trạng thái tập. Đối chiếu đúng mã tập và `publish.json` sau thay đổi. [Ghi chú](../docs/youtube-notes.md), [thumbnail](../docs/thumbnails.md) và [xuất bản](../docs/youtube-api-and-site.md) có quy trình riêng. Chỉ tải lên hoặc đẩy site công khai khi chủ kênh yêu cầu.
- **Quy tắc** · Theo [giao thức đồng bộ](../AGENTS.md). Sửa nguồn chính thức. Bản sinh trong `.agents/` chỉ để đọc. Ở V chạy `node pipeline/sync-agent-rules.mjs --check`, ở S chạy `node tools/sync-agents.mjs --check`. Xem cả cảnh báo thiếu nguồn. Kiểm tra cục bộ không xác nhận độ mới của Drive.
