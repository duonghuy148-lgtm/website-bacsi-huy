# Công cụ Tra cứu triệu chứng thai kỳ

Trang `/tra-cuu-trieu-chung-thai-ky/` là phần mềm tra cứu triệu chứng thai kỳ do bác sĩ làm trên Claude
(artifact "Tra cứu triệu chứng thai kỳ", https://claude.ai/artifact/WuJQtvhPjgbmtJEqVumCUB).

- 16/12/2026: đưa lên web từ bản artifact ngày 15/12/2026 (version `1797348230-4848`, nhiều file: `index.html` + `data/*.json`).
- 19/12/2026: cập nhật theo bản một file `me-bau-tra-cuu.html` bác sĩ gửi (dữ liệu nhúng trong thẻ `#du-lieu-nhung`).
- 20/12/2026: bản nâng cấp (`me-bau-tra-cuu (1).html`): thêm 2 đối tượng "Mẹ sau sinh" (16 triệu chứng, lịch khám
  sau sinh theo WHO 2022) và "Em bé 0–6 tháng" (15 dấu hiệu), nút chọn đối tượng ở đầu trang.
  Bản đang chạy luôn được lưu nguyên ở `vendor/tra-cuu/me-bau-tra-cuu.html` làm gốc cho lần cập nhật sau.

Người dùng chọn đối tượng (đang mang thai, mẹ sau sinh, em bé 0–6 tháng; nhớ trong `localStorage` `tk-dt`,
link `#mang-thai`, `#sau-sinh`, `#em-be`, triệu chứng sau sinh có mã `ss-…`, của bé có mã `be-…`), gõ hoặc chọn một hay nhiều triệu chứng, trả lời các câu Có / Không / Không chắc và nhận gợi ý
4 mức: thường gặp (theo dõi tại nhà), khám trong hôm nay, đi khám ngay, gọi 115. Kèm câu hỏi dấu hiệu cấp
cứu chung, cảnh báo ngay khi gõ dấu hiệu cấp cứu, nút "Gửi bác sĩ" (chép bản tóm tắt) và In, dấu hiệu nguy
hiểm chia 2 nhóm, thông tin từng tuần thai 4–42, mốc khám, thư viện kiến thức (bộ đếm cử động thai, tính tăng
cân, quiz) và nguồn tham khảo. Toàn bộ chạy trên trình duyệt; tuổi thai, ngày sinh của bé, số điện thoại, câu trả lời người
dùng nhập chỉ lưu trên máy của họ, không gửi về đâu.

## Các file

| File | Nội dung |
|---|---|
| `src/tra-cuu-trieu-chung-thai-ky.njk` | Phần HTML gốc (giữa `<body>` và `<script>`), có sửa cho web (xem dưới); script nhỏ trong `<head>` của bản gốc nằm giữa hai dòng `{# tra-cuu-head: … #}` |
| `src/assets/tra-cuu/tra-cuu.css` | CSS gốc giữ nguyên, thêm phần cuối "PHẦN THÊM CHO WEBSITE" |
| `src/assets/tra-cuu/tra-cuu.js` | JS gốc, các chỗ sửa có ghi chú `website:` |
| `src/assets/tra-cuu/data/*.json` | 7 file dữ liệu tách từ thẻ `#du-lieu-nhung`, mỗi mục một dòng |
| `src/tra-cuu-tim-kiem.11ty.js` | Khi build tạo `/assets/tra-cuu/tim-kiem.js` từ khối `/*SEARCH-START*/ … /*SEARCH-END*/` của `tra-cuu.js` cho ô tra cứu ở trang chủ; tự chạy thử và tự lấy các hằng số khối đó cần (`norm`, `QUICK`, `QUICK_DT`, `SEC`…) |
| `vendor/tra-cuu/me-bau-tra-cuu.html` | Bản gốc bác sĩ gửi, đúng bản đang chạy trên web (không đưa lên web) |
| `tools/cap-nhat-tra-cuu.mjs` | Công cụ cập nhật theo bản mới (xem cuối trang) |

Những chỗ đã sửa so với bản gốc:

- Đầu trang mang tên bác sĩ (logo MH), bấm vào về trang chủ web; thêm đường dẫn "Trang chủ › Tra cứu triệu chứng thai kỳ"; nút quay lại ở trang triệu chứng là "← Trang tra cứu".
- Sau mục "Tra cứu theo vùng cơ thể" có khung bác sĩ: Nhắn Zalo tư vấn miễn phí, Đăng ký khám, Đặt câu hỏi, kèm nhắc "khi có dấu hiệu nguy hiểm đừng chờ trả lời tin nhắn". Khung này chỉ hiện khi chọn Mang thai hoặc Mẹ sau sinh (`data-dt-show="thai me"`).
- Gợi ý mức "Khám trong hôm nay" thêm nút Nhắn Zalo bác sĩ và Đăng ký khám; mức "Thường gặp" thêm dòng hỏi bác sĩ qua Zalo. Mức "Đi khám ngay" và "Gọi 115" giữ nguyên (chỉ 115 và số đã lưu), không mời nhắn tin.
- Mục Em bé 0–6 tháng KHÔNG có nút, dòng mời nhắn Zalo hay đăng ký khám bác sĩ (bác sĩ chuyên khoa sản; luật cấm quảng cáo vượt phạm vi chuyên môn): chỉ giữ nguyên lời khuyên của bản gốc (khám nhi, 115).
- Phiếu in và bản tóm tắt "Gửi bác sĩ" ghi nguồn "Tra cứu triệu chứng thai kỳ (bsduongmanhuy.com)" thay cho "Mẹ bầu tra cứu" (`data-ten` ở thẻ `<body>`).
- Chân trang thêm thông tin bác sĩ, phòng khám, giấy phép hoạt động (lấy từ `src/_data/site.json`).
- Màu đổi sang xanh ngọc của web, tiêu đề dùng chữ Noto Serif như web; tiêu đề tab có tên bác sĩ (`TT`, `SUF`: tên theo đối tượng `APPT[...]` của bản gốc + " | tên bác sĩ").
- Thẻ meta cho Google (mô tả, canonical, ảnh chia sẻ), trang có trong `sitemap.xml`; bản xem trước có `noindex`.
- Link CSS, JS và dữ liệu có thêm `?v=<mã>` tự tính khi build (filter `v` và `assetHash` trong `eleventy.config.js`,
  `data-ver` ở thẻ `<body>`): chép bản mới lên là mã đổi, trình duyệt tự tải bản mới thay vì dùng bản cũ đã lưu.
  Biểu tượng SVG có sẵn `width`/`height` để không phóng to khi CSS chưa tải.

Liên kết tới công cụ: menu **Công cụ** và chân trang (`src/_includes/base.njk`), ô **Tìm nhanh** và mục
**Công cụ miễn phí** ở trang chủ (`src/index.njk`), cột bên mỗi bài viết (`src/_includes/post.njk`).

Ô tra cứu ngay đầu trang chủ: khối `sym-top` trong `src/index.njk`, kiểu ở cuối `src/assets/style.css`, mã ở cuối
`src/assets/site.js`. Khi bấm vào ô mới tải `tim-kiem.js` (cách tìm của công cụ, tự tạo khi build nên luôn giống
trang công cụ), `data/trieu-chung.json` và `data/thu-vien.json`. Gợi ý gồm triệu chứng (chấm màu theo mức, nhãn
đối tượng: Mang thai / Mẹ sau sinh / Em bé 0–6 tháng như trang công cụ), bài kiến thức và tuần thai; ưu tiên đối
tượng người dùng chọn gần nhất trên trang công cụ (`tk-dt`), mặc định mang thai. Gõ dấu hiệu cấp cứu thì hiện khung
"Gọi 115" như trang công cụ. Trang chủ có thêm chip "Mẹ sau sinh" (`#sau-sinh`); mục em bé không quảng bá ở trang chủ. Không khớp gì, hoặc chưa tải xong, thì
mở trang công cụ với `?q=<chữ đã gõ>`, trang công cụ điền sẵn ô tìm (chỗ `website:` trong `tra-cuu.js`).

## Khi bác sĩ gửi bản mới

Bản một file (`.html` có thẻ `#du-lieu-nhung`):

1. Chạy `node tools/cap-nhat-tra-cuu.mjs <bản-mới.html>`. Công cụ tách dữ liệu vào `data/`, thay CSS gốc,
   gộp 3 chiều JS và HTML (gốc = `vendor/…`, bản web, bản mới) nên các chỗ `website:` được giữ, rồi lưu bản
   mới vào `vendor/`. Chạy lại lần nữa với cùng file thì không đổi gì.
2. Chỗ nào bản mới sửa đúng dòng web đã sửa, file sẽ có dấu `<<<<<<< web` / `=======` / `>>>>>>> moi`: lấy
   bản mới rồi làm lại chỗ sửa cho web theo danh sách trên.
3. Thêm `width`/`height` cho thẻ `<svg>` mới; tìm chữ "Tra cứu triệu chứng thai kỳ" viết cứng mới trong JS (tiêu
   đề tab) và đổi thành `TT`. Nếu khối tìm kiếm chạy thử lỗi (ví dụ cần hàm mới nằm ngoài khối), ô ở trang chủ vẫn
   chạy nhưng chỉ chuyển sang trang công cụ, build báo dòng `[tra-cuu]` kèm lý do.
4. Chạy `npm run build`, mở `/tra-cuu-trieu-chung-thai-ky/` thử vài triệu chứng, thử ô tra cứu ở trang chủ,
   rồi gửi bản xem trước cho bác sĩ duyệt trước khi đưa lên web.

Bản nhiều file (artifact có `index.html` + `data/`): chép `data/*.json` vào `src/assets/tra-cuu/data/`; nếu
`index.html` đổi thì chạy công cụ trên với `index.html` đó (không có dữ liệu nhúng thì công cụ chỉ báo, không ghi `data/`).
