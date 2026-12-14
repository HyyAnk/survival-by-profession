# Greywater · Cảng và giao thông thủy

Các mã W trong tài liệu này thuộc maritime, độc lập với nút giao. Không thay đổi V2.

## W38 · Kế hoạch
Khảo sát tọa độ bờ thật, giữ nguyên khu kho SLT_port. Cắt cảnh SLT_seaport tại [102.4,91.2] km, dùng đường, lô, địa hình và cầu cảng sẵn có. Chọn chức năng từng bến ở sáu thành phố, thêm hai bến sông. Kiểm tra trục luồng và hai biên trên địa hình, loại giao cắt với bến và cầu, kiểm tra bản dựng có thể tái tạo.

W38 đạt 7/7. SLT_seaport_w38 có 31 lô, 5 bến. Dựng lại không thay đổi dữ liệu. Bỏ bến 1290 tại đường dẫn Bay Bridge. Thornwood có bờ biển trong cảnh trung tâm, dùng bến nhỏ ở đó. Ironvale dùng Ash Creek tại trung tâm vì khu đúc không giáp nước.

## W39 · Kế hoạch
Dùng khung tọa độ riêng mỗi cầu cảng và vật liệu H3. Chia hai bên đường xe thành bãi hàng, rào/cổng và cẩu theo vai trò bến. Làm rõ thùng hàng ở khu kho cũ. Kiểm tra hình học, hành lang, số lượng, ảnh H3.

W39 đạt kiểm tra hành lang giữa rộng 11,6 m, hình học hữu hạn và ảnh H3 (w39_cargo). Các bãi cũ dùng màu vỏ và gân gần thay vì mái nhà.

## W40 · Kế hoạch
Tạo thư viện tàu nền H3 dùng chung, trục X hướng mũi, mực nước y=0. Dựng tiết diện thân tàu, bố trí thượng tầng theo công năng, dùng chung hình học cho tàu cùng loại. Kiểm tra kích thước, mớn nước và khả năng tạo đủ mẫu. Không thay thế phương tiện có thể điều khiển trong City Kit.

W40 đạt 17/17 kiểm tra hình học cho 16 loại và đầu vào lạ. Tàu nền chỉ dùng cho ngoại cảnh, không có nội thất hay điểm điều khiển.

## W41 · Kế hoạch
Đặt tàu dọc hai mép theo công năng và kích thước bến. Dùng các tuyến đã duyệt để chọn vị trí ngoài khơi. Kiểm tra nước dưới thân, vùng đệm quanh bến, cầu và tàu khác. Dựng H3, duyệt góc bến hàng và bến khách.

W41 đạt 6/6 khu. Saltmere có 70 tàu tại bến và 10 tàu trên luồng trước khi chạy. Đã kiểm tra ảnh hàng hóa và hành khách. Giảm lặp du thuyền lớn sau duyệt ảnh.

## W42 · Kế hoạch
Dùng quỹ đạo kín hai chiều và hai cung quay đầu, tốc độ chung trên cùng luồng để không vượt nhau. Tính theo thời gian tuyệt đối của H3. Kiểm tra quỹ đạo đủ vòng, nước, cầu, bến, tàu khác, tua ngược và chuyển động neo. Thêm vệt bọt theo chiều chuyển động.

W42 đạt 6/6 khu ở 401 mốc mỗi vòng. Đã xem ảnh yacht và vệt nước. Vệt bọt mô phỏng, không phải mô phỏng thủy động lực học.

## W43 · Kế hoạch
Dùng độ tối và thời tiết từ sky, trạng thái mất điện và ngày từ disaster. Đèn bến, đèn mạn và cửa sổ thay đổi theo cảnh. Kiểm tra đêm, mưa, mất điện, ngừng hoạt động và tua thời gian.

W43 đạt 3/3 kiểm tra. Đã chụp lại cảnh mưa sau khi thêm đèn cẩu và đánh dấu mép bến. Từ ngày thảm họa thứ hai, tàu nền ngừng chạy, tàu tại bến còn lại và xuống màu theo mức lão hóa. Mất điện riêng lẻ không xóa tàu.

## W44 · Kế hoạch
Chia chi tiết nhỏ thành ô gần máy quay, giữ dáng cẩu và tàu lớn ở xa, kiểm tra chuyển ngưỡng và vật cản. Tích hợp các điểm gọi H3 với thay đổi nút giao song song. Chạy lại bản dựng chung, kiểm thử, chụp và đo trên viewer chính.

W44 đạt 55/55 phép thử gồm 46 kiểm tra hàng hải và 9 kiểm tra hồi quy chiếu sáng, nút giao. Đã xác minh viewer chính sau khi ghép lại hai điểm gọi cùng dùng city.js. Bổ sung mái đón, vạch đỗ và xe trung chuyển sau duyệt ảnh bến khách. Các ô chi tiết 100 m bật khi máy quay vào trong 195 m và tắt khi quá 225 m. Trên máy dựng, góc hàng hóa đo trung vị 37,2 ms/khung, còn góc hành khách sau bổ sung đo 25,5 ms/khung. Đây là hai góc cố định ở 1350 × 760, tải máy thay đổi giữa các lượt.

## Mở cảnh

- [Saltmere · Cảng hàng hóa](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_seaport&cam=650,73,-99,315,18,-315&hour=15)
- [Saltmere · Bến khách](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_seaport&cam=485,83,1030,233,14,1150&hour=10)
- [Saltmere · Đêm mưa](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_seaport&cam=560,65,-181,360,19,-334&hour=19.5&weather=rain)
- [Bellhaven · Old Harbor](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_oldharbor&cam=-1220,70,100,-905,8,-22&hour=14)

| Khu | Tàu neo | Tàu chạy |
| --- | ---: | ---: |
| SLT_seaport | 70 | 10 |
| BEL_oldharbor | 108 | 10 |
| KES_narrows | 62 | 8 |
| THW_downtown | 116 | 5 |
| ALD_river | 6 | 4 |
| IRV_downtown | 2 | 2 |

Đây là số tàu của từng cảnh khi hoạt động, không phải số tàu cùng hiển thị. Cảng Saltmere có 22 cẩu giàn và 12.384 thùng trên cầu cảng, chưa tính thùng trên tàu và các khối hàng trong lô. Các tàu nền không có va chạm động với phương tiện kịch bản. Trước khi quay cảnh cận, chọn tàu tương tác của City Kit và kiểm tra luồng tại thời điểm quay. Luồng khép kín dùng cho cảnh địa phương, không định tuyến liên thành phố.

## Kiểm tra lại

```powershell
node pipeline/atlas/downtown-build.mjs
node pipeline/atlas/maritime/seaport.mjs
node pipeline/atlas/blocks.mjs SLT_seaport_w38 --check
node --test --test-concurrency=1 "pipeline/atlas/maritime/*.test.mjs" pipeline/atlas/w15/finish.test.mjs "pipeline/atlas/w43/*.test.mjs"
```

