/*
 * Chapter 09: GPIO modes & port structure (15 h)
 * Facts: TRM Rev 1.05 §6.4 GPIO (p201–214), Table 6.1-1 SFR map p39,
 * Table 6.1-2 p42, power management p173; DS Rev 1.03 Table 6.4-1 p23,
 * Table 8.2-5 p37, Table 8.2-6 p38, Table 8.7-2 p52.
 * Inconsistencies: see doc-inconsistencies.md (M02, M17, M25).
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  var MODE_TABLE = TBL(["PxM1.n", "PxM2.n", L("Mode", "Mode"), L("Pull-high", "Pull-high"), L("Pull-low", "Pull-low")], [
    ["0", "0", "Quasi-bidirectional", L("very weak while latch = 1; strong for 2 CPU clocks on a 0→1 latch change", "very weak khi latch = 1; strong trong 2 CPU clock khi latch đổi 0→1"), L("strong when latch = 0", "strong khi latch = 0")],
    ["0", "1", "Push-pull", L("strong when latch = 1", "strong khi latch = 1"), L("strong when latch = 0", "strong khi latch = 0")],
    ["1", "0", L("Input-only (reset default)", "Input-only (mặc định sau reset)"), L("none", "không"), L("none", "không")],
    ["1", "1", "Open-drain", L("none", "không"), L("strong when latch = 0", "strong khi latch = 0")]
  ], "reg-table");

  var SAFE_ORDER = L(
    "PROCEDURE gpio_mode(port, bit, mode, level)     // level = the latch value you want\n  SET latch(port, bit) = level                   // 1. latch first: no wrong level later\n  IF mode needs M1 = 0 THEN                       // quasi, push-pull\n     write M2 bit first, then clear M1 bit        // intermediate state never drives the opposite level\n  ELSE                                            // input-only, open-drain\n     set M1 bit first, then write M2 bit\n  END\nEND",
    "PROCEDURE gpio_mode(port, bit, mode, level)     // level = giá trị latch mong muốn\n  SET latch(port, bit) = level                   // 1. latch trước: không có mức sai về sau\n  IF mode cần M1 = 0 THEN                         // quasi, push-pull\n     ghi bit M2 trước, rồi xóa bit M1             // trạng thái trung gian không lái mức ngược\n  ELSE                                            // input-only, open-drain\n     đặt bit M1 trước, rồi ghi bit M2\n  END\nEND");

  K.add("ch09", [
    /* ================================================================ 09.1 */
    {
      id: "l09-1", num: "09.1", h: 3,
      title: L("Four modes, two registers", "Bốn mode, hai register"),
      kw: ["GPIO", "PxM1", "PxM2", "quasi-bidirectional", "push-pull", "input-only", "open-drain", "reset default", "output latch", "port SFR"],
      tools: ["osc", "la"], hw: ["mcu", "led3", "clean", "c6"], ext: ["osc", "la"], per: ["gpio", "sfr"], pins: ["P0.4", "P1.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Every MS51 pin has an output latch (written through P0, P1, P3) and a mode chosen by one bit in PxM1 and one in PxM2. The four combinations give four different output stages. This lesson builds the mode table from the TRM, checks the register addresses against the SFR map, and shows on a pin without load why the four modes cannot be told apart until a load is connected.",
          "Mỗi chân MS51 có một output latch (ghi qua P0, P1, P3) và một mode do một bit trong PxM1 và một bit trong PxM2 chọn. Bốn tổ hợp cho bốn tầng output khác nhau. Lesson này dựng bảng mode từ TRM, đối chiếu địa chỉ register với SFR map, và cho thấy trên một chân không có tải vì sao chưa phân biệt được bốn mode cho tới khi nối tải."),
        FIG("portModes", null, L("Output stage of each mode (after TRM Figures 6.4-1 … 6.4-4).", "Tầng output của từng mode (theo TRM Figure 6.4-1 … 6.4-4)."))
      ],
      objectives: [
        L("Configure any pin to any of the four modes with PxM1/PxM2.", "Đặt bất kỳ chân nào vào một trong bốn mode bằng PxM1/PxM2."),
        L("State the reset mode and latch value of every port, and their consequence on the KIT.", "Nêu mode và giá trị latch sau reset của mọi port, và hệ quả của chúng trên KIT."),
        L("Explain why writing a port SFR and reading it touch different things.", "Giải thích vì sao ghi và đọc một port SFR chạm vào hai thứ khác nhau."),
        L("Verify the mode-register addresses on hardware (inconsistency M17).", "Kiểm chứng địa chỉ register mode trên phần cứng (mâu thuẫn M17).")
      ],
      prereq: { req: ["l03-5", "l07-1", "l08-3"], note: [P("The LED3 blink of 03.5 already used push-pull. This chapter explains what was behind those two register writes.", "Chương trình nhấp nháy LED3 ở 03.5 đã dùng push-pull. Chương này giải thích những gì nằm sau hai lệnh ghi register đó.")] },
      scope: [
        { d: "TRM", s: "6.4.1 GPIO Mode, Table 6.4-1", p: "201", what: L("Four modes, PxM1/PxM2 encoding, input-only after any reset.", "Bốn mode, mã hóa PxM1/PxM2, input-only sau mọi reset.") },
        { d: "TRM", s: "Figures 6.4-1 … 6.4-4", p: "202–203", what: L("Output stage of each mode.", "Tầng output của từng mode.") },
        { d: "TRM", s: "6.4.2 Pn, PnM1, PnM2", p: "204–210", what: L("Port latches; reset values P0/P1 = FFH, P2/P3 = 01H; PxM1 = FFH, PxM2 = 00H, P3M1 = 01H.", "Port latch; reset value P0/P1 = FFH, P2/P3 = 01H; PxM1 = FFH, PxM2 = 00H, P3M1 = 01H.") },
        { d: "TRM", s: "Table 6.1-1 SFR Memory Map", p: "39", what: L("P0M1 B1H, P0M2 B2H, P1M1 B3H, P1M2 B4H, P3M1 ACH, P3M2 ADH, all page 0.", "P0M1 B1H, P0M2 B2H, P1M1 B3H, P1M2 B4H, P3M1 ACH, P3M2 ADH, tất cả page 0.") },
        { d: "DS", s: "6.4 GPIO, Table 6.4-1", p: "23", what: L("Same table as the TRM.", "Cùng bảng với TRM.") }
      ],
      hwNote: [P("P0.4 (header C6) is a clean pin with nothing on it: the test pin of this chapter. LED3 on P1.5 for comparison. Trace port P0.1/P0.3 and marker P0.0 from Ch 05.", "P0.4 (header C6) là chân sạch, không có gì gắn vào: chân thử của chương này. LED3 trên P1.5 để so sánh. Cổng trace P0.1/P0.3 và chân đánh dấu P0.0 từ Ch 05.")],
      extNote: [P("Oscilloscope CH1 on P0.4 with a 10× probe; logic analyzer on the trace port.", "Oscilloscope CH1 trên P0.4 với probe 10×; logic analyzer trên cổng trace.")],
      theory: [
        H("Latch, pin and mode", "Latch, chân và mode"),
        P("A write to P0 sets the output <strong>latch</strong>. A read of P0 returns the <strong>pin</strong> level (TRM p201). Between them sits the output stage, and PxM1/PxM2 decide which transistors of that stage the latch may switch on. Mode and latch are independent: you can write the latch of an input-only pin, and nothing happens on the pin until the mode changes.",
          "Ghi vào P0 là đặt <strong>latch</strong> output. Đọc P0 trả về mức trên <strong>chân</strong> (TRM p201). Giữa hai thứ đó là tầng output, và PxM1/PxM2 quyết định latch được bật transistor nào của tầng này. Mode và latch độc lập với nhau: có thể ghi latch của một chân input-only, và chân không thay đổi gì cho tới khi đổi mode."),
        MODE_TABLE,
        H("Where the registers are", "Register nằm ở đâu"),
        TBL([L("Register", "Register"), L("Address, page", "Địa chỉ, page"), L("Reset", "Reset"), L("Meaning after reset", "Ý nghĩa sau reset")], [
          ["P0 / P1", "80H / 90H, all pages", "FFH / FFH", L("latches = 1", "latch = 1")],
          ["P3", "B0H, all pages", "01H", L("only P3.0 exists on this package", "package này chỉ có P3.0")],
          ["P0M1 / P0M2", "B1H / B2H, page 0", "FFH / 00H", L("P0 all input-only", "P0 toàn bộ input-only")],
          ["P1M1 / P1M2", "B3H / B4H, page 0", "FFH / 00H", L("P1 all input-only", "P1 toàn bộ input-only")],
          ["P3M1 / P3M2", "ACH / ADH, page 0", "01H / 00H", L("P3.0 input-only", "P3.0 input-only")]
        ]),
        NOTE("warn", L("Document inconsistency M17", "Mâu thuẫn tài liệu M17"), L("Three register descriptions give other pages for the mode registers: p93 writes \"P3M1 ACH, Page 1\", p208 \"P1M1 B3H, Page 1\" and \"P3M1 C2H\", p209 \"P0M2 B2H, Page 1\". The SFR map (p39), the definitions table (p42) and the IAP example on p198, which encodes <code>MOV P0M1,#0</code> as <code>75h, 0B1h</code>, all agree on page 0. The course uses page 0; Task 2 confirms it. Full list: <code>doc-inconsistencies.md</code>.",
          "Ba mô tả register ghi page khác cho các register mode: p93 ghi \"P3M1 ACH, Page 1\", p208 ghi \"P1M1 B3H, Page 1\" và \"P3M1 C2H\", p209 ghi \"P0M2 B2H, Page 1\". SFR map (p39), bảng definitions (p42) và ví dụ IAP ở p198 (mã hóa <code>MOV P0M1,#0</code> thành <code>75h, 0B1h</code>) đều thống nhất là page 0. Khóa học dùng page 0; Bài đo 2 xác nhận. Danh sách đầy đủ: <code>doc-inconsistencies.md</code>.")),
        H("What the reset default means on this KIT", "Mặc định sau reset có ý nghĩa gì trên KIT này"),
        UL([
          L("Every pin is high impedance until firmware writes the mode registers. LED3 is dark because R4 and LED3 pull P1.5 to GND.", "Mọi chân ở trở kháng cao cho tới khi firmware ghi register mode. LED3 tắt vì R4 và LED3 kéo P1.5 xuống GND."),
          L("Latches are 1, so a pin switched to quasi or push-pull without first writing its latch goes HIGH. Lesson 09.5 turns this into a rule.", "Latch đều bằng 1, nên chân chuyển sang quasi hoặc push-pull mà chưa ghi latch trước sẽ lên HIGH. Lesson 09.5 biến điều này thành quy tắc."),
          L("Clean pins float: their level is whatever charge or noise is on them. TRM p202 warns that floating inputs cause leakage current.", "Chân sạch bị thả nổi: mức của chúng là điện tích hoặc nhiễu đang có trên chân. TRM p202 cảnh báo input thả nổi gây dòng rò."),
          L("P1.6 and P0.2 (ICP) are quasi with pull-up for about 60 ms after reset, then input-only (lesson 08.2).", "P1.6 và P0.2 (ICP) ở quasi có pull-up khoảng 60 ms sau reset, rồi thành input-only (lesson 08.2).")
        ])
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE set_mode(Mx1, Mx2, bit, mode)        // first version; 09.5 adds the safe order\n  CASE mode OF\n    QUASI:      Mx1.bit = 0; Mx2.bit = 0\n    PUSH_PULL:  Mx1.bit = 0; Mx2.bit = 1\n    INPUT:      Mx1.bit = 1; Mx2.bit = 0\n    OPEN_DRAIN: Mx1.bit = 1; Mx2.bit = 1\n  END\nEND\n\nENTRY main                                      // boot sequence of 08.3 first\n  FOR mode IN [INPUT, QUASI, PUSH_PULL, OPEN_DRAIN]\n    FOR latch IN [1, 0]\n      P0.4 latch = latch; set_mode(P0M1, P0M2, 4, mode)\n      trace_msg(0x10, [mode, latch, P0, P0M1, P0M2])\n      WAIT 500 ms\n  END",
          "PROCEDURE set_mode(Mx1, Mx2, bit, mode)        // phiên bản đầu; 09.5 thêm thứ tự an toàn\n  CASE mode OF\n    QUASI:      Mx1.bit = 0; Mx2.bit = 0\n    PUSH_PULL:  Mx1.bit = 0; Mx2.bit = 1\n    INPUT:      Mx1.bit = 1; Mx2.bit = 0\n    OPEN_DRAIN: Mx1.bit = 1; Mx2.bit = 1\n  END\nEND\n\nENTRY main                                      // trình tự boot của 08.3 trước\n  FOR mode IN [INPUT, QUASI, PUSH_PULL, OPEN_DRAIN]\n    FOR latch IN [1, 0]\n      latch P0.4 = latch; set_mode(P0M1, P0M2, 4, mode)\n      trace_msg(0x10, [mode, latch, P0, P0M1, P0M2])\n      WAIT 500 ms\n  END")),
        CODE("c", "C · SDCC (ms51_min.h additions)", L(
          "/* Port mode registers: TRM Table 6.1-1 p39, all PAGE 0 (see M17) */\n__sfr __at (0xB1) P0M1;   /* reset FFH */\n__sfr __at (0xB2) P0M2;   /* reset 00H */\n__sfr __at (0xB3) P1M1;   /* reset FFH */\n__sfr __at (0xB4) P1M2;   /* reset 00H */\n__sfr __at (0xAC) P3M1;   /* reset 01H */\n__sfr __at (0xAD) P3M2;   /* reset 00H */\n__sfr __at (0xB0) P3;     /* all pages, only P3.0 */\n__sbit __at (0x84) P0_4;\n\nenum { M_QUASI = 0, M_PP = 1, M_IN = 2, M_OD = 3 };  /* = (M1 << 1) | M2 */",
          "/* Register mode port: TRM Table 6.1-1 p39, tất cả PAGE 0 (xem M17) */\n__sfr __at (0xB1) P0M1;   /* reset FFH */\n__sfr __at (0xB2) P0M2;   /* reset 00H */\n__sfr __at (0xB3) P1M1;   /* reset FFH */\n__sfr __at (0xB4) P1M2;   /* reset 00H */\n__sfr __at (0xAC) P3M1;   /* reset 01H */\n__sfr __at (0xAD) P3M2;   /* reset 00H */\n__sfr __at (0xB0) P3;     /* mọi page, chỉ có P3.0 */\n__sbit __at (0x84) P0_4;\n\nenum { M_QUASI = 0, M_PP = 1, M_IN = 2, M_OD = 3 };  /* = (M1 << 1) | M2 */")),
        P("The enum value is the two register bits side by side, so it can be read straight from Table 6.4-1. Keep mode writes in one function: lessons 09.5 and 11.5 add the safe order and the KIT pin rules to it.", "Giá trị enum chính là hai bit register đặt cạnh nhau, nên đọc thẳng được từ Table 6.4-1. Giữ mọi lệnh ghi mode trong một hàm: lesson 09.5 và 11.5 sẽ thêm thứ tự an toàn và quy tắc chân của KIT vào hàm đó.")
      ],
      elec: [
        P("Without any load, an input-only or open-drain pin with latch 1 has no defined level: the probe sees leftover charge that decays through leakage (±1 µA max, DS Table 8.2-5 p37) and picks up mains hum. Quasi and push-pull with latch 1 both read VDD, because the 10 MΩ probe draws far less than even the very weak pull-up supplies. The difference between them only appears when something draws current: lesson 09.2.",
          "Không có tải, chân input-only hoặc open-drain với latch 1 không có mức xác định: probe thấy điện tích còn lại, điện tích này giảm dần qua dòng rò (tối đa ±1 µA, DS Table 8.2-5 p37) và nhiễm tiếng ù điện lưới. Quasi và push-pull với latch 1 đều đọc ra VDD, vì probe 10 MΩ hút dòng còn ít hơn nhiều so với very weak pull-up. Khác biệt giữa chúng chỉ xuất hiện khi có thứ gì đó hút dòng: lesson 09.2.")
      ],
      meas: [
        TASK({
          title: L("Eight states on an unloaded pin", "Tám trạng thái trên một chân không tải"), tools: ["osc", "la"],
          setup: L("Program above. CH1 on P0.4 (1 V/div, 500 ms/div, DC); logic analyzer on the trace port and marker.", "Chương trình ở trên. CH1 trên P0.4 (1 V/div, 500 ms/div, DC); logic analyzer trên cổng trace và chân đánh dấu."),
          steps: [
            L("Capture one full pass of the eight states.", "Capture một lượt đủ tám trạng thái."),
            L("For each state, note the P0.4 level and the traced P0 bit 4.", "Với mỗi trạng thái, ghi mức P0.4 và bit 4 của P0 đã trace."),
            L("Touch the probe tip area of P0.4 with a finger in the input-only state and watch CH1.", "Chạm ngón tay vào vùng đầu probe ở P0.4 khi đang ở trạng thái input-only và quan sát CH1.")
          ],
          expect: L("Quasi/1 and push-pull/1: VDD. Any mode with latch 0 except input-only: 0 V. Input-only and open-drain/1: an undefined level that moves when touched; the traced bit follows the pin, not the latch.", "Quasi/1 và push-pull/1: VDD. Mọi mode với latch 0 trừ input-only: 0 V. Input-only và open-drain/1: mức không xác định, thay đổi khi chạm tay; bit đã trace theo chân, không theo latch."),
          record: L("Table of 8 states: mode, latch, CH1 level, traced P0.4 bit.", "Bảng 8 trạng thái: mode, latch, mức CH1, bit P0.4 đã trace.")
        }),
        TASK({
          title: L("Page 0 or page 1? (M17)", "Page 0 hay page 1? (M17)"), tools: ["la"],
          setup: L("Write P0M1/P0M2 at B1H/B2H on page 0 to make P0.4 push-pull, latch 0 then 1. Trace SFRS before the write.", "Ghi P0M1/P0M2 ở B1H/B2H trên page 0 để đặt P0.4 thành push-pull, latch 0 rồi 1. Trace SFRS trước lệnh ghi."),
          steps: [L("Confirm SFRS = 0 in the trace, then look for the 0 → VDD step on P0.4.", "Xác nhận SFRS = 0 trong trace, rồi tìm bước 0 → VDD trên P0.4.")],
          expect: L("The step appears: the mode registers are on page 0, as the SFR map says.", "Bước nhảy xuất hiện: register mode nằm ở page 0, đúng như SFR map."),
          record: L("SFRS value, the capture, and the result for M17.", "Giá trị SFRS, bản capture và kết luận cho M17.")
        })
      ],
      fail: [
        UL([
          L("<strong>Writing the latch and expecting the pin to move.</strong> In input-only mode the latch has no effect on the pin.", "<strong>Ghi latch và mong chân thay đổi.</strong> Ở input-only mode, latch không có tác dụng gì lên chân."),
          L("<strong>Writing PxM1/PxM2 with SFRS = 1.</strong> The write lands in PxS/PxSR (lesson 07.1).", "<strong>Ghi PxM1/PxM2 khi SFRS = 1.</strong> Lệnh ghi rơi vào PxS/PxSR (lesson 07.1)."),
          L("<strong>Judging a mode on an unloaded pin.</strong> Three of the four modes look the same until a load is connected.", "<strong>Đánh giá mode trên chân không tải.</strong> Ba trong bốn mode trông giống nhau cho tới khi nối tải.")
        ])
      ],
      ts: [
        [L("Pin never leaves high impedance", "Chân không bao giờ thoát khỏi trở kháng cao"), L("Traced PxM1/PxM2 and SFRS", "PxM1/PxM2 và SFRS đã trace"), L("Mode register written on page 1, or the wrong port", "Ghi register mode ở page 1, hoặc sai port")],
        [L("Pin goes HIGH the moment its mode is set", "Chân lên HIGH ngay khi đặt mode"), L("Latch value before the mode write", "Giá trị latch trước khi ghi mode"), L("Latch still at its reset value 1", "Latch vẫn ở reset value 1")],
        [L("Read value differs from what was written", "Giá trị đọc khác giá trị đã ghi"), L("Mode and load of the pin", "Mode và tải của chân"), L("Reading returns the pin, not the latch (lesson 09.4)", "Đọc trả về chân, không phải latch (lesson 09.4)")]
      ],
      refl: [
        L("Why might a chip designer choose input-only, not quasi, as the reset default?", "Vì sao người thiết kế chip có thể chọn input-only, không phải quasi, làm mặc định sau reset?"),
        L("Which of your earlier programs relied on the latch reset value without saying so?", "Chương trình nào trước đây của bạn đã dựa vào reset value của latch mà không nói ra?")
      ],
      exer: [
        { lvl: "b", v: L("Fill in the mode and latch of every KIT pin right after reset, from the TRM reset values.", "Điền mode và latch của mọi chân trên KIT ngay sau reset, theo reset value trong TRM.") },
        { lvl: "c", v: L("Write <code>set_mode()</code> for P1 and P3 as well and check in the .lst file that each mode write is a single ANL or ORL on page 0.", "Viết <code>set_mode()</code> cho cả P1 và P3 và kiểm tra trong file .lst rằng mỗi lệnh ghi mode là một ANL hoặc ORL duy nhất ở page 0.") },
        { lvl: "x", v: L("Explain from Figure 6.4-1 why the TRM says a quasi pin can act as an input at all.", "Dựa vào Figure 6.4-1, giải thích vì sao TRM nói chân quasi có thể làm input được.") }
      ]
    },

    /* ================================================================ 09.2 */
    {
      id: "l09-2", num: "09.2", h: 3,
      title: L("The electrical signature of each mode", "Đặc trưng điện của từng mode"),
      kw: ["load test", "pull-down", "pull-up", "very weak pull-up", "source current", "sink current", "VOH", "VOL", "high impedance"],
      tools: ["osc"], hw: ["mcu", "clean", "c6"], ext: ["osc", "rc"], per: ["gpio"], pins: ["P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("A mode is defined by what the pin does when something pulls against it. Two 10 kΩ test loads, one to GND and one to VDD, are enough to tell the four modes apart. The sixteen measured voltages become a reference table you will use whenever a pin does not behave.",
          "Một mode được định nghĩa bởi việc chân làm gì khi có thứ kéo ngược lại nó. Hai tải thử 10 kΩ, một xuống GND và một lên VDD, là đủ để phân biệt bốn mode. Mười sáu giá trị điện áp đo được trở thành bảng tham chiếu bạn sẽ dùng mỗi khi một chân hoạt động không đúng.")
      ],
      objectives: [
        L("Predict the pin voltage for each mode, latch and load.", "Dự đoán điện áp trên chân cho từng mode, latch và tải."),
        L("Measure the sixteen cases and explain every difference from the prediction.", "Đo mười sáu trường hợp và giải thích mọi chênh lệch so với dự đoán."),
        L("Estimate the very weak pull-up current of quasi mode from one measurement.", "Ước lượng dòng very weak pull-up của quasi mode từ một phép đo.")
      ],
      prereq: { req: ["l09-1", "l04-3"], note: [] },
      scope: [
        { d: "TRM", s: "6.4.1 mode descriptions", p: "201–203", what: L("Which transistor is on in each mode.", "Transistor nào bật trong từng mode.") },
        { d: "DS", s: "Table 8.2-6 I/O Output Characteristics", p: "38", what: L("Quasi high: −7.3 … −7.5 µA at VDD − 0.4 V, −57.2 … −58.3 µA at 2.4 V (VDD 5.5 V). Push-pull: −9 … −9.6 mA source at VDD − 0.4 V; 18 … 20 mA sink at 0.4 V (VDD 5.5 V).", "Quasi mức cao: −7.3 … −7.5 µA ở VDD − 0.4 V, −57.2 … −58.3 µA ở 2.4 V (VDD 5.5 V). Push-pull: source −9 … −9.6 mA ở VDD − 0.4 V; sink 18 … 20 mA ở 0.4 V (VDD 5.5 V).") },
        { d: "DS", s: "Table 8.7-2 Current Characteristics", p: "52", what: L("10 mA source, 22 mA sink per pin: a 10 kΩ load is far below both.", "10 mA source, 22 mA sink mỗi chân: tải 10 kΩ thấp hơn nhiều so với cả hai.") }
      ],
      hwNote: [P("P0.4 on header C6, plus the VDD1 and GND1 pins of header C5 for the load resistor.", "P0.4 trên header C6, cùng chân VDD1 và GND1 của header C5 để nối điện trở tải.")],
      extNote: [P("One 10 kΩ resistor on the breadboard. Power the KIT off while moving it between GND and VDD.", "Một điện trở 10 kΩ trên breadboard. Tắt nguồn KIT khi chuyển nó giữa GND và VDD.")],
      theory: [
        H("Predict before you measure", "Dự đoán trước khi đo"),
        TBL([L("Mode / latch", "Mode / latch"), L("10 kΩ to GND", "10 kΩ xuống GND"), L("10 kΩ to VDD", "10 kΩ lên VDD")], [
          ["Quasi / 1", L("low, well under 1 V: the very weak pull-up against 10 kΩ", "thấp, dưới 1 V nhiều: very weak pull-up chống lại 10 kΩ"), "VDD"],
          ["Quasi / 0", "≈ 0 V", L("≈ 10 mV (strong pull-low)", "≈ 10 mV (strong pull-low)")],
          ["Push-pull / 1", L("≈ VDD − 20 mV", "≈ VDD − 20 mV"), "VDD"],
          ["Push-pull / 0", "≈ 0 V", "≈ 10 mV"],
          [L("Input-only / any", "Input-only / bất kỳ"), "0 V", "VDD"],
          ["Open-drain / 1", "0 V", "VDD"],
          ["Open-drain / 0", "≈ 0 V", "≈ 10 mV"]
        ]),
        P("The push-pull numbers come from the DS table: −9 mA at a 0.4 V drop means an output resistance of about 0.4 V / 9.3 mA ≈ 43 Ω when sourcing, and about 0.4 V / 19 mA ≈ 21 Ω when sinking (VDD 5.5 V; values at 5.0 V are a little higher). A 10 kΩ load draws 0.5 mA, so the drop is 10–20 mV, below what the oscilloscope resolves at 1 V/div.",
          "Các số push-pull lấy từ bảng DS: −9 mA khi sụt 0.4 V nghĩa là điện trở output khoảng 0.4 V / 9.3 mA ≈ 43 Ω khi source, và khoảng 0.4 V / 19 mA ≈ 21 Ω khi sink (VDD 5.5 V; ở 5.0 V các giá trị cao hơn một chút). Tải 10 kΩ hút 0.5 mA, nên độ sụt chỉ 10–20 mV, nhỏ hơn mức oscilloscope phân giải được ở 1 V/div."),
        H("The very weak pull-up", "Very weak pull-up"),
        P("The DS gives only two points for quasi mode, both at VDD = 5.5 V: 7.5 µA with the pin at VDD − 0.4 V and 58 µA with the pin at 2.4 V. Both points fit an equivalent resistance of about 53 kΩ (0.4 V / 7.5 µA and 3.1 V / 58 µA). If that model holds at 5.0 V, 10 kΩ to GND gives 5.0 × 10 / (10 + 53) ≈ 0.8 V. The pin is not a resistor, so treat the 0.8 V as a prediction to check, not a fact.",
          "DS chỉ cho hai điểm cho quasi mode, cả hai ở VDD = 5.5 V: 7.5 µA khi chân ở VDD − 0.4 V và 58 µA khi chân ở 2.4 V. Cả hai điểm khớp với điện trở tương đương khoảng 53 kΩ (0.4 V / 7.5 µA và 3.1 V / 58 µA). Nếu mô hình này còn đúng ở 5.0 V, thì 10 kΩ xuống GND cho 5.0 × 10 / (10 + 53) ≈ 0.8 V. Chân không phải là điện trở, nên hãy coi 0.8 V là dự đoán cần kiểm tra, không phải sự thật.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  boot sequence (08.3)\n  step = 0\n  FOR mode IN [QUASI, PUSH_PULL, INPUT, OPEN_DRAIN]\n    FOR latch IN [1, 0]\n      P0.4 latch = latch; set_mode(P0M1, P0M2, 4, mode)\n      trace_msg(0x11, [step, mode, latch, P0 & 0x10])   // the MCU's own reading\n      WAIT 2 s                                          // time to read the scope\n      step = step + 1\n  set_mode(P0M1, P0M2, 4, INPUT)                        // leave the pin harmless\nEND",
          "ENTRY main\n  trình tự boot (08.3)\n  step = 0\n  FOR mode IN [QUASI, PUSH_PULL, INPUT, OPEN_DRAIN]\n    FOR latch IN [1, 0]\n      latch P0.4 = latch; set_mode(P0M1, P0M2, 4, mode)\n      trace_msg(0x11, [step, mode, latch, P0 & 0x10])   // giá trị MCU tự đọc được\n      WAIT 2 s                                          // đủ thời gian đọc oscilloscope\n      step = step + 1\n  set_mode(P0M1, P0M2, 4, INPUT)                        // để chân ở trạng thái vô hại\nEND"))
      ],
      elec: [
        P("Every case here is safe: the worst one is push-pull driving 10 kΩ, which is 0.5 mA, against limits of 10 mA source and 22 mA sink (DS p52). The test load replaces the guesswork of 09.1 with a known current path. A load to GND tests the pull-high side of the stage; a load to VDD tests the pull-low side.",
          "Mọi trường hợp ở đây đều an toàn: trường hợp nặng nhất là push-pull lái 10 kΩ, tức 0.5 mA, so với giới hạn 10 mA source và 22 mA sink (DS p52). Tải thử thay sự phỏng đoán của 09.1 bằng một đường dòng đã biết. Tải xuống GND kiểm tra phía pull-high của tầng output; tải lên VDD kiểm tra phía pull-low.")
      ],
      meas: [
        TASK({
          title: L("Sixteen voltages", "Mười sáu giá trị điện áp"), tools: ["osc"],
          setup: L("10 kΩ from P0.4 to GND1. CH1 on P0.4, 1 V/div, DC. Program above. Then power off, move the resistor to VDD1, and repeat.", "10 kΩ từ P0.4 xuống GND1. CH1 trên P0.4, 1 V/div, DC. Chương trình ở trên. Sau đó tắt nguồn, chuyển điện trở lên VDD1, và lặp lại."),
          steps: [
            L("Read VDD on CH2 once (header C5 VDD1) so every value can be related to it.", "Đọc VDD trên CH2 một lần (VDD1 ở header C5) để liên hệ mọi giá trị với nó."),
            L("For each of the 8 steps, read CH1 (use 200 mV/div for the quasi/1 case to GND).", "Với mỗi bước trong 8 bước, đọc CH1 (dùng 200 mV/div cho trường hợp quasi/1 xuống GND)."),
            L("Read the traced bit for each step.", "Đọc bit đã trace cho mỗi bước.")
          ],
          expect: L("The prediction table, with the quasi/1-to-GND case somewhere around 0.5 … 1 V. The traced bit for that case is 0 or near the threshold: the MCU itself reads LOW from a pin whose latch is 1.", "Đúng bảng dự đoán, với trường hợp quasi/1 xuống GND ở khoảng 0.5 … 1 V. Bit đã trace của trường hợp đó là 0 hoặc gần ngưỡng: chính MCU đọc ra LOW từ một chân có latch bằng 1."),
          record: L("16 voltages, VDD, the 16 traced bits, and the quasi pull-up current I = V / 10 kΩ.", "16 giá trị điện áp, VDD, 16 bit đã trace, và dòng quasi pull-up I = V / 10 kΩ.")
        })
      ],
      fail: [
        UL([
          L("<strong>Moving the resistor with power on.</strong> A slip onto a neighbouring header pin can short two outputs. Power off first.", "<strong>Chuyển điện trở khi đang có nguồn.</strong> Trượt sang chân header bên cạnh có thể chập hai output. Tắt nguồn trước."),
          L("<strong>Reading the quasi case at 1 V/div.</strong> 0.8 V is less than one division: zoom in.", "<strong>Đọc trường hợp quasi ở 1 V/div.</strong> 0.8 V chưa tới một ô: hãy phóng to.")
        ])
      ],
      ts: [
        [L("Push-pull/1 into GND load reads well below VDD", "Push-pull/1 vào tải GND đọc thấp hơn VDD nhiều"), L("Resistor value and pin", "Giá trị điện trở và chân"), L("Wrong resistor (e.g. 100 Ω) or the pin is still quasi", "Sai điện trở (ví dụ 100 Ω) hoặc chân vẫn là quasi")],
        [L("Input-only reads neither 0 nor VDD", "Input-only đọc không ra 0 cũng không ra VDD"), L("Resistor contact", "Tiếp xúc của điện trở"), L("Loose breadboard contact: the pin floats", "Tiếp xúc breadboard lỏng: chân bị thả nổi")]
      ],
      refl: [
        L("Which two of the sixteen cells would you look at first to identify an unknown mode?", "Bạn sẽ nhìn hai ô nào trong mười sáu ô trước tiên để nhận ra một mode chưa biết?"),
        L("How well did the 53 kΩ model predict your quasi measurement, and what does that tell you about extrapolating datasheet points?", "Mô hình 53 kΩ dự đoán phép đo quasi của bạn tốt tới đâu, và điều đó nói gì về việc ngoại suy từ các điểm trong datasheet?")
      ],
      exer: [
        { lvl: "b", v: L("Draw the equivalent circuit (source, resistance, load) for each of the 16 cases.", "Vẽ mạch tương đương (nguồn, điện trở, tải) cho từng trường hợp trong 16 trường hợp.") },
        { lvl: "c", v: L("Repeat the quasi/1 case with 4.7 kΩ and 22 kΩ and plot V against R. Does a single resistance fit?", "Lặp lại trường hợp quasi/1 với 4.7 kΩ và 22 kΩ, vẽ V theo R. Một giá trị điện trở có khớp được cả ba điểm không?") }
      ]
    },

    /* ================================================================ 09.3 */
    {
      id: "l09-3", num: "09.3", h: 3,
      title: L("Quasi-bidirectional: two pull-ups and a trap", "Quasi-bidirectional: hai pull-up và một cái bẫy"),
      kw: ["quasi-bidirectional", "strong pull-up", "very weak pull-up", "2 CPU clocks", "0-to-1 transition", "input on quasi", "latch 0 trap", "SW4"],
      tools: ["osc"], hw: ["mcu", "clean", "sw4", "c6"], ext: ["osc", "rc"], per: ["gpio", "clk"], pins: ["P0.4", "P1.2", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Quasi mode is the original 8051 port: output and input at the same time, with no mode switch. It works because the pull-high is weak, and it has one fast trick: on a 0→1 latch change a strong pull-up switches on for two CPU clocks. This lesson measures that two-clock pulse at two clock frequencies, and then shows the trap that comes with quasi inputs: once the latch is 0, the pin is no longer an input.",
          "Quasi mode là port nguyên bản của 8051: vừa output vừa input cùng lúc, không cần đổi mode. Nó hoạt động được vì pull-high yếu, và có một mẹo nhanh: khi latch đổi 0→1, một strong pull-up bật trong hai CPU clock. Lesson này đo xung hai clock đó ở hai tần số clock, rồi chỉ ra cái bẫy đi kèm input quasi: khi latch đã là 0, chân không còn là input nữa.")
      ],
      objectives: [
        L("Measure the strong pull-up pulse and relate its width to FSYS.", "Đo xung strong pull-up và liên hệ độ rộng của nó với FSYS."),
        L("Explain why a quasi input needs a source that can sink the pull-up current.", "Giải thích vì sao input quasi cần nguồn tín hiệu sink được dòng pull-up."),
        L("Reproduce and recognise the latch-0 trap on SW4.", "Tái hiện và nhận ra bẫy latch-0 trên SW4.")
      ],
      prereq: { req: ["l09-2", "l06-2"], note: [] },
      scope: [
        { d: "TRM", s: "Quasi-Bidirectional Mode, Figure 6.4-1", p: "201–202", what: L("Very weak pull-high while latch = 1; strong pull-high for two CPU clocks on a 0→1 latch change; strong pull-low while latch = 0.", "Very weak pull-high khi latch = 1; strong pull-high trong hai CPU clock khi latch đổi 0→1; strong pull-low khi latch = 0.") },
        { d: "TRM", s: "Input-Only Mode", p: "202", what: L("\"A quasi-bidirectional mode I/O can also be an input pin, but it requires relative strong input source.\"", "\"A quasi-bidirectional mode I/O can also be an input pin, but it requires relative strong input source.\"") },
        { d: "TRM", s: "CKDIV", p: "170", what: L("Switch FSYS between 16 MHz and 8 MHz for the second measurement.", "Chuyển FSYS giữa 16 MHz và 8 MHz cho phép đo thứ hai.") }
      ],
      hwNote: [P("P0.4 with 10 kΩ to GND (from 09.2). SW4 on P1.2 has R6 10 kΩ to VDD and shorts the pin to GND when pressed.", "P0.4 với 10 kΩ xuống GND (từ 09.2). SW4 trên P1.2 có R6 10 kΩ lên VDD và nối chân xuống GND khi nhấn.")],
      extNote: [P("CH1 on P0.4 with the probe ground spring, not the long ground lead: the pulse is only about 100 ns wide.", "CH1 trên P0.4 dùng lò xo ground của probe, không dùng dây ground dài: xung chỉ rộng khoảng 100 ns.")],
      theory: [
        H("Why there are two pull-ups", "Vì sao có hai pull-up"),
        P("A pull-up weak enough for an external device to overpower is too weak to charge the pin capacitance quickly. With about 53 kΩ (lesson 09.2) and 20 pF of pin and probe, the rise time would be 2.2 × 53 kΩ × 20 pF ≈ 2.3 µs. The strong pull-up fixes this for the moment the firmware itself drives the pin high, and switches off again so that a device holding the line low is not fought for long.",
          "Một pull-up đủ yếu để thiết bị ngoài kéo thắng được thì lại quá yếu để nạp nhanh điện dung của chân. Với khoảng 53 kΩ (lesson 09.2) và 20 pF của chân và probe, rise time sẽ là 2.2 × 53 kΩ × 20 pF ≈ 2.3 µs. Strong pull-up khắc phục điều này đúng vào lúc chính firmware lái chân lên cao, rồi tắt đi để không tranh chấp lâu với một thiết bị đang giữ đường dây ở mức thấp."),
        TBL([L("FSYS", "FSYS"), L("2 CPU clocks", "2 CPU clock")], [["8 MHz", "250 ns"], ["16 MHz", "125 ns"], ["24 MHz", "83 ns"]]),
        P("With 10 kΩ to GND the pulse is easy to see: the strong pull-up lifts the pin close to VDD, then the pin falls back to the level set by the very weak pull-up and the load, about 0.8 V in lesson 09.2.",
          "Với 10 kΩ xuống GND, xung dễ thấy: strong pull-up nâng chân lên gần VDD, rồi chân rơi về mức do very weak pull-up và tải quyết định, khoảng 0.8 V ở lesson 09.2."),
        H("Quasi as an input", "Quasi làm input"),
        P("With latch 1, an external device reads as LOW only if it sinks the very weak pull-up current and pulls the pin below V<sub>IL</sub>. SW4 does this easily: it is a short to GND. A 100 kΩ sensor output would not. With latch 0, the strong pull-low is on and the pin reads 0 whatever is outside: the input is gone. A single <code>P1 = 0</code> or a read-modify-write mistake (lesson 09.4) is enough to cause it.",
          "Với latch 1, thiết bị ngoài chỉ được đọc là LOW nếu nó sink được dòng very weak pull-up và kéo chân xuống dưới V<sub>IL</sub>. SW4 làm được việc này dễ dàng: nó là một đường nối thẳng xuống GND. Một output cảm biến 100 kΩ thì không. Với latch 0, strong pull-low bật và chân đọc ra 0 bất kể bên ngoài là gì: input không còn nữa. Chỉ một lệnh <code>P1 = 0</code> hoặc một lỗi read-modify-write (lesson 09.4) là đủ gây ra chuyện này.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "// Part A: the strong pull-up pulse\nset_mode(P0M1, P0M2, 4, QUASI)\nREPEAT forever\n  P0.4 latch = 0; WAIT 10 µs\n  MARK_LO(); P0.4 latch = 1; MARK_HI()     // marker gives the scope a trigger\n  WAIT 10 µs\n\n// Part B: the latch-0 trap on SW4 (P1.2 has R6 to VDD)\nset_mode(P1M1, P1M2, 2, QUASI)            // P1.2 latch is 1 after reset\nREPEAT 10 s: P1.5 latch = NOT P1.2        // LED3 shows the button\nP1.2 latch = 0                            // the mistake\nREPEAT 10 s: P1.5 latch = NOT P1.2        // LED3 stays on: P1.2 always reads 0",
          "// Phần A: xung strong pull-up\nset_mode(P0M1, P0M2, 4, QUASI)\nREPEAT forever\n  latch P0.4 = 0; WAIT 10 µs\n  MARK_LO(); latch P0.4 = 1; MARK_HI()     // chân đánh dấu cho oscilloscope trigger\n  WAIT 10 µs\n\n// Phần B: bẫy latch-0 trên SW4 (P1.2 có R6 lên VDD)\nset_mode(P1M1, P1M2, 2, QUASI)            // latch P1.2 bằng 1 sau reset\nREPEAT 10 s: latch P1.5 = NOT P1.2        // LED3 hiển thị nút nhấn\nlatch P1.2 = 0                            // lỗi\nREPEAT 10 s: latch P1.5 = NOT P1.2        // LED3 sáng mãi: P1.2 luôn đọc ra 0")),
        P("Part B is safe on purpose: in quasi mode with latch 0, P1.2 sinks 5.0 V / 10 kΩ = 0.5 mA through R6, and pressing SW4 only shorts a LOW pin to GND. The same experiment in push-pull with latch 1 would short a strong HIGH to GND when SW4 is pressed: KIT rule cf1, never push-pull on P1.2.",
          "Phần B được thiết kế an toàn: ở quasi mode với latch 0, P1.2 sink 5.0 V / 10 kΩ = 0.5 mA qua R6, và nhấn SW4 chỉ nối một chân đang LOW xuống GND. Cùng thí nghiệm này ở push-pull với latch 1 sẽ chập một mức HIGH mạnh xuống GND khi nhấn SW4: quy tắc KIT cf1, không bao giờ dùng push-pull trên P1.2.")
      ],
      elec: [
        P("During the strong pulse the pin sources current into the 10 kΩ load and into the pin and probe capacitance. The pulse is short, so even with a heavier load it would not stress the pin. What matters electrically is the rest of the time: with latch 1 a quasi pin can only source tens of µA, so it cannot drive an LED, a transistor base or a long cable. Use push-pull for real outputs.",
          "Trong xung strong, chân source dòng vào tải 10 kΩ và vào điện dung của chân và probe. Xung rất ngắn, nên dù tải nặng hơn cũng không làm chân quá tải. Điều quan trọng về điện là khoảng thời gian còn lại: với latch 1, chân quasi chỉ source được vài chục µA, nên không lái được LED, cực base của transistor hay một dây cáp dài. Hãy dùng push-pull cho output thật.")
      ],
      meas: [
        TASK({
          title: L("Two clocks wide", "Rộng hai clock"), tools: ["osc"],
          setup: L("Part A. CH1 on P0.4 (1 V/div, 50 ns/div), CH2 on P0.0, trigger on the rising edge of CH2. 10 kΩ from P0.4 to GND.", "Phần A. CH1 trên P0.4 (1 V/div, 50 ns/div), CH2 trên P0.0, trigger cạnh lên của CH2. 10 kΩ từ P0.4 xuống GND."),
          steps: [
            L("Measure the pulse width at half its height, at 16 MHz.", "Đo độ rộng xung ở nửa chiều cao, ở 16 MHz."),
            L("Set CKDIV for 8 MHz (lesson 06.2) and measure again.", "Đặt CKDIV để có 8 MHz (lesson 06.2) và đo lại."),
            L("Remove the 10 kΩ and capture once more.", "Tháo 10 kΩ và capture thêm một lần.")
          ],
          expect: L("About 125 ns at 16 MHz and about 250 ns at 8 MHz: the width scales with the CPU clock. Without the load, the pin simply stays high after the pulse.", "Khoảng 125 ns ở 16 MHz và khoảng 250 ns ở 8 MHz: độ rộng tỉ lệ với CPU clock. Khi không có tải, chân đơn giản là giữ mức cao sau xung."),
          record: L("Pulse width and peak voltage at both FSYS; plateau voltage after the pulse.", "Độ rộng và điện áp đỉnh của xung ở cả hai FSYS; điện áp mức phẳng sau xung.")
        }),
        TASK({
          title: L("The latch-0 trap", "Bẫy latch-0"), tools: ["osc"],
          setup: L("Part B. No probe needed; optionally CH1 on P1.2.", "Phần B. Không cần probe; có thể đặt CH1 trên P1.2."),
          steps: [
            L("During the first 10 s, press SW4: LED3 follows the button.", "Trong 10 s đầu, nhấn SW4: LED3 theo nút nhấn."),
            L("After the latch write, press SW4 again and look at CH1.", "Sau lệnh ghi latch, nhấn SW4 lại và xem CH1.")
          ],
          expect: L("Before: P1.2 at VDD, 0 V while pressed. After: P1.2 at 0 V all the time, LED3 always on, SW4 has no effect.", "Trước: P1.2 ở VDD, 0 V khi nhấn. Sau: P1.2 luôn ở 0 V, LED3 luôn sáng, SW4 không có tác dụng."),
          record: L("Both behaviours and the line of code that caused the change.", "Cả hai hành vi và dòng code gây ra thay đổi.")
        })
      ],
      fail: [
        UL([
          L("<strong>Long ground lead.</strong> A 15 cm ground lead rings at tens of MHz and hides a 100 ns pulse. Use the ground spring (lesson 04.3).", "<strong>Dây ground dài.</strong> Dây ground 15 cm gây ringing ở vài chục MHz và che mất xung 100 ns. Dùng lò xo ground (lesson 04.3)."),
          L("<strong>Using quasi as a weak output.</strong> It cannot source more than tens of µA while latch = 1.", "<strong>Dùng quasi làm output yếu.</strong> Nó không source được quá vài chục µA khi latch = 1.")
        ])
      ],
      ts: [
        [L("Quasi input always reads 0", "Input quasi luôn đọc ra 0"), L("Every write to that port since boot (the latch cannot be read back, only the pin)", "Mọi lệnh ghi vào port đó kể từ lúc boot (không đọc lại được latch, chỉ đọc được chân)"), L("Latch written 0 by a whole-port write", "Latch bị ghi 0 bởi một lệnh ghi cả port")],
        [L("Quasi input does not see a weak sensor", "Input quasi không thấy một cảm biến yếu"), L("Source impedance of the sensor", "Trở kháng nguồn của cảm biến"), L("Sensor cannot sink the pull-up current: use input-only", "Cảm biến không sink nổi dòng pull-up: dùng input-only")]
      ],
      refl: [
        L("Why does the TRM count the strong pulse in CPU clocks, not in nanoseconds?", "Vì sao TRM tính xung strong bằng CPU clock, không bằng nano giây?"),
        L("When would you still choose quasi over input-only for a button input?", "Khi nào bạn vẫn chọn quasi thay vì input-only cho input nút nhấn?")
      ],
      exer: [
        { lvl: "b", v: L("Calculate the pulse width at 24 MHz and check it if your KIT passed lesson 06.3.", "Tính độ rộng xung ở 24 MHz và kiểm tra nếu KIT của bạn đã qua lesson 06.3.") },
        { lvl: "c", v: L("Connect 100 kΩ from P0.4 to GND instead of 10 kΩ and predict, then measure, the plateau after the pulse.", "Nối 100 kΩ từ P0.4 xuống GND thay cho 10 kΩ, dự đoán rồi đo mức phẳng sau xung.") }
      ]
    },

    /* ================================================================ 09.4 */
    {
      id: "l09-4", num: "09.4", h: 3,
      title: L("Latch versus pin: read-modify-write", "Latch và chân: read-modify-write"),
      kw: ["read-modify-write", "RMW", "latch", "pin read", "ORL", "ANL", "SETB", "CPL", "MOV A,P0", "loopback", "open-drain", "SDCC .lst"],
      tools: ["osc", "la"], hw: ["mcu", "clean", "c5", "c6"], ext: ["osc", "la", "wire", "rc"], per: ["gpio"], pins: ["P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Some instructions read the port latch, others read the pins. The difference is invisible while every pin is at the level it was told to be. It becomes a bug the moment one pin is held at another level from outside. This lesson builds a safe loopback with two open-drain pins, makes the bug happen with an innocent-looking marker write, and teaches you to check the instruction SDCC really emitted.",
          "Một số lệnh đọc latch của port, số khác đọc chân. Khác biệt này vô hình khi mọi chân đều ở đúng mức đã được ra lệnh. Nó trở thành bug ngay khi có một chân bị giữ ở mức khác từ bên ngoài. Lesson này dựng một loopback an toàn bằng hai chân open-drain, gây ra bug bằng một lệnh ghi chân đánh dấu trông vô hại, và dạy bạn kiểm tra lệnh mà SDCC thực sự sinh ra.")
      ],
      objectives: [
        L("List which instructions read the latch and which read the pins.", "Liệt kê lệnh nào đọc latch và lệnh nào đọc chân."),
        L("Reproduce a latch corruption caused by writing back a pin read.", "Tái hiện lỗi hỏng latch do ghi ngược lại giá trị đọc từ chân."),
        L("Verify in the SDCC listing which form a C statement compiles to.", "Kiểm tra trong listing của SDCC xem một câu lệnh C được biên dịch thành dạng nào.")
      ],
      prereq: { req: ["l09-3", "l05-2"], note: [] },
      scope: [
        { d: "TRM", s: "6.4.1 GPIO Mode", p: "201", what: L("A write sets the latch; a read gets the pin.", "Ghi là đặt latch; đọc là lấy mức chân.") },
        { d: "TRM", s: "6.4.3 Read-Modify-Write Instructions", p: "214", what: L("ANL, ORL, XRL, JBC, CPL, INC, DEC, DJNZ, MOV bit,C, CLR bit, SETB bit read the latch when the destination is a port or port bit.", "ANL, ORL, XRL, JBC, CPL, INC, DEC, DJNZ, MOV bit,C, CLR bit, SETB bit đọc latch khi đích là port hoặc bit của port.") },
        { d: "TRM", s: "Open-Drain Mode, Figure 6.4-4", p: "203", what: L("Latch 1 releases the pin; latch 0 pulls low.", "Latch 1 thả chân; latch 0 kéo xuống.") }
      ],
      hwNote: [P("P0.4 (header C6) and P0.5 (header C5), both clean. Marker P0.0 shares port P0 with them on purpose.", "P0.4 (header C6) và P0.5 (header C5), cả hai đều sạch. Chân đánh dấu P0.0 cố ý nằm cùng port P0 với chúng.")],
      extNote: [P("10 kΩ from P0.4 to VDD1; a 1 kΩ resistor in a jumper between P0.4 and P0.5. Both pins open-drain: the loopback cannot create a contention, and the 1 kΩ is a second safety.", "10 kΩ từ P0.4 lên VDD1; một điện trở 1 kΩ trên dây jumper giữa P0.4 và P0.5. Cả hai chân open-drain: loopback không thể gây tranh chấp, và 1 kΩ là lớp an toàn thứ hai.")],
      theory: [
        H("Two kinds of read", "Hai kiểu đọc"),
        TBL([L("Instruction form", "Dạng lệnh"), L("Reads", "Đọc"), L("Example", "Ví dụ")], [
          [L("RMW with a port as destination", "RMW có đích là port"), L("latch", "latch"), "ORL P0,#01H · ANL P0,#… · CPL P0.4 · SETB P0.0"],
          [L("Port as a source operand", "Port làm toán hạng nguồn"), L("pins", "chân"), "MOV A,P0 · MOV C,P0.4 · JB P0.4,rel"],
          [L("Write-only", "Chỉ ghi"), L("nothing", "không đọc"), "MOV P0,#data · MOV P0,A"]
        ]),
        P("The danger is <code>MOV A,P0</code> followed by <code>MOV P0,A</code>: the pins are read, then written back into the latches. Any pin whose level differs from its latch has its latch overwritten. On the MS51 the RMW instructions are safe because they read the latch (TRM p214); C code is safe only if it compiles to them.",
          "Nguy hiểm nằm ở <code>MOV A,P0</code> rồi <code>MOV P0,A</code>: chân được đọc, rồi ghi ngược vào latch. Chân nào có mức khác latch của nó sẽ bị ghi đè latch. Trên MS51, các lệnh RMW an toàn vì chúng đọc latch (TRM p214); code C chỉ an toàn nếu được biên dịch thành các lệnh này."),
        H("The experiment", "Thí nghiệm"),
        OL([
          L("P0.4 and P0.5 open-drain. P0.4 latch = 1 (released), P0.5 latch = 0: the shared node is LOW, held by P0.5.", "P0.4 và P0.5 open-drain. Latch P0.4 = 1 (thả), latch P0.5 = 0: nút chung ở LOW, do P0.5 giữ."),
          L("Raise the marker P0.0, once with <code>ORL P0,#01H</code> and once with <code>MOV A,P0 / ORL A,#01H / MOV P0,A</code>.", "Nâng chân đánh dấu P0.0, một lần bằng <code>ORL P0,#01H</code> và một lần bằng <code>MOV A,P0 / ORL A,#01H / MOV P0,A</code>."),
          L("Release P0.5 (latch 1). If P0.4's latch survived, the node goes HIGH through the 10 kΩ. If it was overwritten with the pin level 0, P0.4 now holds the node LOW.", "Thả P0.5 (latch 1). Nếu latch của P0.4 còn nguyên, nút lên HIGH qua 10 kΩ. Nếu nó bị ghi đè bằng mức chân 0, P0.4 giờ giữ nút ở LOW.")
        ])
      ],
      fw: [
        CODE("c", "C · SDCC (both forms in inline assembly, so the compiler cannot choose)", L(
          "static void marker_up_rmw(void)    /* reads the latch */\n{\n    __asm\n        orl _P0,#0x01\n    __endasm;\n}\n\nstatic void marker_up_pins(void)   /* reads the pins: the bug */\n{\n    __asm\n        mov a,_P0\n        orl a,#0x01\n        mov _P0,a\n    __endasm;\n}\n\nvoid rmw_test(void (*marker_up)(void))\n{\n    P0_4 = 1;  P0_5 = 0;            /* both open-drain: node held LOW by P0.5 */\n    delay_us(50);\n    marker_up();\n    P0_5 = 1;                       /* release */\n    delay_us(50);\n    trace_msg(0x12, P0);            /* bit 4 = node level */\n}",
          "static void marker_up_rmw(void)    /* đọc latch */\n{\n    __asm\n        orl _P0,#0x01\n    __endasm;\n}\n\nstatic void marker_up_pins(void)   /* đọc chân: đây là bug */\n{\n    __asm\n        mov a,_P0\n        orl a,#0x01\n        mov _P0,a\n    __endasm;\n}\n\nvoid rmw_test(void (*marker_up)(void))\n{\n    P0_4 = 1;  P0_5 = 0;            /* cả hai open-drain: nút bị P0.5 giữ ở LOW */\n    delay_us(50);\n    marker_up();\n    P0_5 = 1;                       /* thả */\n    delay_us(50);\n    trace_msg(0x12, P0);            /* bit 4 = mức của nút */\n}")),
        P("<code>delay_us()</code> stands for a short calibrated busy loop like the one in 03.5. Now write the same marker write in C three ways: <code>P0_0 = 1;</code>, <code>P0 |= 0x01;</code> and <code>uint8_t v = P0; v |= 0x01; P0 = v;</code>. Open the .lst file and note which instruction each one became. The rule for the rest of the course follows from what you find: <strong>never compute a port value from a port read</strong>.",
          "<code>delay_us()</code> là một vòng lặp chờ ngắn đã hiệu chỉnh, giống vòng lặp ở 03.5. Giờ viết cùng lệnh ghi chân đánh dấu bằng C theo ba cách: <code>P0_0 = 1;</code>, <code>P0 |= 0x01;</code> và <code>uint8_t v = P0; v |= 0x01; P0 = v;</code>. Mở file .lst và ghi lại mỗi cách thành lệnh gì. Quy tắc cho phần còn lại của khóa học suy ra từ kết quả của bạn: <strong>không bao giờ tính giá trị port từ một lần đọc port</strong>.")
      ],
      elec: [
        P("Open-drain on both sides means the only possible drivers are pull-lows and the 10 kΩ pull-up: the worst-case current is 5.0 V / 10 kΩ = 0.5 mA. The 1 kΩ in the jumper only matters if a program bug sets one pin to push-pull HIGH while the other pulls LOW: then it limits the current to about 5 mA, inside the 10 mA source limit (lesson 11.4).",
          "Open-drain ở cả hai phía nghĩa là nguồn lái duy nhất có thể có là các pull-low và pull-up 10 kΩ: dòng xấu nhất là 5.0 V / 10 kΩ = 0.5 mA. Điện trở 1 kΩ trên dây jumper chỉ có tác dụng khi một bug đặt một chân thành push-pull HIGH trong lúc chân kia kéo LOW: khi đó nó giới hạn dòng ở khoảng 5 mA, trong giới hạn 10 mA source (lesson 11.4).")
      ],
      meas: [
        TASK({
          title: L("A marker write that breaks another pin", "Lệnh ghi chân đánh dấu làm hỏng chân khác"), tools: ["osc", "la"],
          setup: L("Wiring above. CH1 on the P0.4/P0.5 node, CH2 on P0.0. Run <code>rmw_test(marker_up_rmw)</code>, then <code>rmw_test(marker_up_pins)</code>.", "Đấu nối như trên. CH1 trên nút P0.4/P0.5, CH2 trên P0.0. Chạy <code>rmw_test(marker_up_rmw)</code>, rồi <code>rmw_test(marker_up_pins)</code>."),
          steps: [
            L("Capture both runs; mark the moment P0.5 is released.", "Capture cả hai lần chạy; đánh dấu thời điểm P0.5 được thả."),
            L("Read bit 4 of the traced P0 in both runs.", "Đọc bit 4 của P0 đã trace ở cả hai lần.")
          ],
          expect: L("RMW form: node rises to VDD after the release, bit 4 = 1. Pin-read form: node stays at 0 V, bit 4 = 0, because P0.4's latch was overwritten with 0.", "Dạng RMW: nút lên VDD sau khi thả, bit 4 = 1. Dạng đọc chân: nút ở lại 0 V, bit 4 = 0, vì latch của P0.4 đã bị ghi đè bằng 0."),
          record: L("Both captures and both traced values.", "Cả hai bản capture và cả hai giá trị đã trace.")
        }),
        TASK({
          title: L("What did SDCC emit?", "SDCC đã sinh ra gì?"), tools: [],
          setup: L("The three C forms of the marker write in one file, compiled with your usual options.", "Ba cách viết C của lệnh ghi chân đánh dấu trong một file, biên dịch với các tùy chọn thường dùng."),
          steps: [L("Find each statement in the .lst file and copy the instructions.", "Tìm từng câu lệnh trong file .lst và chép lại các lệnh.")],
          expect: L("<code>P0_0 = 1</code> becomes <code>setb</code> (RMW). The other two depend on the SDCC version and optimisation; whichever reads <code>_P0</code> into A and writes it back has the bug.", "<code>P0_0 = 1</code> thành <code>setb</code> (RMW). Hai cách còn lại tùy phiên bản và mức tối ưu của SDCC; cách nào đọc <code>_P0</code> vào A rồi ghi ngược lại thì có bug."),
          record: L("SDCC version, options and the instructions for each form.", "Phiên bản SDCC, tùy chọn và các lệnh của từng cách viết.")
        })
      ],
      fail: [
        UL([
          L("<strong>Whole-port writes in drivers.</strong> <code>P0 = value</code> touches all eight pins, including the trace port and pins owned by other modules.", "<strong>Ghi cả port trong driver.</strong> <code>P0 = value</code> chạm vào cả tám chân, kể cả cổng trace và các chân thuộc module khác."),
          L("<strong>Assuming the compiler picks the RMW form.</strong> It usually does for <code>|=</code>; check the listing once per compiler version.", "<strong>Cho rằng compiler sẽ chọn dạng RMW.</strong> Thường thì đúng với <code>|=</code>; hãy kiểm tra listing một lần cho mỗi phiên bản compiler.")
        ])
      ],
      ts: [
        [L("A pin changes when an unrelated pin of the same port is written", "Một chân thay đổi khi ghi vào một chân khác không liên quan cùng port"), L("Listing of the unrelated write", "Listing của lệnh ghi không liên quan đó"), L("Pin read written back to the latch", "Giá trị đọc chân bị ghi ngược vào latch")],
        [L("Bug appears only with a load on the pin", "Bug chỉ xuất hiện khi chân có tải"), L("Pin level versus latch", "Mức chân so với latch"), L("Without load, pin = latch, so the bug is hidden", "Không có tải thì chân = latch, nên bug bị che")]
      ],
      refl: [
        L("Why did this bug need a load or an external driver to show up?", "Vì sao bug này cần có tải hoặc nguồn lái bên ngoài mới lộ ra?"),
        L("Where in a larger program would two modules share one port, and how would you keep them from hurting each other?", "Trong một chương trình lớn hơn, ở đâu hai module dùng chung một port, và bạn làm thế nào để chúng không làm hại nhau?")
      ],
      exer: [
        { lvl: "b", v: L("Mark every instruction of TRM p214 as safe or unsafe for a port shared by two modules.", "Đánh dấu mỗi lệnh trong TRM p214 là an toàn hay không an toàn cho một port dùng chung bởi hai module.") },
        { lvl: "c", v: L("Repeat the test with <code>CPL P0.1</code> (a trace pin) as the innocent write.", "Lặp lại thí nghiệm với <code>CPL P0.1</code> (một chân trace) làm lệnh ghi vô hại.") },
        { lvl: "x", v: L("Some microcontrollers solve this with separate latch and pin registers. Design that solution for the MS51 in software and estimate its cost in RAM and cycles.", "Một số vi điều khiển giải quyết chuyện này bằng register latch và register chân riêng biệt. Thiết kế giải pháp đó bằng phần mềm cho MS51 và ước lượng chi phí RAM và chu kỳ.") }
      ]
    },

    /* ================================================================ 09.5 */
    {
      id: "l09-5", num: "09.5", h: 3,
      title: L("Safe mode changes and the KIT pin plan", "Đổi mode an toàn và bản kế hoạch chân của KIT"),
      kw: ["glitch-free", "mode change order", "intermediate state", "latch first", "pin_init", "KIT pin rules", "cf1", "cf2", "cf3", "unused pins", "quasi for floating pins"],
      tools: ["osc"], hw: ["mcu", "clean", "led3", "sw4", "c5", "c6", "c29"], ext: ["osc", "rc"], per: ["gpio"], pins: ["P0.4", "P0.0", "P0.1", "P0.3", "P1.5", "P1.2", "P0.7"],
      overview: [
        P("Changing a mode takes two register writes, and between them the pin is in a third mode for a few clock cycles. If the latch holds the wrong value at that moment, the pin drives a short pulse that an external device can act on. This lesson measures such a glitch, derives a write order that cannot produce one, and writes <code>pin_init()</code>: the initial state of every KIT pin, used by every later chapter.",
          "Đổi mode cần hai lệnh ghi register, và giữa hai lệnh đó chân ở một mode thứ ba trong vài chu kỳ clock. Nếu lúc đó latch giữ giá trị sai, chân sẽ lái một xung ngắn mà thiết bị ngoài có thể phản ứng theo. Lesson này đo một glitch như vậy, suy ra thứ tự ghi không thể gây glitch, và viết <code>pin_init()</code>: trạng thái ban đầu của mọi chân trên KIT, dùng cho mọi chương sau.")
      ],
      objectives: [
        L("List the intermediate mode of every two-write mode change.", "Liệt kê mode trung gian của mọi lần đổi mode bằng hai lệnh ghi."),
        L("Capture a mode-change glitch and remove it by reordering writes.", "Capture một glitch khi đổi mode và loại bỏ nó bằng cách đổi thứ tự ghi."),
        L("Write <code>pin_init()</code> following the KIT pin rules.", "Viết <code>pin_init()</code> theo quy tắc chân của KIT.")
      ],
      prereq: { req: ["l09-4"], note: [] },
      scope: [
        { d: "TRM", s: "Table 6.4-1", p: "201", what: L("Mode encoding, from which the intermediate states follow.", "Mã hóa mode, từ đó suy ra các trạng thái trung gian.") },
        { d: "TRM", s: "6.2.2 Power Management", p: "173", what: L("\"If the I/O pin is floating, user is recommended to leave it as quasi-bidirectional mode.\"", "\"If the I/O pin is floating, user is recommended to leave it as quasi-bidirectional mode.\"") },
        { d: "TRM", s: "Input-Only / Open-Drain Mode", p: "202–203", what: L("A floating input-only pin induces leakage current, especially in Power-down mode.", "Chân input-only thả nổi gây dòng rò, đặc biệt ở Power-down mode.") },
        { d: "MAN", s: "GPIO Audit, Hardware Constraints", p: "—", what: L("What is connected to each pin.", "Mỗi chân được nối với gì.") }
      ],
      hwNote: [P("All MS51 pins of the KIT. The rules come from the course Pin Audit and the conflict list (cf1 … cf10).", "Mọi chân MS51 trên KIT. Các quy tắc lấy từ Pin Audit và danh sách xung đột (cf1 … cf10) của khóa học.")],
      extNote: [P("10 kΩ from P0.4 to VDD1: it stands for the pull-up of an external active-low input, such as a chip-select or a reset line.", "10 kΩ từ P0.4 lên VDD1: nó đại diện cho pull-up của một input tích cực mức thấp bên ngoài, ví dụ chip-select hoặc đường reset.")],
      theory: [
        H("The state between two writes", "Trạng thái giữa hai lệnh ghi"),
        TBL([L("From → to", "Từ → sang"), L("M1 first", "M1 trước"), L("M2 first", "M2 trước")], [
          [L("input-only (10) → push-pull (01)", "input-only (10) → push-pull (01)"), "quasi (00)", "open-drain (11)"],
          [L("input-only (10) → quasi (00)", "input-only (10) → quasi (00)"), L("— (one write)", "— (một lệnh ghi)"), "—"],
          [L("quasi (00) → open-drain (11)", "quasi (00) → open-drain (11)"), "input-only (10)", "push-pull (01)"],
          [L("push-pull (01) → input-only (10)", "push-pull (01) → input-only (10)"), "open-drain (11)", "quasi (00)"]
        ]),
        P("Each intermediate mode drives the pin only towards the latch value, or not at all. So if the latch already holds the level you want at the end, no intermediate state can drive the opposite level. The one remaining risk is push-pull as an intermediate state while the target is quasi or open-drain with latch 1: a short strong HIGH. Order the writes so that push-pull never appears unless it is the target.",
          "Mỗi mode trung gian chỉ lái chân về phía giá trị latch, hoặc không lái gì. Vì vậy nếu latch đã giữ mức bạn muốn ở cuối, không trạng thái trung gian nào lái được mức ngược lại. Rủi ro còn lại duy nhất là push-pull xuất hiện như trạng thái trung gian khi đích là quasi hoặc open-drain với latch 1: một xung HIGH mạnh ngắn. Hãy sắp thứ tự ghi để push-pull không bao giờ xuất hiện trừ khi nó là đích."),
        CODE("pseudo", L("Safe order", "Thứ tự an toàn"), SAFE_ORDER),
        H("KIT pin plan", "Kế hoạch chân của KIT"),
        TBL([L("Pin", "Chân"), L("Initial state", "Trạng thái ban đầu"), L("Reason", "Lý do")], [
          ["P0.0", L("push-pull, latch 1", "push-pull, latch 1"), L("marker, idle HIGH (Ch 05)", "chân đánh dấu, nghỉ ở HIGH (Ch 05)")],
          ["P0.1, P0.3", L("push-pull, latch 0", "push-pull, latch 0"), L("trace port, idle LOW", "cổng trace, nghỉ ở LOW")],
          ["P1.5", L("push-pull, latch 0", "push-pull, latch 0"), L("LED3 off", "LED3 tắt")],
          ["P1.2", L("input-only", "input-only"), L("SW4 + R6; never push-pull (cf1)", "SW4 + R6; không bao giờ push-pull (cf1)")],
          ["P0.7", L("input-only", "input-only"), L("driven by CH551.CH_TX through C29 (cf2)", "do CH551.CH_TX lái qua C29 (cf2)")],
          ["P0.6", L("quasi, latch 1", "quasi, latch 1"), L("goes to CH551.CH_RX; idle UART level until Ch 17", "đi tới CH551.CH_RX; mức UART nghỉ cho tới Ch 17")],
          ["P1.6, P0.2", L("not touched (input-only)", "không đụng tới (input-only)"), L("ICP lines (cf3)", "đường ICP (cf3)")],
          ["P2.0", L("not configurable", "không cấu hình được"), L("nRESET while RPD = 1 (Ch 08)", "nRESET khi RPD = 1 (Ch 08)")],
          ["P0.4, P0.5, P1.0, P1.1, P1.3, P1.4, P1.7, P3.0", L("quasi, latch 1", "quasi, latch 1"), L("unused clean pins: defined level, no leakage (TRM p173)", "chân sạch chưa dùng: mức xác định, không rò (TRM p173)")]
        ]),
        NOTE("", L("Why quasi for unused pins", "Vì sao chân chưa dùng để quasi"), L("The reset default leaves clean pins floating, which the TRM itself warns against (p202–203), and the power-management section recommends quasi for floating pins (p173). Quasi with latch 1 gives a defined HIGH yet can be pulled low by anything you connect later without damage. Recorded as M25 in <code>doc-inconsistencies.md</code>.",
          "Mặc định sau reset để các chân sạch thả nổi, điều mà chính TRM cảnh báo (p202–203), và phần power management khuyên để quasi cho chân thả nổi (p173). Quasi với latch 1 cho một mức HIGH xác định, mà bất kỳ thứ gì bạn nối vào sau này vẫn kéo xuống được mà không hỏng gì. Ghi nhận là M25 trong <code>doc-inconsistencies.md</code>."))
      ],
      fw: [
        CODE("pseudo", "pin_init()", L(
          "PROCEDURE pin_init()                            // first call in main(), replaces marker_init/trace_init\n  // latches first (09.5 rule), whole-port writes are allowed only here\n  P0 latch = 1111_0101b       // P0.0 = 1, P0.1 = 0, P0.3 = 0, others 1\n  P1 latch = 1101_1111b       // P1.5 = 0 (LED3 off), others 1\n  P3 latch = 1\n  // modes, using the safe order per pin\n  gpio_mode(P0.0, PUSH_PULL);  gpio_mode(P0.1, PUSH_PULL);  gpio_mode(P0.3, PUSH_PULL)\n  gpio_mode(P1.5, PUSH_PULL)\n  FOR pin IN [P0.4, P0.5, P0.6, P1.0, P1.1, P1.3, P1.4, P1.7, P3.0]: gpio_mode(pin, QUASI)\n  // P1.2, P0.7, P1.6, P0.2 stay input-only: not touched\nEND",
          "PROCEDURE pin_init()                            // lệnh đầu tiên trong main(), thay marker_init/trace_init\n  // latch trước (quy tắc 09.5); ghi cả port chỉ được phép ở đây\n  latch P0 = 1111_0101b       // P0.0 = 1, P0.1 = 0, P0.3 = 0, còn lại 1\n  latch P1 = 1101_1111b       // P1.5 = 0 (LED3 tắt), còn lại 1\n  latch P3 = 1\n  // mode, theo thứ tự an toàn cho từng chân\n  gpio_mode(P0.0, PUSH_PULL);  gpio_mode(P0.1, PUSH_PULL);  gpio_mode(P0.3, PUSH_PULL)\n  gpio_mode(P1.5, PUSH_PULL)\n  FOR pin IN [P0.4, P0.5, P0.6, P1.0, P1.1, P1.3, P1.4, P1.7, P3.0]: gpio_mode(pin, QUASI)\n  // P1.2, P0.7, P1.6, P0.2 giữ input-only: không đụng tới\nEND")),
        P("The latch bytes are written once, before any mode is set, so the whole-port write here cannot corrupt anything. From now on the boot sequence of 08.3 starts with <code>pin_init()</code>. Lesson 11.5 moves the pin plan into a table that <code>gpio_mode()</code> checks.",
          "Các byte latch được ghi một lần, trước khi đặt bất kỳ mode nào, nên lệnh ghi cả port ở đây không làm hỏng gì. Từ giờ trình tự boot của 08.3 bắt đầu bằng <code>pin_init()</code>. Lesson 11.5 đưa kế hoạch chân vào một bảng mà <code>gpio_mode()</code> sẽ kiểm tra.")
      ],
      elec: [
        P("A glitch of a few hundred nanoseconds is far too short to see on an LED, but it is a full logic pulse for a CMOS input: a chip-select would start a transaction, a reset line would reset an external chip, a counter would count. The time between the two mode writes is at least the length of one instruction, 4 clocks for an ORL or ANL on an SFR (167 ns at 24 MHz), and longer if an interrupt arrives in between.",
          "Glitch vài trăm nano giây quá ngắn để thấy trên LED, nhưng lại là một xung logic trọn vẹn đối với input CMOS: chip-select sẽ bắt đầu một giao dịch, đường reset sẽ reset một chip ngoài, bộ đếm sẽ đếm thêm. Thời gian giữa hai lệnh ghi mode ít nhất bằng độ dài một lệnh, 4 clock cho ORL hoặc ANL vào SFR (167 ns ở 24 MHz), và dài hơn nếu có interrupt xen vào giữa.")
      ],
      meas: [
        TASK({
          title: L("Catch the glitch", "Bắt glitch"), tools: ["osc"],
          setup: L("10 kΩ from P0.4 to VDD1. P0.4 input-only, latch 0 left over from earlier code. Version A: <code>P0M2 |= 0x10; P0M1 &amp;= ~0x10; P0_4 = 1;</code>. Version B: <code>P0_4 = 1;</code> first, then the two mode writes. CH1 on P0.4, single trigger on a falling edge, 200 ns/div.", "10 kΩ từ P0.4 lên VDD1. P0.4 input-only, latch 0 còn sót lại từ code trước. Phiên bản A: <code>P0M2 |= 0x10; P0M1 &amp;= ~0x10; P0_4 = 1;</code>. Phiên bản B: <code>P0_4 = 1;</code> trước, rồi hai lệnh ghi mode. CH1 trên P0.4, trigger single ở cạnh xuống, 200 ns/div."),
          steps: [
            L("Run version A after a reset and capture.", "Chạy phiên bản A sau reset và capture."),
            L("Run version B after a reset and capture.", "Chạy phiên bản B sau reset và capture.")
          ],
          expect: L("A: a LOW pulse a few hundred ns long (open-drain, then push-pull, both with latch 0, until the latch write). B: no trigger: the pin stays at VDD throughout.", "A: một xung LOW dài vài trăm ns (open-drain, rồi push-pull, cả hai với latch 0, cho tới lệnh ghi latch). B: không trigger: chân giữ ở VDD suốt."),
          record: L("Both captures, glitch width, and the instruction count between the writes from the .lst file.", "Cả hai bản capture, độ rộng glitch và số lệnh giữa các lệnh ghi theo file .lst.")
        }),
        TASK({
          title: L("pin_init() on the scope", "pin_init() trên oscilloscope"), tools: ["osc"],
          setup: L("New boot sequence with <code>pin_init()</code>. CH1 on P0.4 (no load), CH2 on P1.5.", "Trình tự boot mới với <code>pin_init()</code>. CH1 trên P0.4 (không tải), CH2 trên P1.5."),
          steps: [L("Press SW3 and capture the first milliseconds after reset.", "Nhấn SW3 và capture vài mili giây đầu sau reset.")],
          expect: L("P0.4 floats during reset, then sits firmly at VDD; P1.5 stays at 0 V with no pulse.", "P0.4 thả nổi trong lúc reset, rồi giữ chắc ở VDD; P1.5 giữ 0 V, không có xung nào."),
          record: L("Time from reset release to the defined levels.", "Thời gian từ lúc nhả reset tới khi các mức được xác định.")
        })
      ],
      fail: [
        UL([
          L("<strong>Setting the mode, then the level.</strong> The pin spends at least one instruction at the old latch value.", "<strong>Đặt mode rồi mới đặt mức.</strong> Chân ở giá trị latch cũ trong ít nhất một lệnh."),
          L("<strong>Treating the reset state as safe forever.</strong> Floating pins pick up noise and leak current; set them in <code>pin_init()</code>.", "<strong>Coi trạng thái sau reset là an toàn mãi mãi.</strong> Chân thả nổi nhiễm nhiễu và rò dòng; hãy đặt chúng trong <code>pin_init()</code>.")
        ])
      ],
      ts: [
        [L("External device acts once at boot", "Thiết bị ngoài phản ứng một lần lúc boot"), L("Single-shot capture of its input at reset", "Capture single input của nó lúc reset"), L("Mode-change glitch or latch reset value 1", "Glitch khi đổi mode hoặc reset value 1 của latch")],
        [L("Current draw differs between boards", "Dòng tiêu thụ khác nhau giữa các board"), L("Unused pins in input-only", "Chân chưa dùng ở input-only"), L("Floating inputs: put them in quasi", "Input thả nổi: chuyển sang quasi")]
      ],
      refl: [
        L("Which mode changes in your future programs happen while an external device is connected?", "Những lần đổi mode nào trong các chương trình tương lai của bạn diễn ra khi đã nối thiết bị ngoài?"),
        L("What would go wrong if <code>pin_init()</code> ran after the clock switch to 24 MHz instead of before?", "Điều gì có thể sai nếu <code>pin_init()</code> chạy sau khi chuyển clock sang 24 MHz thay vì trước?")
      ],
      exer: [
        { lvl: "b", v: L("Complete the intermediate-state table for all 12 mode changes.", "Hoàn thành bảng trạng thái trung gian cho cả 12 kiểu đổi mode.") },
        { lvl: "c", v: L("Implement <code>gpio_mode()</code> with the safe order in C and prove with the Task 1 setup that it never glitches for any of the 12 changes.", "Hiện thực <code>gpio_mode()</code> theo thứ tự an toàn bằng C và chứng minh bằng cách đấu nối của Bài đo 1 rằng nó không bao giờ gây glitch với bất kỳ kiểu nào trong 12 kiểu đổi mode.") },
        { lvl: "x", v: L("An interrupt between the two mode writes stretches the intermediate state. Decide whether <code>gpio_mode()</code> needs <code>CRITICAL_BEGIN/END</code> (lesson 07.3) and justify it.", "Interrupt xen giữa hai lệnh ghi mode làm kéo dài trạng thái trung gian. Quyết định xem <code>gpio_mode()</code> có cần <code>CRITICAL_BEGIN/END</code> (lesson 07.3) không, và giải thích.") }
      ]
    }
  ]);
})(window.LK);
