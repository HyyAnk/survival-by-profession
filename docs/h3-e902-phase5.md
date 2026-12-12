# H3-E902 · Đợt 5 · Điểm tiếp xúc và chuyển chân trụ

[Lệnh demo](h3-demo.md) dựng bản F từ [bản E](h3-e902-phase4.md), giữ dữ liệu F trong `takes/F` rồi tạo [bản G](h3-solid-contacts.md) làm mốc cho [đợt 6](h3-e902-phase6.md). Cả ba dùng cùng 29 cú máy, 11 nhân vật, bản thu 80,964 giây, lời thoại và thời điểm tiếp xúc. Khi xuất riêng, nhạc và tiếng động tự sinh có thể khác nhau.

## Thay đổi

- Cảnh mới do S3 biên dịch bật `motion.contactBalance`. Khi hai đầu gặp nhau, engine giữ nguyên bán kính vùng đầu và tăng mức tách hai người. Phần thân vẫn có thể ép vào nhau. Bản cũ thiếu cờ này giữ chuyển động trước đây.
- Khi nhân vật đứng hoặc đi chậm rồi đổi hướng gắt trên mặt phẳng, `turn-steps.js` tìm khoảng chân tự do và chuyển chân trụ trước khi nhấc chân còn lại. Bộ dựng giữ nguyên các khoảng đã ghim chân, ưu tiên vị trí bàn chân do người dựng chỉ định và bỏ qua chuyển động trên xe. Quỹ đạo được tính trước để tua ngược vẫn cho cùng kết quả.
- Riêng E902, `pilot/phase5.mjs` chỉnh khoảng cách lúc khuỵu cạnh ghế, nhịp ghì vai và vị trí ba người ở bàn. Người giữ khuỷu tay hạ gối sớm hơn để theo kịp cánh tay đang hạ xuống.

## Kiểm tra

Chạy từ thư mục gốc. Thay `XXXXXX` bằng hậu tố của thư mục vừa tạo.

```powershell
node pipeline/run.mjs demo H3-E902 --scene 1 --workers 3
if ($LASTEXITCODE) { throw 'Demo failed' }
$env:H3_DEMO_TAKES = 'episodes/_h3_demo_s1-XXXXXX/takes'
node --test pipeline/h3/pilot/phase5.test.mjs
if ($LASTEXITCODE) { throw 'Tests failed' }
node pipeline/h3/validate.mjs "$env:H3_DEMO_TAKES/F"
Remove-Item Env:H3_DEMO_TAKES
```

Đo ở 30 hình/giây trên 2.429 khung của mỗi bản. Mỗi cặp nhân vật được tính riêng trong từng khung.

| Phép đo | E | F |
| --- | ---: | ---: |
| Độ chồng lớn nhất giữa hai khối cầu đại diện cho đầu | 14,91 cm | 2,30 cm |
| Số lần hai khối cầu chồng quá 1 cm | 211 | 3 |
| Khoảng cách lớn nhất từ cổ tay đến điểm giữ ở bàn | 61,4 cm | 17,7 cm |
| Khoảng cách lớn nhất từ cổ tay đến vai cạnh ghế, giây 20–25,2 | 16,7 cm | 18,2 cm |
| Số lần cổ chân di chuyển nhanh sát sàn | 224 | 143 |
| Tổng quãng đường của các lần trên | 8,72 m | 4,99 m |
| Số khung chống tay phải chịu lực | 92 | 92 |

Ở bàn và lúc chống sàn, phép đo bỏ qua đoạn đặt và rút tay. Khoảng cách tới tâm khớp tính cả độ dày cơ thể. Tại ghế, khoảng cách cực đại tăng 1,5 cm khi giãn hai người để tránh chồng đầu. Cần xem thêm hình ở giây 22–24.

Mỗi cổ chân được tính riêng khi dịch ngang trên 2 cm giữa hai khung liên tiếp, cả hai lần đều thấp hơn 4,8 cm nhân với tỷ lệ nhân vật và hông cao ít nhất 52 cm. Chỉ số này có thể tính cả bước chân chủ ý. Các phép đo khớp và khối cầu chưa kiểm tra hết bề mặt cơ thể.
