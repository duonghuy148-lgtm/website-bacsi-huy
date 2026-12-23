// Dùng chung cho build (src/tra-cuu-tim-kiem.11ty.js) và bộ kiểm tra (tools/kiem-tra-tra-cuu.mjs):
// lấy từng khối mã của src/assets/tra-cuu/tra-cuu.js, nằm giữa /*TÊN-START*/ và /*TÊN-END*/, để chạy thử ngoài trình duyệt.

export const layKhoi = (src, ten) => (src.split(`/*${ten}-START*/`)[1] || "").split(`/*${ten}-END*/`)[0].trim();

// Câu `const NAME = …;` đầy đủ (có thể nhiều dòng): đếm ngoặc, bỏ qua nội dung chuỗi.
export function layHang(src, name) {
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

// Dựng mã bằng `dung(hang)`, chạy bằng `thu(code)` (trả về lỗi, hoặc "" nếu chạy được). Báo thiếu tên nào thì lấy
// hằng số tên đó trong `src` rồi thử lại. Trả về { code } hoặc { loi }.
export function ghepHang(src, dung, thu) {
  const hang = [];
  for (;;) {
    const code = dung(hang.map((h) => h.text).join("\n"));
    const loi = thu(code);
    if (!loi) return { code };
    const ten = (/^(\w+) is not defined$/.exec(loi) || [])[1];
    const h = ten && !hang.some((x) => x.ten === ten) && layHang(src, ten);
    if (!h) return { loi };
    hang.push(h);
    hang.sort((a, b) => a.i - b.i);
  }
}
