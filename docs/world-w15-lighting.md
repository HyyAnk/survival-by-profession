# W15 · Vật liệu và ánh sáng ở Langwick × Linden

Ngày 13/12/2026 · Bellhaven downtown · `BEL_downtown_w15`

[Mở ban ngày](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=fly&cam=574,21.2,-391,592,23.5,-404&hour=11&weather=clear) · [Hoàng hôn](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=fly&cam=574,21.2,-391,592,23.5,-404&hour=18&weather=clear) · [Đêm mưa](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=fly&cam=574,21.2,-391,592,23.5,-404&hour=22&weather=rain&puddles=1) · [Mất điện](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=fly&cam=574,21.2,-391,592,23.5,-404&hour=22&weather=rain&puddles=1&blackout=1) · [Đối chiếu W14](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown_w14&exact=1&mode=fly&cam=574,21.2,-391,592,23.5,-404&hour=11&weather=clear)

## Phạm vi

- Giữ nguyên đường, lô, vị trí, chỉ mục, lối vào và hình va chạm của W14. Bộ dựng gắn lớp hoàn thiện cho 43 mặt tiền đã duyệt. 13 quán ăn, tiệm bánh, quán cà phê và quán bar dùng gạch ấm. 30 mặt tiền còn lại dùng đá sáng. Chi tiết mạch vữa mờ dần khi ở xa. Kính xanh thay đổi độ trong và viền phản sáng theo góc nhìn, có lớp sáng riêng sau quầy và cửa.
- Bản đồ hai kênh 2.048 × 1.216 điểm lấy tọa độ trong khu phố, gồm bốn vùng tách rời. Một kênh tính bóng tiếp xúc theo chân nhà và 185 hộp của 167 vật thể vỉa hè. Kênh kia tính ánh hắt theo hướng cửa và vị trí đèn. Bản đồ dựng từ các vật thể còn lại sau khi lọc cảnh và cập nhật khi dỡ vật thể. Không thêm đèn động cho từng cửa.
- Ánh hắt giảm theo giờ và tắt khi mất điện toàn phần hoặc một phần. Bóng tiếp xúc vẫn còn. Biển hiệu cửa hàng, biển tên phố và biển điểm đón xe chịu ánh sáng của cảnh. H3 có thêm ánh trời dịu trên nhân vật bị ướt để giữ nét khi đi ngang các ô cửa sáng. Ánh này vẫn có khi mất điện.
- Mặc định, mặt đường ướt lấy màu trời và góc nhìn. [Bật phản chiếu có hình](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=fly&cam=558,21.5,-391,525,23.5,-399&hour=22&weather=rain&puddles=1) · [Tắt](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=fly&cam=558,21.5,-391,525,23.5,-399&hour=22&weather=rain&puddles=0). Trong H3 dùng `world.sky.puddleReflect = { "scale": 0.25 }` và `world.city.disaster = { "day": 0, "blackout": true }` khi cần. Phản chiếu chỉ lấy mặt đường và vỉa hè làm bề mặt nhận. Mặt phẳng lấy cao độ địa hình dưới máy, kể cả khi cảnh dịch hoặc xoay gốc. Có thể chỉ định `level` cho cảnh đặc biệt. Chế độ tự động bỏ qua máy cao hơn 45 m và không vẽ lại khối nhà xa. Trên dốc, đây là xấp xỉ theo một mặt phẳng.

## Kiểm tra

Tuyến kiểm tra đi ngược [tuyến W14](../pipeline/atlas/w14/walk.mjs) từ BEL-S3060 qua Linden và Langwick tới sân Greywater Bank. Nhân vật H3 D đi 146,5 m trong 106,15 giây. Kiểm tra 2.548 khung ở 24 hình/giây, bán kính thân 36 cm, không va chạm. Chênh cao liên tiếp lớn nhất 2,18 cm. Góc trên cao kiểm tra toàn nút. Cảnh H3 dựng độc lập dài 12 giây gồm máy bám xe và máy song song người đi bộ ở Mill Street Coffee.

`world-shot.mjs` chạy qua `gpu-guard.mjs`, Chrome D3D11, 1.920 × 1.080, cùng giờ, thời tiết, vị trí, chế độ vẽ và viền. Mỗi góc làm nóng 40 khung, đo hai lượt 120 khung với `gl.finish()`, chọn lượt có trung vị thấp hơn. Các số dưới đây theo mili giây, trung vị / p90.

| Góc | W14 | W15 | W15 có phản chiếu |
|---|---:|---:|---:|
| Quán cà phê ban ngày | 9,4 / 11,0 | 9,4 / 10,2 | — |
| Langwick đêm mưa, lượt đầu | 28,7 / 38,7 | 26,4 / 29,0 | 30,7 / 33,3 |
| Đảo thứ tự, bỏ khối xa trong ảnh phản chiếu | 24,6 / 27,7 | 26,7 / 43,4 | 29,6 / 34,6 |
| Bản cuối, đêm mưa | 29,6 / 39,4 | 26,3 / 28,1 | 32,2 / 56,2 |

P90 dao động giữa các lượt. Ở lượt đảo thứ tự, phản chiếu tăng 24,9% so với W14 và bản không phản chiếu cũng có một đợt tăng mạnh. Lượt cuối cho thấy p90 khi bật phản chiếu cao hơn W14 42,6%. Giữ phản chiếu có hình dưới dạng tùy chọn. Bản dựng phim đo riêng bằng cách tua cảnh H3 đã build và đồng bộ GPU, không tính nén video. Sau 12 khung làm nóng, 60 mẫu cho trung vị 26,4 ms và p90 34,6 ms trên `main` ở 1080p. Cảnh này bật phản chiếu khi trời mưa. Thư mục `scratchpad/w15-langwick` trên máy có hai video, ảnh đối chiếu và số đo. Cảnh thử dùng `pipeline/h3/build.mjs --skip-check`, sau đó chạy chính bản dựng qua trình duyệt và kiểm tra đủ 360 khung hình.

## Dựng lại

```powershell
node pipeline/atlas/downtown-build.mjs
node pipeline/atlas/blocks.mjs BEL_downtown_w15 --check
node --test pipeline/atlas/w15/finish.test.mjs
node pipeline/atlas/world-view.mjs --port 4324
```

Bản chuẩn chỉ áp dụng cho khu mẫu downtown. Các phiên bản có `exact=1` và cảnh phim ghim tên layout cũ giữ nguyên. Chưa triển khai diện rộng W16 hay thay đổi Atlas V2.
