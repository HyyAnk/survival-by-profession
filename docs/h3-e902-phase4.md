# H3-E902 · Đợt 4 · Ánh mắt và điểm tựa

Chạy [lệnh demo](h3-demo.md) để dựng lại từ kịch bản và bản thu. Bản E giữ 29 mốc cắt của C, 19 câu thu, ba câu thoại có khẩu hình và 11 nhân vật. Hai cú máy đổi vị trí tại giây 23,766 và 46,72.

| Mốc | Điểm quan sát |
| --- | --- |
| 17,7–25,2 s | Mắt chuyển hướng, vai ghì lại khi tiếp đất. Máy hạ ngang mặt người ngã. |
| 29,35–34,7 s | Pruitt ngừng bước, nghe và chuyển mắt về phía tiếng động. |
| 41,26–51,4 s | Người nằm cạnh dịch ra xa. Viên cảnh sát chống tay phải, hụt sức rồi chống lần hai để ngồi dậy. |
| 59,13–62,86 s | Ba người ở bàn thở dốc lệch nhịp. |
| 65,61–80,964 s | Biểu cảm và hướng mắt thay đổi theo lượt nói và phản ứng của người nghe. |

## Dùng lại trong cảnh mới

- Trong Film, `scene.actors[id].eyes` chứa các khoảng `{t0,t1,x,y,blink?}` tăng dần, không chồng nhau. Hướng nhìn dùng tọa độ trên hình mặt từ −1 đến 1, chiều dương sang phải và xuống dưới. Độ nhắm mắt từ 0 đến 1. Khi hết khoảng, chuyển động tự nhiên tiếp tục theo thời gian cảnh. S3 tự thêm một lần liếc ngắn cho phản ứng với tiếng cửa đủ điều kiện.
- `compile/arrivals.mjs` chỉ thêm `decelerate` khi đi hoặc chạy tới đích rồi chuyển sang `idle_alert` đủ lâu. Bỏ qua nhân vật bận, đang đi xe hoặc có lớp diễn xuất khác. Không đổi vị trí hay thời gian đến.
- `brace_resist`, `winded` và `floor_brace_rise` có trong thư viện chung. Khi dùng động tác chống sàn, cần đặt đích cổ tay theo mặt sàn và tầm với của nhân vật. Hai điểm tựa, vị trí đèn và hướng máy trong `pilot/phase4.mjs` gắn với phòng tiếp nhận E902.

## Kiểm tra bản vừa dựng

Từ thư mục gốc, đặt biến bên dưới theo thư mục mà lệnh demo vừa in ra. Lệnh hiện xuất phim F của [đợt 5](h3-e902-phase5.md) và giữ dữ liệu E trong `takes/E`. Bài kiểm thử đối chiếu dữ liệu E với kết quả áp dụng đợt 4 trực tiếp lên C trong cùng lần dựng.

```powershell
node pipeline/run.mjs demo H3-E902 --scene 1 --workers 3
if ($LASTEXITCODE) { throw 'Demo failed' }
$env:H3_DEMO_TAKES = 'episodes/_h3_demo_s1-XXXXXX/takes'
node --test pipeline/h3/pilot/phase4.test.mjs pipeline/h3/demo-source.test.mjs
if ($LASTEXITCODE) { throw 'Tests failed' }
node pipeline/h3/validate.mjs "$env:H3_DEMO_TAKES/E"
Remove-Item Env:H3_DEMO_TAKES
```

Kiểm tra khớp ở 30 hình/giây trên cả 2.429 khung. Đo sai số cổ tay trong phần chịu lực của cả hai lần chống, bỏ qua lúc đặt và nhấc tay. Đo khoảng cách hai tâm đầu từ giây 42 đến 51,2 và đối chiếu một số khung khi tua ngược. Phép đo này chưa kiểm tra va chạm toàn bộ bề mặt cơ thể.

Khi so với phim đã xuất ở đợt 3, giữ nguyên tốc độ, dùng chung tiếng của E và tính cả thay đổi của engine từ lần hợp nhất trước. Để tách riêng thay đổi của đợt 4, dựng lại cả `takes/C` và `takes/E` bằng cùng phiên bản engine.
