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
import { layKhoi, ghepHang } from "../tools/tra-cuu-khoi.mjs";

export const data = {
  permalink: "/assets/tra-cuu/tim-kiem.js",
  eleventyExcludeFromCollections: true,
};

const doc = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

function dung(hang, block) {
  return `/* Tự tạo khi build từ src/assets/tra-cuu/tra-cuu.js (src/tra-cuu-tim-kiem.11ty.js). Đừng sửa tay. */
window.TCTimKiem = (() => {
${hang}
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
  const block = layKhoi(src, "SEARCH");
  if (!block) return hong("không thấy khối /*SEARCH-START*/ … /*SEARCH-END*/ trong tra-cuu.js");
  const tc = JSON.parse(doc("./assets/tra-cuu/data/trieu-chung.json"));
  const tv = JSON.parse(doc("./assets/tra-cuu/data/thu-vien.json"));
  const { code, loi } = ghepHang(src, (hang) => dung(hang, block), (ma) => thu(ma, tc, tv));
  return loi ? hong(loi) : code;
}
