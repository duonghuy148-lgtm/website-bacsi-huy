// Đưa các chỗ đã sửa trên web về bản gốc của bác sĩ (artifact "Tra cứu triệu chứng thai kỳ" trên Claude):
//
//   node tools/xuat-ban-goc.mjs <thư-mục-ra>        (hoặc: npm run xuat-ban-goc -- <thư-mục-ra>)
//
// Tạo ra hai dạng cùng nội dung:
//   <thư-mục-ra>/me-bau-tra-cuu.html                 bản một file, dữ liệu nhúng trong thẻ #du-lieu-nhung
//   <thư-mục-ra>/nhieu-file/index.html + data/*.json bản nhiều file, đúng cấu trúc của artifact
// Khung (thẻ <head>, tiêu đề, phông chữ) lấy từ vendor/tra-cuu/me-bau-tra-cuu.html; CSS gốc, JS, dữ liệu lấy từ web;
// HTML lấy từ trang .njk sau khi bỏ các phần {# chỉ web #}. Công cụ KHÔNG đụng tới artifact: sau khi bác sĩ duyệt và đưa bản này
// lên artifact thì chạy `node tools/cap-nhat-tra-cuu.mjs <thư-mục-ra>/me-bau-tra-cuu.html` để lưu làm gốc cho lần sau.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { VENDOR, TEN_DATA, tachBanGoc, ghepBanGoc, tachWeb, phanBanGoc, khacBanGoc, chuData } from "./tra-cuu-gop.mjs";

const ra = process.argv[2];
if (!ra) { console.error("Cách dùng: node tools/xuat-ban-goc.mjs <thư-mục-ra>"); process.exit(1); }
const khung = readFileSync(VENDOR, "utf8"), goc = tachBanGoc(khung, VENDOR), web = tachWeb((p) => readFileSync(p, "utf8")), p = phanBanGoc(web);

const sai = p.body.match(/\{[{%#].{0,80}/);
if (sai) { console.error(`HTML còn mã của web, cần bọc bằng {# chỉ web #} … {# hết chỉ web #}: ${sai[0]}`); process.exit(1); }
if (/<\/script/i.test(p.js)) { console.error("JS có chữ </script>, không nhúng vào bản một file được."); process.exit(1); }
new vm.Script(p.js); // báo lỗi ngay nếu JS sai cú pháp

const motFile = ghepBanGoc(khung, p), nhieuFile = ghepBanGoc(khung, { ...p, data: null });
mkdirSync(join(ra, "nhieu-file/data"), { recursive: true });
writeFileSync(join(ra, "me-bau-tra-cuu.html"), motFile);
writeFileSync(join(ra, "nhieu-file/index.html"), nhieuFile);
for (const k of TEN_DATA) writeFileSync(join(ra, `nhieu-file/data/${k}.json`), chuData(p.data[k]));

const lai = tachBanGoc(motFile, "bản vừa tạo");
if (["css", "js", "body"].some((k) => lai[k] !== p[k]) || JSON.stringify(lai.data) !== JSON.stringify(p.data)) { console.error("Bản vừa tạo tách ra không khớp với web, đừng dùng."); process.exit(1); }
const khac = khacBanGoc(web, goc);
console.log(`Đã tạo ${join(ra, "me-bau-tra-cuu.html")} và ${join(ra, "nhieu-file/")}.\nSo với bản gốc đang lưu: ${khac.length ? `khác ở ${khac.join(", ")}` : "không khác"}.`);
