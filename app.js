/*
 * MS51FB9AE Course: Curriculum Review site
 * Offline single-page app: hash router, collapsible nav tree, offline search,
 * theme switch, language switch (EN/VI), syntax highlighting and all
 * analysis/structure views required by training-course-v2.md.
 * Data: assets/data/course-data.js (window.COURSE)
 * Diagrams: assets/diagrams/diagrams.js (window.Diagrams)
 */
(function () {
  "use strict";

  var C = window.COURSE, D = window.Diagrams;
  if (!C || !D) { return; }
  var esc = D.esc;

  /* ------------------------------------------------------------ storage */
  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    del: function (k) { try { window.localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };

  /* ------------------------------------------------------------ language */
  var LANG_KEY = "ms51-course-lang";
  var lang = (function () {
    var s = store.get(LANG_KEY);
    if (s === "en" || s === "vi") return s;
    var nav = (navigator.language || "en").toLowerCase();
    return nav.indexOf("vi") === 0 ? "vi" : "en";
  })();
  function tx(x) { return (x == null) ? "" : (typeof x === "string" ? x : (x[lang] || x.en || "")); }
  function t(en, vi) { return lang === "vi" ? vi : en; }
  function both(x) { return (x == null) ? "" : (typeof x === "string" ? x : (x.en || "") + " " + (x.vi || "")); }

  /* ------------------------------------------------------------ lookups */
  var chIds = Object.keys(C.chapters).sort();
  var partById = {}; C.parts.forEach(function (p) { partById[p.id] = p; });
  var perById = {}; C.peripherals.forEach(function (p) { perById[p.id] = p; });
  var hwById = {}; C.hardware.concat(C.external).forEach(function (h) { hwById[h.id] = h; });
  var pinByName = {}; C.pins.forEach(function (p) { pinByName[p.name] = p; });
  var focusById = {}; C.focus.forEach(function (f) { focusById[f.id] = f; });
  var depth = D.depths(C), maxDepth = 0; chIds.forEach(function (id) { maxDepth = Math.max(maxDepth, depth[id]); });
  var TOOL = { dmm: "DMM", la: "Logic analyzer", osc: "Oscilloscope", fgen: "Signal generator", term: "Serial terminal", prog: "ICP software", psu: "PSU", amm: "µA meter" };
  /* lessons: assets/data/lessons/chNN.js register themselves in window.COURSE_LESSONS */
  var lessonById = {}, lessonIds = [];
  (window.COURSE_LESSONS || []).forEach(function (set) {
    var c = C.chapters[set.ch]; if (!c) return;
    c.lessons = set.lessons;
    set.lessons.forEach(function (l) { l.ch = set.ch; lessonById[l.id] = l; });
  });
  Object.keys(C.chapters).sort().forEach(function (id) { (C.chapters[id].lessons || []).forEach(function (l) { lessonIds.push(l.id); }); });
  function ch(id) { return C.chapters[id]; }
  function chLink(id, withTitle) {
    var c = ch(id);
    return '<a href="#/chapter/' + id + '">Ch ' + c.num + (withTitle ? " · " + esc(tx(c.title)) : "") + "</a>";
  }
  function partLabel(p) { return "Part " + p.num + " · " + tx(p.title); }
  function pinId(name) { return "pin-" + name.replace(".", "_"); }
  function sortedOrder(list) { return list.slice().sort(); }

  /* ------------------------------------------------------------ html helpers */
  function table(head, rows, cls) {
    return '<div class="table-wrap"><table' + (cls ? ' class="' + cls + '"' : "") + "><thead><tr>" +
      head.map(function (h) { return '<th scope="col">' + h + "</th>"; }).join("") +
      "</tr></thead><tbody>" + rows.map(function (r) {
        return "<tr" + (r.attrs || "") + ">" + (r.cells || r).map(function (c, i) {
          return i === 0 && !(r.noRowHead) ? '<th scope="row">' + c + "</th>" : "<td>" + c + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }
  function badge(text, kind) { return '<span class="badge badge-' + (kind || "neutral") + '">' + text + "</span>"; }
  function SEV(k) { return { high: [t("High", "Cao"), "bad"], med: [t("Medium", "Trung bình"), "warn"], low: [t("Low", "Thấp"), "neutral"] }[k]; }
  function GST(k) { return { review: [t("Needs review", "Cần duyệt"), "warn"], verify: [t("Needs verification", "Cần xác minh"), "info"], info: [t("Note", "Ghi chú"), "neutral"] }[k]; }
  function CST(k) { return { full: [t("Full on KIT", "Đầy đủ trên KIT"), "ok"], part: [t("Partial", "Một phần"), "warn"], ext: [t("Needs external HW", "Cần phần cứng ngoài"), "info"], out: [t("Out of KIT scope", "Ngoài phạm vi KIT"), "bad"] }[k]; }
  var CST_KEYS = ["full", "part", "ext", "out"];
  function callout(kind, title, body) {
    return '<div class="callout ' + (kind || "") + '" role="note"><span class="callout-title">' + title + "</span>" + body + "</div>";
  }
  function figure(svg, caption, scroll) {
    return '<figure class="diagram"><div class="' + (scroll ? "diagram-scroll" : "") + '">' + svg + "</div>" +
      (caption ? "<figcaption>" + caption + "</figcaption>" : "") + "</figure>";
  }
  function code(lng, label, src) {
    return '<div class="code-block"><div class="code-head"><span class="lang">' + esc(label) + '</span>' +
      '<button type="button" class="copy-btn" data-copy>' + t("Copy", "Sao chép") + "</button></div>" +
      '<pre class="code"><code data-lang="' + lng + '">' + esc(src) + "</code></pre></div>";
  }
  function ul(list) { return "<ul>" + list.map(function (x) { return "<li>" + esc(tx(x)) + "</li>"; }).join("") + "</ul>"; }
  function chHead() { return chIds.map(function (id) { return '<a href="#/chapter/' + id + '" title="' + esc(tx(ch(id).title)) + '">' + ch(id).num + "</a>"; }); }

  /* ------------------------------------------------------------ syntax highlight */
  var HL = {
    c: [
      ["tk-com", /\/\*[\s\S]*?\*\/|\/\/[^\n]*/y],
      ["tk-str", /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/y],
      ["tk-pre", /#[ \t]*[a-z]+[^\n]*/y],
      ["tk-num", /\b(?:0[xX][0-9a-fA-F]+|0[bB][01]+|\d+)[uUlL]*\b/y],
      ["tk-kw", /\b(?:if|else|while|for|do|return|switch|case|break|continue|static|volatile|const|sizeof|typedef|struct|enum|union|default|extern|inline|__interrupt|__using|__sfr|__sfr16|__sbit|__bit|__at|__data|__near|__idata|__pdata|__xdata|__far|__code|__critical|__reentrant|__naked)\b/y],
      ["tk-type", /\b(?:void|char|int|long|short|unsigned|signed|bool|float|u?int(?:8|16|32)_t)\b/y],
      ["tk-reg", /\b[A-Z][A-Z0-9_]+\b/y]
    ],
    asm: [
      ["tk-com", /;[^\n]*/y],
      ["tk-pre", /^[ \t]*[A-Za-z_][\w]*:/my],
      ["tk-kw", /\b(?:MOVX|MOVC|MOV|ANL|ORL|XRL|SETB|CLR|CPL|JNB|JBC|JB|SJMP|LJMP|AJMP|ACALL|LCALL|RETI|RET|NOP|INC|DEC|ADDC|ADD|SUBB|MUL|DIV|PUSH|POP|DJNZ|CJNE|JNZ|JZ|JNC|JC|XCH|SWAP|RLC|RRC|RL|RR|DA)\b/iy],
      ["tk-num", /#?\b(?:0[0-9A-Fa-f]*[hH]|[0-9][0-9A-Fa-f]*[hH]|\d+)\b/y],
      ["tk-reg", /@?\b(?:A|B|C|R[0-7]|DPTR|[A-Z][A-Z0-9_]+)\b/y]
    ],
    log: [
      ["tk-ts", /^\[[^\]\n]*\]/my],
      ["tk-err", /\b(?:ERROR|ERR|FAIL|FAILED|NACK|TIMEOUT|WARN)\b/y],
      ["tk-ok", /\b(?:OK|PASS|PASSED|ACK|DONE)\b/y],
      ["tk-num", /\b(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?)\b/y],
      ["tk-type", /\b[a-z_]+(?==)/y],
      ["tk-str", /<[^>\n]+>/y]
    ],
    pseudo: [
      ["tk-com", /\/\/[^\n]*|#[^\n]*/y],
      ["tk-str", /"(?:\\.|[^"\\\n])*"/y],
      ["tk-kw", /\b(?:IF|THEN|ELSE|ELIF|END|WHILE|FOR|EACH|IN|DO|STATE|ON|GOTO|WAIT|RETURN|REPEAT|UNTIL|AND|OR|NOT|ENTRY|EXIT|EVENT|EMIT|LESSON|SECTION)\b/y],
      ["tk-num", /\b\d+(?:\.\d+)?\s?(?:ms|us|µs|s|Hz|kHz|MHz)?\b/y],
      ["tk-reg", /\b[A-Z][A-Z0-9_]{2,}\b/y]
    ]
  };
  function highlight(src, lng) {
    var rules = HL[lng]; if (!rules) return esc(src);
    var out = "", i = 0, n = src.length, plain = "";
    while (i < n) {
      var hit = null;
      for (var r = 0; r < rules.length; r++) {
        var re = rules[r][1]; re.lastIndex = i;
        var m = re.exec(src);
        if (m && m.index === i && m[0].length) { hit = [rules[r][0], m[0]]; break; }
      }
      if (hit) {
        if (plain) { out += esc(plain); plain = ""; }
        out += '<span class="' + hit[0] + '">' + esc(hit[1]) + "</span>";
        i += hit[1].length;
      } else {
        // consume a whole identifier at once so rules don't match mid-word
        var w = /[A-Za-z0-9_]+/y; w.lastIndex = i; var wm = w.exec(src);
        var take = (wm && wm.index === i) ? wm[0] : src[i];
        plain += take; i += take.length;
      }
    }
    if (plain) out += esc(plain);
    return out;
  }
  function highlightAll(root) {
    root.querySelectorAll("code[data-lang]").forEach(function (el) {
      el.innerHTML = highlight(el.textContent, el.getAttribute("data-lang"));
    });
    root.querySelectorAll("[data-copy]").forEach(function (b) {
      b.addEventListener("click", function () {
        var txt = b.closest(".code-block").querySelector("code").textContent;
        var done = function () { b.textContent = t("Copied", "Đã chép"); setTimeout(function () { b.textContent = t("Copy", "Sao chép"); }, 1400); };
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt); done(); });
        } else { fallbackCopy(txt); done(); }
      });
    });
  }
  function fallbackCopy(s) {
    var ta = document.createElement("textarea"); ta.value = s; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }

  /* ============================================================ PAGES */
  var PAGES = {};
  function page(route, def) { PAGES[route] = def; }

  /* ---------------- home */
  page("home", {
    title: function () { return t("Overview", "Tổng quan"); },
    render: function () {
      var nGap = C.gaps.filter(function (g) { return g.status !== "info"; }).length;
      var parts = C.parts.map(function (p) {
        return '<a class="card" href="#/part/' + p.id + '"><h3>' + esc(partLabel(p)) + "</h3><p>" + esc(tx(p.summary)) + '</p><div class="card-foot">' +
          p.chapters.map(function (id) { return "Ch " + ch(id).num; }).join(" · ") + "</div></a>";
      }).join("");
      return '<p class="eyebrow">' + esc(tx(C.meta.phase)) + " · v" + esc(C.meta.version) + "</p>" +
        "<h1>" + esc(C.meta.title) + "</h1>" +
        '<p class="lead">' + esc(tx(C.meta.subtitle)) + ". " + esc(tx(C.meta.note)) + "</p>" +
        '<div class="stat-row">' +
        '<div class="stat"><div class="v">' + C.parts.length + '</div><div class="k">Part</div></div>' +
        '<div class="stat"><div class="v">' + chIds.length + '</div><div class="k">Chapter</div></div>' +
        '<div class="stat"><div class="v">' + C.peripherals.length + '</div><div class="k">' + t("Peripheral blocks", "Khối ngoại vi") + "</div></div>" +
        '<div class="stat"><div class="v">' + fmtW(sumW(chIds)) + " / " + fmtW(sumW(chIds) / 2) + '</div><div class="k">' + t("Weeks: standard / sprint", "Tuần: chuẩn / nước rút") + "</div></div>" +
        '<div class="stat"><div class="v">' + fmtW(sumW(chIds) * HPW) + " h" + '</div><div class="k">' + t("Study hours (15 h/wk std, 30 h/wk sprint)", "Giờ học (chuẩn 15 h/tuần, nước rút 30 h/tuần)") + "</div></div>" +
        '<div class="stat"><div class="v">' + nGap + '</div><div class="k">' + t("Items to review/verify", "Mục cần duyệt/xác minh") + "</div></div>" +
        "</div>" +
        callout("warn", t("Structure approved, Part I–IV lessons in review", "Cấu trúc đã duyệt, lesson Part I–IV đang review"),
          t("<p>The Part → Chapter structure is approved. Lessons for <strong>Part I (Ch 01–04)</strong>, <strong>Part II (Ch 05–08)</strong>, <strong>Part III (Ch 09–11)</strong> and <strong>Part IV (Ch 12–16)</strong> are generated as drafts for review. Parts V–VIII are <strong>not</strong> generated yet; they follow one Part at a time after each review.</p>",
            "<p>Cấu trúc Part → Chapter đã được duyệt. Lesson của <strong>Part I (Ch 01–04)</strong>, <strong>Part II (Ch 05–08)</strong>, <strong>Part III (Ch 09–11)</strong> và <strong>Part IV (Ch 12–16)</strong> đã được sinh ở dạng bản nháp để review. Part V–VIII <strong>chưa</strong> được sinh; sẽ làm lần lượt từng Part sau mỗi lần duyệt.</p>")) +
        '<h2 id="architecture">' + t("Course architecture", "Kiến trúc khóa học") + "</h2>" +
        figure(D.layers(C), t("Skill layers: each Part builds on the Parts below it.", "Các tầng kỹ năng: mỗi Part dựa trên các Part bên dưới."), true) +
        '<h2 id="structure">' + t("Course structure", "Cấu trúc khóa học") + '</h2><div class="card-grid">' + parts + "</div>" +
        '<h2 id="review">' + t("How to review this version", "Cách review bản này") + "</h2><ol>" +
        t('<li>Read the <a href="#/analysis/gaps">Gap Analysis</a> and answer the <em>Needs review</em> items. They are design decisions that affect the whole course.</li>' +
          '<li>Check the <a href="#/analysis/pins">Pin &amp; Conflict Audit</a> against the real KIT, especially the ⚠ <em>Needs verification</em> items: VDD, jumper C29, ICPCK, Header C4.</li>' +
          '<li>Review the chapter order in the <a href="#/view/deps">Dependency Graph</a> and <a href="#/view/progression">Learning Progression</a>.</li>' +
          '<li>Check coverage in <a href="#/view/ms51">MS51 Capability Coverage</a>: which capabilities need extra hardware or a new chapter.</li>' +
          '<li>Confirm the 14-section <a href="#/ref/template">Lesson Template</a> before lessons are generated.</li>',
          '<li>Đọc <a href="#/analysis/gaps">Gap Analysis</a> và trả lời các mục <em>Cần duyệt</em>. Đây là các quyết định thiết kế ảnh hưởng tới toàn khóa.</li>' +
          '<li>Kiểm tra <a href="#/analysis/pins">Pin &amp; Conflict Audit</a> với KIT thật, nhất là các mục ⚠ <em>Cần xác minh</em>: VDD, jumper C29, ICPCK, Header C4.</li>' +
          '<li>Duyệt thứ tự chương trong <a href="#/view/deps">Dependency Graph</a> và <a href="#/view/progression">Learning Progression</a>.</li>' +
          '<li>Kiểm tra độ phủ trong <a href="#/view/ms51">MS51 Capability Coverage</a>: năng lực nào cần thêm phần cứng hoặc chương mới.</li>' +
          '<li>Xác nhận <a href="#/ref/template">Lesson Template</a> 14 mục trước khi sinh lesson.</li>') + "</ol>" +
        '<h2 id="keys">' + t("Quick navigation", "Điều hướng nhanh") + "</h2><ul>" +
        t("<li><kbd>/</kbd> or <kbd>Ctrl</kbd>+<kbd>K</kbd>: search; <kbd>↑</kbd><kbd>↓</kbd> select, <kbd>Enter</kbd> open, <kbd>Esc</kbd> close.</li>" +
          "<li>In the navigation tree: <kbd>↑</kbd><kbd>↓</kbd> move, <kbd>→</kbd> expand, <kbd>←</kbd> collapse.</li>" +
          "<li>The theme button cycles Auto (follows the OS) → Light → Dark. The EN/VI button switches language.</li>",
          "<li><kbd>/</kbd> hoặc <kbd>Ctrl</kbd>+<kbd>K</kbd>: tìm kiếm; <kbd>↑</kbd><kbd>↓</kbd> chọn, <kbd>Enter</kbd> mở, <kbd>Esc</kbd> đóng.</li>" +
          "<li>Trong mục lục: <kbd>↑</kbd><kbd>↓</kbd> di chuyển, <kbd>→</kbd> mở nhánh, <kbd>←</kbd> thu nhánh.</li>" +
          "<li>Nút giao diện chuyển lần lượt Tự động (theo hệ điều hành) → Sáng → Tối. Nút EN/VI đổi ngôn ngữ.</li>") + "</ul>";
    },
    ctx: function () {
      return ctxBlock(t("Status", "Trạng thái"), "<ul><li>" + t("Phase", "Giai đoạn") + ": " + esc(tx(C.meta.phase)) + "</li><li>" + t("Date", "Ngày") + ": " + esc(C.meta.date) + "</li><li>Lesson: " + t("not generated", "chưa sinh") + "</li></ul>") +
        ctxBlock(t("Sources (priority)", "Nguồn (ưu tiên)"), "<ol><li>Hardware Manifest</li><li>Datasheet Rev 1.03 / TRM Rev 1.05</li><li>Schematic (" + t("verification", "kiểm chứng") + ")</li></ol>") +
        ctxBlock(t("Training focus", "Trọng tâm đào tạo"), '<div class="chips">' + C.focus.map(function (f) { return badge(esc(tx(f.name)), "neutral"); }).join("") + "</div>");
    }
  });

  /* ---------------- part */
  function renderPart(pid) {
    var p = partById[pid]; if (!p) return null;
    var list = '<ul class="chapter-list">' + p.chapters.map(function (id) {
      var c = ch(id);
      return '<li><a href="#/chapter/' + id + '"><span class="cl-num">' + c.num + '</span><span><span class="cl-title">' + esc(tx(c.title)) + '</span><span class="cl-scope">' + esc(tx(c.scope)) + '</span></span><span class="cl-h">S' + (depth[id] + 1) + "</span></a></li>";
    }).join("") + "</ul>";
    var pers = {}, foc = {};
    p.chapters.forEach(function (id) {
      Object.keys(ch(id).per).forEach(function (k) { if (ch(id).per[k] === "P") pers[k] = 1; });
      ch(id).focus.forEach(function (f) { foc[f] = (foc[f] || 0) + 1; });
    });
    var idx = C.parts.indexOf(p);
    return {
      title: partLabel(p),
      crumbs: [["#/view/tree", t("Curriculum", "Chương trình học")]],
      html: '<p class="eyebrow">Part ' + p.num + "</p><h1>" + esc(tx(p.title)) + '</h1><p class="lead">' + esc(tx(p.summary)) + "</p>" +
        '<div class="page-meta">' + badge(p.chapters.length + " chapter", "info") + badge(t("Standard: ", "Chuẩn: ") + fmtW(sumW(p.chapters)) + t(" wk", " tuần"), "neutral") + badge(t("Sprint: ", "Nước rút: ") + fmtW(sumW(p.chapters) / 2) + t(" wk", " tuần"), "neutral") + badge(fmtW(sumW(p.chapters) * HPW) + " h", "neutral") + "</div>" +
        '<h2 id="chapters">' + t("Chapters", "Các chương") + "</h2>" + list +
        '<h2 id="peripherals">' + t("Peripherals taught as primary in this Part", "Ngoại vi được dạy chính trong Part") + "</h2><p>" +
        (Object.keys(pers).map(function (k) { return badge(esc(perById[k].name), "info"); }).join(" ") || t("This Part reuses peripherals already taught; it introduces no new primary peripheral.", "Part này dùng lại ngoại vi đã học, không dạy chính ngoại vi mới.")) + "</p>" +
        '<h2 id="focus">' + t("Training focus", "Trọng tâm đào tạo") + "</h2><p>" +
        Object.keys(foc).map(function (f) { return badge(esc(tx(focusById[f].name)) + " × " + foc[f], "neutral"); }).join(" ") + "</p>" +
        pager(idx > 0 ? ["#/part/" + C.parts[idx - 1].id, partLabel(C.parts[idx - 1])] : null,
          idx < C.parts.length - 1 ? ["#/part/" + C.parts[idx + 1].id, partLabel(C.parts[idx + 1])] : null),
      ctx: ctxBlock(t("Chapters", "Các chương"), "<ul>" + p.chapters.map(function (id) { return "<li>" + chLink(id, true) + "</li>"; }).join("") + "</ul>")
    };
  }

  /* ---------------- chapter */
  function renderChapter(id) {
    var c = ch(id); if (!c) return null;
    var p = partById[c.part], i = chIds.indexOf(id);
    var pins = (C.pinPlan[id] || []).map(function (n) {
      var pn = pinByName[n];
      var cf = C.conflicts.filter(function (x) { return x.pins.indexOf(n) >= 0; });
      return [
        '<a href="#/analysis/pins/' + pinId(n) + '"><code>' + n + "</code></a>",
        String(pn.pin),
        esc(pn.board),
        pn.af.map(function (a) { return "<code>" + esc(a) + "</code>"; }).join(" ") || "—",
        cf.length ? cf.map(function (x) { return '<a href="#/analysis/pins/' + x.id + '">' + badge(esc(x.id), SEV(x.sev)[1]) + "</a> " + esc(tx(x.title)); }).join("<br>") : badge(t("none", "không"), "ok")
      ];
    });
    var perRows = Object.keys(c.per).map(function (k) {
      var lv = c.per[k];
      return ['<span class="cell cell-' + lv + '">' + lv + "</span> " + esc(perById[k].name), esc(tx(C.levels[lv].label)), esc(perById[k].ds), esc(perById[k].trm)];
    });
    var refs = c.refs.map(function (r) {
      return [r.d, esc(r.s), esc(r.p), c.lessons ? t("See the Datasheet Scope of each lesson", "Xem mục Phạm vi datasheet của từng lesson") : t("Fixed when lessons are written", "Chốt khi soạn lesson")];
    });
    var dn = chIds.filter(function (o) { return ch(o).prereq.indexOf(id) >= 0 || (ch(o).soft || []).indexOf(id) >= 0; });
    var html =
      '<p class="eyebrow">' + esc(partLabel(p)) + "</p>" +
      "<h1>" + t("Chapter ", "Chương ") + c.num + ": " + esc(tx(c.title)) + "</h1>" +
      '<p class="lead">' + esc(tx(c.scope)) + "</p>" +
      '<div class="page-meta">' + badge("Stage S" + (depth[id] + 1), "neutral") + badge(t("Standard: ", "Chuẩn: ") + fmtW(c.w) + t(" wk", " tuần") + " · " + t("Sprint: ", "Nước rút: ") + fmtW(c.w / 2) + t(" wk", " tuần"), "neutral") + badge(fmtW(c.w * HPW) + " h", "neutral") +
      c.focus.map(function (f) { return badge(esc(tx(focusById[f].name)), "info"); }).join("") + (c.lessons ? badge(c.lessons.length + " lesson", "ok") : badge("Lesson: " + t("not generated", "chưa sinh"), "warn")) + "</div>" +
      '<h2 id="objectives">' + t("Chapter objectives", "Mục tiêu chương") + "</h2>" + ul(c.objectives) +
      '<h2 id="prerequisites">' + t("Prerequisites", "Tiên quyết") + "</h2>" +
      (c.prereq.length ? "<p>" + t("Required", "Bắt buộc") + ": " + c.prereq.map(function (x) { return chLink(x, true); }).join(", ") + "</p>" : "<p>" + t("None. This is the start of the course.", "Không có. Đây là điểm bắt đầu khóa học.") + "</p>") +
      (c.soft.length ? "<p>" + t("Recommended", "Khuyến nghị") + ": " + c.soft.map(function (x) { return chLink(x, true); }).join(", ") + "</p>" : "") +
      (dn.length ? "<p>" + t("Needed by", "Là tiên quyết của") + ": " + dn.map(function (x) { return chLink(x); }).join(", ") + "</p>" : "") +
      '<details class="disclosure"><summary>' + t("Show this chapter in the dependency graph", "Xem vị trí chương trong đồ thị phụ thuộc") + '</summary><div class="disclosure-body">' +
      figure(D.depGraph(C, { focus: id }), t("Prerequisites and dependants of this chapter are highlighted.", "Các chương tiên quyết và các chương phụ thuộc chương này được làm nổi bật."), true) + "</div></details>" +
      '<h2 id="peripherals">' + t("Peripherals & level", "Ngoại vi & mức độ") + "</h2>" +
      (perRows.length ? table([t("Peripheral", "Ngoại vi"), t("Level", "Mức độ"), "Datasheet", "TRM"], perRows) : "<p>" + t("No MCU peripheral is taught in this chapter.", "Chương này không dạy ngoại vi MCU nào.") + "</p>") +
      '<h2 id="pins">' + t("Proposed pin allocation", "Phân bổ pin dự kiến") + "</h2>" +
      (pins.length ? "<p>" + t("A resource-planning proposal. The final pins are fixed when the lessons are written.", "Đây là đề xuất để lập kế hoạch tài nguyên. Pin chính thức sẽ chốt khi soạn lesson.") + "</p>" +
        table(["Pin", "TSSOP", t("KIT connection", "Kết nối trên KIT"), t("Alternate functions", "Chức năng thay thế"), t("Conflicts", "Xung đột")], pins) : "<p>" + t("No pins: document-only chapter.", "Không dùng pin: chương chỉ làm việc với tài liệu.") + "</p>") +
      (c.risks.length ? '<h2 id="constraints">' + t("Hardware constraints", "Ràng buộc phần cứng") + "</h2>" + callout("warn", t("Notes for lesson authors", "Lưu ý cho người soạn lesson"), ul(c.risks)) : "") +
      '<h2 id="sources">' + t("Datasheet scope", "Phạm vi datasheet") + "</h2>" +
      "<p>" + t("Printed page numbers from each PDF's table of contents, spot-checked against page footers. Registers and bits are listed per lesson.", "Số trang in lấy từ mục lục của từng PDF và đã đối chiếu footer. Register và bit sẽ được ghi theo từng lesson.") + "</p>" +
      table([t("Source", "Nguồn"), t("Section", "Mục"), t("Page", "Trang"), t("Registers/bits", "Register/bit")], refs) +
      '<h2 id="lessons">Lesson</h2>' +
      (c.lessons ? '<ol class="chapter-list">' + c.lessons.map(function (l) {
        return '<li><a href="#/lesson/' + l.id + '"><span class="cl-num">' + l.num + '</span><span><span class="cl-title">' + esc(tx(l.title)) + '</span><span class="cl-scope">' + esc(lessonSummary(l)) + '</span></span><span class="cl-h">' + fmtW(l.h) + " h</span></a></li>";
      }).join("") + "</ol>" + "<p class=\"muted\">" + t("Each lesson follows the 14-section ", "Mỗi lesson theo ") + '<a href="#/ref/template">Lesson Template</a>' + t(".", " 14 mục.") + "</p>" :
      callout("", t("Not generated yet", "Chưa sinh"), t('<p>Lessons for this chapter will be generated in a later Part. Each lesson follows the 14-section <a href="#/ref/template">Lesson Template</a>.</p>',
        '<p>Lesson của chương này sẽ được sinh ở đợt sau (theo từng Part). Mỗi lesson theo <a href="#/ref/template">Lesson Template</a> 14 mục.</p>'))) +
      pager(i > 0 ? ["#/chapter/" + chIds[i - 1], "Ch " + ch(chIds[i - 1]).num + " · " + tx(ch(chIds[i - 1]).title)] : null,
        i < chIds.length - 1 ? ["#/chapter/" + chIds[i + 1], "Ch " + ch(chIds[i + 1]).num + " · " + tx(ch(chIds[i + 1]).title)] : null);

    var hwList = c.hw.map(function (h) { return "<li>" + esc(tx(hwById[h].name)) + "</li>"; }).join("");
    var extList = c.ext.filter(function (h) { return hwById[h].kind === "hw"; }).map(function (h) { return "<li>" + esc(tx(hwById[h].name)) + "</li>"; }).join("");
    var ctx =
      ctxBlock(t("Objectives", "Mục tiêu"), ul(c.objectives)) +
      ctxBlock(t("Hardware used (KIT)", "Phần cứng trên KIT"), hwList ? "<ul>" + hwList + "</ul>" : "<p>—</p>") +
      ctxBlock(t("External hardware", "Phần cứng ngoài"), extList ? "<ul>" + extList + "</ul>" : "<p>" + t("None.", "Không cần.") + "</p>") +
      ctxBlock(t("Peripherals", "Ngoại vi"), Object.keys(c.per).length ? '<div class="chips">' + Object.keys(c.per).map(function (k) { return '<span class="badge badge-' + (c.per[k] === "P" ? "info" : "neutral") + '">' + esc(perById[k].name.split(" (")[0]) + " · " + c.per[k] + "</span>"; }).join("") + "</div>" : "<p>—</p>") +
      ctxBlock(t("Measurement tools", "Dụng cụ đo"), c.tools.length ? '<div class="chips">' + c.tools.map(function (x) { return badge(esc(TOOL[x] || x), "info"); }).join("") + "</div>" : "<p>—</p>") +
      ctxBlock(t("Datasheet chapters", "Chương datasheet"), '<ul class="ref-list">' + c.refs.map(function (r) { return '<li><span class="doc">' + r.d + "</span>§" + esc(r.s) + ' <span class="pg">p' + esc(r.p) + "</span></li>"; }).join("") + "</ul>") +
      ctxBlock(t("Keywords", "Từ khóa"), '<div class="chips">' + c.kw.map(function (k) { return badge(esc(k), "neutral"); }).join("") + "</div>");
    return { title: "Ch " + c.num + " · " + tx(c.title), crumbs: [["#/part/" + p.id, partLabel(p)]], html: html, ctx: ctx, noToc: true };
  }

  /* ------------------------------------------------------------ lessons */
  var LVL = { b: ["Basic", "Cơ bản", "neutral"], c: ["Core", "Cốt lõi", "info"], x: ["Extended", "Mở rộng", "warn"] };
  function lessonLink(id, withTitle) {
    var l = lessonById[id];
    return '<a href="#/lesson/' + id + '">Lesson ' + l.num + (withTitle ? " · " + esc(tx(l.title)) : "") + "</a>";
  }
  function refLink(id) { return lessonById[id] ? lessonLink(id, true) : (C.chapters[id] ? chLink(id, true) : esc(id)); }
  function inline(x) { return tx(x); } /* lesson text is trusted authored HTML */
  function blocks(list) { return (list || []).map(block).join(""); }
  function block(b) {
    if (typeof b === "string") return "<p>" + b + "</p>";
    switch (b.t) {
      case "p": return "<p>" + inline(b.v) + "</p>";
      case "h": return "<h3>" + inline(b.v) + "</h3>";
      case "ul": return "<ul>" + b.v.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + "</ul>";
      case "ol": return "<ol>" + b.v.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + "</ol>";
      case "note": return callout(b.kind, inline(b.title), Array.isArray(b.v) ? blocks(b.v) : "<p>" + inline(b.v) + "</p>");
      case "code": return code(b.lang, tx(b.label), tx(b.v));
      case "table": return table(b.head.map(inline), b.rows.map(function (r) { return r.map(inline); }), b.cls);
      case "fig": return figure(D[b.name](b.arg), inline(b.caption), true);
      case "task": return taskCard(b.v);
    }
    return "";
  }
  var taskNo = 0;
  function taskCard(o) {
    taskNo++;
    return '<section class="task" aria-label="' + t("Measurement task ", "Bài đo ") + taskNo + '">' +
      '<div class="task-head"><span class="task-num">' + t("Task ", "Bài đo ") + taskNo + "</span><strong>" + inline(o.title) + "</strong>" +
      (o.tools || []).map(function (x) { return badge(esc(TOOL[x] || x), "info"); }).join("") + "</div><dl>" +
      (o.setup ? "<dt>" + t("Setup", "Chuẩn bị") + "</dt><dd>" + inline(o.setup) + "</dd>" : "") +
      (o.steps ? "<dt>" + t("Steps", "Các bước") + "</dt><dd><ol>" + o.steps.map(function (s) { return "<li>" + inline(s) + "</li>"; }).join("") + "</ol></dd>" : "") +
      (o.expect ? "<dt>" + t("Expected", "Kết quả mong đợi") + "</dt><dd>" + inline(o.expect) + "</dd>" : "") +
      (o.record ? "<dt>" + t("Record", "Ghi lại") + "</dt><dd>" + inline(o.record) + "</dd>" : "") +
      "</dl></section>";
  }
  function renderLesson(id) {
    var l = lessonById[id]; if (!l) return null;
    var c = ch(l.ch), p = partById[c.part], gi = lessonIds.indexOf(id);
    var none = "<p class=\"muted\">" + t("Not needed in this lesson.", "Lesson này không cần mục này.") + "</p>";
    taskNo = 0;
    var S = {};
    S.overview = blocks(l.overview);
    S.objectives = "<ol>" + l.objectives.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + "</ol>";
    S.prereq = ((l.prereq && l.prereq.req && l.prereq.req.length) ? "<ul>" + l.prereq.req.map(function (r) { return "<li>" + refLink(r) + "</li>"; }).join("") + "</ul>" : "<p>" + t("None. This lesson is a starting point.", "Không có. Đây là điểm bắt đầu.") + "</p>") + blocks(l.prereq && l.prereq.note);
    S.dsscope = (l.scope && l.scope.length) ? table([t("Source", "Nguồn"), t("Section", "Mục"), t("Page", "Trang"), t("What to look up", "Cần tra gì")], l.scope.map(function (r) {
      return [r.d + (r.d === "DS" ? " Rev 1.03" : r.d === "TRM" ? " Rev 1.05" : ""), esc(r.s), esc(r.p || "—"), inline(r.what)];
    })) : none;
    var hwRows = (l.hw || []).map(function (h) { var x = hwById[h]; return ["<strong>" + esc(tx(x.name)) + "</strong>", "<code>" + esc(x.conn) + "</code>"]; });
    S.hw = (hwRows.length ? table([t("KIT resource", "Tài nguyên KIT"), t("Connection", "Kết nối")], hwRows) : "") +
      ((l.pins && l.pins.length) ? "<p>" + t("Pins", "Pin") + ": " + l.pins.map(function (n) { return '<a href="#/analysis/pins/' + pinId(n) + '"><code>' + n + "</code></a>"; }).join(", ") + "</p>" : "") +
      blocks(l.hwNote);
    if (!S.hw) S.hw = none;
    var extRows = (l.ext || []).map(function (h) {
      var x = hwById[h];
      return ["<strong>" + esc(tx(x.name)) + "</strong>", x.avail === false ? badge(t("Not available", "Không có"), "bad") : badge(t("Available", "Có sẵn"), "ok"), inline(x.note)];
    });
    S.ext = (extRows.length ? table([t("Item", "Thiết bị"), t("Status", "Trạng thái"), t("Note", "Ghi chú")], extRows) : "") + blocks(l.extNote);
    if (!S.ext) S.ext = none;
    S.theory = blocks(l.theory) || none;
    S.fw = blocks(l.fw) || none;
    S.elec = blocks(l.elec) || none;
    S.meas = blocks(l.meas) || none;
    S.fail = blocks(l.fail) || none;
    S.ts = (l.ts && l.ts.length) ? table([t("Symptom", "Triệu chứng"), t("Check", "Kiểm tra"), t("Likely cause", "Nguyên nhân có thể")], l.ts.map(function (r) { return r.map(inline); })) : none;
    S.refl = (l.refl && l.refl.length) ? "<ol>" + l.refl.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + "</ol>" : none;
    S.exer = (l.exer && l.exer.length) ? '<ol class="exer-list">' + l.exer.map(function (e) {
      var v = LVL[e.lvl]; return "<li>" + badge(t(v[0], v[1]), v[2]) + " " + inline(e.v) + "</li>";
    }).join("") + "</ol>" + "<p class=\"muted\">" + t("Extended exercises are optional in the sprint track.", "Bài tập mở rộng là tùy chọn ở lộ trình nước rút.") + "</p>" : none;

    var html = '<p class="eyebrow">' + esc(partLabel(p)) + " · Ch " + c.num + "</p>" +
      "<h1>Lesson " + l.num + ": " + esc(tx(l.title)) + "</h1>" +
      '<div class="page-meta">' + badge(fmtW(l.h) + " h", "neutral") + badge(t("Draft for review", "Bản nháp chờ duyệt"), "warn") +
      (l.tools || []).map(function (x) { return badge(esc(TOOL[x] || x), "info"); }).join("") + "</div>" +
      C.lessonTemplate.map(function (s, i) {
        return '<h2 id="' + s.id + '" class="lesson-sec" data-num="' + (i + 1) + '">' + esc(tx(s.name)) + "</h2>" + S[s.id];
      }).join("") +
      pager(gi > 0 ? ["#/lesson/" + lessonIds[gi - 1], "Lesson " + lessonById[lessonIds[gi - 1]].num + " · " + tx(lessonById[lessonIds[gi - 1]].title)] : ["#/chapter/" + l.ch, "Ch " + c.num + " · " + tx(c.title)],
        gi < lessonIds.length - 1 ? ["#/lesson/" + lessonIds[gi + 1], "Lesson " + lessonById[lessonIds[gi + 1]].num + " · " + tx(lessonById[lessonIds[gi + 1]].title)] : ["#/chapter/" + l.ch, "Ch " + c.num + " · " + tx(c.title)]);

    var hwList = (l.hw || []).map(function (h) { return "<li>" + esc(tx(hwById[h].name)) + "</li>"; }).join("");
    var ctx =
      ctxBlock(t("Lesson objectives", "Mục tiêu lesson"), "<ul>" + l.objectives.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + "</ul>") +
      ctxBlock(t("Hardware used", "Phần cứng sử dụng"), hwList ? "<ul>" + hwList + "</ul>" : "<p>—</p>") +
      ctxBlock(t("Peripherals", "Ngoại vi"), (l.per && l.per.length) ? '<div class="chips">' + l.per.map(function (k) { return badge(esc(perById[k].name.split(" (")[0]), "neutral"); }).join("") + "</div>" : "<p>—</p>") +
      ctxBlock(t("Measurement tools", "Dụng cụ đo"), (l.tools && l.tools.length) ? '<div class="chips">' + l.tools.map(function (x) { return badge(esc(TOOL[x] || x), "info"); }).join("") + "</div>" : "<p>—</p>") +
      ctxBlock(t("Datasheet chapters", "Chương datasheet"), (l.scope && l.scope.length) ? '<ul class="ref-list">' + l.scope.map(function (r) { return '<li><span class="doc">' + r.d + "</span>" + (/^[0-9]/.test(r.s) ? "§" : "") + esc(r.s) + (r.p ? ' <span class="pg">p' + esc(r.p) + "</span>" : "") + "</li>"; }).join("") + "</ul>" : "<p>—</p>") +
      ctxBlock(t("Keywords", "Từ khóa"), '<div class="chips">' + (l.kw || []).map(function (k) { return badge(esc(k), "neutral"); }).join("") + "</div>");
    return { title: "Lesson " + l.num + " · " + tx(l.title), crumbs: [["#/part/" + p.id, partLabel(p)], ["#/chapter/" + l.ch, "Ch " + c.num]], html: html, ctx: ctx };
  }
  function stripTags(s) { return String(s || "").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"); }
  function stripL(x) { return typeof x === "string" ? stripTags(x) : { en: stripTags(x.en), vi: stripTags(x.vi) }; }
  function lessonSummary(l) {
    var s = l.overview && l.overview[0] && l.overview[0].v ? stripTags(tx(l.overview[0].v)) : "";
    return s.length > 160 ? s.slice(0, 159).replace(/\s+\S*$/, "") + "…" : s;
  }
  function lessonText(l) {
    var out = [];
    function walk(x) {
      if (x == null) return;
      if (typeof x === "string") { out.push(x); return; }
      if (Array.isArray(x)) { x.forEach(walk); return; }
      if (typeof x === "object") { Object.keys(x).forEach(function (k) { if (k !== "t" && k !== "kind" && k !== "name" && k !== "lang") walk(x[k]); }); }
    }
    ["overview", "objectives", "theory", "fw", "elec", "meas", "fail", "ts", "refl", "exer"].forEach(function (k) { walk(l[k]); });
    return out.join(" ").replace(/<[^>]+>/g, " ");
  }

  /* ---------------- analysis pages */
  page("analysis/sources", {
    title: function () { return t("Sources & priority", "Nguồn & thứ tự ưu tiên"); },
    render: function () {
      return '<p class="eyebrow">' + t("Analysis · Step 0", "Phân tích · Bước 0") + "</p><h1>" + t("Sources &amp; priority", "Nguồn &amp; thứ tự ưu tiên") + "</h1>" +
        '<p class="lead">' + t("training-course-v2.md is the only course specification. It names three input files; the table below shows the real files in the repository and the role of each.",
          "training-course-v2.md là đặc tả khóa học duy nhất. Đặc tả nêu ba file đầu vào; bảng dưới cho biết file thực tế trong repo và vai trò của từng file.") + "</p>" +
        table(["ID", t("Document", "Tài liệu"), "Revision", t("Role", "Vai trò"), "File"], C.sources.map(function (s) {
          return [badge(s.id, s.status === "ok" ? "ok" : "warn"), esc(tx(s.name)) +(s.url ? '<br><a href="' + esc(s.url) + '" rel="noopener">' + t("official link", "link chính hãng") + "</a>" : ""), esc(s.rev), esc(tx(s.role)), "<code>" + esc(s.file) + "</code>"];
        })) +
        '<h2 id="map">' + t("Input file mapping", "Ánh xạ tên file đầu vào") + "</h2>" +
        table([t("Name in v2", "Tên trong v2"), t("File actually used", "File dùng thực tế")], [
          ["<code>02_KIT_HARDWARE_CAPABILITY_MANIFEST.md</code>", "<code>TrainingCourse/KIT_VDKv1.0/MS51FB9AE_Hardware_Manifest.md</code>"],
          ["<code>03_MS51FB9AE_DATASHEET.pdf</code>", "<code>Datasheet/DS_MS51FB9AE_…_Rev1.pdf</code> (Rev 1.03) + <code>TRM …_Rev1.05.pdf</code> " + '<a href="#/analysis/gaps/g11">g11</a>'],
          ["<code>04_KIT_SCHEMATIC.png</code>", "<code>TrainingCourse/KIT_VDKv1.0/schematic.png</code>"]
        ]) +
        '<h2 id="rules">' + t("Rules when sources conflict (v2)", "Quy tắc khi nguồn mâu thuẫn (v2)") + "</h2><ol>" +
        t("<li>Trust the Hardware Manifest first.</li><li>Trust the datasheet second.</li><li>Use the schematic only as verification: differences go into the Gap Analysis and never override the manifest.</li><li>Never invent hardware, pin mappings, register descriptions or peripheral capabilities.</li>",
          "<li>Tin Hardware Manifest trước.</li><li>Tiếp theo là datasheet.</li><li>Schematic chỉ để kiểm chứng: khác biệt được ghi vào Gap Analysis và không bao giờ ghi đè manifest.</li><li>Không bịa phần cứng, pin mapping, mô tả register hay khả năng ngoại vi.</li>") + "</ol>" +
        '<h2 id="marks">' + t("Verification marks", "Ký hiệu xác minh") + "</h2>" +
        table([t("Mark", "Ký hiệu"), t("Meaning", "Ý nghĩa")], [
          ["MAN / DS / TRM / SCH", t("The fact comes from this source; DS and TRM citations carry section and printed page.", "Thông tin lấy từ nguồn này; trích dẫn DS và TRM kèm mục và số trang in.")],
          [badge("⚠", "warn"), t("Inference or missing source. Must be checked on the KIT or in the PDF.", "Suy luận hoặc thiếu nguồn. Cần kiểm tra trên KIT hoặc trong PDF.")]
        ]) +
        callout("", t("Citation format", "Định dạng trích dẫn"), t("<p>“DS §x pN” is Datasheet Rev 1.03, printed page N of 62. “TRM §x pN” is the Technical Reference Manual Rev 1.05, printed page N of 366. The site does not bundle the PDFs.</p>",
          "<p>“DS §x pN” là Datasheet Rev 1.03, trang in N/62. “TRM §x pN” là Technical Reference Manual Rev 1.05, trang in N/366. Site không đóng gói PDF.</p>"));
    }
  });

  page("analysis/hardware", {
    title: function () { return "Hardware Inventory"; },
    render: function () {
      return '<p class="eyebrow">' + t("Analysis · Steps 1–3", "Phân tích · Bước 1–3") + "</p><h1>Hardware Inventory</h1>" +
        '<p class="lead">' + t("Result of parsing the Hardware Manifest: on-board devices, power path and signal paths. The schematic is used only for verification.",
          "Kết quả phân tích Hardware Manifest: thiết bị trên KIT, đường nguồn và đường tín hiệu. Schematic chỉ dùng để kiểm chứng.") + "</p>" +
        figure(D.boardBlock(), t("KIT_VDK v1.0 block diagram. Items marked ⚠ are inferences to confirm.", "Sơ đồ khối KIT_VDK v1.0. Các mục ⚠ là suy luận cần xác nhận."), true) +
        '<h2 id="on-board">' + t("On-board devices", "Thiết bị trên KIT") + "</h2>" +
        table([t("Device", "Thiết bị"), t("Kind", "Loại"), t("Connection", "Kết nối"), t("Firmware access", "Firmware truy cập"), t("Source", "Nguồn"), t("Notes", "Ghi chú")], C.hardware.map(function (h) {
          return [esc(tx(h.name)), esc(h.kind), esc(h.conn), h.fw ? badge(t("yes", "có"), "ok") : badge(t("no", "không"), "neutral"), esc(h.src), esc(tx(h.note))];
        })) +
        '<h2 id="external">' + t("External hardware &amp; measurement tools", "Phần cứng ngoài &amp; dụng cụ đo") + "</h2><p>" +
        t('These are not on the KIT. The list is a proposal to review (gaps <a href="#/analysis/gaps/g3">g3</a>, <a href="#/analysis/gaps/g9">g9</a>).', 'Các thiết bị này không có trên KIT. Đây là danh sách đề xuất, cần duyệt (gap <a href="#/analysis/gaps/g3">g3</a>, <a href="#/analysis/gaps/g9">g9</a>).') + "</p>" +
        table([t("Item", "Thiết bị"), t("Available", "Có sẵn"), t("Kind", "Loại"), t("Notes", "Ghi chú")], C.external.map(function (h) { return [esc(tx(h.name)), h.kind !== "tool" ? badge(t("to procure", "cần chuẩn bị"), "info") : (h.avail === false ? badge(t("no", "không"), "bad") : badge(t("yes", "có"), "ok")), h.kind === "tool" ? t("measurement tool", "dụng cụ đo") : t("external hardware", "phần cứng ngoài"), esc(tx(h.note))]; })) +
        '<h2 id="facts">' + t("System facts", "Thông số hệ thống") + "</h2>" +
        table([t("Item", "Hạng mục"), t("Value", "Giá trị"), t("Source", "Nguồn")], [
          ["Clock", t("Internal HIRC, FSYS 24 MHz", "HIRC nội, FSYS 24 MHz"), "MAN"],
          [t("Clock after reset", "Clock sau reset"), t("HIRC 16 MHz; 24 MHz selectable", "HIRC 16 MHz; chọn được 24 MHz"), "DS §2 p8"],
          [t("External crystal", "Thạch anh ngoài"), t("None", "Không có"), "MAN"],
          [t("MCU operating voltage", "Điện áp hoạt động MCU"), "2.4 ~ 5.5 V", "DS §8.1 p34"],
          [t("KIT VDD", "VDD của KIT"), t("4.7–5.0 V, depending on the source (PC USB port or adaptor)", "4.7–5.0 V, tùy nguồn cấp (cổng USB máy tính hoặc adaptor)"), "OWN"],
          ["C29", t("Jumper block between CH551 and MS51", "Khối jumper giữa CH551 và MS51"), "OWN"],
          ["Toolchain", "SDCC", "OWN"],
          ["Ground", "Common ground", "MAN"]
        ]);
    }
  });

  page("analysis/pins", {
    title: function () { return "Pin & Conflict Audit"; },
    render: function () {
      var marks = {};
      C.conflicts.forEach(function (cf) { cf.pins.forEach(function (n) { (marks[n] = marks[n] || []).push(cf.id); }); });
      var bad = []; C.conflicts.forEach(function (cf) { if (cf.sev === "high") cf.pins.forEach(function (n) { if (bad.indexOf(n) < 0) bad.push(n); }); });
      var cls = { clean: badge("clean", "ok"), shared: badge("shared", "warn"), power: badge("power", "neutral") };
      var usedBy = pinUsage();
      return '<p class="eyebrow">' + t("Analysis · Step 4", "Phân tích · Bước 4") + "</p><h1>Pin &amp; Conflict Audit</h1>" +
        '<p class="lead">' + t("Audit of the 20 TSSOP20 pins: which exist on the package, which are already connected on the KIT and which only reach a header.",
          "Audit 20 chân TSSOP20: chân nào có trên package, chân nào đã nối linh kiện trên KIT, chân nào chỉ đưa ra header.") + "</p>" +
        figure(D.pinout(C.pins, { bad: bad, marks: marks }), t("Green: clean pin. Amber: shared pin. Red: high-severity conflict. Red labels are conflict IDs (table below). Hover a pin for details.",
          "Xanh: chân sạch. Vàng: chân dùng chung. Đỏ: xung đột mức cao. Nhãn đỏ là mã xung đột (bảng bên dưới). Rê chuột lên chân để xem chi tiết."), true) +
        '<h2 id="pin-table">' + t("Pin table", "Bảng pin") + "</h2>" +
        table(["Pin", "TSSOP", t("Class", "Phân loại"), t("Alternate functions (DS)", "Chức năng thay thế (DS)"), t("KIT connection (MAN)", "Kết nối trên KIT (MAN)"), "Header", t("Usage rules", "Quy tắc sử dụng"), t("Chapters", "Chương")], C.pins.map(function (p) {
          return { attrs: ' id="' + pinId(p.name) + '"', cells: ["<code>" + p.name + "</code>", String(p.pin), cls[p.cls], p.af.map(function (a) { return "<code>" + esc(a) + "</code>"; }).join(" ") || "—", esc(p.board), p.hdr.join(", ") || "—",
            p.rules.length ? ul(p.rules) : "—",
            (usedBy[p.name] || []).map(function (id) { return '<a href="#/chapter/' + id + '">' + ch(id).num + "</a>"; }).join(" ") || "—"] };
        })) +
        '<h2 id="conflicts">' + t("Resource conflicts", "Xung đột tài nguyên") + "</h2>" +
        table([t("ID", "Mã"), t("Severity", "Mức"), "Pin", t("Conflict", "Xung đột"), t("Course rule", "Quy tắc khóa học")], C.conflicts.map(function (cf) {
          return { attrs: ' id="' + cf.id + '"', cells: [cf.id, badge(SEV(cf.sev)[0], SEV(cf.sev)[1]), cf.pins.map(function (n) { return "<code>" + n + "</code>"; }).join(" "), "<strong>" + esc(tx(cf.title)) + "</strong><br>" + esc(tx(cf.detail)), esc(tx(cf.rule))] };
        })) +
        '<h2 id="summary">' + t("Summary", "Tóm tắt") + "</h2><ul>" +
        t("<li>18 I/O pins. P2.0 is an input only when nRESET is disabled.</li>", "<li>18 chân I/O. P2.0 chỉ là input khi tắt nRESET.</li>") +
        "<li>" + t("11 clean pins: ", "11 chân sạch: ") + hwById.clean.conn + ".</li>" +
        t("<li>Shared pins: P0.6, P0.7 (UART bridge); P1.6, P0.2 (ICP); P2.0 (nRESET/SW3); P1.5 (LED3); P1.2 (SW4).</li>", "<li>Chân dùng chung: P0.6, P0.7 (UART bridge); P1.6, P0.2 (ICP); P2.0 (nRESET/SW3); P1.5 (LED3); P1.2 (SW4).</li>") + "</ul>";
    },
    ctx: function () {
      return ctxBlock(t("Safety rules", "Quy tắc an toàn"), t("<ul><li>No push-pull output on P1.2.</li><li>No output on P0.7.</li><li>P1.6/P0.2 only for ICP (Ch 01, 03).</li><li>SW3 = reset, not a user button.</li><li>Never connect the signal generator directly to a pin: coupling capacitor + VDD/2 bias (cf10).</li><li>Rules for P0.6/P0.7/P1.6/P0.2/P2.0 assume all C29 jumpers fitted.</li></ul>",
        "<ul><li>Không push-pull output trên P1.2.</li><li>Không output trên P0.7.</li><li>P1.6/P0.2 chỉ cho ICP (Ch 01, 03).</li><li>SW3 = reset, không phải user button.</li><li>Không nối thẳng bộ phát sóng vào chân: dùng tụ ghép + bias VDD/2 (cf10).</li><li>Quy tắc cho P0.6/P0.7/P1.6/P0.2/P2.0 giả định cắm đủ jumper C29.</li></ul>"));
    }
  });

  page("analysis/peripherals", {
    title: function () { return "Peripheral Inventory"; },
    render: function () {
      var groups = {};
      C.peripherals.forEach(function (p) { (groups[p.group] = groups[p.group] || []).push(p); });
      var html = '<p class="eyebrow">' + t("Analysis · Steps 5–6", "Phân tích · Bước 5–6") + "</p><h1>Peripheral Inventory</h1>" +
        '<p class="lead">' + t("MS51FB9AE peripherals from Datasheet Rev 1.03 and TRM Rev 1.05. Every fact carries its source. The selection guide (DS §3.2 p11) lists: I/O 18, Timer 4, PWM 6, UART 2, SPI 1, I2C 1, ADC 8 channels.",
          "Ngoại vi MS51FB9AE theo Datasheet Rev 1.03 và TRM Rev 1.05. Mỗi thông số đều kèm nguồn. Bảng chọn sản phẩm (DS §3.2 p11) ghi: I/O 18, Timer 4, PWM 6, UART 2, SPI 1, I2C 1, ADC 8 kênh.") + "</p>" +
        figure(D.periphRelations(), t("Clock, trigger, wake-up and reset relationships between peripherals.", "Quan hệ clock, trigger, wake-up và reset giữa các ngoại vi."), true);
      Object.keys(groups).forEach(function (g) {
        html += '<h2 id="grp-' + g.replace(/\W/g, "") + '">' + esc(g) + "</h2>";
        html += table([t("Peripheral", "Ngoại vi"), t("Facts (sourced)", "Thông số (có nguồn)"), "DS", "TRM", t("Status on KIT", "Trạng thái trên KIT")], groups[g].map(function (p) {
          var facts = (C.periphFacts[p.id] || []).map(function (f) { return "<li>" + esc(tx(f[0])) + ' <span class="badge badge-neutral">' + esc(f[1]) + "</span></li>"; }).join("");
          var caps = C.capabilities.filter(function (c) { return c.per === p.id; });
          var st = caps.map(function (c) { return badge(CST(c.st)[0], CST(c.st)[1]); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(" ");
          return { attrs: ' id="per-' + p.id + '"', cells: ["<strong>" + esc(p.name) + "</strong>", "<ul>" + facts + "</ul>", esc(p.ds), esc(p.trm), st || "—"] };
        }));
      });
      return html;
    }
  });

  page("analysis/capability", {
    title: function () { return "Capability Matrix"; },
    render: function () {
      var sig = {};
      C.pins.forEach(function (p) {
        p.af.forEach(function (a) {
          a.split("/").forEach(function (s) { s = s.trim(); (sig[s] = sig[s] || []).push(p.name); });
        });
      });
      var ioPins = C.pins.filter(function (p) { return p.cls !== "power"; });
      var order = Object.keys(sig).sort(function (a, b) {
        var ga = a.replace(/[\[\]]/g, "").replace(/\d+$/, ""), gb = b.replace(/[\[\]]/g, "").replace(/\d+$/, "");
        return ga === gb ? a.localeCompare(b, "en", { numeric: true }) : ga.localeCompare(gb);
      });
      var blocked = { "PWM0_CH0": 1, "UART1_TXD": 1, "UART1_RXD": 1, "[I2C0_SDA]": 1, "[I2C0_SCL]": 1, "OSCIN": 1, "ICPDA": 1, "ICPCK": 1, "OCDDA": 1, "OCDCK": 1, "ADC_CH2": 1, "ADC_CH3": 1 };
      var head = [t("Signal", "Tín hiệu")].concat(ioPins.map(function (p) { return '<a href="#/analysis/pins/' + pinId(p.name) + '" title="' + esc(p.board) + '">' + p.name + "</a>"; })).concat([t("Usable", "Khả dụng")]);
      var rows = order.map(function (s) {
        return ["<code>" + esc(s) + "</code>"].concat(ioPins.map(function (p) {
          if (sig[s].indexOf(p.name) < 0) return "";
          var k = blocked[s] ? "cls-blocked" : (p.cls === "shared" ? "cls-shared" : "");
          return '<span class="cell cell-af ' + k + '" title="' + esc(s + " @ " + p.name) + '">●</span>';
        })).concat([blocked[s] ? badge(t("no", "không"), "bad") : (sig[s].length + "/" + sig[s].length)]);
      });
      return '<p class="eyebrow">' + t("Analysis · Step 7", "Phân tích · Bước 7") + "</p><h1>Capability Matrix</h1>" +
        '<p class="lead">' + t("Signal × pin matrix from the pin description (DS §4.2 p16–18), overlaid with the KIT pin classes.", "Ma trận tín hiệu × chân, lấy từ pin description (DS §4.2 p16–18) và chồng lên phân loại chân của KIT.") + "</p>" +
        '<div class="legend"><span><span class="cell cell-af">●</span> ' + t("clean pin", "chân sạch") + '</span><span><span class="cell cell-af cls-shared">●</span> ' + t("shared pin (see audit)", "chân dùng chung (xem audit)") + '</span><span><span class="cell cell-af cls-blocked">●</span> ' + t("not usable on the KIT", "không dùng được trên KIT") + "</span></div>" +
        table(head, rows, "matrix") +
        callout("", t("Reading the matrix", "Đọc ma trận"), t("<p>Example: <code>PWM0_CH0</code> exists only on P1.2, where SW4 shorts to GND (cf1), so the complementary pair 0/1 is unusable. <code>PWM0_CH5</code> has two options: P1.5 (LED3) and P0.3 (clean).</p>",
          "<p>Ví dụ: <code>PWM0_CH0</code> chỉ có trên P1.2, nơi SW4 nối xuống GND (cf1), nên cặp complementary 0/1 không dùng được. <code>PWM0_CH5</code> có hai lựa chọn: P1.5 (LED3) và P0.3 (chân sạch).</p>"));
    }
  });

  page("analysis/mapping", {
    title: function () { return "MS51 × KIT Mapping"; },
    render: function () {
      var rows = C.peripherals.map(function (p) {
        var caps = C.capabilities.filter(function (c) { return c.per === p.id; });
        var chs = []; chIds.forEach(function (id) { var l = ch(id).per[p.id]; if (l === "P" || l === "I") chs.push(id); });
        return ["<strong>" + esc(p.name) + "</strong>",
          caps.map(function (c) { return badge(CST(c.st)[0], CST(c.st)[1]) + " " + esc(c.cap) + (tx(c.why) ? "<br><small>" + esc(tx(c.why)) + "</small>" : ""); }).join("<br>") || "—",
          chs.map(function (id) { return chLink(id); }).join(", ") || "—"];
      });
      return '<p class="eyebrow">' + t("Analysis · Step 8", "Phân tích · Bước 8") + "</p><h1>MS51 × KIT Mapping</h1>" +
        '<p class="lead">' + t("Each MS51 capability mapped to the real KIT resources, with the chapters that introduce or teach it.", "Ánh xạ từng năng lực MS51 sang tài nguyên thực của KIT, kèm các chương giới thiệu hoặc dạy chính.") + "</p>" +
        '<div class="legend">' + CST_KEYS.map(function (k) { return badge(CST(k)[0], CST(k)[1]); }).join(" ") + "</div>" +
        table([t("Peripheral", "Ngoại vi"), t("Capability → status on KIT", "Năng lực → trạng thái trên KIT"), t("Taught in (I/P)", "Dạy ở (I/P)")], rows);
    }
  });

  page("analysis/gaps", {
    title: function () { return "Gap Analysis"; },
    render: function () {
      var cnt = { review: 0, verify: 0, info: 0 }; C.gaps.forEach(function (g) { cnt[g.status]++; });
      return '<p class="eyebrow">' + t("Analysis · Step 9", "Phân tích · Bước 9") + "</p><h1>" + t("Gap Analysis &amp; decisions to review", "Gap Analysis &amp; quyết định cần duyệt") + "</h1>" +
        '<p class="lead">' + t("Conflicts between sources, missing information and KIT limits. Each item carries a proposed resolution.", "Mâu thuẫn giữa các nguồn, thông tin còn thiếu và giới hạn của KIT. Mỗi mục đều có đề xuất xử lý.") + "</p>" +
        '<div class="stat-row"><div class="stat"><div class="v">' + cnt.review + '</div><div class="k">' + GST("review")[0] + '</div></div><div class="stat"><div class="v">' + cnt.verify + '</div><div class="k">' + GST("verify")[0] + '</div></div><div class="stat"><div class="v">' + cnt.info + '</div><div class="k">' + GST("info")[0] + "</div></div></div>" +
        '<div class="toolbar" role="group" aria-label="' + t("Filter by status", "Lọc theo trạng thái") + '"><span class="seg" id="gap-filter">' +
        '<button type="button" aria-pressed="true" data-f="all">' + t("All", "Tất cả") + "</button>" +
        ["review", "verify", "info"].map(function (k) { return '<button type="button" aria-pressed="false" data-f="' + k + '">' + GST(k)[0] + "</button>"; }).join("") + "</span></div>" +
        table([t("ID", "Mã"), t("Severity", "Mức"), t("Category", "Loại"), t("Issue", "Vấn đề"), t("Proposed resolution", "Đề xuất xử lý"), t("Status", "Trạng thái")], C.gaps.map(function (g) {
          return { attrs: ' id="' + g.id + '" data-status="' + g.status + '"', cells: [g.id, badge(SEV(g.sev)[0], SEV(g.sev)[1]), esc(tx(g.cat)), "<strong>" + esc(tx(g.title)) + "</strong><br>" + esc(tx(g.detail)), esc(tx(g.decision)), badge(GST(g.status)[0], GST(g.status)[1])] };
        }));
    },
    after: filterSeg("#gap-filter")
  });
  function filterSeg(sel) {
    return function (root) {
      var seg = root.querySelector(sel); if (!seg) return;
      seg.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        seg.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        var f = b.getAttribute("data-f");
        root.querySelectorAll("tr[data-status]").forEach(function (tr) { tr.hidden = !(f === "all" || tr.getAttribute("data-status") === f); });
      });
    };
  }

  page("analysis/architecture", {
    title: function () { return "Curriculum Architecture"; },
    render: function () {
      return '<p class="eyebrow">' + t("Analysis · Step 10", "Phân tích · Bước 10") + "</p><h1>Curriculum Architecture</h1>" +
        '<p class="lead">' + t("The course architecture derived from steps 1–9 and from the training focus in v2: datasheet navigation, electrical understanding, register programming, hardware measurement, debugging, firmware architecture, fault handling and resource planning.",
          "Kiến trúc khóa học rút ra từ bước 1–9 và từ trọng tâm đào tạo trong v2: tra cứu datasheet, hiểu biết điện tử, lập trình register, đo kiểm phần cứng, debugging, kiến trúc firmware, xử lý lỗi và lập kế hoạch tài nguyên.") + "</p>" +
        figure(D.layers(C), t("Skill layers: each layer builds on the layers below.", "Các tầng kỹ năng: tầng trên dựa vào tầng dưới."), true) +
        '<h2 id="principles">' + t("Design principles", "Nguyên tắc thiết kế") + "</h2><ol>" +
        t("<li><strong>Not a C course.</strong> The learner already knows variables, loops, functions and basic pointers (v2). Chapters start from the hardware and the datasheet.</li>" +
          "<li><strong>Documents and tools first.</strong> Part I teaches the KIT, the datasheet/TRM, the build/programming path and measurement before any peripheral.</li>" +
          "<li><strong>Prerequisites before use.</strong> Every chapter lists required and recommended prerequisites; the order follows the dependency graph.</li>" +
          '<li><strong>Respect the KIT.</strong> Every pin allocation goes through the <a href="#/analysis/pins">Pin Audit</a>. Failure cases never short pins or fight outputs.</li>' +
          "<li><strong>Evidence over claims.</strong> Each chapter names its measurement tools; configured values, datasheet limits and measured values are kept apart.</li>" +
          "<li><strong>Pseudo-code first.</strong> Algorithms are hinted in pseudo-code; C or Assembly appears only when the exact register-level code is the subject.</li>" +
          "<li><strong>Engineering last, but built from earlier work.</strong> Part VIII refactors the drivers built in Parts III–VII into a HAL and an architecture.</li>",
          "<li><strong>Không phải khóa C.</strong> Người học đã biết biến, vòng lặp, hàm và con trỏ cơ bản (v2). Các chương bắt đầu từ phần cứng và datasheet.</li>" +
          "<li><strong>Tài liệu và công cụ trước.</strong> Part I dạy KIT, datasheet/TRM, quy trình build/nạp và đo kiểm trước mọi ngoại vi.</li>" +
          "<li><strong>Tiên quyết trước khi dùng.</strong> Mỗi chương ghi tiên quyết bắt buộc và khuyến nghị; thứ tự theo đồ thị phụ thuộc.</li>" +
          '<li><strong>Tôn trọng KIT.</strong> Mọi phân bổ pin đều đi qua <a href="#/analysis/pins">Pin Audit</a>. Tình huống lỗi không bao giờ chập chân hay tạo tranh chấp output.</li>' +
          "<li><strong>Bằng chứng thay cho khẳng định.</strong> Mỗi chương ghi dụng cụ đo; giá trị cấu hình, giới hạn datasheet và số đo được tách bạch.</li>" +
          "<li><strong>Pseudo-code trước.</strong> Giải thuật được gợi ý bằng pseudo-code; C hay Assembly chỉ xuất hiện khi chính code mức register là trọng tâm.</li>" +
          "<li><strong>Engineering ở cuối, dựng từ phần đã làm.</strong> Part VIII refactor các driver từ Part III–VII thành HAL và kiến trúc.</li>") + "</ol>" +
        '<h2 id="parts">' + t("Parts", "Các Part") + "</h2>" +
        table(["Part", t("Topic", "Chủ đề"), t("Chapters", "Chương"), t("Stages", "Stage"), t("Weeks (std / sprint)", "Tuần (chuẩn / nước rút)"), t("Hours", "Giờ")], C.parts.map(function (p) {
          var ds = p.chapters.map(function (id) { return depth[id] + 1; });
          return ['<a href="#/part/' + p.id + '">' + p.num + "</a>", esc(tx(p.title)) + "<br><small>" + esc(tx(p.summary)) + "</small>", p.chapters.map(function (id) { return chLink(id); }).join(", "),
            "S" + Math.min.apply(null, ds) + (Math.max.apply(null, ds) > Math.min.apply(null, ds) ? "–S" + Math.max.apply(null, ds) : ""), fmtW(sumW(p.chapters)) + " / " + fmtW(sumW(p.chapters) / 2), fmtW(sumW(p.chapters) * HPW) + " h"];
        })) +
        '<h2 id="threads">' + t("Threads through the course", "Các mạch xuyên suốt") + "</h2>" +
        table([t("Thread", "Mạch"), t("Starts", "Bắt đầu"), t("Reused / extended", "Dùng lại / phát triển")], [
          [t("GPIO debug marker", "Debug marker GPIO"), chLink("ch04"), "Ch 12 (latency), 16 (tick), 21 (ADC timing), 24 (wake-up), 27 (jitter), 28 (CPU load)"],
          [t("Debounce state machine", "State machine debounce"), chLink("ch10"), "Ch 13 (pin interrupt), 15 (capture bounce), 26 (driver)"],
          ["UART0 console / log", chLink("ch17"), "Ch 18–30"],
          [t("Reset-cause report", "Báo nguyên nhân reset"), chLink("ch08"), "Ch 22 (WDT), 23 (BOD), 29 (fault forensics)"],
          ["Resource planning", chLink("ch01") + " (" + t("pin map", "bản đồ chân") + ")", "Ch 16 (timer ownership), 20 (PWM pin plan), 28 (resource plan), 30"],
          [t("Datasheet navigation", "Tra cứu datasheet"), chLink("ch02"), t("Every chapter (Datasheet Scope)", "Mọi chương (Datasheet Scope)")]
        ]) +
        '<h2 id="scale">' + t("Scaling to thousands of lessons", "Mở rộng tới hàng nghìn lesson") + "</h2><p>" +
        t("Navigation, search and every matrix are generated from <code>assets/data/course-data.js</code>. Adding lessons means adding a <code>lessons</code> array to a chapter; the nav tree and search index rebuild themselves. No build system is needed.",
          "Nav, search và mọi ma trận được sinh từ <code>assets/data/course-data.js</code>. Muốn thêm lesson chỉ cần thêm mảng <code>lessons</code> vào chương; nav tree và search index tự sinh lại. Không cần build system.") + "</p>";
    }
  });

  /* ---------------- views */
  page("view/tree", {
    title: function () { return "Curriculum Tree"; },
    render: function () {
      return '<p class="eyebrow">Course Structure View 1</p><h1>Curriculum Tree</h1><p class="lead">' + t("Part → Chapter tree. Click a node to open its page.", "Cây Part → Chapter. Bấm một nút để mở trang tương ứng.") + "</p>" +
        figure(D.hierarchy(C), t("The Lesson level is added after review.", "Cấp Lesson sẽ được thêm sau khi review."), true) +
        '<h2 id="outline">' + t("Outline", "Dạng danh sách") + "</h2>" +
        C.parts.map(function (p) {
          return '<details class="disclosure" open><summary>' + esc(partLabel(p)) + '</summary><div class="disclosure-body"><ul>' +
            p.chapters.map(function (id) { return "<li>" + chLink(id, true) + " · <small>" + esc(tx(ch(id).scope)) + "</small></li>"; }).join("") + "</ul></div></details>";
        }).join("");
    }
  });

  page("view/deps", {
    title: function () { return "Dependency Graph"; },
    render: function () {
      var opts = '<option value="">' + t("(none)", "(không chọn)") + "</option>" + chIds.map(function (id) { return '<option value="' + id + '">Ch ' + ch(id).num + " · " + esc(tx(ch(id).title)) + "</option>"; }).join("");
      return '<p class="eyebrow">Course Structure View 2</p><h1>Dependency Graph</h1>' +
        '<p class="lead">' + t("Prerequisite relations between chapters. Upper rows come before lower rows.", "Quan hệ tiên quyết giữa các chương. Hàng trên phải học trước hàng dưới.") + "</p>" +
        '<div class="toolbar"><label for="dep-focus">' + t("Highlight chapter:", "Làm nổi bật chương:") + '</label><select id="dep-focus">' + opts + "</select></div>" +
        '<div id="dep-figure">' + figure(D.depGraph(C), "", true) + "</div>" +
        '<h2 id="prereq-table">' + t("Prerequisite table", "Bảng tiên quyết") + "</h2>" +
        table([t("Chapter", "Chương"), t("Required", "Bắt buộc"), t("Recommended", "Khuyến nghị"), t("Needed by", "Là tiên quyết của")], chIds.map(function (id) {
          var c = ch(id), dn = chIds.filter(function (o) { return ch(o).prereq.indexOf(id) >= 0; });
          return [chLink(id, true), c.prereq.map(function (x) { return chLink(x); }).join(", ") || "—", c.soft.map(function (x) { return chLink(x); }).join(", ") || "—", dn.map(function (x) { return chLink(x); }).join(", ") || "—"];
        }));
    },
    after: function (root) {
      var sel = root.querySelector("#dep-focus"), fig = root.querySelector("#dep-figure");
      sel.addEventListener("change", function () { fig.innerHTML = figure(D.depGraph(C, { focus: sel.value || null }), "", true); });
    }
  });

  page("view/progression", {
    title: function () { return "Learning Progression"; },
    render: function () {
      var stages = [];
      chIds.forEach(function (id) { (stages[depth[id]] = stages[depth[id]] || []).push(id); });
      // skill growth: focus area × part
      var maxN = 0, cnt = {};
      C.focus.forEach(function (f) { cnt[f.id] = {}; C.parts.forEach(function (p) {
        var n = p.chapters.filter(function (id) { return ch(id).focus.indexOf(f.id) >= 0; }).length;
        cnt[f.id][p.id] = n; maxN = Math.max(maxN, n);
      }); });
      var skill = table([t("Focus area", "Trọng tâm")].concat(C.parts.map(function (p) { return '<a href="#/part/' + p.id + '" title="' + esc(tx(p.title)) + '">' + p.num + "</a>"; })).concat(["Σ"]),
        C.focus.map(function (f) {
          var total = 0;
          return [esc(tx(f.name))].concat(C.parts.map(function (p) {
            var n = cnt[f.id][p.id]; total += n;
            return n ? '<span class="cell cell-dot" style="opacity:' + (0.45 + 0.55 * n / maxN).toFixed(2) + '" title="' + esc(tx(f.name) + " · Part " + p.num + " · " + n) + '">' + n + "</span>" : "";
          })).concat([String(total)]);
        }), "matrix");
      var a = 0;
      var plan = table([t("Chapter", "Chương"), "Part", t("Standard (26 wk)", "Chuẩn (26 tuần)"), t("Weeks", "Tuần"), t("Sprint (13 wk)", "Nước rút (13 tuần)"), t("Weeks", "Tuần"), t("Hours", "Giờ")], chIds.map(function (id) {
        var c = ch(id), s = a; a += c.w;
        return [chLink(id, true), partById[c.part].num, fmtW(c.w), weekRange(s, a), fmtW(c.w / 2), weekRange(s / 2, a / 2), fmtW(c.w * HPW) + " h"];
      }).concat([{ cells: ["<strong>" + t("Total", "Tổng") + "</strong>", "", "<strong>" + fmtW(a) + "</strong>", "", "<strong>" + fmtW(a / 2) + "</strong>", "", "<strong>" + fmtW(a * HPW) + " h</strong>"] }]));
      return '<p class="eyebrow">Course Structure View 3</p><h1>Learning Progression</h1>' +
        '<p class="lead">' + t("Two tracks within the owner's limits (6 months, 30 study hours per week): a standard 26-week track at 15 h/week and a 13-week sprint at 30 h/week (same chapters, same hours, double pace). Chapter numbers follow prerequisite order.",
          "Hai lộ trình trong giới hạn của chủ KIT (6 tháng, 30 giờ học mỗi tuần): lộ trình chuẩn 26 tuần với 15 h/tuần và lộ trình nước rút 13 tuần với 30 h/tuần (cùng các chương, cùng số giờ, tốc độ gấp đôi). Số chương đã theo đúng thứ tự tiên quyết.") + "</p>" +
        '<div class="toolbar"><span class="seg" id="prog-seg" role="group" aria-label="' + t("Choose view", "Chọn cách xem") + '">' +
        '<button type="button" aria-pressed="true" data-k="std">' + t("Standard 26 weeks", "Chuẩn 26 tuần") + '</button><button type="button" aria-pressed="false" data-k="sprint">' + t("Sprint 13 weeks", "Nước rút 13 tuần") + '</button><button type="button" aria-pressed="false" data-k="stage">' + t("Dependency stages", "Stage phụ thuộc") + "</button></span></div>" +
        '<div id="prog-figure">' + figure(D.progression(C, "std"), "", true) + "</div>" +
        '<h2 id="plan">' + t("Week plan", "Kế hoạch theo tuần") + "</h2>" + plan +
        callout("ok", t("Approved plan", "Kế hoạch đã duyệt"), t('<p>The week allocation per chapter was approved by the KIT owner (gap <a href="#/analysis/gaps/g12">g12</a>). Hours = standard weeks × 15 h, about 390 h in total. The standard track leaves up to 15 h/week for extended exercises and repeated measurements; the sprint track uses the full 30 h/week, so extended exercises become optional.</p>',
          '<p>Phân bổ tuần cho từng chương đã được chủ KIT duyệt (gap <a href="#/analysis/gaps/g12">g12</a>). Số giờ = số tuần chuẩn × 15 h, tổng khoảng 390 h. Lộ trình chuẩn còn tới 15 h/tuần cho bài tập mở rộng và đo lặp lại; lộ trình nước rút dùng hết 30 h/tuần nên bài tập mở rộng là tùy chọn.</p>')) +
        '<h2 id="stages">' + t("Stages", "Các stage") + "</h2><p>" +
        t("A chapter's stage is the length of its longest required-prerequisite chain; chapters in the same stage can be studied in any order.", "Stage của một chương là độ dài chuỗi tiên quyết bắt buộc dài nhất; các chương cùng stage có thể học theo thứ tự bất kỳ.") + "</p>" +
        table(["Stage", t("Chapters", "Chương")], stages.map(function (list, k) {
          return ["S" + (k + 1), sortedOrder(list).map(function (id) { return chLink(id, true); }).join("<br>")];
        })) +
        '<h2 id="skills">' + t("Skill progression", "Tiến trình kỹ năng") + "</h2><p>" +
        t("Number of chapters per Part that train each focus area from v2.", "Số chương trong mỗi Part rèn luyện từng trọng tâm của v2.") + "</p>" + skill;
    },
    after: function (root) {
      var seg = root.querySelector("#prog-seg"), fig = root.querySelector("#prog-figure");
      seg.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        seg.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        fig.innerHTML = figure(D.progression(C, b.getAttribute("data-k")), "", true);
      });
    }
  });
  function fmtW(w) { return String(Math.round(w * 100) / 100); }
  function weekRange(s, e) {
    var a = Math.floor(s + 1e-9) + 1, b = Math.ceil(e - 1e-9);
    return "W" + a + (b > a ? "–W" + b : "");
  }
  var HPW = 15; /* study hours per standard week (g12, approved) */
  function sumW(ids) { var s = 0; ids.forEach(function (id) { s += ch(id).w; }); return s; }

  page("view/hw", {
    title: function () { return "Hardware Coverage Matrix"; },
    render: function () {
      var items = C.hardware.filter(function (h) { return h.fw || h.id === "icp" || h.id === "c29" || h.id === "ch551"; }).concat(C.external);
      var head = [t("Hardware", "Phần cứng")].concat(chHead()).concat(["Σ"]);
      var rows = items.map(function (h) {
        var n = 0;
        var cells = chIds.map(function (id) {
          var on = ch(id).hw.indexOf(h.id) >= 0 || ch(id).ext.indexOf(h.id) >= 0;
          if (on) n++;
          return on ? '<span class="cell cell-dot" title="' + esc(tx(h.name) + " · Ch " + ch(id).num) + '">●</span>' : "";
        });
        return [esc(tx(h.name)) + (C.external.indexOf(h) >= 0 ? " <small>(" + (h.kind === "tool" ? t("tool", "dụng cụ") : t("external", "ngoài")) + ")</small>" : "")].concat(cells).concat([String(n)]);
      });
      var unused = C.hardware.filter(function (h) { return h.fw && !chIds.some(function (id) { return ch(id).hw.indexOf(h.id) >= 0; }); });
      return '<p class="eyebrow">Course Structure View 4</p><h1>Hardware Coverage Matrix</h1>' +
        '<p class="lead">' + t("KIT hardware and external hardware/tools used in each chapter.", "Phần cứng trên KIT và phần cứng/dụng cụ ngoài được dùng ở từng chương.") + "</p>" +
        table(head, rows, "matrix") +
        (unused.length ? callout("warn", t("Unused", "Chưa dùng"), "<p>" + unused.map(function (h) { return esc(tx(h.name)); }).join(", ") + "</p>") :
          callout("ok", t("Coverage", "Độ phủ"), t("<p>Every firmware-accessible KIT resource is used by at least one chapter. LED1 is driven by CH551; LED2 appears only where it affects current measurement. The KIT has no crystal.</p>",
            "<p>Mọi tài nguyên KIT mà firmware truy cập được đều có ít nhất một chương sử dụng. LED1 do CH551 điều khiển; LED2 chỉ xuất hiện ở nơi nó ảnh hưởng tới phép đo dòng. KIT không có thạch anh.</p>")));
    }
  });

  page("view/periph", {
    title: function () { return "Peripheral Coverage Matrix"; },
    render: function () {
      var head = [t("Peripheral", "Ngoại vi")].concat(chHead()).concat([t("Primary", "Dạy chính")]);
      var rows = C.peripherals.map(function (p) {
        var main = [];
        var cells = chIds.map(function (id) {
          var l = ch(id).per[p.id]; if (!l) return "";
          if (l === "P") main.push(ch(id).num);
          return '<span class="cell cell-' + l + '" title="' + esc(p.name + " · Ch " + ch(id).num + " · " + tx(C.levels[l].label)) + '">' + l + "</span>";
        });
        return ['<a href="#/analysis/peripherals/per-' + p.id + '">' + esc(p.name) + "</a>"].concat(cells).concat([main.length ? main.join(", ") : badge(t("no P", "chưa có P"), "warn")]);
      });
      return '<p class="eyebrow">Course Structure View 5</p><h1>Peripheral Coverage Matrix</h1>' +
        '<p class="lead">' + t("Level at which each peripheral appears, per chapter.", "Mức độ xuất hiện của từng ngoại vi theo chương.") + "</p>" +
        '<div class="legend">' + Object.keys(C.levels).map(function (k) { return '<span><span class="cell cell-' + k + '">' + k + "</span> " + esc(tx(C.levels[k].label)) + " · <small>" + esc(tx(C.levels[k].desc)) + "</small></span>"; }).join("") + "</div>" +
        table(head, rows, "matrix") +
        callout("", t("Note", "Ghi chú"), t("<p><strong>UART1</strong> has only level I (analysis) because its pins are the ICP pins (cf3). Every other peripheral has a primary (P) chapter.</p>",
          "<p><strong>UART1</strong> chỉ có mức I (phân tích) vì chân trùng ICP (cf3). Mọi ngoại vi khác đều có chương dạy chính (P).</p>"));
    }
  });

  var ICP_OK = ["ch01", "ch03"];
  page("view/kit", {
    title: function () { return "KIT Resource Utilization"; },
    render: function () {
      var usage = {}, usedBy = pinUsage(), max = 0;
      Object.keys(usedBy).forEach(function (n) { usage[n] = usedBy[n].length; max = Math.max(max, usage[n]); });
      var io = C.pins.filter(function (p) { return p.cls !== "power"; });
      var head = ["Pin"].concat(chHead()).concat(["Σ"]);
      var rows = io.map(function (p) {
        var cells = chIds.map(function (id) { return (C.pinPlan[id] || []).indexOf(p.name) >= 0 ? '<span class="cell cell-dot">●</span>' : ""; });
        return ['<a href="#/analysis/pins/' + pinId(p.name) + '"><code>' + p.name + "</code></a> <small>" + esc(p.board === "—" ? t("clean", "sạch") : p.board) + "</small>"].concat(cells).concat([String(usage[p.name] || 0)]);
      });
      var unused = io.filter(function (p) { return !usage[p.name]; }).map(function (p) { return "<code>" + p.name + "</code>"; });
      var warn = [];
      chIds.forEach(function (id) {
        (C.pinPlan[id] || []).forEach(function (n) {
          if ((n === "P1.6" || n === "P0.2") && ICP_OK.indexOf(id) < 0) warn.push("Ch " + ch(id).num + " → " + n);
        });
      });
      return '<p class="eyebrow">Course Structure View 6</p><h1>KIT Resource Utilization</h1>' +
        '<p class="lead">' + t("How often each pin is used by the proposed chapter pin plans. The number on a pin is the number of chapters using it.", "Mức sử dụng từng chân theo phân bổ pin đề xuất của các chương. Số trên chân là số chương dùng chân đó.") + "</p>" +
        figure(D.pinout(C.pins, { mode: "usage", usage: usage, max: max }), t("The number boxes inside the chip count chapters using that pin (proposed allocation).", "Ô số trong chip là số chương dùng chân đó (phân bổ đề xuất)."), true) +
        '<h2 id="pin-matrix">' + t("Pin × Chapter matrix", "Ma trận Pin × Chương") + "</h2>" + table(head, rows, "matrix") +
        '<h2 id="check">' + t("Allocation checks", "Kiểm tra phân bổ") + "</h2><ul>" +
        "<li>" + t("Unused pins: ", "Chân chưa dùng: ") + (unused.join(", ") || t("none", "không có")) + ".</li>" +
        "<li>" + t("ICP pins (P1.6, P0.2) appear only in Ch 01 and Ch 03 (programming): ", "Chân ICP (P1.6, P0.2) chỉ xuất hiện ở Ch 01 và Ch 03 (nạp firmware): ") + (warn.length ? badge(esc(warn.join("; ")), "bad") : badge(t("pass", "đạt"), "ok")) + ".</li>" +
        t("<li>No chapter allocates P1.2 as an output, and no chapter uses P0.7 for anything but UART RX. Functional constraints are re-checked when the lessons are written.</li>",
          "<li>Không chương nào phân bổ P1.2 làm output, và không chương nào dùng P0.7 cho việc khác ngoài UART RX. Ràng buộc chức năng sẽ được kiểm tra lại khi soạn lesson.</li>") + "</ul>";
    }
  });
  function pinUsage() {
    var u = {};
    chIds.forEach(function (id) { (C.pinPlan[id] || []).forEach(function (n) { (u[n] = u[n] || []).push(id); }); });
    return u;
  }

  page("view/ms51", {
    title: function () { return "MS51 Capability Coverage"; },
    render: function () {
      var cnt = { full: 0, part: 0, ext: 0, out: 0 }; C.capabilities.forEach(function (c) { cnt[c.st]++; });
      var covered = C.capabilities.filter(function (c) { return c.ch.length; }).length;
      return '<p class="eyebrow">Course Structure View 7</p><h1>MS51 Capability Coverage</h1>' +
        '<p class="lead">' + t(C.capabilities.length + " MS51 capabilities assessed on the KIT; " + covered + " are part of the curriculum.", C.capabilities.length + " năng lực MS51 được đánh giá trên KIT; " + covered + " năng lực có trong chương trình học.") + "</p>" +
        '<div class="stat-row">' + CST_KEYS.map(function (k) { return '<div class="stat"><div class="v">' + cnt[k] + '</div><div class="k">' + CST(k)[0] + "</div></div>"; }).join("") + "</div>" +
        '<div class="toolbar"><span class="seg" id="cap-filter" role="group" aria-label="' + t("Filter by status", "Lọc trạng thái") + '"><button type="button" aria-pressed="true" data-f="all">' + t("All", "Tất cả") + "</button>" +
        CST_KEYS.map(function (k) { return '<button type="button" aria-pressed="false" data-f="' + k + '">' + CST(k)[0] + "</button>"; }).join("") + "</span></div>" +
        table([t("Capability", "Năng lực"), t("Peripheral", "Ngoại vi"), t("Status", "Trạng thái"), t("Chapters", "Chương"), t("Reason / constraint", "Lý do / ràng buộc")], C.capabilities.map(function (c) {
          return { attrs: ' data-status="' + c.st + '"', cells: [esc(c.cap), '<a href="#/analysis/peripherals/per-' + c.per + '">' + esc(perById[c.per].name.split(" (")[0]) + "</a>", badge(CST(c.st)[0], CST(c.st)[1]), c.ch.map(function (id) { return chLink(id); }).join(", ") || "—", esc(tx(c.why)) || "—"] };
        }));
    },
    after: filterSeg("#cap-filter")
  });

  /* ---------------- reference */
  page("ref/template", {
    title: function () { return "Lesson Template"; },
    render: function () {
      return '<p class="eyebrow">' + t("Reference", "Tham chiếu") + "</p><h1>Lesson Template</h1>" +
        '<p class="lead">' + t("Every lesson page supports the 14 sections listed in training-course-v2.md, in this order. Section titles are shown in the selected language; technical terms stay untranslated.",
          "Mỗi trang lesson hỗ trợ 14 mục liệt kê trong training-course-v2.md, theo đúng thứ tự này. Tên mục hiển thị theo ngôn ngữ đã chọn; thuật ngữ chuyên ngành giữ nguyên.") + "</p>" +
        table(["#", t("Section", "Mục"), t("Content", "Nội dung")], C.lessonTemplate.map(function (s, i) {
          return [String(i + 1), "<strong>" + esc(tx(s.name)) + "</strong>" + (lang === "vi" ? " <small>(" + esc(s.name.en) + ")</small>" : ""), esc(tx(s.desc))];
        })) +
        '<h2 id="skeleton">' + t("Lesson page skeleton", "Khung trang lesson") + "</h2>" +
        code("pseudo", "Pseudo-code", [
          "LESSON <chapter>.<n>",
          "  // context panel: objectives, hardware used, peripherals, tools, datasheet chapters",
          "  FOR EACH section IN [Overview, Learning Objectives, Prerequisites,",
          "                       Datasheet Scope, Hardware Used, External Hardware,",
          "                       Theory, Firmware Concepts, Electrical Concepts,",
          "                       Measurement Tasks, Failure Cases, Troubleshooting,",
          "                       Reflection Questions, Exercise List]",
          "      IF section has content THEN render section",
          "  END",
          "END"
        ].join("\n")) +
        '<h2 id="code-policy">' + t("Code policy", "Quy ước code") + "</h2><ul>" +
        t("<li>Algorithms are hinted in <strong>pseudo-code</strong> first.</li><li>C or Assembly is used only when the exact register-level code is the subject of the explanation.</li><li>UART logs and register tables use their own block styles (see <a href=\"#/ref/format\">Content formats</a>).</li>",
          "<li>Giải thuật được gợi ý bằng <strong>pseudo-code</strong> trước.</li><li>Chỉ dùng C hoặc Assembly khi chính code mức register là trọng tâm của phần giải thích.</li><li>UART log và register table có kiểu khối riêng (xem <a href=\"#/ref/format\">Định dạng nội dung</a>).</li>") + "</ul>";
    }
  });

  page("ref/format", {
    title: function () { return t("Content formats", "Định dạng nội dung"); },
    render: function () {
      return '<p class="eyebrow">' + t("Reference", "Tham chiếu") + "</p><h1>" + t("Content formats", "Định dạng nội dung") + "</h1>" +
        '<p class="lead">' + t("The display blocks lessons will use. The code below is a <strong>format sample</strong> only: not a lesson solution, not built.", "Các khối hiển thị mà lesson sẽ dùng. Code bên dưới chỉ là <strong>mẫu định dạng</strong>: chưa phải lời giải lesson và chưa được build.") + "</p>" +
        '<h2 id="pseudo">Pseudo-code</h2>' +
        code("pseudo", "Pseudo-code", [
          "STATE IDLE",
          "  ON EVENT edge_fall  GOTO DEBOUNCE",
          "STATE DEBOUNCE",
          t("  WAIT t_db           // t_db comes from the bounce measurement, not a guess", "  WAIT t_db           // t_db lấy từ phép đo bounce, không đoán"),
          "  IF pin == 0 THEN EMIT PRESS; GOTO PRESSED ELSE GOTO IDLE",
          "END"
        ].join("\n")) +
        '<h2 id="c">C (SDCC)</h2>' +
        code("c", "C · SDCC", [
          t("/* Format sample: P1.5 push-pull per Table 6.4-1 (DS p23):", "/* Mẫu định dạng: P1.5 push-pull theo Table 6.4-1 (DS p23):"),
          t(" * PxM1.n = 0, PxM2.n = 1. Not built, not measured. */", " * PxM1.n = 0, PxM2.n = 1. Chưa build, chưa đo. */"),
          "#include <stdint.h>",
          "",
          "static void led_init(void)",
          "{",
          "    P1M1 &= (uint8_t)~(1u << 5);   /* M1 = 0 */",
          "    P1M2 |= (uint8_t) (1u << 5);   /* M2 = 1 -> push-pull */",
          "}"
        ].join("\n")) +
        '<h2 id="asm">Assembly 8051</h2>' +
        code("asm", "Assembly", [
          t("; Format sample: read-modify-write reads the latch, not the pin (TRM §6.4.3 p214)", "; Mẫu định dạng: read-modify-write đọc latch, không đọc pin (TRM §6.4.3 p214)"),
          "toggle_led:",
          t("        XRL   P1, #20h      ; RMW on the P1.5 latch", "        XRL   P1, #20h      ; RMW trên latch P1.5"),
          t("        MOV   A, P1         ; read the pin level", "        MOV   A, P1         ; đọc mức trên pin"),
          "        RET"
        ].join("\n")) +
        '<h2 id="log">UART log</h2>' +
        code("log", "UART log", [
          "[000000] boot fw=<name> rev=<git>",
          "[000003] clk fsys=<configured> src=HIRC",
          "[000010] uart baud=<configured> src=T3",
          "[001250] btn SW4 PRESS",
          "[001480] btn SW4 RELEASE held=<measured> ms",
          "[002000] i2c addr=0x50 NACK",
          "[002001] i2c retry=1 OK"
        ].join("\n")) +
        "<p>" + t("Values in <code>&lt;…&gt;</code> are placeholders for real data. The site never shows invented measurements.", "Giá trị trong <code>&lt;…&gt;</code> là chỗ điền số liệu thật. Site không bao giờ ghi số đo bịa.") + "</p>" +
        '<h2 id="reg">Register table</h2>' +
        "<p>" + t("Example from Table 6.4-1 (DS §6.4 p23), checked against the PDF.", "Ví dụ từ Table 6.4-1 (DS §6.4 p23), đã đối chiếu PDF.") + "</p>" +
        table(["PxM1.n", "PxM2.n", "I/O mode"], [["0", "0", "Quasi-bidirectional"], ["0", "1", "Push-pull"], ["1", "0", t("Input-only (high-impedance), default after reset", "Input-only (high-impedance), mặc định sau reset")], ["1", "1", "Open-drain"]], "reg-table") +
        '<h2 id="callouts">Callout</h2>' +
        callout("", t("Information", "Thông tin"), "<p>" + t("Neutral note.", "Ghi chú trung tính.") + "</p>") + callout("warn", t("Warning", "Cảnh báo"), "<p>" + t("Risk or hardware constraint.", "Rủi ro hoặc ràng buộc phần cứng.") + "</p>") +
        callout("bad", t("Danger", "Nguy hiểm"), "<p>" + t("Can damage hardware or erase firmware.", "Có thể làm hỏng phần cứng hoặc xóa firmware.") + "</p>") + callout("ok", t("Pass", "Đạt"), "<p>" + t("Criterion met.", "Tiêu chí đã thỏa.") + "</p>");
    }
  });

  page("ref/timers", {
    title: function () { return "Timer Comparison"; },
    render: function () {
      return '<p class="eyebrow">' + t("Reference", "Tham chiếu") + "</p><h1>Timer Comparison Matrix</h1><p class=\"lead\">" +
        t("Comparison of the MS51 timing blocks, for resource planning (Ch 14–17, 20, 22, 24, 28).", "So sánh các khối định thời của MS51, phục vụ resource planning (Ch 14–17, 20, 22, 24, 28).") + "</p>" +
        figure(D.timerMatrix(), "", true) +
        callout("warn", t("Minor inconsistency", "Mâu thuẫn nhỏ"), t('<p>The DS §2 p9 layout can be read as “WKT 16-bit”. TRM §6.7.1 p262 describes WKT as 8-bit auto-reload. The site follows the TRM (gap <a href="#/analysis/gaps/g10">g10</a>).</p>',
          '<p>Bố cục DS §2 p9 có thể đọc thành “WKT 16-bit”. TRM §6.7.1 p262 mô tả WKT là 8-bit auto-reload. Site theo TRM (gap <a href="#/analysis/gaps/g10">g10</a>).</p>'));
    }
  });

  /* ============================================================ NAV */
  function navModel() {
    return [
      { title: t("Start", "Bắt đầu"), items: [{ r: "#/", label: t("Overview", "Tổng quan") }] },
      { title: t("Analysis", "Phân tích"), items: [
        { r: "#/analysis/sources", label: t("Sources & priority", "Nguồn & ưu tiên"), num: "0" },
        { r: "#/analysis/hardware", label: "Hardware Inventory", num: "1–3" },
        { r: "#/analysis/pins", label: "Pin & Conflict Audit", num: "4" },
        { r: "#/analysis/peripherals", label: "Peripheral Inventory", num: "5–6" },
        { r: "#/analysis/capability", label: "Capability Matrix", num: "7" },
        { r: "#/analysis/mapping", label: "MS51 × KIT Mapping", num: "8" },
        { r: "#/analysis/gaps", label: "Gap Analysis", num: "9" },
        { r: "#/analysis/architecture", label: "Curriculum Architecture", num: "10" }
      ] },
      { title: t("Curriculum", "Chương trình học"), curriculum: true, items: C.parts.map(function (p) {
        return { r: "#/part/" + p.id, label: tx(p.title), num: p.num, key: "part-" + p.id, children: p.chapters.map(function (id) {
          var c = ch(id);
          return { r: "#/chapter/" + id, label: tx(c.title), num: c.num, children: (c.lessons || []).map(function (l) { return { r: "#/lesson/" + l.id, label: tx(l.title), num: l.num }; }) };
        }) };
      }) },
      { title: "Course Structure Views", items: [
        { r: "#/view/tree", label: "Curriculum Tree", num: "1" },
        { r: "#/view/deps", label: "Dependency Graph", num: "2" },
        { r: "#/view/progression", label: "Learning Progression", num: "3" },
        { r: "#/view/hw", label: "Hardware Coverage", num: "4" },
        { r: "#/view/periph", label: "Peripheral Coverage", num: "5" },
        { r: "#/view/kit", label: "KIT Resource Utilization", num: "6" },
        { r: "#/view/ms51", label: "MS51 Capability Coverage", num: "7" }
      ] },
      { title: t("Reference", "Tham chiếu"), items: [
        { r: "#/ref/template", label: "Lesson Template" },
        { r: "#/ref/format", label: t("Content formats", "Định dạng nội dung") },
        { r: "#/ref/timers", label: "Timer Comparison" }
      ] }
    ];
  }
  var NAV = [];

  var expanded = {};
  try { expanded = JSON.parse(store.get("ms51-course-nav") || "{}") || {}; } catch (e) { expanded = {}; }
  var chevron = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function navItem(it, dep) {
    var hasKids = it.children && it.children.length;
    var key = it.key || it.r;
    var open = !!expanded[key];
    var s = '<li role="none" data-key="' + esc(key) + '"' + (hasKids ? ' data-collapsed="' + (!open) + '"' : "") + '><div class="nav-row">';
    s += hasKids ? '<button type="button" class="nav-twisty" aria-expanded="' + open + '" aria-label="' + t("Expand/collapse ", "Mở/thu ") + esc(it.label) + '" tabindex="-1">' + chevron + "</button>" : '<span class="nav-spacer"></span>';
    s += '<a class="nav-link" role="treeitem" href="' + it.r + '" data-route="' + it.r + '" aria-level="' + (dep + 1) + '"' + (hasKids ? ' aria-expanded="' + open + '"' : "") + ' tabindex="-1">' +
      (it.num ? '<span class="nav-num">' + esc(it.num) + "</span>" : "") + "<span>" + esc(it.label) + "</span></a></div>";
    if (hasKids) s += '<ul role="group">' + it.children.map(function (k) { return navItem(k, dep + 1); }).join("") + "</ul>";
    return s + "</li>";
  }
  function renderNav() {
    NAV = navModel();
    var root = document.getElementById("nav-root");
    root.innerHTML = NAV.map(function (sec, i) {
      return '<p class="nav-section-title" id="navsec-' + i + '">' + esc(sec.title) + '</p><ul class="nav-tree" role="tree" aria-labelledby="navsec-' + i + '">' + sec.items.map(function (it) { return navItem(it, 0); }).join("") + "</ul>";
    }).join("");
  }
  function setupNav() {
    var root = document.getElementById("nav-root");
    root.addEventListener("click", function (e) {
      var tw = e.target.closest(".nav-twisty");
      if (tw) { toggleLi(tw.closest("li")); return; }
      if (e.target.closest(".nav-link")) closeDrawer();
    });
    root.addEventListener("keydown", navKeys);
  }
  function setOpen(li, open) {
    if (!li || !li.hasAttribute("data-collapsed")) return;
    li.setAttribute("data-collapsed", String(!open));
    var b = li.querySelector(":scope > .nav-row > .nav-twisty"), a = li.querySelector(":scope > .nav-row > .nav-link");
    if (b) b.setAttribute("aria-expanded", String(open));
    if (a) a.setAttribute("aria-expanded", String(open));
    var key = li.getAttribute("data-key");
    if (open) expanded[key] = 1; else delete expanded[key];
    store.set("ms51-course-nav", JSON.stringify(expanded));
  }
  function toggleLi(li) { setOpen(li, li.getAttribute("data-collapsed") === "true"); }
  function visibleLinks() {
    return Array.prototype.filter.call(document.querySelectorAll("#nav-root .nav-link"), function (a) { return a.offsetParent !== null; });
  }
  function navKeys(e) {
    var a = e.target.closest(".nav-link"); if (!a) return;
    var links = visibleLinks(), i = links.indexOf(a), li = a.closest("li");
    var go = function (el) { if (el) { links.forEach(function (x) { x.tabIndex = -1; }); el.tabIndex = 0; el.focus(); } };
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); go(links[i + 1]); break;
      case "ArrowUp": e.preventDefault(); go(links[i - 1]); break;
      case "Home": e.preventDefault(); go(links[0]); break;
      case "End": e.preventDefault(); go(links[links.length - 1]); break;
      case "ArrowRight":
        if (li.getAttribute("data-collapsed") === "true") { e.preventDefault(); setOpen(li, true); }
        else if (li.hasAttribute("data-collapsed")) { e.preventDefault(); go(visibleLinks()[i + 1]); }
        break;
      case "ArrowLeft":
        e.preventDefault();
        if (li.getAttribute("data-collapsed") === "false") setOpen(li, false);
        else { var p = li.parentElement.closest("li"); if (p) go(p.querySelector(":scope > .nav-row > .nav-link")); }
        break;
      case " ":
        if (li.hasAttribute("data-collapsed")) { e.preventDefault(); toggleLi(li); }
        break;
    }
  }
  function markNav(route) {
    var links = document.querySelectorAll("#nav-root .nav-link");
    var cur = null;
    links.forEach(function (a) {
      a.removeAttribute("aria-current"); a.classList.remove("in-path"); a.tabIndex = -1;
      if (a.getAttribute("data-route") === route) cur = a;
    });
    if (cur) {
      cur.setAttribute("aria-current", "page"); cur.tabIndex = 0;
      var li = cur.closest("li").parentElement.closest("li");
      while (li) { setOpen(li, true); var a2 = li.querySelector(":scope > .nav-row > .nav-link"); if (a2) a2.classList.add("in-path"); li = li.parentElement.closest("li"); }
      var sb = document.getElementById("sidebar"), r = cur.getBoundingClientRect(), sr = sb.getBoundingClientRect();
      if (r.top < sr.top || r.bottom > sr.bottom) cur.scrollIntoView({ block: "center" });
    } else {
      var first = document.querySelector("#nav-root .nav-link"); if (first) first.tabIndex = 0;
    }
  }

  /* ============================================================ ROUTER */
  function ctxBlock(title, body) { return '<section class="ctx-section"><h2>' + title + "</h2>" + body + "</section>"; }
  function pager(prev, next) {
    return '<nav class="pager" aria-label="' + t("Previous / next", "Trang trước / sau") + '">' +
      (prev ? '<a class="prev" href="' + prev[0] + '"><small>← ' + t("Previous", "Trước") + "</small>" + esc(prev[1]) + "</a>" : "<span></span>") +
      (next ? '<a class="next" href="' + next[0] + '"><small>' + t("Next", "Tiếp") + " →</small>" + esc(next[1]) + "</a>" : "") + "</nav>";
  }
  function crumbs(list, title) {
    var items = [["#/", t("Overview", "Tổng quan")]].concat(list || []);
    return '<nav class="breadcrumb" aria-label="Breadcrumb"><ol>' +
      items.map(function (c) { return '<li><a href="' + c[0] + '">' + esc(c[1]) + "</a></li>"; }).join("") +
      '<li aria-current="page">' + esc(title) + "</li></ol></nav>";
  }
  function slug(s) {
    return norm(s).text.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "section";
  }

  function resolve(hash) {
    var h = (hash || "").replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    if (!parts.length) return { key: "home", def: PAGES.home, route: "#/" };
    if (parts[0] === "home") return { key: "home", def: PAGES.home, route: "#/", anchor: parts[1] || null };
    if (parts[0] === "part") return { route: "#/part/" + parts[1], dyn: renderPart(parts[1]), anchor: parts[2] || null };
    if (parts[0] === "chapter") return { route: "#/chapter/" + parts[1], dyn: renderChapter(parts[1]), anchor: parts[2] || null };
    if (parts[0] === "lesson") return { route: "#/lesson/" + parts[1], dyn: renderLesson(parts[1]), anchor: parts[2] || null };
    var key = parts[0] + "/" + (parts[1] || "");
    if (PAGES[key]) return { key: key, def: PAGES[key], route: "#/" + key, anchor: parts[2] || null };
    return { notFound: true, route: "#/" + h };
  }

  function render(keepScroll) {
    D.lang = lang;
    var res = resolve(location.hash);
    var content = document.getElementById("content"), ctx = document.getElementById("context");
    var title, html, ctxHtml = "", crumbList = [], after = null, noToc = false;
    if (res.notFound || (res.dyn === null)) {
      title = t("Not found", "Không tìm thấy");
      html = "<h1>" + t("Page not found", "Không tìm thấy trang") + "</h1><p>" + t("The path ", "Đường dẫn ") + "<code>" + esc(res.route) + "</code> " + t("does not exist.", "không tồn tại.") + ' <a href="#/">' + t("Back to the overview", "Về trang tổng quan") + "</a>.</p>";
    } else if (res.dyn) {
      title = res.dyn.title; html = res.dyn.html; ctxHtml = res.dyn.ctx || ""; crumbList = res.dyn.crumbs || []; noToc = !!res.dyn.noToc;
    } else {
      var d = res.def;
      title = d.title(); html = d.render(); ctxHtml = d.ctx ? d.ctx() : ""; after = d.after;
      if (res.key.indexOf("analysis/") === 0) crumbList = [["#/analysis/architecture", t("Analysis", "Phân tích")]];
      else if (res.key.indexOf("view/") === 0) crumbList = [["#/view/tree", "Course Structure Views"]];
      else if (res.key.indexOf("ref/") === 0) crumbList = [["#/ref/template", t("Reference", "Tham chiếu")]];
    }
    content.innerHTML = (res.key === "home" ? "" : crumbs(crumbList, title)) + html +
      '<footer class="site-footer">' + esc(C.meta.title) + " · " + esc(tx(C.meta.phase)) + " v" + esc(C.meta.version) + " · " + esc(C.meta.date) + " · " + t("Runs fully offline.", "Chạy hoàn toàn offline.") + "</footer>";

    var used = {}, toc = [], base = res.route === "#/" ? "#/home" : res.route;
    content.querySelectorAll("h2, h3").forEach(function (hEl) {
      if (!hEl.id) { var s = slug(hEl.textContent), k = s, n = 2; while (used[k]) k = s + "-" + n++; hEl.id = k; }
      used[hEl.id] = 1;
      if (!hEl.closest(".disclosure")) toc.push('<li class="lvl-' + hEl.tagName[1] + '"><a href="' + base + "/" + hEl.id + '" data-anchor="' + hEl.id + '">' + esc(hEl.textContent) + "</a></li>");
    });
    var tocHtml = (!noToc && toc.length > 1) ? '<section class="ctx-section ctx-toc-section"><h2>' + t("On this page", "Trên trang này") + '</h2><ul class="ctx-toc">' + toc.join("") + "</ul></section>" : "";
    ctx.innerHTML = tocHtml + ctxHtml;
    ctx.hidden = !ctx.innerHTML.trim();

    highlightAll(content);
    if (after) after(content);
    markNav(res.route);
    document.title = title + " · MS51 Course Review";

    if (keepScroll === true) return;
    var target = res.anchor ? document.getElementById(decodeURIComponent(res.anchor)) : null;
    if (target) {
      target.scrollIntoView({ block: "start" });
      if (target.tagName === "TR") { target.style.outline = "3px solid var(--focus)"; setTimeout(function () { target.style.outline = ""; }, 1800); }
    } else {
      window.scrollTo(0, 0);
      if (render.count++) { var h1 = content.querySelector("h1"); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); } }
    }
  }
  render.count = 0;

  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-anchor]"); if (!a) return;
    var el = document.getElementById(a.getAttribute("data-anchor"));
    if (el) { e.preventDefault(); el.scrollIntoView({ block: "start" }); history.replaceState(null, "", a.getAttribute("href")); }
  });

  /* ============================================================ SEARCH */
  /* Diacritic-insensitive normalisation with a position map back to the original string */
  function norm(s) {
    var text = "", map = [];
    for (var i = 0; i < s.length; i++) {
      var c = s[i].normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
      for (var j = 0; j < c.length; j++) { text += c[j]; map.push(i); }
    }
    return { text: text, map: map };
  }
  /* Index entries hold bilingual values; both languages are searchable, the current one is displayed. */
  var INDEX = [];
  function addIdx(type, title, route, body, snip) {
    INDEX.push({ type: type, title: title, route: route, nt: norm(both(title)).text, nb: norm(body || "").text, snip: snip || "" });
  }
  function buildIndex() {
    INDEX = [];
    var T = function (en, vi) { return { en: en, vi: vi }; };
    C.parts.forEach(function (p) { addIdx("Part", { en: "Part " + p.num + " · " + p.title.en, vi: "Part " + p.num + " · " + p.title.vi }, "#/part/" + p.id, both(p.summary), p.summary); });
    chIds.forEach(function (id) {
      var c = ch(id);
      var perNames = Object.keys(c.per).map(function (k) { return perById[k].name; }).join(" ");
      addIdx("Chapter", { en: "Ch " + c.num + " · " + c.title.en, vi: "Ch " + c.num + " · " + c.title.vi }, "#/chapter/" + id,
        [both(c.scope), c.kw.join(" "), perNames, c.objectives.map(both).join(" "), (C.pinPlan[id] || []).join(" ")].join(" "), c.scope);
      (c.lessons || []).forEach(function (l) {
        addIdx("Lesson", { en: "Lesson " + l.num + " · " + l.title.en, vi: "Lesson " + l.num + " · " + l.title.vi }, "#/lesson/" + l.id,
          [(l.kw || []).join(" "), (l.pins || []).join(" "), lessonText(l)].join(" "), l.overview && l.overview[0] && l.overview[0].v ? stripL(l.overview[0].v) : "");
      });
    });
    C.peripherals.forEach(function (p) { addIdx(T("Peripheral", "Ngoại vi"), p.name, "#/analysis/peripherals/per-" + p.id, p.group + " " + (C.periphFacts[p.id] || []).map(function (f) { return both(f[0]); }).join(" "), p.ds + " · " + p.trm); });
    C.pins.forEach(function (p) { addIdx("Pin", p.name + " (pin " + p.pin + ")", "#/analysis/pins/" + pinId(p.name), p.af.join(" ") + " " + p.board + " " + p.rules.map(both).join(" "), p.board + (p.af.length ? " · " + p.af.join(", ") : "")); });
    C.conflicts.forEach(function (cf) { addIdx(T("Conflict", "Xung đột"), { en: cf.id + " · " + cf.title.en, vi: cf.id + " · " + cf.title.vi }, "#/analysis/pins/" + cf.id, both(cf.detail) + " " + both(cf.rule) + " " + cf.pins.join(" "), cf.rule); });
    C.gaps.forEach(function (g) { addIdx("Gap", { en: g.id + " · " + g.title.en, vi: g.id + " · " + g.title.vi }, "#/analysis/gaps/" + g.id, both(g.detail) + " " + both(g.decision), g.decision); });
    C.capabilities.forEach(function (c) { addIdx(T("Capability", "Năng lực"), c.cap, "#/view/ms51", both(c.why) + " " + perById[c.per].name, c.why); });
    C.hardware.concat(C.external).forEach(function (h) { addIdx(T("Hardware", "Phần cứng"), h.name, "#/analysis/hardware", (h.conn || "") + " " + both(h.note), h.conn || h.note); });
    C.lessonTemplate.forEach(function (s) { addIdx("Lesson Template", s.name, "#/ref/template", both(s.desc), s.desc); });
    navModel().forEach(function (sec) {
      if (sec.curriculum) return;
      sec.items.forEach(function (it) { addIdx(sec.title, it.label, it.r, sec.title, sec.title); });
    });
  }
  function search(q) {
    var toks = norm(q).text.split(/\s+/).filter(Boolean);
    if (!toks.length) return [];
    var res = [];
    INDEX.forEach(function (e) {
      var score = 0;
      for (var i = 0; i < toks.length; i++) {
        var tk = toks[i], inT = e.nt.indexOf(tk), inB = e.nb.indexOf(tk);
        if (inT < 0 && inB < 0) return;
        score += inT === 0 ? 12 : inT > 0 ? 8 : 2;
      }
      if (e.type === "Chapter" || e.type === "Part") score += 2;
      res.push({ e: e, s: score });
    });
    res.sort(function (a, b) { return b.s - a.s || tx(a.e.title).localeCompare(tx(b.e.title)); });
    return res.slice(0, 14).map(function (r) { return r.e; });
  }
  function markTitle(title, toks) {
    var n = norm(title), marks = new Array(title.length).fill(false);
    toks.forEach(function (tk) {
      var k = n.text.indexOf(tk);
      while (k >= 0) { for (var j = k; j < k + tk.length; j++) marks[n.map[j]] = true; k = n.text.indexOf(tk, k + tk.length); }
    });
    var out = "", open = false;
    for (var i = 0; i < title.length; i++) {
      if (marks[i] && !open) { out += "<mark>"; open = true; }
      if (!marks[i] && open) { out += "</mark>"; open = false; }
      out += esc(title[i]);
    }
    return out + (open ? "</mark>" : "");
  }
  function setupSearch() {
    var input = document.getElementById("search-input"), list = document.getElementById("search-results");
    var items = [], sel = -1;
    function close() { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); sel = -1; }
    function select(i) {
      var lis = list.querySelectorAll("li[role=option]");
      lis.forEach(function (li, k) { li.setAttribute("aria-selected", String(k === i)); });
      sel = i;
      if (lis[i]) { input.setAttribute("aria-activedescendant", lis[i].id); lis[i].scrollIntoView({ block: "nearest" }); }
    }
    function update() {
      var q = input.value.trim();
      if (!q) { close(); return; }
      items = search(q);
      var toks = norm(q).text.split(/\s+/).filter(Boolean);
      list.innerHTML = items.length ? items.map(function (e, i) {
        var snip = tx(e.snip);
        return '<li role="option" id="sr-' + i + '" aria-selected="false"><a href="' + e.route + '" tabindex="-1"><span class="sr-type">' + esc(tx(e.type)) + '</span><span class="sr-title">' + markTitle(tx(e.title), toks) + "</span>" +
          (snip ? '<span class="sr-snip">' + esc(snip.length > 110 ? snip.slice(0, 109) + "…" : snip) + "</span>" : "") + "</a></li>";
      }).join("") : '<li class="search-empty" role="presentation">' + t("No results for “", "Không có kết quả cho “") + esc(q) + "”.</li>";
      list.hidden = false; input.setAttribute("aria-expanded", "true"); sel = -1;
      if (items.length) select(0);
    }
    input.addEventListener("input", update);
    input.addEventListener("focus", function () { if (input.value.trim()) update(); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); if (items.length) select(Math.min(sel + 1, items.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (items.length) select(Math.max(sel - 1, 0)); }
      else if (e.key === "Enter") { if (items[sel]) { e.preventDefault(); location.hash = items[sel].route; close(); input.blur(); } }
      else if (e.key === "Escape") { if (!list.hidden) { close(); } else { input.value = ""; input.blur(); } }
    });
    list.addEventListener("mousedown", function (e) { e.preventDefault(); });
    list.addEventListener("click", function (e) { var a = e.target.closest("a"); if (a) { close(); input.blur(); } });
    input.addEventListener("blur", function () { setTimeout(close, 120); });
    document.addEventListener("keydown", function (e) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      var typing = /INPUT|TEXTAREA|SELECT/.test(tag);
      if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K"))) { e.preventDefault(); input.focus(); input.select(); }
      else if (e.key === "Escape" && document.body.classList.contains("nav-open")) closeDrawer(true);
    });
  }

  /* ============================================================ THEME */
  var THEME_KEY = "ms51-course-theme";
  var ICONS = {
    auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    dark: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'
  };
  function themeLabel(k) { return { auto: t("Auto", "Tự động"), light: t("Light", "Sáng"), dark: t("Dark", "Tối") }[k]; }
  var themeState = "auto";
  function currentTheme() { var s = store.get(THEME_KEY); return s === "light" || s === "dark" ? s : "auto"; }
  function applyTheme(k) {
    if (k === "auto") { document.documentElement.removeAttribute("data-theme"); store.del(THEME_KEY); }
    else { document.documentElement.setAttribute("data-theme", k); store.set(THEME_KEY, k); }
    document.getElementById("theme-icon").innerHTML = ICONS[k];
    document.getElementById("theme-label").textContent = themeLabel(k);
    var sys = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? t("dark", "tối") : t("light", "sáng");
    document.getElementById("theme-toggle").setAttribute("aria-label", t("Theme: ", "Giao diện: ") + themeLabel(k) + (k === "auto" ? t(" (system is ", " (hệ thống đang ") + sys + ")" : "") + t(". Click to change.", ". Bấm để đổi."));
  }
  function setupTheme() {
    var btn = document.getElementById("theme-toggle"), order = ["auto", "light", "dark"];
    themeState = currentTheme(); applyTheme(themeState);
    btn.addEventListener("click", function () { themeState = order[(order.indexOf(themeState) + 1) % 3]; applyTheme(themeState); });
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var onChange = function () { if (themeState === "auto") applyTheme("auto"); };
      if (mq.addEventListener) mq.addEventListener("change", onChange); else if (mq.addListener) mq.addListener(onChange);
    }
  }

  /* ============================================================ LANGUAGE */
  function applyChrome() {
    document.documentElement.setAttribute("lang", lang);
    var set = function (id, attr, val) { var el = document.getElementById(id); if (el) { if (attr) el.setAttribute(attr, val); else el.textContent = val; } };
    set("skip-link", null, t("Skip to content", "Bỏ qua tới nội dung"));
    set("nav-toggle", "aria-label", t("Open navigation", "Mở mục lục"));
    set("brand", "aria-label", t("Course home", "Trang chủ khóa học"));
    set("search-label", null, t("Search the course", "Tìm kiếm trong khóa học"));
    set("search-input", "placeholder", t("Search chapters, peripherals, pins, keywords…", "Tìm chương, ngoại vi, pin, từ khóa…"));
    set("search-results", "aria-label", t("Search results", "Kết quả tìm kiếm"));
    set("sidebar", "aria-label", t("Course navigation", "Mục lục khóa học"));
    set("context", "aria-label", t("Context panel", "Thông tin ngữ cảnh"));
    set("lang-label", null, lang === "vi" ? "VI" : "EN");
    set("lang-toggle", "aria-label", t("Language: English. Switch to Vietnamese.", "Ngôn ngữ: Tiếng Việt. Chuyển sang tiếng Anh."));
    set("lang-toggle", "title", t("Switch to Tiếng Việt", "Switch to English"));
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", t("MS51FB9AE bare-metal firmware self-study course on KIT_VDK v1.0, Curriculum Review version (Part → Chapter).", "Khóa tự học firmware bare-metal MS51FB9AE trên KIT_VDK v1.0, bản Curriculum Review (Part → Chapter)."));
  }
  function setLang(l) {
    lang = l; store.set(LANG_KEY, l); D.lang = l;
    applyChrome(); applyTheme(themeState); renderNav(); buildIndex();
    var input = document.getElementById("search-input"); if (input.value.trim()) input.dispatchEvent(new Event("input"));
    render(true);
  }
  function setupLang() {
    document.getElementById("lang-toggle").addEventListener("click", function () { setLang(lang === "vi" ? "en" : "vi"); });
  }

  /* ============================================================ DRAWER */
  function openDrawer() {
    document.body.classList.add("nav-open");
    document.getElementById("nav-toggle").setAttribute("aria-expanded", "true");
    var cur = document.querySelector('#nav-root .nav-link[aria-current="page"]') || document.querySelector("#nav-root .nav-link");
    if (cur) cur.focus();
  }
  function closeDrawer(returnFocus) {
    if (!document.body.classList.contains("nav-open")) return;
    document.body.classList.remove("nav-open");
    document.getElementById("nav-toggle").setAttribute("aria-expanded", "false");
    if (returnFocus) document.getElementById("nav-toggle").focus();
  }
  function setupDrawer() {
    document.getElementById("nav-toggle").addEventListener("click", function () {
      if (document.body.classList.contains("nav-open")) closeDrawer(true); else openDrawer();
    });
    document.getElementById("backdrop").addEventListener("click", function () { closeDrawer(true); });
  }

  /* ============================================================ BOOT */
  D.lang = lang;
  applyChrome();
  renderNav();
  setupNav();
  buildIndex();
  setupSearch();
  setupTheme();
  setupLang();
  setupDrawer();
  window.addEventListener("hashchange", render);
  render();
})();
