# H3 · Đợt 7 · Dựng liên tục một Part

## Xem bản dựng

```powershell
node pipeline/run.mjs demo H3-E902 --part 1 --workers 3
```

Lệnh tạo thư mục mới `episodes/_h3_demo_p1-*`. Bản xem nằm ở `renders/H3-E902_final.mp4`. Cờ `--build-only` dừng sau khi kiểm tra bản ghép và mã engine. Để xem riêng cảnh 2, 3 hoặc 4, dùng `--scene`. Các cảnh này cũng dựng lại phần trước để lấy đúng trạng thái. Cảnh 1 vẫn xuất bản H độc lập để đối chiếu.

| Mốc phim | Giờ truyện | Cảnh | Nhịp dựng |
| --- | --- | --- | --- |
| 00:00 | 22:40 | Khu tạm giữ | 20 cú máy của H, giữ tiếng động từ phòng tập |
| 01:20,964 | 22:46 | Cửa phòng tập | 13 cú máy, áp lực đám đông, Rhona gọi cả nhóm |
| 02:16,046 | 23:05 | Phòng thay đồ | Cú trung bắt tay run, lùi ra góc rộng. Chỉ còn giọng kể và âm phòng |
| 02:24,496 | 23:20 | Phòng điều khiển | Tên xe và thời điểm mất tín hiệu hiện theo lời Teo. Trả hình về nhóm trước câu nhắc Danny |
| 03:08,261 | | Thẻ kết | Kết thúc ở 03:17,161 theo bản thu |

Mốc cảnh trong video được làm tròn đến khung hình gần nhất ở 30 fps. Cả Part dùng một bản thu lời và một lần trộn âm thanh. Xem `h3/p01/continuity.json` để đối chiếu trạng thái trước và sau từng cảnh, vật dụng, cửa, hai lần nối chuyển động và thời điểm diễn xuất.

## Những gì được kế thừa

**7A** · Chỉ `you` và nhân vật có tên trong `front.supporting` được nối qua các cảnh. Giữ diện mạo, hư hại trang phục, tình trạng, mức mệt, cảm xúc và thông tin đã biết. Đạo cụ có tên riêng dùng trạng thái cuối trong `attach`. Vật đã cầm hoặc cất có thể đi theo người khi họ trở lại. Trùng vị trí mang hoặc đổi người giữ ngoài cảnh mà thiếu giải thích sẽ báo lỗi. Các vai nền có mã cục bộ như `dead1` được tách riêng từng cảnh.

**7B** · Khóa phòng dùng địa điểm, gốc tọa độ, tên phòng và danh sách khu vực. Lần trở lại nhận trạng thái cửa và vật đặt lại. Với bối cảnh có `venueContinuity`, lịch sử có sẵn của địa điểm được ưu tiên. E902 đi qua bốn phòng khác nhau. Bài kiểm thử tạo thêm một lượt quay lại phòng tập để kiểm tra cửa và xích. Lượt này không xuất hiện trong phim.

**7C** · Tách bản diễn đã có ở khung 47 và 95. Mỗi lần nối, một worker độc lập đọc dữ liệu đã tuần tự hóa, biên dịch lại chuyển động rồi bắt đầu từ khung kế tiếp. So sánh 90 khung mỗi lượt với bản chạy liền, gồm vị trí, hướng, các khớp, vận tốc, chân trụ và tiếp xúc. Bài thử dùng cùng kịch bản chuyển động trên đồng hồ gốc. Nó đo khả năng nối lại bản diễn đã có. Việc sáng tác động tác mới chỉ từ tư thế cuối vẫn nằm ngoài phép thử.

**7D–7E** · Các quyết định diễn xuất riêng của E902 nằm trong `pipeline/h3/pilot/e902-continuity.mjs`, `gym-continuity.mjs` và `e902-direction.mjs`. Pruitt giữ chìa khóa. Việc để khiên bên tủ và lấy lại trước khi tới phòng điều khiển là lựa chọn dàn cảnh trong khoảng thời gian được lược qua. Không ai khác chứng kiến tay run. Thông tin về Danny dừng ở những gì thoại xác nhận.

## Dùng cho tập mới

Lệnh `demo --part` dùng cho một Part có bản thu và một bản ghép tối đa 12 địa điểm. Lệnh luôn biên dịch từ thư mục tập. Dữ liệu nguồn, bản chỉnh tay và các lần dựng trước được giữ riêng. Trạng thái được tính trong phạm vi Part đang chọn. Khi cần chỉ định thay đổi ngoài màn hình, khai báo theo số cảnh tuyệt đối. Ví dụ dưới đây cho biết chỉ nhân vật chính biết tin, ở giây đầu của câu đã thu.

```json
{
  "front": {
    "continuity": {
      "1": [
        { "line": "s1_012", "who": ["you"], "fact": "shift_cancelled", "emotion": "worried", "span": 1.8 }
      ]
    },
    "continuityChanges": {
      "3": {
        "room": "station/locker",
        "actors": { "you": { "outfit": true } },
        "items": { "office_keys": "Returned to reception between scenes" }
      }
    }
  }
}
```

Dùng cùng khóa `room` ở cả hai lượt nếu máy không thể tự nhận ra phòng. Mỗi thay đổi vật dụng cần có trạng thái mới trong dữ liệu cảnh. Với trang phục hỏng hoặc phụ kiện mất, ưu tiên `wardrobeEvents` của nhân vật. Mốc `delay` và `span` tính bằng giây, `fatigue` từ 0 đến 1. Cờ `breath` tạo nhịp thở theo mức mệt trong cửa sổ biểu cảm. Tin tức và phản ứng cần có người chứng kiến do kịch bản chỉ định.

## Kiểm tra

```powershell
$env:H3_DEMO_PART = 'episodes/_h3_demo_p1-XXXXXX/h3/p01'
$env:H3_DEMO_TAKES = 'episodes/_h3_demo_p1-XXXXXX/source/takes'
node --test pipeline/h3/part/continuity.test.mjs pipeline/h3/part/e902.test.mjs pipeline/h3/camera-direction.test.mjs pipeline/h3/demo-source.test.mjs pipeline/h3/pilot/phase6.test.mjs
```

Thay `XXXXXX` bằng hậu tố của lần dựng. Kiểm tra cỡ hình không chứng minh mọi bàn tay đều ở ngoài bề mặt quần áo. Đoạn đông người trong phòng tập vẫn dùng chuyển động tự động. Hai cảnh báo khoảng cách của Rhona ở giây 34,14 và 39,31 tính từ đầu cảnh 2 cần được duyệt khi tinh chỉnh diễn xuất.
