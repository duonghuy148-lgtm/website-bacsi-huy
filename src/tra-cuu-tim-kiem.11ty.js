// Tạo /assets/tra-cuu/tim-kiem.js khi build: lấy khối tìm kiếm của công cụ tra cứu
// (từ /*SEARCH-START*/ đến /*SEARCH-END*/ trong src/assets/tra-cuu/tra-cuu.js) để ô tra cứu
// ở trang chủ tìm giống hệt trang công cụ, kể cả cảnh báo khi gõ dấu hiệu cấp cứu.
// Các hằng số khối đó cần (norm, QUICK, QUICK_DT, SEC…) được tự tìm: chạy thử khối với dữ liệu
// thật, báo thiếu tên nào thì lấy câu `const <tên> = …;` của tên đó trong tra-cuu.js.
// DT (đối tượng được ưu tiên khi tìm: thai, me, be) theo lựa chọn gần nhất của người dùng trên
// trang công cụ (localStorage tk-dt), mặc định là mang thai.
// Chạy thử vẫn lỗi thì xuất `window.TCTimKiem = null` và báo khi build: ô ở trang chủ vẫn chạy,
// chỉ là chuyển sang trang công cụ (?q=) để tìm ở đó.
import { readFileSync } from "node:fs";
import vm from "node:vm";

export const data = {
  permalink: "/assets/tra-cuu/tim-kiem.js",
  eleventyExcludeFromCollections: true,
};

const doc = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

// Câu `const NAME = …;` đầy đủ (có thể nhiều dòng): đếm ngoặc, bỏ qua nội dung chuỗi.
function layHang(src, name) {
  const m = new RegExp(`^const ${name} = `, "m").exec(src);
  if (!m) return null;
  let sau = 0, q = "";
  for (let i = m.index + m[0].length; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = ""; continue; }
    if (c === "'" || c === '"' || c === "`") q = c;
    else if ("([{".includes(c)) sau++;
    else if (")]}".includes(c)) sau--;
    else if (c === ";" && sau === 0) return { ten: name, i: m.index, text: src.slice(m.index, i + 1) };
  }
  return null;
}

function dung(hang, block) {
  return `/* Tự tạo khi build từ src/assets/tra-cuu/tra-cuu.js (src/tra-cuu-tim-kiem.11ty.js). Đừng sửa tay. */
window.TCTimKiem = (() => {
${hang.map((h) => h.text).join("\n")}
let DT = "thai";
try { const s = localStorage.getItem("tk-dt"); if (s === "me" || s === "be") DT = s; } catch (e) {}
const D = { tc: [], tv: [] };
${block}
return {
  nap(tc, tv) { D.tc = tc || []; D.tv = tv || []; buildIndex(); },
  search, flagOf, FLAG,
};
})();
`;
}

// Chạy thử như trên trình duyệt: nạp dữ liệu thật rồi tìm vài câu. Trả về lỗi, hoặc "" nếu chạy được.
function thu(code, tc, tv) {
  try {
    const ctx = vm.createContext({ window: {} });
    vm.runInContext(code, ctx, { timeout: 5000 });
    const T = ctx.window.TCTimKiem;
    T.nap(tc, tv);
    for (const q of ["sốt", "ra mau", "tuan 20", "150/100", "đau bụng sau sinh", "bé vàng da"]) T.search(q);
    if (!T.search("ra máu").length) return "tìm 'ra máu' không ra kết quả";
    if (T.flagOf("co giật") !== "red" || !T.FLAG.red) return "không nhận ra dấu hiệu cấp cứu 'co giật'";
    return "";
  } catch (e) {
    return String((e && e.message) || e);
  }
}

export function render() {
  const hong = (why) => {
    console.warn(`[tra-cuu] Ô tra cứu ở trang chủ sẽ chuyển sang trang công cụ (?q=): ${why}`);
    return "window.TCTimKiem = null;\n";
  };
  const src = doc("./assets/tra-cuu/tra-cuu.js");
  const block = (src.split("/*SEARCH-START*/")[1] || "").split("/*SEARCH-END*/")[0].trim();
  if (!block) return hong("không thấy khối /*SEARCH-START*/ … /*SEARCH-END*/ trong tra-cuu.js");
  const tc = JSON.parse(doc("./assets/tra-cuu/data/trieu-chung.json"));
  const tv = JSON.parse(doc("./assets/tra-cuu/data/thu-vien.json"));
  const hang = [];
  for (;;) {
    const code = dung(hang, block);
    const loi = thu(code, tc, tv);
    if (!loi) return code;
    const ten = (/^(\w+) is not defined$/.exec(loi) || [])[1];
    const h = ten && !hang.some((x) => x.ten === ten) && layHang(src, ten);
    if (!h) return hong(loi);
    hang.push(h);
    hang.sort((a, b) => a.i - b.i);
  }
}
