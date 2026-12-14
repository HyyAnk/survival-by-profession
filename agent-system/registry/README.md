# Tra cứu danh mục A2

Từ [điểm bắt đầu](../START_HERE.md), chọn lĩnh vực trên [bản đồ](../SYSTEM_MAP.md). Tra một ID hoặc một nhóm. Không cần đưa hai tệp JSON vào ngữ cảnh của mỗi phiên.

## Tra nhanh tại gốc video

```powershell
node --input-type=module -e "import {loadRegistry} from './agent-system/registry/index.mjs'; const r=loadRegistry(); console.log(Object.keys(r.components).filter(id=>r.components[id].domain==='h3-engine'))"
node --input-type=module -e "import {loadRegistry} from './agent-system/registry/index.mjs'; console.log(loadRegistry().component('script.parser'))"
node --input-type=module -e "import {loadRegistry} from './agent-system/registry/index.mjs'; console.log(loadRegistry().document('copy-script-h3-bridge','2. Bảy đề xuất'))"
node --input-type=module -e "import {loadRegistry} from './agent-system/registry/index.mjs'; console.log(loadRegistry().forPath('video','pipeline/h3/compile/venues/hospital.mjs'))"
```

Câu lệnh thứ hai liệt kê nơi dùng parser trực tiếp (`consumers`) và cả các bước có thể bị ảnh hưởng gián tiếp (`affected`, gồm cả trực tiếp). Câu lệnh thứ ba trả về đề xuất ở tài liệu gốc V dù truy vấn bằng ID bản sao S.

`forPath` nhận gốc và đường dẫn tương đối của nguồn hoặc tài liệu. Hàm ưu tiên tệp cụ thể rồi tới thư mục khớp dài nhất. Ví dụ cuối trả về `venue.sets` thay vì toàn bộ compiler. Danh sách rỗng nghĩa là chưa khai báo đường dẫn đó. Các mẫu đường dẫn đầu ra trong `generated` không tham gia tra cứu.

## Cách đọc dữ liệu

- [components.json](../components.json) · Khóa là ID ổn định, ví dụ `h3.scene-compiler`. `repo` là gốc đường dẫn, `domain` là mục A1 chịu trách nhiệm. `entry` là điểm vào, `sources` là các đường dẫn liên quan, `read` là ID tài liệu ưu tiên. Xem brief để xác định quyền sửa. `generated` mô tả đầu ra tự sinh, có thể chưa tồn tại. `verify` là hướng dẫn cho người thực hiện, không tự chạy.
- `dependsOn` liệt kê thành phần cung cấp mã, dữ liệu hoặc đầu vào công việc. Đây là quan hệ đã rà soát ở cấp thành phần. Không dùng làm danh sách đầy đủ mọi import, thứ tự chạy hay lệnh cho phép thực hiện tất cả bước phía sau.
- [documents.json](../documents.json) · Mỗi ID có một `repo`, `path`, `component` phụ trách và `status`. `sections` phân loại riêng theo tiền tố duy nhất của tiêu đề, bỏ dấu # và định dạng in đậm. Dùng đúng chữ hoa và dấu tiếng Việt. Với tiêu đề chưa phân loại, hàm báo lỗi để agent đọc nguồn. Không suy ra một đề xuất đã được duyệt chỉ vì cùng tệp có phần đang áp dụng.
- `document(id)` trả bản gốc khi gặp `mirrorOf`. Đọc `r.documents[id]` nếu cần đường dẫn bản sao thực tế. Tra `replacedBy` khi gặp tài liệu đã bị thay thế. `video` là V, `room` là S. Các tệp Drive ở S là bản cục bộ, độ mới trực tuyến cần đối chiếu riêng.

| Trạng thái | Cách sử dụng |
|---|---|
| `active` | Áp dụng trong phạm vi ghi rõ của thành phần hoặc mục |
| `reference` | Tra cứu chi tiết, đối chiếu với quy tắc và mã hiện tại |
| `proposal` / `experimental` | Đề xuất chưa được xác nhận hoặc phạm vi thử nghiệm |
| `example` / `historical` | Ví dụ cụ thể hoặc bản ghi một thời điểm |
| `legacy` | Chỉ dùng cho phạm vi cũ được duy trì |
| `superseded` / `mirror` | Theo tài liệu thay thế hoặc bản gốc |

## Kiểm tra trên máy đang làm việc

```powershell
node --test agent-system/registry/registry.test.mjs
node --input-type=module -e "import {loadRegistry} from './agent-system/registry/index.mjs'; import {inspectWorkspace} from './agent-system/registry/workspace.mjs'; const w=inspectWorkspace(loadRegistry()); console.log(w.issues,w.repositories.video?.states['pipeline/atlas/current/catalogue.mjs'])"
```

Tra cứu tĩnh chỉ cần V. Đối chiếu tệp dùng Git và cả hai checkout. Mặc định V chứa module, S là thư mục anh em `SBP Script Room`. Truyền `inspectWorkspace(r, {video, room})` với đường dẫn gốc hoặc đặt `SBP_SCRIPT_ROOM` khi S ở chỗ khác. Thiếu một gốc được ghi trong `issues`. Đọc `repositories.<repo>.root` và `head` trước khi so sánh các worktree.

| Kết quả `states[path]` | Ý nghĩa tại thời điểm đọc |
|---|---|
| `tracked` | Có ở HEAD, Git không thấy khác biệt |
| `modified` | Có ở HEAD, hiện có thay đổi |
| `local-only` | Có trên máy, không có ở HEAD, kể cả tệp mới đã stage |
| `missing` | Thiếu hoặc sai loại đường dẫn |
| `directory` | Thư mục tồn tại, chưa kết luận về từng tệp con |

Không dùng `local-only` làm bằng chứng có thể chạy ở checkout khác. Đặc biệt kiểm tra `world.release` và `h3.build`. Dữ liệu Git được tính lúc tra cứu để tránh ghi trạng thái riêng của một máy vào danh mục dùng chung.

## Phát hiện thiếu sót A8.2

Sau một lần sửa qua hook của project, agent nhận số chênh lệch hoặc cảnh báo nếu không thể quét đủ. Chạy [Doctor](../doctor/README.md) để xem chi tiết. Tại V dùng `node agent-system/doctor.mjs --discovery --json`. Tại S dùng `node tools/doctor.mjs --discovery --json`. Lệnh thường của Doctor cũng bao gồm bước `discovery`.

### Đọc kết quả

Trong `checks` chọn mục `id = discovery`. Xem `data.counts` và `data.repositories.video.findings` hoặc `data.repositories.room.findings`. Mỗi mục có đường dẫn tương đối `file`, loại `kind` và lý do `reason`.

| Loại | Cách đối chiếu |
|---|---|
| `module` | Xem mục vào và nguồn của [thành phần](../components.json). Tệp nằm dưới thư mục nguồn đã khai báo được tính là có chủ sở hữu. |
| `document` | Đối chiếu đúng đường dẫn trong [danh mục tài liệu](../documents.json), kể cả tài liệu trong thư mục nguồn đã có chủ sở hữu. Quy tắc A2 về Markdown bắt buộc vẫn áp dụng riêng. |
| `feature` | So sánh `group` và `name` với [danh sách tên đã đăng ký](discovery/features.json). `unregistered` là tên mới trong nguồn. `not-detected` là tên trong danh sách chưa tìm thấy ở nguồn. Kiểm tra cả trường hợp đổi tên hoặc đổi cách khai báo. |

`localOnly` cho biết **tệp** chưa có trong HEAD, kể cả khi đã stage. `preexisting` đánh dấu đường dẫn thuộc [mốc 14/12/2026](discovery/initial-gaps.json). A8.3 đã phân loại toàn bộ 767 tệp nguồn và 3 tài liệu của mốc này. Nếu mất đăng ký, các tệp cũ cũng phát cảnh báo và được tính trong `counts.preexisting`. Giữ nguyên mốc lịch sử. Xem [quy trình bảo trì](../ARCHITECTURE_MAINTENANCE.md).

### Phạm vi và giới hạn

- Quét tên tệp trong Git và tệp mới chưa bị bỏ qua tại cả hai checkout. Bỏ qua tệp đã xóa, liên kết, dữ liệu tập và thư mục truyện, phụ thuộc, bản sinh và mẫu thử theo [bộ lọc nguồn](discovery/scope.mjs). Chỉ đọc nội dung của các điểm khai báo cố định để nhận diện tính năng. Không thực thi mã nguồn được quét.
- Bảy nhóm hiện có gồm bước `pipeline/run.mjs`, khả năng H3 trong S5, lệnh `bridge`, lệnh `write`, thao tác bàn giao, thao tác biên tập và màn hình Script Room. [Bộ nhận diện](discovery/features.mjs) dùng khai báo tĩnh theo cú pháp hiện hành. Khi mở rộng nhóm, giữ danh sách tên độc lập với nguồn và thử trường hợp thêm, bỏ và đổi tên.
- Một hành vi mới bên trong hàm cũ, tên sinh động hoặc công cụ chưa có bộ nhận diện có thể cần đánh giá thủ công theo [A8.1](../ARCHITECTURE_IMPACT.md). Tên được nhận diện không chứng minh tính năng đã chạy, tương thích hoặc sẵn sàng cho kịch bản.
- Bộ quét chỉ đọc. Agent triển khai đối chiếu và [cập nhật các nguồn kiến trúc liên quan](../ARCHITECTURE_MAINTENANCE.md). Nếu chỉ được giao đánh giá, báo chênh lệch và giữ nguyên nguồn.

Với A8.4, bảng `features` của H3 dùng mảng JSON tĩnh. Ngoài tên mới hoặc mất, Doctor báo lỗi khi ID trùng, khai báo đã đăng ký thiếu trường hoặc không thể đọc bảng. Xem [hợp đồng với Script Room](../../docs/h3-story-package.md) để thử hành vi thực tế.

## Bảo trì

Khi thêm, di chuyển hoặc thay thế tài liệu, cập nhật đúng bản ghi và giữ ID cũ nếu ý nghĩa không đổi. Khi thêm thành phần, khai báo phụ thuộc một chiều, tránh trùng thông tin ở phía sử dụng. Không sửa các bản sao sinh tự động. Chạy lại kiểm thử trên hai gốc sau khi cập nhật.

Phạm vi Markdown được liệt kê trong `scopes` của [workspace.mjs](workspace.mjs), theo từng thư mục trực tiếp. Bao gồm phạm vi A0 và tài liệu agent. Không quét nội dung tập, bản dựng, thư mục phụ thuộc, skill hay thư mục worktree. Khi tạo một thư mục tài liệu mới, thêm nó vào phạm vi kiểm tra. Phiên bản cấu trúc hiện tại là 1.
