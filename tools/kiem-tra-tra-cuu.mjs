// Bộ kiểm tra tự động cho công cụ Tra cứu triệu chứng: chạy `npm run kiem-tra`.
//
// Chạy đúng mã đang dùng trên web (hai khối SEARCH và LUAT trong tra-cuu.js) với dữ liệu thật, không cần trình duyệt:
//   1. Dữ liệu: mã, mức, liên kết giữa các triệu chứng, nguồn tham khảo.
//   2. Cặp triệu chứng: chọn hai triệu chứng rồi trả lời "Không" hết thì gợi ý không được nhẹ hơn mức của câu
//      "Kèm <triệu chứng kia>" (câu Gọi 115 thì cặp phải ra ít nhất Đi khám ngay). Ngoại lệ cố ý nằm ở NGOAI_LE.
//   3. Gõ dấu hiệu cấp cứu phải hiện cảnh báo; câu lành không được báo nhầm.
//   4. Câu tìm kiếm thường gặp phải ra đúng triệu chứng.
//   5. Mức cần giữ (GIU): những câu bác sĩ đã xếp, tuần thai nào thì ra mức nào.
//   6. Trang "Dấu hiệu nguy hiểm": mỗi dòng phải khớp câu hỏi và mức trong dữ liệu.
//   7. Trang riêng của từng triệu chứng (/trieu-chung/…): đủ trang, đủ dấu hiệu, đúng mức.
//   8. Bản gốc trên Claude: tách được phần chỉ web khỏi trang .njk, không còn dấu xung đột; nhắc nếu bản gốc đang kém web.
// Có lỗi thì in từng dòng và thoát với mã 1. Lệnh `npm run build` không chạy bộ này, nên bài viết vẫn đăng bình thường.
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";
import { layKhoi, ghepHang } from "./tra-cuu-khoi.mjs";
import { VENDOR, CSS, JS, PAGE, tachBanGoc, tachWeb, phanBanGoc, khacBanGoc } from "./tra-cuu-gop.mjs";

const R = new URL("../", import.meta.url);
const doc = (p) => readFileSync(new URL(p, R), "utf8");
const json = (f) => JSON.parse(doc(`src/assets/tra-cuu/data/${f}.json`));
const src = doc("src/assets/tra-cuu/tra-cuu.js");
const tc = json("trieu-chung"), tv = json("thu-vien"), nguon = json("nguon"), chung = json("chung"), tuan = json("tuan-thai"), giaiDoan = json("giai-doan");
const byId = Object.fromEntries(tc.map((s) => [s.id, s]));

const loi = [], nhac = [];
let dem = 0;
const can = (dung, cau) => { dem++; if (!dung) loi.push(cau); return dung; };

/* ---------- nạp mã của công cụ ---------- */
const S = layKhoi(src, "SEARCH"), L = layKhoi(src, "LUAT");
if (!S || !L) { console.error("Không thấy khối /*SEARCH-START*/ hoặc /*LUAT-START*/ trong tra-cuu.js"); process.exit(1); }
let T;
const { loi: hong } = ghepHang(src, (hang) => `${hang}
let DT = "thai", byId = {}, cur = { id: "" }, tuoi = null;
const D = { tc: [], tv: [], chung: null }, answers = {}, bAge = () => tuoi;
${S}
${L}
T = { D, answers, search, flagOf, FLAG, setEval, comboOf, tcQs, isAuto, ckey, COMBO, QUICK_DT, okGA,
  nap(tc, tv, chung) { Object.assign(D, { tc, tv, chung }); byId = Object.fromEntries(tc.map((s) => [s.id, s])); buildIndex(); },
  dt(x) { DT = x; }, tuoi(x) { tuoi = x; } };`, (ma) => {
  try {
    const ctx = vm.createContext({ T: null, console });
    vm.runInContext(ma, ctx, { timeout: 5000 });
    T = ctx.T;
    T.nap(tc, tv, chung);
    T.search("đau đầu 150/100"); T.flagOf("huyết áp 170/110");
    T.tuoi({ d: 5, w: 0 }); T.setEval([tc.find((s) => s.dt === "me").id], null); T.tuoi(null);
    T.setEval([tc[0].id], { w: 20, d: 0, days: 140 });
    return "";
  } catch (e) { return String((e && e.message) || e); }
});
if (hong) { console.error("Không chạy thử được mã của công cụ:", hong); process.exit(1); }

const GA = (w) => (w == null ? null : { w, d: 0, days: w * 7 });
const xoa = () => { for (const k in T.answers) delete T.answers[k]; };
// Mức gợi ý khi chọn `ids` và trả lời "Không" cho mọi câu, trừ các câu trong `co` ([mã, đầu câu hỏi, câu trả lời]).
function muc(ids, w, co = []) {
  const g = GA(w), dt = byId[ids[0]].dt;
  xoa();
  T.answers[T.ckey(dt)] = false;
  for (const id of ids) {
    const A = (T.answers[id] = {});
    T.tcQs(byId[id], g).forEach((q) => { if (!T.isAuto(q, g)) A[q.i] = false; });
  }
  for (const [id, dau, v] of co) {
    const q = T.tcQs(byId[id], g).find((x) => x.q.includes(dau));
    if (!q) return `không hiện câu “${dau}”`;
    T.answers[id][q.i] = v ?? true;
  }
  const lv = T.setEval(ids, g).lv;
  xoa();
  return lv;
}
const TEN = ["", "Thường gặp", "Khám trong hôm nay", "Đi khám ngay", "Gọi 115"];
const ten = (ids) => ids.map((x) => byId[x].ten).join(" + ");

/* ---------- 1. dữ liệu ---------- */
{
  const NG = new Set(nguon.map((n) => n.id)), nguonDung = new Set(["hadlock", "robinson"]);
  const coNguon = (ds, o) => (ds || []).forEach((x) => { nguonDung.add(x); can(NG.has(x), `${o}: không có nguồn “${x}”`); });
  can(new Set(tc.map((s) => s.id)).size === tc.length, "Có triệu chứng trùng mã");
  can(NG.size === nguon.length, "Có nguồn trùng mã");
  nguon.forEach((n) => can(/^https:\/\/\S+$/.test(n.url) && n.to && n.ten, `Nguồn ${n.id}: thiếu tên hoặc địa chỉ không phải https`));
  for (const s of tc) {
    const o = `Triệu chứng ${s.id}`;
    can(["thai", "me", "be"].includes(s.dt) && s.muc >= 1 && s.muc <= 4, `${o}: đối tượng hoặc mức không hợp lệ`);
    can(s.src && s.src.length > 0, `${o}: chưa có nguồn`);
    coNguon(s.src, o);
    (s.lq || []).forEach((x) => can(byId[x] && byId[x].dt === s.dt, `${o}: triệu chứng liên quan “${x}” không có hoặc khác đối tượng`));
    (s.muct || []).forEach((x) => can(x.m >= 1 && x.m <= 4 && x.g, `${o}: muct thiếu mức hoặc lời giải thích`));
    s.hoi.forEach((q) => {
      const c = `${o}, câu “${q.q}”`;
      can(q.q && q.g && q.m >= 2 && q.m <= 4, `${c}: thiếu lời giải thích hoặc mức không hợp lệ`);
      if (q.truoc) can(q.truoc.den > 0 && q.truoc.m >= 1 && q.truoc.m <= q.m && q.truoc.g, `${c}: truoc cần den, m (không cao hơn mức chung), g`);
      (q.kem || []).forEach((x) => can(byId[x] && byId[x].dt === s.dt && x !== s.id, `${c}: kem “${x}” không có hoặc khác đối tượng`));
    });
  }
  tv.forEach((a) => { coNguon(a.src, `Bài ${a.id}`); (a.qz || []).forEach((q) => coNguon(q[3], `Bài ${a.id}`)); });
  tuan.forEach((t) => { coNguon(t.src, `Tuần ${t.w}`); (t.lq || []).forEach((x) => can(byId[x], `Tuần ${t.w}: không có triệu chứng “${x}”`)); });
  giaiDoan.forEach((x) => coNguon(x.src, "Giai đoạn"));
  [...src.matchAll(/\bs: '(\w+)'/g)].forEach((m) => coNguon([m[1]], "Bảng mốc khám"));
  nguon.filter((n) => !nguonDung.has(n.id)).forEach((n) => nhac.push(`Nguồn ${n.id} chưa được dùng ở đâu.`));
  Object.entries(T.QUICK_DT).forEach(([dt, ds]) => ds.forEach((x) => can(byId[x] && byId[x].dt === dt, `Nút chọn nhanh: không có “${x}”`)));
}

/* ---------- 2. cặp triệu chứng ---------- */
// Cặp cố ý để nhẹ hơn câu hỏi: [triệu chứng có câu "Kèm …", triệu chứng chọn cùng, tuần áp dụng, mức thấp nhất được phép, lý do].
// Câu hỏi vẫn hiện để mẹ trả lời; trả lời "Có" thì ra đúng mức của câu.
const MOI = () => true, SOM = (w) => w != null && w < 20, CHUA = (w) => w == null, CHUA_SOM = (w) => w == null || w < 20, NON = (w) => w == null || w < 37;
const NGOAI_LE = [
  // Mang thai: câu hỏi nói tới mức nặng hơn triệu chứng được chọn.
  ["phu", "kho-tho", MOI, 2, "câu hỏi nói khó nằm đầu thấp, nặng hơn khó thở thường gặp khi mang thai"],
  ["mat-ngu", "kho-tho", MOI, 2, "câu hỏi nói khó thở khi nằm"],
  ["cam-lanh", "kho-tho", MOI, 2, "câu hỏi có cả đau ngực, môi tím"],
  ["cam-lanh", "dau-nguc", MOI, 2, "đau ngực khi ho hay gặp; mục Đau ngực đã hỏi các dấu hiệu nặng"],
  ["khi-hu", "go-bung", NON, 2, "câu hỏi nói khí hư lẫn máu, nước kèm gò bụng"],
  ["dau-chau", "go-bung", NON, 2, "câu hỏi nói gò đều hoặc tức nặng tăng dần"],
  ["tieu-chay", "go-bung", NON, 2, "câu hỏi nói gò đều"],
  ["dau-lung", "go-bung", NON, 2, "câu hỏi nói đau từng cơn như hành kinh"],
  ["dau-lung", "nga", CHUA_SOM, 2, "câu hỏi nói đau dữ dội; từ tuần 20 mục Té ngã đã ra Đi khám ngay"],
  ["dau-lung", "sot", MOI, 2, "đau lưng khi sốt do cúm hay gặp; câu hỏi nói đau một bên thắt lưng"],
  ["dau-lung", "tieu-buot", MOI, 2, "câu hỏi nói đau một bên thắt lưng kèm sốt"],
  ["sot", "dau-lung", MOI, 2, "như trên"],
  ["tieu-buot", "dau-lung", MOI, 2, "như trên"],
  ["phat-ban", "sot", MOI, 2, "câu hỏi nói sốt cao, mệt lả, khó thở"],
  ["buon-non", "chong-mat", MOI, 2, "câu hỏi nói choáng, mệt lả khi đứng"],
  ["buon-non", "dau-bung", MOI, 1, "nghén kèm đau bụng lâm râm hay gặp; câu hỏi nói đau bụng nhiều"],
  // Trước tuần 20 hoặc chưa nhập tuổi thai: chưa nghĩ tới tiền sản giật, thai máy chưa đều.
  ["thai-may", "dau-bung", SOM, 1, "trước tuần 20 thai máy chưa đều là bình thường, mục Đau bụng hỏi riêng"],
  ["thai-may", "ra-mau", SOM, 2, "như trên, mục Ra máu hỏi riêng"],
  ["dau-dau", "buon-non", CHUA_SOM, 1, "đau đầu và nghén hay đi cùng nhau ở 3 tháng đầu"],
  ["dau-dau", "phu", SOM, 1, "hai triệu chứng nhẹ hay gặp"],
  ["phu", "dau-dau", SOM, 1, "như trên"],
  ["phu", "buon-non", CHUA_SOM, 1, "như trên"],
  ["buon-non", "dau-dau", CHUA, 2, "chưa biết tuổi thai: ra Khám trong hôm nay kèm lời nhắc nhập tuổi thai"],
  ["buon-non", "dau-tren-ron", CHUA, 2, "như trên"],
  ["dau-tren-ron", "buon-non", CHUA, 2, "như trên"],
  ["chong-mat", "nhin-mo", CHUA_SOM, 2, "hoa mắt thoáng qua khi đứng dậy hay gặp"],
  ["te-tay", "nhin-mo", CHUA, 2, "mục Nhìn mờ hỏi riêng"],
  ["o-nong", "nhin-mo", CHUA, 2, "như trên"],
  ["te-tay", "dau-dau", MOI, 1, "từ tuần 20 đã có luật Khám trong hôm nay"],
  ["o-nong", "dau-dau", MOI, 1, "như trên"],
  ["te-tay", "phu", MOI, 1, "hội chứng ống cổ tay hay đi cùng phù nhẹ; câu hỏi nói phù mặt, tay xuất hiện nhanh"],
  ["o-nong", "phu", MOI, 1, "phù chân nhẹ hay gặp ở cuối thai kỳ"],
  // Mẹ sau sinh
  ["ss-ra-mau", "ss-dau-bung", MOI, 1, "sản dịch và đau co hồi tử cung là bình thường; câu hỏi nói sản dịch hôi, sốt"],
  ["ss-dau-bung", "ss-ra-mau", MOI, 1, "như trên; câu hỏi nói ra máu nhiều, choáng"],
  ["ss-dau-bung", "ss-chong-mat", MOI, 2, "câu hỏi nói ra máu nhiều, choáng, ngất"],
  ["ss-dau-bung", "ss-non", MOI, 2, "câu hỏi nói bụng chướng căng, không trung tiện được"],
  ["ss-non", "ss-dau-bung", MOI, 2, "như trên"],
  ["ss-dau-ti", "ss-vu", MOI, 1, "căng tức sữa hay gặp; câu hỏi nói vùng sưng, đỏ, nóng"],
  ["ss-dau-dau", "ss-chan", MOI, 2, "câu hỏi nói phù đột ngột ở mặt, tay"],
  ["ss-chan", "ss-dau-dau", MOI, 2, "như trên"],
  ["ss-chong-mat", "ss-dau-dau", MOI, 2, "câu hỏi nói kèm nhìn mờ hoặc phù mặt"],
  // Em bé: câu hỏi nặng hơn triệu chứng được chọn.
  ["be-sot", "be-khoc", MOI, 2, "câu hỏi nói khóc thét, khóc yếu, li bì"],
  ["be-bu-kem", "be-non", MOI, 2, "câu hỏi nói bú vào là nôn hết"],
  ["be-tieu-chay", "be-bu-kem", MOI, 2, "câu hỏi nói bỏ bú hoàn toàn"],
  ["be-khoc", "be-non", MOI, 2, "câu hỏi nói khóc thét từng cơn, co chân"],
  ["be-khoc", "be-tieu-chay", MOI, 2, "như trên"],
];
{
  const TUAN = [null, 8, 15, 22, 30, 38], dung = new Set();
  let lienKet = 0;
  for (const s of tc) {
    lienKet += s.hoi.filter((q) => q.kem).length;
    for (const w of s.dt === "thai" ? TUAN : [null]) for (const q of T.tcQs(s, GA(w))) for (const x of q.kem || []) {
      const lv = muc([s.id, x], w), canM = Math.min(q.m, 3), i = NGOAI_LE.findIndex((n) => n[0] === s.id && n[1] === x && n[2](w));
      const nhe = `Cặp ${ten([s.id, x])}${w ? ` (tuần ${w})` : ""}: ra “${TEN[lv]}”, nhẹ hơn `;
      if (lv < canM && i >= 0) { dung.add(i); can(lv >= NGOAI_LE[i][3], `${nhe}mức thấp nhất đã ghi trong NGOAI_LE (${TEN[NGOAI_LE[i][3]]})`); }
      else can(lv >= canM, `${nhe}câu “${q.q}” (${TEN[q.m]})`);
    }
  }
  can(lienKet >= 100, `Chỉ còn ${lienKet} câu có thuộc tính kem (trước đây hơn 100): có thể bản mới ghi đè làm mất`);
  NGOAI_LE.forEach((n, i) => can(dung.has(i), `NGOAI_LE thừa: ${n[0]} + ${n[1]}`));
  // Luật chỉ nhắc tới triệu chứng có thật, cùng đối tượng.
  T.COMBO.forEach((r) => { const ds = r.pick || [...r.all, ...r.any]; ds.forEach((x) => can(byId[x] && byId[x].dt === byId[ds[0]].dt, `Luật “${r.t}”: không có “${x}”`)); });
}

/* ---------- 3. cảnh báo khi gõ ---------- */
// Loại cảnh báo: xem FLAG trong tra-cuu.js. Dòng "" là các câu lành, không được báo.
const BAO = {
  thai: {
    red: "ra nhiều máu | máu ra nhiều | chảy máu ồ ạt | ra máu ướt đẫm băng | ra máu xối xả | ngất xỉu | sắp ngất | khó thở quá | không thở nổi | thở không được | nghẹt thở | khó thở đột ngột | đau ngực khó thở | đau thắt ngực | đau bụng dữ dội | đau bụng không chịu nổi | bụng cứng như gỗ | lên cơn giật | sản giật | tê nửa người | méo mồm | nói đớ | không nhìn thấy gì | mờ mắt đột ngột | sa dây rau | lòi dây rốn | thấy dây rốn | đẻ rơi | mắc rặn | vỡ nước ối | thai không đạp | từ hôm qua không thấy con đạp | bị chồng đánh vào bụng | tai nạn xe máy | ngã đập bụng | ho ra máu | nôn ra máu | uống thuốc quá liều | ra nhieu mau | khong tho noi",
    self: "uống thuốc tự tử | muốn chết quá | chán sống | muốn kết thúc cuộc đời | không thiết sống",
    ha3: "170/110 | huyết áp 170/115 | huyết áp 180 | huyết áp 17/11",
    ha2: "150/95 | huyết áp 145/85 | huyết áp 140",
    "": "tiền sản giật | thiếu máu khi mang thai | xét nghiệm máu lúc mấy tuần | nhóm máu rh âm | dây rốn quấn cổ 1 vòng | siêu âm thấy dây rốn quấn cổ | huyết áp 120/80 | huyết áp thấp 90/60 | ra máu báo | ra ít máu hồng | đau bụng lâm râm | nhức đầu nhẹ | khó thở khi leo cầu thang | con đạp nhiều quá | bao giờ thai máy | chảy máu chân răng | đường máu cao | ra nhiều huyết trắng | tiểu nhiều | nôn nhiều | đi xe máy khi mang thai | bụng căng cứng | dấu hiệu sắp sinh | bé hay giật mình | thuốc giảm đau có làm hại con không | ngưng thở khi ngủ | nghẹt mũi | đau thắt lưng | sinh mổ",
  },
  me: {
    red: "băng huyết | ra máu cục to | ra máu đầm đìa | co giật sau sinh | ngất sau sinh",
    self: "muốn ôm con nhảy lầu | muốn giết con | sợ mình hại con | nghe tiếng nói trong đầu",
    ha3m: "huyết áp 165/112 | 170/110",
    ha2m: "huyết áp 150/95 | 140/90",
    "": "sản dịch nhiều | thiếu máu sau sinh | tắc sữa | vết mổ ngứa | huyết áp 120/80 | có kinh lại | khóc nhiều | mồ hôi trộm",
  },
  be: {
    red: "bé tím tái | bé tím môi | bé không thở | bé co giật | con giật | bé ngủ li bì | bé không chịu dậy | bé lờ đờ | gọi không dậy | hóc sữa | sặc sữa tím tái | bé nôn ra mật xanh | bé mềm oặt | bé thở rút lõm ngực | thóp phồng",
    nga: "bé bị ngã | rơi từ trên giường xuống | bé té đập đầu",
    "": "bé hay giật mình | bé vặn mình | bé khóc nhiều | bé trớ sữa | bé bị nấc | khò khè | rốn chảy máu | bé đi ngoài phân xanh | bé bú ít | thóp phập phồng | huyết áp 170/110",
  },
};
const cum = (s) => s.split(" | ");
for (const dt in BAO) {
  T.dt(dt);
  for (const [loai, ds] of Object.entries(BAO[dt])) for (const q of cum(ds)) {
    const co = T.flagOf(q);
    can(co === loai, loai ? `Gõ “${q}” (${dt}): cần cảnh báo ${loai}, nhận được “${co}”` : `Gõ “${q}” (${dt}): câu lành mà báo ${co}`);
  }
}
T.dt("thai");
can(T.flagOf("không thấy thai máy", 16) === "" && T.flagOf("không thấy thai máy", 30) === "red", "“không thấy thai máy”: chỉ báo từ tuần 24 hoặc khi chưa biết tuổi thai");
["red", "self", "nga", "ha3", "ha2", "ha3m", "ha2m"].forEach((k) => can(typeof T.FLAG[k] === "string" && !/zalo/i.test(T.FLAG[k]), `Cảnh báo ${k}: thiếu lời hoặc có mời nhắn Zalo`));

/* ---------- 4. tìm kiếm ---------- */
// Dòng đầu tiên phải là một trong các mã ở khóa (bài kiến thức ghi "bai:mã").
const TIM = {
  thai: {
    "ra-mau": "ra máu | ra máu nâu | bầu 8 tuần ra máu nâu | ra ít máu hồng khi mang thai | ra huyết | đi vệ sinh thấy máu | ra máu sau quan hệ | ra dịch nâu | ra dịch màu cà phê | lau thấy vệt hồng | ra nhiều máu | chảy nhiều máu | rau tiền đạo | nhau tiền đạo | sảy thai | sẩy thai | dọa sẩy | động thai | ra mau | ra mấu | ra máo",
    "dau-bung ra-mau": "rau bong non | thai ngoài tử cung",
    "thai-may ra-mau": "thai lưu | thai chết lưu",
    "dau-bung": "đau bụng dưới | đau bụng lâm râm | đau lâm râm bụng dưới | đau bụng bên trái | dau bung duoi | đau bụg | bầu 30 tuần đau bụng | bầu 12 tuần đau bụng dưới",
    "go-bung dau-bung": "đau bụng quặn từng cơn",
    "go-bung": "bụng căng cứng | cứng bụng | gò bụng | gò nhiều tuần 34 | sắp đẻ | dấu hiệu sắp sinh | đau đẻ | go bung",
    "go-bung ra-mau": "ra nhớt hồng | ra nhầy máu",
    "ra-nuoc": "rỉ ối | vỡ ối | ra nước ở vùng kín | quần lót ướt | ướt quần không phải nước tiểu | ri oi | vo oi",
    "thai-may": "thai ít máy | con ít đạp | không thấy con đạp | em bé không đạp | thai không máy | bé trong bụng ít cử động | con đạp nhiều quá | thai nấc | bé nấc trong bụng | hôm nay con đạp ít | cả ngày không thấy bé máy | thai it may | con it dap | khong thay con dap | ko thấy thai máy | k thấy con đạp",
    "dau-dau": "đau đầu | nhức đầu | đau nửa đầu | dau dau | nhứt đầu",
    "nhin-mo chong-mat": "hoa mắt",
    "nhin-mo": "nhìn mờ | mắt mờ",
    "chong-mat": "chóng mặt | choáng | tụt huyết áp | huyết áp thấp | chong mat",
    "huyet-ap": "huyết áp cao | huyết áp 150/100 | 150/95 | tiền sản giật | huyet ap cao",
    "co-giat": "co giật",
    "te-tay": "tê tay | tê đầu ngón tay | khoé miệng méo",
    phu: "phù chân | phu chan | mang thai tháng thứ 7 phù chân",
    "phu dau-chan": "sưng chân",
    "dau-chan phu": "chân phù một bên",
    "dau-chan chuot-rut": "đau bắp chân",
    "chuot-rut": "chuột rút | chuot rut",
    "kho-tho": "khó thở | hụt hơi | kho tho",
    "dau-nguc kho-tho": "tức ngực",
    "dau-nguc": "tim đập nhanh | hồi hộp",
    "buon-non": "nghén | ốm nghén không ăn được | nôn nhiều | ói ra máu | om nghen",
    "o-nong": "ợ chua | trào ngược dạ dày",
    "dau-tren-ron o-nong": "đau dạ dày",
    "dau-tren-ron": "đau thượng vị",
    "tao-bon": "táo bón | tao bon",
    "tri tao-bon": "đi ngoài ra máu",
    tri: "trĩ | ngứa hậu môn",
    "tieu-chay": "tiêu chảy | đi ngoài",
    "tieu-buot": "tiểu buốt | tiểu đêm | đái buốt | nhiễm trùng đường tiểu | ra máu khi đi tiểu | tiểu ra máu | tieu buot | đi đái nhiều",
    ngua: "ngứa bụng | ngứa lòng bàn tay | ngứa khắp người | ngua ban tay | mẩn ngứa | nổi mề đay",
    "khi-hu": "ngứa vùng kín | khí hư | huyết trắng | nấm",
    "phat-ban ngua": "nổi mẩn",
    "phat-ban": "thủy đậu | sởi | rubella",
    sot: "sốt | sốt 39 | sốt xuất huyết | sot",
    "sot cam-lanh": "bị cúm | cúm a | covid",
    "cam-lanh": "ho | ho nhiều | sổ mũi | nghẹt mũi | chảy máu cam | ngạt mũi",
    "cam-lanh sot": "đau họng",
    "met-moi": "mệt | thiếu máu",
    "mat-ngu": "mất ngủ | mat ngu",
    "dau-lung": "đau lưng",
    "dau-lung dau-chau": "đau xương cụt",
    "dau-chau": "đau háng | đau xương mu | đau cửa mình | đau mông",
    da: "rạn da | nám da",
    "cang-vu": "căng ngực | đau đầu ti",
    "chay-mau-rang": "chảy máu chân răng | đau răng",
    "tam-trang": "lo lắng | trầm cảm | hay khóc",
    nga: "ngã xe | bị ngã | té",
    "ngua da": "vàng da | vàng mắt | da vàng khi mang thai",
    "bai:dtd-thai-ky": "tiểu đường | tiểu đường thai kỳ",
    "huyet-ap bai:tien-san-giat": "nước tiểu có đạm | protein niệu",
    "gian-tm": "suy giãn tĩnh mạch",
    "cam-lanh bai:thuoc": "uống thuốc gì khi bị cảm",
    "bai:hieu-dung bai:thuc-pham-tranh": "ăn dứa",
    "bai:di-lai": "đi máy bay",
    "bai:tiem-phong": "tiêm uốn ván",
    "chong-mat buon-non": "chóng mặt buồn nôn",
    "dau-dau chong-mat": "nhức đầu chóng mặt",
    "ra-mau dau-bung": "đau bụng ra máu | đau bụng kèm ra máu",
    "sot dau-bung": "sốt cao đau bụng",
  },
  me: {
    "ss-ra-mau": "sản dịch hôi | ra máu sau sinh | ra máu | có kinh lại | bao giờ có kinh lại",
    "ss-sot": "sốt",
    "ss-vu": "tắc sữa | tắc tia sữa | áp xe vú",
    "ss-it-sua": "ít sữa | mất sữa",
    "ss-dau-ti": "nứt cổ gà",
    "ss-vet-mo": "đau vết mổ | vết mổ chảy dịch | ngứa vết mổ",
    "ss-vet-khau": "vết khâu đau",
    "ss-tam-trang": "trầm cảm | mất ngủ",
    "ss-dau-dau": "đau đầu",
    "ss-tieu": "bí tiểu",
    "ss-tao-bon": "táo bón | trĩ",
    "ss-chan": "sưng chân",
    "ss-dau-bung": "đau bụng",
    "ss-kho-tho": "khó thở",
    "ss-chong-mat": "chóng mặt",
  },
  be: {
    "be-sot": "sốt | bé sốt 38 | tiêm phòng về sốt",
    "be-vang-da": "vàng da",
    "be-non": "nôn trớ | ọc sữa",
    "be-khoc": "quấy khóc đêm | khóc dạ đề",
    "be-tieu-chay": "tiêu chảy | đi ngoài phân xanh",
    "be-tao-bon": "mấy ngày không ị | không ị | táo bón",
    "be-ho": "ho | nghẹt mũi",
    "be-ho be-kho-tho": "khò khè",
    "be-kho-tho": "thở nhanh",
    "be-ron": "rốn chảy máu | chưa rụng rốn",
    "be-da": "hăm tã | rôm sảy",
    "be-tua": "tưa lưỡi | đẹn",
    "be-mat": "mắt đổ ghèn",
    "be-co-giat": "co giật | ngủ li bì",
    "be-khoc be-non": "đầy hơi",
    "be-bu-kem": "không chịu bú | lười bú",
    "be-sac": "sặc sữa",
  },
};
for (const dt in TIM) {
  T.dt(dt);
  for (const [khoa, ds] of Object.entries(TIM[dt])) for (const q of cum(ds)) {
    const h = T.search(q)[0], ma = h ? (h.k === "bai" ? "bai:" : "") + h.id : "không có gợi ý";
    can(khoa.split(" ").includes(ma), `Tìm “${q}” (${dt}): dòng đầu là ${ma}, cần ${khoa}`);
  }
}
T.dt("thai");

/* ---------- 5. mức cần giữ ---------- */
// [các triệu chứng, câu trả lời Có [[triệu chứng, một đoạn chữ của câu]], mức theo tuần ("?" là chưa nhập tuổi thai)]; mọi câu khác trả lời Không.
const co = (id, ...ds) => ds.map((d) => [id, d]);
const GIU = [
  // Từng triệu chứng, câu hỏi theo tuần thai
  [["thai-may"], [], { 8: 1, 15: 1, 18: 1, 23: 1, 24: 2, 30: 2 }],
  [["thai-may"], co("thai-may", "đã từng thấy"), { 18: 2, 22: 2 }],
  [["thai-may"], co("thai-may", "không còn cảm thấy"), { 24: 3, 30: 3, 38: 3 }],
  [["thai-may"], co("thai-may", "cử động ít hơn"), { 26: 3, 38: 3 }],
  [["dau-dau"], co("dau-dau", "Kèm nhìn mờ"), { "?": 3, 8: 2, 19: 2, 20: 3, 30: 3 }],
  [["dau-dau"], co("dau-dau", "Kèm cứng gáy"), { "?": 4, 8: 4, 30: 4 }],
  [["dau-dau"], co("dau-dau", "từ 38°C"), { "?": 3, 8: 3, 30: 3 }],
  [["phu"], co("phu", "Kèm đau đầu"), { "?": 3, 8: 2, 19: 2, 20: 3 }],
  [["phu"], co("phu", "Phù xuất hiện đột ngột"), { "?": 3, 8: 3, 30: 3 }],
  [["o-nong"], co("o-nong", "Kèm đau đầu"), { "?": 3, 8: 2, 20: 3 }],
  [["te-tay"], co("te-tay", "Kèm phù mặt"), { "?": 3, 8: 2, 20: 3 }],
  [["dau-tren-ron"], co("dau-tren-ron", "Kèm đau đầu"), { "?": 3, 8: 2, 20: 3 }],
  [["nhin-mo"], co("nhin-mo", "Kèm đau đầu"), { "?": 3, 8: 2, 20: 3 }],
  [["nhin-mo"], co("nhin-mo", "từ 140/90"), { "?": 3, 8: 3, 30: 3 }],
  [["huyet-ap"], co("huyet-ap", "Kèm đau đầu"), { "?": 3, 8: 3, 30: 3 }],
  [["kho-tho"], co("kho-tho", "Kèm sốt"), { "?": 3, 30: 3 }],
  [["tam-trang"], co("tam-trang", "Đang có ý định"), { "?": 4, 30: 4 }],
  [["tam-trang"], co("tam-trang", "Có ý nghĩ làm hại"), { "?": 3, 30: 3 }],
  [["ss-sot"], co("ss-sot", "từ 38°C"), { "?": 3 }],
  [["ss-sot"], co("ss-sot", "Kèm tiểu buốt"), { "?": 3 }],
  [["ss-vu"], co("ss-vu", "từ 38°C"), { "?": 3 }],
  [["ss-dau-ti"], co("ss-dau-ti", "từ 38°C"), { "?": 3 }],
  [["ss-kho-tho"], co("ss-kho-tho", "Kèm sốt"), { "?": 3 }],
  [["ss-dau-dau"], co("ss-dau-dau", "từ 140/90"), { "?": 3 }],
  [["ss-tam-trang"], co("ss-tam-trang", "Đang có ý định"), { "?": 4 }],
  // Hai triệu chứng cùng lúc, trả lời Không hết
  [["ra-mau", "chong-mat"], [], { "?": 4, 8: 4 }],
  [["dau-chan", "kho-tho"], [], { "?": 4 }],
  [["ra-mau", "dau-bung"], [], { "?": 3, 8: 3, 30: 3 }],
  [["ra-mau", "go-bung"], [], { "?": 3, 30: 3 }],
  [["ra-mau", "dau-chau"], [], { "?": 3, 8: 3 }],
  [["thai-may", "dau-bung"], [], { "?": 3, 30: 3 }],
  [["kho-tho", "dau-nguc"], [], { "?": 3, 30: 3 }],
  [["kho-tho", "sot"], [], { "?": 3 }],
  [["sot", "tieu-buot"], [], { "?": 3 }],
  [["huyet-ap", "dau-dau"], [], { "?": 3, 8: 3, 30: 3 }],
  [["buon-non", "dau-dau"], [], { "?": 2, 22: 3 }],
  [["buon-non", "dau-tren-ron"], [], { "?": 2, 30: 3 }],
  [["ss-ra-mau", "ss-chong-mat"], [], { "?": 3 }],
  [["ss-ra-mau", "ss-sot"], [], { "?": 3 }],
  [["ss-sot", "ss-dau-bung"], [], { "?": 3 }],
  [["ss-dau-dau", "ss-non"], [], { "?": 3 }],
  [["be-sot", "be-kho-tho"], [], { "?": 3 }],
  [["be-ron", "be-sot"], [], { "?": 3 }],
  [["be-vang-da", "be-bu-kem"], [], { "?": 3 }],
  [["be-bu-kem", "be-khoc"], [], { "?": 2 }],
];
for (const [ids, tra, theo] of GIU) for (const [w, m] of Object.entries(theo)) {
  const lv = muc(ids, w === "?" ? null : +w, tra);
  can(lv === m, `${ten(ids)}${tra.length ? `, có “${tra.map((x) => x[1]).join("”, “")}”` : ""} (${w === "?" ? "chưa nhập tuổi thai" : `tuần ${w}`}): cần “${TEN[m]}”, nhận được ${typeof lv === "number" ? `“${TEN[lv]}”` : lv}`);
}
{
  // Câu huyết áp, nhiệt độ có cùng chữ thì khi chọn nhiều triệu chứng chỉ hỏi một lần.
  const dem2 = (ids, w, chu) => T.setEval(ids, GA(w)).ds.flatMap((x) => x.qs).filter((q) => q.q.includes(chu)).length;
  can(dem2(["sot", "dau-dau"], 30, "từ 38°C trở lên") === 1, "Sốt + Đau đầu: câu nhiệt độ phải chỉ hỏi một lần");
  can(dem2(["ss-sot", "ss-vu", "ss-dau-ti"], null, "từ 38°C trở lên") === 1, "Sau sinh, Sốt + Vú căng đau + Đau đầu vú: câu nhiệt độ phải chỉ hỏi một lần");
}

/* ---------- 6. danh sách dấu hiệu nguy hiểm ---------- */
// Mỗi dòng <li data-chk="mã:đoạn chữ của câu|mã"> nằm trong <ul data-m="mức">: câu đó phải có trong dữ liệu với đúng mức.
{
  const njk = doc("src/tra-cuu-trieu-chung-thai-ky.njk");
  let soDong = 0;
  for (const [, m, ul] of njk.matchAll(/<ul class="[^"]*" data-m="(\d)">([\s\S]*?)<\/ul>/g)) for (const [, chk, li] of ul.matchAll(/<li(?: data-chk="([^"]*)")?>([\s\S]*?)<\/li>/g)) {
    soDong++;
    const chu = li.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
    if (!can(chk, `Dấu hiệu nguy hiểm “${chu}”: thiếu data-chk`)) continue;
    for (const muc1 of chk.split("|")) {
      const i = muc1.indexOf(":"), id = i < 0 ? muc1 : muc1.slice(0, i), dau = i < 0 ? "" : muc1.slice(i + 1), s = byId[id];
      if (!can(s, `Dấu hiệu nguy hiểm “${chu}”: không có triệu chứng ${id}`)) continue;
      if (!dau) { can(s.muc === +m, `Dấu hiệu nguy hiểm “${chu}”: ${s.ten} đang ở mức ${TEN[s.muc]}, danh sách ghi ${TEN[m]}`); continue; }
      const cau = s.hoi.filter((q) => q.q.toLowerCase().includes(dau.toLowerCase()));
      if (can(cau.length === 1, `Dấu hiệu nguy hiểm “${chu}”: ${cau.length} câu của ${s.ten} có chữ “${dau}”, cần đúng một câu`)) can(cau[0].m === +m, `Dấu hiệu nguy hiểm “${chu}”: câu “${cau[0].q}” ở mức ${TEN[cau[0].m]}, danh sách ghi ${TEN[m]}`);
    }
    [...li.matchAll(/href="#tc-([a-z-]+)"/g)].forEach((x) => can(byId[x[1]], `Dấu hiệu nguy hiểm “${chu}”: liên kết tới ${x[1]} không có`));
  }
  can(soDong >= 80, `Chỉ đọc được ${soDong} dòng dấu hiệu nguy hiểm`);
}

/* ---------- 7. trang riêng của từng triệu chứng ---------- */
{
  const { default: tao } = await import(new URL("src/_data/trieuChung.mjs", R)), { ds } = tao();
  tc.filter((s) => s.dt !== "be").forEach((s) => can(ds.some((t) => t.id === s.id), `Triệu chứng ${s.id} chưa có đường dẫn trong src/_data/trieuChung.mjs`));
  can(ds.every((t) => t.dt !== "be"), "Mục Em bé không tạo trang riêng");
  can(new Set(ds.map((t) => t.url)).size === ds.length, "Có hai trang riêng trùng đường dẫn");
  ds.forEach((t) => {
    can(/^\/trieu-chung\/[a-z0-9-]+\/$/.test(t.url), `Trang riêng ${t.id}: đường dẫn không hợp lệ ${t.url}`);
    can(t.moTa.length >= 60 && t.moTa.length <= 166, `Trang riêng ${t.id}: mô tả dài ${t.moTa.length} ký tự`);
    // Mỗi câu hỏi phải có mặt trong danh sách dấu hiệu của trang, ở đúng mức.
    byId[t.id].hoi.forEach((q) => can(t.dauHieu[q.m].some((x) => x.q.toLowerCase().endsWith(q.q.toLowerCase())), `Trang riêng ${t.id}: thiếu dấu hiệu “${q.q}”`));
  });
}

/* ---------- 8. bản gốc trên Claude ---------- */
{
  for (const p of [CSS, JS, PAGE]) can(!/^(<{7}|>{7}) /m.test(doc(p)), `${p} còn dấu xung đột <<<<<<< hoặc >>>>>>>`);
  try {
    const web = tachWeb(doc), p = phanBanGoc(web), sot = p.body.match(/\{[{%#].{0,60}/);
    can(!sot, `${PAGE}: mã của web nằm ngoài khối {# chỉ web #}: ${sot && sot[0]}`);
    new vm.Script(p.js);
    const khac = khacBanGoc(web, tachBanGoc(doc(VENDOR), VENDOR));
    if (khac.length) nhac.push(`Bản gốc trên Claude chưa có các chỗ mới sửa trên web (${khac.join(", ")}). Khi bác sĩ duyệt, tạo bản mới bằng tools/xuat-ban-goc.mjs.`);
  } catch (e) { can(false, `Không tách được bản gốc từ web: ${e.message}`); }
}

for (const x of nhac) console.log("Lưu ý:", x);
if (loi.length) { console.error(`\n${loi.length} lỗi trong ${dem} kiểm tra:\n- ${loi.join("\n- ")}`); process.exit(1); }
console.log(`Đạt ${dem} kiểm tra.`);
