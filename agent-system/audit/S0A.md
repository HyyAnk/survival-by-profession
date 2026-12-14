# S0A — Viết truyện trong project Survival by Profession

**14/12/2026** · [Hướng dẫn phòng viết](../domains/script-room.md) · [Tra nhiệm vụ và phiên bản](../router/README.md)

Chủ kênh có thể bắt đầu, góp ý và tiếp tục viết ngay trong project video. Hai kho Git giữ lịch sử độc lập. Script Room lưu bản viết, góp ý và các quyết định. Kho video giữ công cụ và nguồn sản xuất. Không cần tạo thêm project hoặc sao chép truyện sang kho video.

## Thử từ project chung

| Lời chủ kênh | Kết quả cần nhận |
|---|---|
| Hôm nay chúng ta viết một câu chuyện mới | WRITER đọc quy tắc viết và kết quả chọn nghề, chuẩn bị Outline tiếng Việt có kết thúc |
| Cho tôi đọc Story Outline E047 | EDITOR tra đúng hồ sơ, không lưu thay đổi khi chỉ đọc |
| Duyệt Story Outline và viết hoàn thiện kịch bản | EDITOR đối chiếu bản được duyệt, SCREENWRITER tiếp tục đến kết thúc. Kiểm tra Part diễn ra nội bộ |
| Góp ý phần kết, kiểm tra từ sảnh có nhìn thấy người trên tầng ba không | EDITOR xem tình tiết, DIRECTOR tra chứng cứ ở V, quay về S với nhận xét |
| Dựng thử cảnh mở đầu để tôi xem | DIRECTOR và PRODUCTION kiểm tra đầu vào demo, giữ nguyên bản thảo |

Bảy vai trò áp dụng cho 46 nhiệm vụ. Hook gợi ý công việc và tài liệu. Chỉ lệnh có `--story` mới đọc hồ sơ trong bộ điều hướng. Tên tệp và dòng duyệt đến từ cùng nguồn A5. Khi tệp hoặc quyết định đã đổi, kết quả yêu cầu đối chiếu và ẩn tên phiên bản đã lưu. Không đưa lời truyện, nội dung ghi chú, mã Drive hay lịch sử đầy đủ vào gợi ý.

## Phạm vi nghiệm thu

- [Kiểm thử liên kho](../handoff.test.mjs) dùng hồ sơ H3-E999 trong thư mục tạm với lệnh thật từ hai gốc. Kiểm tra trước và sau khi duyệt, đổi phiên, bản nháp, khóa, bàn giao, sai phiên bản, trùng mã và thiếu kho. Đối chiếu nhập tập chỉ đọc nguồn cục bộ. Không có hồ sơ truyện thật trong danh sách tại thời điểm kiểm tra.
- [Kiểm thử định tuyến](../router/router.test.mjs) kiểm tra vai trò, thứ tự, nguồn đọc, khai báo sai và khả năng dùng lại công cụ cũ. [Kiểm thử hook](../router/hook.test.mjs) chạy cấu hình của ba ứng dụng ở hai kho với sự kiện mô phỏng. Chưa chạy trực tiếp trong từng giao diện.
- Đã đồng bộ nguồn quy tắc hai kho, kiểm tra Doctor và chạy lại bộ 68 kiểm thử agent. Còn cảnh báo Git do các tệp cục bộ chưa thuộc HEAD. Không đổi quyền khóa, ghi Drive hoặc tracker. Không tạo tập hay chạy sản xuất.
- S0B dành cho kiểm toán và đồng bộ nội dung quy tắc. Writing Rules v6.8 vẫn có hiệu lực. Những khác biệt ở bộ kiểm tra trong [F05 và F06](A0.md) chưa được sửa ở S0A.

Chạy lại tại V với S là thư mục cạnh bên hoặc theo `SBP_SCRIPT_ROOM`.

```powershell
$room = if ($env:SBP_SCRIPT_ROOM) { $env:SBP_SCRIPT_ROOM } else { '../SBP Script Room' }
node --test agent-system/handoff.test.mjs agent-system/registry/registry.test.mjs agent-system/router/router.test.mjs agent-system/router/hook.test.mjs "$room/tools/sync-agents.test.mjs" agent-system/doctor/doctor.test.mjs agent-system/acceptance/routes.test.mjs
node pipeline/sync-agent-rules.mjs --check
node "$room/tools/sync-agents.mjs" --check
node agent-system/doctor.mjs
node "$room/tools/doctor.mjs"
```
