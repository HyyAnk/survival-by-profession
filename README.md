# Survival by Profession

H3 dựng video 3D khung ngang 16:9 cho các tập mới trong thế giới zombie W01. H2 chỉ dùng để bảo trì các tập đã hoàn thành.

[Hướng dẫn cho agent](agent-system/START_HERE.md) · [Bản đồ hệ thống](agent-system/SYSTEM_MAP.md)

Bạn có thể viết, đọc và góp ý kịch bản ngay trong project này. [Script Room](agent-system/domains/script-room.md) giữ các phiên bản và quyết định ở kho riêng. Khi đổi cuộc trò chuyện, nêu mã tập để tiếp tục.

Mở [Mo Script Room.bat](<Mo Script Room.bat>) để đọc trọn đề cương, góp ý và so sánh các bản sửa trong [thư viện tại máy](http://127.0.0.1:4327/#library).

## Quy trình H3

Dùng Node.js, Python và FFmpeg. Cài thư viện Node bằng `npm ci --prefix pipeline`. Dữ liệu tập phim và tài nguyên sản xuất được lưu riêng trên máy.

Kịch bản cần có `status: locked`, `production_method: H3` và mã truyện dạng `H3-E###`. Ví dụ dưới đây dùng mã minh họa H3-E999. Thay mã và đường dẫn bằng tập cần dựng.

```powershell
node pipeline/ingest.mjs --file H3-E999_script_final.md
node pipeline/run.mjs status H3-E999
node pipeline/run.mjs voice H3-E999
node pipeline/run.mjs compile H3-E999
node pipeline/run.mjs build H3-E999
node pipeline/run.mjs snapshot H3-E999 --chunk p01
node pipeline/run.mjs render H3-E999 --dry-run
node pipeline/run.mjs render H3-E999
```

Kiểm tra `h3/compile_report.md` và ảnh chụp trước khi render. Bản hoàn chỉnh nằm trong `renders/<ID>_final.mp4` của tập. Theo dõi tiến độ ở `renders/production.json`. Khi cần [tạm dừng và tiếp tục](docs/render-patch-cache.md#h3-production-optimization), dùng `--max-blocks N` rồi chạy lại `render` để hoàn tất. Xem [kiến trúc H3](docs/h3-architecture.md), [quy trình nhập kịch bản](docs/episode-start.md) và [cách cập nhật bản render](docs/render-patch-cache.md).

## Công cụ

- Mở `Mo Dashboard.bat` hoặc chạy `node pipeline/run.mjs dashboard` để xem [tiến độ sản xuất](http://localhost:4317).
- Mở `Mo H3 Viewer.bat` để kiểm tra cảnh. Xem [lộ trình World Atlas](docs/world-roadmap.md) trước khi cập nhật bản đồ.
- Với tập H2 đã hoàn thành, xem [hướng dẫn H2](pipeline/h2/H2_SHOT_GUIDE.md). Chỉ dùng `--legacy-h2` khi nhập lại kịch bản H2.

## Thư viện âm thanh

`channel/audio/` — xem bằng `node pipeline/audio-lib.mjs list`.

- **Key ElevenLabs:** mỗi dòng một key trong `ref & docs/.secrets/Eleven-lab-api-key.txt`. Mỗi key = một luồng,
  việc chia round robin; thêm key là thêm luồng. Key lỗi xác thực / hết credit / không đủ gói tự bị loại,
  việc của nó chuyển sang key khác. Log chỉ ghi số thứ tự key (#1, #2…), không bao giờ in key.
- **Bộ âm thanh kênh (tạo một lần):** `node pipeline/audio-lib.mjs seed --sfx-only` (~40 SFX/ambience) và
  `seed --loops` (12 đoạn nhạc nền 30 giây lặp liền mạch, 2 biến thể × 6 mood, luân phiên A/B khi dựng).
  Khi có key gói trả phí: `seed --music-only` tạo nhạc dài bằng Music API (gói free không dùng được Music API).
- **Nhạc nền chính (Lyria 3 Pro qua OpenRouter):** `node pipeline/audio-lib.mjs lyria` tạo nhạc từ
  `channel/audio/gemini_music_prompts.json` (prompt ngắn: mood + nhạc cụ + BPM), 4 luồng song song, ~$0.08/bài.
  Hiện có 24 bài × 9 mood: curious, tension, suspense, somber, warm, hopeful, calm, climax, ending.
  Mỗi bài khi nhập được cắt im lặng, nén nhẹ, chuẩn hóa −16 LUFS; bài dày ở dải giọng nói tự hạ `gain`.
  Key: `ref & docs/.secrets/Openrouter-key.txt`.
- **Theo từng tập:** `node pipeline/audio-lib.mjs fill E###` tự tạo các SFX mà kế hoạch shot cần nhưng thư viện
  chưa có, rồi lưu lại để tập sau dùng lại.
- Ambience (`amb-…`) chạy lặp liền mạch dưới cả cảnh; nhạc ngắn hơn đoạn được nối crossfade 4 giây; nhạc tự hạ
  khi có giọng đọc và nâng lên ở khoảng lặng / thẻ chương.
- Vẫn có thể thêm file của bạn vào `channel/audio/bgm/<mood>/` hoặc `sfx/<loại>/` rồi `audio-lib.mjs scan`.
