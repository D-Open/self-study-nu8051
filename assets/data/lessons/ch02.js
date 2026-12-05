/*
 * Chapter 02: Navigating the datasheet & TRM (7.5 h)
 * Every quoted value was checked against the PDFs (DS Rev 1.03, TRM Rev 1.05);
 * page numbers are the printed "Page N of M" footers, which equal the PDF page index.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, TASK = K.TASK;

  K.add("ch02", [
    /* ================================================================ 02.1 */
    {
      id: "l02-1", num: "02.1", h: 2,
      title: L("The document map and how to cite a fact", "Bản đồ tài liệu và cách trích dẫn"),
      kw: ["datasheet", "TRM", "Hardware Manifest", "schematic", "source priority", "revision", "citation", "family text"],
      tools: [], hw: [], ext: [], per: [], pins: [],
      overview: [
        P("Four documents describe this KIT, and they do not answer the same questions. This lesson builds a map: which document answers which question, which one wins when they disagree, and how to write a reference so that anyone can find the same fact again in seconds.",
          "Bốn tài liệu mô tả KIT này, và chúng không trả lời cùng một loại câu hỏi. Lesson này xây dựng một bản đồ: tài liệu nào trả lời câu hỏi nào, tài liệu nào thắng khi chúng mâu thuẫn, và cách ghi nguồn để bất kỳ ai cũng tìm lại được cùng thông tin trong vài giây.")
      ],
      objectives: [
        L("Pick the right document for a hardware, pin, electrical or register question.", "Chọn đúng tài liệu cho câu hỏi về phần cứng, chân, đặc tính điện hay register."),
        L("Apply the source priority when two documents disagree.", "Áp dụng thứ tự ưu tiên nguồn khi hai tài liệu mâu thuẫn."),
        L("Write a citation with document, revision, section, table and page.", "Viết trích dẫn gồm tài liệu, revision, mục, bảng và trang."),
        L("Recognise family text that does not apply to the TSSOP20 package.", "Nhận ra đoạn mô tả chung cho cả họ chip không áp dụng cho gói TSSOP20.")
      ],
      prereq: { req: ["ch01"], note: [] },
      scope: [
        { d: "DS", s: "Table of contents", p: "2–3", what: L("Chapter layout of the datasheet (62 pages).", "Bố cục chương của datasheet (62 trang).") },
        { d: "TRM", s: "Table of contents", p: "2–4", what: L("Chapter layout of the TRM (366 pages).", "Bố cục chương của TRM (366 trang).") },
        { d: "DS", s: "1 General Description, 2 Features", p: "7–8", what: L("HIRC accuracy as written in the overview.", "Độ chính xác HIRC theo phần tổng quan.") },
        { d: "DS", s: "6.4.1 GPIO Mode", p: "23", what: L("\"a maximum of 43 general purpose I/O pins\": family text.", "\"a maximum of 43 general purpose I/O pins\": đoạn mô tả chung cho cả họ.") },
        { d: "DS", s: "11 Revision History", p: "61", what: L("Which revision you are reading.", "Bạn đang đọc revision nào.") }
      ],
      hwNote: [], extNote: [],
      theory: [
        H("Which document answers which question", "Tài liệu nào trả lời câu hỏi nào"),
        TBL([L("Question", "Câu hỏi"), L("Document", "Tài liệu"), L("Example", "Ví dụ")], [
          [L("What is connected to a pin on this KIT?", "Chân này trên KIT được nối với gì?"), L("Hardware Manifest (priority 1), schematic to verify", "Hardware Manifest (ưu tiên 1), schematic để kiểm chứng"), L("P1.2 → SW4, R6 10K pull-up", "P1.2 → SW4, R6 10K pull-up")],
          [L("Which functions can a pin have?", "Chân có những chức năng nào?"), "DS §4.2 p16–18", "P1.1: PWM0_CH1, IC1, ADC_CH7, CLKO"],
          [L("Electrical limits and thresholds", "Giới hạn và ngưỡng điện"), "DS §8 p34–52", L("V<sub>IH</sub>, I<sub>SK</sub>, absolute maximum", "V<sub>IH</sub>, I<sub>SK</sub>, absolute maximum")],
          [L("Register address, bits, reset value", "Địa chỉ register, bit, reset value"), L("TRM (the datasheet has none, gap g11)", "TRM (datasheet không có, gap g11)"), L("P1M1 = B3H, reset 1111_1111b", "P1M1 = B3H, reset 1111_1111b")],
          [L("How a peripheral works", "Ngoại vi hoạt động thế nào"), L("TRM functional description", "TRM functional description"), L("TRM §6.4.1 quasi-bidirectional structure", "TRM §6.4.1 cấu trúc quasi-bidirectional")],
          [L("Owner decisions (tools, VDD, C29)", "Quyết định của chủ KIT (dụng cụ, VDD, C29)"), "training-course-v2.md", L("VDD 4.7 … 5.0 V", "VDD 4.7 … 5.0 V")]
        ]),
        H("Source priority", "Thứ tự ưu tiên nguồn"),
        P("The course specification fixes the order: Hardware Manifest first, datasheet second, schematic for verification only. The TRM sits with the datasheet: it carries the register descriptions the datasheet leaves out. When two sources disagree, the higher one wins, but the disagreement is still written down; it is often the clue to a real board problem.",
          "Đặc tả khóa học cố định thứ tự: Hardware Manifest trước, datasheet thứ hai, schematic chỉ để kiểm chứng. TRM đứng cùng hàng với datasheet: nó chứa phần mô tả register mà datasheet không có. Khi hai nguồn mâu thuẫn, nguồn cao hơn thắng, nhưng mâu thuẫn vẫn phải được ghi lại; đó thường là manh mối của một vấn đề thật trên board."),
        H("A citation that can be checked", "Trích dẫn kiểm tra lại được"),
        P("Write every fact with five parts: document, revision, section, table or figure, page. Page numbers in this course are the printed <code>Page N of M</code> footers; in both PDFs they equal the PDF page index, so a PDF viewer jumps straight there.",
          "Ghi mọi thông số với năm phần: tài liệu, revision, mục, bảng hoặc hình, trang. Số trang trong khóa học là footer in <code>Page N of M</code>; ở cả hai PDF, nó trùng với số trang của PDF, nên trình xem PDF nhảy thẳng tới đó được."),
        CODE("text", L("Citation format", "Định dạng trích dẫn"), "DS Rev 1.03 §8.2.3 Table 8.2-5 p37   VIH1 (Schmitt) min = 0.7*VDD\nTRM Rev 1.05 §6.1.6.4 Table 6.1-1 p39 P1M1 at B3H, page 0"),
        H("Family text", "Đoạn mô tả chung cho cả họ"),
        P("Nuvoton writes one datasheet for several packages and parts of the text for the whole MS51 family. DS §6.4.1 p23 says the MS51 has \"a maximum of 43 general purpose I/O pins\" grouped as P0 to P5. The TSSOP20 package has 18 I/O pins. In the same way, the TRM OCD section (§6.3.3 p199) names P5.0 and P5.1 for the debug pins, while the TSSOP20 pin description puts OCDDA on P1.6 and OCDCK on P0.2 (DS §4.2 p16–17). For pin facts, the package-specific pin description wins.",
          "Nuvoton viết một datasheet cho nhiều gói chip, và một phần nội dung viết cho cả họ MS51. DS §6.4.1 p23 ghi MS51 có \"a maximum of 43 general purpose I/O pins\" chia thành P0 tới P5. Gói TSSOP20 chỉ có 18 chân I/O. Tương tự, phần OCD trong TRM (§6.3.3 p199) ghi chân debug là P5.0 và P5.1, trong khi pin description của TSSOP20 đặt OCDDA trên P1.6 và OCDCK trên P0.2 (DS §4.2 p16–17). Với thông tin về chân, pin description riêng của gói chip thắng."),
        H("Same parameter, different conditions", "Cùng thông số, khác điều kiện"),
        TBL([L("Where", "Ở đâu"), L("HIRC accuracy as written", "Độ chính xác HIRC như được ghi"), L("Conditions", "Điều kiện")], [
          ["DS §1 p7", "±1%", L("\"at room temperature\"", "\"at room temperature\"")],
          ["DS §2 p8", "±1% / ±2%", L("25 °C, 3.3 V / −20 … 105 °C", "25 °C, 3.3 V / −20 … 105 °C")],
          ["DS §6.2.1 p21", "±2%", L("\"under all conditions\"", "\"under all conditions\"")],
          ["DS Table 8.3-1 p40", L("±1% / ±2% / ±4%", "±1% / ±2% / ±4%"), L("25 °C, 3.3 V / −20 … 105 °C, 2.4 … 5.5 V / −40 … −20 °C", "25 °C, 3.3 V / −20 … 105 °C, 2.4 … 5.5 V / −40 … −20 °C")]
        ]),
        P("Only the electrical table states full conditions. The KIT runs at 4.7 … 5.0 V, not 3.3 V, so the ±1% figure does not apply directly: the honest number for this KIT at room temperature is ±2%. Use the electrical table, quote its conditions, and say which row you used.",
          "Chỉ bảng đặc tính điện mới ghi đủ điều kiện. KIT chạy ở 4.7 … 5.0 V chứ không phải 3.3 V, nên con số ±1% không áp dụng trực tiếp: con số trung thực cho KIT này ở nhiệt độ phòng là ±2%. Hãy dùng bảng đặc tính điện, trích cả điều kiện, và nói rõ bạn dùng dòng nào.")
      ],
      fw: [
        P("Firmware constants that come from a document carry the citation in a comment. When the constant is wrong, the comment tells the reader where to check.",
          "Hằng số firmware lấy từ tài liệu phải kèm trích dẫn trong comment. Khi hằng số sai, comment cho người đọc biết phải kiểm tra ở đâu."),
        CODE("pseudo", "Pseudo-code", L(
          "CONST HIRC_TOLERANCE = 2 %     // DS Rev 1.03 Table 8.3-1 p40, -20..105 C, 2.4..5.5 V\nCONST VDD_KIT_MIN     = 4.7 V   // v2 PROJECT DECISIONS (owner), measured in lesson 01.1\nCONST P1M1_ADDR       = 0xB3    // TRM Rev 1.05 Table 6.1-1 p39, SFR page 0",
          "CONST HIRC_TOLERANCE = 2 %     // DS Rev 1.03 Table 8.3-1 p40, -20..105 C, 2.4..5.5 V\nCONST VDD_KIT_MIN     = 4.7 V   // v2 PROJECT DECISIONS (chủ KIT), đã đo ở lesson 01.1\nCONST P1M1_ADDR       = 0xB3    // TRM Rev 1.05 Table 6.1-1 p39, SFR page 0"))
      ],
      elec: [],
      meas: [],
      fail: [
        UL([
          L("<strong>Quoting the overview.</strong> \"HIRC ±1%\" from DS p7 leads to a baud-rate budget that is too tight at 5 V.", "<strong>Trích phần tổng quan.</strong> \"HIRC ±1%\" từ DS p7 dẫn tới tính toán sai số baud rate quá chặt ở 5 V."),
          L("<strong>Reading an old revision.</strong> Page numbers and values move between revisions. Always write the revision.", "<strong>Đọc revision cũ.</strong> Số trang và giá trị thay đổi giữa các revision. Luôn ghi revision."),
          L("<strong>Taking family text as package fact.</strong> Planning for P4 or P5 pins that do not exist on TSSOP20.", "<strong>Coi đoạn mô tả chung là thông tin của gói chip.</strong> Lập kế hoạch cho chân P4, P5 vốn không có trên TSSOP20.")
        ])
      ],
      ts: [
        [L("Two documents give different values", "Hai tài liệu cho giá trị khác nhau"), L("Conditions, revision, package", "Điều kiện, revision, gói chip"), L("Different conditions or family text", "Khác điều kiện hoặc là đoạn mô tả chung")],
        [L("A colleague cannot find your fact", "Đồng nghiệp không tìm thấy thông số bạn ghi"), L("Your citation", "Trích dẫn của bạn"), L("Missing revision, table or page", "Thiếu revision, bảng hoặc trang")],
        [L("The PDF page does not match your page number", "Trang PDF không khớp số trang bạn ghi"), L("Printed footer vs viewer index", "Footer in so với số trang trên trình xem"), L("Different document or revision", "Khác tài liệu hoặc revision")]
      ],
      refl: [
        L("When the manifest and the schematic disagree (gap <a href=\"#/analysis/gaps/g7\">g7</a>: P1.6 on header C4), what would you check on the real board?", "Khi manifest và schematic mâu thuẫn (gap <a href=\"#/analysis/gaps/g7\">g7</a>: P1.6 trên header C4), bạn sẽ kiểm tra gì trên board thật?"),
        L("Why is a fact without conditions dangerous in firmware?", "Vì sao một thông số không kèm điều kiện lại nguy hiểm trong firmware?"),
        L("Which question about the KIT could none of the four documents answer?", "Câu hỏi nào về KIT mà không tài liệu nào trong bốn tài liệu trả lời được?")
      ],
      exer: [
        { lvl: "b", v: L("Find and cite: VDD absolute maximum, the pin number of P1.5, the reset value of P1M1.", "Tìm và trích dẫn: absolute maximum của VDD, số chân của P1.5, reset value của P1M1.") },
        { lvl: "c", v: L("Answer ten questions from the Pin Audit page, each with a five-part citation.", "Trả lời mười câu hỏi từ trang Pin Audit, mỗi câu kèm trích dẫn năm phần.") },
        { lvl: "x", v: L("Find one more place where the datasheet and the TRM describe the same thing differently. Write it as a gap entry: what, where, which one you trust and why.", "Tìm thêm một chỗ datasheet và TRM mô tả cùng một thứ theo cách khác nhau. Ghi lại như một mục gap: cái gì, ở đâu, bạn tin nguồn nào và vì sao.") }
      ]
    },

    /* ================================================================ 02.2 */
    {
      id: "l02-2", num: "02.2", h: 3,
      title: L("Reading register descriptions", "Đọc mô tả register"),
      kw: ["SFR", "SFR map", "SFR page", "SFRS", "reset value", "bit-addressable", "P1M1", "P1M2", "CONFIG0", "register table"],
      tools: [], hw: [], ext: [], per: ["sfr", "gpio"], pins: [],
      overview: [
        P("Register programming starts with reading a register description correctly: address, SFR page, reset value, bit names and access type. This lesson takes P1M1, P1M2 and CONFIG0 as worked examples and shows a real inconsistency inside the TRM, so you learn to cross-check before you trust a single table.",
          "Lập trình register bắt đầu từ việc đọc đúng mô tả register: địa chỉ, SFR page, reset value, tên bit và kiểu truy cập. Lesson này lấy P1M1, P1M2 và CONFIG0 làm ví dụ, và chỉ ra một mâu thuẫn thật trong TRM, để bạn học cách đối chiếu trước khi tin vào một bảng duy nhất.")
      ],
      objectives: [
        L("Locate any SFR in the SFR memory map, including its page.", "Tìm được bất kỳ SFR nào trên SFR memory map, kể cả page của nó."),
        L("Read address, reset value, bit fields and R/W type from a register description.", "Đọc địa chỉ, reset value, các trường bit và kiểu R/W từ mô tả register."),
        L("Decide which SFRs are bit-addressable.", "Xác định SFR nào bit-addressable."),
        L("Cross-check a register fact in two places and record any disagreement.", "Đối chiếu một thông tin register ở hai chỗ và ghi lại nếu có mâu thuẫn.")
      ],
      prereq: { req: ["l02-1"], note: [] },
      scope: [
        { d: "TRM", s: "6.1.5 Data Memory", p: "29", what: L("SFR space 80H … FFH, direct addressing; bit-addressable SFRs end in 0H or 8H.", "Vùng SFR 80H … FFH, direct addressing; SFR bit-addressable có địa chỉ tận cùng 0H hoặc 8H.") },
        { d: "TRM", s: "6.1.6 SFR: SFR Page Selection", p: "31–32", what: L("SFRS at 91H, all pages, TA protected; SFRPAGE bit.", "SFRS ở 91H, mọi page, có TA bảo vệ; bit SFRPAGE.") },
        { d: "TRM", s: "6.1.6.4 SFR Memory Map, Table 6.1-1", p: "39", what: L("Address grid with page 0 / page 1 rows.", "Lưới địa chỉ với hàng page 0 / page 1.") },
        { d: "TRM", s: "Table 6.1-2 SFR Definitions and Reset Values", p: "40–44", what: L("Per-SFR summary: address (page), bits, reset value; notes [1]–[7].", "Tóm tắt từng SFR: địa chỉ (page), bit, reset value; chú thích [1]–[7].") },
        { d: "TRM", s: "6.4.2 Register Description", p: "203–209", what: L("Px, PxM1, PxM2 descriptions.", "Mô tả Px, PxM1, PxM2.") },
        { d: "TRM", s: "6.1.4 Config Bytes", p: "24–28", what: L("CONFIG0, CONFIG1, CONFIG2, CONFIG4 bit tables.", "Bảng bit của CONFIG0, CONFIG1, CONFIG2, CONFIG4.") }
      ],
      hwNote: [], extNote: [],
      theory: [
        H("Where SFRs live", "SFR nằm ở đâu"),
        P("The 8051 has 128 addresses for SFRs: 80H … FFH, reached by direct addressing (TRM §6.1.5 p29). The same addresses reached by indirect addressing are the upper 128 bytes of RAM, a different memory. The MS51 needs more than 128 SFRs, so it adds a second page. The SFRS register at 91H selects page 0 or page 1; by default every access targets page 0 (TRM §6.1.6 p31–32). Changing SFRS needs a Timed Access sequence, which Ch 07 teaches.",
          "8051 có 128 địa chỉ cho SFR: 80H … FFH, truy cập bằng direct addressing (TRM §6.1.5 p29). Cùng các địa chỉ đó nhưng truy cập bằng indirect addressing là 128 byte RAM phía trên, một vùng nhớ khác. MS51 cần hơn 128 SFR nên có thêm page thứ hai. Register SFRS ở 91H chọn page 0 hoặc page 1; mặc định mọi truy cập đều vào page 0 (TRM §6.1.6 p31–32). Muốn đổi SFRS phải dùng trình tự Timed Access, sẽ học ở Ch 07."),
        H("Reading the SFR memory map", "Đọc SFR memory map"),
        P("Table 6.1-1 (TRM p39) is a grid. The row label is the base address (80, 88, … F8), the column adds 0 … 7, and each row has a page 0 line and a page 1 line. Where only one name fills the cell, it is the same register on both pages. Example, row B0: P3 at B0H; P0M1 at B1H page 0 and P0S at B1H page 1; P1M1 at B3H page 0 and P1S at B3H page 1; P1M2 at B4H page 0 and P1SR at B4H page 1.",
          "Table 6.1-1 (TRM p39) là một lưới. Nhãn hàng là địa chỉ gốc (80, 88, … F8), cột cộng thêm 0 … 7, và mỗi hàng có một dòng page 0 và một dòng page 1. Ô chỉ có một tên nghĩa là cùng một register ở cả hai page. Ví dụ hàng B0: P3 ở B0H; P0M1 ở B1H page 0 và P0S ở B1H page 1; P1M1 ở B3H page 0 và P1S ở B3H page 1; P1M2 ở B4H page 0 và P1SR ở B4H page 1."),
        P("Column 0/8 is shaded: those SFRs (P0, TCON, P1, SCON, P2, IE, P3, IP, …) are bit-addressable, because their address ends in 0H or 8H (TRM §6.1.5 p29). P1 is at 90H, so the bit P1.5 has the bit address 90H + 5 = 95H.",
          "Cột 0/8 được tô màu: các SFR này (P0, TCON, P1, SCON, P2, IE, P3, IP, …) bit-addressable vì địa chỉ tận cùng 0H hoặc 8H (TRM §6.1.5 p29). P1 ở 90H, nên bit P1.5 có địa chỉ bit 90H + 5 = 95H."),
        H("Anatomy of a register description", "Cấu trúc một mô tả register"),
        TBL([L("Field", "Trường"), "P1M1", L("Where", "Ở đâu")], [
          [L("Address and page", "Địa chỉ và page"), L("B3H, page 0", "B3H, page 0"), "Table 6.1-1 p39, Table 6.1-2 p42"],
          [L("Reset value", "Reset value"), "1111_1111b", "Table 6.1-2 p42, p208"],
          [L("Bits", "Các bit"), "P1M1.7 … P1M1.0", "Table 6.1-2 p42"],
          [L("Meaning", "Ý nghĩa"), L("Together with P1M2, selects the I/O mode of each P1 pin", "Cùng với P1M2, chọn I/O mode của từng chân P1"), "Table 6.4-1 p201"]
        ], "reg-table"),
        TBL(["PxM1.n", "PxM2.n", "I/O mode"], [
          ["0", "0", "Quasi-bidirectional"], ["0", "1", "Push-pull"], ["1", "0", L("Input-only (high-impedance), after any reset", "Input-only (high-impedance), sau mọi reset")], ["1", "1", "Open-drain"]
        ], "reg-table"),
        P("Reset values check each other: P1M1 resets to 1111_1111b and P1M2 to 0000_0000b, which is mode 1/0 = input-only for every pin. That matches the TRM statement \"the default configuration is input-only (high-impedance) after any reset\" (TRM §6.4.1 p201). Consequence for Ch 03: until firmware writes P1M1/P1M2, LED3 cannot light.",
          "Các reset value kiểm chứng lẫn nhau: P1M1 reset về 1111_1111b và P1M2 về 0000_0000b, tức mode 1/0 = input-only cho mọi chân. Điều này khớp với câu \"the default configuration is input-only (high-impedance) after any reset\" trong TRM (§6.4.1 p201). Hệ quả cho Ch 03: chừng nào firmware chưa ghi P1M1/P1M2, LED3 chưa thể sáng."),
        NOTE("warn", L("A real inconsistency in the TRM", "Một mâu thuẫn thật trong TRM"), [
          P("The register description on TRM p208 lists \"P1M1 B3H, Page 1\" and \"P3M1 C2H, Page 1\". The SFR memory map (p39) and the SFR definitions table (p42) both put P1M1 at B3H <strong>page 0</strong> and P3M1 at <strong>ACH page 0</strong>. Two sources agree against one, and B3H page 1 is P1S in both of them.",
            "Mô tả register ở TRM p208 ghi \"P1M1 B3H, Page 1\" và \"P3M1 C2H, Page 1\". SFR memory map (p39) và bảng SFR definitions (p42) đều đặt P1M1 ở B3H <strong>page 0</strong> và P3M1 ở <strong>ACH page 0</strong>. Hai nguồn thống nhất, chống lại một nguồn, và B3H page 1 trong cả hai nguồn đó là P1S."),
            P("The course follows the map and the summary table: P1M1 = B3H page 0. Lesson 03.5 confirms it on hardware: if P1M1 were on page 1, writing it without switching pages would not change the LED.",
              "Khóa học theo map và bảng tóm tắt: P1M1 = B3H page 0. Lesson 03.5 xác nhận trên phần cứng: nếu P1M1 nằm ở page 1 thì ghi vào mà không đổi page sẽ không làm LED thay đổi.")
        ]),
        H("CONFIG bytes are not SFRs", "CONFIG bytes không phải SFR"),
        P("CONFIG0 … CONFIG4 are flash bytes written by the programmer, not by normal instructions (TRM §6.1.4 p24). Some of their bits are copied into SFR bits after reset. Their bit tables read the same way as an SFR table, with one extra line: the factory default (1111 1111b for all of them). Lesson 03.4 uses them.",
          "CONFIG0 … CONFIG4 là các byte flash do mạch nạp ghi, không phải do lệnh thông thường (TRM §6.1.4 p24). Một số bit của chúng được chép vào bit SFR sau reset. Bảng bit của chúng đọc giống bảng SFR, thêm một dòng: giá trị mặc định khi xuất xưởng (1111 1111b cho tất cả). Lesson 03.4 sẽ dùng chúng."),
        P("A small trap: the CONFIG2 bit map (TRM p27) labels bits [6:4] as <code>CBOV[2:0]</code>, while the bit description gives <code>[5:4] CBOV[1:0]</code> with four values. Record which reading you use and why (the four listed values match two bits).",
          "Một cái bẫy nhỏ: bản đồ bit CONFIG2 (TRM p27) ghi các bit [6:4] là <code>CBOV[2:0]</code>, trong khi phần mô tả ghi <code>[5:4] CBOV[1:0]</code> với bốn giá trị. Hãy ghi lại bạn dùng cách đọc nào và vì sao (bốn giá trị được liệt kê khớp với hai bit).")
      ],
      fw: [
        P("Turning a register description into firmware is a mechanical step once the facts are checked. In SDCC, an SFR is declared at its address; the page is not part of the declaration, so the page must be right before the access.",
          "Chuyển mô tả register thành firmware là bước máy móc khi thông tin đã được kiểm chứng. Trong SDCC, SFR được khai báo tại địa chỉ của nó; page không nằm trong khai báo, nên page phải đúng trước khi truy cập."),
        CODE("c", "C · SDCC", L(
          "/* TRM Rev 1.05 Table 6.1-1 p39 / Table 6.1-2 p42 */\n__sfr  __at (0x90) P1;      /* page 0/1, bit-addressable    */\n__sfr  __at (0xB3) P1M1;    /* page 0, reset 1111_1111b     */\n__sfr  __at (0xB4) P1M2;    /* page 0, reset 0000_0000b     */\n__sbit __at (0x95) P1_5;    /* bit address 90H + 5          */",
          "/* TRM Rev 1.05 Table 6.1-1 p39 / Table 6.1-2 p42 */\n__sfr  __at (0x90) P1;      /* page 0/1, bit-addressable    */\n__sfr  __at (0xB3) P1M1;    /* page 0, reset 1111_1111b     */\n__sfr  __at (0xB4) P1M2;    /* page 0, reset 0000_0000b     */\n__sbit __at (0x95) P1_5;    /* địa chỉ bit 90H + 5          */")),
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE check_register(name)\n  a = lookup(name) IN SFR memory map          // Table 6.1-1\n  b = lookup(name) IN SFR definitions table   // Table 6.1-2\n  c = lookup(name) IN peripheral chapter      // e.g. TRM 6.4.2\n  IF a, b, c agree THEN RETURN a\n  ELSE RECORD gap(name, a, b, c); RETURN majority, then verify on hardware\nEND",
          "PROCEDURE check_register(name)\n  a = lookup(name) IN SFR memory map          // Table 6.1-1\n  b = lookup(name) IN SFR definitions table   // Table 6.1-2\n  c = lookup(name) IN chương ngoại vi         // vd. TRM 6.4.2\n  IF a, b, c khớp nhau THEN RETURN a\n  ELSE RECORD gap(name, a, b, c); RETURN theo đa số, rồi kiểm chứng trên phần cứng\nEND"))
      ],
      elec: [],
      meas: [],
      fail: [
        UL([
          L("<strong>Right address, wrong page.</strong> Writing B3H while SFRS selects page 1 writes P1S (Schmitt trigger select), not P1M1. Nothing obvious happens; the pin mode is unchanged.", "<strong>Đúng địa chỉ, sai page.</strong> Ghi B3H khi SFRS đang chọn page 1 sẽ ghi vào P1S (chọn Schmitt trigger), không phải P1M1. Không có gì rõ ràng xảy ra; mode của chân không đổi."),
          L("<strong>Bit access on a non-bit-addressable SFR.</strong> P1M1 (B3H) is not bit-addressable. A <code>__sbit</code> declared inside it points at a different bit.", "<strong>Truy cập bit trên SFR không bit-addressable.</strong> P1M1 (B3H) không bit-addressable. Một <code>__sbit</code> khai báo trong đó sẽ trỏ tới bit khác."),
          L("<strong>Trusting one table.</strong> The p208 page error would cost hours of debugging if copied blindly.", "<strong>Tin một bảng duy nhất.</strong> Lỗi page ở p208 sẽ tốn hàng giờ debug nếu chép mà không kiểm tra.")
        ])
      ],
      ts: [
        [L("Register write has no effect", "Ghi register không có tác dụng"), L("SFR page at the time of the write; address in two tables", "SFR page lúc ghi; địa chỉ ở hai bảng"), L("Wrong page or wrong address", "Sai page hoặc sai địa chỉ")],
        [L("A bit write changes another register", "Ghi một bit làm đổi register khác"), L("Is the SFR address a multiple of 8?", "Địa chỉ SFR có chia hết cho 8 không?"), L("Bit access on a non-bit-addressable SFR", "Truy cập bit trên SFR không bit-addressable")],
        [L("Read-back differs from the written value", "Đọc lại khác giá trị đã ghi"), L("R/W type of each bit; for ports: latch vs pin", "Kiểu R/W của từng bit; với port: latch hay pin"), L("Read-only bits, or reading the pin instead of the latch", "Bit chỉ đọc, hoặc đọc pin thay vì latch")]
      ],
      refl: [
        L("Why does an 8051 need SFR paging at all, and what does it cost the programmer?", "Vì sao 8051 cần SFR paging, và lập trình viên phải trả giá gì?"),
        L("You found a disagreement between two tables. What evidence on hardware would settle it?", "Bạn tìm thấy mâu thuẫn giữa hai bảng. Bằng chứng nào trên phần cứng sẽ giải quyết được?"),
        L("Why can the reset value of P1M1/P1M2 be called a safety feature?", "Vì sao reset value của P1M1/P1M2 có thể coi là một tính năng an toàn?")
      ],
      exer: [
        { lvl: "b", v: L("From Table 6.1-1, list all SFRs on page 1 and the page-0 SFR that shares each address.", "Từ Table 6.1-1, liệt kê mọi SFR ở page 1 và SFR page 0 dùng chung địa chỉ.") },
        { lvl: "b", v: L("Compute the bit addresses of P1.2, P1.5 and P0.6.", "Tính địa chỉ bit của P1.2, P1.5 và P0.6.") },
        { lvl: "c", v: L("Write SDCC declarations for P0, P0M1, P0M2, P3, P3M1, P3M2 with a citation comment each. Cross-check every address in two tables.", "Viết khai báo SDCC cho P0, P0M1, P0M2, P3, P3M1, P3M2, mỗi dòng có comment trích dẫn. Đối chiếu mọi địa chỉ ở hai bảng.") },
        { lvl: "x", v: L("Read CONFIG0 … CONFIG4 and write, for each bit, what happens if it is programmed to 0. Keep it for lesson 03.4.", "Đọc CONFIG0 … CONFIG4 và ghi lại, với từng bit, điều gì xảy ra nếu nạp bit đó về 0. Giữ lại cho lesson 03.4.") }
      ]
    },

    /* ================================================================ 02.3 */
    {
      id: "l02-3", num: "02.3", h: 2.5,
      title: L("Reading electrical tables", "Đọc bảng đặc tính điện"),
      kw: ["electrical characteristics", "min", "typ", "max", "test conditions", "absolute maximum", "VIH", "VIL", "Schmitt trigger", "source current", "sink current"],
      tools: [], hw: ["led3"], ext: [], per: ["gpio"], pins: ["P1.5"],
      overview: [
        P("An electrical table is a contract with conditions. This lesson reads the MS51 I/O and absolute-maximum tables, turns their formulas into numbers for the KIT supply of 4.7 … 5.0 V, and uses them on two real questions: is LED3 within limits, and why can the signal generator not drive an MS51 pin directly?",
          "Bảng đặc tính điện là một hợp đồng có điều kiện. Lesson này đọc bảng I/O và bảng absolute maximum của MS51, chuyển công thức thành con số cho nguồn KIT 4.7 … 5.0 V, rồi dùng chúng cho hai câu hỏi thật: LED3 có nằm trong giới hạn không, và vì sao bộ phát sóng không được lái trực tiếp một chân MS51?")
      ],
      objectives: [
        L("Read min/typ/max values together with their test conditions and notes.", "Đọc giá trị min/typ/max cùng điều kiện test và chú thích."),
        L("Compute input thresholds at the measured VDD.", "Tính ngưỡng input ở VDD đo được."),
        L("Separate operating characteristics from absolute maximum ratings.", "Phân biệt đặc tính hoạt động với absolute maximum ratings."),
        L("Check a load (LED3) against the source-current limits.", "Kiểm tra một tải (LED3) với giới hạn dòng source.")
      ],
      prereq: { req: ["l02-1", "l01-1"], note: [] },
      scope: [
        { d: "DS", s: "8.2.3.1 PIN Input Characteristics, Table 8.2-5", p: "37", what: L("V<sub>IL</sub>, V<sub>IL1</sub>, V<sub>IH</sub>, V<sub>IH1</sub>, V<sub>HY</sub>, I<sub>LK</sub>, notes 1–3.", "V<sub>IL</sub>, V<sub>IL1</sub>, V<sub>IH</sub>, V<sub>IH1</sub>, V<sub>HY</sub>, I<sub>LK</sub>, chú thích 1–3.") },
        { d: "DS", s: "8.2.3.2 I/O Output Characteristics, Table 8.2-6", p: "38", what: L("I<sub>SR</sub> (quasi and push-pull), I<sub>SK</sub>, C<sub>IO</sub>.", "I<sub>SR</sub> (quasi và push-pull), I<sub>SK</sub>, C<sub>IO</sub>.") },
        { d: "DS", s: "8.7 Absolute Maximum Ratings, Tables 8.7-1, 8.7-2", p: "52", what: L("V<sub>IN</sub>, I<sub>IO</sub> per pin and total, injection note.", "V<sub>IN</sub>, I<sub>IO</sub> mỗi chân và tổng, chú thích injection.") },
        { d: "DS", s: "8.3.1 HIRC, Tables 8.3-1, 8.3-2", p: "40–41", what: L("Conditions columns: an example of rows that differ only by condition.", "Cột điều kiện: ví dụ các dòng chỉ khác nhau ở điều kiện.") }
      ],
      hwNote: [P("LED3 on P1.5 (R4 330R to GND) is the worked example. No measurement here; lesson 03.5 measures it.", "LED3 trên P1.5 (R4 330R xuống GND) là ví dụ tính toán. Lesson này chưa đo; lesson 03.5 sẽ đo.")],
      extNote: [],
      theory: [
        H("How to read a row", "Cách đọc một dòng"),
        UL([
          L("<strong>Min / Max</strong> are limits the device meets under the stated conditions. <strong>Typ</strong> is a typical value, not a promise.", "<strong>Min / Max</strong> là giới hạn chip đáp ứng trong điều kiện đã nêu. <strong>Typ</strong> là giá trị điển hình, không phải cam kết."),
          L("<strong>Test conditions</strong> (VDD, temperature, load) belong to the number. Without them the number means little.", "<strong>Điều kiện test</strong> (VDD, nhiệt độ, tải) là một phần của con số. Không có chúng, con số gần như vô nghĩa."),
          L("<strong>Notes</strong> say how the value was obtained: \"Guaranteed by characterization result, not tested in production\" means no part is tested for it at the factory.", "<strong>Chú thích</strong> cho biết giá trị có được bằng cách nào: \"Guaranteed by characterization result, not tested in production\" nghĩa là không chip nào được test thông số này ở nhà máy.")
        ]),
        H("Input thresholds at the KIT supply", "Ngưỡng input ở nguồn KIT"),
        TBL([L("Symbol (DS p37)", "Ký hiệu (DS p37)"), L("Formula", "Công thức"), "VDD = 4.7 V", "VDD = 5.0 V"], [
          [L("V<sub>IL</sub> max", "V<sub>IL</sub> max"), "0.3 × VDD", "1.41 V", "1.50 V"],
          [L("V<sub>IH</sub> min (TTL input)", "V<sub>IH</sub> min (TTL input)"), "0.2 × VDD + 0.9", "1.84 V", "1.90 V"],
          [L("V<sub>IH1</sub> min (Schmitt input)", "V<sub>IH1</sub> min (Schmitt input)"), "0.7 × VDD", "3.29 V", "3.50 V"],
          [L("V<sub>HY</sub> typ (Schmitt hysteresis)", "V<sub>HY</sub> typ (Schmitt hysteresis)"), "0.2 × VDD", "0.94 V", "1.00 V"]
        ]),
        P("The table itself is not perfectly consistent: V<sub>IL</sub> has min 0 and max 0.3 × VDD, while V<sub>IL1</sub> (TTL) has min V<sub>SS</sub> − 0.3 and max 0.2 × VDD − 0.1. Which row applies depends on the input type selected by PxS (TTL or Schmitt, TRM §6.4.1 p201). Use the stricter value when unsure, and write which row you used.",
          "Bản thân bảng không hoàn toàn nhất quán: V<sub>IL</sub> có min 0 và max 0.3 × VDD, trong khi V<sub>IL1</sub> (TTL) có min V<sub>SS</sub> − 0.3 và max 0.2 × VDD − 0.1. Dòng nào áp dụng tùy loại input được chọn bằng PxS (TTL hay Schmitt, TRM §6.4.1 p201). Khi không chắc, dùng giá trị chặt hơn và ghi rõ bạn dùng dòng nào."),
        H("Operating values versus absolute maximum", "Giá trị hoạt động và absolute maximum"),
        P("Absolute maximum ratings (DS §8.7 p52) are stress limits: beyond them the part may be damaged, and even at them correct operation is not guaranteed. They are never design targets. For the I/O pins: V<sub>IN</sub> from V<sub>SS</sub> − 0.3 V to 5.5 V; 22 mA sunk or 10 mA sourced by one pin; 100 mA sunk or sourced by all pins together.",
          "Absolute maximum ratings (DS §8.7 p52) là giới hạn chịu đựng: vượt quá có thể hỏng chip, và ngay tại giới hạn cũng không đảm bảo hoạt động đúng. Chúng không bao giờ là mục tiêu thiết kế. Với chân I/O: V<sub>IN</sub> từ V<sub>SS</sub> − 0.3 V tới 5.5 V; một chân sink 22 mA hoặc source 10 mA; tất cả các chân cộng lại sink hoặc source 100 mA."),
        H("Worked example 1: LED3", "Ví dụ 1: LED3"),
        P("Push-pull HIGH on P1.5 drives R4 330R and LED3. With V<sub>F</sub> unknown (gap <a href=\"#/analysis/gaps/g20\">g20</a>), take a range: I ≈ (V<sub>OH</sub> − V<sub>F</sub>) / 330 Ω. At V<sub>OH</sub> ≈ VDD = 5.0 V and V<sub>F</sub> = 1.8 V this gives about 9.7 mA; at V<sub>F</sub> = 3.0 V about 6 mA. DS Table 8.2-6 p38 lists −9 … −9.6 mA source current at V<sub>IN</sub> = VDD − 0.4 V (VDD = 5.5 V), so with a low-V<sub>F</sub> LED the pin sits a few hundred mV below VDD, and the current lands close to the 10 mA absolute-maximum source rating. The design is acceptable for one LED but leaves no margin; lesson 03.5 measures the real value.",
          "Push-pull HIGH trên P1.5 lái R4 330R và LED3. Vì V<sub>F</sub> chưa biết (gap <a href=\"#/analysis/gaps/g20\">g20</a>), hãy lấy một khoảng: I ≈ (V<sub>OH</sub> − V<sub>F</sub>) / 330 Ω. Với V<sub>OH</sub> ≈ VDD = 5.0 V và V<sub>F</sub> = 1.8 V thì khoảng 9.7 mA; với V<sub>F</sub> = 3.0 V thì khoảng 6 mA. DS Table 8.2-6 p38 ghi dòng source −9 … −9.6 mA ở V<sub>IN</sub> = VDD − 0.4 V (VDD = 5.5 V), nên với LED có V<sub>F</sub> thấp, chân sẽ thấp hơn VDD vài trăm mV, và dòng nằm sát giới hạn absolute maximum 10 mA source. Thiết kế chấp nhận được cho một LED nhưng không còn dự trữ; lesson 03.5 sẽ đo giá trị thật."),
        H("Worked example 2: the signal generator", "Ví dụ 2: bộ phát sóng"),
        P("The generator gives about 2.5 Vpp, symmetric around 0 V (owner), so it swings from about −1.25 V to +1.25 V. The negative half is far below V<sub>SS</sub> − 0.3 V, the absolute minimum for V<sub>IN</sub>. The positive peak, 1.25 V, is below V<sub>IL</sub> max (1.41 V at 4.7 V) and far below V<sub>IH</sub>: the pin would never even see a valid HIGH. Both facts lead to rule cf10: never connect the generator directly to a pin.",
          "Bộ phát sóng cho khoảng 2.5 Vpp, đối xứng quanh 0 V (chủ KIT), nên dao động từ khoảng −1.25 V tới +1.25 V. Nửa âm thấp hơn nhiều so với V<sub>SS</sub> − 0.3 V, mức tối thiểu tuyệt đối của V<sub>IN</sub>. Đỉnh dương 1.25 V còn thấp hơn V<sub>IL</sub> max (1.41 V ở 4.7 V) và xa V<sub>IH</sub>: chân thậm chí không bao giờ thấy một mức HIGH hợp lệ. Cả hai điều dẫn tới quy tắc cf10: không bao giờ nối thẳng bộ phát sóng vào chân.")
      ],
      fw: [
        P("Thresholds become constants in firmware design reviews, never magic numbers.", "Ngưỡng trở thành hằng số trong review thiết kế firmware, không bao giờ là số ma thuật."),
        CODE("pseudo", "Pseudo-code", L(
          "FUNCTION input_ok(v_low, v_high, vdd, input_type)\n  IF input_type == SCHMITT THEN vih = 0.7 * vdd         // DS Table 8.2-5 p37\n  ELSE vih = 0.2 * vdd + 0.9\n  vil = 0.3 * vdd\n  IF v_low  < -0.3 OR v_high > 5.5 THEN RETURN DAMAGE  // DS Table 8.7-1 p52\n  IF v_low  > vil THEN RETURN NO_VALID_LOW\n  IF v_high < vih THEN RETURN NO_VALID_HIGH\n  RETURN OK\nEND",
          "FUNCTION input_ok(v_low, v_high, vdd, input_type)\n  IF input_type == SCHMITT THEN vih = 0.7 * vdd         // DS Table 8.2-5 p37\n  ELSE vih = 0.2 * vdd + 0.9\n  vil = 0.3 * vdd\n  IF v_low  < -0.3 OR v_high > 5.5 THEN RETURN DAMAGE  // DS Table 8.7-1 p52\n  IF v_low  > vil THEN RETURN NO_VALID_LOW\n  IF v_high < vih THEN RETURN NO_VALID_HIGH\n  RETURN OK\nEND"))
      ],
      elec: [
        P("Between V<sub>IL</sub> max and V<sub>IH</sub> min there is a band where the input state is undefined. A slow edge spends time in that band; a TTL input may toggle several times, a Schmitt input switches once thanks to its hysteresis. This is why the RC on nRESET (R5 10K, C8 1 µF) and button inputs later in the course rely on Schmitt inputs.",
          "Giữa V<sub>IL</sub> max và V<sub>IH</sub> min có một vùng mà trạng thái input không xác định. Một cạnh chậm sẽ ở lâu trong vùng đó; input TTL có thể lật nhiều lần, input Schmitt chỉ lật một lần nhờ hysteresis. Đó là lý do mạch RC trên nRESET (R5 10K, C8 1 µF) và các input nút nhấn ở phần sau dựa vào input Schmitt.")
      ],
      meas: [],
      fail: [
        UL([
          L("<strong>Using typ as a limit.</strong> A design that works only at typical values fails on some parts.", "<strong>Dùng typ làm giới hạn.</strong> Thiết kế chỉ chạy được ở giá trị điển hình sẽ hỏng trên một số chip."),
          L("<strong>Designing to absolute maximum.</strong> 10 mA is not an operating current; it is the edge of damage.", "<strong>Thiết kế theo absolute maximum.</strong> 10 mA không phải dòng hoạt động; đó là ranh giới gây hỏng."),
          L("<strong>Computing at 5 V when the KIT gives 4.7 V.</strong> Thresholds scale with VDD; use the measured value.", "<strong>Tính ở 5 V khi KIT chỉ cấp 4.7 V.</strong> Ngưỡng thay đổi theo VDD; dùng giá trị đo được.")
        ])
      ],
      ts: [
        [L("An input reads random values", "Input đọc giá trị ngẫu nhiên"), L("Input voltage against V<sub>IL</sub>/V<sub>IH</sub> at the measured VDD", "Điện áp input so với V<sub>IL</sub>/V<sub>IH</sub> ở VDD đo được"), L("Signal inside the undefined band, or a floating input", "Tín hiệu nằm trong vùng không xác định, hoặc input thả nổi")],
        [L("Output HIGH sags under load", "Output HIGH bị sụt khi có tải"), L("Load current against I<sub>SR</sub> (DS p38)", "Dòng tải so với I<sub>SR</sub> (DS p38)"), L("Normal output resistance; too much load", "Điện trở output bình thường; tải quá lớn")],
        [L("A pin was exposed to a negative voltage", "Chân bị đặt điện áp âm"), L("Absolute maximum, injection note (DS p52)", "Absolute maximum, chú thích injection (DS p52)"), L("Possible damage: retest the pin before trusting it", "Có thể đã hỏng: test lại chân trước khi tin dùng")]
      ],
      refl: [
        L("Why does the datasheet give source current at V<sub>IN</sub> = VDD − 0.4 V instead of at a short circuit?", "Vì sao datasheet ghi dòng source ở V<sub>IN</sub> = VDD − 0.4 V thay vì lúc ngắn mạch?"),
        L("Which values in Table 8.2-5 are guaranteed only by characterization, and how does that change your design margin?", "Giá trị nào trong Table 8.2-5 chỉ được đảm bảo bằng characterization, và điều đó thay đổi dự trữ thiết kế của bạn ra sao?"),
        L("If the generator had a DC offset, what offset and amplitude would satisfy <code>input_ok()</code> for a Schmitt input at 4.7 V?", "Nếu bộ phát sóng có DC offset, offset và biên độ nào sẽ thỏa <code>input_ok()</code> cho input Schmitt ở 4.7 V?")
      ],
      exer: [
        { lvl: "b", v: L("Recompute the threshold table at your measured VDD from lesson 01.1.", "Tính lại bảng ngưỡng ở VDD bạn đo được trong lesson 01.1.") },
        { lvl: "c", v: L("Check SW4 on P1.2: with R6 10K pull-up, are the pressed and released levels valid for both TTL and Schmitt inputs?", "Kiểm tra SW4 trên P1.2: với pull-up R6 10K, mức khi nhấn và khi nhả có hợp lệ cho cả input TTL lẫn Schmitt không?") },
        { lvl: "c", v: L("Two LEDs like LED3 on two pins of the same port: does the total stay within the 100 mA total rating? What about eight?", "Hai LED như LED3 trên hai chân của cùng port: tổng dòng có nằm trong giới hạn tổng 100 mA không? Còn tám LED thì sao?") },
        { lvl: "x", v: L("Use the formula f<sub>max</sub> = 2 / (3 × (t<sub>f</sub> + t<sub>r</sub>)) from DS Table 8.3-5 note 3 (p44) with the 30 pF, VDD ≥ 5.5 V values of normal and high slew-rate mode, and compare with the stated 24 MHz.", "Dùng công thức f<sub>max</sub> = 2 / (3 × (t<sub>f</sub> + t<sub>r</sub>)) trong chú thích 3 của DS Table 8.3-5 (p44) với giá trị 30 pF, VDD ≥ 5.5 V của normal mode và high slew-rate mode, rồi so với 24 MHz được công bố.") }
      ]
    }
  ]);
})(window.LK);
