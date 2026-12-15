# Kiểm tra hệ thống agent

Chạy khi thay đổi công cụ, nguồn quy tắc, vị trí kho hoặc khi hai ứng dụng cho kết quả khác nhau. Chẩn đoán thông thường chỉ đọc. A8.5 chạy thêm kiểm thử có dữ liệu tạm. Không cần mở phiên AI, truy cập Drive hay dựng phim thật.

| Mục đích | Tại kho video V | Tại Script Room S |
|---|---|---|
| Kiểm tra chung | `node agent-system/doctor.mjs` | `node tools/doctor.mjs` |
| Chỉ kiểm tra hai gốc và chênh lệch A8.2 | `node agent-system/doctor.mjs --discovery` | `node tools/doctor.mjs --discovery` |
| Xác minh tương thích trước bàn giao A8.5 | `node agent-system/doctor.mjs --compatibility` | `node tools/doctor.mjs --compatibility` |
| Xem đủ chi tiết cho công cụ | `node agent-system/doctor.mjs --json` | `node tools/doctor.mjs --json` |
| Kiểm tra thêm hồ sơ bàn giao | `node agent-system/doctor.mjs --story H3-E047` | `node tools/doctor.mjs --story H3-E047` |

Dùng ID thật khi chọn tập. Mặc định không đọc hồ sơ truyện. Khi thêm `--story`, báo cáo chỉ lấy giai đoạn, số mốc, tình trạng nguồn và số vấn đề. Để đọc chi tiết dùng [lệnh bàn giao](../audit/A5.md). Lời chủ kênh và yêu cầu thực tế quyết định bước tiếp theo.

## A8.5 · Kiểm tra tương thích trước bàn giao

Agent triển khai chạy một lần từ V hoặc S sau khi hoàn tất thay đổi tính năng, công cụ hoặc quy tắc dùng chung và đồng bộ các bản sinh. Dùng hai checkout tin cậy. Cả hai lệnh kiểm tra cùng cặp kho. Không ghép với `--discovery` hoặc `--story`. Hook sau sửa tiếp tục quét nhanh A8.2. Việc đọc, viết, góp ý và duyệt thông thường không chạy bộ kiểm thử này.

1. Kiểm tra cấu hình và toàn bộ mục mặc định của Doctor. Trong chế độ này một chênh lệch A8.2 cũng là lỗi chặn. Nếu thiếu nguồn, có lỗi hoặc bỏ qua bước bắt buộc thì giữ kết quả đã thu được và hoãn bước phụ thuộc.
2. `compatibility.h3` đối chiếu khai báo tại V với danh mục trực tiếp và `brief` chạy từ S. Kiểm tra mã, nguồn, dấu hiệu compiler, hướng dẫn, giới hạn và mức bằng chứng. Khả năng chỉ có engine được phép khi đã khai báo rõ. Demo thiếu hoặc hết hiệu lực không được tính là đã dựng.
   Riêng `wardrobe` dùng `proof.wardrobe.source` của [bản thử WP5](../../docs/h3-demo.md#wp5--bốn-mũ-nghề-nghiệp). Cảnh đơn có bằng chứng riêng nên cảnh báo cũ về bản dựng cảnh đơn có thể vẫn còn.
3. `compatibility.tests` chạy [danh sách kiểm thử](regression.mjs) với Node. Phạm vi gồm điều hướng, quy tắc, Outline, góp ý, viết đến hết, khóa giả lập, xuất và nhập gói S5, biên dịch thử với thời gian giả lập, phản hồi và máy chủ dashboard cục bộ. Chỉ sử dụng hồ sơ thử và thư mục tạm. Không chạy tập thật, không sửa quyết định hay gửi dữ liệu. Tệp kiểm thử thiếu, rỗng, lỗi, bị bỏ qua, quá hạn hoặc thiếu kết quả đều chặn. Để xem chi tiết, chạy `node --test <đường-dẫn>` tại kho tương ứng, bỏ tiền tố `video/` hoặc `room/` trong báo cáo.
4. `compatibility.sources` và `compatibility.stable` so dấu kiểm đầu và cuối của mã và tài liệu thuộc phạm vi A8.2, nguồn khai báo, cấu hình liên quan và tệp kiểm thử. Nếu có thay đổi, kiểm tra lại sau khi nguồn ổn định. Không dùng dấu kiểm này để xác nhận tài sản, bản render hay dữ liệu ngoài kho.

Thêm `--json` để đọc `gate.decision`, `gate.blocked`, `gate.warnings` và `checks`. Mã 0 với `passed` cho biết các kiểm tra bắt buộc đạt. Cảnh báo như tệp chưa có trong HEAD vẫn cần được nêu khi bàn giao. Mã 1 với `blocked` hoặc lỗi khởi động nghĩa là chưa thể xác nhận. Mã 2 với `review` xuất hiện khi dùng `--strict` và chỉ còn cảnh báo. Khi đọc tự động, yêu cầu đủ báo cáo và mã thoát tương ứng. Kết quả không xác nhận chất lượng nghệ thuật, quyền sản xuất, Drive, giao diện ứng dụng hoặc mọi cảnh H3 có thể dựng được.

## Đọc kết quả

Nhật ký ở stderr. Với `--json`, stdout chứa một đối tượng có `schema`, `mode`, `status`, `exitCode`, tổng số và từng mục trong `checks`. Khi không thể khởi động, xem `error`. Nếu thiếu V, lệnh ở S chạy kiểm tra cục bộ và đặt kết quả trong `local` khi có thể.

| Mã thoát | Ý nghĩa |
|---|---|
| 0 | Đã kiểm tra, có thể kèm cảnh báo. Xem `status` và `warnings` |
| 1 | Lỗi đầu vào, kiểm tra thất bại hoặc có bước không thể chạy |
| 2 | Có cảnh báo và người gọi đã thêm `--strict`, không có lỗi |

## Xử lý theo từng bước

`--discovery` dùng được với `--json` và `--strict`, tách riêng với `--story`. Mã 2 trong chế độ quét nghiêm ngặt báo chênh lệch mới hoặc đường dẫn cũ mất đăng ký. Thiếu checkout, thiếu nguồn khai báo hoặc không nhận diện được cả nhóm tính năng là lỗi. Có thể đọc phần đã quét được khi một kho bị lỗi.

| Bước | Đối chiếu và cách xử lý |
|---|---|
| `roots` | V tìm S bằng `SBP_SCRIPT_ROOM`, S tìm V bằng `SBP_REPO`. Mặc định hai thư mục nằm cạnh nhau. Khi di chuyển, đặt đường dẫn tuyệt đối tới hai checkout tin cậy. Công cụ có chạy mã kiểm tra từ kho kia |
| `registry`, `links` | Kiểm tra [danh mục A2](../registry/README.md), đường dẫn, mục tiêu đề, nguồn của bản sao và liên kết Markdown tương đối nội dòng. Bỏ qua URL ngoài, đường dẫn tuyệt đối, ví dụ trong khối mã và phần neo của liên kết |
| `discovery` | Đối chiếu [mã nguồn, tài liệu và tên tính năng](../registry/README.md#phát-hiện-thiếu-sót-a82) giữa hai kho với danh mục. Xem `data.counts.new` và `data.counts.preexisting` rồi kiểm tra `data.repositories`. |
| `git` | Xem `head`, `modified`, `localOnly` của tệp đã đăng ký. Tệp chỉ có ở máy hiện tại có thể thiếu khi chuyển checkout. Danh sách chỉ bao gồm phạm vi A2 |
| `routes` | Kiểm tra cấu trúc [A3](../router/README.md), phạm vi phủ thành phần và các câu thử. Phải phân biệt nhận xét truyện, đánh giá địa điểm, dựng thử, tiếp nhận truyện và chẩn đoán |
| `video.hooks`, `room.hooks` | So khai báo sự kiện, bộ lọc và lệnh đích với [A4](../audit/A4.md). Không chạy chuỗi lệnh từ cấu hình. Cần kiểm tra riêng việc ứng dụng nạp hook và quyền tin cậy trên máy |
| `video.sync` | Đối chiếu quy tắc, phản hồi, tiêu đề bản sinh, byte của skill và ngân sách ước tính. Chạy `node pipeline/sync-agent-rules.mjs --check` để xem chi tiết |
| `room.sync` | Chạy `node tools/sync-agents.mjs --check --json` tại S. Phân biệt nguồn thiếu, bản sao lệch, manifest sai và bản Drive quá bảy ngày. Đối chiếu tên tài liệu với A2. Cảnh báo tuổi chỉ dựa trên thời điểm lấy bản sao |
| `handoff` | Chỉ chạy khi chọn một tập. Nếu sai khác, giữ nguyên nguồn và đối chiếu lại hồ sơ tại S |

Khôi phục nguồn thiếu trước khi đồng bộ. Khi đã xác định cần cập nhật bản sinh, dùng quy trình của kho sở hữu rồi chạy lại chẩn đoán. Không sửa trực tiếp bản sinh. Không tự commit, khóa tập, nhập bản mới hay xuất bản từ kết quả kiểm tra.
