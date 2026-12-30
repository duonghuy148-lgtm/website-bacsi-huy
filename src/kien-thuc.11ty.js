// Trang "Ngôi nhà kiến thức" (/kien-thuc/): thư viện sức khỏe do dự án thư viện của bác sĩ làm, một tệp tự chạy.
// Nội dung, mã bài và phần cuối bài giữ nguyên từng chữ như kien-thuc/index.html. Ở đây chỉ thêm vào <head> thẻ ảnh
// khi gửi link qua Zalo, Facebook (cùng ảnh với các trang khác) và noindex cho bản xem trước.
// Mã QR in ở phòng khám trỏ vào địa chỉ này: KHÔNG đổi địa chỉ. Buộc phải đổi thì chuyển hướng địa chỉ cũ sang mới.
import { readFileSync } from "node:fs";

export const data = {
  permalink: "/kien-thuc/",
  eleventyComputed: { updated: (d) => d.kienThuc?.capNhat }, // ngày trong sitemap
};

export function render({ site, isPreview }) {
  const html = readFileSync(new URL("../kien-thuc/index.html", import.meta.url), "utf8");
  const them = [
    isPreview && `<meta name="robots" content="noindex, nofollow">`,
    `<meta property="og:image" content="${site.url}${this.v("/assets/images/bac-si-chia-se.jpg")}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${site.doctorName}, bác sĩ Sản phụ khoa, ${site.hospital}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ].filter(Boolean);
  // Đặt ngay sau <title>: phần <head> có kèm phông chữ khá dài, thẻ ở cuối có thể không được đọc tới.
  const moi = html.replace("</title>", () => `</title>\n${them.join("\n")}`);
  if (moi === html) throw new Error("[kien-thuc] Không thấy </title> trong kien-thuc/index.html");
  return moi;
}
