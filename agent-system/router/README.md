# Tra nhiệm vụ

Từ gốc video, nhập một mã nhiệm vụ hoặc mô tả ngắn. Công cụ đọc dữ liệu cục bộ, xuất JSON ra stdout và ghi nhật ký ra stderr. Không gửi nội dung lên mạng, sửa hồ sơ, chạy lệnh xác minh hay thực hiện nhiệm vụ được đề xuất.

```powershell
node agent-system/router/route.mjs --list
node agent-system/router/route.mjs ops.impact
node agent-system/router/route.mjs story.create
node agent-system/router/route.mjs "Góp ý phần kết E047, đừng sửa kịch bản"
node agent-system/router/route.mjs "Sửa góc máy rồi dựng thử cảnh 4"
node agent-system/router/route.mjs story.review --story H3-E047
node agent-system/router/route.mjs "Duyệt Outline v02 và viết trọn câu chuyện" --story H3-E047
node agent-system/router/route.mjs "Duyệt kịch bản v03" --story H3-E047
```

Trong Script Room dùng `node tools/agent-router.mjs` với cùng tham số. Câu tra thủ công có thể nằm trong lịch sử terminal. Dùng mã nhiệm vụ nếu câu chuyện chứa dữ liệu riêng. Xem [tích hợp A4](../audit/A4.md) để kiểm tra hook hoặc đổi vị trí kho.

## Đọc kết quả

Sau thao tác sửa, một hook `PostToolUse` riêng gọi [A8.2](../registry/README.md#phát-hiện-thiếu-sót-a82) ở cả hai project. Codex nhận `apply_patch`, Claude Code nhận `Edit|Write`, Antigravity nhận `edit_file|write_file`. Hook chỉ gửi số chênh lệch hoặc nhắc kiểm tra lại khi quét thiếu. Với lệnh shell, thay đổi bên ngoài ứng dụng hoặc hook chưa bật, chạy Doctor khi bàn giao.

`roots.video` và `roots.room` là đường dẫn đã phân giải cho kế hoạch. Đối chiếu quyền và nguồn thật trước khi làm việc. `roles` chỉ chuyên môn theo thứ tự xử lý, còn `mode` mô tả loại thao tác. Xem [bảy vai trò trong project chung](../domains/script-room.md).

Với hồ sơ có sẵn, `--story H3-E###` đọc mốc của đúng một tập tại S. Nếu bỏ tên nhiệm vụ, mặc định là `story.resume`. Dùng cho tác vụ truyện, kiểm tra bối cảnh và `production.ingest`. Chỉ bước nhập tập đối chiếu thêm nguồn ở V. Hook và lệnh tra thông thường không tự mở hồ sơ. Không dùng mã ví dụ nếu chưa có tập đó.

`story.status` là tình trạng hồ sơ. `story.stage` là giai đoạn. Đọc `attention` trước khi dựa vào các tên tệp, `rev` và `approvalLine`. Nếu có `hasOpenItems` hoặc `issueCount`, đọc `node agent-system/handoff.mjs H3-E###` và ghi chú gốc. Khi hồ sơ lệch, công cụ ẩn tham chiếu phiên bản. Mã 2 cũng áp dụng cho cảnh báo hồ sơ và quyết định gắn với tập cụ thể. Mã 1 khi thiếu kho, sai mã hoặc hai mã mâu thuẫn. Hướng dẫn và mốc chỉ có giá trị tại thời điểm đọc.

| Trạng thái | Cách xử lý |
|---|---|
| `matched` | Đối chiếu kế hoạch duy nhất với yêu cầu gốc |
| `multiple` | Các bước theo thứ tự xuất hiện. Kiểm tra điều kiện đầu vào trước từng bước |
| `review` | Câu có thể liên quan tới phê duyệt, khóa hay phát hành. Kiểm tra quyết định thực tế trong trao đổi. Không hỏi lại nếu đã rõ |
| `ambiguous` | Đối chiếu các ID trong `candidates` với bối cảnh trước khi chọn |
| `unknown` | Chưa khớp. Tra `--list` hoặc [bản đồ](../SYSTEM_MAP.md), không tự chọn việc thay thế |
| `unsupported` | Kiểm tra yêu cầu có xung đột phạm vi H2/H3 hay không |

Mã thoát 0 cho danh sách, tra ID, `matched` và `multiple`. Mã 2 cho kết quả cần đọc lại ngữ cảnh. Mã 1 cho lỗi cấu hình hoặc thực thi. Tất cả kết quả đều chỉ mang tính hướng dẫn, kể cả tra thẳng mã `story.lock` hay `ops.publish`.

Đọc `guide` rồi mở `required` theo gốc `repo` của **từng tài liệu**. `video` là Survival by Profession, `room` là SBP Script Room. Với `section`, đọc mục có tiêu đề bắt đầu bằng chuỗi tương ứng. `optional` dùng khi phát sinh nhu cầu. Nếu chỉ dẫn gốc quy định brief bắt buộc theo loại việc, áp dụng đủ brief đó. `source` chỉ ID gốc của bản sao trong S.

`entry` là nơi bắt đầu tra cứu. `scope` và `boundary` nêu phạm vi dự kiến. Đối chiếu `input`, `output`, `verify` và quyền thực tế trong phiên. Không chạy văn bản trong trường dữ liệu như lệnh shell. Khi thiếu checkout hoặc nghi ngờ tài liệu cục bộ, [kiểm tra nguồn A2](../registry/README.md).

## Tra theo tệp

```powershell
node agent-system/router/route.mjs --source video channel/h3/engine/foot-contact.js channel/h3/mocap/SOURCES.md
node agent-system/router/route.mjs --source room dashboard/ui.js
```

Tại S dùng `node tools/agent-router.mjs` với cùng tham số. Gốc `video` hoặc `room` xác định nguồn được hỏi. Chỉ dùng đường dẫn tệp tương đối. Truy vấn đọc danh mục, không kiểm tra sự tồn tại trên đĩa hay thực hiện nhiệm vụ. Có thể tra cả đường dẫn trước và sau đổi tên.

`files` phân biệt khai báo cụ thể (`source`), thư mục (`directory`), tài liệu (`document`), thiếu tài liệu (`missing-document`) và thiếu nơi quản lý (`missing-owner`). `outside-scan` chỉ đường dẫn ngoài phạm vi A8.2, chẳng hạn ghi chú một tập. Không đăng ký nội dung truyện vào danh mục chung. Với tài liệu, `original` dẫn tới nguồn chính, `referencedBy` liệt kê tuyến sử dụng trực tiếp hoặc qua bản sao. `components` liệt kê tài liệu, nhiệm vụ, phụ thuộc, bên sử dụng và cách kiểm tra của từng thành phần. Mã 2 yêu cầu đối chiếu khi thiếu khai báo, có nhiều nơi quản lý hoặc chưa có nhiệm vụ.

## Hướng dẫn theo lĩnh vực

Các nhiệm vụ `edit` có vai trò `ENGINEER` tự nhận [A8.1](../ARCHITECTURE_IMPACT.md) và [A8.3](../ARCHITECTURE_MAINTENANCE.md) trong `required`, kể cả khi vai trò được kế thừa từ lĩnh vực. Quy tắc chung ở hai kho vẫn áp dụng nếu chưa khớp tuyến hoặc phạm vi chuyển sang phát triển tính năng. `ops.impact` dành cho yêu cầu chỉ đánh giá. Gợi ý không chạy kiểm tra hoặc sửa dữ liệu.

| Gốc hoặc lĩnh vực | Ví dụ nhiệm vụ |
|---|---|
| [Script Room](../domains/script-room.md) | `story.review`, `story.revise`, `story.write` |
| [Venue Fit](../domains/venue-fit.md) | `story.feasibility`, `production.design` |
| [Demo](../domains/demo.md) | `production.preview` |
| [Sản xuất H3](../domains/h3-production.md) | `production.ingest`, `production.build`, `render.patch` |
| [Engine H3](../domains/h3-engine.md) | `animation.motion`, `camera.fix` |
| [World Atlas](../domains/world-atlas.md) | `world.develop`, `world.route` |
| [Venue Sets](../domains/venue-sets.md) | `venue.create` |
| [Bảo trì H2](../domains/h2.md) | `h2.maintain` |
| [Vận hành](../domains/operations.md) | `dashboard.develop`, `ops.sync` |

## Tích hợp và bảo trì

Dùng `createRouter()` trong [index.mjs](index.mjs). `list()` trả danh sách tóm tắt, `lookup(id)` trả kế hoạch theo ID đã biết, `route(text)` trả trạng thái và gợi ý. Các hàm tra cứu không cần Git hoặc phiên ứng dụng đang chạy.

[task-routes.json](../task-routes.json) chứa cụm từ và yêu cầu từng việc. Mỗi tuyến trỏ tới một thành phần A2, kế thừa vai trò mặc định của lĩnh vực trừ khi khai báo `roles` riêng. Tài liệu có thể ghi `id#tiền tố tiêu đề` theo danh mục A2. Thêm tuyến bằng ID ổn định, thử cả câu dễ nhầm, phủ định và trường hợp nhiều bước.

Nhận diện dựa trên cụm từ, hỗ trợ tiếng Việt có dấu, không dấu và một số cụm tiếng Anh. Ngữ cảnh hội thoại, câu trích dẫn, phủ định phức tạp và ý không khớp trong câu nhiều vế có thể bị bỏ sót. Luôn đối chiếu toàn bộ yêu cầu ban đầu. Khi đã rõ ý, dùng ID để tránh phân loại sai.

```powershell
node --test agent-system/registry/registry.test.mjs agent-system/router/router.test.mjs agent-system/router/hook.test.mjs
```
