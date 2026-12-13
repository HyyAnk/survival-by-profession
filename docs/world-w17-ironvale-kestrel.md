# W17 · Ironvale và Kestrel

Ngày 13/12/2026 · [Lộ trình](world-roadmap.md) · [Bellhaven W16](world-w16-bellhaven.md)

## Phạm vi

`Mo The Gioi.bat` chạy một lần dựng cho cả sáu khu. Hai khu Bellhaven dùng W16. Bốn khu bên dưới dùng W17. Liên kết theo tên khu tự chọn phiên bản mới nhất. Để so sánh tại cùng góc máy, thêm `_w5` vào tên khu và đặt `exact=1`. Các cảnh ghim phiên bản cũ giữ nguyên.

| Khu | Mặt tiền | Vật thể đường phố | Điểm thay đổi |
| --- | ---: | ---: | --- |
| [Ironvale · Foundry](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=IRV_foundry&cam=407,66.31,312,451,61.31,332&hour=11) | 7 | 385 | Oakfield qua khu kho xưởng, dải lát vàng đất |
| [Ironvale · Station](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=IRV_station&cam=-2,52.10,-93,33,55.30,-73&hour=11) | 225 | 1.286 | Thornley × Walton, mặt tiền gạch và hàng cây tán rộng |
| [Ironvale · Downtown](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=IRV_downtown&cam=-470,53.61,101,-451,56.61,68&hour=11) | 202 | 984 | Ellingridge, hàng cây bạch dương và cửa văn phòng có khoảng lùi |
| [Kestrel · Narrows](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=KES_narrows&cam=298,84.54,225,196,19.54,372&hour=11) | 188 | 1.375 | Lynton × Ralstead và Bayshore × Ralstead, dải lát ven nước xanh xám |

Foundry rộng 1,8 × 1,2 km. Ba khu còn lại rộng 1,6 × 1,1 km mỗi khu. Mỗi khu có bản đồ ánh sáng và cảnh xa riêng. H3 mở từng khu chi tiết riêng như W16. Các layout phụ `IRV_industrial` và `IRV_redfield` giữ W5.

## Mặt cắt và cầu

- Oakfield có 4 làn rộng 3,7 m mỗi làn, dải giữa 2 m và vỉa hè 5,6 m cùng 4,5 m. Tổng bề rộng 26,9 m trên đoạn dài 236 m. Dải giữa dừng cách tâm nút 14 m. Hai đầu thu dần về mặt cắt cũ.
- [Bayshore](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=KES_narrows&cam=309,3.78,311.4,266,5.08,308.4&hour=11) giữ 13 m phần xe chạy, mở vỉa phía bờ nước lên 6,5 m, trong đó 3,6 m dành cho đi bộ. Vỉa đối diện rộng 4,5 m. Các đoạn thương mại còn lại giữ tổng bề rộng 22 m và phân dải lát theo công năng.
- Ở hai nút cách nhau khoảng 18,6 m gần Lynton, H3 chỉ đặt vạch và đèn ở các nhánh ngoài. Đường dẫn Bay Expressway theo đường cong có sẵn của V2, nối vào trục cầu tại điểm kế tiếp sau ranh giới W5. H3 bỏ nhánh thẳng cụt trên mặt nước, giữ nhịp chính, tháp và đầu cầu phía nam.
- Lan can đường dẫn Lynmore chạy dọc cả sáu khoang của tháp văn phòng có seed 73018 trên lô `IRV-DTN-0897`. Tòa này giữ mặt tiền W5. Các tòa khác trong lô vẫn được xét riêng.

## Kiểm chứng

Ironvale có 21 trục được chọn và bốn hành trình kiểm tra giữa nhà máy thép, ga, tòa thị chính và bãi đường sắt. Kestrel có 14 trục và bốn hành trình từ sân bóng, bến hàng, cảng dầu tới đầu cầu và qua cầu. Kiểm tra tuyến từ chối kết quả ước lượng đường thẳng. Các dải đường bổ sung ở xa chỉ phục vụ hiển thị. Atlas V2, tim đường, lô đất và vị trí nhà giữ nguyên.

`blocks.mjs --check` kiểm tra hình khối trước khi H3 cắt đường. Bảy công viên ở Station và năm công viên ở Narrows có độ phủ dưới 35% từ W5. Khối tạm `IRV-DTN-B3621` ở Downtown cắt qua đường trên dữ liệu nguồn. H3 chia khối thành hai phần khi dựng. Kiểm tra lối ra dùng va chạm H3 cho từng mặt tiền mới, với bán kính 0,3 m ở ba vị trí ngang cửa.

```powershell
node pipeline/atlas/downtown-build.mjs
node --test --test-concurrency=1 pipeline/atlas/w16/bellhaven.test.mjs pipeline/atlas/w17/release.test.mjs
node pipeline/atlas/bridge-check.mjs --stress=60
foreach ($id in 'IRV_foundry','IRV_station','IRV_downtown','KES_narrows') {
  node pipeline/atlas/blocks.mjs "${id}_w17" --check
}
```
