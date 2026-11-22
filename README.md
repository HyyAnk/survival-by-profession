# Survival by Profession — Hệ thống sản xuất video

Biến kịch bản đã khóa trên Google Drive thành video hoàn chỉnh (hình minh họa AI, giọng đọc
Kokoro, SFX, nhạc nền) dựng bằng HyperFrames, theo phong cách video tham chiếu
*POV: You Are a Soldier in World War 2*.

## Cách dùng

Khi kịch bản đã khóa (`E###_script_final.md` có `status: locked` trong folder tập trên Drive),
chỉ cần nói với Claude trong thư mục này:

> dựng video E001

Claude sẽ tự làm theo `CLAUDE.md`: tải kịch bản (chỉ đọc Drive) → giọng đọc → cắt shot → lên
prompt từng khung hình → tạo nhân vật + ảnh (10 luồng) → dựng HyperFrames → mở Studio cho bạn
xem → render khi bạn đồng ý.

Lệnh tay (nếu muốn tự chạy từng bước):

```bash
node pipeline/run.mjs status E001
node pipeline/run.mjs voice E001
node pipeline/run.mjs images E001
node pipeline/run.mjs build E001
node pipeline/run.mjs preview E001
node pipeline/run.mjs render E001
```

## Quy trình

| Bước | Script | Kết quả |
|---|---|---|
| 1. Ingest | `ingest.mjs` | Bản sao kịch bản khóa + `episode.json` (kiểm tra 7 đoạn, tag, Situation Bar) |
| 2. Giọng đọc | `tts.py` | Kokoro-82M (model của HyperFrames), từng câu → `narration.wav` + `timeline.json` |
| 3. Cắt shot | `plan.mjs` | Shot cắt đúng ranh giới câu (~5.5 s/shot như video mẫu), khung `cast.json`/`shots.json` |
| 4. Lên shot | Claude + `SHOT_GUIDE.md` | Ngoại hình nhân vật, địa điểm, prompt từng khung, camera, SFX |
| 5. Ảnh | `images.mjs` | Sheet nhân vật → ảnh shot dùng sheet làm tham chiếu; Nano Banana 2.1 (3 ảnh tham chiếu) → GPT-Image-2.5-Flare → GPT-Image-2.5-Sunburst (2 ảnh tham chiếu) |
| 6. Dựng | `build.mjs` | Project HyperFrames: mỗi đoạn 1 sub-composition, Ken Burns, overlay, SFX, nhạc nền có ducking |
| 7. Render | `render.mjs` | MP4 1080p30, âm lượng chuẩn −14 LUFS, file ghi chú YouTube kèm chapter |

## Thống nhất phong cách toàn kênh

- `channel/style/style.json`: prompt phong cách chung, "look" của từng thế giới (Zombie / AI / Alien),
  mood từng đoạn, từ vựng góc máy. Mọi tập dùng chung.
- `channel/style/anchors/`: ảnh chuẩn style + bối cảnh 3 thế giới + sheet thiết kế zombie / robot / alien
  (dùng làm tham chiếu để zombie các tập giống hệt nhau).
- Mỗi tập: sheet nhân vật riêng (`episodes/<tập>/cast/`) được truyền làm ảnh tham chiếu cho mọi shot có nhân vật đó.
- Overlay cố định của kênh: Situation Bar (hộp giấy trắng, chữ máy đánh), thẻ chương "DAY 1",
  tab "FILE NOTE", dải "LESSON", bảng Scorecard có con dấu. Font League Gothic + IBM Plex Mono.

## Chi phí và tốc độ (đo trên tập thử E000)

- Ảnh 2K (2752×1536): 150đ/ảnh. Một tập ~15 phút ≈ 160–180 ảnh ≈ 25–30 nghìn đồng.
- Ảnh có tham chiếu nhân vật: 1–3 phút/ảnh; API trả 429 "hệ thống đang bận" khi chạy 10 luồng →
  hệ thống tự chờ và thử lại trên cùng model (không đẩy sang fallback chỉ vì 429).
- Giọng đọc: ~2–3 phút cho cả tập (chạy local).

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
