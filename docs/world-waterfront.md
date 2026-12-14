# Greywater · Cầu và bờ nước

Chủ trì Codex · codex/waterfront-h3. Số W38–W47 trong tài liệu này dành cho waterfront, độc lập với đợt nút giao khác mức. Giữ nguyên định danh lịch sử và V2.

## W38 · Kế hoạch

Quét danh mục V3, lấy mẫu theo tim đường, ghi điểm đầu cuối trên nước, khảo sát chiều rộng gốc bến theo địa hình. Dùng H3 để đo cao độ và vật cản đường dẫn. Đối chiếu Kestrel, Bellhaven và Thornwood, kiểm tra đầu vào lỗi và tính lặp lại. Lỗi nền được ghi nhận để xử lý ở bước kế tiếp.

W38 đạt 2/2 kiểm thử và 21/21 cảnh. Phát hiện 21 đoạn qua nước, 11 đầu trên nước gồm một điểm nối có khai báo. Bảy gốc bến Kestrel cách bờ, 14 gốc ở BEL và THW tiếp đất. Tái hiện lan can S1807 và bước cao độ 29,5 cm. Lệnh chạy `node pipeline/atlas/waterfront/audit.mjs`.

## W39 · Kế hoạch

So sánh đầu đường ướt với tim gốc và biên cảnh. Nối hai nhánh Kestrel vào phố trên đất, khử bước nhảy ở nền kè, lọc va chạm trụ theo độ cao. Dùng layout kế thừa có mã riêng để bảo toàn nguồn. Kiểm tra tuyến H3, giới hạn dốc 6%, khe 2 cm, ảnh thực tế và đường lịch sử.

W39 đạt 2/2 kiểm thử. 1.086 mẫu tim Narrows, dốc lớn nhất 4,96%, chênh hai bên điểm nối 0,55 mm, không còn vật cản trên tim. Hai nhánh chuyển về phố bờ. Năm đầu đường Ironvale nối theo tim nguồn tới đất, ba nhánh có đầu gốc ở dưới sông lùi lên đất. Ảnh H3 xác nhận đã mất hai đoạn cầu cụt. Phát hiện công trình phụ W5 chìm sát bờ sau khi bỏ đường nhánh, cần xử lý khi nối bến.

## W40 · Kế hoạch

Đo 41 đường trên mỗi gốc bến, mở rộng sàn với phần chồng lên đất và xử lý gờ kè ở miệng bến. Kiểm tra riêng cao độ mặt dưới cầu, vật cản trên đường đi, lô ven nước và đối chiếu đủ 21 bến trên ba cảnh.

W40 đạt 4/4 kiểm thử. Tất cả 21 bến đã tiếp đất, đo ba tuyến mỗi bến với bước 0,5 m. Bảy lối Kestrel không gặp vật cản dọc tim trong 240 m đầu, kể cả dưới cầu. Mặt sàn đi bộ có xét cao độ trước đó. Giữ chỉ số W5, bỏ hiển thị vật thể chìm của lô phụ và xe trên hai đoạn đã rút.

## W41 · Kế hoạch

Khảo sát hai đầu cầu Dam Road và đường dẫn Narrows. Bám trục mố thật để dựng lối bảo trì, bó vỉa, rãnh thu nước, chiếu sáng và hộ lan. Giữ hành lang xuyên gầm nơi đủ cao, đi vòng khi vướng trụ. Kiểm tra vật cản và hình ảnh H3.

W41 đạt 2/2 kiểm thử. Ảnh Dam Road và Narrows xác nhận có dải bảo trì, rãnh, đèn và tuyến gầm cầu dài 94 m. Tại Kestrel đã đo khoảng trống và kiểm tra tim lối đi. Không tạo lối gầm ở nơi có mố đặc.

## W42 · Kế hoạch

Dùng ranh nước thực theo từng cảnh. Phân loại sông, hồ, đầm lầy, bờ cát và đá, giữ khoảng cách với đường và bến. Tạo dải chuyển tiếp và cụm vật liệu theo vị trí. Dựng một cảnh bờ tự nhiên đúng mép biển, đo vị trí và xem ảnh.

W42 đạt 5/5. Dựng SLT_sandwick_w42 tại (57, 108.25) km với 241 điểm bờ, đường ven biển và lối xuống cát. Kiểm tra Wren và Sandwick trong H3. Sửa mảng cát răng cưa bằng mặt cắt dốc dần qua đường nước. Bờ biển giữ trục thẳng của Atlas.

## W43 · Kế hoạch

Tạo bộ hình học hàng hải tái sử dụng theo trục và cao độ bến thật. Thử ở Kestrel, giữ khoảng trống trụ cầu, nước và đường đi. Dựng kiểm thử hình học hữu hạn, có va chạm tại thiết bị cố định và xem ảnh ngang tầm bến.

W43 đạt 2/2. Sáu tàu dịch vụ trên nước, không đặt tàu vào bến xuyên gầm. Kiểm tra hướng mặt thân tàu ở cả bốn đoạn, va chạm thiết bị và ảnh cận. Cầu dẫn lên tàu là đạo cụ hình học, chưa có điều khiển tàu.

## W44 · Kế hoạch

Tìm đoạn bờ gần khu kho Saltmere trên bản đồ, giữ khu SLT_port hiện hữu. Dựng một cảnh mới có đường từ cổng qua bãi chờ, kho và bãi container tới bờ. Đặt tàu hàng, cẩu và đường đi bộ riêng. Đo tuyến xe và kiểm tra bờ, hình ảnh cùng va chạm.

W44 đạt kiểm thử tích hợp và ba góc ảnh H3. SLT_freight_w44 dùng bến PRT:1374, có ba cẩu, ba kho, tàu hàng và tuyến nối Marford. Kiểm tra tuyến xe với bán kính 1,6 m và chiều cao 4,2 m, thêm lối bộ hành riêng. Dùng 32 đoạn để khép kín vòng quay xe. Đây là kiểm tra khoảng trống hình học, chưa mô phỏng động học xe đầu kéo.

## W45 · Kế hoạch

Đo chiều dài, chiều rộng thực của bảy bến Old Harbor. Tách khu chờ phà, bến cá, marina, dịch vụ, dạo bộ và bến cũ. Chừa hành lang xuyên bến, phân biệt vùng trên nước và đất. Kiểm tra từng trục và ảnh toàn cảnh, góc gần.

W45 đạt kiểm thử trên cả bảy trục bến và các tâm tàu. Đã xem toàn cảnh Old Harbor, phà và marina. Vùng giữa được để trống cho di chuyển. Tại thời điểm kiểm tra, checkout chính đã bổ sung một bộ maritime riêng có tuyến tàu chạy, cần đối chiếu khi tích hợp để tránh đặt hai lớp tàu cùng vị trí.

## W46 · Kế hoạch

Thêm vệt ẩm, gỉ mép kè, dấu lốp và bề mặt phản ứng với thời tiết H3. Đồng bộ triều ở nơi phù hợp với cao độ đất và mặt nước. Xác nhận trạng thái lặp lại và so sánh ảnh cùng góc khi khô, mưa. Bảo toàn giao thông ngoài khơi của maritime khi tích hợp.

W46 đạt 2/2 và cặp ảnh trời quang, mưa cùng góc phà. Triều minh họa tại Sandwick có biên độ 0,24 m và chu kỳ 12,42 giờ theo timeline, có thể tua lại. Chưa áp dụng dao động này cho các cảng, hồ hoặc sông. Lớp bến biên soạn riêng ở BEL và KES giữ tàu chạy ngoài khơi và thay thế tàu đỗ tự động tại chính các bến đó để không trùng vị trí. Mã layout cũ vẫn dùng maritime nguyên bản.

## W47 · Kế hoạch

Đối chiếu các thay đổi trên main, tích hợp sau build V3 và maritime, tái tạo 11 cảnh, kiểm tra kết quả lặp lại và danh mục cũ. Kiểm tra tuyến, ảnh H3, hiệu năng, hồi quy giao thông, ghi đường dẫn và giới hạn. Chỉ chuyển phần thay đổi của waterfront.

## W47 · Kết quả tích hợp

Bản nháp H3 đã dựng đủ 11 cảnh, trong đó có 9 phiên bản W47 kế thừa, Sandwick W42 và cảng hàng Saltmere W44. Trình xem đánh dấu cả 11 là phiên bản mới nhất trong từng nhóm. Sau lần dựng lại độc lập, SHA-256 của danh mục và từng tệp đều khớp. Danh mục V3 gốc vẫn giữ 21 cảnh. Báo cáo sau tích hợp thay 9 phiên bản và thêm 2 cảnh, tổng cộng 23 cảnh.

| Chỉ số | Trước | Sau |
| --- | ---: | ---: |
| Đầu đường trên nước thiếu điểm nối đã khai báo | 10 | 0 |
| Gốc bến cách đất trên ít nhất một trong 41 đường đo | 7/21 | 0/25 |
| Dốc lớn nhất theo mẫu tim đường Narrows | 29,56% | 4,96% |

Đã quét 946 tuyến trong 23 cảnh. Điểm cuối trên nước duy nhất là mối nối KES-S0 tại (200, 856). Trong 1.086 mẫu dọc đường dẫn này không còn điểm thiếu mặt đỡ hoặc vướng vật cản. Độ chênh giữa hai mẫu cách mối nối 1 cm về mỗi phía là 0,55 mm.

Khi kiểm tra Dam Road, phát hiện đường cũ và đạo cụ lấn mặt cầu, cao độ ở chân dốc lệch tới 0,64 m. Đã căn theo trục cầu, dùng cao độ của mô hình cầu, loại đạo cụ cũ và làm êm phần chân dốc. Với từng đầu Dam Road và đoạn dẫn Kestrel trong vùng chi tiết, đã đo dọc năm tuyến cách tim −4,5, −1,5, 0, 1,5 và 4,5 m. Các tuyến đều không gặp vật cản, độ dốc tối đa trong ngưỡng 6% và chênh tại chân dốc dưới 2 cm. Đây là ngưỡng kiểm tra di chuyển trong H3.

### Kiểm tra bản chạy tại cổng 4324

| Góc mở trực tiếp trong H3 | Trung vị (ms) | P90 (ms) |
| --- | ---: | ---: |
| [Kestrel · Lối đi dưới cầu](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=KES_narrows_w47&exact=1&mode=fly&cam=-12.8,3.6,457,-16,3.2,395&hour=11&weather=clear&live=0) | 23,0 | 24,5 |
| [Aldercrest · Đầu cầu Dam Road](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=ALD_river_w47&exact=1&mode=fly&cam=85,135,349,31,109,412&hour=11&weather=clear&live=0) | 8,9 | 9,6 |
| [Saltmere · Cảng hàng](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_freight_w44&exact=1&mode=fly&cam=-129,139,484,220,9,301&hour=11&weather=clear&live=0) | 6,7 | 7,3 |
| [Bellhaven · Bến phà Old Harbor](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_oldharbor_w47&exact=1&mode=fly&cam=-857,17,-126,-902,5,-71&hour=11&weather=clear&live=0) | 3,8 | 4,6 |
| [Sandwick · Bãi biển](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_sandwick_w42&exact=1&mode=fly&cam=-288,43,107,-118,0,22&hour=11&weather=clear&live=0) | 1,6 | 1,9 |

Cả năm góc nạp đúng phiên bản, không báo thiếu mô hình hoặc lỗi WebGL. Đo khung hình tĩnh 1280 × 720 trên máy kiểm thử bằng quy trình world-shot, có gl.finish, khởi động 12 khung, chọn lượt có trung vị thấp hơn trong hai lượt 40 khung. Số liệu không đại diện cho tốc độ khi di chuyển qua nhiều vùng.

### Lệnh xác minh

```powershell
node pipeline/atlas/downtown-build.mjs
node pipeline/atlas/waterfront/audit.mjs --baseline
node pipeline/atlas/waterfront/audit.mjs
node pipeline/atlas/waterfront/build.mjs
node pipeline/atlas/bridge-check.mjs --stress=60
node --test --test-concurrency=2 "pipeline/atlas/waterfront/*.test.mjs" "pipeline/atlas/maritime/*.test.mjs" "pipeline/atlas/w35/*.test.mjs" "pipeline/atlas/w36/*.test.mjs" "pipeline/atlas/w37/*.test.mjs" "pipeline/atlas/w17/*.test.mjs" "pipeline/atlas/w18/*.test.mjs" "pipeline/atlas/w4{2,3,4,5}/*.test.mjs"
npm exec --offline --yes --package=prettier -- prettier --check --single-quote --print-width 115 "pipeline/atlas/waterfront/*.mjs" "channel/h3/engine/waterfront/*.js"
```

Đạt 125/125 kiểm thử. Bộ kiểm tra cầu đạt 237 trường hợp và hai cầu lắp ghép có tên. Prettier và git diff --check trên các tệp tích hợp đều đạt. Báo cáo sinh trong `channel/atlas/build/draft/` gồm `waterfront.json`, `waterfront-baseline.json` và `waterfront-audit.json`.

### Giới hạn khi chọn cảnh quay

- Có thể dùng các tuyến và góc máy đã đo để dựng thử. Chưa đo mọi vỉa hè hoặc mọi làn trên toàn Atlas.
- Gầm cầu Kestrel và hai bờ Dam Road còn mảng nền rộng, ít chi tiết khi quay cận. Bờ cát Sandwick vẫn theo đường thẳng của Atlas. Wren bổ sung chi tiết bờ hồ, chưa dựng thêm kênh nối cửa xả.
- Mực triều minh họa chỉ áp dụng tại Sandwick. Tàu neo cùng cầu dẫn là đạo cụ. Kiểm tra xe tại cảng xác nhận khoảng trống hình học, chưa kiểm tra quỹ đạo rơ-moóc.
