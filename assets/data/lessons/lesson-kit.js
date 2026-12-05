/*
 * Lesson content kit
 * ------------------
 * Small helpers that lesson files (chNN.js) use to describe content as data.
 * Loaded with a plain <script> tag (works over file://), after course-data.js
 * and before app.js. app.js renders the blocks.
 *
 * Text: L(en, vi). Text may contain inline HTML (<code>, <strong>, <a>).
 * Technical terms are never translated.
 *
 * Block types
 *   P(en, vi)                       paragraph
 *   H(en, vi)                       sub-heading (h3)
 *   UL([L, ...]) / OL([L, ...])     lists
 *   NOTE(kind, title, body)         callout; kind: "" | "warn" | "bad" | "ok"
 *   CODE(lang, label, src)          code block; lang: c | asm | log | pseudo | text
 *                                   src: string or L(en, vi) (translated comments)
 *   TBL(head, rows, cls)            table; cells: string or L
 *   FIG(name, arg, caption)         inline SVG from window.Diagrams[name](arg)
 *   TASK({ title, tools, setup, steps, expect, record })   measurement task card
 */
(function () {
  function L(en, vi) { return { en: en, vi: vi }; }
  var K = {
    L: L,
    P: function (en, vi) { return { t: "p", v: L(en, vi) }; },
    H: function (en, vi) { return { t: "h", v: L(en, vi) }; },
    UL: function (items) { return { t: "ul", v: items }; },
    OL: function (items) { return { t: "ol", v: items }; },
    NOTE: function (kind, title, body) { return { t: "note", kind: kind, title: title, v: body }; },
    CODE: function (lang, label, src) { return { t: "code", lang: lang, label: label, v: src }; },
    TBL: function (head, rows, cls) { return { t: "table", head: head, rows: rows, cls: cls || "" }; },
    FIG: function (name, arg, caption) { return { t: "fig", name: name, arg: arg, caption: caption }; },
    TASK: function (o) { return { t: "task", v: o }; },
    /* register the lessons of one chapter */
    add: function (chapterId, lessons) {
      (window.COURSE_LESSONS = window.COURSE_LESSONS || []).push({ ch: chapterId, lessons: lessons });
    }
  };
  window.LK = K;
})();
