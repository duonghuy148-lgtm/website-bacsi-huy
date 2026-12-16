(function () {
  // Menu điện thoại
  var t = document.querySelector(".menu-toggle"), nav = document.getElementById("nav");
  if (t && nav) t.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    t.setAttribute("aria-expanded", open);
  });

  // Nút gọi: chỉ gọi khi đã có số thật
  var call = document.querySelector(".f-call");
  if (call) {
    var tel = (call.dataset.tel || "").replace(/[^\d+]/g, "");
    if (tel.length >= 9) call.href = "tel:" + tel;
  }

  // Trạng thái mở cửa theo giờ Việt Nam
  var st = document.getElementById("openStatus");
  if (st) {
    try {
      var hours = JSON.parse(st.dataset.hours);
      var now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh" }));
      var day = now.getDay(), mins = now.getHours() * 60 + now.getMinutes();
      var toM = function (s) { var p = s.split(":"); return +p[0] * 60 + +p[1]; };
      var today = hours.find(function (h) { return h.days.indexOf(day) >= 0; });
      var slots = today ? today.slots : [];
      var label = st.querySelector("span");
      var cur = slots.find(function (s) { return mins >= toM(s[0]) && mins < toM(s[1]); });
      var next = slots.find(function (s) { return mins < toM(s[0]); });
      if (cur) label.textContent = "Đang mở cửa đến " + cur[1];
      else { st.classList.add("closed"); label.textContent = next ? "Hôm nay mở cửa lúc " + next[0] : (slots.length ? "Đã hết giờ khám hôm nay" : "Hôm nay nghỉ khám"); }
      document.querySelectorAll("tr[data-days]").forEach(function (tr) {
        if (JSON.parse(tr.dataset.days).indexOf(day) >= 0) tr.classList.add("today");
      });
    } catch (e) {}
  }

  // Mục lục "Xem nhanh" cho bài viết
  var toc = document.getElementById("toc"), prose = document.querySelector(".prose");
  if (toc && prose) {
    var hs = prose.querySelectorAll("h2");
    if (hs.length < 2) { toc.hidden = true; }
    else {
      var ol = toc.querySelector("ol");
      hs.forEach(function (h, i) {
        if (!h.id) h.id = "muc-" + (i + 1);
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = "#" + h.id; a.textContent = h.textContent;
        li.appendChild(a); ol.appendChild(li);
      });
    }
  }

  // Công cụ tính
  function fmt(d) { return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2) + "/" + d.getFullYear(); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function parse(v) { if (!v) return null; var p = v.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  var today0 = new Date(); today0.setHours(0, 0, 0, 0);

  var due = document.getElementById("dueForm");
  if (due) due.addEventListener("submit", function (e) {
    e.preventDefault();
    var out = document.getElementById("dueOut");
    var lmp = parse(due.elements.lmp.value), cyc = +due.elements.cycle.value || 28;
    if (!lmp) { out.textContent = "Vui lòng chọn ngày đầu tiên của kỳ kinh cuối."; return; }
    if (lmp > today0) { out.textContent = "Ngày kinh cuối không thể sau hôm nay."; return; }
    var edd = addDays(lmp, 280 + (cyc - 28));
    var ga = Math.floor((today0 - lmp) / 864e5) - (cyc - 28);
    var w = Math.floor(ga / 7), d = ga % 7;
    out.innerHTML = "Ngày dự sinh dự kiến: <b>" + fmt(edd) + "</b>" +
      (ga >= 0 && ga <= 300 ? "<br>Tuổi thai hôm nay: khoảng <b>" + w + " tuần " + d + " ngày</b>" : "") +
      "<br><span class=\"small\">Siêu âm 3 tháng đầu sẽ giúp tính tuổi thai chính xác hơn.</span>";
  });

  var ov = document.getElementById("ovForm");
  if (ov) ov.addEventListener("submit", function (e) {
    e.preventDefault();
    var out = document.getElementById("ovOut");
    var lmp = parse(ov.elements.lmp.value), cyc = +ov.elements.cycle.value || 28;
    if (!lmp) { out.textContent = "Vui lòng chọn ngày đầu tiên của kỳ kinh gần nhất."; return; }
    var next = addDays(lmp, cyc), o = addDays(next, -14);
    out.innerHTML = "Ngày rụng trứng dự kiến: <b>" + fmt(o) + "</b><br>Khoảng dễ thụ thai: <b>" + fmt(addDays(o, -5)) + " – " + fmt(addDays(o, 1)) + "</b><br>Kỳ kinh tiếp theo dự kiến: <b>" + fmt(next) + "</b>" +
      "<br><span class=\"small\">Chỉ ước tính cho chu kỳ đều, không dùng làm biện pháp tránh thai.</span>";
  });

  // Form đặt câu hỏi cho bác sĩ (mục Hỏi đáp). data-mode="sheet": gửi vào Google Apps Script
  // (docs/hoi-dap-google-sheets.md). data-mode="zalo": chép sẵn câu hỏi rồi mở Zalo của bác sĩ.
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  document.querySelectorAll(".qa-form").forEach(function (form) {
    var msg = form.querySelector(".qa-msg"), btn = form.querySelector("button[type=submit]");
    var el = function (n) { return form.elements.namedItem(n); };
    function say(html) { msg.hidden = false; msg.innerHTML = html; }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = el("name").value.trim(), q = el("question").value.trim();
      var phone = el("phone") ? el("phone").value.trim() : "";
      var isPublic = el("public") && el("public").checked;
      if (!name) { say("Vui lòng nhập tên để bác sĩ tiện xưng hô."); el("name").focus(); return; }
      if (el("phone") && phone.replace(/\D/g, "").length < 9) { say("Vui lòng nhập số điện thoại hoặc Zalo để bác sĩ trả lời bạn."); el("phone").focus(); return; }
      if (q.length < 10) { say("Vui lòng viết câu hỏi cụ thể hơn một chút."); el("question").focus(); return; }
      if (el("consent") && !el("consent").checked) { say("Vui lòng đánh dấu đồng ý để bác sĩ lưu thông tin và trả lời bạn."); el("consent").focus(); return; }
      if (el("website") && el("website").value) { say("Đã gửi câu hỏi."); form.reset(); return; } // ô bẫy chống thư rác

      if (form.dataset.mode === "sheet") {
        btn.disabled = true;
        say("Đang gửi...");
        var body = new URLSearchParams({ name: name, phone: phone, question: q, public: isPublic ? "1" : "", page: location.pathname });
        fetch(form.dataset.endpoint, { method: "POST", mode: "no-cors", body: body })
          .then(function () {
            say("<b>Đã gửi câu hỏi.</b> Bác sĩ sẽ trả lời bạn qua số " + esc(phone) + ". Nếu triệu chứng nặng lên, hãy đi khám ngay, không chờ trả lời.");
            form.reset();
          })
          .catch(function () { say("Chưa gửi được, có thể do mạng. Vui lòng thử lại hoặc nhắn Zalo cho bác sĩ."); })
          .finally(function () { btn.disabled = false; });
        return;
      }

      var text = "Chào bác sĩ, em là " + name + ". Em gửi câu hỏi từ website:\n\n" + q +
        (isPublic ? "\n\n(Em đồng ý để bác sĩ đăng câu hỏi lên mục Hỏi đáp, đã bỏ thông tin cá nhân.)" : "");
      var open = '<a class="btn zalo-btn" href="' + esc(form.dataset.zalo) + '" target="_blank" rel="noopener">Mở Zalo của bác sĩ</a>';
      function done(copied) {
        say(copied
          ? "<b>Đã chép sẵn câu hỏi.</b> Bấm nút dưới để mở Zalo của bác sĩ, nhấn giữ ô nhập tin, chọn <b>Dán</b> rồi gửi.<br>" + open
          : "Bạn hãy chép đoạn dưới đây, mở Zalo của bác sĩ, dán vào và gửi.<textarea readonly rows=\"5\">" + esc(text) + "</textarea>" + open);
        var ta = msg.querySelector("textarea");
        if (ta) { ta.focus(); ta.select(); }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      else done(false);
    });
  });

  // Ô tra cứu triệu chứng thai kỳ đầu trang chủ: gõ là hiện gợi ý, lấy từ dữ liệu của công cụ tra cứu
  // (chỉ tải khi bấm vào ô). Chưa có gợi ý thì mở trang công cụ kèm ?q= để tìm tiếp ở đó.
  var sf = document.getElementById("symForm");
  if (sf) {
    var si = sf.querySelector("input"), sbox = document.getElementById("symSug"), sTool = sf.getAttribute("action");
    var sIdx = null, sLoading = false, sRes = [], sAct = -1, sLv = { 1: "Thường gặp", 2: "Nên đi khám", 3: "Cấp cứu" };
    var sNorm = function (s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9+]+/g, " ").trim(); };
    var sFind = function (q) {
      var nq = sNorm(q), out = [];
      if (!nq || !sIdx) return out;
      var toks = nq.split(" ").filter(Boolean);
      sIdx.forEach(function (it) {
        var sc = 0, all = true;
        toks.forEach(function (t) { var a = it.n.indexOf(t) >= 0, b = it.syn.indexOf(t) >= 0; if (!a && !b) { all = false; return; } sc += a ? 3 : 2; });
        if (it.n.indexOf(nq) >= 0) sc += 6; else if (it.syn.indexOf(nq) >= 0) sc += 5;
        if (it.n.indexOf(nq) === 0) sc += 2;
        if (!all) sc = sc / 3;
        if (sc >= 2) out.push({ it: it, sc: sc });
      });
      return out.sort(function (a, b) { return b.sc - a.sc; }).slice(0, 6).map(function (x) { return x.it; });
    };
    var sClose = function () { sbox.hidden = true; si.setAttribute("aria-expanded", "false"); si.removeAttribute("aria-activedescendant"); sAct = -1; };
    var sDraw = function () {
      if (!si.value.trim() || !sIdx) { sClose(); return; }
      sRes = sFind(si.value);
      sbox.innerHTML = (sRes.length
        ? sRes.map(function (t, i) { return '<div role="option" id="symSug-' + i + '" data-i="' + i + '" aria-selected="' + (i === sAct) + '"><span class="dot l' + t.muc + '"></span><span>' + esc(t.ten) + '</span><span class="lvl">' + (sLv[t.muc] || "") + "</span></div>"; }).join("")
        : '<div class="none">Chưa tìm thấy. Thử gõ từ khác, hoặc xem danh sách bên dưới.</div>')
        + '<a class="all" href="' + sTool + '">Xem tất cả triệu chứng theo vùng cơ thể →</a>';
      sbox.hidden = false;
      si.setAttribute("aria-expanded", "true");
      if (sAct >= 0) si.setAttribute("aria-activedescendant", "symSug-" + sAct); else si.removeAttribute("aria-activedescendant");
    };
    var sLoad = function () {
      if (sIdx || sLoading) return;
      sLoading = true;
      fetch(sf.dataset.src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
        sIdx = d.map(function (t) { return { id: t.id, ten: t.ten, muc: t.muc, n: sNorm(t.ten), syn: sNorm((t.khac || []).join(" | ")) }; });
        if (document.activeElement === si) sDraw();
      }).catch(function () { sLoading = false; });
    };
    var sGo = function (t) { location.href = sTool + "#tc-" + t.id; };
    si.addEventListener("focus", function () {
      sLoad(); sDraw();
      // Điện thoại: đẩy ô tìm lên sát thanh menu để bàn phím không che mất gợi ý
      if (window.matchMedia && window.matchMedia("(max-width: 820px)").matches) setTimeout(function () {
        var bar = document.querySelector(".bar"), y = sf.getBoundingClientRect().top + window.pageYOffset - (bar ? bar.offsetHeight : 0) - 10;
        if (Math.abs(window.pageYOffset - y) > 4) window.scrollTo({ top: y, behavior: "smooth" });
      }, 250);
    });
    si.addEventListener("input", function () { sAct = -1; sLoad(); sDraw(); });
    si.addEventListener("keydown", function (e) {
      if (sbox.hidden) return;
      if (e.key === "ArrowDown") { e.preventDefault(); sAct = Math.min(sAct + 1, sRes.length - 1); sDraw(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); sAct = Math.max(sAct - 1, -1); sDraw(); }
      else if (e.key === "Escape") sClose();
    });
    si.addEventListener("blur", function () { setTimeout(sClose, 150); });
    sbox.addEventListener("mousedown", function (e) { e.preventDefault(); });
    sbox.addEventListener("click", function (e) { var o = e.target.closest("[data-i]"); if (o) sGo(sRes[+o.dataset.i]); });
    sf.addEventListener("submit", function (e) {
      if (!si.value.trim()) { e.preventDefault(); location.href = sTool; return; }
      var r = sFind(si.value);
      if (r.length) { e.preventDefault(); sGo(sAct >= 0 && sRes[sAct] ? sRes[sAct] : r[0]); }
    });
  }
})();
