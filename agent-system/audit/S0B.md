# S0B — Đối chiếu quy tắc viết và H3

**14/12/2026** · [Quy trình phòng viết](../domains/script-room.md) · [Kiểm thử hai kho](../acceptance/writing.test.mjs) · [Phát hiện ban đầu F05 và F06](A0.md)

## Nguồn và phạm vi

Bảng quy tắc vận hành ở `S/rules/current.md`. S là SBP Script Room, V là Survival by Profession. Tra `node agent-system/router/route.mjs story.check` ở V để lấy `roots.room` và tài liệu theo nhiệm vụ. Mỗi nhóm quy tắc có nguồn quản lý cùng một phân loại Keep, Improve, Relax, Automate, Retire hoặc Legacy. Phân loại theo nhóm để không tạo bản sao thứ hai của từng điều khoản.

| Đã đối chiếu | Nguồn có hiệu lực và quyết định |
|---|---|
| Writing Rules v6.8 A1–A6, B1–B5, C, ghi chú thử nghiệm | Dùng bản Drive cục bộ cho nội dung. B1 xác định số thẻ. B2 xác định nhịp câu. A6 thay công thức cũ. Ghi chú thử H2 giữ làm lịch sử |
| Story Matrix v5 mục 0 và A–K, Script Template v5 từ Story spine đến Lock | Dùng để tham khảo nhân vật, kết cấu và trường dữ liệu. Khi lệch về 10 thẻ, kiểu kết, bảng điểm, mở đầu hoặc độ dài, áp dụng quyết định hiện hành theo chủ đề |
| World Card W01, Owner Notes, CLAUDE.md và quy trình bàn giao hai kho | Giữ luật thế giới, phản hồi theo phiên bản, một lần duyệt toàn truyện, khóa và bàn giao riêng. Mẫu H2 không quyết định cách dựng H3 |
| README Drive, Random Picker, 00_Content_Tracker | Đối chiếu theo hợp đồng cục bộ. Phân biệt ID đã rút, số hiển thị, điểm dự đoán và điểm chứng minh. Giữ phân công ghi Drive của S |
| [Bridge](../../docs/script-h3-bridge.md), tài liệu chuyên ngành, [sequel](../../docs/series-sequel-h3.md), [Venue Fit](../domains/venue-fit.md), [demo](../domains/demo.md) | Tách đề xuất khỏi tính năng đã chạy. Tra vị trí, số đo, đi lại, liên tục, thoại và tài nguyên khi cần. Bản dựng mẫu cần dữ liệu riêng. Không biến các mục này thành trường bắt buộc của Outline |
| [Parser](../../pipeline/lib/script.mjs), [quy tắc H3](../../pipeline/lib/h3-writing.mjs), [điểm v7](../../pipeline/lib/score-v7.mjs), [đầu vào](../../pipeline/lib/script-source.mjs), [kiểm tra](../../pipeline/lib/script-check.mjs), [ingest](../../pipeline/ingest.mjs) | Dùng chung phép kiểm tra. Gỡ bộ lọc phụ thuộc câu chữ cảnh báo ở S. Giữ phép kiểm tra H2 trên dữ liệu cũ |

Năm bản Drive trong `S/rules/drive_sources.json` được lấy ngày 11/12/2026. Không có kết nối Drive trong phiên kiểm tra. Chưa kiểm chứng mã Apps Script đang triển khai, kết quả rút, công thức AQ/AS hoặc dữ liệu Tracker trực tuyến. Không sửa bản Drive hay ghi vào Tracker. Khi có kết nối, Claude đối chiếu modifiedTime, quyền truy cập và công thức trước lần bàn giao thật.

## Kết quả nghiệm thu

Bộ kiểm thử tổng hợp đạt 103/103, gồm 68 kiểm thử hệ thống agent, 7 kiểm thử S0B, 4 kiểm thử phương pháp sản xuất và 24 kiểm thử H3. Hai điểm vào Doctor cùng báo 8 nhóm đạt, 1 cảnh báo Git về tệp chưa có trong HEAD, 0 lỗi. Cả 12 bản sao tại S khớp nguồn cục bộ.

- F05 · Mẫu tổng hợp 10 Part có thẻ 1–8 đúng vị trí và câu lắng 21–25 từ không còn cảnh báo sai. Thẻ thiếu, lặp, sai vị trí hoặc gắn vào cao trào được phát hiện. Câu 26 từ, câu nguy hiểm 16 từ và thoại 21 từ được kiểm tra riêng. Kiểm tra mở đầu một dòng và điểm v7 gồm trích dẫn, chỉ số và chênh lệch.
- F06 · Mẫu compiler E902 chỉ chứa Part 1. Lệnh cũ từng báo 32 vấn đề. Chế độ draft trên dữ liệu thật còn ba cảnh báo về [SURVIVAL], thẻ số 1 và opening.frame. Đây là chẩn đoán của mẫu. Không sửa mẫu để làm sạch kết quả.
- Văn xuôi concept và outline dùng được khi V ngoại tuyến. Chỉ đánh dấu cần người đọc và phát hiện đầu vào trống hoặc sai loại rõ ràng. Chất lượng, tính trọn vẹn và sự đồng ý của chủ kênh vẫn do người đọc xác nhận.
- Thử final trước khi khóa và production sau khi khóa. Chạy ingest thật trên **bản sao mã trong thư mục tạm**, Atlas thu nhỏ và tập giả lập H3-E999. Kiểm tra sai trạng thái, mã tập, phương pháp hoặc thế giới trước khi ghi. Hai cảnh báo B1/B2 của mẫu sai khớp giữa báo cáo production và episode.json. Không ghi vào tập hay Atlas của project.
- Tách điều kiện bàn giao của phòng viết khỏi lỗi dừng nhập tập. Bản chưa đủ 10 Part hoặc thiếu ngày khóa chưa đủ để bàn giao dù compiler có thể đọc mẫu. Không suy ra đã có quyền ghi từ mã thoát.

## Chạy lại ở V

```powershell
$room = if ($env:SBP_SCRIPT_ROOM) { $env:SBP_SCRIPT_ROOM } else { '../SBP Script Room' }
node --test agent-system/acceptance/writing.test.mjs pipeline/lib/production-method.test.mjs
node "$room/tools/check.mjs" draft pipeline/fixtures/H3-E902_script_final.md --json
node pipeline/sync-agent-rules.mjs --check
node "$room/tools/sync-agents.mjs" --check
node agent-system/doctor.mjs
```

Lệnh trên mẫu E902 trả mã 2 khi cần đọc cảnh báo. Dùng `final` cho toàn bài và `production` cho bản khóa. Lệnh không chỉ định chế độ vẫn cho phép đọc báo cáo theo cách cũ. Tài liệu và công cụ ở S0B giữ Writing Rules v6.8. Việc thiết kế v7 thuộc S1.
