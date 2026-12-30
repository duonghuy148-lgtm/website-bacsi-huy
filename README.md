# Website Bác sĩ Huy

Website giới thiệu bác sĩ Sản phụ khoa: giới thiệu, dịch vụ, mốc khám thai, bài viết kiến thức, video TikTok và đặt lịch khám.

Làm bằng [Eleventy](https://www.11ty.dev/), đưa lên mạng miễn phí bằng Cloudflare Pages.

## Đưa web lên mạng (làm một lần, miễn phí)

1. Tạo tài khoản tại https://dash.cloudflare.com/sign-up
2. Vào **Workers & Pages → Create → Pages → Connect to Git**, chọn kho `website-bacsi-huy`.
3. Cài đặt build:
   - Framework preset: *Eleventy*
   - Build command: `npm run build`
   - Build output directory: `_site`
4. Bấm **Save and Deploy**. Vài phút sau web chạy ở địa chỉ dạng `ten-du-an.pages.dev`.
5. Sửa `url` trong `src/_data/site.json` cho đúng địa chỉ đó (hoặc tên miền riêng sau này).

Từ đó, mỗi lần nội dung trong kho thay đổi, Cloudflare tự cập nhật web.

## Đăng bài mới

**Cách 1, trên điện thoại hoặc máy tính:** vào https://app.pagescms.org, đăng nhập GitHub, chọn kho `website-bacsi-huy` → **Bài viết → Thêm mới**. Viết bài, bấm Lưu. Khoảng 1–2 phút sau bài hiện trên web.

**Cách 2, nhờ Claude:** gửi kịch bản video TikTok hoặc ý chính, Claude soạn bài và mở yêu cầu thay đổi (pull request) để bác sĩ đọc duyệt. Bác sĩ bấm Merge là bài lên web.

Sửa thông tin phòng khám, số Zalo, giờ khám: Pages CMS → **Thông tin bác sĩ và phòng khám**, hoặc sửa `src/_data/site.json`.

Những chỗ còn để trong ngoặc vuông `[...]` là thông tin giữ chỗ, hiện màu hồng trên web cho dễ nhận ra.

## Nhận form đặt lịch

Xem [docs/dat-lich-google-sheets.md](docs/dat-lich-google-sheets.md).

## Mục Hỏi đáp (bệnh nhân đặt câu hỏi)

Trang `/hoi-dap/` và khối "Đặt câu hỏi cho bác sĩ" trên trang chủ. Danh sách câu đã trả lời lấy tự động từ các bài chuyên mục **Hỏi đáp** (đoạn `**Câu hỏi:** "..."` đầu bài).

Form chạy theo cách Zalo cho tới khi có link nhận câu hỏi. Muốn câu hỏi về Gmail và Google Sheet: xem [docs/hoi-dap-google-sheets.md](docs/hoi-dap-google-sheets.md).

## Công cụ Tra cứu triệu chứng thai kỳ

Trang `/tra-cuu-trieu-chung-thai-ky/`, lấy từ phần mềm bác sĩ làm trên Claude. Có trên menu **Công cụ**, trang chủ, chân trang và cột bên bài viết. Cách cập nhật khi bác sĩ sửa phần mềm: xem [docs/tra-cuu-trieu-chung.md](docs/tra-cuu-trieu-chung.md).

## Ngôi nhà kiến thức (thư viện sức khỏe)

Trang `/kien-thuc/`: 382 bài trong 10 chuyên mục, mỗi bài một tệp PDF. Lối vào ở trang chủ, menu **Chuyên mục** và chân trang. Nội dung do dự án thư viện của bác sĩ soạn, website chỉ gắn lên.

- `kien-thuc/index.html` và `kien-thuc/pdf/` là bản gốc của dự án thư viện. **Không sửa nội dung, mã bài, phần cuối bài ở đây**: muốn sửa thì báo dự án thư viện để sửa cùng lúc trang, PDF và bản in.
- Thay bản mới: chép đè `kien-thuc/index.html` và các PDF, rồi `npm run build`. Số bài, tên chuyên mục ở trang chủ và ngày trong sitemap tự đổi theo (`src/_data/kienThuc.mjs`). Thiếu PDF hoặc sai cấu trúc thì build dừng, web giữ bản đang chạy.
- Khi build chỉ thêm vào phần đầu trang thẻ ảnh khi gửi link (`src/kien-thuc.11ty.js`).
- Mã QR ở phòng khám trỏ vào `https://bsduongmanhuy.com/kien-thuc/#M` (chuyên mục) hoặc `#T54` (bài). **Đã in thì không đổi địa chỉ, không đổi mã bài.** Buộc phải đổi thì chuyển hướng địa chỉ cũ sang mới trong `src/_redirects`.

## Ảnh khi gửi link qua Zalo, Facebook

- Bài viết: dùng ảnh của bài (`image` trong bài).
- Trang chủ, Tra cứu triệu chứng và các trang khác: `src/assets/images/bac-si-chia-se.jpg`, ảnh ngang 1200x630, mặt bác sĩ ở chính giữa. Zalo cắt ảnh về khung ngang 16:9 ở giữa ảnh, nên đừng dùng ảnh dọc ở đây (sẽ chỉ còn nửa mặt).
- Ảnh chân dung đầu trang chủ là `src/assets/images/bac-si-chan-dung.jpg` (dọc 4:5), không dùng cho link.
- Zalo nhớ ảnh cũ của một link. Đổi ảnh xong, vào https://developers.zalo.me/tools/debug-sharing, dán link, bấm **Thu thập lại**; Facebook thì dùng https://developers.facebook.com/tools/debug/.
- Zalo trên máy người gửi có thể vẫn giữ ảnh cũ của đúng link đã gửi trước đó. Gửi link ngắn **bsduongmanhuy.com/tra-cuu** (mở thẳng công cụ Tra cứu triệu chứng) để Zalo lấy ảnh mới.
- Link ngắn khai báo trong `src/_redirects` với mã **200** (mở thẳng trang đích). Không dùng 301/302: Zalo không đi theo chuyển hướng nên link sẽ mất tên, mô tả và ảnh.

## Lưu ý nội dung y tế

- Không cam kết, không hứa hẹn hiệu quả điều trị; không dùng hình ảnh "trước – sau".
- Không đăng thông tin hay hình ảnh nhận diện được bệnh nhân khi chưa có đồng ý bằng văn bản.
- Cảm nhận của bệnh nhân (ảnh tin nhắn): che ảnh đại diện, tên, số điện thoại; chỉ đăng khi người gửi đồng ý; không chọn lời khen về kết quả điều trị.
- Bài mẫu có `sample: true` sẽ hiện dòng cảnh báo cho tới khi bác sĩ duyệt và bỏ đánh dấu.

## Chạy thử trên máy

```bash
npm install
npm start   # mở http://localhost:8080
```
