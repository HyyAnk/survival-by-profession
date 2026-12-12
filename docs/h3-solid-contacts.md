# H3 · Tiếp xúc giữa người, zombie và đồ vật

S3 bật `motion.solidContacts` khi biên dịch cảnh mới. Cảnh 1 của E902 giữ bản G làm mốc cho [bản H](h3-e902-phase6.md). Bản F của [đợt 5](h3-e902-phase5.md) được giữ để đối chiếu. G giữ nguyên diễn xuất đã dàn, bản thu, 29 cú máy và các khoảng tiếp xúc của F. Bản lưu cũ thiếu cờ này giữ cách xử lý cũ. Khi chuyển một cảnh viết tay sang quy tắc mới, bật cờ cho toàn bộ nhân vật có `motion` rồi dựng lại.

## Quy tắc từ 12/12/2026

| Cặp tiếp xúc | Độ chồng cho phép |
| --- | ---: |
| Hai zombie còn hoạt động | Tối đa 10% đường kính phần mỏng hơn |
| Người với người hoặc zombie | 0% |
| Một bên đã chết hay ở trạng thái bất động `dead_closed` | 0% |
| Nhân vật với vật thể rắn | 0% |

Quỳ, bò hoặc ngã không tự động có nghĩa là đã chết. H3 theo dõi thời điểm chết khi biên dịch hành động, các khoảng biểu cảm `dead_closed` và tư thế `z_dead_still`. Quy tắc cũ phụ thuộc tư thế đứng, nằm hoặc giẫm lên cơ thể chỉ còn dùng cho dữ liệu cũ.

## Cách dựng

- `contact-shells.js` mô phỏng thân, vai áo, đầu và các chi bằng khối cầu hoặc đoạn thẳng có bán kính. Các vật thể đã đăng ký trong cảnh dùng hộp thẳng, hộp xoay, mặt đỡ hoặc cánh cửa theo góc mở.
- Với `hinged_door`, chỉ ô đã khoét (`glass`) và bỏ kính (`openHatch: true`) mới cho phép đưa tay qua. Bộ giải dùng kích thước thực của bốn phần cánh cửa bao quanh ô và tay nắm, cùng xoay theo bản lề. Kính trong (`clearGlass`) vẫn chặn tay. Không tắt va chạm của cả cửa để mở khe.
- `contact-hands.js` kiểm tra nhiều điểm dọc bàn tay, xoay bàn tay mở dọc theo bề mặt và giải lại khuỷu tay. Điểm chống sàn chịu lực và kiểu cầm có ràng buộc riêng được ưu tiên. Đường từ vai tới tay được kiểm tra với cả cánh cửa mỏng.
- `contact-frame.js` đối chiếu đầu, ngực và hông sau khi các nhân vật cùng nghiêng người. Sau đó H3 kiểm tra lại tay theo tư thế của cả hai bên. Mỗi lần tua đến một khung đều tính từ chuyển động gốc.
- Với đồ vật, độ chính xác phụ thuộc vào khối va chạm đã đăng ký. Vật trang trí thiếu khối va chạm, từng ngón tay, nếp áo, cẳng tay giao nhau và các tư thế do bước gắn đạo cụ sửa sau đó vẫn cần kiểm tra hình. Mức cho phép 0% là quy tắc của bộ giải. Nó không bảo đảm mọi tam giác trên mô hình đều tách rời.

## Dựng và kiểm tra

```powershell
node pipeline/run.mjs demo H3-E902 --scene 1 --workers 3
if ($LASTEXITCODE) { throw 'Demo failed' }
$env:H3_DEMO_TAKES = 'episodes/_h3_demo_s1-XXXXXX/takes'
node --test pipeline/h3/pilot/solid-take.test.mjs pipeline/h3/pilot/hatch-contact.test.mjs
if ($LASTEXITCODE) { throw 'Contact tests failed' }
node pipeline/h3/validate.mjs "$env:H3_DEMO_TAKES/G"
Remove-Item Env:H3_DEMO_TAKES
```

Thay `XXXXXX` bằng hậu tố của thư mục vừa dựng. Kiểm thử dùng 2.429 khung ở 30 hình/giây. Mỗi bàn tay trong một khoảng `hold` được tính một lần mỗi khung, bỏ qua lúc đặt và rút tay. Các điểm từ cổ tay tới đầu ngón có bán kính kiểm tra 1,6 cm theo tỷ lệ nhân vật. Một lượt bị tính khi ít nhất một điểm lấn vào vùng đại diện của người đang được giữ quá 1 mm. Ngưỡng này dùng để báo sai số đo.

Trên E902 có 9.874 lượt đo. F vượt ngưỡng 9.855 lượt, G không còn lượt nào. Cả hai có 92 khung chống tay phải chịu lực. Đây là phép kiểm tra mô hình khớp, không phải số lỗi nhìn thấy trên phim. Kiểm tra thêm ảnh ở giây 8–10, 22–24, 30–32, 34–35 và 38–40. Bài thử riêng kiểm tra mặt bàn, hộp xoay, cánh cửa mỏng và trường hợp đích bàn tay nằm sau vật cản.

Phép thử khe cửa dùng chính mô hình `cell_hatches` và nhân vật `dead5` trong G. Ở cả năm khoảng vươn tay, bỏ qua lúc đưa tay vào và rút ra, cẳng tay phải đi qua cả hai mặt cửa, cổ tay vượt mặt ngoài và đầu ở sau cửa. Xem cận cảnh tại 25,2–29,35 giây. Khi sửa kích thước ô, cần kiểm tra lại khoảng hở với mép cửa.
