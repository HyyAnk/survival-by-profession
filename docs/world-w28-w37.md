# Greywater · Nông thôn và địa hình

Bản nháp tiếp nối [W19–W27](world-w19-w27.md). Giữ mã cảnh, gốc tọa độ và địa danh cũ để các góc máy đã lưu mở đúng vị trí.

## W28–W30 · Đất và rừng

- W28 thay vùng cấm cây hình chữ nhật của cảnh nông thôn bằng kiểm tra theo đường, lô, ruộng, dải đất, công trình và nước. Bảng ô 64 m giới hạn số phép thử mỗi vị trí. Cảnh đô thị giữ cách loại trừ cũ.
- W29 tính màu nền theo tọa độ Atlas cho lưới gần và cảnh xa, pha theo cao độ và sinh cảnh. Cỏ nền được thể hiện qua vật liệu.
- W30 bổ sung cụm cây và bụi có khoảng trống, dùng vị trí cố định theo seed. Các ô gần tâm rộng 380 m. Bụi ngừng hiển thị từ khoảng 570 m, cây chuyển sang tán đơn giản từ khoảng 940 m tính theo tâm ô. Trong khung ban đầu trước khi bổ sung nhà và đường, Corrin có 24.710 cây và bụi, Westvale có 9.330. Đây là số vị trí đã lưu, không phải số cây thấy trong mỗi khung hình.

## W31 · Đầu đường

Mỗi đầu đường trong năm cảnh được phân loại theo giao điểm thực trên đoạn thẳng, ranh giới cảnh và đích đến. Hai bãi quay xe ở Corrin và Wren có lề sỏi, đèn và hàng rào. Miller Lane mở vào sân nông trại, chừa lối giữa hai đoạn rào. Đường xuyên vùng có dải chuyển tiếp qua biên. Rãnh cỏ dọc lề là dải vật liệu, không mô phỏng dòng chảy.

## W32 · Mạng dân cư

Trường settlements của atlas-v3.draft.json lưu 23 nút tiếp cận gồm thị trấn, làng và xóm. Mỗi nút có tuyến đường, vai trò và đô thị cung ứng. Dùng mã V-westvale hoặc V-corrin với atlas-route.mjs và --mode car. Thử nghiệm kiểm tra đất khô tại tâm cùng bốn điểm cách 160 m, khoảng cách từ nút tới mạng xe và hành trình về đô thị. Nút quy hoạch chưa tương đương với một cảnh chi tiết.
