# W14 · Đi bộ ở Langwick × Linden

Ngày 13/12/2026 · Mở `Mo The Gioi.bat` để dựng và xem phiên bản mới nhất của Bellhaven downtown. [Giao lộ](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=walk&cam=563,21.5,-394,586,24.4,-398&hour=11) · [Nhà chờ](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=walk&cam=533,21.8,-389,525,22.9,-398&hour=11) · [Phố phụ](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown&mode=walk&cam=583,21,-449.5,600,22.2,-450.5&hour=11)

Bản chuẩn `BEL_downtown_w14` kế thừa mặt cắt B2, các ô phố W12 và 43 lối vào W13. Mọi đường, lô đất, công trình và chỉ mục trong danh sách bố trí giữ nguyên. [Mở lại W13 ở cùng góc nhà chờ](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_downtown_w13&exact=1&mode=walk&cam=533,21.8,-389,525,22.9,-398&hour=11).

## Bố trí vỉa hè

| Đoạn | Hè | Dải sát đường | Lối đi thông suốt | Khoảng trước nhà |
|---|---:|---:|---:|---:|
| Langwick phía cửa hàng | 7 m | 2 m | 3 m | 2 m |
| Langwick phía ngân hàng | 5 m | 1,5 m | 2,5 m | 1 m |
| Linden tại nút | 6 m | 1,5 m | 3 m | 1,5 m |
| Phố phụ BEL-S3060 | 3 m | 1,2 m | 1,8 m | — |

- **Langwick** giữ 6 làn, hàng cây tán cao có ghi bảo vệ gốc, đèn hai nhánh, hai nhà chờ xe buýt và một điểm đón taxi. Vạch vàng ngắn nằm trên bó vỉa. Nhà chờ phía tây chuyển đến gần nút hơn. Hàng cây được chỉnh để mở góc nhìn về cửa phòng khám và Linden House.
- **Linden** dùng bạch dương và đèn một nhánh. Hai biển tên phố vuông góc gắn trên cột tín hiệu ở mỗi góc Langwick × Linden. Hai biển hướng dẫn trên cao vẫn phục vụ xe chạy dọc Langwick.
- **BEL-S3060** giữ mã gốc vì Atlas chưa đặt tên. Đoạn mẫu dài 86 m về mỗi phía từ nút Linden, có dải gạch ấm, ghế, bồn cây và đèn lồng thấp. H3 tính độ dốc vỉa hè tại cả hai giao lộ từ chính các dốc trên mặt đường.

## Kiểm tra trong H3

[Đường đi](../pipeline/atlas/w14/walk.mjs) bắt đầu ở sân Greywater Bank, qua vạch phía tây trên Langwick, qua vạch phía bắc trên Linden, đi ngang Mill Street Coffee rồi rẽ phải vào BEL-S3060. Tổng chiều dài 146,5 m ở tốc độ 1,38 m/s. Dùng bộ xương H3 D và chuyển động `walk` theo cao độ `city.surfaceAt`. Kiểm tra thân với bán kính 36 cm và hai cổ chân với bán kính 12 cm ở 24 khung/giây. Kiểm tra riêng đường tiếp cận từng cửa ở giữa và hai bên, cùng vị trí điểm vào khi máy quay đi từ gần ra xa rồi trở lại.

Bộ dựng tính 185 khối va chạm từ 167 vật thể dọc ba đường, gồm 15 xe đỗ. Mô hình chi tiết cung cấp kích thước tại tầm người đi bộ cho cả ba mức hiển thị. Các trụ chắn và từng phần nhà chờ có khối riêng để đi qua các khe trống. Hai nút có thêm tám khối cho cột tín hiệu. H3 chỉ đăng ký vật thể còn lại sau khi lọc cảnh và bỏ khối tương ứng khi dỡ vật thể.

Đây là bố trí ngoại thất khu mẫu, chưa mô phỏng lịch xe, xe đón khách, chuyển pha đèn hay luồng người đi bộ tự động. Nhân vật dùng để kiểm tra tuyến. Trình xem thường vẫn mở ở chế độ đi bộ hoặc bay như trước.

## Dựng và kiểm tra lại

```powershell
node pipeline/atlas/downtown-build.mjs
node pipeline/atlas/blocks.mjs BEL_downtown_w14 --check
node --test --test-concurrency=1 pipeline/atlas/w11/pilot.test.mjs pipeline/atlas/w12/pilot.test.mjs pipeline/atlas/w13/frontages.test.mjs pipeline/atlas/w14/streetscape.test.mjs pipeline/h3/city-night-lod.test.mjs pipeline/h3/apocalypse-continuity.test.mjs pipeline/h3/apocalypse-traces.test.mjs
```

Bộ kiểm tra tích hợp cần dữ liệu downtown. Nếu cần khôi phục tệp W13 để đối chiếu, chạy `node --input-type=module -e "import {buildDowntown} from './pipeline/atlas/downtown-build.mjs'; buildDowntown('BEL_downtown_w13')"`. Bộ dựng W14 chạy từ W5, không cần tệp W13 trung gian. Dữ liệu Atlas V2 và các liên kết có `exact=1` giữ nguyên.
