# W18 · Aldercrest, Saltmere và Thornwood

Ngày 13/12/2026 · [Lộ trình](world-roadmap.md) · [Ironvale và Kestrel W17](world-w17-ironvale-kestrel.md)

`Mo The Gioi.bat` dựng 11 khu của sáu thành phố trong một lần chạy. Hai khu Bellhaven giữ W16 và bốn khu Ironvale, Kestrel giữ W17. Năm liên kết dưới đây theo bản mới nhất của từng khu. Để xem cùng góc máy trên bản gốc, thêm `_w5` vào tên khu và `&exact=1` vào URL.

| Khu | Mặt tiền | Vật thể phố | Điểm quan sát |
| --- | ---: | ---: | --- |
| [Aldercrest · Bờ sông](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=ALD_river&cam=387,132.49,-168,428,110.49,-214&hour=11) | 211 | 837 | Margate lát đá granite, vỉa phía sông rộng 6,25 m, trong đó 3,4 m dành cho đi bộ |
| [Saltmere · Trung tâm](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_downtown&cam=-368,20.58,-191,-407,24.38,-171&hour=11) | 324 | 1.061 | Pemstead × Gilman giữ mặt cắt 22 m, trồng cọ trên dải gạch đất nung |
| [Saltmere · Ven cảng](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_harbor&cam=-748,16.71,96,-742,15.71,151&hour=11) | 118 | 1.435 | Elm có vỉa 4,75 m hai bên, dải xanh biển chạy dọc mép đường |
| [Saltmere · Cảng hàng hóa](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_port&cam=-199,19.93,463,-124,15.83,436&hour=11) | 147 | 1.788 | Walley mở sáu làn giữa hai bãi hàng. Calstead có vỉa 6,5 m và 4,5 m |
| [Thornwood · Trung tâm](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=THW_downtown&cam=-56,9.71,-297,-60,7.71,-352&hour=11) | 239 | 1.374 | Ellingmore có vỉa 7 m phía công viên, lối đi thông thủy 3,9 m và vỉa 4,5 m phía đối diện |

## Đường và không gian công cộng

- W18 áp dụng 17 mặt cắt tại 11 giao lộ và hai đoạn giữa phố. Trên Walley, phần xe chạy rộng 20 m, mỗi vỉa rộng 4,5 m. Đoạn rộng đủ 29 m dài 260 m, mỗi đầu thu dần về 22 m trong 64 m. H3 giữ vạch dọc liên tục qua tâm đoạn đường.
- Bờ sông Margate có thêm 18 thảm cỏ, sáu bồn hoa, 12 cây và ba ghế. Hai hàng thảm cỏ chừa lối dạo 3 m. Các vật thể mới được thêm cuối danh sách để giữ chỉ số của các vật thể W5.
- Mạng đường gồm 24 trục ở Aldercrest, 26 ở Saltmere và 16 ở Thornwood, bao phủ 20 quận. Bộ kiểm tra dùng bốn hành trình mỗi thành phố và từ chối kết quả ước lượng đường thẳng. Hai chặng khảo sát thêm từ nhà máy giấy đến `THW-parkhq` và từ đó đến bến phà hiện chỉ có ước lượng, nên chưa tính vào 12 hành trình.
- Mỗi khu có cảnh xa và bóng địa hình riêng. Quy trình dựng kiểm tra lại bản đồ bóng theo tọa độ và kích thước khu, kể cả khi tên khu giữ nguyên. H3 vẫn tải từng khu chi tiết riêng. Atlas V2 và các tham chiếu cảnh ghim phiên bản giữ nguyên.

## Kiểm chứng và ngoại lệ

Kiểm tra hình khối W5 trên năm khu không ghi nhận nhà chồng nhau, vượt lô hay lấn lòng đường. Có 15 công viên với độ phủ dưới 35% từ W5, gồm tám ở ven cảng, một ở cảng hàng hóa và sáu ở Thornwood.

H3 kiểm tra cả phần nhô ra của mô hình. Bản W5 đã ẩn hai công trình ở Aldercrest, chín ở trung tâm Saltmere và một ở Thornwood. Kiểm thử so khớp từng chỉ số công trình bị ẩn giữa W5 và W18. Hai mặt tiền trên lô `ALD-OLD-0712` có seed 92439 và 97360 giữ nguyên vì lan can đường dẫn cầu Dam Road chắn lối ra nếu thay cửa.

Kiểm tra va chạm ở ba vị trí ngang từng cửa mới với bán kính 0,3 m. Trên Walley, lấy mẫu cả hai lối đi mỗi 0,5 m dọc đoạn sáu làn. Tổng số 6.495 vật thể phố tính theo trường `streetZone`, không tính các thảm cỏ và bồn hoa.

```powershell
node pipeline/atlas/downtown-build.mjs
node --test --test-concurrency=1 pipeline/atlas/w16/bellhaven.test.mjs pipeline/atlas/w17/release.test.mjs pipeline/atlas/w18/release.test.mjs
foreach ($id in 'ALD_river','SLT_downtown','SLT_harbor','SLT_port','THW_downtown') {
  node pipeline/atlas/blocks.mjs "${id}_w18" --check
}
```
