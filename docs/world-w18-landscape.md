# W18.1–W18.6 · Cảnh quan tự nhiên H3

Ngày 13/12/2026 · [Lộ trình](world-roadmap.md) · [Dữ liệu góc máy](../pipeline/atlas/w18-landscape/views.json)

Mở `Mo The Gioi.bat` rồi chọn một liên kết bên dưới. Tên khu không ghim phiên bản nên trình xem sẽ dùng bản dựng mới nhất. W18 cảnh quan dùng chung dữ liệu với [W18 đường phố](world-w18-aldercrest-saltmere-thornwood.md).

| Vùng | Góc máy | Chi tiết cần xem |
|---|---|---|
| Aldercrest | [Mount Corrin](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=ALD_corrin&cam=-3000,1900,-1500,-3800,1870,-2200&hour=10) · [Hồ Wren](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=ALD_corrin&cam=5400,1350,2450,6600,890,1850&hour=15) · [Rừng Wildwood](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=ALD_corrin&cam=-2450,345,3750,-2530,220,3340&hour=10) · [Hoàng hôn ở Aldercrest](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=ALD_corrin&cam=6400,1050,1700,5320,990,1780&hour=17.5) | Sống núi, tuyết trên sườn thoải, bờ hồ nông, cụm cây và sương chân núi |
| Ironvale | [Đồng ruộng Westvale](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=IRV_downtown&cam=-16500,1460,16200,-17600,620,16600&hour=14) | Ranh thửa và dải cây ở đồng bằng phía tây nam |
| Saltmere | [Cửa sông Saltmere](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=SLT_harbor&cam=-900,1500,9200,-1200,1050,7900&hour=13) | Bờ Greywater và sắc nước tại cửa sông |
| Kestrel | [Cầu Narrows](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=KES_narrows&cam=298,185,225,196,20,772&hour=12) · [Kestrel Flats](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=KES_narrows&cam=-15100,510,-900,-16100,245,-600&hour=16) | Nước nông dưới cầu, lạch và bãi cỏ vùng trũng |
| Bellhaven | [Bellhaven Old Harbor](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=BEL_oldharbor&cam=-1020,250,350,-1320,180,1200&hour=17.5) | Phản chiếu và ánh hoàng hôn trên vịnh |
| Thornwood | [Vách biển Thornwood](http://127.0.0.1:4324/channel/h3/viewer/world.html?layout=THW_downtown&cam=13800,190,14000,14400,80,13400&hour=10) | Vách đá, chân đá chìm, tán rừng ven biển |

## Phạm vi và cách kiểm tra từng bước

| Bước | Kế hoạch trước khi triển khai | Kết quả kiểm tra |
|---|---|---|
| W18.1 | Chụp đối chứng Corrin và Wren, tăng độ phân giải và phân lớp đá tuyết, giữ cao độ vật lý | Lưới xa 150 m thay cho 300 m, lưới gần 30 m. So cùng góc máy, kiểm tra đỉnh và vị trí cây đá trên hai tam giác |
| W18.2 | Giữ gốc cây trong dữ liệu đã dựng, điều chỉnh độ phủ và tầng thấp theo cụm | Kiểm tra năm loại hình tán, ảnh rừng chân núi và rừng phía đông. Tách vật liệu lá khỏi đá |
| W18.3 | Đổi sắc theo loại nước và độ sâu, xử lý bờ và bọt sóng | Kiểm tra hồ lõm, diện tích tam giác, mép bờ chung, phản chiếu bật và tắt. Sửa mặt nước trùng ở hồ và chênh màu ở vịnh |
| W18.4 | Dùng chung thời gian và hệ tọa độ cho mây, bóng và sương | Kiểm tra ngày quang, mây, hoàng hôn và sương dày, tua ngược từ tầm nhìn 42 m về trời quang |
| W18.5 | Phân vùng theo tọa độ Atlas, giữ nguyên bố cục đô thị | Kiểm tra sáu thành phố, vùng chuyển tiếp, vách biển phía đông, rừng quanh hồ và hai đầu sông |
| W18.6 | Đối chiếu bản cũ và mới khi di chuyển, đo chi phí, dựng lại và chạy kiểm thử tích hợp | 11 khu, 6 thành phố, 40 kiểm thử đạt. Kiểm tra cầu đạt 237 lượt dựng và 2 cầu lắp ghép |

## Kết quả đường bay

Chrome chạy nền qua CDP, WebGL 1920 × 1080, 10 khung làm nóng và 36 khung đo mỗi tuyến. Đọc một điểm ảnh sau mỗi khung để chờ GPU. Thời gian gồm cả chi phí đọc lại. Các giá trị phụ thuộc tải máy và bộ nhớ đệm. Một lần đo không đủ để kết luận mức tăng tốc.

| Đường bay | Trung vị cũ (ms) | Trung vị mới (ms) | P90 mới (ms) |
|---|---:|---:|---:|
| Corrin | 7,2 | 7,9 | 9,4 |
| Wren | 6,7 | 5,5 | 6,3 |
| Thornwood | 8,1 | 6,2 | 7,6 |
| Narrows | 16,8 | 16,1 | 25,5 |
| Old Harbor | 11,5 | 11,0 | 12,3 |

Khi chạy lại các tuyến, nội suy tuyến tính từ `cam` đến `cam + delta` trong 36 khung cách nhau 1/24 giây, bắt đầu ở giây thứ 4. Giá trị `city.heightAt` tại 180 vị trí trùng với bản trước. 40 mẫu RGB ở mỗi khung đầu khớp sau khi tua lại. Kiểm tra bổ sung bằng tia thẳng đứng qua hai phía vùng giao giữa các lưới. Không có lỗi WebGL trong các lượt đo.

## Giới hạn

- Lưới cảnh xa mặc định kết thúc ở 24 km. Trình xem dùng sương trời quang từ 1,2 đến 22 km. Cảnh phim tiếp tục dùng thiết lập sương riêng. Cảnh cần thấy núi xa có thể đặt `world.city.fog` thành `{"near":1200,"far":22000}` khi không có `world.fog` ghi đè.
- Đá núi xa, vách biển và các lạch nhỏ trên đầm lầy phục vụ hình ảnh. Cao độ di chuyển, va chạm, đường đi và thủy văn Atlas V2 giữ nguyên. Lạch nhỏ không phải tuyến thuyền. Những bờ hồ thẳng của Atlas vẫn hiện ở góc bay cao.
- Cây và đá đã dựng được đặt lại trên tam giác hiển thị. Các vùng núi ở xa có thể lệch mặt va chạm. Cảnh cần nhân vật bước trên vách đá phải dùng bề mặt tương tác riêng.
- Trình xem vẫn tải từng khu chi tiết. Đã kiểm tra các đường bay trong khu và điểm mẫu trong vùng chuyển tiếp. Chưa kiểm tra một chuyến bay liên tục qua toàn bộ bản đồ hoặc xuất trọn tập phim.

## Lệnh kiểm tra

```powershell
node pipeline/atlas/downtown-build.mjs
node --test --test-concurrency=1 pipeline/atlas/w18-landscape/*.test.mjs pipeline/atlas/w16/bellhaven.test.mjs pipeline/atlas/w17/release.test.mjs pipeline/atlas/w18/release.test.mjs
node pipeline/atlas/bridge-check.mjs --stress=60
git diff --check
```

Mã cảnh quan nằm trong `channel/h3/engine/land-*.js`. `city-ground.js` ghép các lớp và chuyển bề mặt hiển thị cho `city-far.js`. `sky.js`, `terrain-shade.js` và `water.js` cập nhật ánh sáng và nước. Dữ liệu địa hình đã dựng vẫn dùng được.
