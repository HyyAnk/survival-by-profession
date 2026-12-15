# H3 Zombie V3

Xem [Tối ưu đám đông Z7–Z12](h3-zombie-performance.md) để chọn mức chi tiết và đọc số đo hiện tại.

Xem [Trang phục và nhận diện zombie](h3-zombie-wardrobe.md) cho các bước Z6.1–Z6.8, gồm kiểu miệng, đồng phục, sự kiện mất phụ kiện và phân bổ vai theo phòng. Số đo ở trang này thuộc bản Z6 trước khi thêm trang phục theo địa điểm.

H3 Film dùng chung rig D cho zombie có vai riêng và đám đông ở cự ly gần. Mục tiêu là giữ được nhân vật qua các lần đổi cỡ cảnh, đồng thời cho người xem nhận ra lúc zombie nghe động, đuổi theo hoặc ngừng hoạt động.

## Cách dùng trong cảnh

- Bật `world.look.mode = "film"`. Khi biên dịch vai zombie, giữ nguyên ID giữa các cảnh. [Bộ chọn ngoại hình](../channel/h3/engine/zombie-looks.js) chỉ điền phần còn thiếu sau khi đọc mô tả. Khi cần khớp tuyệt đối giữa hai cảnh, dùng lại dữ liệu cast đã chốt.
- Với đám đông, giữ nguyên ID nhóm và thứ tự thành viên. Kiểu tóc và phom áo dựa trên cặp `crowdId`, `localIdx`. Giữ nguyên seed và thông số nhóm để giữ màu, chiều cao và chuyển động. Với nhân vật cần theo dõi lâu, dùng `handoffs` trỏ tới vai có ngoại hình xác định.
- Trong cấu hình rig của zombie Film, có thể chọn tông da bằng `zTone` từ 0 đến 3, mẫu nứt bằng `zCrack` và mẫu gấu áo rách bằng `zTear` từ 0 đến 5. Đây là chỉ số mẫu. Vết rách chỉ áp dụng cho trang phục có hỗ trợ mép rách. Không có cơ chế tự phân hủy theo ngày.
- Để biến đổi tại chỗ, bắt đầu bằng vai người sống. Clip phát `turn_pale` rồi `turn_dead`. Nhân vật giữ tóc, kính và quần áo. Cảnh biến đổi dùng tông da chuyển tiếp mặc định. Các biến thể da và vết rách của vai zombie có sẵn không tự áp lên áo quần người sống.

## Sáu giai đoạn đã kiểm tra theo thứ tự

| Giai đoạn | Kết quả | Kiểm tra |
| --- | --- | --- |
| Z1 · Nhận diện | Tái sử dụng rig theo đúng ngoại hình. Vai có cast riêng giữ phom và chiều cao trước khi tách khỏi nhóm. | Gần → trung → gần, đổi thứ tự cấp rig, tua qua mốc chuyển vai |
| Z2 · Trạng thái | Thêm `infected`, `dead_idle`, `dead_alert`, `dead_chase`. Giữ các nét vồ, cắn, mất thị lực và nhắm mắt. | Bảy nét mặt, chuyển đổi rồi tua ngược, kiểm tra ánh mắt |
| Z3 · Biến thể | 12 phối hợp tóc và trang phục, 8 phom, 16 màu áo, 4 tông da, 6 mẫu nứt, 6 mẫu rách và 5 mức chiều cao cho vai riêng. | Hai nhóm sáu mẫu, kiểm tra mặt trước và lưng |
| Z4 · Cự ly | Sáu phối hợp cho đám đông Film. Mức trung dùng chung hình học theo mẫu, cấp vùng lưu xương theo số thành viên. Mức xa dùng ảnh tóc và mắt đơn giản hóa. | Gần, trung, xa, tắt ánh mắt rồi quay lại gần |
| Z5 · Diễn xuất | Hai kiểu lê bước chiếm tổng 35%, đứng chờ 25%, lắng nghe 15%, kéo chân 15%, đảo mắt tìm hướng 10%. Dáng và ngoại hình được chọn độc lập. | Kiểm tra hướng quay đầu, chân trụ, độ trễ phản ứng và hai cảnh mô phỏng |
| Z6 · Nghiệm thu | Dựng 12, 96 và 384 thành viên, kiểm tra ánh sáng ngày, ngược sáng, góc rộng, phản ứng và tua. | Dựng lại cảnh Film có chuyển vai, kiểm tra HyperFrames, xuất và giải mã 420 khung hình |

Mức gần dùng rig đầy đủ. Khi hết chỗ gần, thành viên thường còn trong khoảng trung được vẽ bằng instancing. Vai đã có ngoại hình riêng dùng rig đầy đủ trong phạm vi hiển thị, có thể làm số rig vượt `maxNear`. Ở xa, tóc trở thành mảng màu trên đầu và độ chi tiết quần áo giảm.

## Z13 · Phản ứng trước khi đuổi

Zombie khựng bước, ngẩng đầu nhìn về phía kích thích, nghiêng cổ, xoay vai rồi chuyển trụ và đổ người vào bước đầu. Z14 quyết định đích đến khi nghe động. Z13 diễn động tác theo hướng nhìn và đích đã chọn.

- **Đám đông Film** dùng mốc phát hiện đầu tiên của nhóm có nhịp đuổi. Mỗi con quay đầu trong khoảng 0,18 giây đầu, vai bắt đầu theo sau khoảng 0,1 giây. Thời gian chuẩn bị phụ thuộc góc quay và độ trễ cá nhân. Quay rộng dùng hai cặp bước. Thành viên có tốc độ chỉ định, lịch `targets`, tuyến `flow` hoặc hẹn chuyển vai giữ lịch di chuyển. Đặt `stir: false` trên nhóm để bỏ phản ứng.
- **Vai riêng** tận dụng thời gian trống cuối `z_idle`, hoặc sau khi `z_wander` và `z_shamble` đã đến đích, trước `z_chase` hay `z_run` có đích. Với góc 90° nên chừa 0,83 giây, với 180° khoảng 1,18 giây. Thời gian đến đích giữ nguyên. Cảnh đã vào đuổi ngay từ đầu, thiếu thời gian hoặc có chỉ đạo nhìn, tiếp xúc hay diễn xuất chồng lên nhịp này giữ chuyển động cũ. Có thể tắt bằng `motion.stir: false` hoặc `stir: false` trên đoạn đuổi.

Chạy `node --test pipeline/h3/zombie-reaction.test.mjs pipeline/h3/zombie-acting.test.mjs pipeline/h3/zombie-stride.test.mjs`. Khi xem lại, kiểm tra hai chiều quay, nguồn ở phía sau, bước đầu và tua ngược. Kiểm tra chân vai riêng ở 60 khung hình/giây trên mặt phẳng. Dựng lại cảnh đã đóng gói để lấy engine mới.

## Z14 · Đổi đích theo tiếng động

Zombie đến vị trí phát tiếng lúc sự kiện xảy ra. Nếu nguồn là người đang di chuyển, mỗi tiếng chỉ cung cấp một vị trí. Khi đến gần, zombie dừng lại. Tiếng mới có thể đổi đích. Nhiều tiếng ở cùng một điểm trong bán kính 0,7 m không liên tục bắt zombie quay lại từ đầu.

H3 nhận mốc từ `shots`, FX có tọa độ và thời gian như kính vỡ, vụ nổ và va chạm xe, tiếng đập cửa `booms`, lúc bắt đầu rung cửa `swing.rattle` và hiệu ứng `scene.sfx` có `source`. Khi biên đạo, thêm vị trí vào `staging.json` ở `scenes[].sounds[]`. Ví dụ sau lấy mốc cuối câu cộng thêm 0,15 giây.

```json
{"line":"s1_002","name":"metal-clang","offset":0.15,"length":1.2,"level":-22,"source":[3,0,-2],"radius":12}
```

`source` nhận `[x,z]`, `[x,y,z]` hoặc `{"actor":"lee"}`. Đo trên mặt phẳng x,z theo mét. Bỏ `radius` để dùng mức mặc định theo tên âm. Bỏ cả hai để giữ hiệu ứng chỉ có âm thanh. Không suy vị trí từ nhạc, lời kể hoặc âm thanh đã trộn.

| Nguồn | Bán kính mặc định |
| --- | ---: |
| Thì thầm, bước chân | 4 m, 8 m |
| Rung cửa, đồ vật rơi, sập cửa | 11 m, 12 m, 20 m |
| Tiếng súng, kính vỡ, va chạm xe | 25 m, 28 m, 30 m |
| Tiếng hét, còi, tiếng nổ | 32 m, 55 m, 70 m |

Đây là thông số diễn xuất. Tường giảm tầm nghe còn 45%, cửa đóng còn 60%, mưa còn 75%, giông còn 55%. Các hệ số nhân với nhau. Trong cùng nhịp ưu tiên tỷ lệ bán kính hiệu dụng trên khoảng cách cao nhất.

- **Đám đông** ưu tiên mục tiêu người sống đã được chỉ định trong tầm nhìn. Đường tới tiếng động dùng bộ tránh vật cản và lối qua cửa của nhóm. Thành viên có tốc độ ấn định, lịch đích, luồng qua cửa hoặc hẹn chuyển vai giữ lịch cũ. Tắt đổi đích theo âm bằng `crowds[].hearing: false`.
- **Vai riêng** chỉ dùng phần cuối còn tự do của `z_idle`, `z_wander` hoặc `z_shamble` trên nền phẳng. Giữ nguyên diễn xuất có chỉ đạo, tương tác, chuyển vai và đích hẹn giờ. Z16 thử lối vòng khi đường thẳng bị chặn. Tắt phản ứng với âm bằng `motion.hearing: false`.

Chạy `node --test pipeline/h3/zombie-hearing.test.mjs pipeline/h3/zombie-reaction.test.mjs`. Thử hai tiếng ở hai phía, người rời chỗ sau khi gây tiếng, cửa đóng rồi mở và tua lại qua lần đổi đích. Biên dịch và đóng gói lại cảnh cũ sau khi thêm nguồn.

## Z15 · Tìm kiếm khi mất dấu âm thanh

Khi đến gần nơi phát tiếng trong Z14, zombie dừng chân, cúi nhìn, nghiêng đầu nghe rồi quay đầu sang hai bên. Vai xoay theo sau đầu. Mỗi con chọn bên nhìn trước và thời gian tìm từ 3,25 đến 4,05 giây. Cùng một cảnh luôn cho cùng một chuyển động khi tua lại.

- Vai riêng tìm tại chỗ sau khi dừng, kể cả khi bị chặn trên đường thẳng, rồi trở về `z_idle`. Đám đông dùng lối đi hiện có. Nếu không dịch chuyển được quá 16 cm trong 1,6 giây khi đang tiến tới nguồn, thành viên có thể tìm ngay tại chỗ kẹt. Khi hết thời gian, nhóm trở lại lộ trình cũ nếu có.
- Tiếng ở điểm khác có thể cắt ngang động tác và dẫn sang lần quay đầu mới. Đám đông vẫn ưu tiên người sống đã được chỉ định khi nhìn thấy họ. Các tiếng lặp ở cùng một điểm trong lúc tìm không kéo dài động tác. Khi đã thôi tìm, một tiếng mới ở đó có thể khiến zombie nghe ngóng lần nữa.
- Để tắt nhịp tìm kiếm, đặt `motion.search: false` cho vai riêng hoặc `crowds[].search: false` cho nhóm. Không cần sửa cảnh cũ. Dựng lại cảnh để dùng engine mới.

Đây là tìm kiếm tại chỗ trong một cảnh. Zombie không tự suy ra đường người phát tiếng đã đi. Chạy `node --test pipeline/h3/zombie-search.test.mjs` để kiểm tra chuyển động, chân trụ, đổi đích, vật cản và tua lại.

## Z16 · Đường vòng tới nguồn âm

Nếu tiếng kính vỡ phát ra sau vách, zombie quay đầu về nơi phát tiếng rồi chạy theo lối đi được. Hướng nhìn đầu tiên và hướng bước có thể khác nhau. Zombie có thể qua nhiều cửa lệch nhau hoặc vòng quanh bàn. Đến điểm dừng cuối, nó mới bắt đầu tìm kiếm theo Z15. Nghe tiếng mới ở nơi khác sẽ thay phần đường còn lại.

- **Dữ liệu cảnh** dùng nguồn âm Z14 và vật cản có trong mô phỏng. Với `wall_box`, khai báo khoảng mở bằng `openings` hoặc ghép các đoạn vách có chừa lối. Khung cửa trang trí trên tường kín không tạo lối đi. Nếu có cánh cửa, khai báo đúng vị trí và thời gian mở hoặc vỡ.
- **Giới hạn** áp dụng trên cùng mặt phẳng. Khi nhận đích, bộ tìm đường xét tối đa 64 điểm quanh vật cản và hai phía cửa, với đường vòng dài thêm dưới 6 m so với đường thẳng. Z17 kiểm tra thời gian cửa mở. Nếu không có đường khả dụng, vai riêng dừng trước vật cản và nhóm dùng cơ chế di chuyển cũ.
- **Tắt riêng đường vòng** bằng `motion.detour: false` hoặc `crowds[].detour: false`. Đám đông vẫn tránh va chạm và có thể qua cửa theo cơ chế cũ. Các đích hẹn giờ và chuyển vai vẫn giữ lịch.

Chạy `node --test pipeline/h3/zombie-route.test.mjs`. Khi dựng lại, kiểm tra khoảng trống quanh vai và chân lúc qua cửa, kể cả khi có tiếng mới giữa đường.

## Z17 · Chờ cửa mở

Khi tiếng động đến từ phòng bên, zombie ưu tiên lối đi đang thông. Nếu cửa chặn lối, nó đến gần, dừng và nghiêng đầu nghe trong khoảng 3,25–4,05 giây kể từ lúc dừng. Khi cửa mở đủ lâu để đi qua, zombie quay người và đi tiếp tới vị trí đã nghe. Mở cửa không tự tạo tiếng mới. Một tiếng khác có thể đổi đích ngay trong lúc chờ. Nếu đã thôi tìm, nó cần manh mối mới.

Ví dụ cửa mở từ giây 4,8 và mở hết ở giây 5,66. Đặt cửa vào đúng khoảng mở của tường.

```json
{"type":"hinged_door","id":"hall","pos":[0,0,1.85],"rotY":1.5708,"width":1.65,"state":"closed","openAnim":{"openStart":4.8,"openDur":0.86,"openAngle":1.54}}
```

- Với `openAnim`, bộ mô phỏng chờ hết `openDur` và yêu cầu góc mở ít nhất 1,1 radian. Nếu cửa sẽ đóng, bộ tìm đường ước tính thời gian quay và qua cửa trước `closeStart`. Cửa hé hoặc mở quá ngắn không đủ cho lượt đi đó. Lịch `venueDoors` có thể chứa nhiều lần mở và đóng.
- Mốc `openAt` và `breakAt` dùng cho mô phỏng. Khi cần thấy cánh cửa chuyển động trong phim, dùng lịch diễn của đúng loại cửa. Vai riêng đọc thời gian đã có trong cảnh. Đám đông còn nhận được lúc cửa vỡ do sức ép trong mô phỏng của nhóm.
- `search: false` tắt động tác nghe ngóng và cào cửa nhưng vẫn giới hạn thời gian chờ. `detour: false` bỏ cả tìm đường vòng và chờ cửa. Zombie không tự mở khóa hay di chuyển sang tầng khác.

Chạy `node --test pipeline/h3/zombie-route.test.mjs pipeline/h3/crowd-flow.test.mjs`. Kiểm tra cùng mốc trước và sau khi tua, kể cả khi tiếng khác xuất hiện đúng lúc cửa mở.

## Z18 · Cào cửa khi chờ

Khi chạy đến điểm chờ của Z17, zombie vai riêng hãm tay, nghiêng đầu nghe, đưa tay gần cửa lên và cào xuống hai nhịp. Chân vẫn đứng ở điểm chờ. Với vai cao chuẩn, móng chạm cửa khoảng 0,87 giây sau khi dừng và trượt xuống khoảng 22 cm. Chừa ít nhất hai giây trước khi cửa mở để thấy đủ cả hai nhịp.

- Dùng cửa đặc `hinged_door` có `pos` như ví dụ Z17. Cánh cửa phải đóng từ đầu, trong tầm với và mở về phía bên kia. Dời `openStart` đến giây 5,34 nếu zombie dừng ở giây 3,39. Tay rút khi cánh bắt đầu chuyển động. Zombie vẫn chờ cửa mở đủ rộng mới đi tiếp.
- Tiếng mới ở nơi khác có thể ngắt cử chỉ. Zombie không tự mở khóa hoặc làm cửa vỡ. Z19 tự phối tiếng cào theo mốc tay tiếp xúc.
- Cửa kính, cửa hé, cửa có `crowdBreak`, cửa ngoài tầm tay và vai có chỉ đạo tay riêng giữ hành vi cũ. Đám đông vẫn chờ theo Z17. Dùng `motion.scratch: false` để chỉ tắt động tác tay.

Chạy `node --test pipeline/h3/zombie-scratch.test.mjs`. Xem góc bên từ bước chạy cuối tới khi buông tay. Kiểm tra cả lúc nghe tiếng khác và khi tua ngược qua mốc mở.

## Z19 · Tiếng cào thu hút đám đông

Auto-Foley lấy hai nhịp kéo móng từ Z18, sau lúc dừng khoảng 1,01 và 1,57 giây. Mỗi nhịp chỉ phát khi tay thực sự chạm cửa. Nếu cửa bắt đầu mở, zombie đổi đích hoặc rời cảnh, âm dừng theo động tác. Nhịp ngắn hơn 0,08 giây được bỏ qua.

Để đám đông nghe thấy tiếng cào trong bán kính sáu mét, đặt trường sau trong `motion` của zombie **đang cào**.

```json
{"scratchRadius":6}
```

- **Phản ứng** mặc định tắt khi bỏ trường này hoặc đặt bằng 0. Bán kính tính bằng mét trước khi xét mưa, vách và cửa. Zombie trong nhóm quay đầu rồi tiến đến nơi móng chạm cửa. Chúng không biết nguồn âm đầu tiên nằm ở đâu. Tuyến cố định và `hearing: false` giữ hiệu lực.
- **Âm cho khán giả** dùng bản thu gỗ khi cửa có `impactMaterial: "wood"` hoặc bề mặt gỗ, còn lại dùng kim loại. Có thể tắt riêng tiếng cào tự phối bằng `foley: false` trên cửa. Mức âm của bản phối và bán kính nghe độc lập. Với cảnh đã có âm cào đặt tay, Auto-Foley bỏ các nhịp trùng. Tránh đặt thêm nguồn âm có vị trí cho cùng một nhịp.
- **Kiểm tra** bằng `node --test pipeline/h3/zombie-foley.test.mjs`, rồi chạy `node pipeline/h3/fx-foley.mjs <thư-mục-cảnh> --report` và `node pipeline/h3/crowd-check.mjs <thư-mục-cảnh>`. Xem lại khi tắt bán kính, khi tua ngược và khi cửa mở giữa chừng.

## Z20 · Vai riêng nghe tiếng cào

Ví dụ, một zombie nghe kính vỡ sau vách rồi cào cửa. Hai con ở xa chỉ nghe được tiếng móng. Chúng quay đầu về phía cửa, xoay người, chạy đến hai bên khung và nghiêng đầu nghe. Khi cửa mở, chỉ con đã nghe kính vỡ biết phải đi tiếp về đâu.

- Đặt `motion.scratchRadius` trên vai cào như ở Z19. Vai riêng đang rảnh trong tầm nghe tự phản ứng. Đặt `motion.hearScratches: false` trên vai nghe để bỏ qua riêng tiếng cào và vẫn nghe âm khác.
- Vai đã có lịch cào, tương tác được dàn sẵn hoặc đang theo đuổi âm trực tiếp giữ mục tiêu. Tiếng mới trực tiếp có thể đổi hướng vai đang chạy đến cửa. Hai nhịp cào cùng chỗ chỉ gây một lần quay đầu. Vai nghe không cào nối tiếp.
- Mỗi phía cửa có sáu điểm dừng thử, ngoài tầm quét của cánh cửa. Các vai chọn theo thứ tự ID, tránh điểm đã có người hoặc đã được chọn. Nếu hết chỗ hoặc hết đường đi, vai giữ chuyển động cũ. Khi nhiều tuyến giao nhau, vẫn cần xem lại khoảng cách giữa các vai dọc đường.
- Chạy `node --test pipeline/h3/zombie-listeners.test.mjs` để kiểm tra thời điểm quay, chân trụ, tua ngược, đường bị chặn và thứ tự các vai.

## Kết quả đo tại 1280 × 720

Đo trên WebGL trong cảnh thử riêng. Mỗi dòng lấy trung vị 7 lần cập nhật và vẽ ở góc ban ngày sau khi khởi động, có đồng bộ bằng `readPixels`. Cấu hình thử dùng `maxNear = 16`, `lodDist = [8, 80]`, `midDist = 19` để thấy đủ ba mức. Số lượng là số thành viên chuyển cho bộ dựng, có thể bao gồm người ngoài khung hình.

| Bản | Gần / trung / xa | Tam giác | Lượt vẽ | Texture xương (byte) | ms/khung |
| --- | --- | ---: | ---: | ---: | ---: |
| V3 · 12 | 12 / 0 / 0 | 1 003 618 | 159 | 25 472 | 3,7 |
| Trước · 96 | 16 / 80 / 0 | 7 591 582 | 216 | 608 256 | 8,3 |
| V3 · 96 | 16 / 80 / 0 | 3 677 106 | 273 | 203 968 | 10,2 |
| Trước · 384 | 16 / 155 / 213 | 14 223 114 | 234 | 2 433 024 | 12,9 |
| V3 · 384 | 16 / 154 / 214 | 6 484 226 | 291 | 815 552 | 15,4 |

Ở 384 thành viên, số tam giác giảm khoảng 54% và dung lượng texture xương giảm 66,5%. Số lượt vẽ tăng 57 và thời gian trung vị tăng 2,5 ms. Nếu cần tối ưu tiếp, ưu tiên gộp lượt vẽ ở mức trung rồi đo lại cùng góc máy. Phép đo chỉ tính bộ nhớ của texture xương, chưa đo tổng VRAM hay tốc độ xuất cả tập. Bản đối chiếu được lưu trước cả một số thay đổi song song của rig người sống.

Hai cảnh mô phỏng 60 và 66 thành viên có 0 khung lệch khi tua và 0 cặp dưới ngưỡng khoảng cách của bộ kiểm tra. Ở cảnh Film chuyển vai, khung 9,95 giây trước và sau khi tua khớp hoàn toàn. Trong ba bài đo WebGL, độ lệch lớn nhất khi trở về góc ban ngày là 1/255.

## Chạy lại

Từ thư mục gốc, chạy các kiểm tra sau.

```powershell
node --test pipeline/h3/zombie-*.test.mjs pipeline/h3/character-*.test.mjs pipeline/h3/film-*.test.mjs pipeline/h3/cutaway-extension.test.mjs
node pipeline/h3/crowd-check.mjs episodes/_h3_crowd_test
node pipeline/h3/crowd-check.mjs episodes/_h3_crowd_living_test
```

Bộ hình, dữ liệu đo, bản sao cảnh thử và video nằm trong thư mục cục bộ `scratchpad/h3-z3-review/` ngoài Git. Khi còn thư mục này, có thể chạy lại từng phép đo GPU bằng các lệnh sau, thay `Z6-384` bằng `Z6-12` hoặc `Z6-96` theo quy mô.

```powershell
node pipeline/lib/gpu-guard.mjs run --what "H3 Zombie 384" -- python scratchpad/h3-z3-review/review.py Z6-384
node pipeline/lib/gpu-guard.mjs run --what "H3 Zombie movie" -- python scratchpad/h3-z3-review/reel.py
```

Video duyệt 14 giây gồm nhóm 12, cảnh chuyển vai và biến đổi trong nhà, nhóm 96 rồi nhóm 384. Các cảnh đám đông dùng nền thử để dễ so sánh dáng. Các tập đã xuất vẫn giữ nguyên. Biên dịch lại để áp dụng lựa chọn ngoại hình tự động mới cho vai chưa được chốt.
