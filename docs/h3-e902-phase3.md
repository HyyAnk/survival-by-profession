# H3-E902 · Đợt 3 · Chuyển động khi có tiếp xúc

Mẫu dùng bản B đã chuẩn bị ở [đợt 2](h3-e902-phase2.md). Bản C gồm 29 cú máy. Bản D gồm 9 cú máy để quan sát quan hệ giữa các nhóm trong cùng không gian. Cả hai dùng cùng đường chuyển động, tiếp xúc, giọng và mốc sự kiện.

## Dựng lại

Chạy PowerShell ở thư mục gốc của nhánh thử. Cần tài nguyên cục bộ đã nêu ở đợt 2. Biến `$pipeline` chỉ tới bản có trình dựng WebCodecs trên máy sản xuất.

```powershell
$pipeline = 'F:/1a Cursor Project/Survival by Profession/pipeline'
$env:PATH = "$(Split-Path (py -c 'import sys;print(sys.executable)'));$env:PATH"
$env:SBP_GPU_POLL_S = '2'
node pipeline/h3/pilot/phase3.mjs
if ($LASTEXITCODE) { throw 'Preparation failed' }
node --test pipeline/h3/pilot/*.test.mjs
if ($LASTEXITCODE) { throw 'Tests failed' }
foreach ($take in 'C','D') {
  $dir = "episodes/_h3_phase3/$take"
  node pipeline/h3/build.mjs $dir
  if ($LASTEXITCODE) { throw "Build failed for $take" }
  node "$pipeline/h3/render.mjs" $dir --workers 3 --fast --out "$take.mp4"
  if ($LASTEXITCODE) { throw "Render failed for $take" }
}
$src = 'episodes/_h3_phase3'
ffmpeg -i "$src/D/renders/D.mp4" -i "$src/C/renders/C.mp4" -map 0:v -map 1:a -c copy -movflags +faststart "$src/D-review.mp4"
```

Bản phát hành dùng tiếng của C cho cả C và D. Trình dựng riêng từng bản tự chọn nhạc và số tiếng bước chân theo những gì xuất hiện trước máy quay. Bản phối dùng chung giữ nguyên nhịp khi chuyển giữa hai phim.

## Các điểm cần kiểm tra

- `weight.mjs` lấy hướng từ hai điểm đứng, ghép hai đoạn giữ vai liền nhau thành một ràng buộc mỗi bên, đồng bộ thời điểm ngã, sau đó trả nhân vật về đường cũ. Từ lúc khuỵu gối tới tiếp đất, máy giữ liên tục chuyển động của cặp chính. Các nhịp chao vai, dội nhẹ, cố ngồi dậy và ngập ngừng dùng lớp cộng trong `clips/balance.js`.
- `phase3.mjs` dựng thêm tiếng túm vải, đế giày trượt và hai tiếng vải cọ sàn. Tiếng tiếp đất của cơ thể và đầu gối do H3 sinh sẵn. Mốc của các lớp mới nằm trong `analysis.json` tại `marks` và `cues`.
- `edits.mjs` chỉ đổi góc nhìn. Bản D giữ toàn cảnh phòng tiếp nhận từ 5,5 tới 25,2 giây và từ 29,35 tới 51,4 giây. Phòng khác có góc riêng. Tường được cắt theo phòng khi máy nằm ngoài bối cảnh.
- `weight.test.mjs` đo từ cổ tay bên trái đến tâm vai phải và ngược lại, ở 30 hình/giây. Khoảng cách này gồm độ dày cơ thể và độ lệch điểm đặt tay. Giá trị nhỏ hơn chỉ có ý nghĩa khi đối chiếu cùng loại tiếp xúc và kiểm tra hình. Không cố đưa tâm cổ tay trùng tâm vai.
- Phép kiểm tra cuối cảnh biên dịch hai bản độc lập, đọc bản C theo thứ tự phát và bản D từ cuối ngược lại trong 90 khung. Mỗi người có bảy điểm được đối chiếu gồm đầu, ngực, hông, hai bàn tay và hai cổ chân. Phép thử này đánh giá khả năng phát lại. Chưa kiểm tra việc một người dựng khác nối thêm ba giây nội dung sau cảnh.
- Để so riêng diễn xuất, dùng lại cấu hình C, thay `actors` và `contacts` bằng dữ liệu B. Xuất từng khoảng khung hình [531, 756), [1238, 1402) và [1774, 1886) ở 30 hình/giây. Ghép song song với đúng ba khoảng đó của C. Độ dài 501 khung. Đây là bản đối chứng riêng với cùng máy quay.

Phần dàn cảnh và góc máy gắn với E902. Chưa có bộ giải va chạm tổng quát. Mẫu không tự thay đổi câu chuyện, môi trường dùng chung hoặc cách dựng các cảnh khác.
