/* Công cụ Tra cứu triệu chứng thai kỳ của BS. Dương Mạnh Huy.
   Mã gốc lấy từ artifact Claude "Tra cứu triệu chứng thai kỳ". Các chỗ sửa cho website
   có ghi chú "website:" (xem docs/tra-cuu-trieu-chung.md). */
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9+]+/g, ' ').trim();
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { if (v == null || v === '') localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
};
const fmt = n => Number(n).toLocaleString('vi-VN');
/* website: thư mục dữ liệu, liên hệ bác sĩ, tên công cụ lấy từ <body data-...> của trang; TT = tiêu đề gốc của trang */
const LH = document.body.dataset;
const DATA_DIR = LH.data || 'data/';
const TT = document.title || 'Tra cứu triệu chứng thai kỳ';
const SUF = TT.includes(' | ') ? TT.slice(TT.indexOf(' | ')) : '';
const TEN = LH.ten || 'Mẹ bầu tra cứu';
const TRANG = (() => { try { return JSON.parse(LH.trang || '{}'); } catch (e) { return {}; } })();
const bsLinks = () => (LH.zalo ? '<a href="' + esc(LH.zalo) + '" target="_blank" rel="noopener">Nhắn Zalo ' + esc(LH.bs || 'bác sĩ') + '</a>' : '') + (LH.datLich ? '<a href="' + esc(LH.datLich) + '">Đăng ký khám</a>' : '');
const D = { tc: [], tuan: [], tv: [], nhom: [], nguon: [], gd: [], chung: null };
let byId = {}, srcById = {}, srcNum = {}, tvById = {}, weekBy = {};
let ready = false;
const answers = (window.claude && window.claude.hot && window.claude.hot.data && window.claude.hot.data.answers) || {};
// Giữ câu trả lời khi trang bị tải lại (điện thoại hay tự đóng trang đang mở): chỉ trong lần mở này,
// quá 6 giờ hoặc câu hỏi đã đổi bản thì bỏ. TL.cu: giờ trả lời lần trước, để nhắc người dùng xem lại.
const TL = { k: 'tk-tl', han: 6 * 36e5, ban: LH.ver || '', cu: 0 };
try { const x = JSON.parse(sessionStorage.getItem(TL.k) || 'null'); if (x && x.a && x.ban === TL.ban && Date.now() - x.t < TL.han) { Object.assign(answers, x.a); TL.cu = x.t; } } catch (e) {}
function luuTL() {
  TL.cu = 0;
  try {
    const co = Object.values(answers).some(v => (v && typeof v === 'object' ? Object.keys(v).length : v !== undefined));
    if (co) sessionStorage.setItem(TL.k, JSON.stringify({ t: Date.now(), ban: TL.ban, a: answers })); else sessionStorage.removeItem(TL.k);
  } catch (e) {}
}
const LV = {
  1: { s: 'Thường gặp', t: 'Thường gặp: có thể theo dõi tại nhà', a: 'Thử các cách chăm sóc bên dưới và kể với bác sĩ ở lần khám thai tới. Nếu xuất hiện thêm dấu hiệu trong danh sách câu hỏi, hãy đi khám.' },
  2: { s: 'Khám trong hôm nay', t: 'Nên khám trong hôm nay', a: 'Gọi bác sĩ hoặc nơi bạn khám thai để được khám trong hôm nay, chậm nhất trong 24 giờ. Không tự dùng thuốc. Nếu triệu chứng nặng lên, hãy đi khám ngay.' },
  3: { s: 'Đi khám ngay', t: 'Đi khám ngay', a: 'Đến ngay khoa sản hoặc khoa cấp cứu của bệnh viện gần nhất, không chờ đến lịch hẹn. Nhờ người đưa đi, không tự lái xe. Mang theo sổ khám thai và nói rõ bạn đang mang thai bao nhiêu tuần. Nếu không có ai đưa đi, hoặc nặng lên trên đường, hãy gọi 115.' },
  4: { s: 'Gọi 115', t: 'Gọi 115 ngay', a: 'Gọi 115 ngay và nói rõ bạn đang mang thai bao nhiêu tuần. Không ở một mình, nhờ người ở cạnh. Chuẩn bị sổ khám thai.' }
};
// Lời khuyên theo mức cho mẹ sau sinh và em bé (cùng 4 mức với khi mang thai).
const LVD = {
  thai: LV,
  me: {
    1: { s: 'Thường gặp', t: 'Thường gặp: có thể theo dõi tại nhà', a: 'Thử các cách chăm sóc bên dưới và kể với bác sĩ ở lần khám sau sinh. Nếu xuất hiện thêm dấu hiệu trong danh sách câu hỏi, hãy đi khám.' },
    2: { s: 'Khám trong hôm nay', t: 'Nên khám trong hôm nay', a: 'Gọi bác sĩ hoặc nơi bạn sinh để được khám trong hôm nay, chậm nhất trong 24 giờ. Hỏi bác sĩ trước khi dùng thuốc, nhất là khi đang cho con bú. Nếu triệu chứng nặng lên, hãy đi khám ngay.' },
    3: { s: 'Đi khám ngay', t: 'Đi khám ngay', a: 'Đến ngay khoa sản hoặc khoa cấp cứu của bệnh viện gần nhất, không chờ đến lịch hẹn. Nhờ người đưa đi, không tự lái xe. Nói rõ bạn mới sinh được bao nhiêu ngày, sinh thường hay sinh mổ, mang theo giấy ra viện. Nếu không có ai đưa đi, hoặc nặng lên trên đường, hãy gọi 115.' },
    4: { s: 'Gọi 115', t: 'Gọi 115 ngay', a: 'Gọi 115 ngay và nói rõ bạn mới sinh được bao nhiêu ngày. Không ở một mình, nhờ người ở cạnh trông em bé. Chuẩn bị giấy ra viện.' }
  },
  be: {
    1: { s: 'Thường gặp', t: 'Thường gặp: có thể theo dõi tại nhà', a: 'Thử các cách chăm sóc bên dưới và theo dõi bé. Kể với bác sĩ ở lần khám hoặc lần tiêm chủng tới. Nếu bé có thêm dấu hiệu trong danh sách câu hỏi, hãy đưa bé đi khám.' },
    2: { s: 'Khám trong hôm nay', t: 'Nên cho bé khám trong hôm nay', a: 'Gọi bác sĩ hoặc đưa bé đến cơ sở y tế để được khám trong hôm nay, chậm nhất trong 24 giờ. Hỏi bác sĩ trước khi cho bé dùng bất kỳ thuốc nào. Nếu bé mệt hơn hoặc có dấu hiệu mới, hãy đưa bé đi khám ngay.' },
    3: { s: 'Đi khám ngay', t: 'Đưa bé đi khám ngay', a: 'Đưa bé đến ngay khoa nhi hoặc khoa cấp cứu của bệnh viện gần nhất, không chờ đến lịch hẹn. Nên có một người lái xe, một người ôm và theo dõi bé. Nói rõ bé bao nhiêu ngày tuổi, sinh đủ tháng hay non, mang theo sổ tiêm chủng. Nếu bé nặng lên trên đường, hãy gọi 115.' },
    4: { s: 'Gọi 115', t: 'Gọi 115 ngay', a: 'Gọi 115 ngay, nói rõ bé bao nhiêu ngày tuổi và làm theo hướng dẫn của nhân viên 115 qua điện thoại. Luôn có người ở cạnh bé.' }
  }
};
const QTAG = { 2: 'Khám trong hôm nay', 3: 'Đi khám ngay', 4: 'Gọi 115' };
const NHOM_TC = [
  ['am-dao', 'Ra máu, ra nước, khí hư'], ['bung', 'Bụng và vùng chậu'], ['thai', 'Thai máy, cơn gò, chuyển dạ'],
  ['dau', 'Đầu, mắt, thần kinh'], ['tim', 'Tim, phổi, huyết áp, phù'], ['tieu-hoa', 'Tiêu hóa, răng miệng'],
  ['tieu', 'Tiểu tiện'], ['da', 'Da, vú'], ['toan-than', 'Toàn thân, giấc ngủ, cảm xúc'], ['khac', 'Tai nạn, va chạm']
];
const QUICK = ['ra-mau', 'dau-bung', 'thai-may', 'go-bung', 'ra-nuoc', 'dau-dau', 'phu', 'buon-non', 'ngua', 'sot', 'kho-tho', 'dau-lung', 'tieu-buot', 'khi-hu', 'tao-bon', 'o-nong', 'chuot-rut', 'chong-mat'];
const TRI = ['', '3 tháng đầu', '3 tháng giữa', '3 tháng cuối'];
const MOC = [
  { t: 'Khám thai lần đầu', n: 'WHO: trước 12 tuần', a: 5, b: 12, s: 'who16' },
  { t: 'Sàng lọc thalassemia', n: 'trước 14 tuần', a: 6, b: 14, s: 'byt1807' },
  { t: 'NIPT (nếu chọn)', n: 'từ 10 tuần', a: 10, b: 14, s: 'byt1807', soft: 1 },
  { t: 'Siêu âm độ mờ da gáy, double test', n: '11 tuần – 13 tuần 6 ngày', a: 11, b: 14, s: 'byt1807' },
  { t: 'Triple test (nếu chưa sàng lọc quý 1)', n: '15–22 tuần, tốt nhất 16–18', a: 15, b: 22, s: 'byt1807', soft: 1 },
  { t: 'Siêu âm hình thái', n: '18–22 tuần', a: 18, b: 22, s: 'isuog' },
  { t: 'Nghiệm pháp glucose 75 g', n: '24–28 tuần, mọi thai phụ', a: 24, b: 28, s: 'byt1470' },
  { t: 'Vắc xin RSV cho mẹ', n: 'Việt Nam: 24–36 tuần', a: 24, b: 36, s: 'tuDuTC', soft: 1 },
  { t: 'Vắc xin ho gà (Tdap)', n: '27–36 tuần, mỗi lần mang thai', a: 27, b: 36, s: 'cdcVax' },
  { t: 'Siêu âm 3 tháng cuối', n: 'tăng trưởng, nước ối, bánh nhau', a: 28, b: 37, s: 'byt1807', soft: 1 },
  { t: 'Ngủ nghiêng khi bắt đầu giấc ngủ', n: 'từ 28 tuần', a: 28, b: 42, s: 'nhsSB', soft: 1 },
  { t: 'Xét nghiệm liên cầu nhóm B', n: '36 tuần – 37 tuần 6 ngày', a: 36, b: 38, s: 'acogGBS' },
  { t: 'Bàn về khởi phát chuyển dạ', n: 'từ 41 tuần', a: 41, b: 42, s: 'nice207' }
];
const WHO8 = [12, 20, 26, 30, 34, 36, 38, 40];
/* ---------- đối tượng tra cứu: mang thai (thai), mẹ sau sinh (me), em bé 0–6 tháng (be) ---------- */
const DTS = ['thai', 'me', 'be'];
const AUD = { 'mang-thai': 'thai', 'sau-sinh': 'me', 'em-be': 'be', 'thai-ky': 'thai', 'me-sau-sinh': 'me', 'be-0-6-thang': 'be' }, AUDH = { thai: 'mang-thai', me: 'sau-sinh', be: 'em-be' };
const SEC = { thai: 'Mang thai', me: 'Mẹ sau sinh', be: 'Em bé 0–6 tháng' };
const APPT = { thai: 'Tra cứu triệu chứng thai kỳ', me: 'Tra cứu sau sinh', be: 'Tra cứu triệu chứng ở bé' };
for (const k in APPT) APPT[k] += SUF; /* website: tiêu đề tab kèm " | tên bác sĩ" như tiêu đề trang */
const QUICK_DT = {
  thai: QUICK,
  me: ['ss-ra-mau', 'ss-sot', 'ss-vu', 'ss-it-sua', 'ss-dau-ti', 'ss-dau-bung', 'ss-vet-mo', 'ss-vet-khau', 'ss-tam-trang', 'ss-dau-dau'],
  be: ['be-sot', 'be-vang-da', 'be-bu-kem', 'be-non', 'be-khoc', 'be-kho-tho', 'be-sac', 'be-ron', 'be-da']
};
const NHOM_DT = {
  thai: NHOM_TC,
  me: [['ss-sinh-duc', 'Ra máu, sản dịch, bụng, vết khâu, vết mổ'], ['ss-vu', 'Vú, đầu vú và sữa mẹ'], ['ss-tim', 'Đầu, huyết áp, tim phổi, chân'], ['ss-toan-than', 'Sốt, cảm xúc, mệt mỏi, chóng mặt'], ['ss-tieu', 'Tiểu tiện, đại tiện, nôn']],
  be: [['be-an', 'Bú, nôn trớ, đi ngoài'], ['be-da', 'Da, vàng da, rốn'], ['be-than-kinh', 'Khóc, ngủ, co giật'], ['be-sot', 'Sốt, thân nhiệt'], ['be-tho', 'Thở, ho, sặc sữa'], ['be-mat-mieng', 'Mắt, miệng']]
};
const HERO = {
  thai: { h: 'Mẹ đang thấy điều gì trong người?', l: 'Gõ triệu chứng hoặc chọn nhanh bên dưới. Trả lời vài câu Có/Không để biết nên theo dõi tại nhà, khám trong hôm nay, đi khám ngay hay gọi 115.', p: 'Ví dụ: ra máu, đau bụng, ngứa…', g: 'Tra cứu theo vùng cơ thể' },
  me: { h: 'Sau sinh, mẹ đang thấy điều gì?', l: 'Dành cho mẹ trong năm đầu sau sinh, nhất là 6 tuần đầu. Gõ triệu chứng hoặc chọn nhanh bên dưới, trả lời vài câu Có/Không để biết nên theo dõi tại nhà, khám trong hôm nay, đi khám ngay hay gọi 115.', p: 'Ví dụ: sản dịch, sốt, tắc sữa…', g: 'Tra cứu sau sinh theo vùng cơ thể' },
  be: { h: 'Bé đang có dấu hiệu gì?', l: 'Dành cho bé từ lúc mới sinh đến 6 tháng tuổi. Gõ dấu hiệu hoặc chọn nhanh bên dưới, trả lời vài câu Có/Không để biết nên theo dõi tại nhà, cho bé khám trong hôm nay, đưa bé đi khám ngay hay gọi 115.', p: 'Ví dụ: sốt, vàng da, nôn trớ…', g: 'Tra cứu theo dấu hiệu của bé' }
};
const NGUY = {
  thai: { h: 'Dấu hiệu nguy hiểm khi mang thai', l: 'Nếu có một trong các dấu hiệu dưới đây, đừng chờ đến lần khám tiếp theo. Nhóm đầu: gọi 115 ngay. Nhóm sau: đến ngay khoa sản hoặc khoa cấp cứu gần nhất, nhờ người đưa đi.' },
  me: { h: 'Dấu hiệu nguy hiểm sau sinh', l: 'Trong năm đầu sau sinh, nhất là 6 tuần đầu, nếu có một trong các dấu hiệu dưới đây, đừng chờ đến lần khám tiếp theo. Nhóm đầu: gọi 115 ngay. Nhóm sau: đến ngay khoa sản hoặc khoa cấp cứu gần nhất, nhờ người đưa đi.' },
  be: { h: 'Dấu hiệu nguy hiểm ở bé 0–6 tháng', l: 'Nếu bé có một trong các dấu hiệu dưới đây, đừng chờ đến lịch khám hay lịch tiêm. Nhóm đầu: gọi 115 ngay. Nhóm sau: đưa bé đến ngay khoa nhi hoặc khoa cấp cứu gần nhất.' }
};
// Lịch tiếp xúc sau sinh tối thiểu theo WHO 2022 (a, b: số ngày sau sinh, khoảng [a, b)).
const PNC = [
  { a: 0, b: 2, t: '24 giờ đầu', n: 'Ở lại cơ sở y tế ít nhất 24 giờ sau sinh thường. Mẹ được theo dõi ra máu, huyết áp; bé được theo dõi bú, thở, thân nhiệt.' },
  { a: 2, b: 4, t: 'Ngày thứ 3 (48–72 giờ)', n: 'Kiểm tra vàng da, bú, rốn của bé; ra máu, vết khâu hoặc vết mổ, huyết áp của mẹ.' },
  { a: 7, b: 15, t: 'Ngày 7–14', n: 'Cân nặng, vàng da, việc cho con bú; sức khỏe và tâm trạng của mẹ.' },
  { a: 35, b: 49, t: 'Khoảng 6 tuần', n: 'Khám sau sinh cho mẹ, tư vấn tránh thai; kiểm tra sự phát triển của bé.' }
];
const ROOT = document.documentElement;
let DT = (() => { const h = decodeURIComponent(location.hash.slice(1)), s = store.get('tk-dt'); return /^(sau-sinh|tc-ss-)/.test(h) ? 'me' : /^(em-be|tc-be-)/.test(h) ? 'be' : /^(mang-thai|tc-)/.test(h) ? 'thai' : DTS.includes(s) ? s : 'thai'; })();
ROOT.dataset.dt = DT;

/* ---------- tuổi thai ---------- */
const DAY = 864e5;
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const parseYMD = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dmy = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const diff = (a, b) => Math.round((b - a) / DAY);
function ga() {
  const e = parseYMD(store.get('tk-edd'));
  if (!e) return null;
  const days = 280 - diff(today(), e);
  if (days < 14 || days > 44 * 7) return { bad: true, edd: e, days };
  return { w: Math.floor(days / 7), d: days % 7, days, edd: e };
}
const okGA = g => g && !g.bad;
const tri = w => (w < 14 ? 1 : w < 28 ? 2 : 3);
/* ---------- ngày sinh của bé: số ngày sau sinh của mẹ, số ngày tuổi của bé ---------- */
const AGEMAX = { me: 366, be: 184 };
function bAge() {
  const b = parseYMD(store.get('tk-ns'));
  if (!b) return null;
  const d = diff(b, today());
  return d < 0 ? { bad: true, ns: b, d } : { d, w: Math.floor(d / 7), ns: b };
}
const okAge = (a, dt) => !!a && !a.bad && a.d < AGEMAX[dt];
const ageT = d => (d < 60 ? d + ' ngày' : Math.floor(d / 7) + ' tuần');
// Ghi chú theo tuổi: 24 giờ đầu (mẹ hoặc bé có thể còn ở viện), bé dưới 28 ngày.
function ageNote(d, dt) {
  const t = dt === 'me'
    ? (d === 0 ? 'Mẹ đang trong 24 giờ đầu sau sinh: nếu còn nằm viện, hãy báo ngay nhân viên y tế về triệu chứng này.' : '')
    : d === 0 ? 'Bé mới sinh trong 24 giờ đầu: nếu còn ở viện, hãy báo ngay nhân viên y tế.'
    : d < 28 ? 'Bé dưới 28 ngày tuổi có thể bệnh nặng mà không sốt. Thấy bé khác hẳn mọi ngày, hãy cho bé đi khám sớm.' : '';
  return t ? '<p class="note small" style="margin:0 0 8px">' + esc(t) + '</p>' : '';
}
const ageLine = (a, dt) => (dt === 'be' ? (a.d === 0 ? 'Bé mới sinh hôm nay' : 'Bé ' + ageT(a.d) + ' tuổi') : (a.d === 0 ? 'Mới sinh hôm nay' : 'Sau sinh ' + ageT(a.d)));
function ageInfo(dt) {
  const a = bAge();
  if (!a) return dt === 'be' ? 'để hỏi đúng theo tuổi của bé' : 'để hỏi đúng theo số ngày sau sinh';
  if (a.bad) return 'Ngày sinh ở tương lai, hãy nhập lại';
  if (!okAge(a, dt)) return dt === 'be' ? 'Bé đã hơn 6 tháng tuổi: trang này dành cho bé đến 6 tháng' : 'Đã sinh hơn 1 năm: câu hỏi không lọc theo ngày';
  return ageLine(a, dt);
}
function syncNS() {
  const v = store.get('tk-ns') || '', mx = ymd(today());
  $$('.ns-in').forEach(i => { i.max = mx; if (document.activeElement !== i) i.value = v; });
  const ni = $('#ni-home'); if (ni) ni.textContent = ageInfo(DT === 'thai' ? 'be' : DT);
}
function onNS() {
  syncNS(); renderRing(); renderPNC();
  if (ready) route(true);
}
$$('.ns-in').forEach(i => {
  i.addEventListener('change', () => {
    const v = i.value, d = parseYMD(v);
    if (!v) { i.setCustomValidity(''); store.set('tk-ns', null); onNS(); return; }
    if (!d) return;
    if (d > today()) { i.setCustomValidity('Ngày sinh không thể ở tương lai'); i.reportValidity(); return; }
    i.setCustomValidity('');
    store.set('tk-ns', v); onNS();
  });
});
function parseGAText(s) {
  const n = (String(s).match(/\d+/g) || []).map(Number);
  if (!n.length) return null;
  const w = n[0], d = n.length > 1 ? n[1] : 0;
  if (w < 2 || w > 44 || d > 6) return null;
  return w * 7 + d;
}
function setEDD(e) { store.set('tk-edd', e ? ymd(e) : null); onGA(); }
function onGA() {
  const g = ga();
  $$('.ga-in').forEach(i => { if (document.activeElement !== i) i.value = okGA(g) ? g.w + '+' + g.d : ''; });
  const gi = $('#gi-home');
  if (gi) gi.textContent = okGA(g) ? TRI[tri(g.w)] + ' · dự sinh ' + dmy(g.edd) : (g && g.bad ? 'Ngày dự sinh đã lưu không còn phù hợp, hãy nhập lại' : 'tuần + ngày');
  renderRing();
  if (ready) { renderTimeline($('#tl-home')); route(true); }
}
$$('.ga-in').forEach(i => {
  const apply = () => {
    const v = i.value.trim();
    if (!v) { setEDD(null); return; }
    const days = parseGAText(v);
    if (days == null) { i.setCustomValidity('Nhập dạng tuần+ngày, ví dụ 20+3'); i.reportValidity(); return; }
    i.setCustomValidity('');
    setEDD(addDays(today(), 280 - days));
  };
  i.addEventListener('change', apply);
  i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); apply(); i.blur(); } });
});

/* ---------- hộp thoại tính tuổi thai ---------- */
const dlg = $('#dlg');
function dlgMode() { return ($('input[name=m]:checked', dlg) || {}).value || 'wk'; }
function drawWk() {
  const g = ga(), cw = okGA(g) ? g.w : -1;
  $('#wkgrid').innerHTML = Array.from({ length: 39 }, (_, k) => k + 4).map(w => '<button type="button" data-wk="' + w + '" aria-pressed="' + (w === cw) + '" aria-label="Tuần ' + w + '">' + w + '</button>').join('');
}
$('#wkgrid').addEventListener('click', e => { const b = e.target.closest('[data-wk]'); if (!b) return; const w = +b.dataset.wk; const keep = okGA(ga()) && ga().w === w ? ga().d : 0; setEDD(addDays(today(), 280 - (w * 7 + keep))); dlg.close('wk'); });
$('#wkUnknown').addEventListener('click', () => { setEDD(null); dlg.close('wk'); });
function dlgCalc() {
  const m = dlgMode(), d = parseYMD($('#d1').value);
  if (!d) return null;
  if (m === 'lmp') return addDays(d, 280);
  if (m === 'edd') return d;
  const w = parseInt($('#usw').value, 10), dd = parseInt($('#usd').value || '0', 10);
  if (!(w >= 4 && w <= 42) || !(dd >= 0 && dd <= 6)) return null;
  return addDays(d, 280 - (w * 7 + dd));
}
function dlgPreview() {
  const m = dlgMode();
  $('#dl1').textContent = m === 'lmp' ? 'Ngày đầu tiên của kỳ kinh cuối' : m === 'edd' ? 'Ngày dự sinh' : 'Ngày siêu âm';
  $('#usx').hidden = m !== 'us';
  const wk = m === 'wk';
  $('#wkx').hidden = !wk; $('#dl1').hidden = wk; $('#d1').hidden = wk; $('#dOk').hidden = wk; $('#dClear').hidden = wk;
  $('#dprev').hidden = wk; $('#dhint').hidden = wk;
  if (wk) drawWk();
  const e = dlgCalc(), p = $('#dprev');
  if (!e) { p.textContent = ''; return; }
  const days = 280 - diff(today(), e);
  p.textContent = days < 0 ? 'Ngày này ở tương lai, hãy kiểm tra lại.' : days > 44 * 7 ? 'Đã quá 44 tuần, hãy kiểm tra lại ngày.' : 'Hôm nay: ' + Math.floor(days / 7) + ' tuần ' + (days % 7) + ' ngày · dự sinh ' + dmy(e);
}
dlg.addEventListener('input', dlgPreview);
dlg.addEventListener('close', () => {
  if (dlg.returnValue === 'ok') { const e = dlgCalc(); if (e) { const days = 280 - diff(today(), e); if (days >= 0 && days <= 44 * 7) setEDD(e); } }
  else if (dlg.returnValue === 'clear') setEDD(null);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-open-ga]');
  if (!b) return;
  const g = ga(), want = b.dataset.openGa || (g ? 'edd' : 'wk');
  const mode = want === 'lmp' && g ? 'edd' : want;
  $$('input[name=m]', dlg).forEach(r => { r.checked = r.value === mode; });
  if (g) $('#d1').value = ymd(g.edd);
  dlgPreview();
  try { dlg.showModal(); } catch (err) { dlg.setAttribute('open', ''); }
});

/* ---------- vòng tuần thai ---------- */
function sizeText(w) {
  const t = weekBy[w];
  if (!t) return '';
  if (t.crl) return 'Dài khoảng ' + (t.crl[0] / 10).toLocaleString('vi-VN') + '–' + (t.crl[1] / 10).toLocaleString('vi-VN') + ' cm (đầu–mông)';
  if (t.g) return 'Nặng khoảng ' + fmt(t.g) + ' g';
  if (w < 6) return 'Còn rất nhỏ, mới bắt đầu thấy trên siêu âm';
  return 'Đã đủ tháng';
}
function renderRing() {
  const el = $('#ring');
  if (!el) return;
  if (DT !== 'thai') { renderRingB(el); return; }
  const g = ga(), ok = okGA(g), cur = ok ? Math.min(g.w, 39) : -1;
  const cx = 120, cy = 120, r = 96;
  const mau = LH.data ? ['#bfe6dd', '#7fd0c0', '#46b9a3'] : ['#bfe3cf', '#86cba7', '#4fb486']; /* website: màu xanh ngọc của web */
  const col = k => mau[k < 14 ? 0 : k < 28 ? 1 : 2];
  let p = '';
  for (let k = 0; k < 40; k++) {
    const a0 = (-90 + k * 9 + 0.8) * Math.PI / 180, a1 = (-90 + (k + 1) * 9 - 0.8) * Math.PI / 180;
    const x0 = (cx + r * Math.cos(a0)).toFixed(2), y0 = (cy + r * Math.sin(a0)).toFixed(2), x1 = (cx + r * Math.cos(a1)).toFixed(2), y1 = (cy + r * Math.sin(a1)).toFixed(2);
    const st = k === cur ? '#ffffff' : k < cur ? col(k) : 'rgba(255,255,255,.17)';
    p += '<path d="M' + x0 + ' ' + y0 + ' A' + r + ' ' + r + ' 0 0 1 ' + x1 + ' ' + y1 + '" stroke="' + st + '" stroke-width="' + (k === cur ? 24 : 18) + '" fill="none"/>';
  }
  const lab = (k, txt) => { const a = (-90 + k * 9) * Math.PI / 180, rr = r - 26; return '<text x="' + (cx + rr * Math.cos(a)).toFixed(1) + '" y="' + (cy + rr * Math.sin(a) + 3.5).toFixed(1) + '" text-anchor="middle" font-size="10" fill="rgba(255,255,255,.7)">' + txt + '</text>'; };
  const center = ok
    ? '<text x="120" y="100" text-anchor="middle" font-size="12" fill="rgba(255,255,255,.8)">Tuổi thai</text><text x="120" y="136" text-anchor="middle" font-size="40" font-weight="700" fill="#fff">' + g.w + '+' + g.d + '</text><text x="120" y="158" text-anchor="middle" font-size="13" fill="rgba(255,255,255,.8)">' + TRI[tri(g.w)] + '</text>'
    : '<text x="120" y="112" text-anchor="middle" font-size="15" fill="rgba(255,255,255,.85)">Bạn đang ở</text><text x="120" y="134" text-anchor="middle" font-size="15" fill="rgba(255,255,255,.85)">tuần thứ mấy?</text>';
  const svg = '<svg viewBox="0 0 240 240" role="img" aria-label="' + (ok ? 'Vòng 40 tuần thai, hiện ở tuần ' + g.w : 'Vòng 40 tuần thai') + '">' + p + lab(7, 'Quý 1') + lab(21, 'Quý 2') + lab(34, 'Quý 3') + center + '</svg>';
  if (ok) {
    const left = diff(today(), g.edd);
    el.innerHTML = svg + '<p class="rb">' + esc(sizeText(g.w)) + '</p><p class="rt">Dự sinh ' + dmy(g.edd) + (left >= 0 ? ' · còn ' + left + ' ngày' : ' · đã qua ' + (-left) + ' ngày') + '</p><a class="btn" href="#tuan-' + Math.min(Math.max(g.w, 4), 42) + '">Xem tuần ' + g.w + ' của bé và mẹ</a>';
  } else {
    el.innerHTML = svg + '<p class="rt">Nhập tuổi thai, ngày kinh cuối hoặc ngày dự sinh để xem bé đang lớn thế nào và nhận câu hỏi phù hợp tuần thai.</p><button class="btn" type="button" data-open-ga>Nhập ngày</button>';
  }
}

// Vòng 26 tuần (6 tháng đầu sau sinh) cho mẹ sau sinh và em bé.
function stageOf(d, dt) {
  if (dt === 'be') return d < 28 ? 'Sơ sinh: theo dõi bú, tã ướt, vàng da và rốn' : d < 91 ? 'Dưới 3 tháng: sốt từ 38°C là cần đưa bé đi khám ngay' : '3–6 tháng: sốt từ 39°C là cần đưa bé đi khám ngay';
  return d < 42 ? '6 tuần đầu: để ý ra máu, sốt, huyết áp, vết khâu hoặc vết mổ, tâm trạng' : 'Sau 6 tuần: vẫn đi khám nếu buồn bã kéo dài, sưng đau một bên chân hoặc khó thở';
}
function renderRingB(el) {
  const dt = DT, a = bAge(), ok = okAge(a, dt), over = !!a && !a.bad && !ok;
  const N = 26, st = 360 / N, cx = 120, cy = 120, r = 96, cur = ok ? Math.min(a.w, N - 1) : over ? N : -1;
  const col = k => (k < 6 ? '#bfe3cf' : k < 13 ? '#86cba7' : '#4fb486');
  let p = '';
  for (let k = 0; k < N; k++) {
    const a0 = (-90 + k * st + 0.8) * Math.PI / 180, a1 = (-90 + (k + 1) * st - 0.8) * Math.PI / 180;
    const x0 = (cx + r * Math.cos(a0)).toFixed(2), y0 = (cy + r * Math.sin(a0)).toFixed(2), x1 = (cx + r * Math.cos(a1)).toFixed(2), y1 = (cy + r * Math.sin(a1)).toFixed(2);
    const s = k === cur ? '#ffffff' : k < cur ? col(k) : 'rgba(255,255,255,.17)';
    p += '<path d="M' + x0 + ' ' + y0 + ' A' + r + ' ' + r + ' 0 0 1 ' + x1 + ' ' + y1 + '" stroke="' + s + '" stroke-width="' + (k === cur ? 24 : 18) + '" fill="none"/>';
  }
  const lab = (k, txt) => { const g = (-90 + k * st) * Math.PI / 180, rr = r - 26; return '<text x="' + (cx + rr * Math.cos(g)).toFixed(1) + '" y="' + (cy + rr * Math.sin(g) + 3.5).toFixed(1) + '" text-anchor="middle" font-size="10" fill="rgba(255,255,255,.7)">' + txt + '</text>'; };
  const t1 = (y, txt, fs) => '<text x="120" y="' + y + '" text-anchor="middle" font-size="' + fs + '" fill="rgba(255,255,255,.85)">' + txt + '</text>';
  const center = ok
    ? t1(100, dt === 'be' ? 'Bé được' : 'Đã sinh được', 12) + '<text x="120" y="138" text-anchor="middle" font-size="40" font-weight="700" fill="#fff">' + (a.d < 60 ? a.d : a.w) + '</text>' + t1(160, (a.d < 60 ? 'ngày' : 'tuần') + (dt === 'be' ? ' tuổi' : ''), 13)
    : over ? t1(112, dt === 'be' ? 'Bé đã hơn' : 'Đã sinh hơn', 15) + t1(134, dt === 'be' ? '6 tháng tuổi' : '1 năm', 15)
    : t1(112, 'Bé sinh', 15) + t1(134, 'ngày nào?', 15);
  const svg = '<svg viewBox="0 0 240 240" role="img" aria-label="' + (ok ? 'Vòng 6 tháng đầu sau sinh: ' + esc(ageLine(a, dt)) : 'Vòng 6 tháng đầu sau sinh') + '">' + p + lab(3, '0–6 tuần') + lab(9.5, '6–13 tuần') + lab(19.5, '3–6 tháng') + center + '</svg>';
  el.innerHTML = ok
    ? svg + '<p class="rb">' + esc(stageOf(a.d, dt)) + '</p><p class="rt">Bé sinh ngày ' + dmy(a.ns) + '</p><button class="btn" type="button" data-scroll="pnc-band">Xem lịch khám sau sinh</button>'
    : svg + '<p class="rt">' + (over ? esc(ageInfo(dt)) + '.' : 'Nhập ngày sinh của bé để nhận câu hỏi đúng theo ' + (dt === 'be' ? 'tuổi của bé' : 'số ngày sau sinh') + ' và xem lịch khám sau sinh.') + '</p><button class="btn" type="button" data-focus-ns>' + (over || (a && a.bad) ? 'Sửa ngày sinh' : 'Nhập ngày sinh') + '</button>';
}

/*SEARCH-START*/
/* ---------- tìm kiếm ----------
   So khớp theo từng từ, có phân biệt dấu khi người dùng gõ có dấu (ói ≠ ối, đầu ≠ đau),
   không phân biệt khi gõ không dấu; "hoà" và "hòa" là một. Từ hiếm có trọng số cao hơn.
   Thưởng điểm khi khớp nguyên cụm từ hoặc hai từ liền nhau. */
const TONE = { '\u0300': 2, '\u0301': 1, '\u0303': 4, '\u0309': 3, '\u0323': 5 };
const wordsOf = s => String(s || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
function tokOf(w) {
  let t = 0, b = '';
  for (const c of w.normalize('NFD')) { if (TONE[c]) t = TONE[c]; else b += c; }
  const base = b.normalize('NFC');
  const bare = b.replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  return { w, base, key: base + t, bare, marked: bare !== w.normalize('NFC') || t > 0 };
}
const STOP = new Set(['bị', 'có', 'thì', 'là', 'khi', 'mang', 'bầu', 'em', 'mẹ', 'tôi', 'mình', 'của', 'và', 'hay', 'rất', 'quá', 'hơi', 'nhé', 'ạ', 'à', 'ơi', 'gì', 'sao', 'như', 'thế', 'nào', 'được', 'với', 'ở', 'từ', 'cho', 'lúc', 'đang', 'thấy', 'bác', 'sĩ', 'nhiều', 'lắm', 'ít', 'hơn', 'vẫn', 'cứ', 'bây', 'giờ', 'hôm', 'nay', 'mấy', 'ngày']);
let IDX = [], DF = {}, NDOC = 1;
function buildIndex() {
  IDX = []; DF = {};
  const add = (k, id, name, syn, extra) => {
    const phrases = [name, ...syn].map((p, i) => ({ t: wordsOf(p).map(tokOf), isName: i === 0 })).filter(p => p.t.length);
    const all = phrases.flatMap(p => p.t);
    const e = { k, id, name, phrases, keySet: new Set(all.map(t => t.key)), baseSet: new Set(all.map(t => t.base)), bareSet: new Set(all.map(t => t.bare)), bases: [...new Set(all.map(t => t.base))], bares: [...new Set(all.map(t => t.bare))], ...extra };
    e.bareSet.forEach(b => { DF[b] = (DF[b] || 0) + 1; });
    IDX.push(e);
  };
  D.tc.forEach(t => { const qk = QUICK_DT[t.dt] || []; add('tc', t.id, t.ten, t.khac || [], { lv: t.muc, dt: t.dt, lab: SEC[t.dt] || 'Triệu chứng', pri: qk.indexOf(t.id), pl: qk.length || 1 }); });
  D.tv.forEach(a => add('bai', a.id, a.ten, a.tu || [], { lab: 'Kiến thức', pri: -1 }));
  NDOC = IDX.length;
}
function qTokens(q) {
  let ws = wordsOf(q);
  const typing = !/\s$/.test(q);
  const extra = [];
  const hasW = (...xs) => ws.some(w => xs.includes(w));
  // Nhiệt độ: "sốt 39", "38,5 độ" → sốt. Huyết áp: "150/100" → huyết áp.
  if (/(^|[^\d])(3[7-9]|4[0-2])([.,]\d)?([^\d]|$)/.test(q) && !hasW('tuần', 'tuan') && (hasW('sốt', 'sot', 'độ', 'do', 'nhiệt', 'nhiet') || /[.,]\d|°/.test(q)) && !hasW('sốt', 'sot')) extra.push('sốt');
  const bp = /(\d{2,3})\s*\/\s*(\d{2,3})/.exec(q) || (hasW('huyết', 'huyet') && /(\d{2,3})/.exec(q));
  if (bp) {
    if (!hasW('huyết', 'huyet')) extra.push('huyết', 'áp');
    const hi = +bp[1], lo = bp[2] ? +bp[2] : 0;
    if ((hi >= 140 || lo >= 90) && !hasW('cao')) extra.push('cao');
    else if (hi >= 50 && hi < 90 && !hasW('thấp', 'thap')) extra.push('thấp');
  }
  const toks = ws.map((w, i) => {
    const t = tokOf(w);
    t.num = /^\d+$/.test(w);
    t.stop = STOP.has(t.w);
    t.last = typing && i === ws.length - 1 && !t.num;
    const df = DF[t.bare] || 0;
    t.wt = t.num ? 0.2 : t.stop ? 0.15 : df ? Math.min(1 + Math.log(NDOC / df), 3) : 1.2;
    return t;
  });
  extra.forEach(w => { const t = tokOf(w); t.wt = 2; t.virt = true; toks.push(t); });
  return toks;
}
// Mức khớp của một từ trong câu hỏi với một từ khóa: 1 khớp đúng dấu, thấp dần khi chỉ giống khi bỏ dấu.
function tokScore(qt, e) {
  if (e.keySet.has(qt.key)) return 1;
  if (!qt.marked) { if (e.bareSet.has(qt.bare)) return 0.95; }
  else if (e.baseSet.has(qt.base)) return 0.55;
  else if (e.bareSet.has(qt.bare)) return 0.25;
  if (qt.last) {
    const pre = qt.marked ? qt.base : qt.bare, list = qt.marked ? e.bases : e.bares;
    if (pre.length && list.some(x => x.length > pre.length && x.startsWith(pre))) return 0.75;
  }
  return 0;
}
const same = (qt, pt) => pt.key === qt.key || (!qt.marked && pt.bare === qt.bare);
const pre = (qt, pt) => qt.last && (qt.marked ? pt.base.startsWith(qt.base) : pt.bare.startsWith(qt.bare));
function phraseBonus(Q, e) {
  let best = 0, pairs = 0;
  const real = Q.filter(t => !t.virt);
  for (const p of e.phrases) {
    const P = p.t; let b = 0;
    // cả cụm từ khóa nằm trong câu gõ
    for (let i = 0; i + P.length <= real.length; i++) if (P.every((pt, j) => same(real[i + j], pt))) { b = Math.max(b, (P.length === real.length ? 0.7 : 0.45 * P.length / real.length)); break; }
    // câu gõ nằm trong một cụm từ khóa (kể cả đang gõ dở từ cuối)
    if (!b && real.length) for (let i = 0; i + real.length <= P.length; i++) if (real.every((qt, j) => same(qt, P[i + j]) || (j === real.length - 1 && pre(qt, P[i + j])))) { b = 0.35 + (i === 0 ? 0.05 : 0); break; }
    if (p.isName && b) b += 0.05;
    best = Math.max(best, b);
  }
  for (let i = 0; i + 1 < real.length; i++) {
    const a = real[i], c = real[i + 1];
    if (a.stop && c.stop) continue;
    if (e.phrases.some(p => p.t.some((pt, j) => j + 1 < p.t.length && same(a, pt) && (same(c, p.t[j + 1]) || pre(c, p.t[j + 1]))))) pairs++;
  }
  return best + 0.15 * Math.min(pairs, 3);
}
function search(q) {
  const nq = norm(q);
  if (!nq) return [];
  const out = [];
  const wm = /^(?:tuan|thai|tuoi thai)?\s*(\d{1,2})(?:\s*\+\s*\d)?(?:\s*tuan)?$/.exec(nq);
  if (wm) { const w = +wm[1]; if (w >= 4 && w <= 42) out.push({ k: 'tuan', id: String(w), name: 'Tuần ' + w + ': bé và mẹ thế nào', lab: 'Theo tuần', sc: 99 }); }
  const Q = qTokens(q), hits = [];
  const totW = Q.reduce((s, t) => s + t.wt, 0);
  if (!totW) return out;
  for (const e of IDX) {
    let got = 0, strong = false;
    for (const t of Q) { const m = tokScore(t, e); got += t.wt * m; if (m >= 0.55 && !t.stop && !t.num) strong = true; }
    const cov = got / totW;
    if (!strong) continue;
    // Triệu chứng của đối tượng đang chọn (mang thai, mẹ sau sinh, em bé) được ưu tiên lên trước.
    const sc = cov + phraseBonus(Q, e) + (e.k === 'tc' ? 0.03 + (e.dt === DT ? 0.4 : 0) : 0) + (e.pri >= 0 ? 0.02 * (1 - e.pri / e.pl) : 0);
    if (sc >= 0.25) hits.push({ ...e, sc });
  }
  hits.sort((a, b) => b.sc - a.sc);
  // Bỏ các gợi ý quá yếu so với gợi ý tốt nhất.
  const top = hits.length ? hits[0].sc : 0;
  return out.concat(hits.filter(h => h.sc >= 0.45 * top)).slice(0, 8);
}
// Cụm từ báo động: hiện cảnh báo ngay dưới ô tìm kiếm, trước khi mẹ mở trang. Các từ trong một cụm phải liền nhau, đúng thứ tự.
const CUM = a => a.map(p => wordsOf(p).map(tokOf));
const RED = CUM(['co giật', 'lên cơn giật', 'cơn giật', 'giật tay chân', 'tay chân giật', 'giật người', 'sản giật', 'sùi bọt mép', 'trợn mắt', 'trợn ngược mắt',
  'ngất', 'xỉu', 'bất tỉnh', 'mất ý thức', 'lơ mơ', 'gọi không dậy', 'lay không dậy', 'gọi không tỉnh', 'không tỉnh lại',
  'khó thở nặng', 'không thở', 'thở không nổi', 'thở không được', 'thở không ra hơi', 'ngạt thở', 'nghẹt thở', 'ngộp thở', 'ngừng thở', 'ngưng thở', 'tắt thở', 'môi tím', 'tím môi', 'tím tái', 'tím người', 'người tím',
  'đau ngực dữ dội', 'thắt ngực', 'ra máu ồ ạt', 'băng huyết', 'máu cục', 'cục máu', 'nôn ra máu', 'nôn máu', 'ói ra máu', 'ói máu', 'ọc ra máu', 'ho ra máu',
  'muốn rặn', 'mắc rặn', 'buồn rặn', 'mót rặn', 'đẻ rơi', 'đẻ rớt', 'sinh rơi', 'em bé sắp ra', 'thấy đầu em bé', 'thấy đầu bé', 'đầu em bé lòi', 'đầu bé lòi', 'lòi đầu em bé', 'đầu em bé ra',
  'vỡ ối', 'bể ối', 'vỡ nước ối', 'bể nước ối', 'vỡ bọc ối', 'vỡ bọng ối', 'vỡ túi ối', 'ra nước ối', 'chảy nước ối',
  'yếu nửa người', 'yếu một bên', 'tê nửa người', 'tê một bên người', 'liệt', 'méo miệng', 'méo mồm', 'méo mặt', 'lệch miệng', 'nói ngọng', 'nói khó', 'nói đớ', 'đớ lưỡi', 'cứng lưỡi', 'không nói được', 'đột quỵ', 'tai biến', 'mất thị lực', 'không nhìn thấy gì',
  'li bì', 'khó đánh thức', 'không đánh thức', 'mềm nhũn', 'mềm oặt', 'thóp phồng', 'thở rên', 'rút lõm', 'nôn dịch xanh', 'nôn ra dịch xanh', 'nôn mật', 'hóc sữa', 'hóc dị vật', 'bị hóc', 'bé hóc', 'con hóc', 'hóc nghẹn',
  'sốc phản vệ', 'tai nạn xe', 'tai nạn giao thông', 'tông xe', 'xe tông', 'ngã xe', 'té xe', 'ngã cầu thang', 'té cầu thang', 'ngã từ trên cao', 'té từ trên cao', 'ngã lầu', 'té lầu', 'ngã đập bụng', 'té đập bụng', 'đánh vào bụng', 'đấm vào bụng', 'bị đạp vào bụng', 'chồng đạp vào bụng',
  'uống thuốc trừ sâu', 'uống thuốc sâu', 'uống thuốc diệt cỏ', 'uống thuốc chuột', 'uống thuốc quá liều', 'uống quá liều']);
// Thai máy: chỉ báo khi chưa biết tuổi thai hoặc từ tuần 24 (trước đó thai máy chưa đều là bình thường).
const MAY = CUM(['không thấy thai máy', 'không còn thai máy', 'không còn thấy thai máy', 'thai không máy', 'mất thai máy', 'hết thai máy', 'thai ngừng máy', 'con không máy', 'bé không máy', 'không thấy con máy', 'không thấy bé máy', 'không thấy máy',
  'thai không đạp', 'con không đạp', 'bé không đạp', 'không thấy thai đạp', 'không thấy con đạp', 'không thấy bé đạp', 'không thấy em bé đạp', 'không thấy đạp', 'con hết đạp', 'thai hết đạp', 'bé hết đạp',
  'thai không cử động', 'con không cử động', 'bé không cử động', 'không thấy con cử động', 'không thấy bé cử động', 'không thấy thai cử động']);
// Bé bị ngã: báo riêng (công cụ chưa có mục này cho bé). NGA chỉ dò khi đang tra cho em bé.
const BENGA = CUM(['bé ngã', 'bé bị ngã', 'bé té', 'bé bị té', 'bé rơi', 'bé bị rơi', 'bé rớt', 'bé bị rớt']), NGA = CUM(['ngã', 'bị té', 'té từ', 'té xuống', 'rơi từ', 'rơi xuống', 'rớt từ', 'rớt xuống', 'đập đầu', 'va đầu']);
// Chỉ báo khi đang tra cho em bé, hoặc câu gõ có chữ "bé".
const COBE = CUM(['bé', 'cháu']);
const EMBE = CUM(['con giật', 'bé giật', 'lừ đừ', 'lờ đờ', 'không chịu dậy', 'không dậy bú', 'không phản ứng', 'nôn ra mật', 'ói ra mật', 'ói mật', 'ói dịch xanh', 'ói ra dịch xanh', 'nôn xanh', 'ói xanh', 'ọc dịch xanh', 'thóp lõm']);
const SELF = CUM(['muốn chết', 'tự tử', 'tự sát', 'không muốn sống', 'không còn muốn sống', 'không thiết sống', 'chán sống', 'kết thúc cuộc đời', 'kết thúc cuộc sống', 'tự làm hại', 'làm hại con', 'làm hại bé', 'làm hại bản thân', 'hại con mình', 'mình hại con', 'giết con', 'giết bé', 'bóp chết con', 'vứt con', 'ném con',
  'nhảy lầu', 'nhảy cầu', 'ôm con nhảy', 'tiếng nói trong đầu', 'tiếng nói xúi', 'nghe tiếng xúi']);
// Hai nhóm từ đứng gần nhau (cách nhau tối đa `gan` từ), không cần đúng thứ tự: "ra nhiều máu", "máu ra rất nhiều"… Có cụm trong `tru` thì bỏ qua.
const NHOM = [
  { a: ['máu', 'ra huyết', 'chảy huyết'], b: ['nhiều', 'ồ ạt', 'xối xả', 'đầm đìa', 'ướt đẫm', 'thấm đẫm', 'lênh láng', 'ào ào', 'không cầm', 'không ngừng', 'không dứt'], gan: 3 },
  { a: ['khó thở', 'hụt hơi'], b: ['dữ dội', 'đột ngột', 'tự nhiên', 'đột nhiên', 'quá', 'lắm', 'ngất', 'tím', 'vã mồ hôi', 'đau ngực', 'tức ngực'], gan: 4 },
  { a: ['đau ngực', 'tức ngực', 'nặng ngực'], b: ['dữ dội', 'khó thở', 'không thở', 'ngất', 'choáng', 'vã mồ hôi', 'lan ra tay', 'lan lên cổ', 'lan lên hàm'], gan: 4 },
  { a: ['đau bụng', 'bụng đau'], b: ['dữ dội', 'quằn quại', 'kinh khủng', 'lăn lộn', 'không chịu nổi', 'chịu không nổi', 'không chịu được', 'chịu không được', 'ngất', 'choáng'], gan: 4 },
  { a: ['bụng'], b: ['cứng như gỗ', 'cứng như đá'], gan: 2 },
  { a: ['đau đầu', 'nhức đầu', 'nhứt đầu', 'đầu đau'], b: ['dữ dội', 'kinh khủng', 'đột ngột', 'không chịu nổi', 'chịu không nổi', 'không chịu được', 'búa bổ'], gan: 4 },
  { a: ['mờ mắt', 'nhìn mờ', 'mắt mờ'], b: ['đột ngột', 'đột nhiên', 'tự nhiên'], gan: 2 },
  { a: ['dây rốn', 'dây rau', 'dây nhau'], b: ['sa', 'lòi', 'thòi', 'thò', 'tụt', 'thấy', 'ra ngoài'], gan: 2, tru: ['quấn', 'siêu âm', 'bám', 'xoắn', 'thắt nút', 'rụng', 'cắt', 'kẹp'] }
].map(r => ({ ...r, a: CUM(r.a), b: CUM(r.b), tru: CUM(r.tru || []) }));
// Cụm từ lành: bỏ khỏi câu trước khi dò, để "tiền sản giật", "thiếu máu", "bé hay giật mình"… không bị báo nhầm.
const LANH = CUM(['tiền sản giật', 'giật mình', 'thiếu máu', 'xét nghiệm máu', 'thử máu', 'lấy máu', 'nhóm máu', 'mỡ máu', 'đường máu', 'truyền máu', 'hiến máu', 'bổ máu', 'công thức máu', 'máu nhiễm mỡ', 'lưu lượng máu', 'tuần hoàn máu', 'máu cuống rốn', 'máu chân răng', 'máu răng', 'máu nướu', 'máu lợi',
  'huyết trắng', 'hóc môn', 'ngạt mũi', 'nghẹt mũi', 'liệt dây thần kinh', 'thanh liệt', 'liệt kê', 'có làm hại con', 'có làm hại bé', 'ngừng thở khi ngủ', 'ngưng thở khi ngủ']);
// Số huyết áp trong câu gõ: "170/110", "huyết áp 150", "huyết áp 15/10" (đọc theo cm thủy ngân).
function haOf(q) {
  const co = /huyet ap|cao ap|\bha\b/.test(norm(q));
  let r = null;
  for (const m of String(q).matchAll(/(\d{2,3})\s*(?:\/|trên|tren)\s*(\d{1,3})/gi)) {
    let hi = +m[1], lo = +m[2];
    if (co && hi <= 26 && lo <= 16) { hi *= 10; lo *= 10; }
    if (hi >= 70 && hi <= 260 && lo >= 40 && lo <= 160 && lo < hi) r = { hi, lo };
  }
  if (!r && co) { const m = /(?:^|\D)(\d{3})(?!\d)/.exec(q); if (m && +m[1] >= 80 && +m[1] <= 260) r = { hi: +m[1], lo: 0 }; }
  return r;
}
// Trả về loại cảnh báo (khóa của FLAG) hoặc "". tuan: tuổi thai nếu đã biết.
function flagOf(q, tuan) {
  const Q = wordsOf(q).map(tokOf);
  const at = (P, i) => i + P.length <= Q.length && P.every((pt, j) => Q[i + j] && same(Q[i + j], pt));
  LANH.forEach(P => { for (let i = 0; i < Q.length; i++) if (at(P, i)) for (let j = 0; j < P.length; j++) Q[i + j] = null; });
  const tim = L => { const o = []; L.forEach(P => { for (let i = 0; i < Q.length; i++) if (at(P, i)) o.push([i, i + P.length - 1]); }); return o; };
  const co = L => tim(L).length > 0;
  const be = DT === 'be' || co(COBE);
  // khoảng cách giữa hai cụm: 0 là liền nhau, số âm là đè lên nhau (không tính)
  const cach = (x, y) => Math.max(y[0] - x[1], x[0] - y[1]) - 1;
  const nhom = r => !co(r.tru) && tim(r.a).some(x => tim(r.b).some(y => cach(x, y) >= 0 && cach(x, y) <= r.gan));
  if (co(SELF)) return 'self';
  if (co(RED) || (!(tuan < 24) && co(MAY)) || (be && co(EMBE)) || NHOM.some(nhom)) return 'red';
  if (co(BENGA) || (DT === 'be' && co(NGA))) return 'nga';
  const ha = DT === 'be' ? null : haOf(q);
  if (ha && (ha.hi >= 160 || ha.lo >= 110)) return DT === 'me' ? 'ha3m' : 'ha3';
  if (ha && (ha.hi >= 140 || ha.lo >= 90)) return DT === 'me' ? 'ha2m' : 'ha2';
  return '';
}
const NGAYMAI = { so: '0963061414', hien: '096 306 1414', gio: '13:00 đến 20:30, thứ Tư đến Chủ Nhật' };
const FLAG = {
  red: '<span><b>Có thể là dấu hiệu cấp cứu.</b> Nếu đang xảy ra, hãy gọi 115 hoặc đến bệnh viện ngay.</span><a href="tel:115">Gọi 115</a>',
  self: '<span><b>Bạn không một mình.</b> Nếu đang có ý nghĩ tự làm hại, hãy gọi 115 hoặc đến bệnh viện ngay, và đừng ở một mình. Cần người lắng nghe: đường dây Ngày Mai ' + NGAYMAI.hien + ' (' + NGAYMAI.gio + ').</span><a href="tel:115">Gọi 115</a><a class="nhe" href="tel:' + NGAYMAI.so + '">Gọi Ngày Mai</a>',
  nga: '<span><b>Bé bị ngã, va đập đầu: đưa bé đi khám ngay,</b> dù bé trông vẫn bình thường. Nếu bé lơ mơ, co giật, nôn nhiều hoặc khó đánh thức, hãy gọi 115.</span><a href="tel:115">Gọi 115</a>',
  ha3: '<span><b>Huyết áp từ 160/110 là mức nặng.</b> Ngồi nghỉ 5–15 phút rồi đo lại. Vẫn cao như vậy: đi khám ngay, kể cả khi không thấy mệt.</span><a href="#tc-huyet-ap">Xem hướng dẫn</a>',
  ha2: '<span><b>Huyết áp từ 140/90 là cao khi mang thai.</b> Ngồi nghỉ 5–15 phút rồi đo lại. Vẫn cao: khám trong hôm nay. Kèm đau đầu, nhìn mờ, đau trên rốn hoặc phù mặt: đi khám ngay.</span><a href="#tc-huyet-ap">Xem hướng dẫn</a>',
  ha3m: '<span><b>Huyết áp từ 160/110 là mức nặng.</b> Ngồi nghỉ 5–15 phút rồi đo lại. Vẫn cao như vậy: đi khám ngay, kể cả khi không thấy mệt.</span><a href="#tc-ss-dau-dau">Xem hướng dẫn</a>',
  ha2m: '<span><b>Sau sinh, huyết áp từ 140/90 cần được khám ngay.</b> Ngồi nghỉ 5–15 phút rồi đo lại. Vẫn cao: đi khám ngay, nhất là khi đau đầu, nhìn mờ hoặc khó thở.</span><a href="#tc-ss-dau-dau">Xem hướng dẫn</a>'
};
/*SEARCH-END*/
// Nhiệt độ gõ trong ô tìm: chỉ nhận khi có chữ sốt, nhiệt độ... đứng trước hoặc độ, °C đứng sau, trong khoảng 34–43.
function tempOf(q) {
  const s = ' ' + norm(q) + ' ';
  const m = /\s(?:sot|nhiet do|than nhiet|nhiet ke|cap nhiet|do nach|nhiet)(?:\s(?:la|len|toi|den|khoang|tren|cao|nhe|hon|gan|o nach|nach))*\s(\d{2})(?:\s(\d{1,2}))?\s/.exec(s)
    || /\s(\d{2})(?:\s(\d{1,2}))?\s?(?:do|oc|c)\s/.exec(s);
  if (!m) return null;
  const t = parseFloat(m[1] + (m[2] ? '.' + m[2] : ''));
  return t >= 34 && t <= 43 ? t : null;
}
function tempFlag(q) {
  const t = tempOf(q);
  if (t == null) return '';
  const T = String(t).replace('.', ',') + '°C';
  const mk = (b, x, id) => '<span><b>' + esc(b) + '</b> ' + esc(x) + '</span><a href="#tc-' + id + '">Xem hướng dẫn</a>';
  if (DT === 'be') {
    const a = bAge(), ok = okAge(a, 'be'), d = ok ? a.d : -1;
    if (t < 36) return mk('Thân nhiệt ' + T + ' ở bé: dưới 36°C là dấu hiệu nguy hiểm.', 'Ủ ấm và đưa bé đi khám ngay.', 'be-sot');
    if (ok) {
      if (d < 28 && t >= 37.5) return mk('Bé dưới 28 ngày tuổi, nhiệt độ ' + T + '.', 'Nới bớt quần áo, đo lại ở nách sau 15 phút. Vẫn từ 37,5°C: đưa bé đi khám ngay.', 'be-sot');
      if (d < 91 && t >= 38) return mk('Bé dưới 3 tháng sốt ' + T + '.', 'Đưa bé đi khám ngay, kể cả khi bé trông vẫn khỏe.', 'be-sot');
      if (t >= 39) return mk('Bé sốt ' + T + '.', 'Bé 3–6 tháng sốt từ 39°C cần đi khám ngay.', 'be-sot');
      return '';
    }
    return t >= 37.5 ? mk('Nhiệt độ ' + T + ' ở bé.', 'Đi khám ngay nếu bé dưới 28 ngày tuổi và từ 37,5°C, dưới 3 tháng và từ 38°C, hoặc 3–6 tháng và từ 39°C.', 'be-sot') : '';
  }
  if (t >= 38) return DT === 'me' ? mk('Sốt sau sinh ' + T + '.', 'Từ 38°C cần đi khám ngay, không chờ đến hẹn.', 'ss-sot') : mk('Sốt khi mang thai ' + T + '.', 'Từ 38°C cần đi khám ngay, không chờ đến hẹn.', 'sot');
  return '';
}
function hrefOf(r) { return r.k === 'tc' ? '#tc-' + r.id : r.k === 'bai' ? '#bai-' + r.id : '#tuan-' + r.id; }
$$('form[data-search]').forEach(form => {
  const inp = $('input', form), box = $('.sug', form), flag = $('.redflag', form);
  let res = [], act = -1, flagK = '';
  const drawFlag = () => { const g = ga(), k = ready ? flagOf(inp.value, okGA(g) ? g.w : undefined) : ''; const h = k ? FLAG[k] : ready ? tempFlag(inp.value) : ''; if (h === flagK) return; flagK = h; flag.innerHTML = h; flag.dataset.k = k; flag.hidden = !h; };
  const close = () => { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); act = -1; inp.removeAttribute('aria-activedescendant'); };
  const draw = () => {
    drawFlag();
    if (!inp.value.trim() || !ready) { close(); return; }
    res = search(inp.value);
    box.innerHTML = res.length
      ? res.map((r, i) => '<div role="option" id="' + box.id + '-' + i + '" aria-selected="' + (i === act) + '" data-i="' + i + '">' + (r.k === 'tc' ? '<span class="dot l' + r.lv + '"></span>' : '') + '<span>' + esc(r.name) + '</span><span class="k">' + esc(r.lab) + '</span></div>').join('')
      : '<div class="none">Chưa tìm thấy. Thử từ khác, hoặc xem danh sách theo vùng cơ thể bên dưới.</div>';
    box.hidden = false; inp.setAttribute('aria-expanded', 'true');
    if (act >= 0) inp.setAttribute('aria-activedescendant', box.id + '-' + act); else inp.removeAttribute('aria-activedescendant');
  };
  const go = r => { close(); inp.value = ''; drawFlag(); location.hash = hrefOf(r).slice(1); };
  inp.addEventListener('input', () => { act = -1; draw(); });
  inp.addEventListener('focus', draw);
  inp.addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); act = Math.min(act + 1, res.length - 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); act = Math.max(act - 1, -1); draw(); }
    else if (e.key === 'Escape') close();
  });
  box.addEventListener('mousedown', e => e.preventDefault());
  box.addEventListener('click', e => { const o = e.target.closest('[data-i]'); if (o) go(res[+o.dataset.i]); });
  inp.addEventListener('blur', () => setTimeout(close, 120));
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!ready) return;
    res = search(inp.value);
    if (act >= 0 && res[act]) go(res[act]);
    else if (res.length) go(res[0]);
    else { draw(); if (!inp.value.trim()) inp.focus(); }
  });
});

/* ---------- trang chủ ---------- */
function chip(t) { return '<a class="chip" href="#tc-' + esc(t.id) + '"><span class="dot l' + t.muc + '"></span>' + esc(t.ten) + '</a>'; }
function renderHome() {
  $('#quick').innerHTML = QUICK_DT[DT].map(id => byId[id]).filter(Boolean).map(chip).join('');
  $('#groups').innerHTML = NHOM_DT[DT].map(([k, name]) => {
    const list = D.tc.filter(t => t.nhom === k && t.dt === DT);
    return list.length ? '<div class="card"><h3>' + esc(name) + '</h3><div class="chips">' + list.map(chip).join('') + '</div></div>' : '';
  }).join('');
  renderTimeline($('#tl-home'));
  renderPNC();
}
function renderPNC() {
  const el = $('#pnc');
  if (!el) return;
  const a = bAge(), ok = !!a && !a.bad, d = ok ? a.d : -1, nx = ok ? PNC.findIndex(p => p.a > d) : -1;
  el.innerHTML = '<ol class="pnc">' + PNC.map((p, i) => {
    const st = !ok ? '' : d >= p.b ? 'past' : d >= p.a ? 'now' : i === nx ? 'next' : '';
    const tag = st === 'past' ? 'Đã qua' : st === 'now' ? 'Bây giờ' : st === 'next' ? 'Tiếp theo, còn ' + (p.a - d) + ' ngày' : '';
    return '<li class="' + st + '">' + (tag ? '<span class="st">' + tag + '</span>' : '') + '<b>' + esc(p.t) + '</b><span>' + esc(p.n) + '</span></li>';
  }).join('') + '</ol><p class="mut small" style="margin:10px 0 0">' + (ok ? '' : 'Nhập ngày sinh của bé ở đầu trang để biết lần khám tiếp theo. ') + 'WHO khuyến cáo ít nhất 4 lần khám sau sinh cho cả mẹ và bé. Lịch cụ thể theo hẹn của bác sĩ, nhân viên y tế.</p>';
}
function renderTimeline(el, wk) {
  if (!el) return;
  const g = ga(), lo = 4, hi = 42, pos = w => ((Math.min(Math.max(w, lo), hi) - lo) / (hi - lo) * 100).toFixed(2) + '%';
  const mark = wk != null ? wk + 0.5 : okGA(g) ? g.days / 7 : null;
  const now = mark != null && mark >= lo && mark <= hi ? '<span class="now" style="left:' + pos(mark) + '" title="' + (wk != null ? 'Tuần đang xem' : 'Hôm nay') + '"></span>' : '';
  let h = '<div class="row head"><div class="lab"></div><div class="scale">' + [4, 8, 12, 16, 20, 24, 28, 32, 36, 40].map(w => '<span style="left:' + pos(w) + '">' + w + '</span>').join('') + '</div></div>';
  h += MOC.map(m => '<div class="row"><div class="lab"><a href="#nguon-' + m.s + '">' + esc(m.t) + '</a><small>' + esc(m.n) + '</small></div><div class="track"><span class="bar' + (m.soft ? ' soft' : '') + '" style="left:' + pos(m.a) + ';width:calc(' + pos(m.b) + ' - ' + pos(m.a) + ')"></span>' + now + '</div></div>').join('');
  h += '<div class="row"><div class="lab"><a href="#nguon-who16">Lịch tiếp xúc khám thai của WHO</a><small>ít nhất 8 lần</small></div><div class="track">' + WHO8.map(w => '<span class="dotw" style="left:' + pos(w) + '" title="Tuần ' + w + '"></span>').join('') + now + '</div></div>';
  h += '<p class="mut small" style="margin:10px 0 0">Đường đỏ: ' + (wk != null ? 'tuần đang xem' : okGA(g) ? 'tuổi thai hôm nay' : 'nhập tuổi thai để thấy vị trí của bạn') + '. Thanh nhạt: tùy chọn hoặc tùy trường hợp. Lịch cụ thể theo hẹn của bác sĩ.</p>';
  el.innerHTML = h;
}

/* ---------- trang triệu chứng ---------- */
const srcLinks = arr => '<div class="srcs">' + (arr || []).filter(s => srcById[s]).map(s => '<a href="#nguon-' + esc(s) + '" title="' + esc(srcById[s].ten) + '">[' + srcNum[s] + '] ' + esc(srcById[s].to) + '</a>').join('') + '</div>';
/*LUAT-START*/
/* Phần chấm mức: tools/kiem-tra-tra-cuu.mjs chạy thử đúng khối này. */
function visibleQ(q, g) {
  if (!okGA(g) || q.ga) return true;
  if (q.tu != null && g.w < q.tu) return false;
  if (q.den != null && g.w >= q.den) return false;
  return true;
}
// Mẹ sau sinh, em bé: câu có ntu/nden chỉ hỏi khi số ngày sau sinh nằm trong [ntu, nden).
function visibleA(q, a, dt) {
  if (!okAge(a, dt)) return true;
  if (q.ntu != null && a.d < q.ntu) return false;
  if (q.nden != null && a.d >= q.nden) return false;
  return true;
}
// ---------- trang triệu chứng: một hoặc nhiều triệu chứng cùng lúc (#tc-a+b+c), cùng một đối tượng ----------
const tcIds = () => { const ids = [...new Set((cur.id || '').split('+'))].filter(x => byId[x]); return ids.filter(x => byId[x].dt === byId[ids[0]].dt); };
// Câu có `truoc` {den, m, g}: trước tuần `den` thì dùng mức và lời giải thích này (ví dụ chưa đến tuần 20 thì không nói tiền sản giật).
const theoTuan = (q, g) => (q.truoc && okGA(g) && g.w < q.truoc.den ? { ...q, ...q.truoc } : q);
function tcQs(s, g) { const a = s.dt === 'thai' ? null : bAge(); return s.hoi.map((q, i) => ({ ...theoTuan(q, g), i })).filter(q => (s.dt === 'thai' ? visibleQ(q, g) : visibleA(q, a, s.dt))); }
// Mức gốc của triệu chứng khi chưa trả lời câu nào. `muct` [{tu, den, m, g}]: mức riêng cho một khoảng tuần thai, kèm lời giải thích.
const mucTuan = (s, g) => (okGA(g) && (s.muct || []).find(x => (x.tu == null || g.w >= x.tu) && (x.den == null || g.w < x.den))) || null;
const mucOf = (s, g) => { const x = mucTuan(s, g); return x ? x.m : s.muc; };
const ckey = dt => (dt === 'thai' ? '_c' : '_c_' + dt);
const CHUNG_Q = dt => ({ ...D.chung[dt], i: 'c', chung: true, dt });
const isAuto = (q, g) => !!(q.ga && okGA(g));
function ansOf(id, q, g) {
  if (q.chung) return answers[ckey(q.dt)];
  if (isAuto(q, g)) return g.w >= q.ga[0] && g.w < q.ga[1];
  // Câu trùng ở triệu chứng khác: lấy câu trả lời nặng nhất trong các câu dùng chung.
  const A = [{ id, i: q.i }, ...(q.trung || [])].map(x => (answers[x.id] || {})[x.i]);
  return A.includes(true) ? true : A.includes('u') ? 'u' : A.includes(false) ? false : undefined;
}
// Luật kết hợp khi có nhiều triệu chứng cùng lúc: mức m, lý do t.
// all + any: có đủ all và ít nhất một trong any; pick + n: có từ n triệu chứng trong pick.
// tu, den: từ tuần tu, trước tuần den; chưa nhập tuổi thai thì vẫn áp dụng, trừ khi có ct (chỉ áp dụng khi đã biết tuổi thai)
// hoặc kt (chưa biết tuổi thai thì dùng mức kt, kèm lời nhắc nhập tuổi thai).
const COMBO = [
  // Bác sĩ duyệt ngày 19/12/2026.
  { all: ['ra-mau'], any: ['chong-mat'], m: 4, t: 'Ra máu kèm choáng, chóng mặt: có thể đang mất máu nhiều.' },
  { all: ['dau-chan'], any: ['kho-tho', 'dau-nguc'], m: 4, t: 'Sưng đau một bên chân kèm khó thở hoặc đau ngực: có thể cục máu đông đã lên phổi.' },
  { pick: ['dau-dau', 'nhin-mo', 'phu', 'dau-tren-ron', 'huyet-ap'], n: 2, tu: 20, m: 3, t: 'Có từ hai dấu hiệu trong nhóm đau đầu, nhìn mờ, phù, đau trên rốn, huyết áp cao, từ tuần 20: cần loại trừ tiền sản giật.' },
  // Mẹ sau sinh và em bé: bản nháp 19/12/2026, chờ bác sĩ duyệt.
  { all: ['ss-chan'], any: ['ss-kho-tho'], m: 3, t: 'Phù hoặc sưng chân kèm khó thở sau sinh: cần loại trừ cục máu đông ở phổi hoặc bệnh tim sau sinh.' },
  { all: ['be-non'], any: ['be-tieu-chay'], m: 2, t: 'Bé vừa nôn vừa tiêu chảy: dễ mất nước, nhất là bé dưới 6 tháng.' },
  { all: ['be-vang-da'], any: ['be-bu-kem', 'be-sot'], m: 3, t: 'Vàng da kèm bú kém hoặc sốt: cần khám ngay để loại trừ vàng da nặng hoặc nhiễm khuẩn.' },
  // Bản nháp 23/12/2026, chờ bác sĩ duyệt. Mức không cao hơn câu "Kèm …" đã có trong trang từng triệu chứng; câu đó xếp Gọi 115
  // thì cặp chỉ ra Đi khám ngay, vì chọn hai triệu chứng chưa chắc đã là mức nặng nhất (câu Gọi 115 vẫn hiện để trả lời tiếp).
  // Mang thai
  { all: ['ra-mau'], any: ['dau-bung', 'go-bung', 'dau-chau'], m: 3, t: 'Ra máu kèm đau bụng, đau vùng chậu hoặc gò bụng: cần loại trừ dọa sảy, thai ngoài tử cung, nhau bong non, chuyển dạ sớm.' },
  { all: ['ra-mau'], any: ['sot'], m: 3, t: 'Ra máu kèm sốt: có thể nhiễm trùng, cần điều trị sớm.' },
  { all: ['nga'], any: ['ra-mau', 'dau-bung', 'go-bung'], m: 3, t: 'Ra máu, đau bụng hoặc gò bụng sau té ngã, va đập: cần loại trừ nhau bong non.' },
  { all: ['dau-bung'], any: ['chong-mat'], m: 3, t: 'Đau bụng kèm chóng mặt: cần loại trừ chảy máu trong ổ bụng. Nếu choáng, ngất hoặc đau dữ dội, gọi 115.' },
  { all: ['dau-bung'], any: ['sot'], m: 3, t: 'Đau bụng kèm sốt: cần loại trừ nhiễm trùng ối, viêm ruột thừa, viêm thận.' },
  { all: ['thai-may'], any: ['ra-mau', 'dau-bung', 'go-bung', 'nga', 'sot', 'ngua', 'huyet-ap'], tu: 20, m: 3, t: 'Thai máy ít đi kèm triệu chứng khác: cần kiểm tra tim thai ngay.' },
  { all: ['kho-tho'], any: ['dau-nguc', 'chong-mat'], m: 3, t: 'Khó thở kèm đau ngực, hồi hộp hoặc choáng: cần loại trừ cục máu đông ở phổi, bệnh tim. Nếu khó thở nặng, đau ngực dữ dội hoặc ngất, gọi 115.' },
  { all: ['kho-tho'], any: ['sot', 'phat-ban'], m: 3, t: 'Khó thở kèm sốt hoặc phát ban: cần loại trừ viêm phổi, nhiễm trùng nặng.' },
  { all: ['kho-tho'], any: ['huyet-ap'], m: 3, t: 'Khó thở kèm huyết áp cao: cần khám tim phổi ngay, từ tuần 20 còn phải loại trừ tiền sản giật nặng.' },
  { all: ['dau-nguc'], any: ['chong-mat', 'sot'], m: 3, t: 'Đau ngực, hồi hộp kèm choáng hoặc sốt: cần khám tim phổi ngay. Nếu đau dữ dội hoặc ngất, gọi 115.' },
  { all: ['sot'], any: ['tieu-buot'], m: 3, t: 'Sốt kèm tiểu buốt: nghi viêm thận bể thận, thường cần nhập viện.' },
  { all: ['sot'], any: ['dau-tren-ron'], m: 3, t: 'Sốt kèm đau trên rốn, dưới sườn phải: có thể do bệnh gan mật, viêm tụy.' },
  { all: ['huyet-ap'], any: ['dau-dau', 'nhin-mo', 'dau-tren-ron', 'phu'], den: 20, ct: 1, m: 3, t: 'Huyết áp cao kèm đau đầu, nhìn mờ, đau trên rốn hoặc phù: cần khám ngay, kể cả khi thai chưa đến tuần 20.' },
  { all: ['buon-non'], any: ['dau-dau', 'phu'], tu: 20, kt: 2, m: 3, t: 'Từ tuần 20, nôn kèm đau đầu hoặc phù thường không phải nghén: cần loại trừ tiền sản giật.' },
  { all: ['buon-non'], any: ['dau-tren-ron'], tu: 28, kt: 2, m: 3, t: 'Ở 3 tháng cuối, nôn kèm đau trên rốn: cần loại trừ tiền sản giật, bệnh gan thai kỳ.' },
  { all: ['go-bung'], any: ['tieu-chay', 'dau-lung', 'dau-chau', 'khi-hu'], den: 37, m: 2, t: 'Trước tuần 37, gò bụng kèm đau lưng, đau vùng chậu, tiêu chảy hoặc khí hư thay đổi có thể là dấu hiệu sinh non. Nếu cơn gò đều, ra máu hoặc ra nước, đi khám ngay.' },
  { all: ['kho-tho'], any: ['phu', 'mat-ngu', 'cam-lanh'], m: 2, t: 'Khó thở kèm phù, mất ngủ hoặc ho cảm: cần khám tim phổi. Nếu khó thở khi nằm hoặc nặng dần, đi khám ngay.' },
  { all: ['buon-non'], any: ['chong-mat', 'tieu-chay'], m: 2, t: 'Nôn kèm chóng mặt hoặc tiêu chảy: dễ mất nước.' },
  { all: ['tieu-buot'], any: ['dau-lung', 'dau-bung', 'khi-hu'], m: 2, t: 'Tiểu buốt, tiểu nhiều kèm đau lưng, đau bụng hoặc khí hư thay đổi: cần xét nghiệm nước tiểu và khám phụ khoa.' },
  { all: ['dau-dau'], any: ['te-tay', 'o-nong'], tu: 20, kt: 2, m: 2, t: 'Từ tuần 20, đau đầu kèm tê tay hoặc ợ nóng, đau vùng dạ dày: nên đo huyết áp và khám trong hôm nay.' },
  // Mẹ sau sinh
  { all: ['ss-ra-mau'], any: ['ss-chong-mat', 'ss-kho-tho'], m: 3, t: 'Ra máu sau sinh kèm chóng mặt, khó thở: có thể đang mất máu nhiều. Nếu máu thấm ướt một băng vệ sinh trong khoảng 1 giờ, choáng hoặc ngất, gọi 115.' },
  { all: ['ss-ra-mau'], any: ['ss-sot'], m: 3, t: 'Ra máu, sản dịch kèm sốt: có thể là nhiễm trùng tử cung.' },
  { all: ['ss-sot'], any: ['ss-dau-bung', 'ss-vet-mo', 'ss-vet-khau', 'ss-tieu', 'ss-non', 'ss-kho-tho'], m: 3, t: 'Sốt sau sinh kèm đau bụng, vết mổ, vết khâu, tiểu buốt, nôn hoặc khó thở: cần khám ngay để tìm ổ nhiễm trùng.' },
  { all: ['ss-kho-tho'], any: ['ss-chong-mat'], m: 3, t: 'Khó thở kèm chóng mặt sau sinh: cần loại trừ cục máu đông ở phổi, bệnh tim, mất máu. Nếu khó thở nặng hoặc ngất, gọi 115.' },
  { all: ['ss-dau-dau'], any: ['ss-non'], m: 3, t: 'Đau đầu kèm nôn sau sinh: cần loại trừ tiền sản giật sau sinh.' },
  { all: ['ss-dau-dau'], any: ['ss-chan', 'ss-chong-mat'], m: 2, t: 'Đau đầu kèm phù chân hoặc chóng mặt sau sinh: nên đo huyết áp và khám trong hôm nay để loại trừ tiền sản giật sau sinh.' },
  { all: ['ss-dau-bung'], any: ['ss-chong-mat', 'ss-non', 'ss-vet-mo', 'ss-tieu'], m: 2, t: 'Đau bụng sau sinh kèm chóng mặt, nôn, đau vết mổ hoặc tiểu buốt: cần khám trong hôm nay để tìm nguyên nhân.' },
  { all: ['ss-tam-trang'], any: ['ss-chong-mat'], m: 2, t: 'Buồn bã kèm mệt mỏi, chóng mặt: có thể là trầm cảm sau sinh hoặc thiếu máu, đều điều trị được.' },
  // Em bé 0–6 tháng
  { all: ['be-kho-tho'], any: ['be-sot', 'be-bu-kem', 'be-ho'], m: 3, t: 'Thở nhanh, khó thở kèm sốt, bú kém hoặc ho: cần loại trừ viêm phổi, nhiễm trùng nặng.' },
  { all: ['be-ron'], any: ['be-sot', 'be-bu-kem'], m: 3, t: 'Rốn đỏ, chảy dịch kèm sốt hoặc bú kém: nhiễm trùng có thể đã lan rộng.' },
  { all: ['be-bu-kem'], any: ['be-sot', 'be-non', 'be-tieu-chay', 'be-ho', 'be-da', 'be-khoc', 'be-tua'], m: 2, t: 'Bú kém kèm dấu hiệu khác: cần cho bé khám trong hôm nay, nhất là bé dưới 3 tháng.' },
  { all: ['be-khoc'], any: ['be-sot', 'be-non', 'be-tieu-chay', 'be-da'], m: 2, t: 'Khóc nhiều kèm sốt, nôn, tiêu chảy hoặc phát ban: khóc có thể do bệnh.' },
  { all: ['be-sot'], any: ['be-ho', 'be-da'], m: 2, t: 'Sốt kèm ho hoặc phát ban: cần cho bé khám trong hôm nay. Bé dưới 3 tháng sốt từ 38°C thì đi khám ngay.' }
];
function comboOf(ids, g) {
  return COMBO.filter(r => {
    if (r.ct && !okGA(g)) return false;
    if (okGA(g) && ((r.tu && g.w < r.tu) || (r.den && g.w >= r.den))) return false;
    if (r.pick) return r.pick.filter(x => ids.includes(x)).length >= r.n;
    return r.all.every(x => ids.includes(x)) && r.any.some(x => ids.includes(x));
  }).map(r => (r.kt && !okGA(g) ? { ...r, m: r.kt, t: r.t + ' Nhập tuổi thai để có gợi ý đúng hơn.' } : r)).sort((a, b) => b.m - a.m);
}
// Câu hỏi thật sự hiện ra khi chọn nhiều triệu chứng: câu giống hệt nhau chỉ hỏi một lần (trung: các câu dùng chung câu trả lời);
// câu "Kèm …" hỏi về triệu chứng đã chọn (kem) thì bỏ khi luật kết hợp đã cho mức bằng hoặc cao hơn, vì trả lời gì mức cũng không đổi.
function dsHoi(S, g, rules) {
  const ids = S.map(s => s.id), mr = Math.max(0, ...rules.map(r => r.m)), da = {};
  return S.map(s => {
    const qs = []; let bo = 0;
    tcQs(s, g).forEach(q => {
      const k = norm(q.q), cu = da[k];
      if (cu) { cu.trung.push({ id: s.id, i: q.i }); bo++; return; }
      if (mr >= q.m && (q.kem || []).some(x => x !== s.id && ids.includes(x))) { bo++; return; }
      q.trung = []; da[k] = q; qs.push(q);
    });
    return { s, qs, bo };
  });
}
function setEval(ids, g) {
  const S = ids.map(id => byId[id]), dt = S[0].dt;
  const withC = !!(D.chung && D.chung[dt]) && S.some(s => s.muc < 4);
  const rules = comboOf(ids, g), ds = dsHoi(S, g, rules);
  let lv = Math.max(...S.map(s => mucOf(s, g)), ...rules.map(r => r.m)), open = 0; const yes = [];
  const take = (id, q) => { const a = ansOf(id, q, g); if (a === true || a === 'u') { yes.push({ id, q, u: a === 'u' }); lv = Math.max(lv, a === 'u' ? Math.min(q.m, 3) : q.m); } else if (a !== false) open++; };
  if (withC) take('', CHUNG_Q(dt));
  ds.forEach(({ s, qs }) => qs.forEach(q => take(s.id, q)));
  const fin = open === 0 || lv === 4;
  return { S, dt, withC, lv, open, fin, yes, rules, ds, shown: fin || lv > 1 ? lv : 0 };
}
/*LUAT-END*/
// Bản đồ mở sẵn từ khóa "bệnh viện" quanh chỗ người dùng đang đứng.
const BANDO = '<a class="bd" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('bệnh viện') + '" target="_blank" rel="noopener">Tìm bệnh viện gần nhất</a>';
/* website: giờ khám hôm nay của phòng khám (data-gio, data-pk ở thẻ <body>, lấy từ src/_data/site.json), tính theo giờ Việt Nam */
function gioPK() {
  let H = []; try { H = JSON.parse(LH.gio || '[]'); } catch (e) {}
  if (!H.length) return '';
  const n = new Date(Date.now() + 7 * 36e5), nay = n.getUTCHours() * 60 + n.getUTCMinutes();
  const ca = k => (H.find(h => h.days.includes((n.getUTCDay() + k) % 7)) || { slots: [] }).slots;
  const ph = t => +t.slice(0, 2) * 60 + +t.slice(3), chu = c => c.map(x => x[0].replace(/^0/, '') + '–' + x[1]).join(' và ');
  const con = ca(0).filter(x => ph(x[1]) - 15 > nay), mai = ca(1);
  if (con.length) return '<p class="gio">Phòng khám ' + (ph(con[0][0]) <= nay ? 'đang mở' : 'mở') + ' hôm nay: <b>' + chu(con) + '</b>. ' + esc(LH.pk || '') + '</p>';
  return '<p class="gio">Phòng khám đã hết giờ hôm nay' + (mai.length ? ', ngày mai mở <b>' + chu(mai) + '</b>' : '') + '. Không chờ được thì đến bệnh viện.</p>';
}
const NGHE = '<p class="g113">Cần người lắng nghe: đường dây Ngày Mai <a href="tel:' + NGAYMAI.so + '">' + NGAYMAI.hien + '</a>, ' + NGAYMAI.gio + '.</p>';
function callsHtml(lv, dt) {
  const phone = store.get('tk-sdt'), th = dt === 'thai';
  const mine = phone ? '<a href="tel:' + esc(phone.replace(/[^\d+]/g, '')) + '">' + (th ? 'Nơi khám thai: ' : 'Số đã lưu: ') + esc(phone) + '</a>' : '<a href="#nguy-hiem">' + (th ? 'Lưu số nơi khám thai' : 'Lưu số bác sĩ') + '</a>';
  if (lv === 4) return '<a class="call115 to" href="tel:115">Gọi 115</a><p class="g113">Không gọi được 115 thì gọi <a href="tel:113">113</a>.</p><div class="calls">' + BANDO + (phone ? mine : '') + '</div>';
  if (lv === 3) return '<div class="calls">' + BANDO + '<a href="tel:115">Gọi 115</a>' + mine + '</div>';
  if (lv === 2) return '<div class="calls">' + (phone ? mine : '') + (dt === 'be' ? '' : bsLinks()) + (phone ? '' : mine) + '</div>' + (dt === 'be' ? '' : gioPK()); /* website: thêm Zalo bác sĩ, Đăng ký khám, giờ khám (trừ mục em bé: ngoài chuyên khoa sản) */
  if (lv === 1 && LH.zalo && dt !== 'be') return '<p class="bs-hoi">Muốn hỏi thêm? <a href="' + esc(LH.zalo) + '" target="_blank" rel="noopener">Nhắn Zalo ' + esc(LH.bs || 'bác sĩ') + '</a>, tư vấn miễn phí.</p>'; /* website */
  return '';
}
// Trong khung nhúng (ví dụ trang artifact), trình duyệt chặn window.print: khi đó không hiện nút In.
const canPrint = (() => { try { return window.self === window.top; } catch (e) { return false; } })();
// "Không chắc" ở câu mức 4 chỉ tính là "Đi khám ngay": lời giải thích dưới câu hỏi phải khớp với khung gợi ý.
const whyOf = (q, a) => a === 'u' && q.m === 4 ? 'Chưa chắc thì đi khám ngay. Nếu đúng là có, hãy gọi 115. ' + q.g.replace(/^Gọi 115 ngay\.\s*/, '') : q.g;
const gioPhut = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
function renderTC(keepFocus) {
  const ids = tcIds(), body = $('#tc-body');
  if (!ids.length) { body.innerHTML = '<p>Không tìm thấy triệu chứng này. <a href="#tra-cuu">Về trang tra cứu</a></p>'; barState = null; drawBar(); return; }
  const g = ga(), multi = ids.length > 1;
  const { S, dt, withC, lv, open, fin, yes, rules, ds, shown } = setEval(ids, g), L = LVD[dt], a = dt === 'thai' ? null : bAge(), be = dt === 'be';
  const noneT = be ? 'Bé không có dấu hiệu nào ở trên' : 'Tôi không có dấu hiệu nào ở trên';
  const btn = (id, q, v, t, a, auto) => '<button type="button" data-id="' + id + '" data-q="' + q.i + '" data-v="' + v + '" aria-pressed="' + (a === (v === '1' ? true : v === '0' ? false : 'u')) + '"' + (auto ? ' disabled' : '') + '>' + t + '</button>';
  const qli = (id, q) => {
    const a = ansOf(id, q, g), auto = isAuto(q, g);
    return '<li class="q' + (q.chung ? ' chung' : '') + '"><div class="qt">' + esc(q.q) + (q.m > 1 ? '<span class="lvl l' + q.m + '">' + QTAG[q.m] + '</span>' : '') + (auto ? '<span class="tag">tự điền theo tuổi thai</span>' : '') + '</div>'
      + '<div class="yn" role="group" aria-label="Trả lời">' + btn(id, q, '1', 'Có', a, auto) + btn(id, q, '0', 'Không', a, auto) + btn(id, q, 'u', 'Không chắc', a, auto) + '</div>'
      + ((a === true || a === 'u') && q.g ? '<p class="why l' + (a === 'u' ? Math.min(q.m, 3) : q.m) + '">' + esc(whyOf(q, a)) + '</p>' : '') + '</li>';
  };
  let total = withC ? 1 : 0, qhtml = withC ? '<ul class="qlist">' + qli('', CHUNG_Q(dt)) + '</ul>' : '';
  ds.forEach(({ s, qs, bo }) => {
    const mt = mucTuan(s, g); total += qs.length;
    if (multi) qhtml += '<div class="qsec"><h3>' + esc(s.ten) + '</h3><button class="linkbtn" type="button" data-rm="' + s.id + '">Bỏ triệu chứng này</button></div>';
    if (mt && mt.g) qhtml += '<p class="note">' + esc(mt.g) + '</p>';
    qhtml += qs.length ? '<ul class="qlist">' + qs.map(q => qli(s.id, q)).join('') + '</ul>' : '<p class="mut small">' + (bo ? 'Câu hỏi của mục này đã gộp với các câu ở trên.' : 'Không có câu hỏi thêm cho mục này.') + '</p>';
  });
  const gopN = ds.reduce((n, x) => n + x.bo, 0);
  const hiddenN = S.reduce((n, s) => n + s.hoi.length - tcQs(s, g).length, 0);
  const rel = [...new Set(S.flatMap(s => s.lq || []))].filter(x => !ids.includes(x) && byId[x] && byId[x].dt === dt).slice(0, 6);
  const addRow = '<div class="addsym"><p class="mut small" style="margin:0 0 8px">' + (be ? 'Bé còn dấu hiệu khác? Thêm vào để được gợi ý chung.' : 'Còn triệu chứng khác? Thêm vào để được gợi ý chung cho cả hai.') + '</p>'
    + (rel.length ? '<div class="chips">' + rel.map(x => '<button type="button" class="chip" data-add="' + x + '"><span aria-hidden="true">+</span>' + esc(byId[x].ten) + '</button>').join('') + '</div>' : '')
    + '<select class="addsel" aria-label="Thêm triệu chứng khác"><option value="">+ Thêm triệu chứng khác…</option>' + D.tc.filter(t => !ids.includes(t.id) && t.dt === dt).map(t => '<option value="' + t.id + '">' + esc(t.ten) + '</option>').join('') + '</select></div>';
  const res = shown === 0
    ? '<div class="res l0" role="status" aria-live="polite"><p class="lt">Chưa có gợi ý</p><h2>Trả lời các câu hỏi để xem gợi ý</h2><p class="act">Còn ' + open + ' câu chưa trả lời. Nếu không có dấu hiệu nào, bấm “' + noneT + '”.</p><p class="disc">Nếu bạn lo lắng hoặc triệu chứng nặng lên, hãy đi khám dù gợi ý ở mức nào.</p></div>'
    : '<div class="res l' + lv + '" role="status" aria-live="polite"><p class="lt">' + (fin ? 'Gợi ý cho bạn' : 'Gợi ý tạm thời') + '</p><h2>' + L[lv].t + '</h2><p class="act">' + L[lv].a + '</p>'
      + callsHtml(lv, dt) + (ids.some(x => /tam-trang$/.test(x)) ? NGHE : '')
      + (rules.length ? '<p style="margin:0">Vì ' + (be ? 'bé' : 'bạn') + ' có cùng lúc:</p><ul>' + rules.slice(0, 3).map(r => '<li>' + esc(r.t) + '</li>').join('') + '</ul>' : '')
      + (yes.length ? '<p style="margin:0">Vì bạn trả lời:</p><ul>' + yes.map(y => '<li>' + esc(y.q.q) + (y.u ? ' <i>(không chắc)</i>' : '') + '</li>').join('') + '</ul>' : '')
      + (!fin ? '<p class="pend">Còn ' + open + ' câu chưa trả lời. Gợi ý chỉ có thể tăng lên, không giảm đi.</p>' : '')
      + '<div class="qact" style="margin-top:4px"><button class="btn sm" type="button" data-copy>' + (lv >= 3 ? 'Chép tóm tắt để đưa bác sĩ ở bệnh viện' : 'Gửi bác sĩ') + '</button>' + (canPrint ? '<button class="btn sm ghost" type="button" data-print>In</button>' : '') + '</div><p class="mut small" data-copymsg aria-live="polite" style="margin:6px 0 0"></p>'
      + '<p class="disc">Đây là gợi ý, không phải chẩn đoán. Nếu bạn lo lắng hoặc triệu chứng nặng lên, hãy đi khám dù gợi ý ở mức nào.</p></div>';
  const s0 = S[0], trs = dt === 'thai' ? ((s0.tc || []).length === 3 ? 'cả thai kỳ' : (s0.tc || []).map(t => TRI[t]).join(', ')) : s0.hay || '';
  const agp = dt === 'thai' ? (okGA(g) ? '<span class="pill">Đang tính theo tuần ' + g.w + '</span>' : '') : okAge(a, dt) ? '<span class="pill">' + esc(ageLine(a, dt)) + '</span>' : '';
  const secp = dt === 'thai' ? '' : '<span class="pill">' + SEC[dt] + '</span>';
  const head = multi
    ? '<h1>' + S.length + (be ? ' dấu hiệu cùng lúc' : ' triệu chứng cùng lúc') + '</h1><div class="thead">' + secp + S.map(s => '<span class="pill l' + mucOf(s, g) + '">' + esc(s.ten) + '</span>').join('') + agp + '</div>'
    : '<h1>' + esc(s0.ten) + '</h1><div class="thead">' + secp + '<span class="pill l' + mucOf(s0, g) + '">' + L[mucOf(s0, g)].s + '</span>' + (trs ? '<span class="pill">Hay gặp: ' + esc(trs) + '</span>' : '') + agp + '</div>'
      + '<p class="lead" style="max-width:75ch;font-size:17px">' + esc(s0.tom) + '</p>';
  const details = multi
    ? S.map(s => '<div class="blk"><h3>' + esc(s.ten) + '</h3><ul class="care">' + s.lam.slice(0, 3).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><a href="#tc-' + s.id + '">Xem đủ trang ' + esc(s.ten) + '</a></div>').join('')
    : '<div class="blk"><h3>Có thể do</h3><ul class="cause">' + s0.nn.map(c => '<li><b>' + esc(c[0]) + '</b>' + esc(c[1]) + '</li>').join('') + '</ul></div>'
      + '<div class="blk"><h3>' + (s0.muc >= 3 ? 'Cần làm ngay' : 'Bạn có thể làm gì') + '</h3><ul class="care">' + s0.lam.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>'
      + (s0.luu ? '<div class="blk note">' + esc(s0.luu) + '</div>' : '')
      + (s0.lq && s0.lq.length ? '<div class="blk"><h3>Triệu chứng liên quan</h3><div class="chips">' + s0.lq.map(x => byId[x]).filter(Boolean).map(chip).join('') + '</div></div>' : '')
      + '<div class="blk"><h3>Nguồn</h3>' + srcLinks(s0.src) + '</div>'
      + (TRANG[s0.id] ? '<p class="trang"><a href="' + esc(TRANG[s0.id]) + '">Trang riêng về triệu chứng này</a>, dễ gửi cho người thân.</p>' : ''); /* website: trang /trieu-chung/… */
  body.innerHTML = head
    + '<div class="tgrid"><div class="card"><div class="qhead"><h2>Trả lời nhanh</h2><span class="mut small">' + (total - open) + '/' + total + ' câu</span></div>'
    + (dt !== 'thai' && okAge(a, dt) ? ageNote(a.d, dt) : '')
    + (hiddenN > 0 ? '<p class="mut small" style="margin:0 0 4px">Đã ẩn ' + hiddenN + ' câu không áp dụng ' + (dt === 'thai' ? 'cho tuần thai ' + g.w : be ? 'cho bé ' + ageT(a.d) + ' tuổi' : 'khi đã sinh ' + ageT(a.d)) + '.</p>' : '')
    + (dt === 'thai'
      ? (!okGA(g) && S.some(s => s.hoi.some(q => q.tu != null || q.den != null || q.ga)) ? '<p class="mut small" style="margin:0 0 4px">Nhập tuổi thai để bỏ bớt câu hỏi không cần thiết.</p>' : '')
      : (!okAge(a, dt) && S.some(s => s.hoi.some(q => q.ntu != null || q.nden != null)) ? '<p class="mut small" style="margin:0 0 4px">Nhập ngày sinh của bé ở ô phía trên để bỏ bớt câu hỏi không cần thiết.</p>' : ''))
    + (gopN > 0 ? '<p class="mut small" style="margin:0 0 4px">Đã bỏ ' + gopN + ' câu hỏi trùng vì ' + (be ? 'chọn nhiều dấu hiệu' : 'bạn chọn nhiều triệu chứng') + '.</p>' : '')
    + (TL.cu && ids.some(id => Object.keys(answers[id] || {}).length) ? '<p class="note">Câu trả lời lúc ' + gioPhut(TL.cu) + ' được giữ lại. Nếu tình trạng đã thay đổi, bấm “Làm lại”.</p>' : '')
    + qhtml
    + '<div class="qact"><button class="btn sm" type="button" data-none>' + noneT + '</button><button class="btn sm ghost" type="button" data-reset>Làm lại</button></div>'
    + addRow
    + '</div><div class="side">' + res + '</div></div>'
    + details;
  if (keepFocus) { const b = $('[data-id="' + keepFocus[0] + '"][data-q="' + keepFocus[1] + '"][data-v="' + keepFocus[2] + '"]', body); if (b) b.focus({ preventScroll: true }); }
  barState = { lv: shown, fin, open, dt };
  const rb = $('.res', body); resIO.disconnect(); if (rb) resIO.observe(rb);
  drawBar();
}
const BAR = { 0: 'Chưa có gợi ý', 1: 'Thường gặp: theo dõi tại nhà', 2: 'Nên khám trong hôm nay', 3: 'Đi khám ngay', 4: 'Gọi 115 ngay' };
const barText = (lv, dt) => (dt === 'be' && lv === 3 ? 'Đưa bé đi khám ngay' : dt === 'be' && lv === 2 ? 'Cho bé khám trong hôm nay' : BAR[lv]);
let barState = null, resSeen = false;
const resIO = new IntersectionObserver(es => { es.forEach(e => { resSeen = e.isIntersecting; }); drawBar(); });
function drawBar() {
  const bar = $('#tcbar');
  const on = cur.v === 'tc' && barState && !resSeen;
  bar.hidden = !on; document.body.classList.toggle('bar-on', !!on);
  if (!on) return;
  const { lv, fin, open, dt } = barState;
  bar.className = 'tcbar l' + lv;
  bar.innerHTML = '<span class="tx"><b>' + barText(lv, dt) + '</b><small>' + (lv === 0 ? 'Còn ' + open + ' câu chưa trả lời' : fin ? 'Gợi ý cho bạn' : 'Gợi ý tạm thời · còn ' + open + ' câu') + '</small></span>' + (lv === 4 ? '<a class="btn sm" href="tel:115" tabindex="-1">Gọi 115</a>' : '') + (lv ? '<button class="btn sm" type="button" tabindex="-1" data-bar>Xem gợi ý</button>' : '');
}
$('#tcbar').addEventListener('click', e => { if (e.target.closest('[data-bar]')) { const rb = $('#tc-body .res'); if (rb) rb.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } });
// Tóm tắt để gửi bác sĩ qua Zalo, tin nhắn: tuần thai, triệu chứng, câu trả lời Có / Không chắc, mức gợi ý.
// Khi in: ghi ngày giờ và tuổi thai ở đầu trang để bác sĩ biết phiếu được điền lúc nào.
window.addEventListener('beforeprint', () => {
  const st = $('#pstamp'); if (!st) return;
  const g = ga(), d = new Date(), hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const ids = cur.v === 'tc' ? tcIds() : [], dt = ids.length ? byId[ids[0]].dt : DT, a = bAge();
  const who = dt === 'thai' ? (okGA(g) ? 'Tuổi thai ' + g.w + ' tuần ' + g.d + ' ngày' : 'Chưa nhập tuổi thai') : SEC[dt] + ' · ' + (okAge(a, dt) ? (dt === 'be' ? 'bé ' + a.d + ' ngày tuổi' : 'đã sinh ' + a.d + ' ngày') : 'chưa nhập ngày sinh của bé');
  st.textContent = TEN + ' · in lúc ' + hm + ' ngày ' + dmy(today()) + ' · ' + who + ' · Đây là gợi ý, không phải chẩn đoán.';
});
function summaryText(ids) {
  const g = ga(), E = setEval(ids, g), L = [], dt = E.dt, a = bAge();
  L.push('Tóm tắt từ ' + (LH.ten ? TEN : 'web Mẹ bầu tra cứu') + ', ' + dmy(today())); /* website */
  if (dt === 'thai') L.push(okGA(g) ? 'Tuổi thai: ' + g.w + ' tuần ' + g.d + ' ngày (dự sinh ' + dmy(g.edd) + ')' : 'Tuổi thai: chưa nhập');
  else if (dt === 'me') L.push('Mẹ sau sinh: ' + (okAge(a, dt) ? 'đã sinh được ' + a.d + ' ngày (bé sinh ngày ' + dmy(a.ns) + ')' : 'chưa nhập ngày sinh của bé'));
  else L.push('Em bé: ' + (okAge(a, dt) ? a.d + ' ngày tuổi (sinh ngày ' + dmy(a.ns) + ')' : 'chưa nhập ngày sinh'));
  const c = E.yes.find(y => y.q.chung);
  if (c) L.push('Dấu hiệu cấp cứu chung: Có' + (c.u ? ' (không chắc)' : ''));
  E.S.forEach(s => {
    L.push('');
    L.push('Triệu chứng: ' + s.ten);
    const mine = E.yes.filter(y => y.id === s.id);
    if (mine.length) mine.forEach(y => L.push('- Có' + (y.u ? ' (không chắc)' : '') + ': ' + y.q.q));
    else L.push('- Không trả lời Có với dấu hiệu nào trong danh sách');
  });
  if (E.rules.length) { L.push(''); E.rules.forEach(r => L.push('Kết hợp: ' + r.t)); }
  if (!E.fin) L.push('Còn ' + E.open + ' câu chưa trả lời');
  L.push('');
  L.push('Gợi ý của web: ' + (E.shown ? LVD[dt][E.lv].t : 'chưa đủ câu trả lời'));
  L.push('Đây là gợi ý tự động, không phải chẩn đoán.');
  return L.join('\n');
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); return ok;
}
const setIds = ids => { location.hash = ids.length ? 'tc-' + ids.join('+') : 'tra-cuu'; };
$('#tc-body').addEventListener('change', e => { const sel = e.target.closest('.addsel'); if (sel && sel.value) setIds([...tcIds(), sel.value]); });
$('#tc-body').addEventListener('click', async e => {
  const ids = tcIds(); if (!ids.length) return;
  const b = e.target.closest('[data-q]');
  if (b) {
    const id = b.dataset.id, i = b.dataset.q, v = b.dataset.v === '1' ? true : b.dataset.v === '0' ? false : 'u';
    if (i === 'c') { const k = ckey(byId[ids[0]].dt); if (answers[k] === v) delete answers[k]; else answers[k] = v; }
    else {
      const g = ga(), q = setEval(ids, g).ds.find(x => x.s.id === id).qs.find(x => String(x.i) === i), bo = ansOf(id, q, g) === v;
      [{ id, i }, ...q.trung].forEach(x => { const A = answers[x.id] || (answers[x.id] = {}); if (bo) delete A[x.i]; else A[x.i] = v; });
    }
    luuTL(); renderTC([id, i, b.dataset.v]); return;
  }
  const g = ga();
  if (e.target.closest('[data-none]')) {
    const k = ckey(byId[ids[0]].dt); if (answers[k] === undefined) answers[k] = false;
    // chỉ đánh dấu Không cho câu đang hiện trên màn hình
    setEval(ids, g).ds.forEach(({ s, qs }) => qs.forEach(q => { if (ansOf(s.id, q, g) === undefined) [{ id: s.id, i: q.i }, ...q.trung].forEach(x => { (answers[x.id] || (answers[x.id] = {}))[x.i] = false; }); }));
    luuTL(); renderTC(); return;
  }
  if (e.target.closest('[data-reset]')) { delete answers[ckey(byId[ids[0]].dt)]; ids.forEach(id => { answers[id] = {}; }); luuTL(); renderTC(); return; }
  const rm = e.target.closest('[data-rm]'); if (rm) { setIds(ids.filter(x => x !== rm.dataset.rm)); return; }
  const ad = e.target.closest('[data-add]'); if (ad) { setIds([...ids, ad.dataset.add]); return; }
  if (e.target.closest('[data-print]')) { window.print(); return; }
  if (e.target.closest('[data-copy]')) {
    const msg = $('[data-copymsg]', $('#tc-body'));
    const ok = await copyText(summaryText(ids));
    const nang = setEval(ids, g).shown >= 3;
    if (msg) msg.textContent = ok ? (nang ? 'Đã chép tóm tắt, bạn có thể dán vào Ghi chú. Hãy đi ngay, đến viện mở ra cho bác sĩ xem.' : 'Đã chép tóm tắt. Mở Zalo hoặc tin nhắn, dán và gửi cho bác sĩ.') : 'Máy không cho chép tự động. Hãy chụp màn hình phần gợi ý để ' + (nang ? 'đưa bác sĩ ở bệnh viện.' : 'gửi bác sĩ.');
  }
});

/* ---------- theo tuần ---------- */
function mocHtml(w) {
  const m = MOC.filter(x => w >= x.a && w < x.b && !(x.t.startsWith('Ngủ nghiêng') && w > 28));
  const who = WHO8.includes(w);
  if (!m.length && !who) return '';
  return '<div class="wsec"><h3>Mốc khám, xét nghiệm trong khoảng tuần này</h3><ul>' + m.map(x => '<li>' + esc(x.t) + ' <span class="mut">(' + esc(x.n) + ')</span></li>').join('') + (who ? '<li>Lịch khám của WHO có một lần tiếp xúc ở tuần ' + w + '</li>' : '') + '</ul></div>';
}
function gdHtml(w) {
  const g = D.gd.find(x => x.tri === tri(w));
  if (!g) return '';
  const li = a => '<ul>' + a.map(x => '<li>' + esc(x[0]) + '</li>').join('') + '</ul>';
  const ss = a => srcLinks([...new Set(a.map(x => x[1]))]);
  return '<div class="wgrid2"><div class="card gd"><h3>Suốt ' + esc(g.ten) + '</h3>' + li(g.viec) + ss(g.viec) + '</div><div class="card gd di"><h3>Đi khám ngay nếu</h3>' + li(g.di) + ss(g.di) + '<p style="margin:12px 0 0"><a class="btn sm" href="#nguy-hiem">Xem tất cả dấu hiệu nguy hiểm</a></p></div></div>';
}
function renderWeek(w) {
  const g = ga(), me = okGA(g) ? g.w : null, t = weekBy[w];
  $('#w-title').textContent = 'Tuần ' + w;
  $('#w-sub').textContent = TRI[tri(w)] + (me === w ? ' · tuần hiện tại của bạn' : '');
  const sc = $('#wscroll');
  if (!sc.children.length) sc.innerHTML = D.tuan.map(x => '<button type="button" role="listitem" class="t' + tri(x.w) + '" data-w="' + x.w + '">' + x.w + '</button>').join('');
  $$('button', sc).forEach(b => { b.setAttribute('aria-current', String(+b.dataset.w === w)); b.classList.toggle('me', +b.dataset.w === me); });
  const cb = $('button[aria-current=true]', sc); if (cb) cb.scrollIntoView({ block: 'nearest', inline: 'center' });
  const gw = D.tuan.filter(x => x.g);
  const bars = '<div class="bars" aria-label="Cân nặng thai theo tuần">' + gw.map(x => '<button type="button" data-w="' + x.w + '" class="' + (x.w === w ? 'on' : x.w === me ? 'me' : '') + '" style="height:' + Math.max(3, x.g / 3619 * 100).toFixed(1) + '%" title="Tuần ' + x.w + ': ' + fmt(x.g) + ' g" aria-label="Tuần ' + x.w + ', ' + fmt(x.g) + ' gam"></button>').join('') + '</div><div class="barsx"><span>14 tuần</span><span>27</span><span>40 tuần</span></div>';
  $('#w-body').innerHTML = '<div class="wgrid"><div class="card"><p class="mut" style="margin:0">Kích thước tham khảo</p><p class="size">' + esc(sizeText(w)) + '</p><p class="mut small" style="margin:0">' + (t && t.crl ? 'Chiều dài đầu–mông tính theo công thức Robinson.' : t && t.g ? 'Cân nặng ước tính trung bình (Hadlock). Mỗi bé mỗi khác.' : '') + '</p>' + bars + '<p class="mut small" style="margin:6px 0 0">Bấm vào cột để xem tuần đó.' + (me != null ? ' Cột đỏ: tuần của bạn.' : '') + '</p></div>'
    + '<div class="card">' + (t ? '<div class="wsec"><h3>Bé</h3><p>' + esc(t.be) + '</p></div>' + (t.me ? '<div class="wsec"><h3>Mẹ</h3><p>' + esc(t.me) + '</p></div>' : '') + '<div class="wsec"><h3>Việc nên làm</h3><ul>' + t.viec.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>'
      + mocHtml(w)
      + (t.lq && t.lq.length ? '<div class="wsec"><h3>Triệu chứng hay gặp quanh tuần này</h3><div class="chips">' + t.lq.map(x => byId[x]).filter(Boolean).map(chip).join('') + '</div></div>' : '') + '<div class="wsec"><h3>Nguồn</h3>' + srcLinks([...t.src, t.g ? 'hadlock' : t.crl ? 'robinson' : null].filter(Boolean)) + '</div>' : '') + '</div></div>' + gdHtml(w);
  renderTimeline($('#tl-week'), w);
}
document.addEventListener('click', e => { const b = e.target.closest('#wscroll [data-w], .bars [data-w]'); if (b) location.hash = 'tuan-' + b.dataset.w; });
$('#wPrev').addEventListener('click', () => { if (cur.w > 4) location.hash = 'tuan-' + (cur.w - 1); });
$('#wNext').addEventListener('click', () => { if (cur.w < 42) location.hash = 'tuan-' + (cur.w + 1); });
$('#v-tuan').addEventListener('keydown', e => {
  if (e.target.matches('input,textarea')) return;
  if (e.key === 'ArrowLeft' && cur.w > 4) { location.hash = 'tuan-' + (cur.w - 1); }
  if (e.key === 'ArrowRight' && cur.w < 42) { location.hash = 'tuan-' + (cur.w + 1); }
});

/* ---------- thư viện ---------- */
let tvCat = '';
function renderTV() {
  $('#tvcat').innerHTML = [['', 'Tất cả'], ...D.nhom.map(n => [n.id, n.ten])].map(([id, t]) => '<button type="button" class="chip" data-cat="' + id + '" aria-pressed="' + (tvCat === id) + '">' + esc(t) + '</button>').join('');
  const q = norm($('#tvq').value), toks = q.split(' ').filter(Boolean);
  const nm = Object.fromEntries(D.nhom.map(n => [n.id, n.ten]));
  const list = D.tv.filter(a => (!tvCat || a.nhom === tvCat) && (!toks.length || toks.every(t => norm(a.ten + ' ' + a.tom + ' ' + (a.tu || []).join(' ')).includes(t))));
  $('#tvgrid').innerHTML = list.length ? list.map(a => '<a href="#bai-' + esc(a.id) + '"><span class="c">' + esc(nm[a.nhom] || '') + (a.cc || a.qz ? ' · có công cụ' : '') + '</span><b>' + esc(a.ten) + '</b><p>' + esc(a.tom) + '</p></a>').join('') : '<p class="mut">Không có bài phù hợp. Thử từ khóa khác.</p>';
}
$('#tvq').addEventListener('input', renderTV);
$('#tvcat').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { tvCat = b.dataset.cat; renderTV(); } });

/* ---------- bài viết + công cụ ---------- */
function renderBai(id) {
  const a = tvById[id], el = $('#bai-body');
  if (!a) { el.innerHTML = '<p>Không tìm thấy bài viết. <a href="#thu-vien">Về thư viện</a></p>'; return; }
  const nm = (D.nhom.find(n => n.id === a.nhom) || {}).ten || '';
  let h = '<a class="btn sm" href="#thu-vien">← Thư viện</a><p class="mut" style="margin:18px 0 4px;font-weight:600">' + esc(nm) + '</p><h1>' + esc(a.ten) + '</h1><p class="lead">' + esc(a.tom) + '</p>';
  if (a.cc === 'lich') h += '<div class="tool"><h3>Các mốc theo tuần</h3><div class="tl" id="tl-art"></div></div>';
  if (a.cc === 'dem') h += '<div class="tool" id="kick"></div>';
  if (a.cc === 'can') h += '<div class="tool" id="wcalc"></div>';
  (a.phan || []).forEach(p => {
    h += '<section><h2 style="font-size:22px">' + esc(p.h) + '</h2>' + (p.p ? '<p>' + esc(p.p) + '</p>' : '') + (p.ds ? '<ul>' + p.ds.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '')
      + (p.cmp ? '<div class="cmp"><div class="h"></div><div class="h">Gò sinh lý</div><div class="h">Chuyển dạ thật</div>' + p.cmp.map(r => '<div class="k">' + esc(r[0]) + '</div><div>' + esc(r[1]) + '</div><div>' + esc(r[2]) + '</div>').join('') + '</div>' : '') + '</section>';
  });
  if (a.qz) h += '<section><ul class="qz">' + a.qz.map((x, i) => '<li data-qz="' + i + '"><p class="st">' + esc(x[0]) + '</p><div class="bt"><button class="btn sm" type="button" data-a="1">Đúng</button><button class="btn sm" type="button" data-a="0">Sai</button></div><div class="ansbox"></div></li>').join('') + '</ul></section>';
  h += '<section><h2 style="font-size:22px">Nguồn</h2>' + srcLinks(a.src) + '</section>';
  el.innerHTML = h;
  if (a.cc === 'lich') renderTimeline($('#tl-art'));
  if (a.cc === 'dem') kickInit($('#kick'));
  if (a.cc === 'can') wcalcInit($('#wcalc'));
  if (a.qz) el.querySelector('.qz').addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const li = b.closest('[data-qz]'), x = a.qz[+li.dataset.qz], pick = b.dataset.a === '1', right = pick === x[1];
    $$('[data-a]', li).forEach(k => { k.setAttribute('aria-pressed', String(k === b)); });
    $('.ansbox', li).innerHTML = '<div class="ans ' + (right ? 'y' : 'n') + '"><b>' + (right ? 'Chính xác' : 'Chưa đúng') + ': câu này ' + (x[1] ? 'Đúng' : 'Sai') + '.</b>' + esc(x[2]) + srcLinks(x[3]) + '</div>';
  });
}
let kickTimer = null;
function kickInit(el) {
  const load = () => { try { return JSON.parse(store.get('tk-dem') || 'null'); } catch (e) { return null; } };
  const save = s => store.set('tk-dem', s ? JSON.stringify(s) : null);
  const mmss = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ' giờ ' : '') + m + ' phút ' + String(s % 60).padStart(2, '0') + ' giây'; };
  function draw() {
    const s = load(), now = Date.now();
    if (kickTimer) { clearInterval(kickTimer); kickTimer = null; }
    if (!s) { el.innerHTML = '<h3>Bộ đếm cử động thai</h3><div class="kc"><p class="mut" style="margin:0">Chọn lúc bé hay cử động (thường sau bữa ăn), nằm nghiêng trái hoặc ngồi thoải mái, rồi bấm bắt đầu.</p><button class="btn pri tap" type="button" data-k="start">Bắt đầu đếm</button></div>'; return; }
    const end = s.end || now, el2 = end - s.start, done = s.n >= 10, over = !done && el2 >= 2 * 3600e3;
    el.innerHTML = '<h3>Bộ đếm cử động thai</h3><div class="kc"><div><div class="num">' + s.n + '<span class="mut" style="font-size:.45em"> / 10</span></div><p class="mut" style="margin:4px 0 0" id="kt">' + mmss(el2) + '</p></div>'
      + (done ? '<p class="msg good">Đủ 10 cử động sau ' + mmss(el2) + '.</p>' : '<button class="btn pri tap" type="button" data-k="tap">Bé vừa cử động</button>')
      + (over ? '<p class="msg bad">Đã 2 giờ mà chưa đủ 10 cử động: hãy liên hệ bác sĩ hoặc đến bệnh viện ngay.</p>' : '')
      + '<p class="mut small" style="margin:0">Bất cứ lúc nào bạn thấy bé cử động ít hơn hoặc khác thường ngày, hãy đi khám ngay, không cần đếm cho đủ.</p><div><button class="btn sm" type="button" data-k="undo"' + (s.n ? '' : ' disabled') + '>Bớt 1</button> <button class="btn sm ghost" type="button" data-k="reset">Đếm lại từ đầu</button></div></div>';
    if (!s.end) kickTimer = setInterval(() => { const k = $('#kt', el); if (!k || !document.body.contains(el)) { clearInterval(kickTimer); kickTimer = null; return; } const ms = Date.now() - s.start; k.textContent = mmss(ms); if (ms >= 2 * 3600e3 && !$('.msg.bad', el)) draw(); }, 1000);
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k; let s = load();
    if (k === 'start') s = { start: Date.now(), n: 0 };
    else if (k === 'reset') s = null;
    else if (s && k === 'tap') { s.n++; if (s.n >= 10) s.end = Date.now(); }
    else if (s && k === 'undo' && s.n > 0) { s.n--; delete s.end; }
    save(s); draw();
  });
  draw();
}
function wcalcInit(el) {
  let v = {}; try { v = JSON.parse(store.get('tk-can') || '{}'); } catch (e) { v = {}; }
  el.innerHTML = '<h3>Tính mức tăng cân nên có</h3><div class="fgrid"><label>Chiều cao (cm)<input id="wh" type="number" inputmode="decimal" min="120" max="210" value="' + esc(v.h || '') + '"></label><label>Cân nặng trước mang thai (kg)<input id="wp" type="number" inputmode="decimal" min="30" max="200" value="' + esc(v.p || '') + '"></label><label>Cân nặng hiện tại (kg, không bắt buộc)<input id="wn" type="number" inputmode="decimal" min="30" max="220" value="' + esc(v.n || '') + '"></label></div><label class="chk"><input id="wt" type="checkbox"' + (v.t ? ' checked' : '') + '> Mang song thai</label><div class="wout" id="wout" aria-live="polite"></div>';
  const calc = () => {
    const h = parseFloat($('#wh', el).value), p = parseFloat($('#wp', el).value), n = parseFloat($('#wn', el).value), t = $('#wt', el).checked;
    store.set('tk-can', JSON.stringify({ h: $('#wh', el).value, p: $('#wp', el).value, n: $('#wn', el).value, t }));
    const out = $('#wout', el);
    if (!(h >= 120 && h <= 210 && p >= 30 && p <= 200)) { out.innerHTML = '<p class="mut">Nhập chiều cao và cân nặng trước khi mang thai để xem kết quả.</p>'; return; }
    const bmi = p / (h / 100) ** 2;
    const C = bmi < 18.5 ? { c: 'Thiếu cân', r: [12.5, 18], w: [0.44, 0.58], tw: null } : bmi < 25 ? { c: 'Bình thường', r: [11.5, 16], w: [0.35, 0.5], tw: [16.8, 24.5] } : bmi < 30 ? { c: 'Thừa cân', r: [7, 11.5], w: [0.23, 0.33], tw: [14.1, 22.7] } : { c: 'Béo phì', r: [5, 9], w: [0.17, 0.27], tw: [11.5, 19.1] };
    const R = t ? C.tw : C.r;
    const f1 = x => x.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
    let o = '<p><b>BMI trước mang thai: ' + f1(bmi) + '</b> (' + C.c + ')</p>';
    if (!R) { o += '<p>IOM chưa có khuyến nghị cho song thai ở nhóm thiếu cân. Hãy hỏi bác sĩ mức phù hợp.</p>'; out.innerHTML = o; return; }
    o += '<p>Tổng mức tăng nên có cả thai kỳ: <b>' + f1(R[0]) + '–' + f1(R[1]) + ' kg</b>' + (t ? ' (song thai, khuyến nghị tạm thời)' : '') + '.' + (!t ? ' Từ tam cá nguyệt 2: khoảng ' + f1(C.w[0]) + '–' + f1(C.w[1]) + ' kg mỗi tuần.' : '') + '</p>';
    const g = ga();
    if (n >= 30 && okGA(g) && !t) {
      const wk = g.days / 7, lo = wk <= 13 ? 0 : Math.min(R[0], 0.5 + C.w[0] * (wk - 13)), hi = wk <= 13 ? 2 : Math.min(R[1], 2 + C.w[1] * (wk - 13)), gain = n - p;
      const max = Math.max(R[1] + 4, gain + 2), pc = x => (Math.max(0, Math.min(x, max)) / max * 100).toFixed(1) + '%';
      o += '<p>Đến tuần ' + g.w + ', khoảng tham khảo: <b>' + f1(lo) + '–' + f1(hi) + ' kg</b>. Bạn đã tăng <b>' + f1(gain) + ' kg</b>' + (gain < lo ? ' – thấp hơn khoảng tham khảo.' : gain > hi ? ' – cao hơn khoảng tham khảo.' : ' – trong khoảng tham khảo.') + '</p>'
        + '<div class="range" aria-hidden="true"><span class="ok" style="left:' + pc(lo) + ';width:calc(' + pc(hi) + ' - ' + pc(lo) + ')"></span><span class="me" style="left:' + pc(gain) + '"></span></div><p class="mut small">Khung xanh: khoảng tham khảo đến tuần hiện tại. Vạch đỏ: mức bạn đã tăng.</p>';
    } else if (n >= 30 && !okGA(g)) o += '<p class="mut small">Nhập tuổi thai ở đầu trang để so sánh với mức tăng đến tuần hiện tại.</p>';
    o += '<p class="mut small">Theo IOM 2009. Kết quả chỉ để tham khảo, bác sĩ sẽ cho mục tiêu phù hợp với bạn.</p>';
    out.innerHTML = o;
  };
  el.addEventListener('input', calc);
  calc();
}

/* ---------- nguồn ---------- */
function renderSrc() {
  const groups = [...new Set(D.nguon.map(n => n.nhom))];
  $('#src-body').innerHTML = groups.map(gname => '<h2 style="font-size:22px;margin-top:24px">' + esc(gname) + '</h2><ul class="slist">' + D.nguon.filter(n => n.nhom === gname).map(n => '<li id="nguon-' + esc(n.id) + '" tabindex="-1"><span class="n">' + srcNum[n.id] + '</span><span><b>' + esc(n.to) + '</b>' + (n.nam ? ' (' + esc(n.nam) + ')' : '') + '. ' + esc(n.ten) + '<br><a href="' + esc(n.url) + '" target="_blank" rel="noopener">' + esc(n.url.replace(/^https?:\/\//, '')) + '</a></span></li>').join('') + '</ul>').join('');
}

/* ---------- điều hướng ---------- */
const cur = { v: '', id: '', w: 20 };
function show(v) {
  $$('.view').forEach(s => { s.hidden = s.id !== 'v-' + v; });
  if (v !== 'tc') { $('#tcbar').hidden = true; document.body.classList.remove('bar-on'); }
  $$('nav.tabs a').forEach(a => { if (a.dataset.v === v || (v === 'tc' && a.dataset.v === 'home') || (v === 'bai' && a.dataset.v === 'tv')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
function route(soft) { /* website: tiêu đề tab kết thúc bằng TT (có tên bác sĩ) */
  const h = decodeURIComponent(location.hash.slice(1));
  const prev = cur.v + ':' + cur.id + ':' + cur.w;
  if (AUD[h]) setDT(AUD[h]);
  if (!ready) { show(h === 'nguy-hiem' ? 'nguy' : 'home'); return; }
  let m;
  if ((m = /^tc-(.+)$/.exec(h))) { cur.v = 'tc'; cur.id = m[1]; const ids = tcIds(); if (ids.length) setDT(byId[ids[0]].dt); show('tc'); renderTC(); document.title = (ids.length ? ids.map(x => byId[x].ten).join(', ') + ' – ' : '') + APPT[DT]; }
  else if (h === 'nguy-hiem') { cur.v = 'nguy'; cur.id = ''; show('nguy'); document.title = 'Dấu hiệu nguy hiểm – ' + APPT[DT]; }
  else if ((m = /^tuan(?:-(\d{1,2}))?$/.exec(h))) { const g = ga(); let w = m[1] ? +m[1] : okGA(g) ? g.w : 12; w = Math.min(42, Math.max(4, w)); cur.v = 'tuan'; cur.id = ''; cur.w = w; show('tuan'); renderWeek(w); document.title = 'Tuần ' + w + ' – ' + TT; }
  else if (h === 'thu-vien') { cur.v = 'tv'; cur.id = ''; show('tv'); renderTV(); document.title = 'Thư viện – ' + TT; }
  else if ((m = /^bai-(.+)$/.exec(h))) { if (soft && cur.v === 'bai' && cur.id === m[1]) return; cur.v = 'bai'; cur.id = m[1]; show('bai'); renderBai(cur.id); document.title = (tvById[cur.id] ? tvById[cur.id].ten + ' – ' : '') + TT; }
  else if ((m = /^nguon(?:-(.+))?$/.exec(h))) {
    cur.v = 'nguon'; cur.id = ''; show('nguon'); document.title = 'Nguồn – ' + TT;
    if (m[1]) { const li = document.getElementById('nguon-' + m[1]); if (li) { li.scrollIntoView({ block: 'center' }); li.classList.add('flash'); li.focus({ preventScroll: true }); setTimeout(() => li.classList.remove('flash'), 1800); } return; }
  }
  else { cur.v = 'home'; cur.id = ''; show('home'); document.title = APPT[DT]; }
  if (!soft && prev !== cur.v + ':' + cur.id + ':' + cur.w) window.scrollTo(0, 0);
}
window.addEventListener('hashchange', () => route(false));

/* ---------- chế độ đêm ---------- */
const root = document.documentElement;
const isDark = () => root.classList.contains('night') || (!root.classList.contains('day') && (root.dataset.theme === 'dark' || (root.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)));
function applyTheme(t) { root.classList.toggle('night', t === 'night'); root.classList.toggle('day', t === 'day'); $('#nightLbl').textContent = isDark() ? 'Ngày' : 'Đêm'; }
$('#nightBtn').addEventListener('click', () => { const t = isDark() ? 'day' : 'night'; store.set('tk-theme', t); applyTheme(t); });
applyTheme(store.get('tk-theme') || '');
new MutationObserver(() => applyTheme(store.get('tk-theme') || '')).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

/* ---------- số điện thoại ---------- */
const sdt = $('#sdt');
sdt.value = store.get('tk-sdt') || '';
$('#sdtSave').addEventListener('click', () => { store.set('tk-sdt', sdt.value.trim()); $('#sdtMsg').textContent = sdt.value.trim() ? 'Đã lưu trên máy này.' : 'Đã xóa số đã lưu.'; });

if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ answers }));

/* ---------- chọn đối tượng: mang thai, mẹ sau sinh, em bé ---------- */
function setDT(d) {
  if (!DTS.includes(d)) return;
  store.set('tk-dt', d);
  if (d === DT) return;
  DT = d;
  applyDT();
  if (cur.v === 'home') document.title = APPT[DT];
  else if (cur.v === 'nguy') document.title = 'Dấu hiệu nguy hiểm – ' + APPT[DT];
}
function applyDT() {
  ROOT.dataset.dt = DT;
  $$('.dtsw [data-set-dt]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setDt === DT)));
  const H = HERO[DT];
  $('#h-home').textContent = H.h; $('#lead-home').textContent = H.l; $('#q-home').placeholder = H.p; $('#h-groups').textContent = H.g;
  $('#nguy-h1').textContent = NGUY[DT].h; $('#nguy-lead').textContent = NGUY[DT].l;
  syncNS(); renderRing(); renderPNC();
  if (ready) renderHome();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-set-dt]');
  if (b) {
    const d = b.dataset.setDt;
    // Đang ở trang chủ với địa chỉ #sau-sinh, #em-be, #mang-thai: đổi địa chỉ theo, để gửi đường dẫn cho người khác vẫn đúng phần.
    if (cur.v === 'home' && AUD[decodeURIComponent(location.hash.slice(1))]) { try { history.replaceState(null, '', '#' + AUDH[d]); } catch (x) {} }
    setDT(d);
    if (!b.closest('.dtsw')) window.scrollTo(0, 0);
    return;
  }
  if (e.target.closest('[data-focus-ns]')) { const i = $('#ns-home'); if (i) { i.focus(); try { i.showPicker(); } catch (x) {} } return; }
  const sc = e.target.closest('[data-scroll]');
  if (sc) { const t = document.getElementById(sc.dataset.scroll); if (t) t.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
});

/* ---------- tải dữ liệu ---------- */
applyDT();
renderRing();
onGA();
onNS();
route(true);
const files = ['trieu-chung', 'tuan-thai', 'thu-vien', 'nhom-thu-vien', 'nguon', 'giai-doan', 'chung'];
// Bản một file (để đưa lên website khác): dữ liệu nhúng sẵn trong thẻ #du-lieu-nhung, không cần thư mục data.
const EMB = (() => { try { const e = document.getElementById('du-lieu-nhung'); return e ? JSON.parse(e.textContent) : null; } catch (x) { return null; } })();
/* website: dữ liệu ở DATA_DIR, thêm ?v=<mã dữ liệu> (body data-ver) để trình duyệt tải bản mới mỗi khi web cập nhật */
Promise.all(files.map(f => EMB && EMB[f] ? Promise.resolve(EMB[f]) : fetch(DATA_DIR + f + '.json' + (LH.ver ? '?v=' + LH.ver : '')).then(r => { if (!r.ok) throw new Error(f); return r.json(); })))
  .then(([tc, tuan, tv, nhom, nguon, gd, chung]) => {
    tc.forEach(t => { t.dt = t.dt || 'thai'; });
    if (chung && chung.q) chung = { thai: chung };
    Object.assign(D, { tc, tuan, tv, nhom, nguon, gd, chung });
    byId = Object.fromEntries(tc.map(t => [t.id, t]));
    tvById = Object.fromEntries(tv.map(a => [a.id, a]));
    weekBy = Object.fromEntries(tuan.map(t => [t.w, t]));
    srcById = Object.fromEntries(nguon.map(n => [n.id, n]));
    nguon.forEach((n, i) => { srcNum[n.id] = i + 1; });
    buildIndex(); ready = true;
    renderHome(); renderSrc(); renderRing(); onGA(); onNS();
    route(false);
    /* website: ô tra cứu ở trang chủ web gửi sang ?q=...: điền sẵn ô tìm và mở gợi ý */
    const q0 = new URLSearchParams(location.search).get('q');
    if (q0 && cur.v === 'home') { const qi = $('#q-home'); qi.value = q0; qi.focus({ preventScroll: true }); qi.dispatchEvent(new Event('input')); }
  })
  .catch(() => { $('#quick').innerHTML = '<span class="load">Không tải được dữ liệu. Hãy tải lại trang.</span>'; });
}
