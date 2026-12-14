# Greywater · Nút giao khác mức

## W38 · Kế hoạch khảo sát

Đọc các tim đường chính đã dựng và địa hình V3. Tìm giao điểm thực, ghi tên tuyến, phương vị, độ cao, khoảng cách tới vùng được bảo vệ. Loại giao điểm ngập nước, trùng vị trí hoặc nằm trong lô đã khóa. Chọn 6/3/3/2/1/1 cụm lần lượt cho BEL/SLT/IRV/KES/ALD/THW. Kiểm tra cụm đầu tiên trên Harbor Boulevard phía Bellhaven của Bay Bridge. Giữ nguyên V2 và góc quay cũ.

W38 đạt 3/3 kiểm tra. 16 nút thuộc 6 thành phố, cách nhau trên 1,3 km. Giao điểm Harbor × Marmore nằm trên tuyến kéo dài từ đầu cầu phía đông. Khảo sát mặt nước tại tâm và bốn hướng 160 m. Đây là vị trí dựng cảnh, không thay đổi phân lô V2.

## W39 · Kế hoạch hình học

Lấy hai trục theo góc giao, chuẩn hóa hướng và tạo đường Bézier theo mét. Nội suy cao độ theo quãng đường, kiểm tra độ dốc tối đa 6% trong H3, nối khớp hai đầu, từ chối đoạn suy biến và kiểm tra các giao cắt khác mức.

W39 đạt 3/3 bài kiểm tra. Nhánh thử đạt đỉnh 24 m, mỗi bước lấy mẫu không quá 6 m, trục thẳng cách nhau 8 m.

## W40 · Kế hoạch cầu cạn

Dựng dải mặt cắt liên tục theo pháp tuyến trung bình. Gom hình học theo vật liệu. Tạo kết cấu dưới mặt đường, dải phân làn, lan can, đèn và khe co giãn. Loại trụ chồng đường bằng khoảng cách tới các tim tuyến khác. Kiểm tra hướng mặt, biên hữu hạn và khoảng trống dưới cầu.

W40 đạt 2/2 bài kiểm tra. Đã xác nhận hướng mặt đường, cạnh nối, trụ tránh trục cắt ngang và dữ liệu hình học hữu hạn.

## W41 · Kế hoạch hầm chui

Đọc quy ước cửa hầm H3, tái sử dụng bộ dựng hiện tại cho hầm ngắn và đường trũng có đoạn che. Kiểm tra hai cửa, độ dốc, sàn, trần và mặt đất phía trên.

W41 đạt 3/3. Mỗi cấu hình có hai cửa và 243 mẫu mặt đường. Độ dốc đường dẫn dưới 4%, phần mái ở giữa vẫn có mặt đất.

## W42 · Kế hoạch Bellhaven Grand

Tạo layout mới ở Harbor × Marmore. Dùng lớp phố hiện có ngoài hành lang công trình, san nền giới hạn, kết nối hai trục cầu bằng nhánh cong, thêm hầm và đường mặt đất. Gắn bộ dựng vào H3 theo dữ liệu tùy chọn. Dựng tệp cảnh, mở H3 và kiểm tra các góc cao, thấp và cửa hầm.

W42 đạt 2/2. Kiểm tra ba ảnh từ H3 và phát hiện lưới nền che cửa hầm. Sau khi sửa, cả hai làn đều thông ở 1,3 m và 4 m trên toàn tuyến thử. Ảnh ở channel/atlas/build/draft/junctions/review_*.png.

## W43 · Kế hoạch định tuyến

Tạo tuyến cục bộ với mã đường và cao độ riêng. Dùng vị trí theo quãng đường, chuyển làn qua khoảng mở và giữ nguyên cao độ ở giao chéo. Đồng bộ xe, mặt đường, tường chắn và lan can. Thử hành trình hợp lệ, sai nhánh, đóng tuyến và chạy lại theo thời gian.

W43 đạt 7/7 phép thử tích hợp từ W40, W42, W43. Mỗi 2 m trên hai tuyến chuyển hướng đều còn trên mặt đường và tránh rào. H3 chạy xe theo thời gian, hỗ trợ tua lại. Dùng city.surfaceAt(x,z,yHint), city.blocked(x,z,pad,y) và city.junction.trips. Định tuyến này dành cho cảnh cục bộ. Hành trình liên vùng cũ vẫn giữ nguyên.

## W44 · Kế hoạch mở rộng

Tạo 15 cảnh còn lại từ danh mục W38. Dựng cầu thấp, cầu cạn, nhánh cong, vòng rẽ, cửa ngõ một vòng và hai loại hầm. Kiểm tra độ dốc, mặt đường, vị trí, tệp nhị phân và khả năng tải cả 16 khu. Xuất bảng kiểm riêng trong build/draft để giữ hợp đồng 21 cảnh trước đó.

W44 đạt 17/17 và 4/4 hầm thông hai làn ở hai chiều cao thử nghiệm. Hai nút vòng đối xứng ban đầu giao nhau ở cùng cao độ. Bản dựng cuối dùng một vòng 270° và một nhánh cong trực tiếp tại Southlink và Corbin. Khoảng cách theo chiều đứng giữa các tim cầu cắt nhau tối thiểu 7,08 m. Danh mục gồm 34 đoạn cầu và 4 hầm.

## W45 · Kế hoạch nghiệm thu

Tích hợp sơ tán, mất điện, nước ngập và bỏ hoang với H3. Mỗi trạng thái quy định tuyến đóng, xe chạy hoặc dừng, đèn và hiển thị nước. Tối ưu phần hình học lặp, đo cảnh bằng trình xem, chạy lại bản dựng chung, kiểm tra các tuyến cũ và giao bản xem kèm giới hạn.

W45 đã dựng lại 16 cảnh nút giao và giữ nguyên 21 cảnh trước đó. Bộ kiểm tra W19–W45 đạt 88/88. Cảnh Grand có 128 trụ, 101.492 tam giác phần cầu và 88 xe lưu thông. Khi sơ tán, 283 xe chạy chậm trên các trục chính. Khi bỏ hoang, 128 xe đứng yên có vật cản riêng. Xe dùng chung năm mẫu lưới qua InstancedMesh.

## Xem trong H3

Mở `Mo The Gioi.bat` khi trình xem chưa chạy. Các liên kết dưới đây dùng máy chủ cục bộ cổng 4324. Chọn **Trạng thái nút giao** để đổi cảnh, giữ máy quay, giờ và thời tiết. Hầm ngập có rào chắn ở hai đầu. Đường đóng hiện màu đỏ trên bản đồ nhỏ. Trong **Lớp hiển thị** có thể ẩn riêng xe, cầu và hầm.

| Cảnh | Giao điểm | Kiểu | Tọa độ Atlas (km) |
|---|---|---|---|
| [BEL_grand_w42](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_grand&hour=16) | Harbor Boulevard × Marmore Avenue | Cầu nhiều tầng và hầm | 115.663, 92.933 |
| [BEL_centralcut_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_centralcut&hour=16) | Harbor Boulevard × Vance Avenue | Hầm chui | 119.177, 92.856 |
| [BEL_southlink_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_southlink&hour=16) | Bay Expressway × Southern Expressway | Vòng 270° và nhánh trực tiếp | 125.322, 98.591 |
| [BEL_airgate_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_airgate&hour=16) | Bay Expressway × Langfield Boulevard | Cửa ngõ một vòng | 131.117, 101.105 |
| [BEL_midtown_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_midtown&hour=16) | Bay Expressway × Stanmore Avenue | Cầu cạn | 124.430, 93.101 |
| [BEL_kingsgate_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_kingsgate&hour=16) | Southern Expressway × Kingsgate Boulevard | Nhánh cong trên cao | 121.163, 101.735 |
| [SLT_portlink_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_portlink&hour=16) | Bay Bridge Road × Calstead Avenue | Cửa ngõ một vòng | 97.330, 92.084 |
| [SLT_coastlink_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_coastlink&hour=16) | Coast Road × Carridge Avenue | Nhánh cong trên cao | 93.002, 90.350 |
| [SLT_pemstead_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_pemstead&hour=16) | Greywater Highway × Pemstead Avenue | Hầm chui | 94.281, 88.328 |
| [IRV_millgate_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=IRV_millgate&hour=16) | Greywater Highway × Pemgate Boulevard | Cầu cạn | 78.544, 65.088 |
| [IRV_belfield_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=IRV_belfield&hour=16) | Bay Expressway × Belfield Avenue | Nhánh cong trên cao | 79.700, 57.349 |
| [IRV_corbin_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=IRV_corbin&hour=16) | Greywater Highway × Corbin Avenue | Vòng 270° và nhánh trực tiếp | 65.634, 53.782 |
| [KES_baylink_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=KES_baylink&hour=16) | Bay Expressway × Linden Avenue | Nhánh cong trên cao | 120.007, 78.451 |
| [KES_belgate_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=KES_belgate&hour=16) | Bayshore Road × Belgate Boulevard | Cầu cạn | 127.000, 79.480 |
| [ALD_walfield_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=ALD_walfield&hour=16) | Greywater Highway × Walfield Avenue | Đường trũng có mái ngắn | 38.621, 24.655 |
| [THW_fairfield_w44](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=THW_fairfield&hour=16) | Thornwood Highway × Fairfield Avenue | Cầu thấp | 144.333, 91.945 |

Các góc ở Bellhaven Grand gồm [toàn cảnh](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_grand&hour=16), [gầm cầu](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_grand&cam=-76,25,31,0,34,-10&hour=15), [sơ tán](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_grand&cam=-206,46,-66,-104,41,-26&hour=15&junction=evacuation), [ngập hầm](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_grand&cam=-182,23,56,-86,16,54&hour=14&junction=flood), [mất điện](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_grand&hour=21&junction=blackout) và [bỏ hoang](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_grand&hour=16&junction=abandoned).

## Tích hợp và giới hạn

- Mỗi cảnh là một ô dựng riêng 1,8 × 1,8 km tại giao điểm trên bản đồ. Hai trục được nắn theo tiếp tuyến địa phương. Các đoạn trong ô và lối nhập làn phục vụ quay phim. Chưa ghép liền mạch vào mọi phố hoặc hành trình liên vùng. Bản nháp V3 giữ riêng danh mục [junctions.json](../channel/atlas/build/draft/junctions.json). V2 và tham chiếu phim cũ giữ nguyên.
- Với cảnh phim, dùng `world.city.disaster.junction` nhận `normal`, `evacuation`, `blackout`, `flood` hoặc `abandoned`. Trình xem đặt ngày 24 cho cảnh bỏ hoang. Ngập là mặt nước tĩnh cao 3,2 m trên sàn hầm, có hiệu lực với bốn cảnh có hầm. Chưa mô phỏng dòng chảy hay thay đổi mực nước theo thời gian.
- Xe nền chạy theo thời gian trên các tuyến được dựng, có thể tua lại. Nhánh rẽ dùng làn ngoài, xe đi thẳng dùng làn trong. Các tuyến chỉ chuyển tầng qua nhánh khai báo. Đây là xe nền theo quỹ đạo, chưa có mô phỏng tương tác từng xe, lịch đèn tín hiệu hay phản ứng trước va chạm động. Trụ, lan can, rào và xe bỏ hoang dùng vật cản có cao độ.
- Đã kiểm tra toàn bộ dữ liệu và bộ dựng nút giao ở 16 cảnh, thử lưới 3D của 4 hầm, xem trực tiếp Grand và Southlink trong Chrome. Số đo một góc toàn cảnh Grand lúc 16 giờ, Chrome headless với canvas 1920 × 1080, trung vị 25,4 ms mỗi khung và p90 29 ms. Mốc chuyển chi tiết tòa nhà 125 và 390 m chỉ dùng trong trình xem các nút giao. Kết quả thay đổi theo máy, góc nhìn, thời tiết và tải hệ thống.

## Dựng và kiểm tra

Dùng lệnh dựng chung để cập nhật toàn bộ Atlas. Tệp ảnh thử và thời gian dựng từ world-shot nằm trong thư mục build cục bộ.

```powershell
node pipeline/atlas/downtown-build.mjs
node --test --test-concurrency=1 "pipeline/atlas/w{19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45}/*.test.mjs"
node pipeline/atlas/world-shot.mjs --port 4324 --layout BEL_grand --shots pipeline/atlas/w42/shots.json --out channel/atlas/build/draft/junctions --tag review
```
