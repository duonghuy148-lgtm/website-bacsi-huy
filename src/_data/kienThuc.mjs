// Ngôi nhà kiến thức (/kien-thuc/): đọc tên chuyên mục, biểu tượng, số bài, ngày cập nhật thẳng từ trang thư viện
// kien-thuc/index.html, để lối vào ở trang chủ luôn khớp khi thay bản mới. Trang: src/kien-thuc.11ty.js.
// Bản mới sai cấu trúc hoặc thiếu PDF thì build dừng, web giữ bản đang chạy.
import { existsSync, readFileSync } from "node:fs";

const GOC = new URL("../../kien-thuc/", import.meta.url);

export default function () {
  const html = readFileSync(new URL("index.html", GOC), "utf8");
  const loi = (vi) => new Error(`[kien-thuc] ${vi}. Xem lại gói thư viện trong kien-thuc/ (README, mục Ngôi nhà kiến thức).`);

  const chuyenMuc = [
    ...html.matchAll(
      /<a class="cat go c-([A-Z])" href="#\1"><span class="tile">(<svg.*?<\/svg>)<\/span><span class="tx"><b>(.*?)<\/b><span class="d">(.*?)<\/span><small>(\d+) bài đọc kỹ · (\d+) câu hỏi nhanh<\/small>/gs
    ),
  ].map(([, ma, icon, ten, moTa, docKy, hoiNhanh]) => ({ ma, icon, ten, moTa, docKy: +docKy, hoiNhanh: +hoiNhanh, so: +docKy + +hoiNhanh }));
  const maBai = [...html.matchAll(/<article [^>]*id="v-([A-Z]\d+)"/g)].map((m) => m[1]);
  const ngay = html.match(/Cập nhật ngày (\d\d)\/(\d\d)\/(\d{4})/);

  if (!chuyenMuc.length || !ngay) throw loi("Không đọc được danh sách chuyên mục hoặc ngày cập nhật");
  for (const c of chuyenMuc) {
    const co = maBai.filter((m) => m[0] === c.ma).length;
    if (co !== c.so) throw loi(`Chuyên mục ${c.ma} ghi ${c.so} bài nhưng trang có ${co} bài`);
  }
  const thieu = maBai.filter((m) => !existsSync(new URL(`pdf/${m}.pdf`, GOC)));
  if (thieu.length) throw loi(`Thiếu PDF của ${thieu.length} bài: ${thieu.slice(0, 10).join(", ")}`);

  const tong = (k) => chuyenMuc.reduce((s, c) => s + c[k], 0);
  return { chuyenMuc, soBai: tong("so"), docKy: tong("docKy"), hoiNhanh: tong("hoiNhanh"), capNhat: `${ngay[3]}-${ngay[2]}-${ngay[1]}` };
}
