// Cập nhật công cụ "Tra cứu triệu chứng thai kỳ" trên web theo bản một file mới của bác sĩ.
//
//   node tools/cap-nhat-tra-cuu.mjs <bản-mới.html> [--goc <bản-cũ.html>]
//
// Bản cũ (gốc để so) mặc định là vendor/tra-cuu/me-bau-tra-cuu.html: bản bác sĩ gửi lần trước.
// Việc làm: gộp 3 chiều (gốc, bản web, bản mới), nên cả chỗ bác sĩ sửa lẫn chỗ đã sửa trên web đều được giữ.
//   1. Dữ liệu nhúng (thẻ #du-lieu-nhung) -> src/assets/tra-cuu/data/<tên>.json: gộp theo từng mục, từng trường. Chỗ hai bên
//      cùng sửa khác nhau thì lấy bản mới của bác sĩ và in ra để xem lại.
//   2. Phần gốc của tra-cuu.css (trước dòng "PHẦN THÊM CHO WEBSITE"), tra-cuu.js, phần HTML trong trang .njk: gộp bằng
//      git merge-file (khối {# chỉ web #} trong .njk được giữ riêng). Chỗ hai bên cùng sửa thì để dấu <<<<<<< ======= >>>>>>> cho người cập nhật chọn tay.
//   3. Script nhỏ trong <head> của bản mới (ví dụ đặt data-dt cho <html> trước khi hiện trang) thay vào
//      giữa hai dòng {# tra-cuu-head: bắt đầu ... #} và {# tra-cuu-head: hết #} của trang .njk.
//   4. Chép bản mới vào vendor/tra-cuu/me-bau-tra-cuu.html làm gốc cho lần sau.
//   5. Chạy bộ kiểm tra (tools/kiem-tra-tra-cuu.mjs) để biết bản mới có làm mất luật an toàn nào không.
// Chiều ngược lại (đưa chỗ đã sửa trên web về bản gốc): tools/xuat-ban-goc.mjs. Xem docs/tra-cuu-trieu-chung.md.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { VENDOR, CSS, JS, PAGE, DATA, tachBanGoc, tachWeb, tachChiWeb, ghepChiWeb, gopChu, gopDuLieu, inXungDot, chuCss, chuTrang, chuData } from "./tra-cuu-gop.mjs";

const args = process.argv.slice(2);
const gi = args.indexOf("--goc");
const gocPath = gi >= 0 ? args.splice(gi, 2)[1] : VENDOR;
const moiPath = args[0];
if (!moiPath) {
  console.error("Cách dùng: node tools/cap-nhat-tra-cuu.mjs <bản-mới.html> [--goc <bản-cũ.html>]");
  process.exit(1);
}
const goc = tachBanGoc(readFileSync(gocPath, "utf8"), gocPath), moi = tachBanGoc(readFileSync(moiPath, "utf8"), moiPath);
const web = tachWeb((p) => readFileSync(p, "utf8")), bao = [];
let conXungDot = false;

// 1. Dữ liệu
if (moi.data) {
  const ghi = { xungDot: [], doiChu: [] }, doi = [];
  for (const k of Object.keys(moi.data)) {
    const chu = chuData(gopDuLieu(web.data[k], (goc.data || {})[k], moi.data[k], k, ghi));
    if (chu !== (web.data[k] === undefined ? "" : chuData(web.data[k]))) doi.push(k);
    writeFileSync(`${DATA}/${k}.json`, chu);
  }
  bao.push(`Dữ liệu: ${doi.length ? `đã cập nhật ${doi.join(", ")}` : "không đổi"}.`);
  if (ghi.doiChu.length) bao.push(`Dữ liệu: ${ghi.doiChu.length} câu bác sĩ đã sửa lời, web giữ các thuộc tính thêm của câu cũ. Hãy xem có còn đúng không:\n${ghi.doiChu.map((x) => `  - ${x.noi}\n      cũ:  ${x.cu}\n      mới: ${x.chu}`).join("\n")}`);
  if (ghi.xungDot.length) bao.push(`Dữ liệu: ${ghi.xungDot.length} chỗ cả bác sĩ và web cùng sửa, đang lấy bản mới của bác sĩ (mục bác sĩ đã bỏ mà web có sửa thì đang giữ lại). Hãy xem lại:\n${inXungDot(ghi.xungDot)}`);
} else {
  bao.push(`Dữ liệu: bản mới không có dữ liệu nhúng, hãy chép thư mục data/ của artifact vào ${DATA}/ rồi so với bản cũ (git diff).`);
}

// 2. CSS, JS, HTML (HTML: gộp phần chung với bản gốc, rồi đặt các khối {# chỉ web #} trở lại)
const chiWeb = tachChiWeb(web.body);
for (const [k, file, ten, cu] of [["css", CSS, "CSS", web.css], ["js", JS, "JS", web.js], ["body", PAGE, "HTML", chiWeb.goc]]) {
  const r = gopChu(cu, goc[k], moi[k], k);
  bao.push(r.xungDot ? `${ten}: ${r.xungDot} chỗ xung đột trong ${file}, cần chọn tay.` : `${ten}: ${r.text === cu ? "không đổi" : "gộp xong, không xung đột"}.`);
  conXungDot = conXungDot || r.xungDot > 0;
  web[k] = k === "body" ? ghepChiWeb(r.text, chiWeb) : r.text;
}
writeFileSync(CSS, chuCss(web));
writeFileSync(JS, web.dauJs + web.js);

// 3. Script đầu trang (trong <head>)
{
  const L = web.truoc, a = L.findIndex((l) => l.startsWith("{# tra-cuu-head: bắt đầu")), b = L.findIndex((l, i) => i > a && l.startsWith("{# tra-cuu-head: hết"));
  if (a < 0 || b < 0) {
    bao.push(moi.dau ? `Script đầu trang: KHÔNG thấy dòng {# tra-cuu-head: ... #} trong ${PAGE}, cần chép tay script trong <head> của bản mới.` : "Script đầu trang: bản mới không có.");
  } else {
    const dau = moi.dau ? (/\{[{%#]/.test(moi.dau) ? `{% raw %}${moi.dau}{% endraw %}` : moi.dau).split("\n") : [];
    const cu = L.slice(a + 1, b).join("\n");
    web.truoc = [...L.slice(0, a + 1), ...dau, ...L.slice(b)];
    bao.push(cu === dau.join("\n") ? "Script đầu trang: không đổi." : "Script đầu trang: đã thay theo bản mới.");
  }
}
writeFileSync(PAGE, chuTrang(web));

// 4. Gốc cho lần sau
if (resolve(moiPath) !== resolve(VENDOR)) {
  mkdirSync("vendor/tra-cuu", { recursive: true });
  copyFileSync(moiPath, VENDOR);
  bao.push(`Đã lưu bản mới vào ${VENDOR}.`);
}
console.log(bao.join("\n"));

// 5. Bộ kiểm tra
if (conXungDot) console.log("\nSửa xong các chỗ xung đột rồi chạy: npm run kiem-tra");
else { console.log("\nBộ kiểm tra:"); process.exitCode = spawnSync(process.execPath, ["tools/kiem-tra-tra-cuu.mjs"], { stdio: "inherit" }).status || 0; }
console.log(
  "\nViệc còn lại: sửa chỗ xung đột và chỗ bộ kiểm tra báo (nếu có); thêm width/height cho thẻ <svg> mới; chạy npm run build " +
    "và thử trang /tra-cuu-trieu-chung-thai-ky/, một trang /trieu-chung/… cùng ô tra cứu ở trang chủ."
);
