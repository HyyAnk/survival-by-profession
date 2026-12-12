# H3-E902 · Diễn xuất toàn cảnh đồn cảnh sát

Mẫu so sánh kéo dài 80,964 giây. Bản A kế thừa diễn xuất đợt 1. Cả hai dùng cùng 27 góc máy đã dựng lại, cùng 19 câu ghi âm và 39 tiếp xúc. Bản B thay đổi diễn xuất thứ cấp. Không dùng đoạn cắt đợt 1 làm phim A.

## Dựng lại

Chạy tại thư mục gốc của nhánh thử, sau khi chuẩn bị nguồn theo [đợt 1](h3-e902-pilot.md). Máy cần có tài nguyên cục bộ H3 và trình dựng WebCodecs trong bản sản xuất.

```powershell
$pipeline = 'F:/1a Cursor Project/Survival by Profession/pipeline'
$env:PATH = "$(Split-Path (py -c 'import sys;print(sys.executable)'));$env:PATH"
$env:SBP_GPU_POLL_S = '2'
node pipeline/h3/pilot/phase2.mjs
node --test pipeline/h3/pilot/*.test.mjs
foreach ($take in 'A','B') {
  $dir = "episodes/_h3_phase2/$take"
  node pipeline/h3/build.mjs $dir
  if ($LASTEXITCODE) { throw "Build failed for $take" }
  node "$pipeline/h3/render.mjs" $dir --workers 3 --fast --out "$take.mp4"
  if ($LASTEXITCODE) { throw "Render failed for $take" }
}
```

Khi xuất hai phim riêng, ghép hình B với âm thanh đã trộn của A. Trình dựng có thể chọn nhạc nền khác nhau giữa hai lần chạy. Dùng cả luồng hình và tiếng của A cho phía trái, chỉ dùng hình của B cho phía phải. Không tăng tốc hay cắt bỏ thời gian.

```powershell
$src = 'episodes/_h3_phase2'
ffmpeg -i "$src/B/renders/B.mp4" -i "$src/A/renders/A.mp4" -map 0:v -map 1:a -c copy -movflags +faststart "$src/B-review.mp4"
```

## Giới hạn của thử nghiệm

- `coverage.mjs` đặt máy thủ công theo bố cục cảnh này. `ensemble.mjs` lấy mốc từ câu thu, chuyển động và trạng thái cửa. Danh sách người có khả năng nhận biết sự kiện, bán kính và một số cử chỉ được chỉ định riêng cho E902.
- `attention.mjs` xét khoảng cách trên mặt sàn, độ trễ cá nhân, tiếp xúc, lời thoại và thời gian hồi phục. Không mô phỏng âm học qua tường hay tự suy ra tầm nhìn. Các quyết định, kể cả lý do bỏ qua, có trong `B/analysis.json` tại `ensemble`. Phần `notes` giữ thông tin nguồn của đợt 1.
- `motion.reach[].path` là danh sách mốc tuyệt đối `{t,pos}` sau `t0`, tăng dần đến tối đa `t1`. Mỗi đoạn nội suy từ điểm trước đó, bắt đầu bằng `target`. Khi không có đường đi, đích cố định giữ nguyên hành vi cũ.
- Kiểm tra vị trí đầu khi có lời thoại dùng xương thực đối với người có đường chuyển động và không ở trên xe. Phần đo thông thường của công cụ kiểm tra máy vẫn dùng chiều cao gần đúng.
- `full-take.test.mjs` kiểm tra 2.429 khung hình bản B ở 30 fps. Đo hông trước khi đứng và hai mặt của ô cửa trong thời gian tay đã vươn ra ổn định, loại trừ chuyển tiếp bắt đầu và kết thúc. Số khung khác biệt từ 5 cm là phép đo xương đầu hoặc bàn tay của một nhân vật đã chọn cho mỗi cú máy. Nó không đo cảm xúc, khả năng nhìn xuyên vật che hoặc tỷ lệ cải thiện chất lượng.
- Chưa áp dụng cho cảnh khác, chưa kiểm tra bàn giao sang cảnh tiếp theo. Có thể bỏ qua bước chuẩn bị mẫu này để tiếp tục quy trình cũ.
