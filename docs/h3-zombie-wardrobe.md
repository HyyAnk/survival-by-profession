# H3 Film · Trang phục và nhận diện zombie

Bản mở rộng [Zombie V3](h3-zombie-v3.md) cho rig D. Khi một người đổi trạng thái trong cảnh, khuôn mặt, bàn tay và dáng thay đổi theo clip. Tóc, chiều cao, trang phục và phụ kiện thuộc về nhân vật. [WP2](h3-character-v3.md#wp2--diễn-tiến-trang-phục) có thể cập nhật phụ kiện khi vai còn sống.

## Vai có tên

**Nhân vật chính H3** mặc đồng phục hoặc màu phù hợp với nghề. Không dùng vàng làm màu nền cả áo. Giữ màu vàng của mũ, đồng hồ và chi tiết nghề nghiệp. Ví dụ ở H3-E047, Evan mặc đồng phục xanh đậm dài tay. Cụm `yellow stopwatch` mô tả đạo cụ. Không lấy màu của nó cho áo. Tên nghề hoặc chiếc mũ riêng lẻ không tự thêm trang bị.

Khi mô tả có đồng phục, S3 dùng mẫu đồng phục phù hợp nếu có. Nếu màu áo chính bị gán vàng, S3 ưu tiên màu mẫu, sau đó tra màu nghề trong `channel/h3/wardrobe.json` và bảng trang phục, cuối cùng dùng xám xanh trầm khi không có mẫu. `yellowStripe` thể hiện một dải vàng nhỏ khi mô tả nêu sọc hoặc viền vàng. Bộ chữa cháy giữ sọc riêng. Kiểm tra `cast.actors.you` trước khi đóng gói. Nếu gặp `HERO_WARDROBE`, biên dịch lại cảnh cũ, đối chiếu mô tả gốc và xem ảnh sau khi dựng. Chạy `node --test pipeline/h3/compile/hero-wardrobe.test.mjs`.

Giữ cùng ID trong danh sách nhân vật của một tập. Ví dụ trong phần `supporting` của tập H3, Mia mất kính và áo bị bẩn tại giây 1,5 của cảnh 1.

```yaml
supporting:
  - id: mia
    name: Mia
    who: doctor
    look: black bob, glasses
    outfit: doctor
    wardrobeEvents:
      - scene: 1
        at: 1.5
        damage: 2
        lose: [glasses]
```

- Đặt trạng thái trong CAST như trước. Với một vai được ghi nhận khi còn sống, trình biên dịch dựng lại ngoại hình người sống cho cảnh đã biến đổi và thêm `turned`. Vai có thể xuất hiện ở địa điểm khác. Dữ liệu được tính từ danh sách cảnh của cả tập, kể cả khi dùng `--scenes`.
- Trong `cast.json` viết trực tiếp, đặt `outfit` trên từng vai và dùng `wardrobeEvents` theo giây trong cảnh, bỏ `scene`. Ví dụ `{"outfit":"doctor","hair":"bob","glasses":true,"wardrobeEvents":[{"at":1.5,"lose":["glasses"],"damage":2}]}`. Khi dựng tay cảnh tiếp theo, giữ lại ngoại hình và trạng thái cuối, đặt `zombie: true`, `turned: true` cho vai đã biến đổi.
- `clothingDamage` chấp nhận số nguyên 0–4. D0 nguyên vẹn, D1 nếp nhăn, D2 bẩn và sờn nhẹ, D3 rách rõ, D4 rách sâu. Các bộ mới mặc định D0. Zombie cũ không khai báo trang phục hay mức hư hỏng giữ kiểu quần áo rách trước đây. Không có cơ chế tăng mức theo ngày.
- `lose` nhận `glasses`, `helmet`, `hardhat`, `cap`, `peakedCap`, `chefHat`, `beanie`, `backpack`, `lanyard`, `tie`, `scarf`, `towel`, `stole`, `apron`. Mặc định sự kiện ẩn phụ kiện. Khi vai còn sống, [WP3](h3-character-v3.md#wp3--tháo-và-rơi-mũ) hỗ trợ `motion` cho mũ. Mốc mất phụ kiện do người dựng chỉ định ưu tiên hơn WP2. Hư hỏng vẫn do người dựng đặt. Dữ liệu xuyên cảnh dựa trên số cảnh trong tập. Khi dùng hồi tưởng đảo thứ tự sự kiện hoặc nối sang tập mới, cần kiểm tra lại trạng thái đầu cảnh.
- `zMouth` trên rig Film nhận 0–7 cho miệng hẹp, rộng, lệch hai phía, trễ hàm, răng thưa, hé nhẹ và dài. Nếu bỏ trống, vai riêng lấy mẫu theo ID. Biểu cảm điều chỉnh độ mở của mẫu đó, mắt tắt theo trạng thái hiện có.

## Thư viện trang phục

22 bộ phối từ hình học rig D, vật liệu và phụ kiện. Cổ áo, túi, thẻ trên áo, dải sáng và phần phân màu chân váy được vẽ theo bề mặt vải. Các bộ dùng lại khung xương có sẵn.

| Nhóm | Giá trị `outfit` |
| --- | --- |
| Y tế | `doctor`, `nurse`, `medic`, `patient` |
| Cứu hỏa | `fireCrew`, `fireCoat`, `duty`, `officer` |
| Văn phòng | `office`, `blouse`, `executive`, `formal`, `polo` |
| Dân cư | `pajamas`, `housecoat`, `sleepwear`, `everyday`, `casual`, `commuter` |
| Dịch vụ | `maintenance`, `security`, `cleaner` |

## Phân bổ trong đám đông

**Tối thiểu hai phom áo cùng lúc (15/12/2026)**. Khi có từ hai vai nền cùng xuất hiện, S3 kiểm tra cả khung hình và từng nhóm. Đổi màu, kiểu tóc hoặc tên nghề không tạo phom mới. Chẳng hạn hai bảo vệ vẫn giữ đồng phục và phù hiệu, một người mặc áo dài tay, người kia mặc áo ngắn tay. Nhân vật chính và vai có tên không được tính để bù cho đám đông.

Sau khi chốt camera, `compile/wardrobe-mix.mjs` kiểm tra ở 30 hình/giây, dựa trên hình chiếu thân trên, thời gian vào ra, che khuất giữa người và các mặt chắn chính. Đây là ước lượng hình học. Tường có lỗ mở, tư thế nằm, chi tiết ở xa và vật cản nhỏ cần đối chiếu thêm trên bản render. Bộ dựng chọn một bộ đồ cố định mỗi người cho cả cảnh. Vai riêng lưu trong `cast.json`. Nhóm mô phỏng lưu thay đổi trong `crowds[].wardrobeCuts` theo chỉ số thành viên từ 0. Không thay đồ của thành viên đã chỉ định riêng hoặc đã bàn giao sang vai diễn.

Đọc `stages[].filmQA.wardrobe` và mục Crowd wardrobe trong `compile_report.md`. Khi đóng gói cảnh hoặc Part, hệ thống kiểm tra lại theo camera hiện tại. Nếu còn một phom hoặc không xác định được camera, lỗi `CROWD_WARDROBE` chặn đóng gói. Chỉnh trang phục hoặc góc máy ở nguồn rồi biên dịch lại. Cảnh cũ cần biên dịch lại để có danh sách vai nền riêng. Kiểm thử bằng `node --test pipeline/h3/film-qa.test.mjs pipeline/h3/zombie-context.test.mjs`.

**Màu trang phục theo vai trò.** S3 lấy màu áo của `world.hero.actor` hoặc `you` làm mốc, kể cả khi tắt viền sáng. `compile/wardrobe-colour.mjs` giảm độ sáng và độ bão hòa HSL theo thứ tự vai phụ có tên (12% và 12%), vai phụ thường (20% và 25%), nhóm nền (30% và 32%) và zombie nền (35% và 43%). Đây là mức cơ sở. Sáu màu dân thường dùng mẫu đã chọn, chẳng hạn xanh rêu `#46523D` và đỏ gạch `#603F3C`. Hệ thống hạ thêm màu gần màu nhận diện, giới hạn màu quá sáng và giữ màu vải có độ sáng HSL từ 24% trở xuống. Không đổi da, tóc, khuôn mặt, màu chỉ định trong kịch bản, đồng phục nghề nghiệp hay ngoại hình đã bàn giao.

Đọc `filmQA.colour`, `cast.json` và `crowds[].wardrobeDyes` (chỉ số từ 0, khóa `shirt` và `trousers`). Màu cố định cả cảnh. Đóng gói có kiểm tra sẽ chụp tối đa sáu hình mỗi cảnh có nhân vật chính và vai khác cùng hiện rõ, ưu tiên nhóm đông và người đứng gần máy. Hệ thống đo độ sáng và độ đậm màu ở vùng thân trên, so với nhân vật chính và áp dụng ngưỡng chặt hơn cho người ở tiền cảnh. Nếu cần, hệ thống chỉ chỉnh màu trong bản đóng gói, rồi chụp lại cùng mốc một lần. Khi chụp lại thất bại, khôi phục dữ liệu trước lần chỉnh và báo lỗi.

Xem `video/wardrobe-review.json` để biết mốc, vai, điểm đo và cảnh báo còn lại. `review` cần xem ảnh vì có màu nổi bật hoặc không đo được do che khuất. Đây là kiểm tra mẫu, không đo mọi pixel ở mọi khung hình. Bỏ qua các mốc bị thẻ chữ che toàn màn hình, kể cả khi Part cắt hoặc đổi tốc độ cảnh. Không có báo cáo khi không có mẫu phù hợp, khi dùng `--skip-check` hoặc cảnh cũ chưa có `filmQA.colour`. Biên dịch lại cảnh cũ để áp dụng. Kiểm thử bằng `node --test pipeline/h3/wardrobe-review/colour.test.mjs`.

Với người sống chưa có mô tả riêng ở địa điểm chưa có bảng trang phục, S3 dùng nhóm `civilian`. Các vai nền trong `cast.json` nhận kiểu tóc, màu tóc và màu áo theo nhóm và thứ tự thành viên. Bảng có 12 kiểu tóc và 7 màu tóc. Bảo vệ và cảnh sát mặc đồng phục. Vai có tên, ngoại hình đã giao và zombie giữ quy tắc riêng.

Trong H3 Film, nhóm lớn và người sống thêm qua `staging.json` dùng tối đa hai mẫu tóc cho mỗi kiểu áo và mức hư hại. Màu vải thay đổi theo người. Chuyển thành vai riêng qua `handoffs` giữ lại ngoại hình. Biên dịch và đóng gói lại để áp dụng cho cảnh cũ.

Trình biên dịch dùng loại địa điểm và phòng xuất phát để chọn nhóm trang phục cho diễn viên nền. Mô tả nghề cụ thể như `nurses` hoặc `firefighters` được ưu tiên. Vai có tên không tự đổi nghề theo phòng. Khi viết trực tiếp `scene.crowds[]`, có thể chỉ định `wardrobe` cho nhóm, `outfit` cho cả nhóm hoặc một thành viên. Ví dụ dưới đây cố định bác sĩ ở vị trí đầu và để máy chọn hai vai tiếp theo.

```json
{
  "id": "triage",
  "wardrobe": "ward",
  "seed": 77,
  "members": [
    {"pos":[-1,0], "outfit":"doctor", "clothingDamage":2},
    {"pos":[0,0]},
    {"pos":[1,0]}
  ]
}
```

| Địa điểm | Các giá trị `wardrobe` | Ví dụ về phân bổ |
| --- | --- | --- |
| Bệnh viện | `hospital`, `ward`, `nurses`, `waiting` | Buồng bệnh 55% bệnh nhân, quầy điều dưỡng 55% điều dưỡng |
| Trạm cứu hỏa | `fire_station`, `bay`, `bunk` | Gara 65% trang phục bảo hộ, phòng nghỉ ưu tiên đồ trực và đồ thường |
| Văn phòng | `office`, `boardroom`, `lobby` | Phòng họp 40% suit, sảnh 24% bảo vệ |
| Dân cư | `residential`, `bedroom` | Phòng ngủ 65% đồ ngủ và pyjama |
| Người sống ở địa điểm khác | `civilian` | 35% áo thun, 24% hoodie, 23% áo khoác, 18% polo |

Tỷ lệ là trọng số mỹ thuật theo từng nhóm 100 người, nhóm nhỏ có thể khác. Giữ ID, thứ tự thành viên, seed và thứ tự nhóm để tái tạo ngoại hình. Với người cần theo dõi qua nhiều cảnh, chuyển thành vai có ID ổn định. Mỗi bộ đồ nền có hai tổ hợp tóc và miệng để hạn chế số nhóm hình học. Mức gần và trung giữ phom, màu và biểu cảm. Mức xa giản lược hình học, dùng màu áo, mảng tóc, mũ, mắt và dải sáng để nhận diện zombie. Chi tiết nhỏ của áo, phụ kiện và dáng váy giảm ở mức xa. Muốn thay đổi phụ kiện theo thời gian cho một người trong crowd, dùng vai riêng qua `handoffs`.

## Nghiệm thu

| Bước | Kiểm tra đã thực hiện |
| --- | --- |
| Z6.1 | Đối chiếu vai sống và vai đã biến đổi, mũ, bộ đồ có sẵn, chiều cao và chuyển vai |
| Z6.2 | 8 kiểu miệng × 9 nét diễn, đối chiếu mắt nhắm, dựng lại sau khi tua |
| Z6.3 | Cùng hình học trang phục trên người sống và người vừa biến đổi, kiểm tra danh sách GLB |
| Z6.4 | 4 nhóm người sống và zombie, góc trước, nghiêng và sau |
| Z6.5 | Kiểm tra tỷ lệ theo phòng và ưu tiên vai đã có danh tính |
| Z6.6 | D0–D4, mất kính, thẻ, balo, tua ngược và khôi phục xuyên cảnh |
| Z6.7 | 24 thành viên mỗi lần chuyển gần → trung → xa → gần ở 4 địa điểm, kiểm tra số lượng và màu |
| Z6.8 | Năm bản dựng H3 Film, thử tua qua chuyển vai và thay trang phục, đối chiếu biên dịch cảnh lẻ |

Lệnh kiểm tra trên mã nguồn từ thư mục gốc dự án

```powershell
node --test pipeline/h3/*.test.mjs pipeline/h3/compile/*.test.mjs
node pipeline/h3/crowd-check.mjs episodes/_h3_crowd_test
node pipeline/h3/crowd-check.mjs episodes/_h3_crowd_living_test
```

Dữ liệu duyệt cục bộ nằm tại `scratchpad/h3-wardrobe/` ngoài Git. Các cảnh dùng bối cảnh có sẵn, không dựng cả tập. Tổ hợp vai ở hàng trước của video được chọn để dễ so sánh, các vai phía sau dùng phân bổ theo phòng. Bộ kiểm tra riêng `continuity/` có hai cảnh bệnh viện và văn phòng, mỗi cảnh 24 zombie nền. Kiểm tra lại cảnh 2 bằng `--stages-only --scenes 2` cho cùng dữ liệu của Mia. Chi phí render nhiều trang phục trong một cảnh lớn cần đo riêng ở các bước tối ưu tiếp theo.
