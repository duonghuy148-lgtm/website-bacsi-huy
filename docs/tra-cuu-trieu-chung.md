# Công cụ Tra cứu triệu chứng thai kỳ

Trang `/tra-cuu-trieu-chung-thai-ky/` là phần mềm tra cứu triệu chứng thai kỳ do bác sĩ làm trên Claude
(artifact "Tra cứu triệu chứng thai kỳ", https://claude.ai/artifact/WuJQtvhPjgbmtJEqVumCUB).

- 16/12/2026: đưa lên web từ bản artifact ngày 15/12/2026 (version `1797348230-4848`, nhiều file: `index.html` + `data/*.json`).
- 19/12/2026: cập nhật theo bản một file `me-bau-tra-cuu.html` bác sĩ gửi (dữ liệu nhúng trong thẻ `#du-lieu-nhung`).
- 20/12/2026: bản nâng cấp (`me-bau-tra-cuu (1).html`): thêm 2 đối tượng "Mẹ sau sinh" (16 triệu chứng, lịch khám
  sau sinh theo WHO 2022) và "Em bé 0–6 tháng" (15 dấu hiệu), nút chọn đối tượng ở đầu trang.
- 23/12/2026: rà soát và sửa trên web trước, bản gốc trên Claude CHƯA có (xem "Hai chiều đồng bộ"): luật cho cặp triệu
  chứng, mức theo tuần thai, cảnh báo khi gõ dấu hiệu cấp cứu, số 113 và đường dây Ngày Mai, giữ câu trả lời khi trang bị
  tải lại, đầu trang gọn trên điện thoại, 54 trang riêng `/trieu-chung/…`, bộ kiểm tra tự động.

Bản gốc bác sĩ gửi gần nhất luôn được lưu nguyên ở `vendor/tra-cuu/me-bau-tra-cuu.html` để so khi cập nhật.

Người dùng chọn đối tượng (đang mang thai, mẹ sau sinh, em bé 0–6 tháng; nhớ trong `localStorage` `tk-dt`,
link `#mang-thai`, `#sau-sinh`, `#em-be`, triệu chứng sau sinh có mã `ss-…`, của bé có mã `be-…`), gõ hoặc chọn một hay nhiều triệu chứng, trả lời các câu Có / Không / Không chắc và nhận gợi ý
4 mức: thường gặp (theo dõi tại nhà), khám trong hôm nay, đi khám ngay, gọi 115. Kèm câu hỏi dấu hiệu cấp
cứu chung, cảnh báo ngay khi gõ dấu hiệu cấp cứu, nút "Gửi bác sĩ" (chép bản tóm tắt) và In, dấu hiệu nguy
hiểm chia 2 nhóm, thông tin từng tuần thai 4–42, mốc khám, thư viện kiến thức (bộ đếm cử động thai, tính tăng
cân, quiz) và nguồn tham khảo. Toàn bộ chạy trên trình duyệt; tuổi thai, ngày sinh của bé, số điện thoại, câu trả lời người
dùng nhập chỉ lưu trên máy của họ, không gửi về đâu. Câu trả lời chỉ giữ trong lần mở trang (`sessionStorage` `tk-tl`),
tối đa 6 giờ, và bỏ ngay khi dữ liệu đổi bản.

## Các file

| File | Nội dung |
|---|---|
| `src/tra-cuu-trieu-chung-thai-ky.njk` | Phần HTML gốc (giữa `<body>` và `<script>`). Chỗ chỉ web mới có nằm giữa `{# chỉ web #}` và `{# hết chỉ web #}`; chỗ web thay cho bản gốc thì kết thúc bằng `{# bản gốc: … #}` chứa nguyên chữ bản gốc. Script nhỏ trong `<head>` của bản gốc nằm giữa hai dòng `{# tra-cuu-head: … #}` |
| `src/assets/tra-cuu/tra-cuu.css` | CSS dùng chung với bản gốc, rồi tới phần "PHẦN THÊM CHO WEBSITE" chỉ web có (màu, khung bác sĩ) |
| `src/assets/tra-cuu/tra-cuu.js` | JS dùng chung với bản gốc. Tính năng chỉ web có ghi chú `website:` và dựa vào thuộc tính `data-…` của thẻ `<body>` (biến `LH`), bản gốc không có các thuộc tính đó nên tự tắt |
| `src/assets/tra-cuu/data/*.json` | 7 file dữ liệu, mỗi mục một dòng |
| `src/_data/trieuChung.mjs`, `src/trieu-chung.njk`, `src/trieu-chung-danh-sach.njk` | 54 trang riêng `/trieu-chung/…` và trang danh sách, tự tạo từ dữ liệu trên |
| `src/tra-cuu-tim-kiem.11ty.js` | Khi build tạo `/assets/tra-cuu/tim-kiem.js` từ khối `/*SEARCH-START*/ … /*SEARCH-END*/` của `tra-cuu.js` cho ô tra cứu ở trang chủ; tự chạy thử và tự lấy các hằng số khối đó cần (`norm`, `QUICK`, `QUICK_DT`, `SEC`…) |
| `vendor/tra-cuu/me-bau-tra-cuu.html` | Bản gốc bác sĩ gửi, đúng bản đang chạy trên web (không đưa lên web) |
| `tools/kiem-tra-tra-cuu.mjs` | Bộ kiểm tra tự động: `npm run kiem-tra` |
| `tools/cap-nhat-tra-cuu.mjs` | Bản gốc sang web: gộp bản mới bác sĩ gửi |
| `tools/xuat-ban-goc.mjs` | Web sang bản gốc: tạo bản mới để bác sĩ đưa lên artifact |
| `tools/tra-cuu-gop.mjs`, `tools/tra-cuu-khoi.mjs` | Hàm dùng chung của các công cụ trên |

Những chỗ chỉ web mới có (bản gốc không có):

- Đầu trang mang tên bác sĩ (logo MH), bấm vào về trang chủ web; đường dẫn "Trang chủ › Tra cứu triệu chứng thai kỳ".
- Sau mục "Tra cứu theo vùng cơ thể" có khung bác sĩ: Nhắn Zalo tư vấn miễn phí, Đăng ký khám, Đặt câu hỏi, kèm nhắc "khi có dấu hiệu nguy hiểm đừng chờ trả lời tin nhắn". Khung này chỉ hiện khi chọn Mang thai hoặc Mẹ sau sinh (`data-dt-show="thai me"`).
- Gợi ý mức "Khám trong hôm nay" thêm nút Nhắn Zalo bác sĩ, Đăng ký khám và giờ khám hôm nay của phòng khám (`gioPK()`, lấy từ `hours` trong `site.json`, tính theo giờ Việt Nam); mức "Thường gặp" thêm dòng hỏi bác sĩ qua Zalo.
- Mục Em bé 0–6 tháng KHÔNG có nút, dòng mời nhắn Zalo, giờ khám hay đăng ký khám bác sĩ (bác sĩ chuyên khoa sản; luật cấm quảng cáo vượt phạm vi chuyên môn): chỉ giữ lời khuyên của bản gốc (khám nhi, 115).
- Cuối phần chi tiết của triệu chứng có dòng dẫn tới trang riêng `/trieu-chung/…` (`data-trang`).
- Phiếu in và bản tóm tắt "Gửi bác sĩ" ghi nguồn "Tra cứu triệu chứng thai kỳ (bsduongmanhuy.com)" thay cho "Mẹ bầu tra cứu" (`data-ten`).
- Chân trang thêm thông tin bác sĩ, phòng khám, giấy phép hoạt động (lấy từ `src/_data/site.json`).
- Màu đổi sang xanh ngọc của web, tiêu đề dùng chữ Noto Serif như web; tiêu đề tab có tên bác sĩ (`TT`, `SUF`: tên theo đối tượng `APPT[...]` của bản gốc + " | tên bác sĩ").
- Thẻ meta cho Google (mô tả, canonical, ảnh chia sẻ), trang có trong `sitemap.xml`; bản xem trước có `noindex`.
- Link CSS, JS và dữ liệu có thêm `?v=<mã>` tự tính khi build (filter `v` và `assetHash` trong `eleventy.config.js`,
  `data-ver` ở thẻ `<body>`): chép bản mới lên là mã đổi, trình duyệt tự tải bản mới thay vì dùng bản cũ đã lưu.

Quy tắc giữ cho mọi lần sửa: mức "Đi khám ngay" và "Gọi 115" KHÔNG mời nhắn tin, chỉ có 115 (không gọi được thì 113),
bản đồ bệnh viện gần nhất và số người dùng đã lưu.

Liên kết tới công cụ: menu **Công cụ** và chân trang (`src/_includes/base.njk`), ô **Tìm nhanh** và mục
**Công cụ miễn phí** ở trang chủ (`src/index.njk`), cột bên mỗi bài viết (`src/_includes/post.njk`).

Ô tra cứu ngay đầu trang chủ: khối `sym-top` trong `src/index.njk`, kiểu ở cuối `src/assets/style.css`, mã ở cuối
`src/assets/site.js`. Khi bấm vào ô mới tải `tim-kiem.js` (cách tìm của công cụ, tự tạo khi build nên luôn giống
trang công cụ), `data/trieu-chung.json` và `data/thu-vien.json`. Gợi ý gồm triệu chứng (chấm màu theo mức, nhãn
đối tượng: Mang thai / Mẹ sau sinh / Em bé 0–6 tháng như trang công cụ), bài kiến thức và tuần thai; ưu tiên đối
tượng người dùng chọn gần nhất trên trang công cụ (`tk-dt`), mặc định mang thai. Gõ dấu hiệu cấp cứu thì hiện khung
"Gọi 115" như trang công cụ. Trang chủ có thêm chip "Mẹ sau sinh" (`#sau-sinh`); mục em bé không quảng bá ở trang chủ. Không khớp gì, hoặc chưa tải xong, thì
mở trang công cụ với `?q=<chữ đã gõ>`, trang công cụ điền sẵn ô tìm (chỗ `website:` trong `tra-cuu.js`).

## Trang riêng của từng triệu chứng

54 trang `/trieu-chung/<đường dẫn>/` (38 mang thai, 16 sau sinh) để Google tìm thấy và dễ gửi cho người thân, cùng trang
danh sách `/trieu-chung/`. Nội dung lấy thẳng từ `data/trieu-chung.json`, sửa dữ liệu là trang đổi theo. Trong
`src/_data/trieuChung.mjs`:

- `TRANG`: mã triệu chứng, đường dẫn, tên trang. Đường dẫn đã lên Google thì đừng đổi. Triệu chứng mới chưa có trong bảng
  thì chưa có trang riêng, build báo dòng `[tra-cuu]`.
- `CAP_NHAT`: ngày sửa nội dung gần nhất, đổi khi sửa dữ liệu. `DUYET`: ngày bác sĩ duyệt; để trống thì trang không ghi
  "Bác sĩ duyệt ngày …". Chỉ điền sau khi bác sĩ đã đọc và đồng ý.
- Mục Em bé không có trang riêng. Triệu chứng mức "Đi khám ngay" trở lên không có khung mời Zalo; cả 54 trang không có nút
  nhắn tin nổi (`khongNoi`).
- Bài viết có tiêu đề nói về một triệu chứng thì tự có dòng dẫn tới trang đó và ngược lại.

## Cách ghi luật mức độ trong dữ liệu

Mỗi triệu chứng trong `data/trieu-chung.json` có mức gốc `muc` (1 thường gặp, 2 khám trong hôm nay, 3 đi khám ngay, 4 gọi
115) và các câu hỏi `hoi`: `q` câu hỏi, `m` mức khi trả lời Có, `g` lời giải thích; `tu`, `den` chỉ hỏi từ tuần `tu` tới
trước tuần `den`; `ntu`, `nden` cũng vậy nhưng theo số ngày sau sinh hoặc ngày tuổi của bé; `ga: [từ, đến]` là câu hỏi về
chính tuổi thai, đã nhập tuổi thai thì công cụ tự trả lời. Thêm từ 23/12/2026:

| Thuộc tính | Nghĩa |
|---|---|
| `kem: ["dau-dau", …]` ở câu hỏi | Câu "Kèm …" này hỏi về những triệu chứng nào trong công cụ. Chọn cùng lúc các triệu chứng đó thì gợi ý không được nhẹ hơn câu này |
| `truoc: {den: 20, m, g, q, kem}` ở câu hỏi | Trước tuần `den` thì dùng mức, lời giải thích (và câu hỏi) này. Ví dụ trước tuần 20 không nói tiền sản giật |
| `muct: [{tu, den, m, g}]` ở triệu chứng | Mức gốc riêng cho một khoảng tuần thai, kèm lời giải thích. Ví dụ chưa thấy thai máy trước tuần 24 |

Luật cho nhiều triệu chứng cùng lúc là bảng `COMBO` trong `tra-cuu.js`: `all` + `any` (đủ cả `all` và ít nhất một trong `any`)
hoặc `pick` + `n`; `tu`/`den` là khoảng tuần thai; `ct: 1` chỉ áp dụng khi đã biết tuổi thai; `kt` là mức dùng khi chưa biết
tuổi thai, kèm lời nhắc nhập tuổi thai. Cụm từ báo động khi gõ là các bảng `RED`, `NHOM`, `MAY`, `EMBE`, `SELF`, cụm lành là
`LANH`, đều nằm trong khối `SEARCH` của `tra-cuu.js` nên ô ở trang chủ dùng chung.

## Bộ kiểm tra

`npm run kiem-tra` chạy trong khoảng một giây, dùng đúng mã và dữ liệu của web: liên kết và nguồn, mọi cặp triệu chứng ở 6
mốc tuần thai, câu gõ cấp cứu phải báo và câu lành không được báo, câu tìm kiếm thường gặp, mức bác sĩ đã xếp, trang dấu
hiệu nguy hiểm, 54 trang riêng, và phần dùng chung với bản gốc. Chạy sau MỌI lần sửa công cụ. Trong file có các bảng
để sửa khi bác sĩ đổi ý:

- `GIU`: mức bác sĩ muốn giữ cho từng câu, theo tuần thai.
- `NGOAI_LE`: cặp triệu chứng cố ý để nhẹ hơn câu "Kèm …", có ghi lý do.
- `BAO`, `TIM`: câu gõ phải báo động (và câu lành), câu tìm kiếm phải ra đúng triệu chứng.

`npm run build` không chạy bộ này, nên bài viết hằng ngày vẫn đăng bình thường dù công cụ đang có lỗi cần sửa.

## Hai chiều đồng bộ

Web KHÔNG tự đồng bộ với artifact trên Claude. `npm run kiem-tra` nhắc khi bản gốc đang kém web.

### Bác sĩ gửi bản mới (bản gốc sang web)

1. Chạy `node tools/cap-nhat-tra-cuu.mjs <bản-mới.html>` (bản một file, có thẻ `#du-lieu-nhung`). Công cụ gộp 3 chiều dữ
   liệu, CSS, JS, HTML (gốc = `vendor/…`, bản web, bản mới), nên cả chỗ bác sĩ sửa lẫn chỗ đã sửa trên web đều được giữ,
   rồi lưu bản mới vào `vendor/` và chạy bộ kiểm tra. Chạy lại lần nữa với cùng file thì không đổi gì.
2. Dữ liệu: chỗ cả hai bên cùng sửa thì lấy bản mới của bác sĩ và in ra để xem lại. Câu hỏi bác sĩ sửa lời mà web đã thêm
   `kem` hoặc `truoc` cũng được in ra: xem các thuộc tính đó còn đúng không.
3. CSS, JS, HTML: chỗ cùng sửa một dòng thì file có dấu `<<<<<<< web` / `=======` / `>>>>>>> moi`, chọn tay rồi chạy
   `npm run kiem-tra`.
4. Bộ kiểm tra báo cặp triệu chứng nhẹ hơn câu "Kèm …" thì thêm luật vào `COMBO`, hoặc hỏi bác sĩ rồi ghi vào `NGOAI_LE`.
   Triệu chứng mới thì thêm đường dẫn vào `TRANG` và `kem` cho các câu "Kèm …".
5. Thêm `width`/`height` cho thẻ `<svg>` mới; tìm chữ "Tra cứu triệu chứng thai kỳ" viết cứng mới trong JS (tiêu
   đề tab) và đổi thành `TT`. Nếu khối tìm kiếm chạy thử lỗi (ví dụ cần hàm mới nằm ngoài khối), ô ở trang chủ vẫn
   chạy nhưng chỉ chuyển sang trang công cụ, build báo dòng `[tra-cuu]` kèm lý do.
6. Chạy `npm run build`, mở `/tra-cuu-trieu-chung-thai-ky/` thử vài triệu chứng, thử một trang `/trieu-chung/…` và ô tra
   cứu ở trang chủ, rồi gửi bản xem trước cho bác sĩ duyệt trước khi đưa lên web.

Artifact trên Claude có nhiều file (`index.html` + `data/*.json`, không có dữ liệu nhúng). Lấy bản mới từ đó thì nhúng dữ liệu
vào thành một file trước (thẻ `#du-lieu-nhung` ngay trước `</head>`, như trong `vendor/…`) rồi chạy công cụ trên.

### Đưa chỗ đã sửa trên web về bản gốc (web sang bản gốc)

1. Kiểm tra artifact trên Claude chưa bị sửa sau bản trong `vendor/` (nếu đã sửa thì làm chiều trên trước).
2. Chạy `node tools/xuat-ban-goc.mjs <thư-mục-ra>`: tạo `me-bau-tra-cuu.html` (một file) và `nhieu-file/` (đúng cấu trúc
   artifact). Các phần chỉ web mới có được bỏ ra, giao diện "Mẹ bầu tra cứu" giữ nguyên.
3. Bác sĩ xem và đồng ý thì mới cập nhật artifact.
4. Chạy `node tools/cap-nhat-tra-cuu.mjs <thư-mục-ra>/me-bau-tra-cuu.html` để lưu làm gốc cho lần sau. Web không đổi gì,
   chỉ `vendor/` đổi.
