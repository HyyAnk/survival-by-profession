# H3 02 · Environment V2 · Nội thất

## Kế hoạch · 12/12/2026

Mục tiêu là nhận ra phòng điều hành đồn cảnh sát qua đồ dùng trên bàn, bảng trực và dấu vết sử dụng. Giữ nhân vật, góc máy, bố cục H3 16:9, cửa và lối đi của S3. Không thêm vật thể đứng sàn. Dùng cảnh s04_control_room của H3-E902 để so với Film v1.

| Người thực hiện | Phạm vi ghi độc quyền | Công việc |
| --- | --- | --- |
| Điều phối H3 02 | docs/h3-v2-environment.md, pipeline/h3/compile/dressing.mjs, pipeline/h3/compile/interior-detail.mjs, channel/h3/engine/prefabs-dressing.js và module vẽ decal nội thất mới nếu cần | Lắp lớp chi tiết ở bước xuất stage, kiểm tra mặt đỡ, vùng trống, vật cản và tầm máy, hỗ trợ các hình in dùng lại, dựng và xem A/B |
| dispatch_detail | pipeline/h3/compile/interior-dispatch.mjs | Thiết kế duy nhất chi tiết của phòng control thuộc police_station hiện có, kiểm tra kích thước với kit và cảnh mẫu, tối đa hai vòng sửa |
| interior_qa | pipeline/h3/compile/interior-detail.test.mjs | Kiểm thử CPU độc lập qua dressStage, chi phí hình học, tính tất định, vật cản, luồng tắt và tương thích pool cũ |

Đọc building-prefabs.mjs để lấy quy ước neo. Giữ nguyên nếu dữ liệu đủ. Bảng W10 báo police_station bị chặn bởi P0a và P0b. Đây là phần bổ sung cho pilot của S3, không đăng ký venue mới, không thay chương trình phòng hay mở các giai đoạn nền tảng. Mọi bản thử chỉ ở scratchpad/h3-v2-environment/. Không sửa atlas, tập gốc, quy tắc đồng bộ hay lớp thời gian.

## Mốc và tiêu chí nghiệm thu

1. Chốt đối chứng bằng S3 với --sets-local --no-plan --no-draft, sao lưu đầu ra v1 trong scratch. Kiểm tra bàn, kích thước thực của kit, các bảng đã có và góc quay. Không dùng ảnh gợi ý làm nền.
2. Sau khi đọc pool v7 và trạng thái tập, suy ra chi tiết theo mặt đỡ hiện có. Định danh và tọa độ phụ thuộc neo, không phụ thuộc ngày, thứ tự tua hay camera. Camera chỉ lọc lớp gần của cả cảnh. Không sửa makePool, chữ ký, ageDressing hay dressingStateAt. Tôn trọng đồ do tác giả đặt và thao tác gỡ. Cho phép tắt riêng bằng interiorDetail trong state.
3. Kiểm tra vùng đặt theo trục cục bộ, kể cả bàn xoay và nâng cao. Mặt in cách mặt đỡ tối thiểu 10 mm, không tranh chấp độ sâu, đồ thấp nằm trên bàn. Bảng đi theo tường khi cắt cảnh. Không thêm collider, đèn hay pass render. Hạn chế biến thể texture và số mesh. Bỏ qua neo không đủ dữ liệu.
4. Chạy node --test với test mới và dressing-age, kiểm tra cú pháp, diff và hash pool cũ. Kiểm tra camera xa/gần, sai nghề, props cản, bật/tắt, ngày khác và quay lại. Chạy S3 mặc định có plan và mẫu so sánh không plan. Validate, build và chụp cùng khung 16:9, tua ngược trên mã cuối bằng gpu-guard, xem trực tiếp khuôn mặt, mặt bàn, tường, ghi số liệu và điểm yếu theo thời gian.
5. Khôi phục hình v1 bằng `"interiorDetail": false` trong file .state.json của nơi quay rồi compile và build lại. `--no-dressing` vẫn tắt toàn bộ lớp trang trí. Nếu cần gỡ mã, bỏ riêng điểm gọi và các module mới, bảo toàn thay đổi Film v1 đã có. Không hạ phiên bản hoặc tái tạo pool.

## Kết quả

### Mã và cách sử dụng

- `pipeline/h3/compile/dressing.mjs` gọi `interior-detail.mjs` ở bước xuất stage. Phiên bản pool vẫn là 7. Bật mặc định cho các phòng có vai trò `control` thuộc `police_station`. Không cần sửa building-prefabs.mjs, dữ liệu của bàn và máy đã đủ. Không có thay đổi ở dressing-age.mjs.
- `pipeline/h3/compile/interior-dispatch.mjs` lựa chọn phiếu tiếp nhận, tai nghe trên giá và khay hồ sơ dựa trên thiết bị. Phiếu có ô kiểm, nét viết và biến thể vết cốc. `channel/h3/engine/interior-prints.js` vẽ ba loại hình in bằng canvas có seed. `prefabs-dressing.js` dùng bộ nhớ đệm texture hiện có. Bảng trực và bản đồ dùng lại chính mặt in và điểm treo cũ.
- Một cụm chi tiết khai báo phạm vi và tọa độ cục bộ. Bộ đặt chiếu vật cản theo hướng bàn, chừa mép 15 mm, bỏ qua bàn hỏng, thiếu kích thước hoặc vượt biên phòng. Mặt in của phiếu cao hơn tấm kẹp 12 mm. Giới hạn chiều cao cụm là 220 mm. Nếu đồ do tác giả thêm vào chiếm chỗ, cụm đó biến mất cho đến khi trống. Máy quay chỉ lọc lớp gần theo các góc của toàn cảnh trong phạm vi 9 m của bộ lọc v1. Không bật tắt theo từng khung khi máy di chuyển.
- Để tắt riêng, đặt `"interiorDetail": false` trong `<thư mục đầu ra S3>/sets/BEL-police__control_room.state.json`, giữ các khóa khác rồi biên dịch và dựng lại. Ví dụ gỡ riêng tai nghe ở bàn trực bằng `"remove": ["interior_radio_desk_desk_headset"]`. Có thể dùng cùng ID trong timeline của tập. Các stage JSON cũ chỉ có chi tiết mới sau khi biên dịch lại.

### Kiểm chứng

Tất cả đầu ra kiểm tra ở `scratchpad/h3-v2-environment/`. Dùng `before` làm mốc trước khi đổi compiler, `after` để chạy đủ bốn địa điểm, `final` để dựng lại riêng s04 sau khi kiểm tra biên phòng và vật cản theo ngày. Các lệnh dưới đây chạy ở gốc dự án, trên bản sao pool nội bộ trong từng thư mục đầu ra.

```powershell
node --test pipeline/h3/compile/interior-detail.test.mjs pipeline/h3/compile/dressing-age.test.mjs pipeline/h3/film-look.test.mjs pipeline/h3/cutaway-extension.test.mjs
node pipeline/h3/compile-scene.mjs H3-E902 --sets-local --no-plan --no-draft --out scratchpad/h3-v2-environment/after
node pipeline/h3/compile-scene.mjs episodes/_h3_heroset_test --sets-local --no-draft --out scratchpad/h3-v2-environment/room-plan
node pipeline/h3/compile-scene.mjs H3-E902 --sets-local --no-plan --no-draft --scenes 4 --out scratchpad/h3-v2-environment/final
node pipeline/h3/validate.mjs scratchpad/h3-v2-environment/final/stages/s04_control_room
node pipeline/lib/gpu-guard.mjs run --what "Environment V2 final build" -- node pipeline/h3/build.mjs scratchpad/h3-v2-environment/final/stages/s04_control_room
node pipeline/lib/gpu-guard.mjs run --what "Environment V2 final frames" -- python scratchpad/h3-v2-environment/review.py before,final control insert
```

- Đạt 28 kiểm thử, gồm 9 ca mới trong `pipeline/h3/compile/interior-detail.test.mjs`. Đã kiểm tra ngày 0 và 60, thêm rồi gỡ vật cản ngày 3 và 7, camera gần, xa, quay ngược hướng, bàn xoay và nâng, gỡ và thay thế theo ID, pool v7 đã duyệt, cờ tắt sai kiểu. Kiểm tra độc lập của dispatch_detail trên CPU bao phủ 808 cụm với 101 seed.
- H3-E902 có layout riêng. Với hoặc không có `--no-plan`, S3 vẫn dùng layout này. Đối chiếu thêm H3-E900 ở `room-plan` để thực sự đi qua nhánh mặt bằng tự sinh. Phòng control có 4 cụm trên 2 bàn cùng 2 hình in trên tường. Hành lang không nhận chi tiết nghề.
- H3-E902 s04 dài 43,765 giây với 8 góc máy. Cả ba bàn có 6 cụm, tổng 34 phần tử mới, cao nhất 205 mm. Hai mặt in tường thay nội dung. So sánh JSON cho thấy các phần khác của world, toàn bộ scene và cast giữ nguyên. Cả bốn pool v7 giống từng byte với mốc trước. Lần biên dịch ở `off` với cờ tắt trả lại world tương đương v1. Không thêm collider hay lượt render.
- Bốn stage H3-E902 và s04 có mặt bằng tự sinh đều qua validate. Cảnh s04 vẫn có cảnh báo nhịp máy 32% và đảo trục ở 31,066–32,716 giây. Mẫu H3-E902 đầy đủ còn 6 việc chưa giải quyết, trong đó s04 có động tác gõ phím và tai nghe đeo trên người của Teo. Tai nghe trên bàn là đạo cụ bối cảnh. Phiên này không sửa rig, hành động hay máy quay.
- Đã chạy lại 20 lượt trên dữ liệu phòng s04 với ngày 0, 60, 15, 0, 60. Góc gần có 6 cụm, góc xa hoặc không có máy giữ 3 cụm. Từng cụm còn lại khớp ID và tọa độ gốc. `node --check` đạt với 6 tệp JavaScript. `git diff --check` không báo lỗi khoảng trắng. Dự án không có script lint, format hay kiểm tra kiểu riêng cho các module này.

### Đối chiếu hình ảnh

Đã dựng qua HyperFrames 0.9.28 và chụp canvas WebGL sau tín hiệu sẵn sàng trên RTX 3050. Bộ chụp dùng chung engine của bản final cho cả hai phía và chỉ hoán đổi world.json, tránh nhiễu từ các phiên làm việc khác. Ký hiệu V1 và V2 trong ảnh chỉ phiên bản nội thất. Đối chiếu với ảnh concept về cách phân cấp chủ thể, không chuyển ánh sáng hoặc bối cảnh của tập thử sang S3.

- [Toàn phòng và bàn máy tính](../scratchpad/h3-v2-environment/Environment-V2-AB.png) · hàng trên là camera S3 ở 41 giây. Hàng dưới là góc kiểm tra riêng tại 23 giây.
- [Bảng phân ca, bản đồ và tai nghe](../scratchpad/h3-v2-environment/Environment-V2-details.png) · hai góc kiểm tra riêng tại 13 và 3 giây. Các góc kiểm tra chỉ thay camera trong trình duyệt, không thay stage.
- [Khung hình và số đo](../scratchpad/h3-v2-environment/frames/) · đã xem 9 cặp ảnh ở 3, 8, 13, 21, 30, 31,6, 34, 38 và 41 giây qua cả 8 góc gốc cùng 3 cặp ảnh cận. Không thấy chi tiết mới che mặt, lấn lối đi hoặc nổi khỏi mặt bàn. Ở 30 giây góc quay qua vai chỉ bắt được mép phiếu. Ở 3–8 giây góc cao vẫn lộ bãi cỏ ngoài phòng như v1. Tai nghe có hình khối vuông khi xem rất gần. Đây là đánh giá khung mẫu, không kiểm tra từng khung của video.
- Trung vị 30 khung sau làm nóng, gồm đọc lại điểm ảnh, tại 30 giây là 24,80 ms ở v1 và 25,10 ms ở v2. Góc cận bàn trực lần lượt 21,45 và 21,25 ms. Khi tua ngược về 30 giây, cả hai bản lệch tối đa 1/255 ở kênh xanh lá trên một điểm ảnh. Ở góc cận sai lệch bằng 0. Không suy rộng thành tốc độ xuất phim. Trình phục vụ HTTP cục bộ có ghi nhận trình duyệt đóng kết nối khi kết thúc trang. Cả bốn lượt chụp đều đạt, không có lỗi WebGL được ghi nhận.
