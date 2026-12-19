// Cập nhật công cụ "Tra cứu triệu chứng thai kỳ" trên web theo bản một file mới của bác sĩ.
//
//   node tools/cap-nhat-tra-cuu.mjs <bản-mới.html> [--goc <bản-cũ.html>]
//
// Bản cũ (gốc để so) mặc định là vendor/tra-cuu/me-bau-tra-cuu.html: đúng bản đang chạy trên web.
// Việc làm:
//   1. Dữ liệu nhúng (thẻ #du-lieu-nhung) -> src/assets/tra-cuu/data/<tên>.json, mỗi mục một dòng.
//   2. CSS mới thay phần đầu tra-cuu.css (giữ chú thích đầu file và phần "PHẦN THÊM CHO WEBSITE").
//   3. JS và HTML: gộp 3 chiều (gốc, bản web đang có các chỗ "website:", bản mới) bằng git merge-file,
//      nên các chỗ sửa cho web được giữ. Chỗ nào cả hai bên cùng sửa thì để dấu <<<<<<< ======= >>>>>>>
//      cho người cập nhật chọn tay.
//   4. Script nhỏ trong <head> của bản mới (ví dụ đặt data-dt cho <html> trước khi hiện trang) thay vào
//      giữa hai dòng {# tra-cuu-head: bắt đầu ... #} và {# tra-cuu-head: hết #} của trang .njk.
//   5. Chép bản mới vào vendor/tra-cuu/me-bau-tra-cuu.html làm gốc cho lần sau.
// Xem docs/tra-cuu-trieu-chung.md.
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const VENDOR = "vendor/tra-cuu/me-bau-tra-cuu.html";
const CSS = "src/assets/tra-cuu/tra-cuu.css";
const JS = "src/assets/tra-cuu/tra-cuu.js";
const PAGE = "src/tra-cuu-trieu-chung-thai-ky.njk";
const DATA = "src/assets/tra-cuu/data";
const WEB_MARK = "/* ===================== PHẦN THÊM CHO WEBSITE";

const args = process.argv.slice(2);
const gi = args.indexOf("--goc");
const gocPath = gi >= 0 ? args.splice(gi, 2)[1] : VENDOR;
const moiPath = args[0];
if (!moiPath) {
  console.error("Cách dùng: node tools/cap-nhat-tra-cuu.mjs <bản-mới.html> [--goc <bản-cũ.html>]");
  process.exit(1);
}

function tach(html, ten) {
  const lay = (re, phan) => {
    const m = html.match(re);
    if (!m) throw new Error(`${ten}: không tìm thấy ${phan}`);
    return m[1];
  };
  const nhung = html.match(/<script type="application\/json" id="du-lieu-nhung">([\s\S]*?)<\/script>/);
  const head = html.slice(0, Math.max(0, html.indexOf("</head>")));
  return {
    dau: [...head.matchAll(/<script>[\s\S]*?<\/script>/g)].map((m) => m[0]).join("\n"),
    css: lay(/<style>\n([\s\S]*?)<\/style>/, "<style>"),
    body: lay(/<body[^>]*>\n([\s\S]*?)<script>\n/, "phần HTML giữa <body> và <script>"),
    js: lay(/<script>\n([\s\S]*?)<\/script>\s*<\/body>/, "<script> chính"),
    data: nhung ? JSON.parse(nhung[1]) : null,
  };
}

const tmp = mkdtempSync(join(tmpdir(), "tra-cuu-"));
function gop3(web, goc, moi, ten) {
  const [a, b, c] = ["web", "goc", "moi"].map((x) => join(tmp, `${ten}.${x}`));
  writeFileSync(a, web);
  writeFileSync(b, goc);
  writeFileSync(c, moi);
  const r = spawnSync("git", ["merge-file", "-L", "web", "-L", "goc", "-L", "moi", a, b, c]);
  if (r.status === null || r.status < 0 || r.status > 127) throw new Error(`git merge-file lỗi: ${r.stderr}`);
  return { text: readFileSync(a, "utf8"), xungDot: r.status };
}

const goc = tach(readFileSync(gocPath, "utf8"), gocPath);
const moi = tach(readFileSync(moiPath, "utf8"), moiPath);
const bao = [];

// 1. Dữ liệu
if (moi.data) {
  for (const [k, v] of Object.entries(moi.data)) {
    const one = (x) => JSON.stringify(x);
    writeFileSync(join(DATA, `${k}.json`), Array.isArray(v) ? `[\n${v.map(one).join(",\n")}\n]\n` : `${one(v)}\n`);
  }
  bao.push(`Dữ liệu: đã ghi ${Object.keys(moi.data).length} file vào ${DATA}/ (${Object.keys(moi.data).join(", ")}).`);
} else {
  bao.push("Dữ liệu: bản mới không có dữ liệu nhúng, hãy chép thư mục data/ của artifact vào " + DATA + "/.");
}

// 2. CSS
{
  const s = readFileSync(CSS, "utf8");
  const dau = s.slice(0, s.indexOf("*/\n") + 3);
  const i = s.indexOf(WEB_MARK);
  if (i < 0) throw new Error(`${CSS}: không thấy dòng "PHẦN THÊM CHO WEBSITE"`);
  writeFileSync(CSS, dau + moi.css.replace(/\n*$/, "\n") + "\n" + s.slice(i));
  bao.push("CSS: đã thay phần gốc, giữ phần thêm cho website.");
}

// 3a. JS
{
  const s = readFileSync(JS, "utf8");
  const dau = s.slice(0, s.indexOf("*/\n") + 3);
  const r = gop3(s.slice(dau.length), goc.js, moi.js, "js");
  writeFileSync(JS, dau + r.text);
  bao.push(r.xungDot ? `JS: ${r.xungDot} chỗ xung đột trong ${JS}, cần chọn tay.` : "JS: gộp xong, không xung đột.");
}

// 3b. HTML trong trang .njk (giữa thẻ <body ...> và <script src=...>)
{
  const L = readFileSync(PAGE, "utf8").split("\n");
  const a = L.findIndex((l) => l.startsWith("<body "));
  const b = L.findIndex((l, i) => i > a && l.startsWith("<script src="));
  if (a < 0 || b < 0) throw new Error(`${PAGE}: không thấy <body ...> hoặc <script src=...>`);
  const r = gop3(L.slice(a + 1, b).join("\n") + "\n", goc.body, moi.body, "html");
  writeFileSync(PAGE, [...L.slice(0, a + 1), r.text.replace(/\n$/, ""), ...L.slice(b)].join("\n"));
  bao.push(r.xungDot ? `HTML: ${r.xungDot} chỗ xung đột trong ${PAGE}, cần chọn tay.` : "HTML: gộp xong, không xung đột.");
}

// 4. Script đầu trang (trong <head>)
{
  const L = readFileSync(PAGE, "utf8").split("\n");
  const a = L.findIndex((l) => l.startsWith("{# tra-cuu-head: bắt đầu"));
  const b = L.findIndex((l, i) => i > a && l.startsWith("{# tra-cuu-head: hết"));
  if (a < 0 || b < 0) {
    bao.push(moi.dau ? `Script đầu trang: KHÔNG thấy dòng {# tra-cuu-head: ... #} trong ${PAGE}, cần chép tay script trong <head> của bản mới.` : "Script đầu trang: bản mới không có.");
  } else {
    const raw = /\{[{%#]/.test(moi.dau);
    const dau = moi.dau ? (raw ? `{% raw %}${moi.dau}{% endraw %}` : moi.dau).split("\n") : [];
    const cu = L.slice(a + 1, b).join("\n");
    writeFileSync(PAGE, [...L.slice(0, a + 1), ...dau, ...L.slice(b)].join("\n"));
    bao.push(cu === dau.join("\n") ? "Script đầu trang: không đổi." : "Script đầu trang: đã thay theo bản mới.");
  }
}

// 5. Gốc cho lần sau
if (moiPath !== VENDOR) {
  mkdirSync("vendor/tra-cuu", { recursive: true });
  copyFileSync(moiPath, VENDOR);
  bao.push(`Đã lưu bản mới vào ${VENDOR}.`);
}
rmSync(tmp, { recursive: true, force: true });

console.log(bao.join("\n"));
console.log(
  "\nViệc còn lại: sửa các chỗ xung đột (nếu có); thêm width/height cho thẻ <svg> mới; chạy npm run build " +
    "và thử trang /tra-cuu-trieu-chung-thai-ky/ cùng ô tra cứu ở trang chủ."
);
