// Tạo /assets/tra-cuu/tim-kiem.js khi build: lấy khối tìm kiếm của công cụ tra cứu
// (từ /*SEARCH-START*/ đến /*SEARCH-END*/ trong src/assets/tra-cuu/tra-cuu.js) để ô tra cứu
// ở trang chủ tìm giống hệt trang công cụ, kể cả cảnh báo khi gõ dấu hiệu cấp cứu.
// Cập nhật công cụ là trang chủ tự theo, không phải chép tay. Không tìm thấy khối đó thì
// xuất `window.TCTimKiem = null`: ô ở trang chủ vẫn chạy, chỉ là chuyển sang trang công cụ (?q=).
import { readFileSync } from "node:fs";

export const data = {
  permalink: "/assets/tra-cuu/tim-kiem.js",
  eleventyExcludeFromCollections: true,
};

export function render() {
  const src = readFileSync(new URL("./assets/tra-cuu/tra-cuu.js", import.meta.url), "utf8");
  const block = (src.split("/*SEARCH-START*/")[1] || "").split("/*SEARCH-END*/")[0];
  const line = (name) => (src.match(new RegExp(`^const ${name} = .*;$`, "m")) || [])[0];
  const need = ["norm", "QUICK"].map(line);
  if (!block.trim() || need.some((x) => !x)) {
    console.warn("[tra-cuu] Không tìm thấy khối tìm kiếm (SEARCH-START/END, norm, QUICK) trong tra-cuu.js");
    return "window.TCTimKiem = null;\n";
  }
  return `/* Tự tạo khi build từ src/assets/tra-cuu/tra-cuu.js (src/tra-cuu-tim-kiem.11ty.js). Đừng sửa tay. */
window.TCTimKiem = (() => {
${need.join("\n")}
${line("QTAG") || "const QTAG = {};"}
const D = { tc: [], tv: [] };
${block.trim()}
return {
  nap(tc, tv) { D.tc = tc || []; D.tv = tv || []; buildIndex(); },
  search, flagOf, FLAG,
  nhan: (lv) => (lv === 1 ? "Thường gặp" : QTAG[lv] || ""),
};
})();
`;
}
