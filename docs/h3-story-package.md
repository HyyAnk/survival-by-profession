# S5 · Hồ sơ sản xuất H3

Hợp đồng chạy hiện tại giữa Script Room (S) và video (V). [Tài liệu cầu nối cũ](script-h3-bridge.md) lưu lịch sử thiết kế. Đọc `S/rules/writing/H3_BRIDGE.md` cho phần việc của agent viết.

## Nguồn và bằng chứng

S gọi `pipeline/h3/bridge/index.mjs` tại V. Chỉ đọc trong lúc đánh giá. Cùng parser H3, bộ kiểm tra kịch bản, Atlas, layout và từ điển chuyển động với pipeline. Mỗi Situation Bar tạo một cảnh có nguồn dòng, Part, ngày, người có mặt, địa điểm, thoại, lời kể, gợi ý hành động và cảm xúc. Bỏ recap, scorecard và coda khỏi luồng trạng thái mới. Hồi ức và cảnh ngoài trục thời gian được tách riêng. Ý đồ ưu tiên ghi chú agent, rồi hành động trong kế hoạch S4 đúng Part, thứ tự và ngày, rồi chỉ dẫn sân khấu. Nếu thiếu, yêu cầu rà lại.

Danh mục nêu đường dẫn hiện thực, điểm gọi compiler và bằng chứng bản dựng riêng biệt. Chỉ ghi nhận các phép đo cụ thể từ demo gần nhất khi có HTML, engine trùng dấu kiểm, báo cáo biên dịch đúng tập, cảnh và thời lượng. Đối chiếu số shot và lỗi camera, thoại và số khẩu hình. `null` nghĩa là chưa chứng minh. Không suy ra đã render, đã duyệt hình ảnh hay mọi cảnh cùng loại đều chạy được. Tên trong City Kit, Atlas và từ điển compiler chỉ là gợi ý tra cứu.

## A8.4 · Đồng bộ năng lực và phản hồi cảnh

Nguồn duy nhất là bảng `features` trong `pipeline/h3/bridge/capabilities.mjs` ở V. Mỗi hàng JSON gồm nhóm, ID ổn định, mô-đun, dấu hiệu compiler hoặc `null`, từ khóa, tên tiếng Việt, gợi ý kể chuyện và giới hạn cần thử. Cập nhật hàng cùng tính năng. Chỉ thêm phép đo trong `evidence.mjs` khi có dữ liệu đối chiếu được. Đăng ký ID trong `agent-system/registry/discovery/features.json` và thử cả trường hợp không có bằng chứng. Doctor kiểm tra cấu trúc tĩnh, không đánh giá chất lượng gợi ý.

Tại S, `node tools/bridge.mjs brief "mất điện"` lấy dữ liệu mới mỗi lần chạy. `catalog` có thêm đường dẫn, điểm gọi và dấu kiểm. Phân tích mã tĩnh có thể bỏ sót cách gọi gián tiếp. Demo là bằng chứng lịch sử của một cảnh với engine trùng khớp. Không khẳng định bản compiler hiện tại đã tạo demo đó. Không có demo hợp lệ thì bỏ mức demo. Thiếu V thì hoãn đối chiếu.

`node tools/bridge.mjs gaps H3-E###` đọc bản thảo hiện hành qua preview. `node tools/bridge.mjs gaps <bridge.json> --report <compile_report.json>` đối chiếu gói đã khóa với mã H3 hiện tại và báo cáo có cùng tập và SHA-256 của gói. Có thể bỏ `--report` để chỉ đối chiếu danh mục. Lệnh chỉ đọc. `changes` so ID, nguồn trực tiếp, hướng dẫn, điểm nối và demo. `compilerChanged` so riêng tệp compile-scene, không bao quát phụ thuộc gián tiếp. Gói cũ thiếu dấu kiểm có `incompleteBaseline` và có thể có `compilerChanged: null`. Vẫn đọc envelope phiên bản 2. Xuất lại khi nguồn thay đổi có thể sinh gói mới, giữ nguyên gói cũ.

`requests` phân biệt `origin` từ kịch bản và compiler, giữ mức ưu tiên, Part, cảnh, dòng nếu có và ý đồ. `features[].line` tùy chọn phải thuộc cảnh. Mức `current` không đóng yêu cầu, kể cả với thao tác đã đo ở demo khác. `coverage.missing` và `coverage.kept` chỉ ra cảnh chưa chạy hoặc được giữ nguyên. Không suy ra cảnh đạt từ danh sách trống. Xử lý cách dựng trước. Chuyển lại S3 nếu phải đổi nội dung đã duyệt. Không tự động sửa, nhập nguồn hoặc dựng lại.

## Kiểm tra không gian

`fit` dùng [yêu cầu địa điểm](h3-venue-requirements.md), so sánh mặt bằng, diễn tập và kiểm tra lịch sử. `--candidates` nhận mảng hoặc kết quả variants chứa `candidates`. Có thể so sánh ứng viên chỉ có plan. Chỉ diễn tập ứng viên có cả blockout và geometry. `--rehearsal` nhận tùy chọn theo cảnh của công cụ rehearsal. Đối chiếu từng site, timeline và proof, kể cả khi phương án khác đã qua. Tuyến đường dùng atlas-route giữa các điểm liên tiếp đã biết. Khoảng cách giả định hoặc không tìm được đường cần rà.

Khi có registry cục bộ được cấp riêng, `--bindings` dùng loadVisit chỉ đọc. Dữ liệu dùng đối chiếu là chính đầu vào fit hoặc `venueInput` trong kết quả phân tích. Sai mã tập, nội dung, phiên bản hoặc hình học thì không nhận bằng chứng. Một variant diễn tập đạt chưa phải binding. S5 không sửa Atlas, không nhận công trình và không thay kế hoạch phim trường.

## Liên tục và yêu cầu

Ghi chú gắn với SHA-256 bản thảo. Mỗi sự kiện có dòng chứng minh, domain, subject, field, value và tùy chọn before. Dùng chuỗi có nghĩa, mã chủ thể ổn định trong series. Bảy domain gồm `character`, `knowledge`, `relationship`, `prop`, `building`, `vehicle`, `world`. Ví dụ, `before: "unknown"` chỉ khớp khi có giá trị đó trong sổ. Thiếu dữ kiện không đồng nghĩa nhân vật chưa biết. Lưu sự kiện đầu tiên có chứng cứ, kiểm tra điều kiện trước ở lần thay đổi sau. Mâu thuẫn được giữ trong conflicts và không thay thế trạng thái cũ.

Máy lấy trạng thái có căn cứ từ ngày, CAST, cách nói, loadout có mã prop, khu vực, cửa và fortify. Agent rà nghĩa lời thoại, kiến thức, sức khỏe, quan hệ và nhận dạng cùng một người, xe hay vật qua nhiều cảnh. `continuity.parts` giữ đầu mỗi Part. Tập sau chỉ nhận trạng thái cuối từ gói khóa đúng series, prev và thứ tự, không còn xung đột. Yêu cầu ghi rõ cảnh hoặc dòng khi có, ưu tiên story, production, optional. Kiểm tra cả các cảnh báo, nhu cầu frontmatter và khoảng trống compiler. Không có bộ suy luận hiểu hết văn xuôi.

## Nhập tại V

Sau khi được phép sản xuất, thực hiện [kiểm tra hồ sơ](../agent-system/domains/h3-production.md) với đúng bản nhận từ Drive. Khi có gói S5, dùng hai tệp cùng nguồn với lệnh sau.

```text
node pipeline/ingest.mjs --file <ID>_script_final.md --bridge <bridge.json> --folder <folder>
```

Envelope `sbp.h3-bridge/2` giữ mã SHA-256 của JSON data. Ingest kiểm tra dấu kiểm, bản khóa, mã tập và sơ đồ cảnh trước khi tạo thư mục tập hoặc cập nhật usage. Dấu kiểm phát hiện sai phiên bản, không xác thực người phê duyệt. Đối chiếu hồ sơ A5 và quyết định gốc riêng. Nếu thiếu tệp kèm trong một gói đã biết, lấy lại đúng phiên bản. Luồng cũ không có gói vẫn dùng ingest thông thường.

Tiếp tục voice → compile → build → snapshot → render theo quy trình H3. Compiler nhận `episode.json.bridge`, đưa chỉ dẫn và biến động vào `scene.json.storyBrief` ở cảnh tạo mới, giữ nguyên cảnh làm tay. Đọc `compile_report.json → bridge.requests` để xem cả yêu cầu chưa kiểm chứng và gaps thật. Chỉ dẫn là dữ liệu cho đạo diễn, chưa tự điều khiển máy quay hoặc thay đổi hình học, vật lý và diễn xuất. Giữ cổng voice-first. Không dùng thời gian ước tính cho tập thật.
