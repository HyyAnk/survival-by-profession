# A8.1 · Đánh giá ảnh hưởng kiến trúc

Áp dụng cho mọi agent thêm, sửa, thay thế hoặc bỏ tính năng ở **V** (Survival by Profession) và **S** (SBP Script Room). Bao gồm công cụ, engine, giao diện, cấu hình, quy tắc chung và quy trình agent. Áp dụng cả khi không có gợi ý từ hook, khi đổi nhiệm vụ giữa phiên và khi một phần việc được giao cho agent khác.

## Trước khi sửa

1. **Xác định thay đổi.** Nêu ngắn hành vi hiện tại và kết quả mong đợi. Xác định kho sở hữu, nguồn có thể sửa, dữ liệu sinh ra và giới hạn của yêu cầu. Kiểm tra thay đổi sẵn có để tách công việc của người khác.
2. **Tìm nơi chịu ảnh hưởng.** Tra [danh mục A2](registry/README.md) bằng đường dẫn hoặc ID. Xem `dependsOn`, `consumers` và `affected`, rồi kiểm tra nơi gọi, đọc hoặc ghi thật trong mã và tài liệu. Với tệp mới hoặc thiếu khai báo, lần theo điểm vào và ghi rõ khoảng trống. Kết quả tra rỗng chưa chứng minh thay đổi độc lập.
3. **Xác định rủi ro và cách thử.** Xem đầu vào, đầu ra, mặc định, tệp đã lưu, API hoặc CLI, tác dụng phụ và khả năng tiếp tục dùng dữ liệu cũ. Chọn một ca kiểm tra có thể phát hiện lỗi ở nơi sử dụng. Với thay đổi đáng kể, tóm tắt phạm vi và kế hoạch kiểm tra trong cập nhật tiến độ trước khi sửa.

## Chọn mức đánh giá

| Trường hợp | Việc agent cần làm |
|---|---|
| Sửa cục bộ, giữ nguyên hành vi bên ngoài | Kiểm tra ngay tại nơi thay đổi. Ví dụ đổi màu nút mà giữ nguyên thao tác. Một câu kết luận là đủ. |
| Thay đổi cách thành phần khác sử dụng tính năng | Chỉ rõ bên cung cấp và bên dùng, khả năng tương thích, cách giữ dữ liệu cũ và kiểm thử đường đi bị ảnh hưởng. Xác định tài liệu, danh mục và tuyến nhiệm vụ liên quan. |
| Ảnh hưởng cả V và S | Kiểm tra hai đầu theo chiều thay đổi. Với dữ liệu mới từ S, đối chiếu parser, gói bàn giao và bước dùng ở V. Với tính năng H3 mới, kiểm tra Script Room có nhận diện được, compiler có tạo được và bản dựng đã chứng minh đến đâu. Nêu phần chưa xác minh. |

Chỉ viết, đọc, góp ý hay duyệt truyện, chạy một tập hoặc sử dụng công cụ sẵn có thì giữ quy trình nghiệp vụ. Nếu chuyển sang sửa chính công cụ hay quy tắc chung, đánh giá từ lúc đổi phạm vi. Không thêm bước duyệt, hồ sơ kỹ thuật hoặc biểu mẫu vào bản đọc của chủ kênh.

## Trước khi bàn giao

**A8.5** · Sau khi triển khai, agent chạy [kiểm tra tương thích](doctor/README.md) từ một trong hai kho. Xác minh riêng hành vi mới chưa nằm trong kiểm thử hiện có. Nếu báo cáo thiếu, bị chặn hoặc chỉ kiểm tra được một kho, không kết luận đã tương thích toàn hệ thống. Giữ luồng nhận xét và duyệt truyện độc lập.

- **A8.2** · Sau khi thêm, đổi tên hoặc bỏ tính năng, nguồn hay tài liệu, chạy `node agent-system/doctor.mjs --discovery --json` ở V hoặc `node tools/doctor.mjs --discovery --json` ở S. [Đối chiếu chênh lệch](registry/README.md#phát-hiện-thiếu-sót-a82) với phần vừa làm, kể cả tệp cũ có `preexisting: true`. Hook sau sửa chỉ nhắc khi có chênh lệch hoặc không quét được. Không suy diễn kết quả khi hook im lặng.
- **A8.3** · Khi triển khai tính năng, [cập nhật các nguồn kiến trúc liên quan](ARCHITECTURE_MAINTENANCE.md) và kiểm tra lại trong cùng nhiệm vụ. Khi chỉ nhận yêu cầu đánh giá, giữ nguyên nguồn.
- Đối chiếu thay đổi thực tế với phạm vi ban đầu. Nếu phát sinh ảnh hưởng mới, cập nhật nhận định và kiểm tra phần liên quan. Agent thực hiện báo kết quả trong phần bàn giao của mình. Agent điều phối tổng hợp một lần.
- Chạy kiểm thử phù hợp và chạy lại luồng vừa thay đổi. Nếu sửa hạ tầng agent, kiểm tra [điều hướng](router/README.md), [đồng bộ và Doctor](doctor/README.md) tại các kho liên quan. Nêu rõ khi thiếu một kho, dữ liệu hoặc môi trường kiểm tra. Không kết luận đã tương thích chỉ từ danh mục hoặc Doctor.
- Trong trả lời cuối, nêu ngắn **phạm vi ảnh hưởng**, **bằng chứng kiểm tra** và **phần còn thiếu** nếu có. Ghi nhận chỗ cần bổ sung trong kiến trúc và tuân thủ quy định cập nhật nguồn hiện hành. Không tạo báo cáo riêng cho mỗi lần sửa.
- Tra cứu chỉ có quyền đọc. Nếu chủ kênh chỉ yêu cầu đánh giá, dừng ở kết luận. Việc đánh giá không cấp quyền thay quyết định nội dung, sửa bản khóa, ghi Drive, nhập nguồn hoặc xuất bản.

Ví dụ khi thêm trạng thái thời tiết ở H3, kiểm tra cách cảnh cũ thiếu trường này vẫn dựng được, cách compiler chuyển dữ liệu sang engine và khả năng tra cứu từ Script Room. Nếu mới thử engine, ghi rõ hai bước còn lại chưa xác minh. Giữ nguyên truyện đang viết.
