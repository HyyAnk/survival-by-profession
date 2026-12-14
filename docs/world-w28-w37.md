# Greywater · Nông thôn và địa hình

Bản nháp tiếp nối [W19–W27](world-w19-w27.md). Giữ mã cảnh, gốc tọa độ và địa danh cũ để các góc máy đã lưu mở đúng vị trí.

## W28–W30 · Đất và rừng

- W28 thay vùng cấm cây hình chữ nhật của cảnh nông thôn bằng kiểm tra theo đường, lô, ruộng, dải đất, công trình và nước. Bảng ô 64 m giới hạn số phép thử mỗi vị trí. Cảnh đô thị giữ cách loại trừ cũ.
- W29 tính màu nền theo tọa độ Atlas cho lưới gần và cảnh xa, pha theo cao độ và sinh cảnh. Cỏ nền được thể hiện qua vật liệu.
- W30 bổ sung cụm cây và bụi có khoảng trống, dùng vị trí cố định theo seed. Các ô gần tâm rộng 380 m. Bụi ngừng hiển thị từ khoảng 570 m, cây chuyển sang tán đơn giản từ khoảng 940 m tính theo tâm ô. Trong khung ban đầu trước khi bổ sung nhà và đường, Corrin có 24.710 cây và bụi, Westvale có 9.330. Đây là số vị trí đã lưu, không phải số cây thấy trong mỗi khung hình.

## W31 · Đầu đường

Mỗi đầu đường trong năm cảnh được phân loại theo giao điểm thực trên đoạn thẳng, ranh giới cảnh và đích đến. Hai bãi quay xe ở Corrin và Wren có lề sỏi, đèn và hàng rào. Miller Lane mở vào sân nông trại, chừa lối giữa hai đoạn rào. Đường xuyên vùng có dải chuyển tiếp qua biên. Rãnh cỏ dọc lề là dải vật liệu, không mô phỏng dòng chảy.

## W32 · Mạng dân cư

Trường settlements của atlas-v3.draft.json lưu 23 nút tiếp cận gồm thị trấn, làng và xóm. Mỗi nút có tuyến đường, vai trò và đô thị cung ứng. Dùng mã V-westvale hoặc V-corrin với atlas-route.mjs và --mode car. Thử nghiệm kiểm tra đất khô tại tâm cùng bốn điểm cách 160 m, khoảng cách từ nút tới mạng xe và hành trình về đô thị. Nút quy hoạch chưa tương đương với một cảnh chi tiết.

## W33 · Westvale

Westvale Green, Brook End và Orchard Row dùng bảy đường trong cùng cảnh. Có 82 công trình và 25 thửa canh tác kể cả vườn cây. Trục Miller Lane nối kho, hợp tác xã và khu ở. Mã BEL_westvale_w24 và điểm cuối P15 được giữ để mở lại góc cũ.

## W34 · Corrin

26 công trình trên hai tầng dốc, điểm dừng xe, nhà thờ, sân ngắm cảnh và dải thông chắn gió. Lối đi nối hai vỉa hè theo phía đông. Kiểm tra chiều cao mặt H3 và vật cản dọc tim lối đi với khoảng lấy mẫu không quá 1 m.

## W35 · Wren và Kestrel

Wren có cụm cửa xả, tường, đường kỹ thuật, dải đá và lau ven hồ. Máng xả là hình học minh họa. Hai trạng thái Kestrel dùng cùng tuyến đê và mép rạch, có vùng nước dâng riêng ở cảnh ngập. Nước nông dùng màu và độ sâu riêng. Không mô phỏng dòng chảy hay thay đổi mực nước theo thời gian.

## W36 · Cảnh liên vùng

Cả 21 cảnh dùng cùng trục đường vùng và vị trí dân cư. R1, R9, R20 và nhánh Wren có mặt đường tiếp qua mép cảnh. Với Kestrel, đường vòng ngoài chỉ phục vụ góc nhìn từ đê. Chưa xác nhận đường ô tô từ khu trú ngập lên mạng quốc lộ. Hai cảnh SLT_cliffhaven_w36 và IRV_eastbridge_w36 có 20 công trình mỗi cảnh. Có thể nhìn về Sandwick từ phía đông Cliffhaven.

Bốn nút Corrin, Westvale, Cliffhaven và Eastbridge có cảnh chi tiết. Các nút còn lại dùng cụm mái, nhà và phố đơn giản để quay cảnh xa. Chưa có chuyển cảnh liền mạch giữa tất cả khu vực. Hình học đường ngoài phạm vi cảnh không dùng làm dữ liệu dẫn đường. Bộ dựng bỏ qua mặt nước và vùng đô thị để tránh đè lên cầu và mạng phố riêng. Những nơi chưa có mô hình cầu vẫn cần kiểm tra riêng trước khi quay dọc tuyến.

## W37 · Nghiệm thu bản nháp

Dữ liệu ở [review.json](../channel/atlas/build/draft/review.json) có mã băm, số công trình và trường survey cho mỗi cảnh. Lần dựng lại từ W5 xác nhận 42 đầu vào và 109 ánh xạ địa điểm, giữ nguyên kết quả cả 21 cảnh. 49 bài kiểm tra từ W19 đến W37 đạt. V2 giữ nguyên, V3 vẫn là bản nháp.

| Cảnh nông thôn | Mã mở trong H3 | Công trình | Cây và bụi trong khung |
|---|---|---:|---:|
| Corrin | ALD_corrin_w23 | 26 | 24.613 |
| Westvale | BEL_westvale_w24 | 82 | 9.133 |
| Wren | ALD_wren_w23 | 2 | 2.175 |
| Kestrel mùa khô | KES_flats_w23 | 12 | 2.090 |
| Kestrel ngập | KES_flood_w23 | 12 | 1.984 |
| Cliffhaven | SLT_cliffhaven_w36 | 20 | 3.546 |
| Eastbridge | IRV_eastbridge_w36 | 20 | 3.887 |

Số cây và bụi lấy từ tệp địa hình trong ranh giới từng cảnh, không cộng cây trang trí ở sân. Hai trạng thái Kestrel dùng chung địa điểm. Cây xa hơn 2,3 km tính theo hai trục từ tâm cảnh dùng hình học đơn giản và chia sẻ giữa các ô. Các công trình hậu cảnh không có nội thất hay lối vào nhân vật.

### Dựng và kiểm tra

```powershell
node pipeline/atlas/downtown-build.mjs
node --test --test-concurrency=1 "pipeline/atlas/w{19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37}/*.test.mjs"
node pipeline/atlas/atlas-route.mjs V-westvale P15 --mode car
```

Dùng `node pipeline/atlas/downtown-build.mjs` cho mọi thay đổi. Cảnh nông thôn được kiểm tra cùng toàn bộ danh mục.

### Đo hình ảnh và hiệu năng

Đã chụp 96 ảnh H3 ở 1.920 × 1.080 cho 21 cảnh, gồm 56 ảnh đô thị và 40 ảnh nông thôn. Các vị trí lấy mẫu đều trả về WebGL 0 và không báo thiếu mô hình. Phạm vi này không bao quát mọi đường hoặc mọi góc máy trong Atlas.

Lượt đo riêng thay duy nhất bộ dựng cây trước và sau W37 trong cùng bản đồ, Chrome headless, 11 giờ, trời quang, không có diễn viên. Bỏ 12 khung đầu, đo 44 khung tĩnh mỗi lượt với gl.finish, lấy trung vị của 3 lượt. P90 là phân vị 90 của thời gian mỗi khung, đơn vị ms.

| Cảnh | Triệu tam giác trước → sau | Trung vị trước → sau | P90 trước → sau |
|---|---:|---:|---:|
| Corrin | 12,16 → 10,24 | 9,2 → 8,6 | 10,6 → 9,8 |
| Westvale | 6,20 → 4,33 | 4,3 → 3,9 | 4,8 → 4,4 |
| Kestrel mùa khô | 14,41 → 5,59 | 7,9 → 4,4 | 8,6 → 5,1 |

Lượt đầu đo trong khi máy chạy việc khác cho kết quả chậm hơn sau tối ưu. Thời gian dao động theo tải máy, số tam giác giảm ổn định hơn. Không dùng số đo này để suy ra tốc độ khi di chuyển, khi mới mở cảnh hoặc khi có nhiều nhân vật.

### Đánh giá

Có thể dùng bản nháp để chọn bối cảnh và thử máy quay. Chưa nên chốt V3. Bãi công nghiệp ở Ironvale và Saltmere vẫn lộ mảng nền rộng. Các xóm xa có thiết kế đơn giản, cỏ sát mặt đất còn phụ thuộc vật liệu và các cụm nhà mới có nhịp lặp. Trước khi dùng cho một cảnh quay cận, cần duyệt lại tuyến nhân vật và điểm chuyển giữa các mức chi tiết.
