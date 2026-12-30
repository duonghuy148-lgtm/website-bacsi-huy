import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";

// Bản xem trước: Cloudflare Pages build một nhánh khác main. Khi đó hiện cả bài nháp và bài hẹn ngày
// để bác sĩ xem trước; web chính (nhánh main) vẫn ẩn chúng.
const isPreview = !!process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== "main";

// Mã phiên bản (8 ký tự) theo nội dung một file trong src/assets, hoặc mọi file của một thư mục
// (đường dẫn kết thúc bằng "/"). File đổi thì mã đổi.
function assetHash(url) {
  const path = new URL("./src" + String(url).split("?")[0], import.meta.url);
  const h = createHash("md5");
  if (path.pathname.endsWith("/")) {
    for (const f of readdirSync(path, { withFileTypes: true }).filter((d) => d.isFile()).map((d) => d.name).sort()) {
      h.update(f).update(readFileSync(new URL(f, path)));
    }
  } else {
    h.update(readFileSync(path));
  }
  return h.digest("hex").slice(0, 8);
}

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/_redirects": "_redirects" }); // link ngắn (xem file)
  eleventyConfig.addPassthroughCopy({ "kien-thuc/pdf": "kien-thuc/pdf" }); // PDF từng bài của Ngôi nhà kiến thức
  eleventyConfig.addWatchTarget("./kien-thuc/index.html");
  eleventyConfig.addGlobalData("isPreview", isPreview);

  // Link CSS/JS/dữ liệu dạng /assets/style.css?v=<mã>: sửa file là link đổi, nên trình duyệt và
  // Cloudflare không dùng lại bản cũ đã lưu. (16/12/2026: trang chủ mới đi với style.css cũ trong
  // bộ nhớ trình duyệt làm biểu tượng kính lúp phóng to cả màn hình.)
  eleventyConfig.addFilter("v", (url) => `${url}?v=${assetHash(url)}`);
  eleventyConfig.addFilter("assetHash", assetHash);

  eleventyConfig.addCollection("posts", (api) =>
    api
      .getFilteredByGlob("src/bai-viet/*.md")
      .filter((p) => isPreview || (!p.data.draft && p.date <= new Date()))
      .sort((a, b) => b.date - a.date)
  );

  eleventyConfig.addFilter("ngay", (d) => {
    const x = new Date(d);
    return `${String(x.getDate()).padStart(2, "0")}/${String(x.getMonth() + 1).padStart(2, "0")}/${x.getFullYear()}`;
  });
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));
  // Thông tin còn trong ngoặc vuông [..] là chỗ giữ chỗ, được tô hồng để dễ nhận ra
  eleventyConfig.addFilter("ph", (v) => {
    const t = String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
    return t.replace(/\[[^\]]*\]/g, (m) => `<span class="ph">${m}</span>`);
  });
  eleventyConfig.addFilter("readingTime", (html) => {
    const words = String(html || "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
  });
  eleventyConfig.addFilter("byCategory", (posts, name) => posts.filter((p) => p.data.category === name));
  eleventyConfig.addFilter("catSlug", (name, cats) => (cats.find((c) => c.name === name) || {}).slug || "");
  eleventyConfig.addFilter("without", (posts, url) => posts.filter((p) => p.url !== url));
  eleventyConfig.addFilter("limit", (arr, n) => arr.slice(0, n));
  eleventyConfig.addFilter("exceptCategory", (posts, name) => posts.filter((p) => p.data.category !== name));
  // Bài liên quan: ưu tiên cùng chuyên mục, thiếu thì lấy bài mới nhất
  eleventyConfig.addFilter("related", (posts, url, category, n) => {
    const others = posts.filter((p) => p.url !== url);
    const same = others.filter((p) => p.data.category === category);
    return [...same, ...others.filter((p) => p.data.category !== category)].slice(0, n);
  });
  // Câu hỏi của bạn đọc trong bài Hỏi đáp: lấy ô `question` nếu có, không thì lấy đoạn
  // mở đầu bằng **Câu hỏi:** "..." trong bài (mẫu bài Hỏi đáp đang dùng).
  eleventyConfig.addFilter("cauHoi", (post) => {
    if (post.data.question) return String(post.data.question);
    const m = String(post.content || "").match(/<strong>\s*Câu hỏi:?\s*<\/strong>:?\s*([\s\S]*?)<\/p>/i);
    if (!m) return "";
    return m[1]
      .replace(/<[^>]+>/g, "")
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
      .replace(/^[\s"“”]+|[\s"“”]+$/g, "")
      .trim();
  });
  // Lấy mã video từ link TikTok dạng https://www.tiktok.com/@kenh/video/1234567890
  eleventyConfig.addFilter("tiktokId", (url) => (String(url || "").match(/\/video\/(\d+)/) || [])[1] || "");

  return {
    dir: { input: "src", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
