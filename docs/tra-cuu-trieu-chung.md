# Công cụ Tra cứu triệu chứng thai kỳ

Trang `/tra-cuu-trieu-chung-thai-ky/` là phần mềm tra cứu triệu chứng thai kỳ do bác sĩ làm trên Claude
(artifact "Tra cứu triệu chứng thai kỳ", https://claude.ai/artifact/WuJQtvhPjgbmtJEqVumCUB),
đưa lên web từ bản ngày 15/12/2026 (version `1797348230-4848`).

Người dùng gõ hoặc chọn triệu chứng, trả lời vài câu Có/Không và nhận gợi ý: theo dõi tại nhà, đi khám
sớm hay đi cấp cứu. Kèm dấu hiệu nguy hiểm, thông tin từng tuần thai 4–42, mốc khám, thư viện kiến thức
(bộ đếm cử động thai, tính tăng cân, quiz) và nguồn tham khảo. Toàn bộ chạy trên trình duyệt; tuổi thai,
số điện thoại, bộ đếm người dùng nhập chỉ lưu trên máy của họ, không gửi về đâu.

## Các file

| File | Nội dung |
|---|---|
| `src/tra-cuu-trieu-chung-thai-ky.njk` | Phần HTML của artifact (giữa `<body>` và `<script>`), có sửa cho web (xem dưới) |
| `src/assets/tra-cuu/tra-cuu.css` | CSS gốc giữ nguyên, thêm phần cuối "PHẦN THÊM CHO WEBSITE" |
| `src/assets/tra-cuu/tra-cuu.js` | JS gốc, các chỗ sửa có ghi chú `website:` |
| `src/assets/tra-cuu/data/*.json` | 6 file dữ liệu gốc, chép nguyên |

Những chỗ đã sửa so với artifact:

- Đầu trang mang tên bác sĩ (logo MH), bấm vào về trang chủ web; thêm đường dẫn "Trang chủ › Tra cứu triệu chứng thai kỳ"; nút quay lại ở trang triệu chứng đổi thành "← Trang tra cứu".
- Sau mục "Tra cứu theo vùng cơ thể" có khung bác sĩ: Nhắn Zalo tư vấn miễn phí, Đăng ký khám, Đặt câu hỏi, kèm nhắc "khi có dấu hiệu nguy hiểm đừng chờ trả lời tin nhắn".
- Gợi ý mức "Nên đi khám sớm" thêm nút Nhắn Zalo bác sĩ và Đăng ký khám; mức "Thường gặp" thêm dòng hỏi bác sĩ qua Zalo. Mức "Đi cấp cứu ngay" giữ nguyên (chỉ 115 và số nơi khám thai).
- Chân trang thêm thông tin bác sĩ, phòng khám, giấy phép hoạt động (lấy từ `src/_data/site.json`).
- Màu đổi sang xanh ngọc của web, tiêu đề dùng chữ Noto Serif như web; tiêu đề tab có tên bác sĩ.
- Thẻ meta cho Google (mô tả, canonical, ảnh chia sẻ), trang có trong `sitemap.xml`; bản xem trước có `noindex`.
- Link CSS, JS và dữ liệu có thêm `?v=<mã>` tự tính khi build (filter `v` và `assetHash` trong `eleventy.config.js`,
  `data-ver` ở thẻ `<body>`): chép bản mới lên là mã đổi, trình duyệt tự tải bản mới thay vì dùng bản cũ đã lưu.
  Biểu tượng SVG có sẵn `width`/`height` để không phóng to khi CSS chưa tải.

Liên kết tới công cụ: menu **Công cụ** và chân trang (`src/_includes/base.njk`), ô **Tìm nhanh** và mục
**Công cụ miễn phí** ở trang chủ (`src/index.njk`), cột bên mỗi bài viết (`src/_includes/post.njk`).

Ô tra cứu ngay đầu trang chủ: khối `sym-top` trong `src/index.njk`, kiểu ở cuối `src/assets/style.css`, gợi ý khi gõ
ở cuối `src/assets/site.js` (đọc `data/trieu-chung.json`, chọn gợi ý thì mở `#tc-<mã>`). Không khớp triệu chứng nào
thì mở trang công cụ với `?q=<chữ đã gõ>`, trang công cụ điền sẵn ô tìm (chỗ `website:` trong `tra-cuu.js`).

## Khi bác sĩ sửa artifact trên Claude

1. Chỉ sửa nội dung (triệu chứng, câu hỏi, tuần thai, bài thư viện, nguồn): chép đè 6 file `data/*.json`
   của artifact vào `src/assets/tra-cuu/data/`. Không cần sửa gì khác.
2. Sửa giao diện hoặc cách chạy (`index.html` của artifact): chép CSS mới vào phần đầu `tra-cuu.css`
   (giữ phần cuối), chép JS mới vào `tra-cuu.js` rồi làm lại các chỗ `website:`, chép HTML mới vào file
   `.njk` rồi làm lại các chỗ sửa ở trên.
3. Chạy `npm run build`, mở `/tra-cuu-trieu-chung-thai-ky/` thử vài triệu chứng trước khi đưa lên web.
