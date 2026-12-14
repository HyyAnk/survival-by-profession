# A8.3 · Cập nhật kiến trúc khi thay đổi tính năng

Agent triển khai chịu trách nhiệm cập nhật các nguồn kiến trúc bị ảnh hưởng trong cùng công việc. Agent điều phối hợp nhất các thay đổi chung và kiểm tra lại hai kho. Chủ kênh không cần giao thêm việc cập nhật tài liệu. Nếu chỉ được yêu cầu đánh giá, làm theo [A8.1](ARCHITECTURE_IMPACT.md) và giữ nguyên dữ liệu.

## Xác định phạm vi

Tra trước và sau thay đổi. Từ V dùng `node agent-system/router/route.mjs --source video <tệp>`. Từ S dùng `node tools/agent-router.mjs --source room <tệp>`. Có thể đổi gốc tra cứu và truyền nhiều tệp trong cùng một kho. [Cách đọc kết quả](router/README.md#tra-theo-tệp) áp dụng cả với đường dẫn dự kiến.

Đối chiếu vai trò thực tế trong mã, hợp đồng dữ liệu, tài liệu và chỗ gọi. Khi có nhiều chủ sở hữu, xác định đúng phần việc của từng bên. Không tự đoán chủ sở hữu chỉ bằng tên. Nếu cập nhật nội bộ đã nằm trong phạm vi được mô tả, xác minh là đủ. Không tạo tài liệu cho mỗi tệp hay thay đổi quy trình duyệt truyện.

## Nguồn cần sửa tại V

| Thay đổi thực tế | Việc phải làm |
|---|---|
| Thêm, chuyển, đổi tên hoặc bỏ mã nguồn | Sửa `entry` hoặc `sources` trong [components.json](components.json). Giữ ID khi trách nhiệm không đổi. Chỉ khai báo cả thư mục nếu các tệp có cùng mục đích. Trong thư mục hỗn hợp, ghi đường dẫn cụ thể. Phân biệt nguồn và đầu ra tự sinh. |
| Thay đổi trách nhiệm, dữ liệu hoặc nơi sử dụng | Cập nhật `purpose`, `dependsOn`, `read`, `verify` theo bằng chứng. Khai báo quan hệ ở bên sử dụng. Danh sách bên tiêu thụ và ảnh hưởng gián tiếp được tính khi tra cứu. Tránh tạo chu trình hoặc sao chép mọi import vào danh mục. |
| Thêm, chuyển hoặc thay thế tài liệu | Sửa nguồn tại kho sở hữu, cập nhật [documents.json](documents.json), trạng thái, mục cụ thể, bản sao và liên kết. Giữ nguồn lịch sử ở đúng trạng thái. Cập nhật [bản đồ](SYSTEM_MAP.md) và [điểm bắt đầu](START_HERE.md) nếu thay đổi cách tìm, ranh giới hoặc luồng dữ liệu. |
| Thay đổi cách agent nhận việc | Cập nhật hướng dẫn trong [domains](domains/), [task-routes.json](task-routes.json), vai trò, đầu vào, đầu ra, phạm vi, tài liệu và cách kiểm tra. Thêm tuyến khi có nhiệm vụ thực sự khác. Kiểm tra câu dễ nhầm và phủ định. Giữ nguyên giới hạn phê duyệt. |
| Đổi lệnh, màn hình hoặc tính năng có khai báo | Kiểm tra [kết quả A8.2](registry/README.md#phát-hiện-thiếu-sót-a82). Chỉ sửa [danh sách tên](registry/discovery/features.json) sau khi đối chiếu nguồn và kiểm thử. Nếu cú pháp thay đổi, cập nhật bộ nhận diện và thử cả lỗi thiếu khai báo. Không sửa mốc ban đầu để xóa cảnh báo. |

## A8.4 · Khi thay đổi liên quan đến truyện

Nếu thay đổi H3 làm khác điều người viết có thể kể, cập nhật [danh mục và giới hạn](../docs/h3-story-package.md) cùng thay đổi đó. Chạy `node tools/bridge.mjs brief <từ-khóa>` tại S và kiểm tra mức bằng chứng. Với nhu cầu mới từ S, xác minh mã cảnh, dòng nguồn, độ ưu tiên, khả năng đọc gói cũ và phản hồi từ compiler qua `gaps`. Không đánh dấu hoàn thành chỉ vì đã đăng ký ID. Tại V chạy `node --test agent-system/acceptance/capabilities.test.mjs agent-system/acceptance/bridge.test.mjs`. Không yêu cầu chủ kênh cập nhật bảng hoặc duyệt từng Part.

## A8.5 · Kiểm tra trước bàn giao

Sau thay đổi tính năng, công cụ hoặc quy tắc chung, agent chạy `node agent-system/doctor.mjs --compatibility --json` tại V hoặc `node tools/doctor.mjs --compatibility --json` tại S. [Đọc kết luận và xử lý lỗi](doctor/README.md). Cả hai lệnh đối chiếu hai chiều. Không cần chạy hai lần trừ khi thay đổi chính điểm vào của từng kho. Xử lý lỗi trong phạm vi, chạy lại và nêu rõ phần chưa xác minh nếu còn vướng. Không trì hoãn việc viết và duyệt truyện để chờ A8.5.

1. Tra lại đường dẫn mới và cũ. Kiểm tra ID, tài liệu, nhiệm vụ, quan hệ và một nơi sử dụng thực tế. Khi đổi tên, tìm cả tham chiếu tới tên cũ. Xử lý các chênh lệch thuộc thay đổi đang triển khai.
2. Nếu sửa quy tắc, đồng bộ từ nguồn theo [quy định của hai kho](SYSTEM_MAP.md#operations). Dùng `--discovery --strict` khi cần tách riêng chênh lệch. Nếu thiếu một kho, chỉ kết luận cho phần đã xác minh.
3. Thử nhiệm vụ thật bằng A3, chạy lại luồng đã sửa và kiểm thử liên quan. Tại V có thể chạy `node --test agent-system/registry/registry.test.mjs agent-system/registry/discovery/discovery.test.mjs agent-system/router/source-plan.test.mjs agent-system/router/router.test.mjs agent-system/router/hook.test.mjs agent-system/doctor/doctor.test.mjs`.
4. Bàn giao ngắn gọn phần đã cập nhật, kết quả và giới hạn. Không xử lý thay đổi ngoài phạm vi, tự ghi Drive, thay quyết định nội dung hoặc tự xác nhận khả năng sản xuất.
