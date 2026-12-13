# H3 Film · Trang phục và nhận diện zombie

Bản mở rộng [Zombie V3](h3-zombie-v3.md) cho rig D. Khi một người đổi trạng thái trong cảnh, khuôn mặt, bàn tay và dáng thay đổi theo clip. Tóc, chiều cao, trang phục và phụ kiện thuộc về nhân vật. Trang phục chỉ thay đổi khi có chỉ định.

## Vai có tên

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
- `lose` nhận `glasses`, `helmet`, `hardhat`, `cap`, `peakedCap`, `beanie`, `backpack`, `lanyard`, `tie`, `scarf`, `towel`, `stole`, `apron`. Sự kiện ẩn phụ kiện, chưa mô phỏng vật rơi xuống sàn. Mốc mất phụ kiện và hư hỏng do người dựng chỉ định. Dữ liệu xuyên cảnh dựa trên số cảnh trong tập. Khi dùng hồi tưởng đảo thứ tự sự kiện hoặc nối sang tập mới, cần kiểm tra lại trạng thái đầu cảnh.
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
