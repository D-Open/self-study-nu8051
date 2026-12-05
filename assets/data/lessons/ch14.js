/*
 * Chapter 14: Timer0 & Timer1 (15 h)
 * Facts: TRM Rev 1.05 §6.5.1 Timer/Counter 0 and 1 p231–238 (modes 0–3,
 * TMOD 89H, TCON 88H, TL0 8AH, TL1 8BH, TH0 8CH, TH1 8DH, CKCON 8EH p239),
 * P2S B5H p213 (T0OE/T1OE), Table 6.1-1 p39; DS Rev 1.03 pin table p16–18
 * (T0 = P0.5, T1 = P0.0).
 * Inconsistencies: doc-inconsistencies.md M27, M32, M39.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  var T01_REGS = TBL([L("Register", "Register"), L("Address", "Địa chỉ"), L("Bits used here", "Bit dùng ở đây")], [
    ["TCON", L("88H, all pages, bit-addressable", "88H, mọi page, bit-addressable"), "TF1.7 TR1.6 TF0.5 TR0.4 (IE1 IT1 IE0 IT0: Ch 13)"],
    ["TMOD", L("89H, all pages", "89H, mọi page"), L("Timer1 in 7–4, Timer0 in 3–0: GATE, C/T, M1, M0", "Timer1 ở bit 7–4, Timer0 ở bit 3–0: GATE, C/T, M1, M0")],
    ["TL0 / TL1 / TH0 / TH1", L("8AH / 8BH / 8CH / 8DH", "8AH / 8BH / 8CH / 8DH"), L("Count registers", "Register đếm")],
    ["CKCON", L("8EH, all pages", "8EH, mọi page"), L("T1M.4, T0M.3: 0 = FSYS/12, 1 = FSYS; CLOEN.1 (Ch 06)", "T1M.4, T0M.3: 0 = FSYS/12, 1 = FSYS; CLOEN.1 (Ch 06)")],
    ["P2S", L("B5H, all pages", "B5H, mọi page"), L("T1OE.3, T0OE.2: toggle output enable (M27)", "T1OE.3, T0OE.2: enable toggle output (M27)")]
  ], "reg-table");

  var MODES = TBL([L("M1 M0", "M1 M0"), L("Mode", "Mode"), L("Counter", "Bộ đếm"), L("Overflow period at 24 MHz, FSYS/12", "Chu kỳ tràn ở 24 MHz, FSYS/12"), L("… at FSYS", "… ở FSYS")], [
    ["00", "0", L("13 bit: TH (8) + TL[4:0]", "13 bit: TH (8) + TL[4:0]"), "8192 × 0.5 µs = 4.096 ms (16 MHz: 6.144 ms)", "8192 × 41.7 ns = 341.3 µs (16 MHz: 512 µs)"],
    ["01", "1", "16 bit: TH : TL", "65536 × 0.5 µs = 32.768 ms (16 MHz: 49.152 ms)", "2.731 ms (16 MHz: 4.096 ms)"],
    ["10", "2", L("8 bit TL, auto-reload from TH", "8 bit TL, tự nạp lại từ TH"), L("(256 − TH) × 0.5 µs, max 128 µs (16 MHz: 192 µs)", "(256 − TH) × 0.5 µs, tối đa 128 µs (16 MHz: 192 µs)"), L("max 10.7 µs (16 MHz: 16 µs)", "tối đa 10.7 µs (16 MHz: 16 µs)")],
    ["11", "3", L("Timer0: TL0 and TH0 as two 8-bit timers; Timer1: frozen", "Timer0: TL0 và TH0 thành hai timer 8 bit; Timer1: đứng yên"), "—", "—"]
  ], "reg-table");

  K.add("ch14", [
    /* ================================================================ 14.1 */
    {
      id: "l14-1", num: "14.1", h: 3,
      title: L("The Timer0/1 block: clock, modes and the overflow flag", "Khối Timer0/1: clock, mode và cờ tràn"),
      kw: ["Timer0", "Timer1", "TMOD", "TCON", "CKCON", "T0M", "T1M", "mode 0", "mode 1", "overflow", "TF0", "FSYS/12"],
      tools: ["la", "osc"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la", "osc"], per: ["t01", "clk", "intc"], pins: ["P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Timer0 and Timer1 are the two original 8051 timers. Each is a counter fed either by the system clock (divided by 12 or not) or by a pin, with four modes that decide how wide the counter is and what happens at overflow. This lesson reads the block diagram, lets both timers overflow in each mode, and checks every predicted period against the oscilloscope.",
          "Timer0 và Timer1 là hai timer gốc của 8051. Mỗi timer là một bộ đếm lấy clock từ clock hệ thống (chia 12 hoặc không) hoặc từ một chân, với bốn mode quyết định bộ đếm rộng bao nhiêu và chuyện gì xảy ra khi tràn. Lesson này đọc sơ đồ khối, cho cả hai timer tràn ở từng mode, và kiểm tra mọi chu kỳ dự đoán bằng oscilloscope."),
        FIG("timer01", null, L("Timer0 in modes 0 and 1 (TRM Figures 6.5-1 and 6.5-2, p232–233). Timer1 is identical with T1, INT1, TR1, TF1 and T1M.", "Timer0 ở mode 0 và 1 (TRM Figure 6.5-1 và 6.5-2, p232–233). Timer1 giống hệt với T1, INT1, TR1, TF1 và T1M."))
      ],
      objectives: [
        L("Configure TMOD for one timer without disturbing the other.", "Cấu hình TMOD cho một timer mà không làm ảnh hưởng timer kia."),
        L("Compute the overflow period for each mode and clock selection.", "Tính chu kỳ tràn cho từng mode và lựa chọn clock."),
        L("Measure overflow periods by polling TF0 and toggling a pin.", "Đo chu kỳ tràn bằng cách polling TF0 và toggle một chân."),
        L("Explain why TH/TL must not be read on the fly in modes 0 and 1.", "Giải thích vì sao không được đọc TH/TL khi đang chạy ở mode 0 và 1.")
      ],
      prereq: { req: ["l12-1", "l06-3"], note: [] },
      scope: [
        { d: "TRM", s: "6.5.1 Timer/Counter 0 and 1", p: "231–232", what: L("Clock selection, modes, \"stop the timer before reading TH/TL\".", "Chọn clock, các mode, \"dừng timer trước khi đọc TH/TL\".") },
        { d: "TRM", s: "TMOD, TCON, TLx, THx", p: "233–238", what: L("Bit layout and addresses.", "Bố cục bit và địa chỉ.") },
        { d: "TRM", s: "CKCON", p: "239", what: L("T0M, T1M.", "T0M, T1M.") }
      ],
      hwNote: [P("P0.4 shows overflows. No wiring.", "P0.4 thể hiện các lần tràn. Không đấu nối.")],
      extNote: [P("Oscilloscope CH1 on P0.4; logic analyzer on the trace port.", "Oscilloscope CH1 trên P0.4; logic analyzer trên cổng trace.")],
      theory: [
        T01_REGS,
        NOTE("warn", L("Document inconsistency M32", "Mâu thuẫn tài liệu M32"), L("The TMOD register box on p233 is labelled RCTRIM1, and the TL1 page repeats the TH0 box. Addresses in the course come from the SFR map (Table 6.1-1 p39).", "Hộp register TMOD ở p233 ghi nhãn RCTRIM1, và trang TL1 lặp lại hộp của TH0. Địa chỉ trong khóa học lấy từ SFR map (Table 6.1-1 p39).")),
        MODES,
        H("Sharing TMOD", "Dùng chung TMOD"),
        P("One byte holds the mode of both timers. Write it with a mask, <code>TMOD = (TMOD &amp; 0xF0) | 0x01</code> for Timer0, or one module will silently reconfigure the other. TMOD is not bit-addressable.",
          "Một byte chứa mode của cả hai timer. Ghi nó bằng mặt nạ, <code>TMOD = (TMOD &amp; 0xF0) | 0x01</code> cho Timer0, nếu không một module sẽ âm thầm cấu hình lại module kia. TMOD không bit-addressable."),
        H("Reading a running counter", "Đọc bộ đếm đang chạy"),
        P("TH and TL are separate registers. If TL rolls from FFH to 00H between the two reads, the value is off by 256, the same tearing as 12.5. The TRM recommends stopping the timer (TR = 0) before reading or writing TH/TL in modes 0 and 1. If it must keep running, read TH, TL, TH again and repeat while the two TH differ.",
          "TH và TL là hai register riêng. Nếu TL quay từ FFH về 00H giữa hai lần đọc, giá trị sai 256, đúng kiểu tearing ở 12.5. TRM khuyến nghị dừng timer (TR = 0) trước khi đọc hoặc ghi TH/TL ở mode 0 và 1. Nếu timer phải tiếp tục chạy, đọc TH, TL, rồi TH lần nữa và lặp lại khi hai lần TH khác nhau.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "FOR cfg IN [(mode 0, /12), (mode 1, /12), (mode 0, FSYS), (mode 1, FSYS)]\n  TR0 = 0; TF0 = 0\n  TMOD = (TMOD AND 0xF0) OR cfg.mode\n  CKCON.T0M = cfg.clk\n  TH0 = 0; TL0 = 0; TR0 = 1\n  REPEAT 50 overflows\n    WAIT UNTIL TF0; TF0 = 0                // polling, interrupts off\n    P0.4 latch = NOT P0.4\n  trace_msg(0x60, [cfg.mode, cfg.clk])",
          "FOR cfg IN [(mode 0, /12), (mode 1, /12), (mode 0, FSYS), (mode 1, FSYS)]\n  TR0 = 0; TF0 = 0\n  TMOD = (TMOD AND 0xF0) OR cfg.mode\n  CKCON.T0M = cfg.clk\n  TH0 = 0; TL0 = 0; TR0 = 1\n  REPEAT 50 lần tràn\n    WAIT UNTIL TF0; TF0 = 0                // polling, interrupt tắt\n    latch P0.4 = NOT P0.4\n  trace_msg(0x60, [cfg.mode, cfg.clk])")),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0x89) TMOD;  __sfr __at (0x8A) TL0;  __sfr __at (0x8C) TH0;\n__sfr __at (0x8E) CKCON;\n\nstatic uint16_t t0_read_running(void)\n{\n    uint8_t h, l;\n    do { h = TH0; l = TL0; } while (h != TH0);\n    return ((uint16_t)h << 8) | l;\n}",
          "__sfr __at (0x89) TMOD;  __sfr __at (0x8A) TL0;  __sfr __at (0x8C) TH0;\n__sfr __at (0x8E) CKCON;\n\nstatic uint16_t t0_read_running(void)\n{\n    uint8_t h, l;\n    do { h = TH0; l = TL0; } while (h != TH0);\n    return ((uint16_t)h << 8) | l;\n}"))
      ],
      elec: [P("No wiring.", "Không đấu nối.")],
      meas: [
        TASK({
          title: L("Four overflow periods", "Bốn chu kỳ tràn"), tools: ["osc"],
          setup: L("Program above. CH1 on P0.4; use the frequency counter of the scope.", "Chương trình ở trên. CH1 trên P0.4; dùng bộ đếm tần số của oscilloscope."),
          steps: [
            L("For each configuration, read the P0.4 half-period.", "Với mỗi cấu hình, đọc nửa chu kỳ của P0.4."),
            L("Compute the ratio measured / predicted.", "Tính tỉ số đo được / dự đoán.")
          ],
          expect: L("4.096 ms, 32.768 ms, 341.3 µs and 2.731 ms at 24 MHz (6.144 ms, 49.152 ms, 512 µs and 4.096 ms at 16 MHz), all scaled by the same factor: the FSYS error measured in Ch 06.", "4.096 ms, 32.768 ms, 341.3 µs và 2.731 ms ở 24 MHz (6.144 ms, 49.152 ms, 512 µs và 4.096 ms ở 16 MHz), tất cả lệch cùng một hệ số: sai số FSYS đã đo ở Ch 06."),
          record: L("Measured half-periods and the common ratio.", "Các nửa chu kỳ đo được và tỉ số chung.")
        }),
        TASK({
          title: L("Torn read of a running timer", "Đọc xé bộ đếm đang chạy"), tools: ["la"],
          setup: L("Timer0 mode 1, FSYS. Loop: read TH0 then TL0 directly, compare with the previous value, trace any step backwards.", "Timer0 mode 1, FSYS. Vòng lặp: đọc trực tiếp TH0 rồi TL0, so sánh với giá trị trước, trace mọi bước lùi."),
          steps: [L("Run 10 s with the direct read, then 10 s with <code>t0_read_running()</code>.", "Chạy 10 s với cách đọc trực tiếp, rồi 10 s với <code>t0_read_running()</code>.")],
          expect: L("Direct read: occasional backwards steps of about 256. Safe read: none.", "Đọc trực tiếp: thỉnh thoảng có bước lùi khoảng 256. Đọc an toàn: không có."),
          record: L("Backward steps in 10 s, both methods.", "Số bước lùi trong 10 s, cả hai cách.")
        })
      ],
      fail: [
        UL([
          L("<strong>TMOD written whole.</strong> The UART baud timer (Timer1, Ch 17) stops when Timer0 code writes <code>TMOD = 0x01</code>.", "<strong>Ghi cả byte TMOD.</strong> Timer baud của UART (Timer1, Ch 17) dừng khi code Timer0 ghi <code>TMOD = 0x01</code>."),
          L("<strong>Mode 0 mistaken for mode 1.</strong> Reset value of TMOD is 00H: mode 0, 13 bit. A period 8 times too short is the signature.", "<strong>Nhầm mode 0 với mode 1.</strong> Giá trị reset của TMOD là 00H: mode 0, 13 bit. Dấu hiệu là chu kỳ ngắn đi 8 lần.")
        ])
      ],
      ts: [
        [L("Period 8× too short", "Chu kỳ ngắn đi 8 lần"), L("TMOD M1:M0", "TMOD M1:M0"), L("Mode 0 instead of 1", "Mode 0 thay vì 1")],
        [L("Period 12× off", "Chu kỳ lệch 12 lần"), L("CKCON.T0M", "CKCON.T0M"), L("Clock selection", "Lựa chọn clock")]
      ],
      refl: [
        L("Which configuration gives the finest resolution, and which the longest period?", "Cấu hình nào cho độ phân giải mịn nhất, và cấu hình nào cho chu kỳ dài nhất?"),
        L("Why does the TRM keep FSYS/12 as the default?", "Vì sao TRM giữ FSYS/12 làm mặc định?")
      ],
      exer: [
        { lvl: "b", v: L("Tabulate overflow periods for all modes at 16 MHz and at 12 MHz (CKDIV = 1).", "Lập bảng chu kỳ tràn cho mọi mode ở 16 MHz và ở 12 MHz (CKDIV = 1).") },
        { lvl: "c", v: L("Repeat the four periods with Timer1 and confirm both timers behave the same.", "Lặp lại bốn chu kỳ với Timer1 và xác nhận cả hai timer hoạt động như nhau.") },
        { lvl: "x", v: L("Run Timer0 in mode 3 and use TH0 with TR1/TF1; show that Timer1 itself no longer sets TF1.", "Chạy Timer0 ở mode 3 và dùng TH0 với TR1/TF1; cho thấy bản thân Timer1 không còn bật TF1.") }
      ]
    },

    /* ================================================================ 14.2 */
    {
      id: "l14-2", num: "14.2", h: 3,
      title: L("Reload values and timing error", "Giá trị reload và sai số thời gian"),
      kw: ["reload", "auto-reload", "mode 2", "software reload", "drift", "quantisation error", "ppm", "compensation", "1 ms"],
      tools: ["la", "osc"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la", "osc"], per: ["t01", "intc", "clk"], pins: ["P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("A period of exactly 1 ms needs a reload value, and every way of reloading adds its own error: the clock divides into the period only approximately, a software reload arrives late, and the oscillator itself is not exact. This lesson computes reload values, separates the three error sources, and measures the drift they cause over 10 seconds.",
          "Chu kỳ đúng 1 ms cần một giá trị reload, và mỗi cách reload thêm vào sai số riêng của nó: clock chỉ chia gần đúng cho chu kỳ, reload bằng phần mềm đến muộn, và bản thân oscillator không chính xác. Lesson này tính giá trị reload, tách ba nguồn sai số, và đo độ trôi chúng gây ra trong 10 giây.")
      ],
      objectives: [
        L("Compute reload values for a target period, with the residual error in ppm.", "Tính giá trị reload cho chu kỳ mục tiêu, kèm sai số còn lại tính theo ppm."),
        L("Show the drift caused by a late software reload in mode 1.", "Cho thấy độ trôi do reload phần mềm đến muộn ở mode 1."),
        L("Remove it with a compensated reload, or with hardware auto-reload.", "Loại bỏ nó bằng reload có bù, hoặc bằng auto-reload phần cứng."),
        L("Separate reload error from oscillator error.", "Tách sai số reload khỏi sai số oscillator.")
      ],
      prereq: { req: ["l14-1", "l12-3"], note: [] },
      scope: [
        { d: "TRM", s: "Mode 1 and Mode 2", p: "232", what: L("16-bit counter; 8-bit auto-reload from TH.", "Bộ đếm 16 bit; auto-reload 8 bit từ TH.") },
        { d: "TRM", s: "6.2.4 Interrupt latency", p: "186", what: L("Latency adds to a software reload.", "Latency cộng vào reload phần mềm.") }
      ],
      hwNote: [P("P0.4: ISR-reloaded timer; P0.5: compensated or auto-reloaded timer.", "P0.4: timer reload trong ISR; P0.5: timer reload có bù hoặc auto-reload.")],
      extNote: [P("Logic analyzer for 10 s captures; oscilloscope for the absolute period.", "Logic analyzer cho các capture 10 s; oscilloscope cho chu kỳ tuyệt đối.")],
      theory: [
        H("Computing a reload", "Tính giá trị reload"),
        P("Ticks per period N = T × f<sub>timer</sub>, with f<sub>timer</sub> = FSYS or FSYS/12. The reload for an up-counter that overflows at 2<sup>k</sup> is 2<sup>k</sup> − N. N must be an integer that fits the mode; rounding gives a fixed error.",
          "Số tick mỗi chu kỳ N = T × f<sub>timer</sub>, với f<sub>timer</sub> = FSYS hoặc FSYS/12. Giá trị reload cho bộ đếm lên tràn ở 2<sup>k</sup> là 2<sup>k</sup> − N. N phải là số nguyên vừa với mode; làm tròn tạo ra sai số cố định."),
        TBL([L("Target", "Mục tiêu"), L("Clock", "Clock"), "N", L("Reload (mode 1)", "Reload (mode 1)"), L("Residual error", "Sai số còn lại")], [
          ["1 ms", "24 MHz / 12", "2000", "F830H", "0"],
          ["1 ms", "24 MHz", "24000", "A240H", "0"],
          ["100 µs (mode 2)", "24 MHz", L("2400: too big for 8 bit", "2400: quá lớn cho 8 bit"), "—", "—"],
          ["100 µs (mode 2)", "24 MHz / 12", "200", L("TH = 256 − 200 = 38H", "TH = 256 − 200 = 38H"), "0"],
          [L("1 ms (16 MHz, for comparison)", "1 ms (16 MHz, để so sánh)"), "16 MHz / 12", "1333.33 → 1333", "FACBH", "−250 ppm"],
          [L("1 ms (16 MHz, for comparison)", "1 ms (16 MHz, để so sánh)"), "16 MHz", "16000", "C180H", "0"],
          [L("100 µs (16 MHz, mode 2)", "100 µs (16 MHz, mode 2)"), "16 MHz / 12", "133.33 → 133", L("TH = 256 − 133 = 7BH", "TH = 256 − 133 = 7BH"), "−2500 ppm"]
        ], "reg-table"),
        H("The late reload", "Reload đến muộn"),
        P("In mode 1 the counter rolls over to 0000H and keeps counting. The ISR writes the reload a few µs later: latency, LJMP and prologue. The counts made in between are lost, so every period is longer by that delay. Writing <code>TH0 = 0xA2; TL0 = 0x40;</code> in a 1 ms ISR that starts 2 µs late gives 1.002 ms: +2000 ppm, 20 ms of drift in 10 s. Worse, the delay varies with what was interrupted (12.3), so the period jitters as well.",
          "Ở mode 1, bộ đếm quay về 0000H và tiếp tục đếm. ISR ghi giá trị reload vài µs sau đó: latency, LJMP và prologue. Số lần đếm trong khoảng đó bị mất, nên mỗi chu kỳ dài thêm đúng độ trễ đó. Ghi <code>TH0 = 0xA2; TL0 = 0x40;</code> trong ISR 1 ms bắt đầu trễ 2 µs cho chu kỳ 1.002 ms: +2000 ppm, trôi 20 ms trong 10 s. Tệ hơn, độ trễ thay đổi theo đoạn code bị ngắt (12.3), nên chu kỳ còn bị jitter."),
        H("Two fixes", "Hai cách sửa"),
        UL([
          L("<strong>Add instead of overwrite.</strong> Stop the timer, add the reload to the counts already made, add the clocks the timer was stopped, start again. The period becomes exact on average; only the few stopped clocks need calibration.", "<strong>Cộng thay vì ghi đè.</strong> Dừng timer, cộng giá trị reload vào số đã đếm, cộng thêm số clock timer bị dừng, rồi chạy lại. Chu kỳ trở nên chính xác về trung bình; chỉ vài clock lúc dừng cần hiệu chỉnh."),
          L("<strong>Hardware reload.</strong> Mode 2 (8 bit), Timer2 auto-reload (Ch 15) or Timer3 (Ch 16) reload in hardware at the overflow instant: no software error at all.", "<strong>Reload phần cứng.</strong> Mode 2 (8 bit), auto-reload của Timer2 (Ch 15) hoặc Timer3 (Ch 16) nạp lại bằng phần cứng ngay lúc tràn: hoàn toàn không có sai số phần mềm.")
        ]),
        P("The remaining error is the oscillator. It is the same for all timers and is measured once (Ch 06); the reload cannot correct it unless you calibrate N.", "Sai số còn lại là của oscillator. Nó giống nhau cho mọi timer và được đo một lần (Ch 06); giá trị reload không sửa được nó trừ khi bạn hiệu chỉnh N.")
      ],
      fw: [
        CODE("c", L("C · SDCC: naive and compensated reload", "C · SDCC: reload ngây thơ và reload có bù"), L(
          "#define T0_N        24000u                 /* 1 ms at 24 MHz, T0M = 1        */\n#define T0_RELOAD   (uint16_t)(65536UL - T0_N)\n#define STOP_CLK    8u                     /* clocks while TR0 = 0: calibrate */\n\nvoid t0_isr_naive(void) __interrupt(1)\n{\n    TH0 = T0_RELOAD >> 8;  TL0 = T0_RELOAD & 0xFF;\n    P0_4 = !P0_4;\n}\n\nvoid t0_isr_comp(void) __interrupt(1)\n{\n    uint16_t t;\n    TR0 = 0;\n    t = ((uint16_t)TH0 << 8 | TL0) + T0_RELOAD + STOP_CLK;\n    TH0 = t >> 8;  TL0 = (uint8_t)t;\n    TR0 = 1;\n    P0_5 = !P0_5;\n}",
          "#define T0_N        24000u                 /* 1 ms ở 24 MHz, T0M = 1         */\n#define T0_RELOAD   (uint16_t)(65536UL - T0_N)\n#define STOP_CLK    8u                     /* số clock khi TR0 = 0: hiệu chỉnh */\n\nvoid t0_isr_naive(void) __interrupt(1)\n{\n    TH0 = T0_RELOAD >> 8;  TL0 = T0_RELOAD & 0xFF;\n    P0_4 = !P0_4;\n}\n\nvoid t0_isr_comp(void) __interrupt(1)\n{\n    uint16_t t;\n    TR0 = 0;\n    t = ((uint16_t)TH0 << 8 | TL0) + T0_RELOAD + STOP_CLK;\n    TH0 = t >> 8;  TL0 = (uint8_t)t;\n    TR0 = 1;\n    P0_5 = !P0_5;\n}")),
        P("STOP_CLK is the number of clocks between <code>TR0 = 0</code> and <code>TR0 = 1</code>, counted in the listing. Calibrate it once: if the 10 s drift is not zero, adjust by one and measure again.", "STOP_CLK là số clock giữa <code>TR0 = 0</code> và <code>TR0 = 1</code>, đếm trong listing. Hiệu chỉnh nó một lần: nếu độ trôi sau 10 s khác 0, chỉnh thêm hoặc bớt một và đo lại."),
        CODE("pseudo", L("Drift experiment", "Thí nghiệm độ trôi"), L(
          "// build 1: Timer0 naive (P0.4), Timer1 mode 2 auto-reload 100 µs × 10 = 1 ms marker (P0.5)\n// build 2: Timer0 compensated (P0.4), same Timer1 reference\n// main: a busy loop with long instructions (12.3 variant B) to vary the latency\n// capture 10 s; count edges and compare total times",
          "// build 1: Timer0 ngây thơ (P0.4), Timer1 mode 2 auto-reload 100 µs × 10 = marker 1 ms (P0.5)\n// build 2: Timer0 có bù (P0.4), cùng tham chiếu Timer1\n// main: vòng busy với các lệnh dài (biến thể B của 12.3) để thay đổi latency\n// capture 10 s; đếm cạnh và so sánh tổng thời gian"))
      ],
      elec: [P("No wiring.", "Không đấu nối.")],
      meas: [
        TASK({
          title: L("Drift over 10 s", "Độ trôi trong 10 s"), tools: ["la"],
          setup: L("Builds 1 and 2. Capture 10 s at 1 MS/s.", "Build 1 và 2. Capture 10 s ở 1 MS/s."),
          steps: [
            L("Find the time of edge 10 000 on P0.4 and on P0.5.", "Tìm thời điểm của cạnh thứ 10 000 trên P0.4 và trên P0.5."),
            L("Compute the drift of P0.4 relative to P0.5 in ppm.", "Tính độ trôi của P0.4 so với P0.5 theo ppm."),
            L("Adjust STOP_CLK until the drift of build 2 is below 50 ppm.", "Chỉnh STOP_CLK cho tới khi độ trôi của build 2 dưới 50 ppm.")
          ],
          expect: L("Build 1: P0.4 slower by roughly +1000 to +3000 ppm, depending on the prologue. Build 2: close to 0 once calibrated.", "Build 1: P0.4 chậm hơn khoảng +1000 tới +3000 ppm, tùy prologue. Build 2: gần 0 sau khi hiệu chỉnh."),
          record: L("Drift in ppm for each build; final STOP_CLK.", "Độ trôi theo ppm cho mỗi build; giá trị STOP_CLK cuối cùng.")
        }),
        TASK({
          title: L("Absolute period and oscillator error", "Chu kỳ tuyệt đối và sai số oscillator"), tools: ["osc"],
          setup: L("Build 2. Oscilloscope frequency counter on P0.5.", "Build 2. Bộ đếm tần số của oscilloscope trên P0.5."),
          steps: [L("Read the frequency; convert to period and ppm against 1 ms.", "Đọc tần số; đổi ra chu kỳ và ppm so với 1 ms.")],
          expect: L("The error equals the FSYS error from Ch 06, independent of the reload method.", "Sai số bằng sai số FSYS ở Ch 06, không phụ thuộc cách reload."),
          record: L("Period, ppm, and the Ch 06 value for comparison.", "Chu kỳ, ppm, và giá trị ở Ch 06 để so sánh.")
        })
      ],
      fail: [
        UL([
          L("<strong>Integer division in the macro.</strong> At 16 MHz <code>FSYS / 12 / 1000</code> silently truncates 1333.33 to 1333; at 24 MHz it is exactly 2000, which hides the bug until the clock changes. Print the macro value once.", "<strong>Phép chia nguyên trong macro.</strong> Ở 16 MHz, <code>FSYS / 12 / 1000</code> âm thầm cắt 1333.33 thành 1333; ở 24 MHz nó đúng bằng 2000, nên lỗi bị che cho tới khi đổi clock. In giá trị macro ra một lần."),
          L("<strong>Reload outside the ISR.</strong> Writing TH/TL from main while the timer runs gives random periods.", "<strong>Reload ngoài ISR.</strong> Ghi TH/TL từ main khi timer đang chạy cho ra chu kỳ ngẫu nhiên.")
        ])
      ],
      ts: [
        [L("Period slightly long, varies", "Chu kỳ hơi dài, thay đổi"), L("Reload method", "Cách reload"), L("Late overwrite reload", "Reload ghi đè đến muộn")],
        [L("Same error on all timers", "Cùng sai số trên mọi timer"), L("FSYS measurement of Ch 06", "Phép đo FSYS ở Ch 06"), L("Oscillator, not firmware", "Oscillator, không phải firmware")]
      ],
      refl: [
        L("For a clock display, which error matters more over a day: reload or oscillator?", "Với đồng hồ hiển thị, sai số nào quan trọng hơn trong một ngày: reload hay oscillator?"),
        L("Why does a hardware reload make the tick independent of interrupt latency?", "Vì sao reload phần cứng làm tick không phụ thuộc vào interrupt latency?")
      ],
      exer: [
        { lvl: "b", v: L("Compute reload and ppm error for 250 µs, 10 ms and 50 ms in every usable mode at 24 MHz, then at 16 MHz.", "Tính giá trị reload và sai số ppm cho 250 µs, 10 ms và 50 ms ở mọi mode dùng được tại 24 MHz, rồi tại 16 MHz.") },
        { lvl: "c", v: L("Make a 1 ms tick from mode 2 at FSYS/12 by counting 10 overflows of 100 µs; compute its exact error.", "Tạo tick 1 ms từ mode 2 ở FSYS/12 bằng cách đếm 10 lần tràn 100 µs; tính sai số chính xác của nó.") },
        { lvl: "x", v: L("Write a compile-time macro that rejects (with <code>#error</code>) any period whose residual error is above 100 ppm.", "Viết macro lúc biên dịch từ chối (bằng <code>#error</code>) mọi chu kỳ có sai số còn lại trên 100 ppm.") }
      ]
    },

    /* ================================================================ 14.3 */
    {
      id: "l14-3", num: "14.3", h: 3,
      title: L("Toggle output on T0: a square wave without software", "Toggle output trên T0: sóng vuông không cần phần mềm"),
      kw: ["toggle output", "T0OE", "T1OE", "P2S", "CKCON", "T0 pin", "P0.5", "square wave", "jitter", "M27"],
      tools: ["osc", "la"], hw: ["mcu", "clean", "c5", "c6"], ext: ["osc", "la"], per: ["t01", "gpio", "intc"], pins: ["P0.5", "P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Timer0 and Timer1 can toggle their T pin at every overflow, in hardware. The edges then depend only on the clock, not on interrupt latency, so the square wave has no software jitter at all. Where the enable bits are is less clear: the TRM puts T0OE and T1OE both in CKCON and in P2S. This lesson finds out on the chip, then compares a hardware toggle with an ISR toggle under load.",
          "Timer0 và Timer1 có thể toggle chân T của chúng ở mỗi lần tràn, bằng phần cứng. Khi đó các cạnh chỉ phụ thuộc vào clock, không phụ thuộc vào interrupt latency, nên sóng vuông hoàn toàn không có jitter phần mềm. Vị trí các bit enable thì kém rõ ràng hơn: TRM đặt T0OE và T1OE cả trong CKCON lẫn trong P2S. Lesson này tìm câu trả lời trên chip, rồi so sánh toggle phần cứng với toggle trong ISR khi có tải.")
      ],
      objectives: [
        L("Enable the T0 toggle output and predict its frequency.", "Enable toggle output của T0 và dự đoán tần số của nó."),
        L("Resolve M27 by measurement: which register really enables the output.", "Giải quyết M27 bằng phép đo: register nào thực sự enable output."),
        L("Measure the jitter of a hardware toggle against an ISR toggle.", "Đo jitter của toggle phần cứng so với toggle trong ISR."),
        L("Know the pin conflicts: T1 is the P0.0 marker on this KIT.", "Biết các xung đột chân: T1 là marker P0.0 trên KIT này.")
      ],
      prereq: { req: ["l14-2", "l09-5"], note: [] },
      scope: [
        { d: "TRM", s: "6.5.1 Timer/Counter 0 and 1", p: "231", what: L("Toggle at overflow on the T0/T1 pin; output is 1 before the first overflow; C/T must be 0.", "Toggle mỗi lần tràn trên chân T0/T1; output bằng 1 trước lần tràn đầu tiên; C/T phải bằng 0.") },
        { d: "TRM", s: "P2S", p: "213", what: L("T1OE = P2S.3, T0OE = P2S.2.", "T1OE = P2S.3, T0OE = P2S.2.") },
        { d: "TRM", s: "CKCON", p: "239", what: L("Register page also lists T1OE (bit 5) and T0OE (bit 2).", "Trang register cũng liệt kê T1OE (bit 5) và T0OE (bit 2).") },
        { d: "DS", s: "Pin description", p: "16–18", what: L("T0 = P0.5, T1 = P0.0.", "T0 = P0.5, T1 = P0.0.") }
      ],
      hwNote: [P("P0.5 is the T0 pin (C5), push-pull, no load. P0.4 is the ISR-toggled comparison pin.", "P0.5 là chân T0 (C5), push-pull, không tải. P0.4 là chân so sánh được toggle trong ISR.")],
      extNote: [P("Oscilloscope CH1 on P0.5, CH2 on P0.4; infinite persistence for the jitter view.", "Oscilloscope CH1 trên P0.5, CH2 trên P0.4; dùng chế độ persistence vô hạn để xem jitter.")],
      theory: [
        H("Frequency", "Tần số"),
        P("The pin toggles once per overflow, so f<sub>out</sub> = f<sub>overflow</sub> / 2. In mode 2 at FSYS with TH0 = 256 − N: f<sub>out</sub> = FSYS / (2N). N = 200 at 24 MHz gives 60 kHz (40 kHz at 16 MHz); N = 8 gives 1.5 MHz (1 MHz).",
          "Chân toggle một lần mỗi lần tràn, nên f<sub>out</sub> = f<sub>overflow</sub> / 2. Ở mode 2 với FSYS và TH0 = 256 − N: f<sub>out</sub> = FSYS / (2N). N = 200 ở 24 MHz cho 60 kHz (40 kHz ở 16 MHz); N = 8 cho 1.5 MHz (1 MHz)."),
        NOTE("warn", L("Document inconsistency M27", "Mâu thuẫn tài liệu M27"), L("The Timer0/1 text (p231) and the CKCON register page (p239) place T1OE and T0OE in CKCON bits 5 and 2. The P2S register page (p213) places them in P2S bits 3 and 2, and the SFR summary table shows CKCON bits 5 and 2 as reserved. The course uses P2S and tests both below.",
          "Văn bản Timer0/1 (p231) và trang register CKCON (p239) đặt T1OE và T0OE ở bit 5 và 2 của CKCON. Trang register P2S (p213) đặt chúng ở bit 3 và 2 của P2S, và bảng tóm tắt SFR cho thấy bit 5 và 2 của CKCON là reserved. Khóa học dùng P2S và kiểm tra cả hai bên dưới.")),
        H("Pins on this KIT", "Chân trên KIT này"),
        UL([
          L("T0 = P0.5: free, used here.", "T0 = P0.5: trống, dùng ở đây."),
          L("T1 = P0.0: the debug marker of the whole course. A T1 toggle output would replace the marker; use it only in a lesson without trace.", "T1 = P0.0: marker debug của cả khóa học. Toggle output của T1 sẽ thay thế marker; chỉ dùng trong lesson không có trace."),
          L("Set the pin to push-pull with latch 1. The TRM does not say how the latch and the toggle combine; with latch 1 the toggle must be visible.", "Đặt chân ở push-pull với latch 1. TRM không nói latch và toggle kết hợp ra sao; với latch 1 thì toggle phải nhìn thấy được.")
        ]),
        H("Jitter", "Jitter"),
        P("An ISR that toggles P0.4 at each overflow moves every edge by the latency of 12.3: a few clocks with short instructions, up to the longest critical section otherwise. The hardware toggle on P0.5 moves by nothing: its edges are a fixed number of FSYS clocks apart.",
          "ISR toggle P0.4 ở mỗi lần tràn sẽ làm mỗi cạnh lệch đi bằng latency ở 12.3: vài clock với lệnh ngắn, tới mức bằng critical section dài nhất trong trường hợp khác. Toggle phần cứng trên P0.5 không lệch chút nào: các cạnh của nó cách nhau một số clock FSYS cố định.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "gpio_mode(P0.5, PUSH_PULL, 1)\nTR0 = 0; TMOD = (TMOD AND 0xF0) OR 0x02       // mode 2, C/T = 0, GATE = 0\nCKCON.T0M = 1; TH0 = 256 - 200; TL0 = TH0      // 60 kHz at 24 MHz\nCASE variant OF\n  A: P2S = P2S OR 0x04                          // T0OE per P2S (course)\n  B: CKCON = CKCON OR 0x04                      // T0OE per CKCON page\nET0 = 1; EA = 1; TR0 = 1\nISR t0: P0.4 latch = NOT P0.4                  // software copy\nLOOP: CRITICAL_BEGIN; WAIT 3 µs; CRITICAL_END; WAIT 7 µs   // disturbance\ntrace_msg(0x61, [variant, P2S, CKCON])",
          "gpio_mode(P0.5, PUSH_PULL, 1)\nTR0 = 0; TMOD = (TMOD AND 0xF0) OR 0x02       // mode 2, C/T = 0, GATE = 0\nCKCON.T0M = 1; TH0 = 256 - 200; TL0 = TH0      // 60 kHz ở 24 MHz\nCASE variant OF\n  A: P2S = P2S OR 0x04                          // T0OE theo P2S (khóa học)\n  B: CKCON = CKCON OR 0x04                      // T0OE theo trang CKCON\nET0 = 1; EA = 1; TR0 = 1\nISR t0: latch P0.4 = NOT P0.4                  // bản sao phần mềm\nLOOP: CRITICAL_BEGIN; WAIT 3 µs; CRITICAL_END; WAIT 7 µs   // nhiễu loạn\ntrace_msg(0x61, [variant, P2S, CKCON])")),
        P("Bit 2 is T0OE in both readings, so variant B also writes CKCON bit 2, which the SFR summary calls reserved. Read CKCON back in the trace: if the bit does not stick, it does not exist.", "Bit 2 là T0OE ở cả hai cách đọc, nên biến thể B cũng ghi bit 2 của CKCON, mà bảng tóm tắt SFR gọi là reserved. Đọc lại CKCON trong trace: nếu bit không giữ được giá trị, nó không tồn tại."),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0xB5) P2S;            /* all pages (p213) */\n#define T0OE_P2S   0x04\n#define T1OE_P2S   0x08               /* T1 = P0.0: conflicts with the marker */",
          "__sfr __at (0xB5) P2S;            /* mọi page (p213) */\n#define T0OE_P2S   0x04\n#define T1OE_P2S   0x08               /* T1 = P0.0: xung đột với marker */"))
      ],
      elec: [P("60 kHz to 1.5 MHz into a scope probe only. At 1.5 MHz the edges of 11.3 become visible; keep the probe ground spring short (04.3).", "Từ 60 kHz tới 1.5 MHz chỉ vào đầu probe oscilloscope. Ở 1.5 MHz, các cạnh như ở 11.3 trở nên rõ; giữ lò xo nối đất của probe ngắn (04.3).")],
      meas: [
        TASK({
          title: L("Which enable works (M27)", "Enable nào hoạt động (M27)"), tools: ["osc", "la"],
          setup: L("Variants A and B, one at a time, each from a power-on reset.", "Biến thể A và B, lần lượt từng cái, mỗi lần từ power-on reset."),
          steps: [
            L("Look for the 60 kHz square wave on P0.5.", "Tìm sóng vuông 60 kHz trên P0.5."),
            L("Read the traced P2S and CKCON values.", "Đọc giá trị P2S và CKCON đã trace.")
          ],
          expect: L("Variant A gives 60 kHz on P0.5 if the course reading is right. Record what B does; update M27.", "Biến thể A cho 60 kHz trên P0.5 nếu cách đọc của khóa học đúng. Ghi lại B làm gì; cập nhật M27."),
          record: L("P0.5 activity and register read-back per variant.", "Hoạt động của P0.5 và giá trị đọc lại của register theo từng biến thể.")
        }),
        TASK({
          title: L("Frequency and jitter", "Tần số và jitter"), tools: ["osc"],
          setup: L("Working variant. Trigger on P0.5 rising, persistence on.", "Biến thể hoạt động được. Trigger cạnh lên của P0.5, bật persistence."),
          steps: [
            L("Measure the P0.5 frequency; compare with FSYS / 400.", "Đo tần số P0.5; so sánh với FSYS / 400."),
            L("Look at the spread of P0.4 edges relative to P0.5 after 1 minute.", "Xem độ dao động của các cạnh P0.4 so với P0.5 sau 1 phút."),
            L("Check the first level after TR0 = 1.", "Kiểm tra mức đầu tiên sau TR0 = 1.")
          ],
          expect: L("P0.5 exact up to the oscillator error, no visible jitter. P0.4 edges smeared over about 3 µs (the critical section). P0.5 is high before the first overflow.", "P0.5 chính xác tới mức sai số của oscillator, không thấy jitter. Các cạnh P0.4 nhòe trong khoảng 3 µs (critical section). P0.5 ở mức cao trước lần tràn đầu tiên."),
          record: L("Frequency; jitter width of P0.4; first level.", "Tần số; độ rộng jitter của P0.4; mức đầu tiên.")
        })
      ],
      fail: [
        UL([
          L("<strong>Counter mode with toggle.</strong> With C/T = 1 the pin is an input; the TRM requires C/T = 0 for the toggle output.", "<strong>Counter mode kèm toggle.</strong> Với C/T = 1, chân là input; TRM yêu cầu C/T = 0 cho toggle output."),
          L("<strong>Input-only pin.</strong> With P0.5 still input-only, nothing appears.", "<strong>Chân input-only.</strong> Nếu P0.5 vẫn là input-only thì không có gì xuất hiện.")
        ])
      ],
      ts: [
        [L("No signal on P0.5", "Không có tín hiệu trên P0.5"), L("P0.5 mode, enable register, TR0", "Mode của P0.5, register enable, TR0"), L("Wrong enable bit (M27) or pin not an output", "Sai bit enable (M27) hoặc chân không phải output")],
        [L("Frequency half of expected", "Tần số bằng một nửa dự kiến"), L("Formula", "Công thức"), L("Forgot the factor 2: one toggle per overflow", "Quên hệ số 2: mỗi lần tràn một lần toggle")]
      ],
      refl: [
        L("Where in your project would a jitter-free clock output be useful?", "Ở đâu trong dự án của bạn một clock output không jitter sẽ có ích?"),
        L("Why is the hardware toggle the better reference signal for the capture lessons in Ch 15?", "Vì sao toggle phần cứng là tín hiệu tham chiếu tốt hơn cho các lesson capture ở Ch 15?")
      ],
      exer: [
        { lvl: "b", v: L("List the frequencies available with mode 2 at FSYS and FSYS/12 between 1 kHz and 1 MHz.", "Liệt kê các tần số có được với mode 2 ở FSYS và FSYS/12 trong khoảng 1 kHz tới 1 MHz.") },
        { lvl: "c", v: L("Generate exactly 1 kHz with mode 1 and compensated reload; measure its jitter.", "Tạo đúng 1 kHz bằng mode 1 với reload có bù; đo jitter của nó.") },
        { lvl: "x", v: L("In a lesson without trace, enable the T1 toggle on P0.0 and verify the same rules on Timer1.", "Trong một lesson không có trace, enable toggle T1 trên P0.0 và kiểm chứng các quy tắc tương tự trên Timer1.") }
      ]
    },

    /* ================================================================ 14.4 */
    {
      id: "l14-4", num: "14.4", h: 3,
      title: L("Counter mode: counting pulses on T0", "Counter mode: đếm xung trên T0"),
      kw: ["counter mode", "C/T", "T0 pin", "falling edge", "maximum count rate", "loopback", "CLKO", "hardware bounce counter"],
      tools: ["la", "osc"], hw: ["mcu", "clean", "sw4", "c5", "c6"], ext: ["la", "osc", "wire", "rc"], per: ["t01", "gpio", "clk"], pins: ["P0.5", "P0.4", "P1.1", "P1.2", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("With C/T = 1 the timer counts falling edges on its T pin instead of clock ticks. The counting happens in hardware, so it works at rates no ISR could follow, up to a limit set by the sampling. This lesson feeds T0 from known sources through a 1 kΩ wire: a software burst, the system clock on CLKO, and the bounce of SW4.",
          "Với C/T = 1, timer đếm cạnh xuống trên chân T của nó thay vì tick clock. Việc đếm diễn ra trong phần cứng, nên chạy được ở tốc độ mà không ISR nào theo kịp, tới một giới hạn do việc lấy mẫu quyết định. Lesson này cấp tín hiệu cho T0 từ các nguồn biết trước qua dây 1 kΩ: một loạt xung phần mềm, clock hệ thống trên CLKO, và bounce của SW4.")
      ],
      objectives: [
        L("Configure Timer0 as a counter and read the count safely.", "Cấu hình Timer0 làm counter và đọc số đếm an toàn."),
        L("Verify exact counts with a software burst of known length.", "Kiểm chứng số đếm chính xác bằng loạt xung phần mềm có độ dài biết trước."),
        L("Find the maximum count rate and what happens above it.", "Tìm tốc độ đếm tối đa và chuyện gì xảy ra khi vượt quá."),
        L("Count SW4 bounce edges in hardware and compare with the pin-interrupt count of 13.1.", "Đếm cạnh bounce của SW4 bằng phần cứng và so sánh với số đếm pin interrupt ở 13.1.")
      ],
      prereq: { req: ["l14-1", "l13-1", "l11-4"], note: [] },
      scope: [
        { d: "TRM", s: "6.5.1 Timer/Counter 0 and 1", p: "231", what: L("Counter mode counts falling edges on T0/T1; the pin is sampled, a high sample then a low sample counts one.", "Counter mode đếm cạnh xuống trên T0/T1; chân được lấy mẫu, một mẫu cao rồi một mẫu thấp được tính là một.") },
        { d: "TRM", s: "TMOD C/T", p: "233–234", what: L("C/T = 1: incremented by the falling edge of the external pin.", "C/T = 1: tăng theo cạnh xuống của chân ngoài.") },
        { d: "TRM", s: "CKCON CLOEN", p: "239", what: L("System clock out on CLO (P1.1), Ch 06.", "Xuất clock hệ thống trên CLO (P1.1), Ch 06.") }
      ],
      hwNote: [P("T0 = P0.5, input-only in this lesson. Sources: P0.4 (push-pull), P1.1 (CLO) and the SW4 node P1.2.", "T0 = P0.5, input-only trong lesson này. Các nguồn: P0.4 (push-pull), P1.1 (CLO) và nút SW4 P1.2.")],
      extNote: [P("One jumper wire with 1 kΩ, moved between the three sources. Only one source connected at a time.", "Một dây jumper với 1 kΩ, chuyển giữa ba nguồn. Mỗi lần chỉ nối một nguồn.")],
      theory: [
        H("Sampling sets the limit", "Lấy mẫu quyết định giới hạn"),
        P("The T pin is sampled with the system clock. A falling edge is seen when one sample is high and a following sample is low, so the input must stay high and low for at least one clock each, with margin for the threshold crossing. The count rate is therefore below FSYS/2 in theory; plan for FSYS/4 or less. A signal at FSYS, as on CLO, cannot be counted: the result is meaningless.",
          "Chân T được lấy mẫu bằng clock hệ thống. Cạnh xuống được nhận ra khi một mẫu ở mức cao và mẫu sau ở mức thấp, nên input phải giữ mức cao và mức thấp mỗi mức ít nhất một clock, cộng thêm biên cho lúc vượt ngưỡng. Vì vậy tốc độ đếm về lý thuyết thấp hơn FSYS/2; hãy lập kế hoạch ở FSYS/4 hoặc thấp hơn. Tín hiệu ở tần số FSYS, như trên CLO, không thể đếm được: kết quả vô nghĩa."),
        H("Reading the count", "Đọc số đếm"),
        P("Use mode 1 (16 bit). Stop the counter with TR0 = 0 for a gated measurement (\"how many edges in this window\"), or use the read-until-stable loop of 14.1 when it must keep counting. Overflow beyond 65535 sets TF0; count those overflows if the total can be larger.",
          "Dùng mode 1 (16 bit). Dừng counter bằng TR0 = 0 cho phép đo theo cửa sổ (\"có bao nhiêu cạnh trong khoảng này\"), hoặc dùng vòng đọc tới khi ổn định của 14.1 khi nó phải tiếp tục đếm. Vượt quá 65535 sẽ bật TF0; đếm số lần tràn đó nếu tổng có thể lớn hơn."),
        H("A hardware bounce counter", "Bộ đếm bounce bằng phần cứng"),
        P("Wire the SW4 node P1.2 to T0 through 1 kΩ. Timer0 now counts every falling edge of the button, including edges a few ns apart that an ISR merges. The P1.2 pin is still read normally; the wire only adds an input load.",
          "Nối nút SW4 tại P1.2 tới T0 qua 1 kΩ. Timer0 giờ đếm mọi cạnh xuống của nút nhấn, kể cả các cạnh cách nhau vài ns mà ISR gộp làm một. Chân P1.2 vẫn được đọc bình thường; dây chỉ thêm một tải input.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "gpio_mode(P0.5, INPUT)                     // T0 pin\nTR0 = 0; TMOD = (TMOD AND 0xF0) OR 0x05     // C/T = 1, mode 1\nTH0 = 0; TL0 = 0; TF0 = 0; TR0 = 1\n\n// source 1: P0.4 → 1 kΩ → P0.5\nFOR n IN [1, 10, 1000, 50000]\n  TR0 = 0; TH0 = 0; TL0 = 0; TR0 = 1\n  REPEAT n: P0.4 = 0; P0.4 = 1               // unrolled CPL pairs: fastest software pulses\n  TR0 = 0; trace_msg(0x62, [n, TH0, TL0])\n\n// source 2: P1.1 CLO → 1 kΩ → P0.5, CLOEN = 1 for 10 ms\n// source 3: P1.2 → 1 kΩ → P0.5; per press: trace TH0:TL0, then clear",
          "gpio_mode(P0.5, INPUT)                     // chân T0\nTR0 = 0; TMOD = (TMOD AND 0xF0) OR 0x05     // C/T = 1, mode 1\nTH0 = 0; TL0 = 0; TF0 = 0; TR0 = 1\n\n// nguồn 1: P0.4 → 1 kΩ → P0.5\nFOR n IN [1, 10, 1000, 50000]\n  TR0 = 0; TH0 = 0; TL0 = 0; TR0 = 1\n  REPEAT n: P0.4 = 0; P0.4 = 1               // cặp CPL trải phẳng: xung phần mềm nhanh nhất\n  TR0 = 0; trace_msg(0x62, [n, TH0, TL0])\n\n// nguồn 2: P1.1 CLO → 1 kΩ → P0.5, CLOEN = 1 trong 10 ms\n// nguồn 3: P1.2 → 1 kΩ → P0.5; mỗi lần nhấn: trace TH0:TL0, rồi xóa")),
        P("<code>clr _P0_4</code> and <code>setb _P0_4</code> take 4 clocks each, so the fastest software pulse train is FSYS/8: 3 MHz at 24 MHz (2 MHz at 16 MHz), inside the limit.", "<code>clr _P0_4</code> và <code>setb _P0_4</code> mỗi lệnh tốn 4 clock, nên chuỗi xung phần mềm nhanh nhất là FSYS/8: 3 MHz ở 24 MHz (2 MHz ở 16 MHz), nằm trong giới hạn.")
      ],
      elec: [
        P("Every source drives P0.5 through 1 kΩ. P1.2 has R6 to VDD and SW4 to GND; adding the wire and an input-only P0.5 changes nothing for SW4. Never connect two sources at once.",
          "Mọi nguồn lái P0.5 qua 1 kΩ. P1.2 có R6 lên VDD và SW4 xuống GND; thêm dây và P0.5 ở input-only không thay đổi gì cho SW4. Không bao giờ nối hai nguồn cùng lúc.")
      ],
      meas: [
        TASK({
          title: L("Exact counts", "Số đếm chính xác"), tools: ["la"],
          setup: L("Source 1. Logic analyzer on P0.4 to count the pulses independently.", "Nguồn 1. Logic analyzer trên P0.4 để đếm xung một cách độc lập."),
          steps: [L("Compare the traced count with n and with the analyzer count.", "So sánh số đếm đã trace với n và với số đếm của logic analyzer.")],
          expect: L("Exact match for every n, including 50 000.", "Khớp chính xác cho mọi n, kể cả 50 000."),
          record: L("n, traced count, analyzer count.", "n, số đếm đã trace, số đếm của logic analyzer.")
        }),
        TASK({
          title: L("Beyond the limit", "Vượt giới hạn"), tools: ["osc"],
          setup: L("Source 2. CH1 on P0.5.", "Nguồn 2. CH1 trên P0.5."),
          steps: [L("Read the count after 10 ms of CLO; compare with FSYS × 10 ms.", "Đọc số đếm sau 10 ms của CLO; so sánh với FSYS × 10 ms.")],
          expect: L("A count far from 240 000 (with overflows), and not repeatable: a signal at FSYS cannot be sampled by FSYS.", "Số đếm khác xa 240 000 (tính cả số lần tràn), và không lặp lại được: tín hiệu ở FSYS không thể lấy mẫu bằng FSYS."),
          record: L("Three counts; the amplitude of CLO at P0.5.", "Ba số đếm; biên độ CLO tại P0.5.")
        }),
        TASK({
          title: L("Bounce edges in hardware", "Cạnh bounce bằng phần cứng"), tools: ["la"],
          setup: L("Source 3, with the pin interrupt of 13.1 also active.", "Nguồn 3, với pin interrupt của 13.1 cũng đang hoạt động."),
          steps: [L("20 presses; compare the Timer0 count with the ISR count and with the analyzer.", "20 lần nhấn; so sánh số đếm Timer0 với số đếm ISR và với logic analyzer.")],
          expect: L("Timer0 count ≥ ISR count; Timer0 agrees with the analyzer when it samples fast enough.", "Số đếm Timer0 ≥ số đếm ISR; Timer0 khớp với logic analyzer khi logic analyzer lấy mẫu đủ nhanh."),
          record: L("Three counts per press.", "Ba số đếm mỗi lần nhấn.")
        })
      ],
      fail: [
        UL([
          L("<strong>T0 pin left as an output.</strong> With P0.5 still push-pull from 14.3, the wire becomes a contention through 1 kΩ.", "<strong>Chân T0 còn để là output.</strong> Nếu P0.5 vẫn là push-pull từ 14.3, dây trở thành tranh chấp qua 1 kΩ."),
          L("<strong>Gate left on.</strong> With GATE = 1 the counter only counts while INT0 is high (14.5).", "<strong>Còn bật gate.</strong> Với GATE = 1, counter chỉ đếm khi INT0 ở mức cao (14.5).")
        ])
      ],
      ts: [
        [L("Count always 0", "Số đếm luôn bằng 0"), L("C/T, TR0, GATE; wire on P0.5", "C/T, TR0, GATE; dây trên P0.5"), L("Timer mode, gate or wiring", "Timer mode, gate hoặc đấu nối")],
        [L("Count too high with slow edges", "Số đếm quá cao với cạnh chậm"), L("Rise time at P0.5", "Thời gian lên tại P0.5"), L("Noise on a slow edge (10.1): extra edges", "Nhiễu trên cạnh chậm (10.1): cạnh thừa")]
      ],
      refl: [
        L("Which signals of a future application could be counted instead of interrupted?", "Những tín hiệu nào của ứng dụng tương lai có thể đếm thay vì dùng interrupt?"),
        L("Why is the Timer0 bounce count a better ground truth than the ISR count?", "Vì sao số đếm bounce của Timer0 là dữ liệu chuẩn tốt hơn số đếm ISR?")
      ],
      exer: [
        { lvl: "b", v: L("Compute the largest frequency you will count at 24 MHz with a 2× safety margin.", "Tính tần số lớn nhất bạn sẽ đếm ở 24 MHz với hệ số an toàn 2.") },
        { lvl: "c", v: L("Build a frequency meter: count edges on T0 during a 100 ms window timed by Timer1.", "Làm máy đo tần số: đếm cạnh trên T0 trong cửa sổ 100 ms do Timer1 định thời.") },
        { lvl: "x", v: L("Use CKDIV to lower FSYS while CLO stays connected and find where the count becomes exact.", "Dùng CKDIV hạ FSYS trong khi CLO vẫn nối và tìm điểm số đếm trở nên chính xác.") }
      ]
    },

    /* ================================================================ 14.5 */
    {
      id: "l14-5", num: "14.5", h: 3,
      title: L("Gate mode, mode 3 and a Timer0/1 driver", "Gate mode, mode 3 và driver Timer0/1"),
      kw: ["GATE", "pulse width", "INT0", "mode 3", "TH0 with TR1", "driver", "t01.h", "compile-time check", "UART baud timer"],
      tools: ["la", "osc"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la", "osc", "wire"], per: ["t01", "extint", "intc"], pins: ["P3.0", "P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("With GATE = 1 Timer0 counts only while INT0 is high: the hardware measures the width of a pulse, and the INT0 interrupt at the falling edge tells software when to read it. This lesson measures pulses of known width that way, looks briefly at mode 3, and packages Timer0/1 into a small driver with compile-time checks.",
          "Với GATE = 1, Timer0 chỉ đếm khi INT0 ở mức cao: phần cứng đo độ rộng của một xung, và interrupt INT0 ở cạnh xuống báo cho phần mềm khi nào đọc. Lesson này đo các xung có độ rộng biết trước theo cách đó, xem qua mode 3, và đóng gói Timer0/1 thành một driver nhỏ có kiểm tra lúc biên dịch.")
      ],
      objectives: [
        L("Measure a pulse width with GATE and the INT0 edge interrupt.", "Đo độ rộng xung bằng GATE và interrupt cạnh của INT0."),
        L("State the resolution and range of the method for both clock selections.", "Nêu độ phân giải và phạm vi của phương pháp cho cả hai lựa chọn clock."),
        L("Explain what mode 3 gives and what it takes from Timer1.", "Giải thích mode 3 mang lại gì và lấy gì của Timer1."),
        L("Write <code>t01.h</code> with reload macros, masked TMOD writes and range checks.", "Viết <code>t01.h</code> với macro reload, lệnh ghi TMOD có mặt nạ và kiểm tra phạm vi.")
      ],
      prereq: { req: ["l14-4", "l13-4"], note: [] },
      scope: [
        { d: "TRM", s: "6.5.1 Mode 0/1, gate", p: "231–232", what: L("Counting enabled when TR = 1 and (GATE = 0 or INTx = 1).", "Cho phép đếm khi TR = 1 và (GATE = 0 hoặc INTx = 1).") },
        { d: "TRM", s: "Mode 3", p: "232", what: L("TL0 uses Timer0 controls; TH0 uses TR1/TF1; Timer1 keeps running without its flag (baud rate use).", "TL0 dùng các bit điều khiển của Timer0; TH0 dùng TR1/TF1; Timer1 vẫn chạy nhưng không có cờ (dùng làm baud rate).") },
        { d: "TRM", s: "Mode 2", p: "232", what: L("\"Only Timer1 can be the baud rate source for UART\" (see M39).", "\"Only Timer1 can be the baud rate source for UART\" (xem M39).") }
      ],
      hwNote: [P("Wire: P0.4 (push-pull) → 1 kΩ → P3.0 (INT0, input-only), as in 13.4.", "Dây: P0.4 (push-pull) → 1 kΩ → P3.0 (INT0, input-only), như 13.4.")],
      extNote: [P("Oscilloscope CH1 on P3.0 to measure the reference width.", "Oscilloscope CH1 trên P3.0 để đo độ rộng tham chiếu.")],
      theory: [
        H("Gated pulse width", "Đo độ rộng xung theo gate"),
        OL([
          L("Timer0 mode 1, GATE = 1, C/T = 0; TH0:TL0 = 0; TR0 = 1.", "Timer0 mode 1, GATE = 1, C/T = 0; TH0:TL0 = 0; TR0 = 1."),
          L("The timer waits while INT0 is low, counts while it is high.", "Timer chờ khi INT0 ở mức thấp, đếm khi nó ở mức cao."),
          L("INT0 in edge mode interrupts on the falling edge; the counter has already stopped, so TH0:TL0 is stable.", "INT0 ở edge mode ngắt ở cạnh xuống; bộ đếm đã dừng, nên TH0:TL0 ổn định."),
          L("The ISR reads TH0:TL0 and clears them for the next pulse.", "ISR đọc TH0:TL0 và xóa chúng cho xung tiếp theo.")
        ]),
        P("Resolution is one timer tick: 41.7 ns at FSYS, 0.5 µs at FSYS/12 (24 MHz; 62.5 ns and 0.75 µs at 16 MHz). The range is 65 535 ticks, 2.73 ms or 32.8 ms (4.1 ms or 49 ms at 16 MHz), more if overflows are counted. The ISR may come late without error, as long as it reads before the next rising edge.",
          "Độ phân giải là một tick timer: 41.7 ns ở FSYS, 0.5 µs ở FSYS/12 (24 MHz; 62.5 ns và 0.75 µs ở 16 MHz). Phạm vi là 65 535 tick, 2.73 ms hoặc 32.8 ms (4.1 ms hoặc 49 ms ở 16 MHz), nhiều hơn nếu đếm số lần tràn. ISR có thể đến muộn mà không gây sai số, miễn là nó đọc trước cạnh lên tiếp theo."),
        H("Mode 3 in one paragraph", "Mode 3 trong một đoạn"),
        P("Timer0 in mode 3 becomes two 8-bit timers: TL0 with all Timer0 controls, and TH0 clocked from the system clock with TR1 and TF1. Timer1 keeps counting in modes 0–2 but has lost its run bit and its flag. That is useful in exactly one case: Timer1 as a UART baud generator, which needs no interrupt, plus two more small timers.",
          "Timer0 ở mode 3 trở thành hai timer 8 bit: TL0 với mọi bit điều khiển của Timer0, và TH0 lấy clock hệ thống với TR1 và TF1. Timer1 vẫn đếm ở mode 0–2 nhưng mất bit chạy và cờ của nó. Điều này hữu ích đúng trong một trường hợp: Timer1 làm bộ tạo baud cho UART, không cần interrupt, cộng thêm hai timer nhỏ."),
        NOTE("warn", L("Document inconsistency M39", "Mâu thuẫn tài liệu M39"), L("The Timer0/1 section says only Timer1 can be the UART baud source (p232); the Timer3 section says Timer3 can be the baud source of both UARTs (p254). The course plans Timer1 for UART0 and verifies the Timer3 option in Ch 17.", "Mục Timer0/1 nói chỉ Timer1 làm được nguồn baud cho UART (p232); mục Timer3 nói Timer3 làm được nguồn baud cho cả hai UART (p254). Khóa học dự kiến dùng Timer1 cho UART0 và kiểm chứng lựa chọn Timer3 ở Ch 17.")),
        H("A small driver", "Một driver nhỏ"),
        UL([
          L("Reload computed by the preprocessor from FSYS and the period, with <code>#error</code> if it does not fit the mode.", "Giá trị reload do preprocessor tính từ FSYS và chu kỳ, với <code>#error</code> nếu nó không vừa mode."),
          L("TMOD and CKCON written with masks for one timer only.", "TMOD và CKCON được ghi bằng mặt nạ cho riêng một timer."),
          L("Start and stop through TR only; reads through the stable-read helper.", "Chạy và dừng chỉ qua TR; đọc qua hàm đọc ổn định."),
          L("Timer1 reserved for the UART from Ch 17: the driver refuses to configure it unless asked explicitly.", "Timer1 được dành cho UART từ Ch 17: driver từ chối cấu hình nó trừ khi được yêu cầu rõ ràng.")
        ])
      ],
      fw: [
        CODE("pseudo", L("Pulse-width meter", "Máy đo độ rộng xung"), L(
          "gpio_mode(P3.0, INPUT)\nTR0 = 0; TMOD = (TMOD AND 0xF0) OR 0x09      // GATE = 1, mode 1\nCKCON.T0M = 1; TH0 = 0; TL0 = 0; TR0 = 1\nIT0 = 1; EX0 = 1; EA = 1                      // INT0 falling edge\n\nISR int0: width = TH0:TL0; TH0 = 0; TL0 = 0; ready = 1\n\nFOR w IN [10 µs, 100 µs, 1 ms, 2.5 ms]         // high pulses on P0.4\n  P0.4 = 1; WAIT w; P0.4 = 0; WAIT 5 ms\n  IF ready THEN ready = 0; trace_msg(0x63, [code(w), HIGH(width), LOW(width)])",
          "gpio_mode(P3.0, INPUT)\nTR0 = 0; TMOD = (TMOD AND 0xF0) OR 0x09      // GATE = 1, mode 1\nCKCON.T0M = 1; TH0 = 0; TL0 = 0; TR0 = 1\nIT0 = 1; EX0 = 1; EA = 1                      // INT0 cạnh xuống\n\nISR int0: width = TH0:TL0; TH0 = 0; TL0 = 0; ready = 1\n\nFOR w IN [10 µs, 100 µs, 1 ms, 2.5 ms]         // xung mức cao trên P0.4\n  P0.4 = 1; WAIT w; P0.4 = 0; WAIT 5 ms\n  IF ready THEN ready = 0; trace_msg(0x63, [code(w), HIGH(width), LOW(width)])")),
        CODE("c", L("C · SDCC: t01.h excerpt", "C · SDCC: trích đoạn t01.h"), L(
          "#ifndef FSYS_HZ\n#error \"define FSYS_HZ (16000000 or 24000000)\"\n#endif\n\n/* ticks for a period in µs at T0M = 1 (FSYS); no casts, so usable in #if */\n#define T01_TICKS_US(us)   ((FSYS_HZ / 1000000UL) * (us))\n#define T01_RELOAD16(us)   (uint16_t)(65536UL - T01_TICKS_US(us))\n\n#define TICK_US  1000                     /* the period this build needs */\n#if T01_TICKS_US(TICK_US) > 65536UL\n#error \"TICK_US does not fit mode 1 at this FSYS\"\n#endif\n\n#define T0_MODE(m)   (TMOD = (TMOD & 0xF0) | (m))\n#define T1_MODE(m)   (TMOD = (TMOD & 0x0F) | ((m) << 4))   /* reserved for UART0 */",
          "#ifndef FSYS_HZ\n#error \"define FSYS_HZ (16000000 or 24000000)\"\n#endif\n\n/* số tick cho chu kỳ tính theo µs ở T0M = 1 (FSYS); không cast nên dùng được trong #if */\n#define T01_TICKS_US(us)   ((FSYS_HZ / 1000000UL) * (us))\n#define T01_RELOAD16(us)   (uint16_t)(65536UL - T01_TICKS_US(us))\n\n#define TICK_US  1000                     /* chu kỳ bản build này cần */\n#if T01_TICKS_US(TICK_US) > 65536UL\n#error \"TICK_US does not fit mode 1 at this FSYS\"\n#endif\n\n#define T0_MODE(m)   (TMOD = (TMOD & 0xF0) | (m))\n#define T1_MODE(m)   (TMOD = (TMOD & 0x0F) | ((m) << 4))   /* dành cho UART0 */"))
      ],
      elec: [P("Same wire and limits as 13.4.", "Cùng dây và giới hạn như 13.4.")],
      meas: [
        TASK({
          title: L("Pulse widths", "Độ rộng xung"), tools: ["osc", "la"],
          setup: L("Pulse-width meter. CH1 on P3.0.", "Máy đo độ rộng xung. CH1 trên P3.0."),
          steps: [
            L("For each w, measure the pulse on the scope and convert the traced count to µs.", "Với mỗi w, đo xung trên oscilloscope và đổi số đếm đã trace ra µs."),
            L("Repeat with T0M = 0 and compare resolution.", "Lặp lại với T0M = 0 và so sánh độ phân giải.")
          ],
          expect: L("Agreement within one tick plus the threshold-crossing difference (tens of ns). 2.5 ms fits at FSYS (max 2.73 ms).", "Khớp trong vòng một tick cộng chênh lệch lúc vượt ngưỡng (vài chục ns). 2.5 ms vừa ở FSYS (tối đa 2.73 ms)."),
          record: L("Scope width, timer width, difference, for both clocks.", "Độ rộng trên oscilloscope, độ rộng từ timer, chênh lệch, cho cả hai clock.")
        }),
        TASK({
          title: L("Driver self-test", "Tự kiểm tra driver"), tools: ["la"],
          setup: L("Build the 14.2 compensated 1 ms tick with <code>t01.h</code> at FSYS_HZ = 16 MHz and 24 MHz.", "Build tick 1 ms có bù của 14.2 với <code>t01.h</code> ở FSYS_HZ = 16 MHz và 24 MHz."),
          steps: [
            L("Measure the tick at both clocks.", "Đo tick ở cả hai clock."),
            L("Set TICK_US to 5000 at 24 MHz and read the compiler output.", "Đặt TICK_US = 5000 ở 24 MHz và đọc output của compiler.")
          ],
          expect: L("1.000 ms at both clocks (within the oscillator error). 5 ms at 24 MHz (120 000 ticks) is rejected by a range check.", "1.000 ms ở cả hai clock (trong phạm vi sai số oscillator). 5 ms ở 24 MHz (120 000 tick) bị kiểm tra phạm vi từ chối."),
          record: L("Tick periods; the compiler message.", "Chu kỳ tick; thông báo của compiler.")
        })
      ],
      fail: [
        UL([
          L("<strong>Reading before the edge.</strong> Without the INT0 interrupt, main may read in the middle of a pulse.", "<strong>Đọc trước cạnh.</strong> Không có interrupt INT0, main có thể đọc giữa chừng một xung."),
          L("<strong>INT0 low at start.</strong> The first width measured includes nothing useful if the pulse began before TR0 = 1: discard it.", "<strong>INT0 ở mức thấp lúc bắt đầu.</strong> Độ rộng đầu tiên đo được không có ích nếu xung bắt đầu trước TR0 = 1: bỏ nó đi.")
        ])
      ],
      ts: [
        [L("Width always 0", "Độ rộng luôn bằng 0"), L("GATE, TR0, the level on P3.0", "GATE, TR0, mức trên P3.0"), L("Pulse inverted or gate never open", "Xung bị đảo hoặc gate không bao giờ mở")],
        [L("Width doubles now and then", "Độ rộng thỉnh thoảng gấp đôi"), L("Is the counter cleared in every ISR?", "Bộ đếm có được xóa trong mọi lần ISR không?"), L("A missed INT0 edge adds two pulses", "Một cạnh INT0 bị lỡ cộng dồn hai xung")]
      ],
      refl: [
        L("Gate mode measures high time only. How would you measure a low pulse?", "Gate mode chỉ đo thời gian mức cao. Bạn sẽ đo xung mức thấp thế nào?"),
        L("Which job will Timer0 do in your final firmware, now that Timer1 is reserved?", "Timer0 sẽ làm việc gì trong firmware cuối cùng của bạn, khi Timer1 đã được dành riêng?")
      ],
      exer: [
        { lvl: "b", v: L("Compute range and resolution of the gated method at 16 MHz for both T0M settings.", "Tính phạm vi và độ phân giải của phương pháp gate ở 16 MHz cho cả hai giá trị T0M.") },
        { lvl: "c", v: L("Extend the meter to 32 bits by counting TF0 overflows in the Timer0 ISR, and measure a 100 ms pulse.", "Mở rộng máy đo lên 32 bit bằng cách đếm số lần tràn TF0 trong ISR Timer0, và đo một xung 100 ms.") },
        { lvl: "x", v: L("Complete <code>t01.h/.c</code> with init, start, stop, read and a self-test that measures its own 1 ms against the Timer1 reference.", "Hoàn thiện <code>t01.h/.c</code> với init, start, stop, read và một self-test đo tick 1 ms của chính nó so với tham chiếu Timer1.") }
      ]
    }
  ]);
})(window.LK);
