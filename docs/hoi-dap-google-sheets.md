# Nhận câu hỏi mục Hỏi đáp vào Gmail và Google Sheets (miễn phí)

Hiện tại form "Gửi câu hỏi cho bác sĩ" chạy theo cách **Zalo**: web chép sẵn câu hỏi, bệnh nhân mở Zalo của bác sĩ, dán và gửi. Không cần cài gì.

Nếu muốn câu hỏi **về thẳng Gmail của bác sĩ và lưu vào một bảng Google Sheet** (bệnh nhân chỉ cần bấm Gửi, không cần mở Zalo), làm một lần các bước dưới đây, khoảng 5 phút.

1. Mở https://sheets.new (tạo Google Sheet mới bằng tài khoản Google của bác sĩ). Đặt tên: **Câu hỏi từ web**.
2. Bấm **Tiện ích mở rộng → Apps Script**. Xóa hết đoạn mã có sẵn, dán đoạn mã bên dưới, bấm biểu tượng **Lưu** (hình đĩa mềm).
3. Bấm **Triển khai → Tùy chọn triển khai mới**. Bấm bánh răng cạnh "Chọn loại", chọn **Ứng dụng web**.
   - Thực thi với tư cách: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
   - Bấm **Triển khai**.
4. Google hỏi cấp quyền: bấm **Cấp quyền truy cập**, chọn tài khoản của bác sĩ. Nếu hiện "Google chưa xác minh ứng dụng này": bấm **Nâng cao → Đi tới … (không an toàn)** → **Cho phép**. Đây là đoạn mã của chính bác sĩ, chỉ ghi vào bảng tính này và gửi email cho chính bác sĩ.
5. Sao chép **URL ứng dụng web** (đường link kết thúc bằng `/exec`). Gửi link này cho Claude, hoặc dán vào ô **Link nhận câu hỏi mục Hỏi đáp** trong trang quản trị Pages CMS (mục `questionEndpoint` trong `src/_data/site.json`).

Khi có link, form trên web tự đổi sang cách mới: thêm ô số điện thoại/Zalo và ô đồng ý lưu thông tin, nút đổi thành "Gửi câu hỏi cho bác sĩ".

```javascript
// Nhận câu hỏi từ mục Hỏi đáp trên web: ghi vào trang tính đầu tiên và gửi email báo cho chủ bảng tính.
const TIEU_DE = ["Thời gian", "Tên", "Điện thoại/Zalo", "Câu hỏi", "Đồng ý đăng ẩn danh", "Trang gửi", "Đã trả lời"];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return ContentService.createTextOutput("ok"); // ô bẫy chống thư rác
  const cat = (s, n) => String(s || "").trim().slice(0, n);
  const anToan = (s) => (/^[=+\-@]/.test(s) ? "'" + s : s); // không để chữ bị hiểu thành công thức
  const ten = cat(p.name, 60), sdt = cat(p.phone, 20), hoi = cat(p.question, 2000);
  if (!hoi) return ContentService.createTextOutput("empty");
  const congKhai = p.public ? "Đồng ý" : "Không";

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sheet.getLastRow() === 0) sheet.appendRow(TIEU_DE);
  sheet.appendRow([new Date(), anToan(ten), "'" + sdt, anToan(hoi), congKhai, cat(p.page, 100), "Chưa"]);

  const so = sdt.replace(/[^\d]/g, "");
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    subject: "Câu hỏi mới từ web: " + ten,
    body: "Tên: " + ten + "\nĐiện thoại/Zalo: " + sdt + "\nĐồng ý đăng ẩn danh: " + congKhai +
      "\n\nCâu hỏi:\n" + hoi + "\n\nGọi lại: tel:" + so + "\nNhắn Zalo: https://zalo.me/" + so +
      "\n\nXem tất cả câu hỏi: " + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
  });
  return ContentService.createTextOutput("ok");
}
```

Lưu ý:

- Câu hỏi có thông tin sức khỏe của người bệnh: chỉ chia sẻ bảng tính này với người cần xem.
- Câu hỏi có đánh dấu "Đồng ý đăng ẩn danh" mới được dùng cho bài Hỏi đáp trên web, và phải bỏ tên, số điện thoại, nơi ở, ngày khám, ảnh siêu âm, kết quả xét nghiệm.
- Sửa đoạn mã sau này: sửa xong phải **Triển khai → Quản lý các bản triển khai → sửa (bút chì) → Phiên bản mới → Triển khai** thì web mới dùng mã mới (link `/exec` giữ nguyên).
