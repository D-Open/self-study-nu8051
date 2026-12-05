/*
 * Inline-SVG diagram builders for the Curriculum Review site.
 * Every function returns an SVG string. Colours come from CSS classes
 * (styles.css, "figures (SVG)"), so the diagrams follow light/dark theme.
 * No raster images, no libraries.
 *
 * Language: set Diagrams.lang = "en" | "vi" before building. Text values may
 * be plain strings or {en, vi} objects. Technical terms are never translated.
 */
(function () {
  "use strict";

  var D = { lang: "en" };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* bilingual value -> string in the current language */
  function tx(x) { return (x == null) ? "" : (typeof x === "string" ? x : (x[D.lang] || x.en || "")); }
  function t(en, vi) { return D.lang === "vi" ? vi : en; }

  function svgOpen(w, h, title, desc, extra) {
    var id = "svg" + Math.random().toString(36).slice(2, 8);
    return '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-labelledby="' + id + 't ' + id + 'd"' +
      ' xmlns="http://www.w3.org/2000/svg"' + (extra || "") + ">" +
      '<title id="' + id + 't">' + esc(title) + "</title>" +
      '<desc id="' + id + 'd">' + esc(desc) + "</desc>" +
      '<defs>' +
      '<marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="s-arrow" d="M0 0L10 5L0 10z"/></marker>' +
      '<marker id="aha" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="s-arrow-accent" d="M0 0L10 5L0 10z"/></marker>' +
      "</defs>";
  }
  function trunc(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function text(x, y, s, cls, anchor, extra) {
    return '<text x="' + x + '" y="' + y + '" class="' + (cls || "s-text") + '"' +
      (anchor ? ' text-anchor="' + anchor + '"' : "") + (extra || "") + ">" + esc(s) + "</text>";
  }
  function rect(x, y, w, h, cls, rx) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx == null ? 6 : rx) + '" class="' + cls + '"/>';
  }

  /* Generic box+edge layout helper ----------------------------------- */
  function Layout() { this.nodes = {}; this.out = []; }
  Layout.prototype.box = function (id, x, y, w, h, label, sub, cls) {
    this.nodes[id] = { x: x, y: y, w: w, h: h };
    var s = rect(x, y, w, h, cls || "s-box");
    if (sub) {
      s += text(x + w / 2, y + h / 2 - 3, label, "s-text-b", "middle");
      s += text(x + w / 2, y + h / 2 + 12, sub, "s-text-m", "middle");
    } else {
      s += text(x + w / 2, y + h / 2 + 4.5, label, "s-text-b", "middle");
    }
    this.out.push(s);
  };
  Layout.prototype.edge = function (a, b, cls, label, opts) {
    var A = this.nodes[a], B = this.nodes[b]; opts = opts || {};
    var x1, y1, x2, y2, d;
    if (opts.vertical || Math.abs((A.x + A.w / 2) - (B.x + B.w / 2)) < 4) {
      var down = B.y > A.y;
      x1 = A.x + A.w / 2; y1 = down ? A.y + A.h : A.y;
      x2 = B.x + B.w / 2; y2 = down ? B.y : B.y + B.h;
      d = "M" + x1 + " " + y1 + " C" + x1 + " " + (y1 + y2) / 2 + " " + x2 + " " + (y1 + y2) / 2 + " " + x2 + " " + y2;
    } else {
      var right = B.x > A.x;
      x1 = right ? A.x + A.w : A.x; y1 = A.y + A.h / 2 + (opts.dy1 || 0);
      x2 = right ? B.x : B.x + B.w; y2 = B.y + B.h / 2 + (opts.dy2 || 0);
      var mx = (x1 + x2) / 2;
      d = "M" + x1 + " " + y1 + " C" + mx + " " + y1 + " " + mx + " " + y2 + " " + x2 + " " + y2;
    }
    var marker = (cls === "s-edge-accent") ? "url(#aha)" : "url(#ah)";
    this.out.push('<path d="' + d + '" class="' + (cls || "s-edge") + '" marker-end="' + marker + '"/>');
    if (label) {
      var lx = opts.lx != null ? opts.lx : (x1 + x2) / 2, ly = opts.ly != null ? opts.ly : (y1 + y2) / 2 - 6;
      this.out.push(text(lx, ly, label, opts.lcls || "s-text-m", opts.anchor || "middle"));
    }
  };
  Layout.prototype.raw = function (s) { this.out.push(s); };
  Layout.prototype.toString = function () { return this.out.join(""); };

  /* Dependency depth (stage) of each chapter: longest hard-prerequisite chain */
  D.depths = function (C) {
    var depth = {};
    function dep(id) {
      if (depth[id] != null) return depth[id];
      var d = 0;
      C.chapters[id].prereq.forEach(function (p) { d = Math.max(d, dep(p) + 1); });
      return (depth[id] = d);
    }
    Object.keys(C.chapters).forEach(dep);
    return depth;
  };

  /* 1. KIT block diagram (architecture) -------------------------------- */
  D.boardBlock = function () {
    var L = new Layout();
    L.raw(rect(0, 0, 940, 470, "s-bg", 0));
    L.box("usb", 20, 200, 110, 56, "J1 USB-C", "D+ / D− / VBUS", "s-box");
    L.box("f1", 175, 24, 90, 40, "F1", "fuse", "s-box");
    L.box("ch", 175, 170, 190, 116, "CH551G", "USB-UART · ICP", "s-box-accent");
    L.box("led1", 175, 330, 110, 44, "LED1 BUSY", t("driven by CH551", "CH551 điều khiển"), "s-box-muted");
    L.box("led2", 300, 24, 120, 40, "LED2 POWER", "VDD → R3 → GND", "s-box-muted");
    L.raw(rect(425, 160, 92, 136, "s-box-warn"));
    L.raw(text(471, 150, t("C29 jumper block", "C29 khối jumper"), "s-text-warn", "middle"));
    L.nodes.mcu = { x: 575, y: 110, w: 190, h: 250 };
    L.raw(rect(575, 110, 190, 250, "s-box-accent"));
    L.raw(text(670, 134, "MS51FB9AE", "s-text-b", "middle"));
    L.raw(text(670, 150, "TSSOP20 · HIRC 24 MHz", "s-text-m", "middle"));
    L.box("led3", 805, 120, 120, 50, "LED3 USER", "P1.5 → R4 → GND", "s-box-ok");
    L.box("sw4", 805, 205, 120, 50, "SW4 USER", "P1.2 · 10K pull-up", "s-box-ok");
    L.box("sw3", 805, 290, 120, 50, "SW3", "P2.0/nRESET · RC", "s-box-warn");
    L.box("c5", 575, 400, 90, 44, "Header C5", "10 pin", "s-box");
    L.box("c6", 675, 400, 90, 44, "Header C6", "10 pin", "s-box");

    L.raw('<path d="M75 200 V44 H175" class="s-edge" marker-end="url(#ah)"/>' + text(82, 120, "VBUS", "s-text-m"));
    L.raw('<path d="M265 44 H300" class="s-edge"/>');
    L.raw('<path d="M420 44 H670 V110" class="s-edge" marker-end="url(#ah)"/>' + text(540, 38, "VDD 4.7–5.0 V", "s-text-warn", "middle"));
    L.raw('<path d="M220 64 V170" class="s-edge" marker-end="url(#ah)"/>');
    L.edge("usb", "ch", "s-edge-accent", "D+ / D−", { ly: 220 });
    L.edge("ch", "led1", "s-edge", "", { vertical: true });
    var rows = [
      [186, "CH_TX", "P0.7 · UART0_RXD"], [206, "CH_RX", "P0.6 · UART0_TXD"],
      [236, "ICPDA", "P1.6 · ICPDA"], [256, "ICPCK", "P0.2 · ICPCK"], [276, "RST", "P2.0 · nRESET"]
    ];
    rows.forEach(function (r) {
      L.raw('<path d="M365 ' + r[0] + ' H425" class="s-edge"/>');
      L.raw('<path d="M517 ' + r[0] + ' H575" class="s-edge" marker-end="url(#ah)"/>');
      L.raw(text(471, r[0] + 4, r[1], "s-text-m", "middle"));
      L.raw(text(583, r[0] + 4, r[2], r[2].indexOf("⚠") >= 0 ? "s-text-warn" : "s-text-m"));
    });
    L.raw(text(546, 176, "UART0", "s-text-accent", "middle"));
    L.raw(text(546, 226, "ICP", "s-text-accent", "middle"));
    L.edge("mcu", "led3", "s-edge", "P1.5", { dy1: -90, lx: 785, ly: 140 });
    L.edge("mcu", "sw4", "s-edge", "P1.2", { dy1: -5, lx: 785, ly: 225 });
    L.edge("mcu", "sw3", "s-edge", "P2.0", { dy1: 80, lx: 785, ly: 310 });
    L.raw('<path d="M620 360 V400" class="s-edge"/><path d="M720 360 V400" class="s-edge"/>');
    L.raw(text(30, 455, t("Sources: Hardware Manifest (priority 1); VDD range, C29 jumper role and ICPCK = P0.2 confirmed by the KIT owner.",
      "Nguồn: Hardware Manifest (ưu tiên 1); dải VDD, vai trò jumper của C29 và ICPCK = P0.2 do chủ KIT xác nhận."), "s-text-m"));
    return svgOpen(940, 470, t("KIT_VDK v1.0 block diagram", "Sơ đồ khối KIT_VDK v1.0"),
      t("USB-C connects to CH551G (USB-UART, ICP). CH551 connects to MS51 through UART0 (P0.6/P0.7) and ICP (P1.6, P0.2, nRESET), through jumper block C29. MS51 connects to LED3 (P1.5), SW4 (P1.2), SW3 (P2.0/nRESET) and headers C5/C6.",
        "USB-C nối CH551G (USB-UART, ICP). CH551 nối MS51 qua UART0 (P0.6/P0.7) và ICP (P1.6, P0.2, nRESET), đi qua khối jumper C29. MS51 nối LED3 (P1.5), SW4 (P1.2), SW3 (P2.0/nRESET) và header C5/C6.")) + L + "</svg>";
  };

  /* 2. TSSOP20 pinout / pin conflicts ---------------------------------- */
  /* opts: { mode: "class" | "usage", usage: {pin: count}, bad: [names], marks: {pin: ["cf1",..]}, max } */
  D.pinout = function (pins, opts) {
    opts = opts || {};
    var W = 900, top = 84, sp = 36, H = top + sp * 10 + 50;
    var cx0 = 370, cw = 160;
    var s = svgOpen(W, H, t("MS51FB9AE TSSOP20 pinout on the KIT", "Pinout TSSOP20 của MS51FB9AE trên KIT"),
      t("20 pins: port name, board connection and alternate functions. Colours: green = clean pin, amber = shared pin, grey = power, red = high-severity conflict.",
        "20 chân: tên port, kết nối trên board và chức năng thay thế. Màu: xanh = chân sạch, vàng = chân dùng chung, xám = nguồn, đỏ = xung đột mức cao."));
    s += rect(0, 0, W, H, "s-bg", 0);
    s += text(cx0 + cw / 2, top - 40, "MS51FB9AE · TSSOP20", "s-text-b", "middle");
    s += rect(cx0, top - 26, cw, sp * 10 + 16, "s-chip", 8);
    s += '<circle cx="' + (cx0 + cw / 2) + '" cy="' + (top - 26) + '" r="7" class="s-bg"/>';
    var byNum = {}; pins.forEach(function (p) { byNum[p.pin] = p; });
    for (var i = 1; i <= 20; i++) {
      var p = byNum[i], left = i <= 10;
      var row = left ? i - 1 : 20 - i;
      var y = top + row * sp;
      var px = left ? cx0 - 30 : cx0 + cw;
      var cls = p.cls === "clean" ? "s-pin-clean" : p.cls === "shared" ? "s-pin-shared" : "s-pin-power";
      if (opts.bad && opts.bad.indexOf(p.name) >= 0) cls = "s-pin-bad";
      var tip = p.name + " (pin " + p.pin + ")" + (p.board && p.board !== "—" ? " · " + p.board : "") + (p.af.length ? " · AF: " + p.af.join(", ") : "");
      s += '<g data-pin="' + esc(p.name) + '"><title>' + esc(tip) + "</title>";
      s += rect(px, y - 11, 30, 22, cls, 4);
      s += text(px + 15, y + 4, String(i), "s-text-mono", "middle");
      var inx = left ? cx0 + 8 : cx0 + cw - 8;
      s += text(inx, y + 4, p.name, "s-text-mono", left ? "start" : "end");
      var ox = left ? px - 10 : px + 40, an = left ? "end" : "start";
      var label1 = p.board && p.board !== "—" ? trunc(p.board, 40) : (p.cls === "clean" ? t("clean pin", "chân sạch") : "");
      var label2 = p.af.join(" / ");
      s += text(ox, y - 1, label1, p.cls === "shared" ? "s-text-warn" : "s-text", an);
      s += text(ox, y + 13, trunc(label2, 46), "s-text-m", an);
      if (opts.mode === "usage" && opts.usage) {
        var n = opts.usage[p.name] || 0;
        if (p.cls !== "power") {
          var bx = left ? cx0 + 48 : cx0 + cw - 72;
          var frac = opts.max ? n / opts.max : 0;
          s += rect(bx, y - 7, 24, 14, "s-box", 3);
          s += '<rect x="' + bx + '" y="' + (y - 7) + '" width="' + (24 * frac).toFixed(1) + '" height="14" rx="3" class="s-fill-p1" opacity=".55"/>';
          s += text(bx + 12, y + 4, String(n), "s-text-mono", "middle");
        }
      }
      if (opts.marks && opts.marks[p.name]) {
        var mx = left ? cx0 + 46 : cx0 + cw - 46;
        s += text(mx, y + 4, opts.marks[p.name].join(","), "s-text-bad", left ? "start" : "end");
      }
      s += "</g>";
    }
    s += text(16, H - 16, t("Pins & alternate functions: DS §4.1.1 p13, §4.2 p16–18. Board connections: Hardware Manifest.",
      "Pin & chức năng thay thế: DS §4.1.1 p13, §4.2 p16–18. Kết nối board: Hardware Manifest."), "s-text-m");
    return s + "</svg>";
  };

  /* 3. Dependency graph -------------------------------------------------- */
  D.depGraph = function (C, opts) {
    opts = opts || {};
    var ids = Object.keys(C.chapters).sort();
    var depth = D.depths(C);
    var rows = {}; var maxD = 0;
    ids.forEach(function (id) { (rows[depth[id]] = rows[depth[id]] || []).push(id); maxD = Math.max(maxD, depth[id]); });
    var NW = 176, NH = 46, GX = 16, RH = 78, PAD = 20;
    var maxRow = 0; Object.keys(rows).forEach(function (k) { maxRow = Math.max(maxRow, rows[k].length); });
    var W = PAD * 2 + maxRow * NW + (maxRow - 1) * GX + 60, H = PAD * 2 + (maxD + 1) * RH - (RH - NH) + 24;
    var pos = {};
    Object.keys(rows).forEach(function (k) {
      var r = rows[k], rw = r.length * NW + (r.length - 1) * GX, x0 = (W - 60 - rw) / 2;
      r.forEach(function (id, i) { pos[id] = { x: x0 + i * (NW + GX), y: PAD + k * RH }; });
    });
    var rel = null;
    if (opts.focus) {
      rel = {}; rel[opts.focus] = 1;
      (function up(id) { C.chapters[id].prereq.forEach(function (p) { rel[p] = 1; up(p); }); })(opts.focus);
      (function down(id) { ids.forEach(function (o) { if (C.chapters[o].prereq.indexOf(id) >= 0) { rel[o] = 1; down(o); } }); })(opts.focus);
    }
    var s = svgOpen(W, H, t("Chapter dependency graph", "Đồ thị phụ thuộc giữa các chương"),
      t("Each node is a chapter. Solid arrows come from required prerequisites, dashed arrows from recommended ones. Upper rows come first.",
        "Mỗi nút là một chương. Mũi tên liền đi từ chương tiên quyết bắt buộc, mũi tên đứt từ chương khuyến nghị. Hàng trên học trước."));
    s += rect(0, 0, W, H, "s-bg", 0);
    for (var k = 0; k <= maxD; k++) s += text(W - 12, PAD + k * RH + NH / 2 + 4, "S" + (k + 1), "s-text-m", "end");
    function edge(a, b, soft) {
      var A = pos[a], B = pos[b];
      var x1 = A.x + NW / 2, y1 = A.y + NH, x2 = B.x + NW / 2, y2 = B.y;
      var dim = rel && !(rel[a] && rel[b]) ? " dim" : "";
      if (y2 <= y1) {
        var sx = A.x + NW, ex = B.x + NW;
        return '<path class="s-edge-soft' + dim + '" d="M' + sx + " " + (A.y + NH / 2) + " C" + (sx + 40) + " " + (A.y + NH / 2) + " " + (ex + 40) + " " + (B.y + NH / 2) + " " + ex + " " + (B.y + NH / 2) + '" marker-end="url(#ah)"/>';
      }
      return '<path class="' + (soft ? "s-edge-soft" : "s-edge") + dim + '" d="M' + x1 + " " + y1 + " C" + x1 + " " + (y1 + 30) + " " + x2 + " " + (y2 - 30) + " " + x2 + " " + y2 + '" marker-end="url(#ah)"/>';
    }
    ids.forEach(function (id) {
      var ch = C.chapters[id];
      ch.prereq.forEach(function (p) { s += edge(p, id, false); });
      (ch.soft || []).forEach(function (p) { s += edge(p, id, true); });
    });
    ids.forEach(function (id) {
      var ch = C.chapters[id], P = pos[id];
      var cls = "s-node s-node-" + ch.part;
      var g = rel ? (rel[id] ? (id === opts.focus ? ' class="hl"' : "") : ' class="dim"') : "";
      s += '<a href="#/chapter/' + id + '"' + g + '><title>' + esc(ch.num + " " + tx(ch.title)) + "</title>";
      s += rect(P.x, P.y, NW, NH, cls, 8);
      s += '<rect x="' + P.x + '" y="' + P.y + '" width="6" height="' + NH + '" rx="3" class="s-fill-' + ch.part + '"/>';
      s += text(P.x + 14, P.y + 18, "Ch " + ch.num, "s-text-accent");
      s += text(P.x + 14, P.y + 35, trunc(tx(ch.title), 24), "s-text");
      s += "</a>";
    });
    s += text(PAD, H - 10, t("Solid: required · Dashed: recommended · Border colour: Part · S = stage · Click a node to open the chapter.",
      "Liền: bắt buộc · Đứt: khuyến nghị · Màu viền: Part · S = stage · Bấm nút để mở chương."), "s-text-m");
    return s + "</svg>";
  };

  /* 4. Curriculum hierarchy --------------------------------------------- */
  D.hierarchy = function (C) {
    var RH = 28, GAP = 12, top = 20;
    var rows = 0; C.parts.forEach(function (p) { rows += p.chapters.length; });
    var H = top * 2 + rows * RH + (C.parts.length - 1) * GAP;
    var W = 900;
    var s = svgOpen(W, H, t("Curriculum tree", "Cây chương trình học"),
      t("The course has " + C.parts.length + " Parts and " + rows + " Chapters. Lessons are added after review.",
        "Khóa học gồm " + C.parts.length + " Part và " + rows + " Chapter. Lesson được thêm sau khi review."));
    s += rect(0, 0, W, H, "s-bg", 0);
    var rootY = H / 2;
    s += rect(16, rootY - 30, 170, 60, "s-box-accent", 10);
    s += text(101, rootY - 4, "MS51FB9AE Course", "s-text-b", "middle");
    s += text(101, rootY + 14, C.parts.length + " Part · " + rows + " Chapter", "s-text-m", "middle");
    var y = top;
    C.parts.forEach(function (p) {
      var n = p.chapters.length, py = y + (n * RH) / 2;
      s += '<path class="s-edge" d="M186 ' + rootY + " C230 " + rootY + " 230 " + py + " 270 " + py + '"/>';
      s += '<a href="#/part/' + p.id + '"><title>Part ' + esc(p.num + " " + tx(p.title)) + "</title>";
      s += rect(270, py - 17, 220, 34, "s-node s-node-" + p.id, 8);
      s += '<rect x="270" y="' + (py - 17) + '" width="6" height="34" rx="3" class="s-fill-' + p.id + '"/>';
      s += text(284, py + 4.5, "Part " + p.num + " · " + trunc(tx(p.title), 22), "s-text-b");
      s += "</a>";
      p.chapters.forEach(function (cid, i) {
        var ch = C.chapters[cid], cy = y + i * RH + RH / 2;
        s += '<path class="s-edge" d="M490 ' + py + " C520 " + py + " 520 " + cy + " 548 " + cy + '"/>';
        s += '<a href="#/chapter/' + cid + '"><title>' + esc(ch.num + " " + tx(ch.title)) + "</title>";
        s += rect(548, cy - 12, 336, 24, "s-node", 6);
        s += text(558, cy + 4.5, ch.num, "s-text-accent");
        s += text(588, cy + 4.5, trunc(tx(ch.title), 42), "s-text");
        s += "</a>";
      });
      y += n * RH + GAP;
    });
    return s + "</svg>";
  };

  /* 5. Peripheral relationships ------------------------------------------ */
  D.periphRelations = function () {
    var L = new Layout(), W = 960, H = 540;
    L.raw(rect(0, 0, W, H, "s-bg", 0));
    L.raw(text(20, 18, t("Clock & data paths", "Clock & đường dữ liệu"), "s-text-accent"));
    L.box("hirc", 20, 40, 150, 46, "HIRC", "16 MHz (reset) / 24 MHz", "s-box-accent");
    L.box("eclk", 20, 120, 150, 46, "ECLK / OSCIN", t("not on the KIT", "không có trên KIT"), "s-box-muted");
    L.box("fsys", 215, 80, 130, 46, "FSYS", "system clock", "s-box-accent");
    L.box("clko", 215, 160, 130, 40, "CLKO → P1.1", "", "s-box");
    L.box("icp", 215, 240, 130, 46, "IC0–IC7", t("9 pins → capture", "9 chân → capture"), "s-box");
    L.raw('<path d="M385 30 V335" class="s-edge-accent"/>' + text(378, 30, "FSYS", "s-text-accent", "end"));
    L.raw('<path d="M345 103 H385" class="s-edge-accent"/>');
    [["t01", 20, "Timer0 / Timer1"], ["t2", 75, "Timer2 + Capture"], ["t3", 130, "Timer3"], ["pwm", 185, "PWM0"], ["spi", 240, "SPI0"], ["i2c", 295, "I2C0"]].forEach(function (c) {
      L.box(c[0], 410, c[1], 150, 40, c[2], "", "s-box");
      L.raw('<path d="M385 ' + (c[1] + 20) + ' H410" class="s-edge-accent" marker-end="url(#aha)"/>');
    });
    L.box("uart", 615, 75, 150, 46, "UART0 / UART1", t("baud from T1 or T3", "baud từ T1 hoặc T3"), "s-box-ok");
    L.box("stadc", 615, 150, 150, 40, t("STADC pin", "Chân STADC"), "P0.4 / [P1.3]", "s-box");
    L.box("adc", 615, 220, 150, 46, "ADC 12-bit", t("8 channels + VBG", "8 kênh + VBG"), "s-box-ok");
    L.edge("hirc", "fsys", "s-edge-accent");
    L.edge("eclk", "fsys", "s-edge-soft");
    L.edge("fsys", "clko", "s-edge", "", { vertical: true });
    L.edge("icp", "t2", "s-edge");
    L.edge("t01", "uart", "s-edge", "", { dy2: -10 });
    L.edge("t3", "uart", "s-edge", "", { dy2: 10 });
    L.edge("pwm", "adc", "s-edge", "trigger", { dy2: -8, ly: 204, lx: 588 });
    L.edge("stadc", "adc", "s-edge", "", { vertical: true });
    L.raw('<line x1="20" x2="' + (W - 20) + '" y1="352" y2="352" class="s-grid"/>');
    L.raw(text(20, 374, "Wake-up & reset", "s-text-accent"));
    L.box("lirc", 20, 410, 150, 46, "LIRC", "10 kHz", "s-box-accent");
    L.box("wkt", 215, 385, 130, 40, "WKT", "", "s-box");
    L.box("wdt", 215, 445, 130, 46, "WDT", "reset / int / wake", "s-box");
    L.box("pint", 410, 385, 150, 40, "Pin interrupt", "", "s-box");
    L.box("bod", 410, 445, 150, 46, "BOD / LVR / POR", "", "s-box");
    L.box("wake", 615, 382, 170, 46, "Wake-up", "Idle / Power-down", "s-box-warn");
    L.box("rst", 615, 445, 170, 46, "Reset", "", "s-box-bad");
    L.edge("lirc", "wkt", "s-edge-accent");
    L.edge("lirc", "wdt", "s-edge-accent");
    L.edge("pint", "wake", "s-edge", "", { dy2: 4 });
    L.edge("bod", "rst", "s-edge");
    L.raw('<path d="M345 395 C375 395 375 372 405 372 H585 C600 372 600 392 615 394" class="s-edge" marker-end="url(#ah)"/>');
    L.raw('<path d="M345 480 C375 480 375 506 405 506 H585 C600 506 600 484 615 480" class="s-edge" marker-end="url(#ah)"/>');
    L.raw(text(805, 400, t("wake sources: pin int,", "nguồn wake: pin int,"), "s-text-m"));
    L.raw(text(805, 416, "WKT, WDT (DS §2)", "s-text-m"));
    L.raw(text(20, H - 10, t("Sources: DS §2 p8–10, §6.5 p24; TRM §6.7.1 p262 (WKT), TRM p56 (SMOD, Timer1 baud). ECLK: out of KIT scope.",
      "Nguồn: DS §2 p8–10, §6.5 p24; TRM §6.7.1 p262 (WKT), TRM p56 (SMOD, Timer1 baud). ECLK: ngoài phạm vi KIT."), "s-text-m"));
    return svgOpen(W, H, t("MS51 peripheral relationships", "Quan hệ giữa các ngoại vi MS51"),
      t("HIRC feeds FSYS to the timers, PWM, SPI and I2C; Timer1/Timer3 are UART baud sources; PWM and STADC trigger the ADC; IC pins feed Timer2 capture. LIRC clocks WKT and WDT; pin interrupt, WKT and WDT wake the MCU; WDT and BOD cause resets.",
        "HIRC cấp FSYS cho timer, PWM, SPI, I2C; Timer1/Timer3 làm nguồn baud UART; PWM và STADC trigger ADC; chân IC cấp capture cho Timer2. LIRC cấp clock cho WKT và WDT; pin interrupt, WKT, WDT đánh thức MCU; WDT và BOD gây reset.")) + L + "</svg>";
  };

  /* 6. Timer comparison matrix ------------------------------------------- */
  D.timerMatrix = function () {
    var cols = [["Timer", 90], [t("Width", "Độ rộng"), 140], [t("Clock source", "Nguồn clock"), 210], [t("Main functions", "Chức năng chính"), 300], [t("Pins on the KIT", "Chân trên KIT"), 180], [t("Chapter", "Chương"), 70]];
    var rows = [
      ["Timer0", "16-bit", t("FSYS/12 or FSYS", "FSYS/12 hoặc FSYS"), "Timer/counter, toggle output", "T0 = P0.5", "14"],
      ["Timer1", "16-bit", t("FSYS/12 or FSYS", "FSYS/12 hoặc FSYS"), "Timer/counter, toggle, UART0 baud", "T1 = P0.0", "14, 17"],
      ["Timer2", "16-bit up", t("FSYS + 8-step prescaler", "FSYS + prescaler 8 mức"), t("Compare/auto-reload, 3-ch capture", "Compare/auto-reload, capture 3 kênh"), "IC0–IC7; IC0 = SW4", "15"],
      ["Timer3", "16-bit auto-reload", "FSYS + T3PS[2:0]", "Tick, UART0/UART1 baud", "—", "16, 17"],
      ["WDT", "6-bit", "LIRC 10 kHz", "Reset/interrupt, 6.40 ms–1.638 s, wake", "—", "22"],
      ["WKT", "8-bit auto-reload", "LIRC, prescale 1/1–1/2048", t("Periodic wake-up", "Wake-up định kỳ"), "—", "24"],
      ["PWM0", "16-bit", t("≤ 24 MHz (details: TRM §6.11)", "≤ 24 MHz (chi tiết: TRM §6.11)"), t("6 ch, dead-time, brake, ADC trigger", "6 kênh, dead-time, brake, ADC trigger"), t("5/6 ch (CH0 forbidden)", "5/6 kênh (cấm CH0)"), "20"]
    ];
    var W = 0; cols.forEach(function (c) { W += c[1]; }); W += 20;
    var RH = 34, HH = 36, H = HH + rows.length * RH + 46;
    var s = svgOpen(W, H, t("MS51 timer comparison matrix", "Bảng so sánh timer của MS51"),
      t("Compares Timer0, Timer1, Timer2, Timer3, WDT, WKT and PWM0 by width, clock source, function, pins on the KIT and chapter.",
        "So sánh Timer0, Timer1, Timer2, Timer3, WDT, WKT và PWM0 theo độ rộng, nguồn clock, chức năng, chân trên KIT và chương."));
    s += rect(0, 0, W, H, "s-bg", 0);
    s += rect(10, 10, W - 20, HH, "s-box-accent", 6);
    var x = 10;
    cols.forEach(function (c) { s += text(x + 10, 10 + HH / 2 + 4.5, c[0], "s-text-b"); x += c[1]; });
    rows.forEach(function (r, i) {
      var y = 10 + HH + i * RH;
      if (i % 2 === 1) s += rect(10, y, W - 20, RH, "s-box", 0);
      x = 10;
      r.forEach(function (v, j) {
        var cls = j === 0 ? "s-text-b" : (j === 4 && /CH0|SW4/.test(v) ? "s-text-warn" : "s-text");
        s += text(x + 10, y + RH / 2 + 4.5, trunc(v, Math.floor(cols[j][1] / 6.6)), cls);
        x += cols[j][1];
      });
      s += '<line x1="10" x2="' + (W - 10) + '" y1="' + (y + RH) + '" y2="' + (y + RH) + '" class="s-grid"/>';
    });
    s += text(12, H - 16, t("Sources: DS §2 p8–9, §6.5 p24, §6.6 p25; TRM §6.7.1 p262 (WKT 8-bit), TRM p56 (Timer1 UART0 baud).",
      "Nguồn: DS §2 p8–9, §6.5 p24, §6.6 p25; TRM §6.7.1 p262 (WKT 8-bit), TRM p56 (Timer1 baud UART0)."), "s-text-m");
    return s + "</svg>";
  };

  /* 7. Learning progression: chapters placed on dependency stages ---------- */
  D.progression = function (C, mode) {
    if (mode === "std" || mode === "sprint") return D.weekPlan(C, mode === "sprint" ? 0.5 : 1);
    var ids = Object.keys(C.chapters).sort();
    var depth = D.depths(C), maxD = 0;
    ids.forEach(function (id) { maxD = Math.max(maxD, depth[id]); });
    var stages = maxD + 1;
    var LW = 260, SW = 46, RH = 22, top = 44, W = LW + stages * SW + 30, H = top + ids.length * RH + 40;
    var s = svgOpen(W, H, t("Learning progression by stage", "Tiến trình học theo stage"),
      t("Each row is a chapter. Its mark sits on the earliest stage at which all required prerequisites are done.",
        "Mỗi hàng là một chương. Dấu đặt ở stage sớm nhất mà mọi chương tiên quyết bắt buộc đã xong."));
    s += rect(0, 0, W, H, "s-bg", 0);
    for (var k = 0; k < stages; k++) {
      var gx = LW + k * SW;
      s += '<line x1="' + gx + '" x2="' + gx + '" y1="' + (top - 8) + '" y2="' + (H - 34) + '" class="s-grid"/>';
      s += text(gx + SW / 2, top - 14, "S" + (k + 1), "s-text-m", "middle");
    }
    ids.forEach(function (id, i) {
      var ch = C.chapters[id], y = top + i * RH, d = depth[id];
      s += '<a href="#/chapter/' + id + '"><title>' + esc("Ch " + ch.num + " · " + tx(ch.title) + " · S" + (d + 1)) + "</title>";
      s += text(LW - 10, y + 15, "Ch " + ch.num + " " + trunc(tx(ch.title), 28), "s-text", "end");
      s += '<rect x="' + (LW + d * SW + 6) + '" y="' + (y + 3) + '" width="' + (SW - 12) + '" height="' + (RH - 6) + '" rx="4" class="s-fill-' + ch.part + '"/>';
      s += "</a>";
    });
    s += text(16, H - 12, t("Stage = length of the longest required-prerequisite chain. v2 sets no time budget, so no hours are shown.",
      "Stage = độ dài chuỗi tiên quyết bắt buộc dài nhất. v2 không quy định thời lượng nên không hiển thị số giờ."), "s-text-m");
    return s + "</svg>";
  };

  /* 7b. Week plan (Gantt): chapters in order, f = pace factor (1 standard, 0.5 sprint) */
  D.weekPlan = function (C, f) {
    var ids = Object.keys(C.chapters).sort();
    var total = 0; ids.forEach(function (id) { total += C.chapters[id].w * f; });
    var weeks = Math.ceil(total - 1e-9);
    var LW = 260, PW = 640, RH = 22, top = 44, W = LW + PW + 50, H = top + ids.length * RH + 40;
    var sx = PW / weeks;
    var s = svgOpen(W, H, t("Week plan", "Kế hoạch theo tuần"),
      t("Each bar is a chapter, placed one after another in prerequisite order; the horizontal axis is study weeks. Total " + weeks + " weeks.",
        "Mỗi thanh là một chương, xếp nối tiếp theo thứ tự tiên quyết; trục ngang là tuần học. Tổng " + weeks + " tuần."));
    s += rect(0, 0, W, H, "s-bg", 0);
    for (var w = 0; w <= weeks; w++) {
      var gx = LW + w * sx;
      s += '<line x1="' + gx + '" x2="' + gx + '" y1="' + (top - 8) + '" y2="' + (H - 34) + '" class="s-grid"/>';
      if (w < weeks && (weeks <= 14 || w % 2 === 0)) s += text(gx + sx / 2, top - 14, "W" + (w + 1), "s-text-m", "middle");
    }
    var acc = 0;
    ids.forEach(function (id, i) {
      var ch = C.chapters[id], h = ch.w * f, y = top + i * RH;
      s += '<a href="#/chapter/' + id + '"><title>' + esc("Ch " + ch.num + " · " + tx(ch.title) + " · " + h + t(" wk", " tuần")) + "</title>";
      s += text(LW - 10, y + 15, "Ch " + ch.num + " " + trunc(tx(ch.title), 28), "s-text", "end");
      var bx = LW + acc * sx, bw = Math.max(3, h * sx);
      s += '<rect x="' + bx.toFixed(1) + '" y="' + (y + 3) + '" width="' + bw.toFixed(1) + '" height="' + (RH - 6) + '" rx="4" class="s-fill-' + ch.part + '"/>';
      s += text(bx + bw + 5, y + 15, String(h), "s-text-m");
      s += "</a>";
      acc += h;
    });
    s += text(16, H - 12, t((f === 1 ? "Standard track" : "Sprint track") + ": " + weeks + " weeks × " + (f === 1 ? 15 : 30) + " h ≈ " + weeks * (f === 1 ? 15 : 30) + " h. Approved plan (g12).",
      (f === 1 ? "Lộ trình chuẩn" : "Lộ trình nước rút") + ": " + weeks + " tuần × " + (f === 1 ? 15 : 30) + " h ≈ " + weeks * (f === 1 ? 15 : 30) + " h. Kế hoạch đã duyệt (g12)."), "s-text-m");
    return s + "</svg>";
  };

  /* 8. Course skill layers (curriculum architecture) ----------------------- */
  D.layers = function (C) {
    var cls = { p1: "s-box-ok", p8: "s-box-accent" };
    var L = C.parts.slice().reverse();
    var W = 820, RH = 40, H = 20 + L.length * (RH + 6) + 30;
    var s = svgOpen(W, H, t("Course skill layers", "Các tầng kỹ năng của khóa học"),
      t("From the foundation (bottom) to firmware engineering (top); each layer builds on the layers below.",
        "Từ nền tảng (dưới) đến firmware engineering (trên); mỗi tầng dựa trên các tầng bên dưới."));
    s += rect(0, 0, W, H, "s-bg", 0);
    L.forEach(function (p, i) {
      var y = 14 + i * (RH + 6);
      s += '<a href="#/part/' + p.id + '">';
      s += rect(20, y, 620, RH, cls[p.id] || "s-box", 8) + text(36, y + RH / 2 + 4.5, trunc(tx(p.title), 70), "s-text-b");
      s += rect(656, y, 144, RH, "s-box-muted", 8) + text(728, y + RH / 2 + 4.5, "Part " + p.num + " (" + p.chapters.map(function (c) { return C.chapters[c].num; }).filter(function (v, k, a) { return k === 0 || k === a.length - 1; }).join("–") + ")", "s-text-accent", "middle");
      s += "</a>";
    });
    s += text(20, H - 10, t("Measurement and datasheet navigation run through every layer.", "Đo kiểm và tra cứu datasheet xuyên suốt mọi tầng."), "s-text-m");
    return s + "</svg>";
  };

  /* ================================================================ lesson figures */
  function wire(d, cls) { return '<path d="' + d + '" class="' + (cls || "s-edge") + '"/>'; }
  function dot(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="3.5" class="s-arrow"/>'; }
  function probe(x, y, label, cls) {
    return '<circle cx="' + x + '" cy="' + y + '" r="9" class="' + (cls || "s-box-accent") + '"/>' + text(x, y + 4, label, "s-text-accent", "middle");
  }
  function resistor(x, y, vertical, label) {
    /* 50 px long body, centred on (x, y) */
    var s = vertical ? rect(x - 9, y - 25, 18, 50, "s-box", 3) : rect(x - 25, y - 9, 50, 18, "s-box", 3);
    return s + text(vertical ? x + 16 : x, vertical ? y + 4 : y - 14, label, "s-text-m", vertical ? "start" : "middle");
  }
  function ground(x, y) {
    return wire("M" + (x - 12) + " " + y + " H" + (x + 12) + " M" + (x - 8) + " " + (y + 5) + " H" + (x + 8) + " M" + (x - 4) + " " + (y + 10) + " H" + (x + 4));
  }

  /* L1. C29 jumper block: logical view */
  D.c29 = function (opt) {
    opt = opt || {};
    var rows = [
      ["CH_RX", "P0.6 · N76-TX", "UART0", t("console TX", "console TX")],
      ["CH_TX", "P0.7 · N76-RX", "UART0", t("console RX", "console RX")],
      ["RST", "P2.0 · nRESET", "ICP", t("reset / ICP entry", "reset / vào ICP")],
      ["ICPDA", "P1.6", "ICP", t("ICP data", "ICP data")],
      ["ICPCK", "P0.2", "ICP", t("ICP clock", "ICP clock")],
      ["VDD", "VDD1", "PWR", t("MS51 supply (LED2 on VDD1 side)", "nguồn MS51 (LED2 phía VDD1)")],
      ["GND", "GND1", "PWR", t("ground: never remove", "ground: không bao giờ tháo")]
    ];
    var W = 860, top = 70, rh = 38, H = top + rows.length * rh + 60;
    var s = rect(0, 0, W, H, "s-bg", 0);
    s += rect(20, top - 40, 210, rows.length * rh + 40, "s-box-accent") + text(125, top - 18, "CH551G", "s-text-b", "middle");
    s += rect(330, top - 40, 120, rows.length * rh + 40, "s-box-warn") + text(390, top - 18, t("C29 jumpers", "Jumper C29"), "s-text-b", "middle");
    s += rect(550, top - 40, 160, rows.length * rh + 40, "s-box-accent") + text(630, top - 18, "MS51FB9AE", "s-text-b", "middle");
    rows.forEach(function (r, i) {
      var y = top + i * rh + 14;
      var off = opt.removed && opt.removed.indexOf(r[0]) >= 0;
      s += text(215, y + 4, r[0], "s-text-mono", "end");
      s += wire("M230 " + y + " H362");
      s += rect(362, y - 9, 56, 18, off ? "s-box-muted" : "s-box-ok", 4) + text(390, y + 4, off ? t("open", "hở") : t("fitted", "cắm"), off ? "s-text-m" : "s-text-b", "middle");
      s += wire("M418 " + y + " H550", off ? "s-edge-soft" : "s-edge");
      s += text(562, y + 4, r[1], "s-text-mono");
      s += text(724, y + 4, r[2] + " · " + r[3], r[2] === "PWR" ? "s-text-warn" : "s-text-m");
    });
    s += text(20, H - 22, t("Logical view of the seven jumper pairs (pairs from the schematic; C29 role confirmed by the KIT owner). Physical pin order: see the schematic.",
      "Sơ đồ logic của bảy cặp jumper (danh sách cặp từ schematic; vai trò C29 do chủ KIT xác nhận). Thứ tự chân vật lý: xem schematic."), "s-text-m");
    return svgOpen(W, H, t("C29 jumper block", "Khối jumper C29"),
      t("Seven jumper pairs connect CH551 to MS51: CH_RX to P0.6, CH_TX to P0.7, RST to P2.0 nRESET, ICPDA to P1.6, ICPCK to P0.2, VDD to VDD1, GND to GND1.",
        "Bảy cặp jumper nối CH551 với MS51: CH_RX với P0.6, CH_TX với P0.7, RST với P2.0 nRESET, ICPDA với P1.6, ICPCK với P0.2, VDD với VDD1, GND với GND1.")) + s + "</svg>";
  };

  /* L2. LED3 drive circuit with probe points */
  D.led3 = function () {
    var W = 760, H = 300, s = rect(0, 0, W, H, "s-bg", 0);
    s += rect(30, 40, 230, 190, "s-box-accent") + text(145, 64, "MS51 · P1.5", "s-text-b", "middle") + text(145, 82, t("push-pull output stage", "tầng output push-pull"), "s-text-m", "middle");
    /* driver: two switches */
    s += text(70, 112, "VDD", "s-text-m") + wire("M120 108 H150 V122");
    s += rect(130, 122, 40, 26, "s-box", 4) + text(150, 140, "P", "s-text-b", "middle");
    s += wire("M150 148 V170") + dot(150, 170) + wire("M150 170 V182");
    s += rect(130, 182, 40, 26, "s-box", 4) + text(150, 200, "N", "s-text-b", "middle");
    s += wire("M150 208 V222") + text(160, 222, "VSS", "s-text-m");
    s += wire("M150 170 H330");
    s += text(200, 162, t("pin 10", "chân 10"), "s-text-m");
    s += probe(300, 140, "1") + wire("M300 149 V170", "s-edge-accent");
    s += resistor(400, 170, false, "R4 330R");
    s += wire("M330 170 H375 M425 170 H500") + dot(500, 170);
    s += probe(500, 140, "2") + wire("M500 149 V170", "s-edge-accent");
    /* LED symbol */
    s += '<path d="M540 156 L540 184 L566 170 Z" class="s-box-ok"/>' + wire("M566 154 V186") + text(553, 205, "LED3", "s-text-b", "middle");
    s += wire("M500 170 H540 M566 170 H640 V210") + ground(640, 210);
    s += text(330, 260, t("I(LED3) = (V1 − V2) / 330 Ω   ·   both probe grounds on GND", "I(LED3) = (V1 − V2) / 330 Ω   ·   cả hai mass probe đều kẹp vào GND"), "s-text-accent");
    s += text(330, 282, t("Probe 1: header C5 (P1.5). Probe 2: R4/LED3 pad, if safely reachable ⚠.", "Probe 1: header C5 (P1.5). Probe 2: pad R4/LED3, nếu chạm an toàn ⚠."), "s-text-m");
    return svgOpen(W, H, t("LED3 drive circuit", "Mạch lái LED3"),
      t("P1.5 drives LED3 through R4 330 ohm to GND. Probe 1 measures the pin voltage, probe 2 the LED anode; the difference over 330 ohm gives the LED current.",
        "P1.5 lái LED3 qua R4 330 ohm xuống GND. Probe 1 đo điện áp chân, probe 2 đo anode LED; hiệu điện áp chia 330 ohm cho dòng LED.")) + s + "</svg>";
  };

  /* L3. Generator bias network (AC coupling + VDD/2 divider) */
  D.bias = function () {
    var W = 780, H = 320, s = rect(0, 0, W, H, "s-bg", 0);
    s += rect(20, 120, 150, 70, "s-box-warn") + text(95, 148, t("Generator", "Bộ phát sóng"), "s-text-b", "middle") + text(95, 166, "≈2.5 Vpp, 0 V centre", "s-text-m", "middle");
    s += wire("M170 155 H250") + probe(215, 125, "1") + wire("M215 134 V155", "s-edge-accent");
    /* capacitor */
    s += wire("M250 135 V175 M262 135 V175", "s-edge-accent") + text(256, 196, "C 1 µF", "s-text-m", "middle");
    s += wire("M262 155 H400") + dot(400, 155);
    s += text(400, 40, "VDD1", "s-text-m", "middle") + wire("M400 46 V75");
    s += resistor(400, 100, true, "R1 10k") + wire("M400 125 V155");
    s += wire("M400 155 V185") + resistor(400, 210, true, "R2 10k") + wire("M400 235 V255") + ground(400, 255);
    s += probe(470, 125, "2") + wire("M470 134 V155", "s-edge-accent");
    s += wire("M400 155 H520") + resistor(545, 155, false, "Rs 1k") + wire("M570 155 H630");
    s += rect(630, 120, 130, 70, "s-box-accent") + text(695, 148, t("MS51 analog pin", "Chân analog MS51"), "s-text-b", "middle") + text(695, 166, t("Ch 21 only", "chỉ ở Ch 21"), "s-text-m", "middle");
    s += text(20, 290, t("Node B ≈ VDD/2 ± 1.25 V → about 1.1 V … 3.8 V at VDD 4.7–5.0 V. High-pass corner ≈ 1/(2π · 1 µF · 5 kΩ) ≈ 32 Hz.",
      "Nút B ≈ VDD/2 ± 1.25 V → khoảng 1.1 V … 3.8 V khi VDD 4.7–5.0 V. Tần số cắt high-pass ≈ 1/(2π · 1 µF · 5 kΩ) ≈ 32 Hz."), "s-text-accent");
    s += text(20, 310, t("Component values are a teaching example. Check node B on the oscilloscope before anything is connected to a pin.",
      "Giá trị linh kiện là ví dụ để học. Kiểm tra nút B trên oscilloscope trước khi nối bất cứ thứ gì vào chân."), "s-text-m");
    return svgOpen(W, H, t("Generator bias network", "Mạch bias cho bộ phát sóng"),
      t("The generator output passes a 1 uF coupling capacitor to node B, which two 10k resistors bias to VDD/2. A 1k series resistor leads to the MS51 analog pin. Probe 1 on the generator, probe 2 on node B.",
        "Output bộ phát sóng đi qua tụ ghép 1 uF tới nút B, được hai điện trở 10k bias về VDD/2. Điện trở nối tiếp 1k dẫn tới chân analog MS51. Probe 1 ở bộ phát sóng, probe 2 ở nút B.")) + s + "</svg>";
  };

  /* L4. Common-ground hazard of the 2-channel oscilloscope */
  D.commonGround = function () {
    var W = 780, H = 260, s = rect(0, 0, W, H, "s-bg", 0);
    s += rect(20, 40, 170, 150, "s-box-accent") + text(105, 64, "Oscilloscope", "s-text-b", "middle");
    s += text(40, 100, "CH1", "s-text-mono") + text(40, 160, "CH2", "s-text-mono");
    s += wire("M190 95 H300") + wire("M190 155 H300");
    s += wire("M120 120 H160 V180 M120 120 V180 H160", "s-edge-warn") + text(105, 210, t("grounds joined inside", "mass nối chung bên trong"), "s-text-warn", "middle");
    s += rect(300, 40, 200, 70, "s-box-ok") + text(400, 66, t("Correct", "Đúng"), "s-text-b", "middle") + text(400, 86, t("both clips on KIT GND", "cả hai kẹp vào GND của KIT"), "s-text-m", "middle");
    s += rect(300, 130, 200, 70, "s-box-bad") + text(400, 156, t("Wrong", "Sai"), "s-text-b", "middle") + text(400, 176, t("clip 2 on R4/LED node", "kẹp 2 vào nút R4/LED"), "s-text-m", "middle");
    s += wire("M500 165 H560") + text(570, 160, t("node shorted to GND through", "nút bị chập xuống GND qua"), "s-text-bad") + text(570, 178, t("the scope ground path", "đường mass của oscilloscope"), "s-text-bad");
    s += text(20, 245, t("Measure across a component as CH1 − CH2 with both grounds on GND. Never clip a ground lead to a non-ground node.",
      "Đo điện áp trên linh kiện bằng CH1 − CH2, cả hai mass đều ở GND. Không bao giờ kẹp mass vào nút không phải GND."), "s-text-accent");
    return svgOpen(W, H, t("Common-ground oscilloscope", "Oscilloscope chung mass"),
      t("The two channel grounds are joined inside the oscilloscope. Clipping either ground to a node other than GND shorts that node to GND.",
        "Hai mass của các kênh nối chung bên trong oscilloscope. Kẹp một mass vào nút khác GND sẽ chập nút đó xuống GND.")) + s + "</svg>";
  };

  /* L6. MS51FB9AE memory spaces (TRM 6.1, Figures 6.1-1 and 6.1-5) */
  D.memMap = function () {
    var W = 780, H = 330, s = rect(0, 0, W, H, "s-bg", 0);
    function col(x, title, sub) { return text(x + 85, 30, title, "s-text-b", "middle") + text(x + 85, 46, sub, "s-text-m", "middle"); }
    s += col(20, "CODE", t("flash, MOVC / fetch", "flash, MOVC / fetch"));
    s += rect(20, 60, 170, 200, "s-box-accent") + text(105, 150, "APROM 16 KB", "s-text-b", "middle") + text(105, 168, t("LDROM 0 KB (CONFIG1 = FFh)", "LDROM 0 KB (CONFIG1 = FFh)"), "s-text-m", "middle");
    s += text(196, 66, "3FFFH", "s-text-mono") + text(196, 262, "0000H", "s-text-mono");
    s += text(105, 280, t("vectors: 0003H, 000BH, …", "vector: 0003H, 000BH, …"), "s-text-m", "middle");
    s += col(290, t("internal RAM / SFR", "RAM nội / SFR"), t("8-bit address", "địa chỉ 8-bit"));
    s += rect(290, 60, 80, 100, "s-box") + text(330, 104, "upper 128", "s-text-b", "middle") + text(330, 120, "@R0/@R1", "s-text-m", "middle");
    s += rect(380, 60, 80, 100, "s-box-warn") + text(420, 104, "SFR", "s-text-b", "middle") + text(420, 120, "direct", "s-text-m", "middle");
    s += rect(290, 165, 170, 95, "s-box-ok") + text(375, 196, "lower 128", "s-text-b", "middle") + text(375, 212, t("direct or indirect", "direct hoặc indirect"), "s-text-m", "middle");
    s += text(375, 232, t("banks 00H–1FH · bits 20H–2FH", "bank 00H–1FH · bit 20H–2FH"), "s-text-m", "middle");
    s += text(466, 66, "FFH", "s-text-mono") + text(466, 164, "80H", "s-text-mono") + text(466, 262, "00H", "s-text-mono");
    s += text(375, 280, t("SP = 07H after reset; stack grows up", "SP = 07H sau reset; stack tăng lên"), "s-text-m", "middle");
    s += col(570, "XDATA", "MOVX");
    s += rect(570, 160, 170, 100, "s-box") + text(655, 206, "XRAM 1 KB", "s-text-b", "middle") + text(655, 222, "@DPTR / @Ri", "s-text-m", "middle");
    s += text(746, 166, "03FFH", "s-text-mono") + text(746, 262, "0000H", "s-text-mono");
    s += text(655, 280, t("no stack in XRAM", "không đặt stack trong XRAM"), "s-text-m", "middle");
    s += text(20, 312, t("Three separate address spaces: the same number (for example 23H) means a different byte in each.", "Ba không gian địa chỉ riêng: cùng một số (ví dụ 23H) là một byte khác nhau trong mỗi vùng."), "s-text-accent");
    return svgOpen(W, H, t("MS51FB9AE memory map", "Memory map của MS51FB9AE"),
      t("Code space holds 16 KB APROM. Internal data space has 256 bytes: lower 128 direct or indirect, upper 128 indirect only, SFR at 80H to FFH direct only. XRAM is 1 KB accessed with MOVX.",
        "Vùng code chứa APROM 16 KB. Vùng data nội có 256 byte: 128 byte dưới direct hoặc indirect, 128 byte trên chỉ indirect, SFR ở 80H tới FFH chỉ direct. XRAM 1 KB truy cập bằng MOVX.")) + s + "</svg>";
  };

  /* L7. Clock tree (TRM Figure 6.2-1) */
  D.clockTree = function () {
    var W = 780, H = 290, s = rect(0, 0, W, H, "s-bg", 0), Lx = new Layout();
    Lx.box("hirc", 20, 40, 170, 56, "HIRC 16 / 24 MHz", t("HIRC24 = RCTRIM1.4", "HIRC24 = RCTRIM1.4"), "s-box-accent");
    Lx.box("lirc", 20, 120, 170, 56, "LIRC 10 kHz", t("always on", "luôn bật"), "s-box");
    Lx.box("ext", 20, 200, 170, 56, "XIN (P3.0)", t("not used on the KIT", "không dùng trên KIT"), "s-box-muted");
    Lx.box("mux", 260, 110, 120, 76, "OSC[1:0]", "CKSWT[2:1]", "s-box-warn");
    Lx.box("div", 430, 110, 120, 76, "CKDIV", t("FOSC / (2·N)", "FOSC / (2·N)"), "s-box-warn");
    Lx.box("cpu", 610, 40, 150, 46, "CPU · flash", "FSYS", "s-box-ok");
    Lx.box("per", 610, 110, 150, 46, t("peripherals", "ngoại vi"), "FSYS", "s-box-ok");
    Lx.box("clo", 610, 180, 150, 46, "CLO = P1.1", "CLOEN (CKCON.1)", "s-box-ok");
    Lx.edge("hirc", "mux"); Lx.edge("lirc", "mux"); Lx.edge("ext", "mux"); Lx.edge("mux", "div");
    Lx.edge("div", "cpu"); Lx.edge("div", "per"); Lx.edge("div", "clo");
    s += Lx.out.join("");
    s += text(20, 280, t("LIRC also clocks WDT and WKT directly. Reset default: HIRC 16 MHz, CKDIV = 00H, FSYS = 16 MHz.", "LIRC cũng cấp clock trực tiếp cho WDT và WKT. Mặc định sau reset: HIRC 16 MHz, CKDIV = 00H, FSYS = 16 MHz."), "s-text-accent");
    return svgOpen(W, H, t("MS51 clock tree", "Cây clock MS51"),
      t("HIRC, LIRC or the external clock is selected by OSC in CKSWT, divided by CKDIV and becomes FSYS for the CPU, the peripherals and the CLO pin P1.1.",
        "HIRC, LIRC hoặc clock ngoài được chọn bởi OSC trong CKSWT, chia bởi CKDIV và trở thành FSYS cho CPU, ngoại vi và chân CLO P1.1.")) + s + "</svg>";
  };

  /* L8. Timed Access window (TRM 6.1.6, TA register, examples 1-4) */
  D.taWindow = function () {
    var W = 780, H = 250, s = rect(0, 0, W, H, "s-bg", 0), x0 = 40, u = 30;
    function slot(c0, n, label, cls, y) { return rect(x0 + c0 * u, y, n * u - 2, 30, cls, 3) + text(x0 + c0 * u + n * u / 2, y + 20, label, "s-text-mono", "middle"); }
    for (var i = 0; i <= 11; i++) s += text(x0 + i * u, 34, String(i), "s-text-m", "middle");
    s += text(x0, 18, t("CPU clock cycles", "Chu kỳ CPU clock"), "s-text-m");
    s += text(x0 - 30, 72, "OK", "s-text-ok") + slot(0, 3, "TA=AAH", "s-box", 50) + slot(3, 3, "TA=55H", "s-box", 50) + slot(6, 4, "ORL WDCON", "s-box-ok", 50);
    s += text(x0 - 30, 122, "✗", "s-text-bad") + slot(0, 3, "TA=AAH", "s-box", 100) + slot(3, 3, "TA=55H", "s-box", 100) + slot(6, 1, "NOP", "s-box-muted", 100) + slot(7, 4, "ANL BODCON0", "s-box-bad", 100);
    s += text(x0 - 30, 172, "✗", "s-text-bad") + slot(0, 3, "TA=AAH", "s-box", 150) + slot(3, 1, "NOP", "s-box-muted", 150) + slot(4, 3, "TA=55H", "s-box-bad", 150) + slot(7, 4, "ANL BODCON0", "s-box-muted", 150);
    s += text(x0 + 12 * u, 70, t("protected write is the next instruction: accepted", "lệnh ghi bảo vệ là lệnh kế tiếp: được chấp nhận"), "s-text-m");
    s += text(x0 + 12 * u, 122, t("one NOP in between: write discarded", "chen một NOP: lệnh ghi bị bỏ"), "s-text-m");
    s += text(x0 + 12 * u, 172, t("55H too late: window never opens", "55H quá muộn: cửa sổ không mở"), "s-text-m");
    s += text(20, 220, t("From the TRM TA examples (p33–34). Interrupts between the writes break the sequence: clear EA around it.", "Theo các ví dụ TA trong TRM (p33–34). Interrupt chen giữa các lệnh ghi làm hỏng trình tự: xóa EA quanh đoạn này."), "s-text-accent");
    s += text(20, 240, t("Clock counts from TRM Table 6.13-2. Check the compiler output in the .lst file.", "Số clock theo TRM Table 6.13-2. Kiểm tra mã compiler sinh ra trong file .lst."), "s-text-m");
    return svgOpen(W, H, t("Timed Access window", "Cửa sổ Timed Access"),
      t("Writing AAH then 55H to TA within three clocks opens a short window. Only the instruction directly after it can write a protected SFR.",
        "Ghi AAH rồi 55H vào TA trong vòng ba clock mở một cửa sổ ngắn. Chỉ lệnh ngay sau đó mới ghi được SFR được bảo vệ.")) + s + "</svg>";
  };

  /* L6. GPIO output stage per mode (TRM Figures 6.4-1 … 6.4-4) */
  D.portModes = function () {
    var W = 800, H = 270, s = rect(0, 0, W, H, "s-bg", 0), pw = 190, gap = 10;
    var modes = [
      { n: "Quasi-bidirectional", m: "M1 = 0, M2 = 0", up: [t("P strong: 2 CPU clk on 0→1", "P strong: 2 CPU clk khi 0→1"), t("P very weak: latch = 1", "P very weak: latch = 1")], dn: t("N strong: latch = 0", "N strong: latch = 0") },
      { n: "Push-pull", m: "M1 = 0, M2 = 1", up: [t("P strong: latch = 1", "P strong: latch = 1")], dn: t("N strong: latch = 0", "N strong: latch = 0") },
      { n: "Input-only", m: "M1 = 1, M2 = 0", up: [], dn: null },
      { n: "Open-drain", m: "M1 = 1, M2 = 1", up: [], dn: t("N strong: latch = 0", "N strong: latch = 0") }
    ];
    modes.forEach(function (o, i) {
      var x = 10 + i * (pw + gap), cx = x + pw / 2;
      s += rect(x, 8, pw, H - 16, i === 2 ? "s-box-muted" : "s-box", 8);
      s += text(cx, 28, o.n, "s-text-b", "middle") + text(cx, 44, o.m, "s-text-mono", "middle");
      s += '<line x1="' + (x + 12) + '" y1="58" x2="' + (x + pw - 12) + '" y2="58" class="s-edge"/>' + text(x + 14, 72, "VDD", "s-text-m");
      s += '<line x1="' + (x + 12) + '" y1="232" x2="' + (x + pw - 12) + '" y2="232" class="s-edge"/>' + text(x + 14, 248, "GND", "s-text-m");
      s += '<line x1="' + cx + '" y1="58" x2="' + cx + '" y2="232" class="s-edge-soft"/>';
      if (o.up.length) {
        o.up.forEach(function (u, k) { s += rect(x + 14, 80 + k * 28, pw - 28, 24, "s-box-accent", 4) + text(cx, 96 + k * 28, u, "s-text-m", "middle"); });
      } else {
        s += rect(x + 14, 80, pw - 28, 24, "s-box-muted", 4) + text(cx, 96, t("no pull-high", "không có pull-high"), "s-text-m", "middle");
      }
      s += '<circle cx="' + cx + '" cy="150" r="5" class="s-pin"/>' + text(cx + 10, 146, t("pin", "chân"), "s-text-b");
      s += text(cx + 10, 162, t("read = pin level", "đọc = mức chân"), "s-text-m");
      if (o.dn) s += rect(x + 14, 190, pw - 28, 24, "s-box-accent", 4) + text(cx, 206, o.dn, "s-text-m", "middle");
      else s += rect(x + 14, 190, pw - 28, 24, "s-box-muted", 4) + text(cx, 206, t("no pull-low: high-Z", "không có pull-low: high-Z"), "s-text-m", "middle");
    });
    return svgOpen(W, H, t("GPIO output stage per mode", "Tầng output GPIO theo mode"),
      t("Which pull-high and pull-low transistors the latch can switch on in each of the four modes.", "Transistor pull-high và pull-low nào latch có thể bật trong từng mode trong bốn mode.")) + s + "</svg>";
  };

  /* L7. Guaranteed input bands at VDD = 5.0 V (DS Table 8.2-5 p37, nRESET p39) */
  D.ioThresholds = function () {
    var W = 780, H = 270, s = rect(0, 0, W, H, "s-bg", 0), x0 = 170, k = 112, y0 = 40, rh = 34;
    function X(v) { return x0 + v * k; }
    var rows = [["TTL", 0.9, 1.9], ["Schmitt", 1.5, 3.5], ["nRESET", 1.5, 3.5]];
    rows.forEach(function (r, i) {
      var y = y0 + i * (rh + 14);
      s += text(x0 - 12, y + 22, r[0], "s-text-b", "end");
      s += rect(X(0), y, (r[1]) * k, rh, "s-box-accent", 3) + text(X(r[1] / 2), y + 22, "LOW", "s-text-b", "middle");
      s += rect(X(r[1]), y, (r[2] - r[1]) * k, rh, "s-box-muted", 3) + text(X((r[1] + r[2]) / 2), y + 22, "?", "s-text-m", "middle");
      s += rect(X(r[2]), y, (5 - r[2]) * k, rh, "s-box-ok", 3) + text(X((r[2] + 5) / 2), y + 22, "HIGH", "s-text-b", "middle");
      s += text(X(r[1]), y - 3, r[1].toFixed(1) + " V", "s-text-m", "middle") + text(X(r[2]), y - 3, r[2].toFixed(1) + " V", "s-text-m", "middle");
    });
    var ya = y0 + 3 * (rh + 14) + 6;
    s += '<line x1="' + X(0) + '" y1="' + ya + '" x2="' + X(5) + '" y2="' + ya + '" class="s-edge"/>';
    for (var v = 0; v <= 5; v++) s += '<line x1="' + X(v) + '" y1="' + ya + '" x2="' + X(v) + '" y2="' + (ya + 5) + '" class="s-edge"/>' + text(X(v), ya + 18, v + " V", "s-text-m", "middle");
    s += '<line x1="' + X(0.8) + '" y1="' + y0 + '" x2="' + X(0.8) + '" y2="' + (ya + 26) + '" class="s-edge-warn"/>';
    s += text(X(0.8) + 4, ya + 36, t("0.8 V: quasi pull-up against 10 kΩ (09.2)", "0.8 V: quasi pull-up chống 10 kΩ (09.2)"), "s-text-warn");
    s += text(20, H - 12, t("Bands from the datasheet limits, VDD = 5.0 V. Real thresholds lie somewhere in the grey zone (lesson 10.1). Schmitt hysteresis ≈ 0.2·VDD.", "Các vùng theo giới hạn trong datasheet, VDD = 5.0 V. Ngưỡng thật nằm đâu đó trong vùng xám (lesson 10.1). Hysteresis Schmitt ≈ 0.2·VDD."), "s-text-m");
    return svgOpen(W, H, t("Input threshold bands", "Các vùng ngưỡng input"),
      t("Guaranteed LOW and HIGH input ranges for TTL, Schmitt and nRESET inputs at 5.0 V.", "Dải input LOW và HIGH được bảo đảm cho input TTL, Schmitt và nRESET ở 5.0 V.")) + s + "</svg>";
  };

  /* L8. Integrator debounce timeline */
  D.debounce = function () {
    var W = 780, H = 300, s = rect(0, 0, W, H, "s-bg", 0), x0 = 120, u = 20, N = 5, T = 30;
    var raw = []; for (var i = 0; i < T; i++) raw.push(i >= 4 && i < 20 ? 1 : 0);
    raw[5] = 0; raw[7] = 0; raw[21] = 1; raw[23] = 1; raw[12] = 0;          /* bounce + one spike */
    var cnt = [], out = [], c = 0, o = 0;
    raw.forEach(function (r) { c = r ? Math.min(c + 1, N) : Math.max(c - 1, 0); if (!o && c === N) o = 1; else if (o && c === 0) o = 0; cnt.push(c); out.push(o); });
    function wave(arr, y, h, cls) {
      var d = "M" + x0 + " " + (y + h - arr[0] * h);
      arr.forEach(function (v, i) { var yy = y + h - v * h; d += " L" + (x0 + i * u) + " " + yy + " L" + (x0 + (i + 1) * u) + " " + yy; });
      return '<path d="' + d + '" class="' + cls + '"/>';
    }
    s += text(x0 - 10, 64, t("raw (pressed = 1)", "thô (nhấn = 1)"), "s-text-m", "end") + wave(raw, 40, 30, "s-edge-accent");
    for (i = 0; i < T; i++) s += '<circle cx="' + (x0 + i * u + u / 2) + '" cy="96" r="2.5" class="s-pin"/>';
    s += text(x0 - 10, 100, t("1 ms samples", "mẫu 1 ms"), "s-text-m", "end");
    s += text(x0 - 10, 160, t("counter 0 … N", "bộ đếm 0 … N"), "s-text-m", "end");
    var ch = 12;
    cnt.forEach(function (v, i) { s += rect(x0 + i * u + 2, 190 - v * ch, u - 4, v * ch, "s-box-accent", 1); });
    s += '<line x1="' + x0 + '" y1="' + (190 - N * ch) + '" x2="' + (x0 + T * u) + '" y2="' + (190 - N * ch) + '" class="s-edge-warn"/>' + text(x0 + T * u + 4, 194 - N * ch, "N", "s-text-warn");
    s += text(x0 - 10, 238, t("debounced", "đã debounce"), "s-text-m", "end") + wave(out, 216, 30, "s-edge");
    s += text(x0 + 12 * u, 30, t("spike: ignored", "xung nhiễu: bỏ qua"), "s-text-m", "middle");
    for (i = 0; i <= T; i += 5) s += text(x0 + i * u, 268, i + " ms", "s-text-m", "middle");
    s += text(20, H - 10, t("Drawn with N = 5 for clarity; the course default is N = 10 (lesson 10.4).", "Vẽ với N = 5 cho dễ nhìn; mặc định của khóa học là N = 10 (lesson 10.4)."), "s-text-m");
    return svgOpen(W, H, t("Integrator debounce", "Debounce kiểu integrator"),
      t("Raw input with bounce and a noise spike, the 1 ms samples, the counter and the debounced output.", "Input thô có bounce và một xung nhiễu, các mẫu 1 ms, bộ đếm và output đã debounce.")) + s + "</svg>";
  };

  /* L9. From flag to vector (TRM §6.2.4 p184–187) */
  function arrow(x1, y1, x2, y2, cls) { return '<path d="M' + x1 + " " + y1 + " L" + x2 + " " + y2 + '" class="' + (cls || "s-edge") + '" marker-end="url(#ah)"/>'; }
  function box2(x, y, w, h, l1, l2, cls) {
    return rect(x, y, w, h, cls || "s-box", 6) + text(x + w / 2, y + (l2 ? h / 2 - 3 : h / 2 + 5), l1, "s-text-b", "middle") +
      (l2 ? text(x + w / 2, y + h / 2 + 14, l2, "s-text-m", "middle") : "");
  }
  D.irqPath = function () {
    var W = 800, H = 250, s = rect(0, 0, W, H, "s-bg", 0);
    var rows = [["TF0", "ET0 (IE.1)"], ["IE0", "EX0 (IE.0)"], ["PIF.n", "EPI (EIE.1)"], ["TF2", "ET2 (EIE.7)"]];
    rows.forEach(function (r, i) {
      var y = 18 + i * 50;
      s += box2(10, y, 90, 42, r[0], t("flag", "cờ"), "s-box-accent") + arrow(100, y + 21, 130, y + 21);
      s += box2(130, y, 130, 42, "AND", r[1]) + arrow(260, y + 21, 300, 110 + (i - 1.5) * 14);
    });
    s += box2(300, 70, 110, 80, "AND", "EA (IE.7)") + arrow(410, 110, 440, 110);
    s += box2(440, 60, 150, 100, t("Priority", "Ưu tiên"), "IP/IPH, EIP/EIPH…", "s-box-accent");
    s += text(515, 140, t("then natural order", "rồi thứ tự tự nhiên"), "s-text-m", "middle") + arrow(590, 110, 620, 110);
    s += box2(620, 70, 170, 80, "LCALL vector", t("push PC only", "chỉ push PC"));
    s += text(705, 180, t("ISR … RETI", "ISR … RETI"), "s-text-mono", "middle");
    s += arrow(705, 150, 705, 166);
    s += text(10, 232, t("Each source needs its flag, its own enable bit and EA. The resolver picks the highest level, then the natural order (Table 6.2-3).", "Mỗi nguồn cần cờ của nó, bit enable riêng và EA. Bộ phân xử chọn mức cao nhất, rồi theo thứ tự tự nhiên (Table 6.2-3)."), "s-text-m");
    return svgOpen(W, H, t("From flag to vector", "Từ cờ tới vector"),
      t("An interrupt flag passes its individual enable, the global EA and the priority resolver before the CPU calls the vector.", "Cờ interrupt đi qua bit enable riêng, EA toàn cục và bộ phân xử ưu tiên trước khi CPU gọi vector.")) + s + "</svg>";
  };

  /* L10. Preemption timeline (TRM p185) */
  D.preempt = function () {
    var W = 800, H = 260, s = rect(0, 0, W, H, "s-bg", 0), x0 = 150, rows = [
      [t("main", "main"), 200], [t("T0 ISR (level 0)", "T0 ISR (mức 0)"), 140], [t("T1 ISR (level 1)", "T1 ISR (mức 1)"), 80]];
    rows.forEach(function (r) { s += text(x0 - 10, r[1] + 20, r[0], "s-text-m", "end") + '<line x1="' + x0 + '" y1="' + (r[1] + 30) + '" x2="780" y2="' + (r[1] + 30) + '" class="s-edge-soft"/>'; });
    function blk(x1, x2, y, cls) { return rect(x1, y + 8, x2 - x1, 22, cls, 3); }
    s += blk(x0, 230, 200, "s-box") + blk(230, 330, 140, "s-box-accent") + blk(330, 420, 80, "s-box-warn") +
      blk(420, 480, 140, "s-box-accent") + blk(480, 600, 200, "s-box") + blk(600, 680, 80, "s-box-warn") + blk(680, 780, 200, "s-box");
    s += arrow(230, 50, 230, 146, "s-edge-accent") + text(230, 44, "TF0", "s-text-accent", "middle");
    s += arrow(330, 50, 330, 86, "s-edge-warn") + text(330, 44, t("TF1: preempts", "TF1: chen ngang"), "s-text-warn", "middle");
    s += arrow(600, 50, 600, 86, "s-edge-warn") + text(600, 44, "TF1", "s-text-warn", "middle");
    s += text(420, 252, t("RETI returns to the interrupted ISR, not to main.", "RETI quay về ISR bị chen ngang, không về main."), "s-text-m", "middle");
    return svgOpen(W, H, t("Two priority levels", "Hai mức ưu tiên"),
      t("A level-1 ISR preempts a running level-0 ISR; the level-0 ISR resumes after RETI.", "ISR mức 1 chen ngang ISR mức 0 đang chạy; ISR mức 0 chạy tiếp sau RETI.")) + s + "</svg>";
  };

  /* L11. Timer0 in modes 0/1 (TRM Figure 6.5-1/2 p233) */
  D.timer01 = function () {
    var W = 800, H = 250, s = rect(0, 0, W, H, "s-bg", 0);
    s += box2(10, 30, 80, 36, "FSYS") + arrow(90, 48, 120, 48);
    s += box2(120, 20, 110, 56, "÷12 / ÷1", "T0M (CKCON.3)") + arrow(230, 48, 270, 70);
    s += box2(10, 120, 120, 36, t("T0 pin", "chân T0"), "P0.5") + arrow(130, 138, 270, 100);
    s += box2(270, 50, 100, 70, "C/T", "TMOD.2") + arrow(370, 85, 420, 85);
    s += box2(420, 50, 160, 70, "TH0 : TL0", t("mode 0: 13 bit, 1: 16 bit", "mode 0: 13 bit, 1: 16 bit"), "s-box-accent") + arrow(580, 85, 620, 85);
    s += box2(620, 60, 70, 50, "TF0", "TCON.5", "s-box-warn") + arrow(690, 85, 720, 85) + text(725, 90, "ISR 000BH", "s-text-m");
    s += box2(270, 160, 200, 50, "TR0 AND (NOT GATE OR INT0)", t("enables counting", "cho phép đếm"));
    s += arrow(370, 160, 400, 120);
    s += box2(560, 160, 220, 50, t("toggle on overflow → T0 pin", "toggle mỗi lần tràn → chân T0"), "T0OE (M27)", "s-box-muted") + arrow(655, 110, 655, 160);
    return svgOpen(W, H, t("Timer0 block, modes 0 and 1", "Khối Timer0, mode 0 và 1"),
      t("Clock source, counter/timer select, the gate condition, the counter, the overflow flag and the optional toggle output.", "Nguồn clock, chọn counter/timer, điều kiện gate, bộ đếm, cờ tràn và toggle output tùy chọn.")) + s + "</svg>";
  };

  /* L12. Timer2 input capture (TRM Figure 6.5-5 p240, CAPCON0–4 p247–253) */
  D.capture = function () {
    var W = 800, H = 290, s = rect(0, 0, W, H, "s-bg", 0);
    var pins = ["P1.2/IC0", "P1.1/IC1", "P1.0/IC2", "P0.0/IC3", "P0.4/IC3", "P0.1/IC4", "P0.3/IC5", "P0.5/IC6", "P1.5/IC7"];
    pins.forEach(function (p, i) { s += text(80, 30 + i * 22, p, "s-text-mono", "end") + text(110, 30 + i * 22, ["0000", "0001", "0010", "0011", "0100", "0101", "0110", "0111", "1000"][i], "s-text-m", "middle") + arrow(132, 26 + i * 22, 160, 26 + i * 22); });
    s += box2(160, 14, 90, 200, "MUX", "CAPCON3/4", "s-box-accent") + arrow(250, 114, 280, 114);
    s += box2(280, 84, 100, 60, t("filter", "bộ lọc"), "ENFn: < 4 clk") + arrow(380, 114, 410, 114);
    s += box2(410, 84, 100, 60, t("edge", "cạnh"), "CAPnLS") + arrow(510, 114, 540, 114);
    s += box2(540, 70, 120, 88, "CnH : CnL", "← TH2 : TL2", "s-box-accent") + arrow(660, 114, 690, 114);
    s += box2(690, 84, 100, 60, "CAPFn", "ISR 0063H", "s-box-warn");
    s += box2(410, 200, 250, 50, "FSYS → T2DIV → TH2 : TL2", t("free-running Timer2", "Timer2 chạy tự do"));
    s += arrow(600, 200, 600, 160);
    s += text(10, 278, t("One of three channels shown. Each channel has its own mux, filter and edge detector; all share Timer2 and one vector.", "Chỉ vẽ một trong ba kênh. Mỗi kênh có mux, bộ lọc và bộ phát hiện cạnh riêng; cả ba dùng chung Timer2 và một vector."), "s-text-m");
    return svgOpen(W, H, t("Timer2 input capture channel", "Một kênh input capture của Timer2"),
      t("Pin select, noise filter, edge select, the capture registers fed from Timer2, and the shared flag and vector.", "Chọn chân, bộ lọc nhiễu, chọn cạnh, register capture lấy giá trị từ Timer2, cờ và vector dùng chung.")) + s + "</svg>";
  };

  /* L5. KIT pinout coloured by class (wrapper for lesson pages) */
  D.kitPinout = function () { return D.pinout(window.COURSE.pins, { mode: "class" }); };

  D.esc = esc;
  D.tx = tx;
  window.Diagrams = D;
})();
