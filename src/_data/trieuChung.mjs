// Trang riêng cho từng triệu chứng (/trieu-chung/<đường dẫn>/), lấy thẳng nội dung từ dữ liệu của công cụ tra cứu
// (src/assets/tra-cuu/data/): sửa dữ liệu là trang đổi theo. Trang: src/trieu-chung.njk, danh sách: src/trieu-chung-danh-sach.njk.
// Mục Em bé 0–6 tháng không có trang riêng (ngoài chuyên khoa sản).
import { readFileSync } from "node:fs";

const doc = (f) => JSON.parse(readFileSync(new URL(`../assets/tra-cuu/data/${f}.json`, import.meta.url), "utf8"));

// Ngày sửa nội dung gần nhất và ngày bác sĩ duyệt (để trống khi chưa duyệt). Đổi khi cập nhật dữ liệu.
const CAP_NHAT = "2026-12-24";
const DUYET = "2026-12-24";

// mã triệu chứng: [đường dẫn, tên trên trang]. Đường dẫn đã lên Google thì đừng đổi.
const TRANG = {
  "ra-mau": ["ra-mau-khi-mang-thai", "Ra máu khi mang thai"],
  "ra-nuoc": ["ra-nuoc-am-dao-nghi-vo-oi", "Ra nước âm đạo, nghi vỡ ối"],
  "khi-hu": ["khi-hu-ngua-vung-kin-khi-mang-thai", "Khí hư thay đổi, ngứa vùng kín khi mang thai"],
  "dau-bung": ["dau-bung-khi-mang-thai", "Đau bụng khi mang thai"],
  "go-bung": ["go-bung-cung-bung-khi-mang-thai", "Gò bụng, cứng bụng khi mang thai"],
  "dau-tren-ron": ["dau-bung-tren-ron-khi-mang-thai", "Đau vùng trên rốn khi mang thai"],
  "dau-chau": ["dau-xuong-mu-dau-hang-khi-mang-thai", "Đau xương mu, đau háng khi mang thai"],
  "thai-may": ["thai-may-it", "Thai máy ít đi, không thấy thai máy"],
  "dau-dau": ["dau-dau-khi-mang-thai", "Đau đầu khi mang thai"],
  "nhin-mo": ["nhin-mo-hoa-mat-khi-mang-thai", "Nhìn mờ, hoa mắt khi mang thai"],
  "chong-mat": ["chong-mat-choang-ngat-khi-mang-thai", "Chóng mặt, choáng, ngất khi mang thai"],
  "co-giat": ["co-giat-khi-mang-thai", "Co giật khi mang thai"],
  "te-tay": ["te-tay-khi-mang-thai", "Tê tay khi mang thai"],
  "phu": ["phu-chan-tay-mat-khi-mang-thai", "Phù chân, tay, mặt khi mang thai"],
  "dau-chan": ["sung-dau-mot-ben-chan-khi-mang-thai", "Sưng đau một bên chân khi mang thai"],
  "kho-tho": ["kho-tho-khi-mang-thai", "Khó thở khi mang thai"],
  "dau-nguc": ["dau-nguc-hoi-hop-khi-mang-thai", "Đau ngực, hồi hộp khi mang thai"],
  "gian-tm": ["gian-tinh-mach-khi-mang-thai", "Giãn tĩnh mạch khi mang thai"],
  "chuot-rut": ["chuot-rut-khi-mang-thai", "Chuột rút khi mang thai"],
  "buon-non": ["buon-non-om-nghen", "Buồn nôn, nôn nhiều do ốm nghén"],
  "o-nong": ["o-nong-trao-nguoc-khi-mang-thai", "Ợ nóng, trào ngược khi mang thai"],
  "tao-bon": ["tao-bon-khi-mang-thai", "Táo bón khi mang thai"],
  "tri": ["tri-khi-mang-thai", "Trĩ khi mang thai"],
  "tieu-chay": ["tieu-chay-khi-mang-thai", "Tiêu chảy khi mang thai"],
  "tieu-buot": ["tieu-nhieu-tieu-buot-khi-mang-thai", "Tiểu nhiều, tiểu buốt khi mang thai"],
  "ngua": ["ngua-khi-mang-thai", "Ngứa khi mang thai"],
  "phat-ban": ["phat-ban-khi-mang-thai", "Phát ban khi mang thai"],
  "sot": ["sot-khi-mang-thai", "Sốt khi mang thai"],
  "cam-lanh": ["ho-cam-lanh-khi-mang-thai", "Ho, cảm lạnh khi mang thai"],
  "met-moi": ["met-moi-khi-mang-thai", "Mệt mỏi khi mang thai"],
  "mat-ngu": ["mat-ngu-khi-mang-thai", "Mất ngủ khi mang thai"],
  "dau-lung": ["dau-lung-khi-mang-thai", "Đau lưng khi mang thai"],
  "cang-vu": ["cang-dau-vu-khi-mang-thai", "Căng đau vú khi mang thai"],
  "da": ["sam-da-ran-da-khi-mang-thai", "Sạm da, rạn da khi mang thai"],
  "chay-mau-rang": ["chay-mau-chan-rang-khi-mang-thai", "Chảy máu chân răng khi mang thai"],
  "tam-trang": ["buon-ba-lo-au-khi-mang-thai", "Buồn bã, lo âu khi mang thai"],
  "nga": ["te-nga-va-dap-bung-khi-mang-thai", "Té ngã, va đập bụng khi mang thai"],
  "huyet-ap": ["huyet-ap-cao-khi-mang-thai", "Huyết áp cao khi mang thai"],
  "ss-ra-mau": ["ra-mau-san-dich-sau-sinh", "Ra máu, sản dịch sau sinh"],
  "ss-dau-bung": ["dau-bung-sau-sinh", "Đau bụng sau sinh"],
  "ss-vet-khau": ["dau-vet-khau-tang-sinh-mon", "Đau, sưng vết khâu tầng sinh môn"],
  "ss-vet-mo": ["vet-mo-lay-thai-dau-do-chay-dich", "Vết mổ lấy thai đau, đỏ, chảy dịch"],
  "ss-vu": ["tac-tia-sua-viem-vu", "Tắc tia sữa, viêm vú"],
  "ss-dau-ti": ["nut-dau-vu-khi-cho-con-bu", "Đau, nứt đầu vú khi cho con bú"],
  "ss-it-sua": ["it-sua-sau-sinh", "Ít sữa, sữa về chậm sau sinh"],
  "ss-dau-dau": ["dau-dau-huyet-ap-cao-sau-sinh", "Đau đầu, huyết áp cao sau sinh"],
  "ss-kho-tho": ["kho-tho-dau-nguc-sau-sinh", "Khó thở, đau ngực sau sinh"],
  "ss-chan": ["phu-chan-sung-chan-sau-sinh", "Phù chân, sưng đau chân sau sinh"],
  "ss-sot": ["sot-sau-sinh", "Sốt sau sinh"],
  "ss-tam-trang": ["buon-ba-tram-cam-sau-sinh", "Buồn bã, lo âu, trầm cảm sau sinh"],
  "ss-chong-mat": ["chong-mat-met-moi-sau-sinh", "Chóng mặt, mệt mỏi sau sinh"],
  "ss-tieu": ["tieu-kho-tieu-buot-sau-sinh", "Tiểu khó, tiểu buốt sau sinh"],
  "ss-tao-bon": ["tao-bon-tri-sau-sinh", "Táo bón, trĩ sau sinh"],
  "ss-non": ["buon-non-sau-sinh", "Buồn nôn, nôn sau sinh"],
};
// Phần sau dấu hai chấm của tiêu đề, khi khác câu chung.
const DUOI = {
  "ra-nuoc": "cần làm gì ngay?",
  "co-giat": "xử trí thế nào?",
  "dau-chan": "vì sao cần khám ngay?",
  "huyet-ap": "bao nhiêu là nguy hiểm?",
};
const DT = { thai: "Khi mang thai", me: "Sau sinh" };

const thuong = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const viet = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Câu hỏi của công cụ viết thành dòng dấu hiệu, xếp theo mức. Câu đổi mức theo tuần thai thì tách làm hai dòng.
function nhomDauHieu(s) {
  const nhom = { 4: [], 3: [], 2: [] };
  const them = (m, chu, g) => nhom[m] && nhom[m].push({ q: chu, g });
  for (const q of s.hoi) {
    const tuan = /tuần|3 tháng/.test(q.q), doi = q.truoc && q.truoc.m !== q.m;
    const nhan = doi ? `Từ tuần ${q.truoc.den}: ` : tuan ? "" : q.tu && q.den ? `Tuần ${q.tu} đến ${q.den}: ` : q.tu ? `Từ tuần ${q.tu}: ` : q.den ? `Trước tuần ${q.den}: ` : "";
    them(q.m, nhan ? nhan + thuong(q.q) : q.q, q.g);
    if (doi) them(q.truoc.m, `Trước tuần ${q.truoc.den}: ${thuong(q.truoc.q || q.q)}`, q.truoc.g);
  }
  return nhom;
}

// Mô tả cho Google (khoảng 160 ký tự): ưu tiên câu nói khi nào cần đi khám trong phần tóm tắt, thêm câu đầu nếu còn chỗ.
const NEN_KHAM = /đi khám|đi ngay|khám ngay|được khám|cấp cứu|gọi bác sĩ|bác sĩ đánh giá|có thể là|nguy hiểm|cần điều trị/i;
function moTa(s) {
  const cau = (s.tom.match(/[^.!?]+[.!?]+(?=\s|$)/g) || [s.tom]).map((c) => c.trim());
  const i = cau.findIndex((c, k) => k > 0 && NEN_KHAM.test(c));
  let t = i > 0 && !NEN_KHAM.test(cau[0]) ? ((cau[0] + " " + cau[i]).length <= 165 ? cau[0] + " " + cau[i] : cau[i]) : cau[0];
  if (t.length > 165) t = t.slice(0, 160).replace(/[\s,;:]+\S*$/, "") + "…";
  t = viet(t.replace(/^Nhưng /, ""));
  const duoi = s.muc === 4 ? " Xem cách xử trí trong lúc chờ." : NEN_KHAM.test(t) ? " Xem đủ các dấu hiệu và việc nên làm." : " Xem dấu hiệu cần đi khám ngay và việc nên làm.";
  return t.length + duoi.length <= 165 ? t + duoi : t;
}

/* ---------- nối bài viết với triệu chứng theo tiêu đề ---------- */
const tu = (s) => String(s || "").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean);
const MOT_TU = new Set(["sốt", "ngứa", "phù", "trĩ"]);
const CUM_THEM = { "huyet-ap": ["huyết áp"] };
const SAU_SINH = /sau sinh|sau đẻ|hậu sản|cho con bú|tia sữa|ít sữa|vết mổ/i;
const CHUYEN_MUC = new Set(["Thai sản", "Hỏi đáp"]);
// Cụm dài nhất của triệu chứng nằm trọn trong tiêu đề bài: trả về số từ của cụm, 0 là không khớp.
function khop(t, tieuDe) {
  if ((t.dt === "me") !== SAU_SINH.test(tieuDe)) return 0;
  const T = ` ${tu(tieuDe).join(" ")} `;
  return t.cum.reduce((n, c) => (c.n > n && T.includes(` ${c.s} `) ? c.n : n), 0);
}

export default function () {
  const tc = doc("trieu-chung"), nguon = Object.fromEntries(doc("nguon").map((n) => [n.id, n])), chung = doc("chung");
  const thieu = tc.filter((s) => s.dt !== "be" && !TRANG[s.id]).map((s) => s.id);
  if (thieu.length) console.warn(`[tra-cuu] Chưa có đường dẫn trong src/_data/trieuChung.mjs nên chưa tạo trang riêng: ${thieu.join(", ")}`);
  const url = (id) => `/trieu-chung/${TRANG[id][0]}/`;
  const ds = tc.filter((s) => s.dt !== "be" && TRANG[s.id]).map((s) => {
    const ten = TRANG[s.id][1], dauHieu = nhomDauHieu(s);
    const duoi = DUOI[s.id] || (dauHieu[4].length || dauHieu[3].length ? "khi nào cần đi khám ngay?" : "khi nào cần đi khám?");
    return {
      id: s.id, dt: s.dt, nhom: s.nhom, muc: s.muc, url: url(s.id), ten, tieuDe: `${ten}: ${duoi}`, moTa: moTa(s), tom: s.tom, dauHieu,
      theoTuan: (s.muct || []).map((x) => x.g), tuTuan: Math.max(0, ...(s.muct || []).map((x) => x.den || 0)),
      capCuu: thuong(chung[s.dt].q.replace(/^Đang có /, "")), nn: s.nn, lam: s.lam, luu: s.luu || "", congCu: `/tra-cuu-trieu-chung-thai-ky/#tc-${s.id}`,
      lq: (s.lq || []).filter((x) => TRANG[x]).map((x) => ({ ten: TRANG[x][1], url: url(x) })),
      nguon: s.src.map((x) => nguon[x]).filter(Boolean),
      cum: [...new Set([ten, s.ten, ...ten.split(","), ...s.khac, ...(CUM_THEM[s.id] || [])].map((x) => tu(x).join(" ")).map((x) => x.replace(/ khi mang thai$/, "")))]
        .map((x) => ({ s: x, n: x.split(" ").length })).filter((x) => x.n > 1 || MOT_TU.has(x.s)),
    };
  });
  return {
    ds, capNhat: CAP_NHAT, duyet: DUYET,
    nhom: Object.entries(DT).map(([dt, ten]) => ({ dt, ten, ds: ds.filter((t) => t.dt === dt) })),
    // mã triệu chứng -> đường dẫn, cho công cụ tra cứu (data-trang ở thẻ <body>)
    duongDan: Object.fromEntries(ds.map((t) => [t.id, t.url])),
    // Bài viết hợp với một triệu chứng; triệu chứng hợp với một bài viết.
    baiCho: (posts, t, n) => (posts || []).filter((p) => CHUYEN_MUC.has(p.data.category)).map((p) => [khop(t, p.data.title), p]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]),
    chuaBai: (tieuDe, muc, n) => (CHUYEN_MUC.has(muc) ? ds.map((t) => [khop(t, tieuDe), t]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]) : []),
  };
}
