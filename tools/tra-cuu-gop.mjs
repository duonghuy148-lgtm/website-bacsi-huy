// Dùng chung cho tools/cap-nhat-tra-cuu.mjs (bản gốc -> web) và tools/xuat-ban-goc.mjs (web -> bản gốc):
// tách bản gốc một file, đọc các phần tương ứng của bản web, gộp 3 chiều chữ và dữ liệu.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const VENDOR = "vendor/tra-cuu/me-bau-tra-cuu.html";
export const CSS = "src/assets/tra-cuu/tra-cuu.css";
export const JS = "src/assets/tra-cuu/tra-cuu.js";
export const PAGE = "src/tra-cuu-trieu-chung-thai-ky.njk";
export const DATA = "src/assets/tra-cuu/data";
export const TEN_DATA = ["trieu-chung", "tuan-thai", "thu-vien", "nhom-thu-vien", "nguon", "giai-doan", "chung"];
const WEB_MARK = "/* ===================== PHẦN THÊM CHO WEBSITE";

/* ---------- bản gốc một file ---------- */
const NHUNG = /<script type="application\/json" id="du-lieu-nhung">([\s\S]*?)<\/script>/;
const PHAN = {
  css: [/<style>\n([\s\S]*?)<\/style>/, "<style>"],
  body: [/<body[^>]*>\n([\s\S]*?)<script>\n/, "phần HTML giữa <body> và <script>"],
  js: [/<script>\n([\s\S]*?)<\/script>\s*<\/body>/, "<script> chính"],
};
export function tachBanGoc(html, ten) {
  const o = {};
  for (const [k, [re, phan]] of Object.entries(PHAN)) {
    const m = html.match(re);
    if (!m) throw new Error(`${ten}: không tìm thấy ${phan}`);
    o[k] = m[1];
  }
  const nhung = html.match(NHUNG), head = html.slice(0, Math.max(0, html.indexOf("</head>")));
  o.dau = [...head.matchAll(/<script>[\s\S]*?<\/script>/g)].map((m) => m[0]).join("\n");
  o.data = nhung ? JSON.parse(nhung[1]) : null;
  return o;
}
// Thay các phần css, body, js, data vào khung của bản gốc (tiêu đề, thẻ <head>… giữ nguyên). data = null: bỏ dữ liệu nhúng.
export function ghepBanGoc(html, o) {
  for (const k of ["css", "body", "js"]) html = html.replace(PHAN[k][0], (m, cu) => { const i = m.indexOf(cu); return m.slice(0, i) + o[k] + m.slice(i + cu.length); });
  if (o.data) return html.replace(NHUNG, () => `<script type="application/json" id="du-lieu-nhung">${JSON.stringify(o.data).replace(/</g, "\\u003c")}</script>`);
  return html.replace(new RegExp(NHUNG.source + "\\n?"), "");
}

/* ---------- bản web: doc(đường dẫn) trả về nội dung file ---------- */
export function tachWeb(doc) {
  const css = doc(CSS), js = doc(JS), L = doc(PAGE).split("\n");
  const cuoi = css.indexOf(WEB_MARK), dauCss = css.slice(0, css.indexOf("*/\n") + 3), dauJs = js.slice(0, js.indexOf("*/\n") + 3);
  if (cuoi < 0) throw new Error(`${CSS}: không thấy dòng "PHẦN THÊM CHO WEBSITE"`);
  const a = L.findIndex((l) => l.startsWith("<body ")), b = L.findIndex((l, i) => i > a && l.startsWith("<script src="));
  if (a < 0 || b < 0) throw new Error(`${PAGE}: không thấy <body ...> hoặc <script src=...>`);
  return {
    dauCss, css: css.slice(dauCss.length, cuoi).replace(/\n*$/, "\n"), cuoiCss: css.slice(cuoi),
    dauJs, js: js.slice(dauJs.length),
    truoc: L.slice(0, a + 1), body: L.slice(a + 1, b).join("\n") + "\n", sau: L.slice(b),
    data: Object.fromEntries(TEN_DATA.map((k) => [k, JSON.parse(doc(`${DATA}/${k}.json`))])),
  };
}
export const chuCss = (w) => w.dauCss + w.css.replace(/\n*$/, "\n") + "\n" + w.cuoiCss;
export const chuTrang = (w) => [...w.truoc, w.body.replace(/\n$/, ""), ...w.sau].join("\n");
export const chuData = (v) => (Array.isArray(v) ? `[\n${v.map((x) => JSON.stringify(x)).join(",\n")}\n]\n` : `${JSON.stringify(v)}\n`);

/* ---------- gộp 3 chiều ---------- */
// Chữ: git merge-file. Trả về { text, xungDot } (xungDot: số chỗ hai bên cùng sửa, trong text có dấu <<<<<<< ======= >>>>>>>).
export function gopChu(web, goc, moi, ten) {
  const tmp = mkdtempSync(join(tmpdir(), "tra-cuu-"));
  try {
    const [a, b, c] = ["web", "goc", "moi"].map((x) => join(tmp, `${ten}.${x}`));
    writeFileSync(a, web); writeFileSync(b, goc); writeFileSync(c, moi);
    const r = spawnSync("git", ["merge-file", "-L", "web", "-L", "goc", "-L", "moi", a, b, c]);
    if (r.status === null || r.status < 0 || r.status > 127) throw new Error(`git merge-file lỗi: ${r.stderr}`);
    return { text: readFileSync(a, "utf8"), xungDot: r.status };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

// Dữ liệu: từng mục (theo id, tuần w, chữ câu hỏi q hoặc phần tử đầu), từng trường. Bên nào sửa thì lấy bên đó;
// hai bên cùng sửa khác nhau thì lấy bản mới và ghi vào ghi.xungDot để người cập nhật xem lại. Câu chữ đã sửa lời mà vẫn giống
// câu cũ (từ 60% số từ) thì coi là cùng một mục; câu bên bản mới được ghép kiểu này ghi vào ghi.doiChu.
const giong = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const laObj = (x) => x && typeof x === "object" && !Array.isArray(x);
const cacTu = (s) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
function giongNhau(a, b) {
  const x = cacTu(a), y = cacTu(b), con = [...y];
  if (Math.min(x.length, y.length) < 4) return 0;
  const chung = x.filter((t) => { const i = con.indexOf(t); if (i < 0) return false; con.splice(i, 1); return true; }).length;
  return (2 * chung) / (x.length + y.length);
}
function khoaCua(ds) {
  const doiTuong = ds.filter((x) => x && typeof x === "object").length;
  if (!doiTuong) return { cua: (x) => (typeof x === "string" ? x : JSON.stringify(x)), chu: true };
  if (doiTuong < ds.length) return null;
  for (const k of ["id", "w", "q"]) if (ds.every((x) => laObj(x) && x[k] != null)) return { cua: (x) => String(x[k]), chu: k === "q" };
  return ds.every((x) => Array.isArray(x)) ? { cua: (x) => String(x[0]), chu: true } : null;
}
// Khóa của từng mục trong ds, quy về khóa của mục tương ứng ở bản gốc G (kể cả khi mục đã được sửa lời).
function khoaTheoGoc(ds, G, khoa, khiGhep) {
  const g = new Set(G.map(khoa.cua)), ra = ds.map(khoa.cua), co = new Set(ra);
  if (!khoa.chu) return ra;
  const thieu = [...g].filter((k) => !co.has(k)), cap = [];
  ra.forEach((k, i) => { if (!g.has(k)) thieu.forEach((c) => { const d = giongNhau(k, c); if (d >= 0.6) cap.push([d, i, c]); }); });
  const daI = new Set(), daC = new Set();
  for (const [, i, c] of cap.sort((x, y) => y[0] - x[0])) if (!daI.has(i) && !daC.has(c)) { daI.add(i); daC.add(c); khiGhep(c, ra[i]); ra[i] = c; }
  return ra;
}
export function gopDuLieu(web, goc, moi, noi = "", ghi = { xungDot: [], doiChu: [] }) {
  if (giong(web, moi) || giong(goc, moi)) return web;
  if (giong(goc, web)) return moi;
  if (laObj(web) && laObj(moi) && (goc === undefined || laObj(goc))) {
    const o = {};
    for (const k of new Set([...Object.keys(moi), ...Object.keys(web)])) {
      const v = gopDuLieu(web[k], (goc || {})[k], moi[k], `${noi}.${k}`, ghi);
      if (v !== undefined) o[k] = v;
    }
    return o;
  }
  const G = goc === undefined ? [] : goc, khoa = [web, G, moi].every(Array.isArray) && khoaCua([...web, ...G, ...moi]);
  if (khoa && [web, G, moi].every((ds) => new Set(ds.map(khoa.cua)).size === ds.length)) return gopMang(web, G, moi, khoa, noi, ghi);
  ghi.xungDot.push({ noi, goc, web, moi });
  return moi === undefined ? web : moi;
}
// Thứ tự theo bản mới; mục chỉ web có thì chèn sau mục đứng trước nó ở bản web.
function gopMang(W, G, M, khoa, noi, ghi) {
  const map = (ds, ks) => new Map(ds.map((x, i) => [ks[i], x]));
  const g = map(G, G.map(khoa.cua)), w = map(W, khoaTheoGoc(W, G, khoa, () => {}));
  const m = map(M, khoaTheoGoc(M, G, khoa, (cu, chu) => { if (w.has(cu) && !giong(w.get(cu), g.get(cu))) ghi.doiChu.push({ noi, cu, chu }); }));
  const ra = [];
  for (const [k, x] of m) {
    if (w.has(k)) ra.push([k, gopDuLieu(w.get(k), g.get(k), x, `${noi}[${k}]`, ghi)]);
    else if (!g.has(k)) ra.push([k, x]);
    else if (!giong(g.get(k), x)) { ghi.xungDot.push({ noi: `${noi}[${k}]`, goc: g.get(k), web: undefined, moi: x }); ra.push([k, x]); } // web đã bỏ, bác sĩ lại sửa
  }
  let truoc = null;
  for (const [k, x] of w) {
    if (!m.has(k)) {
      if (g.has(k) && giong(g.get(k), x)) continue; // bản mới đã bỏ, web không sửa
      if (g.has(k)) ghi.xungDot.push({ noi: `${noi}[${k}]`, goc: g.get(k), web: x, moi: undefined }); // bản mới đã bỏ, web có sửa: giữ lại để xem
      ra.splice(ra.findIndex((y) => y[0] === truoc) + 1, 0, [k, x]);
    }
    truoc = k;
  }
  return ra.map((y) => y[1]);
}
const ngan = (v) => { const s = JSON.stringify(v); return s === undefined ? "(không có)" : s.length > 220 ? s.slice(0, 220) + "…" : s; };
export const inXungDot = (ds) => ds.map((x) => `  - ${x.noi}\n      gốc: ${ngan(x.goc)}\n      web: ${ngan(x.web)}\n      mới: ${ngan(x.moi)}`).join("\n");

/* ---------- phần chỉ web mới có trong trang .njk ---------- */
// Nằm giữa {# chỉ web #} và {# hết chỉ web #}. Chỗ web thay cho bản gốc thì kết thúc bằng {# bản gốc: … #} chứa nguyên chữ bản gốc.
const DONG = { mo: "{# chỉ web #}", het: "{# hết chỉ web #}", goc: "{# bản gốc:", dong: "#}" };
const cacDong = (s) => s.replace(/\n$/, "").split("\n");
// Tách phần HTML của web thành chữ theo bản gốc và các khối chỉ web (tu, den: vị trí dòng trong chữ theo bản gốc).
export function tachChiWeb(body) {
  const ra = [], khoi = [];
  let k = null, trongGoc = false;
  for (const l of cacDong(body)) {
    const t = l.trim();
    if (!k) { if (t === DONG.mo) k = { tu: ra.length, web: [] }; else ra.push(l); continue; }
    if (trongGoc ? t === DONG.dong : t === DONG.het) { khoi.push({ ...k, den: ra.length, thay: trongGoc }); k = null; trongGoc = false; }
    else if (!trongGoc && t === DONG.goc) trongGoc = true;
    else (trongGoc ? ra : k.web).push(l);
  }
  if (k) throw new Error(`${PAGE}: khối {# chỉ web #} thứ ${khoi.length + 1} chưa đóng`);
  return { goc: ra.join("\n") + "\n", khoi };
}
// Đặt các khối chỉ web trở lại vào bản đã gộp: gióng từng dòng (dãy con chung dài nhất) để tìm đúng chỗ dù dòng bên cạnh đã đổi.
export function ghepChiWeb(moi, { goc, khoi }) {
  const A = cacDong(goc), B = cacDong(moi), n = A.length, m = B.length, dai = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dai[i][j] = A[i] === B[j] ? dai[i + 1][j + 1] + 1 : Math.max(dai[i + 1][j], dai[i][j + 1]);
  const ung = new Map([[-1, -1], [n, m]]);
  for (let i = 0, j = 0; i < n && j < m;) { if (A[i] === B[j]) ung.set(i++, j++); else if (dai[i + 1][j] >= dai[i][j + 1]) i++; else j++; }
  const sau = (v) => { let i = v - 1; while (!ung.has(i)) i--; return [ung.get(i) + 1, v - 1 - i]; }; // theo dòng đứng trước
  const truoc = (v) => { let i = v; while (!ung.has(i)) i++; return [ung.get(i), i - v]; }; // theo dòng đứng sau
  const cho = khoi.map((k) => {
    if (k.thay) return [sau(k.tu)[0], truoc(k.den)[0]];
    const a = sau(k.tu), b = truoc(k.tu), c = a[1] <= b[1] ? a[0] : b[0];
    return [c, c];
  });
  for (let i = khoi.length - 1; i >= 0; i--) {
    const [a, b] = cho[i], k = khoi[i];
    B.splice(a, b - a, DONG.mo, ...k.web, ...(k.thay ? [DONG.goc, ...B.slice(a, b), DONG.dong] : [DONG.het]));
  }
  return B.join("\n") + "\n";
}

/* ---------- web -> bản gốc ---------- */
// JS và CSS gốc dùng chung cho cả hai nơi: tính năng chỉ web mới có đều dựa vào thuộc tính data-… của thẻ <body>,
// bản gốc không có các thuộc tính đó nên tự tắt.
export const phanBanGoc = (web) => ({ css: web.css, js: web.js, body: tachChiWeb(web.body).goc, data: web.data });
// Các phần của bản gốc đang kém bản web (chưa có chỗ mới sửa trên web).
export function khacBanGoc(web, goc) {
  const p = phanBanGoc(web), ra = TEN_DATA.filter((k) => !giong(p.data[k], (goc.data || {})[k])).map((k) => `data/${k}.json`);
  return [...ra, ...[["css", "CSS"], ["js", "JS"], ["body", "HTML"]].filter(([k]) => p[k] !== goc[k]).map((x) => x[1])];
}
