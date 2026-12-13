# W16 · Mạng đường Bellhaven

Ngày 13/12/2026 · [Lộ trình](world-roadmap.md) · [Phạm vi nhân rộng](world-v3-proposal.md)

## Xem trong H3

Mở `Mo The Gioi.bat` để dựng và đồng bộ cả hai khu. Các liên kết theo khu tự chọn bản mới nhất.

- [Langwick × Linden](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&cam=558,21.5,-391,525,23.5,-399&hour=11)
- [Góc phố Old Harbor](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_oldharbor&cam=-61,3.41,411,-35,5.41,393&hour=11)
- [Vỉa hè Brookford](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_oldharbor&cam=-513,3.89,-457,-485,4.29,-455&hour=11)
- [Giữa hai khu](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&cam=-5260,738,510,-5820,221,-98&hour=11)

Để đối chiếu, chọn `BEL_downtown_w15&exact=1` hoặc `BEL_oldharbor_w5&exact=1` trong tham số layout. Cảnh đã ghim phiên bản cũ giữ nguyên. Atlas V2 vẫn đóng băng.

## Phạm vi dựng

Bốn trục chính Langwick, Harbor, Linden và Brookford cùng mười tuyến kết nối và bảy trục khu vực tạo thành một mạng liên thông. Mỗi quận lấy đường arterial gần trọng tâm đa giác nhất. Old Harbor và Southport dùng chung Radley. Calgate nối ga với Midtown và Eastside, Glenwick nối Stadium District. Các đường còn lại giữ mặt cắt cũ.

Mỗi layout chứa cùng mạng đường trong hệ tọa độ riêng. Bên ngoài vùng đường chi tiết, H3 trải mặt đường và hai dải hè theo địa hình, bỏ qua nước và gom hình học thành ô 4 km. Bề rộng ở xa mang tính biểu diễn. Các đoạn phố nối từ đồ thị hành trình chỉ dùng cho cảnh xa. Video bay quay từ một layout, tới Old Harbor bằng lớp cảnh xa. Hai vùng chi tiết 1,6 × 1,1 km mở riêng, chưa có chuyển vùng chi tiết tự động trên toàn tuyến.

| Khu | Mặt tiền | Vật thể đường phố | Mặt cắt chọn lọc |
| --- | ---: | ---: | --- |
| Downtown | 173 | 711 | Giữ B2 với 6 làn Langwick, hè 7 và 5 m. Linden 4 làn, hè 6 m |
| Old Harbor | 258 | 935 | Brookford 4 làn, lòng đường 14 m, hai hè 5,5 m trên đoạn 134 m, chuyển tiếp 27 m mỗi đầu |

Brookford có dải đồ đạc 1,8 m, lối đi 2,7 m và dải sát nhà 1 m. Các cửa hàng Old Harbor dùng chân tường gạch, cây bạch dương và đèn phố. Downtown ưu tiên đá sáng và cây tán rộng. Chỉ chọn mặt tiền hướng ra đường có vị trí cửa thông thoáng. Dữ liệu lô, hình khối tạm, tên, vị trí nhà và thứ tự đối tượng được giữ nguyên so với bản nguồn của từng khu. Mỗi layout W16 dùng bản đồ ánh sáng RG 4096 × 3072, 2 điểm ảnh/m, 24 MiB. W15 giữ mật độ 4 điểm ảnh/m cho bốn vùng nhỏ.

## Kiểm chứng

Quy trình kiểm tra bảy hành trình trên mạng V2 và từ chối kết quả ước lượng đường thẳng. Bellhaven Tower đến bến phà dài 11,83 km. Ba chặng H3-E903 từ sở cảnh sát qua công viên và bến xe tới bến phà vẫn là 6,84 km, 11,77 km và 16,14 km. Ba tuyến còn lại nối tháp với ga, ga với đầu cầu Bay Bridge và tháp với bến xe.

`blocks.mjs --check` kiểm tra khối tạm trước khi H3 cắt theo đường. Old Harbor giữ tám công viên có độ phủ dưới 35% và cảnh báo tại BEL-OHB-1816 từ W5. H3 cắt khối tạm của bến phà thành hai phần, chừa đường và hè. Bài kiểm tra H3 kiểm đếm cả hai phần và dò lối ra của toàn bộ 431 cửa bằng va chạm thực. Hai khu không có cặp nhà chồng nhau hay khối nhà vượt lô.

```powershell
node pipeline/atlas/downtown-build.mjs
node pipeline/atlas/blocks.mjs BEL_downtown_w16 --check
node pipeline/atlas/blocks.mjs BEL_oldharbor_w16 --check
node --test --test-concurrency=1 pipeline/atlas/w16/bellhaven.test.mjs
```

Dựng cả hai khu trong thư mục tạm và kiểm tra lại dữ liệu nguồn trước khi xuất. Tệp layout xuất sau cảnh xa và bóng địa hình để trình xem tự nhận thay đổi. Trên máy làm việc, bản đồ, video 360 khung hình và ảnh đối chiếu nằm trong `scratchpad/w16-bellhaven`.
