/*
 * Chapter 16: Timer3 & system time base (7.5 h)
 * Facts: TRM Rev 1.05 §6.5.3 Timer3 p254–256 (Figure 6.5-8, T3CON C4H page 0,
 * RL3 C5H page 0, RH3 C6H page 0), Table 6.1-1 p39, Table 6.2-1 p184
 * (Timer3 0083H), EIE1/EIP1 p218/p224.
 * Inconsistencies: doc-inconsistencies.md M37, M38, M39.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  var T3_REGS = TBL([L("Register", "Register"), L("Address", "Địa chỉ"), L("Bits", "Bit")], [
    ["T3CON", L("C4H, page 0", "C4H, page 0"), L("SMOD_1.7, SMOD0_1.6 (UART1), BRCK.5 (UART baud clock, Ch 17), TF3.4, TR3.3, T3PS[2:0]", "SMOD_1.7, SMOD0_1.6 (UART1), BRCK.5 (clock baud UART, Ch 17), TF3.4, TR3.3, T3PS[2:0]")],
    ["RL3", L("C5H, page 0", "C5H, page 0"), L("Reload low byte; write only while TR3 = 0", "Byte thấp reload; chỉ ghi khi TR3 = 0")],
    ["RH3", L("C6H, page 0", "C6H, page 0"), L("Reload high byte; write only while TR3 = 0", "Byte cao reload; chỉ ghi khi TR3 = 0")],
    ["EIE1 / EIP1 / EIPH1", L("9CH / FEH p0 / FFH p0", "9CH / FEH p0 / FFH p0"), L("ET3.1 / PT3.1 / PT3H.1", "ET3.1 / PT3.1 / PT3H.1")]
  ], "reg-table");

  var TICK_H = L(
    "/* tick.h: 1 ms system time base on Timer3 (course Ch 16) */\n#define TICK_HZ       1000u\n#define T3_RELOAD     (uint16_t)(65536UL - FSYS_HZ / TICK_HZ)   /* T3PS = 000 */\n\ntypedef uint16_t tick_t;               /* wraps every 65.536 s */\n\nvoid   tick_init(void);                /* Timer3, ET3, level per 16.2 */\ntick_t tick_now(void);                 /* atomic copy (12.5) */\n#define TICK_ELAPSED(since)   ((tick_t)(tick_now() - (since)))\n\n/* rules: intervals < 32 s; compare elapsed time, never absolute ticks;\n   periodic jobs advance their start by the period, not to tick_now() */",
    "/* tick.h: time base hệ thống 1 ms trên Timer3 (khóa học Ch 16) */\n#define TICK_HZ       1000u\n#define T3_RELOAD     (uint16_t)(65536UL - FSYS_HZ / TICK_HZ)   /* T3PS = 000 */\n\ntypedef uint16_t tick_t;               /* quay vòng sau mỗi 65.536 s */\n\nvoid   tick_init(void);                /* Timer3, ET3, mức ưu tiên theo 16.2 */\ntick_t tick_now(void);                 /* bản sao atomic (12.5) */\n#define TICK_ELAPSED(since)   ((tick_t)(tick_now() - (since)))\n\n/* quy tắc: khoảng thời gian < 32 s; so sánh thời gian đã trôi, không so tick tuyệt đối;\n   tác vụ định kỳ tăng mốc bắt đầu thêm một chu kỳ, không đặt bằng tick_now() */");

  K.add("ch16", [
    /* ================================================================ 16.1 */
    {
      id: "l16-1", num: "16.1", h: 2.5,
      title: L("Timer3: a 16-bit auto-reload timer for the tick", "Timer3: timer auto-reload 16 bit cho tick"),
      kw: ["Timer3", "T3CON", "T3PS", "RL3", "RH3", "TF3", "auto-reload", "1 ms tick", "page 0", "M37", "M38"],
      tools: ["la", "osc"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la", "osc"], per: ["t3", "intc", "sfr"], pins: ["P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Timer3 does one thing: count up from a 16-bit reload value, set TF3 at overflow and reload in hardware. Its flag is cleared on ISR entry, and it shares its control register with UART bits. That makes it the simplest candidate for the 1 ms system tick. This lesson builds the tick, measures it, and checks two TRM gaps: a missing prescaler code and a mislabelled register.",
          "Timer3 chỉ làm một việc: đếm lên từ giá trị reload 16 bit, bật TF3 khi tràn và nạp lại bằng phần cứng. Cờ của nó tự xóa khi vào ISR, và nó dùng chung register điều khiển với các bit UART. Điều đó khiến nó là ứng viên đơn giản nhất cho system tick 1 ms. Lesson này xây dựng tick, đo nó, và kiểm tra hai chỗ thiếu sót của TRM: một mã prescaler bị thiếu và một register bị ghi nhầm nhãn.")
      ],
      objectives: [
        L("Configure Timer3 for a 1 ms interrupt at 24 MHz (and 16 MHz).", "Cấu hình Timer3 cho interrupt 1 ms ở 24 MHz (và 16 MHz)."),
        L("Write T3CON without disturbing the UART bits, on the right page.", "Ghi T3CON mà không làm thay đổi các bit UART, ở đúng page."),
        L("Measure the tick period and its jitter.", "Đo chu kỳ tick và jitter của nó."),
        L("Test the missing T3PS code 101 (M37).", "Kiểm tra mã T3PS 101 bị thiếu (M37).")
      ],
      prereq: { req: ["l15-1", "l07-3"], note: [] },
      scope: [
        { d: "TRM", s: "6.5.3 Timer3, Figure 6.5-8", p: "254", what: L("16-bit auto-reload up-counter; prescaler 1/1 to 1/128; TF3 auto-cleared in the ISR; also a UART baud source.", "Bộ đếm lên auto-reload 16 bit; prescaler 1/1 tới 1/128; TF3 tự xóa trong ISR; còn là nguồn baud cho UART.") },
        { d: "TRM", s: "T3CON, RL3, RH3", p: "254–256", what: L("Bits, page 0, reload written only while TR3 = 0.", "Các bit, page 0, reload chỉ ghi khi TR3 = 0.") }
      ],
      hwNote: [P("P0.4 is toggled in the Timer3 ISR.", "P0.4 được toggle trong ISR Timer3.")],
      extNote: [P("Oscilloscope frequency counter on P0.4; logic analyzer for 60 s captures.", "Bộ đếm tần số của oscilloscope trên P0.4; logic analyzer cho các capture 60 s.")],
      theory: [
        T3_REGS,
        TBL(["T3PS", L("Divider (TRM)", "Hệ số chia (TRM)"), L("Overflow from reload 0 at 24 MHz", "Tràn từ reload 0 ở 24 MHz")], [
          ["000", "1/1", "2.731 ms"], ["001", "1/2", "5.461 ms"], ["010", "1/4", "10.92 ms"], ["011", "1/8", "21.85 ms"],
          ["100", "1/16", "43.69 ms"], ["101", L("missing (1/32 expected)", "thiếu (dự kiến 1/32)"), L("87.38 ms if 1/32", "87.38 ms nếu là 1/32")], ["110", "1/64", "174.8 ms"], ["111", "1/128", "349.5 ms"]
        ], "reg-table"),
        NOTE("warn", L("Document inconsistency M37, M38", "Mâu thuẫn tài liệu M37, M38"), L("The T3PS list skips code 101 although the block diagram says 1/1 to 1/128 in eight steps. The course expects 1/32 and measures it. The RH3 register box is labelled RL3; the address C6H and the description identify it as RH3.", "Danh sách T3PS bỏ qua mã 101 dù sơ đồ khối ghi 1/1 tới 1/128 với tám bước. Khóa học dự kiến là 1/32 và đo để kiểm chứng. Hộp register RH3 bị ghi nhãn RL3; địa chỉ C6H và phần mô tả cho thấy đó là RH3.")),
        H("The 1 ms tick", "Tick 1 ms"),
        P("At T3PS = 000, ticks per ms = FSYS / 1000: 24 000 at 24 MHz (reload A240H); 16 000 at 16 MHz (C180H). The reload happens in hardware at the overflow, so the period is exact up to the oscillator error, and the ISR latency only moves each interrupt by a few clocks, never accumulates.",
          "Với T3PS = 000, số tick mỗi ms = FSYS / 1000: 24 000 ở 24 MHz (reload A240H); 16 000 ở 16 MHz (C180H). Việc reload diễn ra bằng phần cứng ngay lúc tràn, nên chu kỳ chính xác tới mức sai số oscillator, và latency ISR chỉ làm lệch mỗi interrupt vài clock, không bao giờ cộng dồn."),
        H("T3CON is shared", "T3CON dùng chung"),
        P("Bits 7–5 of T3CON belong to the UARTs. A Timer3 driver must change only TR3 and T3PS, with a mask, and only on page 0: at C4H on page 1 sits a PWM register. T3CON is not bit-addressable, so <code>TR3 = 1</code> is <code>T3CON |= 0x08</code>.",
          "Bit 7–5 của T3CON thuộc về các UART. Driver Timer3 chỉ được đổi TR3 và T3PS, bằng mặt nạ, và chỉ ở page 0: tại C4H trên page 1 là một register PWM. T3CON không bit-addressable, nên <code>TR3 = 1</code> là <code>T3CON |= 0x08</code>.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE tick_init()\n  ASSERT SFRS == 0                              // T3CON, RL3, RH3 are page 0\n  T3CON = T3CON AND NOT 0x08                    // TR3 = 0 before touching the reload\n  T3CON = (T3CON AND NOT 0x07) OR 0x00          // T3PS = 000, UART bits unchanged\n  RH3 = HIGH(T3_RELOAD); RL3 = LOW(T3_RELOAD)\n  EIE1 = EIE1 OR 0x02                           // ET3\n  T3CON = T3CON OR 0x08                         // TR3 = 1\nEND\n\nVOLATILE tick_ms = 0\nISR t3 (vector 0083H)                           // TF3 cleared by hardware\n  tick_ms = tick_ms + 1\n  P0.4 latch = NOT P0.4",
          "PROCEDURE tick_init()\n  ASSERT SFRS == 0                              // T3CON, RL3, RH3 ở page 0\n  T3CON = T3CON AND NOT 0x08                    // TR3 = 0 trước khi đụng tới reload\n  T3CON = (T3CON AND NOT 0x07) OR 0x00          // T3PS = 000, giữ nguyên bit UART\n  RH3 = HIGH(T3_RELOAD); RL3 = LOW(T3_RELOAD)\n  EIE1 = EIE1 OR 0x02                           // ET3\n  T3CON = T3CON OR 0x08                         // TR3 = 1\nEND\n\nVOLATILE tick_ms = 0\nISR t3 (vector 0083H)                           // phần cứng xóa TF3\n  tick_ms = tick_ms + 1\n  latch P0.4 = NOT P0.4")),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0xC4) T3CON;   __sfr __at (0xC5) RL3;   __sfr __at (0xC6) RH3;   /* page 0 */\n__sfr __at (0x9C) EIE1;\n\nvolatile uint16_t tick_ms;\n\nvoid t3_isr(void) __interrupt(16)       /* 0083H */\n{\n    tick_ms++;\n    P0_4 = !P0_4;\n}",
          "__sfr __at (0xC4) T3CON;   __sfr __at (0xC5) RL3;   __sfr __at (0xC6) RH3;   /* page 0 */\n__sfr __at (0x9C) EIE1;\n\nvolatile uint16_t tick_ms;\n\nvoid t3_isr(void) __interrupt(16)       /* 0083H */\n{\n    tick_ms++;\n    P0_4 = !P0_4;\n}"))
      ],
      elec: [P("No wiring.", "Không đấu nối.")],
      meas: [
        TASK({
          title: L("Tick period and jitter", "Chu kỳ tick và jitter"), tools: ["osc", "la"],
          setup: L("<code>tick_init()</code> at 24 MHz, then 16 MHz. Main runs the long-instruction loop of 12.3 (variant B).", "<code>tick_init()</code> ở 24 MHz, rồi 16 MHz. Main chạy vòng lệnh dài của 12.3 (biến thể B)."),
          steps: [
            L("Measure the P0.4 frequency (expected 500 Hz).", "Đo tần số P0.4 (dự kiến 500 Hz)."),
            L("Capture 60 s and compute the spread of edge intervals.", "Capture 60 s và tính độ dao động của các khoảng giữa cạnh."),
            L("Compute the drift after 60 000 ticks against the analyzer time.", "Tính độ trôi sau 60 000 tick so với thời gian của logic analyzer.")
          ],
          expect: L("500 Hz × (1 + FSYS error). Spread of a few clocks. Drift equals the FSYS error of Ch 06; no accumulation from latency.", "500 Hz × (1 + sai số FSYS). Độ dao động vài clock. Độ trôi bằng sai số FSYS ở Ch 06; không cộng dồn do latency."),
          record: L("Frequency, spread, drift in ppm at both clocks.", "Tần số, độ dao động, độ trôi theo ppm ở cả hai clock.")
        }),
        TASK({
          title: L("M37 and the reload rule", "M37 và quy tắc reload"), tools: ["osc"],
          setup: L("Reload 0000H, T3PS = 100, 101, 110 in turn. Then write RH3 while TR3 = 1.", "Reload 0000H, lần lượt T3PS = 100, 101, 110. Rồi ghi RH3 khi TR3 = 1."),
          steps: [L("Measure the P0.4 half-period for each code.", "Đo nửa chu kỳ P0.4 cho mỗi mã."), L("Observe periods after the running write.", "Quan sát các chu kỳ sau lệnh ghi khi đang chạy.")],
          expect: L("43.7 ms, 87.4 ms (if 101 = 1/32), 174.8 ms. The running write gives irregular periods for a while: \"unpredictable\" as the TRM warns.", "43.7 ms, 87.4 ms (nếu 101 = 1/32), 174.8 ms. Lệnh ghi khi đang chạy cho chu kỳ bất thường một lúc: \"unpredictable\" như TRM cảnh báo."),
          record: L("Half-periods; result for M37.", "Các nửa chu kỳ; kết quả cho M37.")
        })
      ],
      fail: [
        UL([
          L("<strong><code>T3CON = 0x08</code>.</strong> Starts Timer3 and clears the UART bits that Ch 17 relies on.", "<strong><code>T3CON = 0x08</code>.</strong> Chạy Timer3 và xóa các bit UART mà Ch 17 dựa vào."),
          L("<strong>Changing the period on the fly.</strong> Stop, write RH3/RL3, start: the period in progress is lost or doubled once.", "<strong>Đổi chu kỳ khi đang chạy.</strong> Dừng, ghi RH3/RL3, chạy lại: chu kỳ đang dở bị mất hoặc bị gấp đôi một lần.")
        ])
      ],
      ts: [
        [L("No tick", "Không có tick"), L("SFRS at init; ET3 in EIE1; TR3", "SFRS lúc init; ET3 trong EIE1; TR3"), L("Page 1 write or missing enable", "Ghi ở page 1 hoặc thiếu enable")],
        [L("Tick 16× slow", "Tick chậm 16 lần"), L("T3PS read-back", "Đọc lại T3PS"), L("Prescaler not cleared", "Prescaler chưa được xóa")]
      ],
      refl: [
        L("Why is a hardware-reload timer the right choice for a tick that must not drift?", "Vì sao timer reload bằng phần cứng là lựa chọn đúng cho tick không được trôi?"),
        L("What will happen to the tick when Ch 17 starts to use BRCK?", "Chuyện gì sẽ xảy ra với tick khi Ch 17 bắt đầu dùng BRCK?")
      ],
      exer: [
        { lvl: "b", v: L("Compute reload values for 100 µs, 1 ms and 10 ms ticks at 24 and 16 MHz, with the smallest prescaler.", "Tính giá trị reload cho tick 100 µs, 1 ms và 10 ms ở 24 và 16 MHz, với prescaler nhỏ nhất.") },
        { lvl: "c", v: L("Add a 1 s heartbeat on LED3 driven from <code>tick_ms</code> in main.", "Thêm nhịp tim 1 s trên LED3 điều khiển bởi <code>tick_ms</code> trong main.") },
        { lvl: "x", v: L("Calibrate the tick against the analyzer: adjust the reload by ±1 per 42 ppm of measured error (62.5 ppm at 16 MHz) and report the residual.", "Hiệu chỉnh tick theo logic analyzer: chỉnh reload ±1 cho mỗi 42 ppm (62.5 ppm ở 16 MHz) sai số đo được và báo sai số còn lại.") }
      ]
    },

    /* ================================================================ 16.2 */
    {
      id: "l16-2", num: "16.2", h: 2.5,
      title: L("Which timer owns which job", "Timer nào đảm nhận việc nào"),
      kw: ["timer allocation", "system tick", "UART baud timer", "capture time base", "priority plan", "jitter", "drift", "resource budget"],
      tools: ["la"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la"], per: ["t3", "t01", "t2", "intc"], pins: ["P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("The MS51 has four general timers plus WKT and WDT, and the rest of the course will want more jobs than that: a tick, UART baud rates, capture, PWM timing, timeouts, wake-ups. Choosing who owns what now prevents two drivers from fighting over one timer later. This lesson writes the course allocation and priority plan, then measures the tick jitter that the plan produces when other interrupts are busy.",
          "MS51 có bốn timer đa dụng cộng WKT và WDT, và phần còn lại của khóa học sẽ cần nhiều việc hơn thế: tick, baud rate UART, capture, định thời PWM, timeout, wake-up. Quyết định ai sở hữu cái gì ngay bây giờ giúp tránh hai driver tranh nhau một timer về sau. Lesson này viết bản phân bổ timer và kế hoạch ưu tiên của khóa học, rồi đo jitter của tick mà kế hoạch đó tạo ra khi các interrupt khác đang bận.")
      ],
      objectives: [
        L("Justify an owner for every timer from the capabilities and pins of Part IV.", "Lập luận chọn chủ cho mọi timer dựa trên khả năng và chân của Part IV."),
        L("Assign interrupt priorities to tick, capture, pin and UART sources.", "Gán mức ưu tiên interrupt cho các nguồn tick, capture, pin và UART."),
        L("Distinguish drift from jitter and measure both for the tick.", "Phân biệt độ trôi với jitter và đo cả hai cho tick."),
        L("Record the decisions where later chapters will find them.", "Ghi lại các quyết định ở nơi các chương sau sẽ tìm thấy.")
      ],
      prereq: { req: ["l16-1", "l12-4", "l15-5", "l14-5"], note: [] },
      scope: [
        { d: "TRM", s: "6.5 Timers", p: "231–256", what: L("Capabilities: Timer0/1 toggle, counter, gate, mode 2 baud; Timer2 capture/compare; Timer3 auto-reload, baud source.", "Khả năng: Timer0/1 toggle, counter, gate, baud ở mode 2; Timer2 capture/compare; Timer3 auto-reload, nguồn baud.") },
        { d: "TRM", s: "Mode 2 / Timer3", p: "232 / 254", what: L("UART baud source statements (M39).", "Các phát biểu về nguồn baud UART (M39).") }
      ],
      hwNote: [P("P0.4: tick ISR; P0.5: a deliberately long low-priority ISR (Timer0).", "P0.4: ISR tick; P0.5: một ISR mức thấp cố tình kéo dài (Timer0).")],
      extNote: [P("Logic analyzer, 60 s captures.", "Logic analyzer, capture 60 s.")],
      theory: [
        H("Course allocation", "Phân bổ của khóa học"),
        TBL([L("Timer", "Timer"), L("Owner from now on", "Chủ sở hữu từ đây"), L("Why", "Vì sao"), L("Can be lent for", "Có thể cho mượn để")], [
          ["Timer0", L("Free: measurement jobs (toggle, counter, gate)", "Trống: các việc đo (toggle, counter, gate)"), L("T0 pin P0.5 is clean; Timer0 has the most modes", "Chân T0 P0.5 sạch; Timer0 có nhiều mode nhất"), L("Lessons, PWM experiments", "Các lesson, thí nghiệm PWM")],
          ["Timer1", L("UART0 baud (Ch 17)", "Baud UART0 (Ch 17)"), L("Mode 2 auto-reload is the classic baud source (p232)", "Mode 2 auto-reload là nguồn baud kinh điển (p232)"), L("Nothing once UART0 runs", "Không cho mượn khi UART0 đã chạy")],
          ["Timer2", L("Capture time base", "Time base cho capture"), L("Only timer with capture; free-running counter shared by 3 channels", "Timer duy nhất có capture; bộ đếm chạy tự do dùng chung cho 3 kênh"), L("Compare one-shots if capture is idle", "One-shot bằng compare khi capture rảnh")],
          ["Timer3", L("System tick 1 ms", "System tick 1 ms"), L("Hardware reload, auto-cleared flag, no pin", "Reload phần cứng, cờ tự xóa, không dùng chân"), L("UART baud if Ch 17 needs it (UART1 sits on the ICP pins): then the tick moves to Timer2 compare", "Baud UART nếu Ch 17 cần (UART1 nằm trên chân ICP): khi đó tick chuyển sang Timer2 compare")],
          ["WKT", L("Periodic wake-up from Power-down", "Wake-up định kỳ từ Power-down"), L("Runs on LIRC in Power-down", "Chạy bằng LIRC trong Power-down"), "—"],
          ["WDT", L("Watchdog", "Watchdog"), L("Reset on hang", "Reset khi treo"), "—"]
        ], "reg-table"),
        NOTE("warn", L("Document inconsistency M39", "Mâu thuẫn tài liệu M39"), L("The Timer3 row depends on whether Timer3 can really clock both UARTs (p254) or only Timer1 can (p232). Ch 17 verifies it; if Timer3 is needed for a UART, the tick moves to Timer2 compare mode (15.2) and capture loses its free-running base.", "Dòng Timer3 phụ thuộc vào việc Timer3 có thật sự cấp clock cho cả hai UART được không (p254) hay chỉ Timer1 làm được (p232). Ch 17 sẽ kiểm chứng; nếu cần Timer3 cho UART, tick chuyển sang Timer2 compare mode (15.2) và capture mất time base chạy tự do.")),
        H("Priority plan", "Kế hoạch ưu tiên"),
        TBL([L("Level", "Mức"), L("Sources", "Nguồn"), L("Reason", "Lý do")], [
          ["3", L("UART receive (Ch 17)", "UART receive (Ch 17)"), L("A byte is lost if not read before the next one", "Mất byte nếu không đọc trước byte tiếp theo")],
          ["2", L("Tick (Timer3)", "Tick (Timer3)"), L("Short ISR; bounded jitter for every time-based job", "ISR ngắn; jitter có giới hạn cho mọi việc dựa trên thời gian")],
          ["1", L("Capture + Timer2 overflow (same level, 15.5)", "Capture + tràn Timer2 (cùng mức, 15.5)"), L("Timestamps are latched in hardware; only the read must be timely", "Dấu thời gian được chốt bằng phần cứng; chỉ việc đọc cần kịp thời")],
          ["0", L("Pin interrupt, others", "Pin interrupt, các nguồn khác"), L("Buttons are slow; design C (13.3) does the work in main", "Nút nhấn chậm; thiết kế C (13.3) làm phần việc trong main")]
        ], "reg-table"),
        H("Drift and jitter", "Độ trôi và jitter"),
        UL([
          L("<strong>Drift</strong>: the average tick period differs from 1 ms. Cause: oscillator, wrong reload, late software reload. It accumulates: 1000 ppm is 3.6 s per hour.", "<strong>Độ trôi</strong>: chu kỳ tick trung bình khác 1 ms. Nguyên nhân: oscillator, reload sai, reload phần mềm đến muộn. Nó cộng dồn: 1000 ppm là 3.6 s mỗi giờ."),
          L("<strong>Jitter</strong>: individual ticks arrive early or late around the average. Cause: latency, higher or equal ISRs, critical sections. It does not accumulate with a hardware reload, but it limits how precise a single short interval can be.", "<strong>Jitter</strong>: từng tick đến sớm hoặc muộn quanh giá trị trung bình. Nguyên nhân: latency, ISR cùng mức hoặc cao hơn, critical section. Với reload phần cứng, nó không cộng dồn, nhưng giới hạn độ chính xác của một khoảng thời gian ngắn đơn lẻ.")
        ])
      ],
      fw: [
        CODE("pseudo", L("Jitter under load", "Jitter khi có tải"), L(
          "tick_init()                                  // Timer3, 1 ms, P0.4 toggle\nTimer0 mode 2, 128 µs; ISR: P0.5 = 1; WAIT 80 µs; P0.5 = 0      // a bad, long ISR\nCASE build OF\n  A: tick level 0, Timer0 level 0             // equal: tick waits up to 80 µs\n  B: tick level 2, Timer0 level 0             // course plan: tick preempts\n  C: tick level 2, main uses 50 µs critical sections every 300 µs\nEA = 1",
          "tick_init()                                  // Timer3, 1 ms, P0.4 toggle\nTimer0 mode 2, 128 µs; ISR: P0.5 = 1; WAIT 80 µs; P0.5 = 0      // một ISR tồi, dài\nCASE build OF\n  A: tick mức 0, Timer0 mức 0                 // ngang nhau: tick chờ tới 80 µs\n  B: tick mức 2, Timer0 mức 0                 // kế hoạch khóa học: tick chen ngang\n  C: tick mức 2, main dùng critical section 50 µs mỗi 300 µs\nEA = 1")),
        CODE("c", L("C · SDCC: tick at level 2", "C · SDCC: tick ở mức 2"), L(
          "__sfr __at (0xFE) EIP1;   __sfr __at (0xFF) EIPH1;   /* page 0 */\n\n/* level 2 = PT3H : PT3 = 1 : 0 */\nEIPH1 |= 0x02;\nEIP1  &= (uint8_t)~0x02;",
          "__sfr __at (0xFE) EIP1;   __sfr __at (0xFF) EIPH1;   /* page 0 */\n\n/* mức 2 = PT3H : PT3 = 1 : 0 */\nEIPH1 |= 0x02;\nEIP1  &= (uint8_t)~0x02;"))
      ],
      elec: [P("No wiring.", "Không đấu nối.")],
      meas: [
        TASK({
          title: L("Jitter A, B, C", "Jitter A, B, C"), tools: ["la"],
          setup: L("Three builds. Capture 10 s at 4 MS/s; export P0.4 edges.", "Ba bản build. Capture 10 s ở 4 MS/s; xuất các cạnh P0.4."),
          steps: [
            L("Compute the min/max interval of the tick in each build.", "Tính khoảng nhỏ nhất/lớn nhất của tick ở mỗi bản build."),
            L("Count ticks in 10 s in each build.", "Đếm số tick trong 10 s ở mỗi bản build.")
          ],
          expect: L("A: intervals from about 920 to 1080 µs. B: within a few µs of 1000. C: up to about 50 µs off. All builds: 10 000 ticks in 10 s within the FSYS error: jitter never becomes drift.", "A: khoảng từ khoảng 920 tới 1080 µs. B: lệch 1000 chỉ vài µs. C: lệch tới khoảng 50 µs. Mọi bản build: 10 000 tick trong 10 s trong phạm vi sai số FSYS: jitter không bao giờ trở thành độ trôi."),
          record: L("Interval range and tick count per build.", "Phạm vi khoảng thời gian và số tick cho mỗi bản build.")
        })
      ],
      fail: [
        UL([
          L("<strong>Two drivers, one timer.</strong> A PWM experiment that borrows Timer3 silently stops the tick: check the allocation table before using a timer.", "<strong>Hai driver, một timer.</strong> Thí nghiệm PWM mượn Timer3 sẽ âm thầm làm dừng tick: kiểm tra bảng phân bổ trước khi dùng một timer."),
          L("<strong>Everything at level 3.</strong> If every source is highest, priority means nothing and the natural order decides.", "<strong>Mọi thứ ở mức 3.</strong> Nếu nguồn nào cũng cao nhất, ưu tiên không còn ý nghĩa và thứ tự tự nhiên quyết định.")
        ])
      ],
      ts: [
        [L("Tick jitter of tens of µs", "Jitter tick vài chục µs"), L("Priority of the tick; longest ISR and critical section", "Mức ưu tiên của tick; ISR và critical section dài nhất"), L("Tick not above the long ISR", "Tick không ở trên ISR dài")],
        [L("Fewer ticks than expected", "Ít tick hơn dự kiến"), L("Is something stopping TR3 or rewriting T3CON?", "Có gì đang dừng TR3 hoặc ghi lại T3CON không?"), L("Allocation conflict", "Xung đột phân bổ")]
      ],
      refl: [
        L("Which decision in the allocation table are you least sure of, and what would change it?", "Quyết định nào trong bảng phân bổ bạn ít chắc chắn nhất, và điều gì sẽ thay đổi nó?"),
        L("What is the worst-case tick jitter of your current firmware, and which code sets it?", "Jitter tick trường hợp xấu nhất của firmware hiện tại của bạn là bao nhiêu, và đoạn code nào quyết định nó?")
      ],
      exer: [
        { lvl: "b", v: L("Write the allocation and priority plan as a comment block at the top of <code>main.c</code>.", "Viết bản phân bổ và kế hoạch ưu tiên thành một khối chú thích ở đầu <code>main.c</code>.") },
        { lvl: "c", v: L("Plan the Timer2-compare fallback tick: reload, priority and what capture loses.", "Lên kế hoạch tick dự phòng bằng Timer2 compare: reload, ưu tiên và capture mất gì.") },
        { lvl: "x", v: L("Add a run-time guard: the tick ISR checks that T3CON and RH3/RL3 still hold the expected values and reports a change on the trace.", "Thêm kiểm tra lúc chạy: ISR tick kiểm tra T3CON và RH3/RL3 vẫn giữ giá trị mong đợi và báo thay đổi lên trace.") }
      ]
    },

    /* ================================================================ 16.3 */
    {
      id: "l16-3", num: "16.3", h: 2.5,
      title: L("Non-blocking delays and a tick-driven main loop", "Delay không chặn và vòng main điều khiển bằng tick"),
      kw: ["non-blocking delay", "elapsed time", "wrap-around", "unsigned arithmetic", "software timer", "super-loop", "cooperative scheduling", "tick.h"],
      tools: ["la"], hw: ["mcu", "clean", "sw4", "led3", "c5", "c6"], ext: ["la"], per: ["t3", "pinint", "gpio", "intc"], pins: ["P1.2", "P1.5", "P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Every <code>delay()</code> so far has stopped the whole program. With a tick, a task can instead ask \"has enough time passed?\" and return at once if not. This lesson replaces the busy waits of Parts III and IV by tick-based checks, builds a small super-loop with three tasks (LED, button, heartbeat), and measures that none of them disturbs the others.",
          "Mọi <code>delay()</code> tới giờ đều dừng cả chương trình. Có tick rồi, một tác vụ có thể hỏi \"đã đủ thời gian chưa?\" và trả về ngay nếu chưa. Lesson này thay các busy wait của Part III và IV bằng các phép kiểm tra dựa trên tick, xây dựng một super-loop nhỏ với ba tác vụ (LED, nút nhấn, nhịp tim), và đo để thấy không tác vụ nào làm ảnh hưởng tác vụ khác.")
      ],
      objectives: [
        L("Read the tick atomically and compute elapsed time correctly across the wrap.", "Đọc tick một cách atomic và tính thời gian đã trôi đúng qua lần quay vòng."),
        L("Write periodic tasks that do not drift and do not burst after a delay.", "Viết các tác vụ định kỳ không bị trôi và không chạy dồn sau một lần trễ."),
        L("Move the 10.4 debounce sampling onto the tick.", "Chuyển việc lấy mẫu debounce của 10.4 sang tick."),
        L("Measure loop time and task timing with markers.", "Đo thời gian vòng lặp và định thời của tác vụ bằng marker.")
      ],
      prereq: { req: ["l16-2", "l13-3", "l12-5"], note: [] },
      scope: [
        { d: "TRM", s: "6.5.3 Timer3", p: "254", what: L("The tick source of 16.1.", "Nguồn tick của 16.1.") },
        { d: "SDCC", s: "SDCC manual: integer promotion", p: "", what: L("Cast the difference back to <code>uint16_t</code>; otherwise int promotion can break the wrap.", "Ép kiểu hiệu số về <code>uint16_t</code>; nếu không, việc nâng kiểu lên int có thể làm hỏng lần quay vòng.") }
      ],
      hwNote: [P("LED3 blinks from the LED task; SW4 through design C (13.3), now sampled from the tick.", "LED3 nhấp nháy từ tác vụ LED; SW4 qua thiết kế C (13.3), giờ được lấy mẫu từ tick.")],
      extNote: [P("Logic analyzer: P0.5 toggles once per loop pass; P0.4 shows the tick; P1.5 the LED.", "Logic analyzer: P0.5 toggle một lần mỗi vòng lặp; P0.4 thể hiện tick; P1.5 là LED.")],
      theory: [
        H("Elapsed time, not deadlines", "Thời gian đã trôi, không phải hạn chót"),
        P("With a 16-bit tick that wraps every 65.536 s, <code>tick_now() &gt;= deadline</code> fails at the wrap. <code>(uint16_t)(tick_now() − start) &gt;= period</code> is correct for any start, as long as the interval is below half the wrap (32 s). The cast matters: without it, C promotes both operands to <code>int</code> and the subtraction can be negative.",
          "Với tick 16 bit quay vòng sau mỗi 65.536 s, <code>tick_now() &gt;= deadline</code> sai ở lúc quay vòng. <code>(uint16_t)(tick_now() − start) &gt;= period</code> đúng với mọi mốc bắt đầu, miễn là khoảng thời gian dưới một nửa chu kỳ quay vòng (32 s). Phép ép kiểu là quan trọng: không có nó, C nâng cả hai toán hạng lên <code>int</code> và hiệu số có thể âm."),
        H("Periodic tasks", "Tác vụ định kỳ"),
        TBL([L("Update after running", "Cập nhật sau khi chạy"), L("Effect", "Hệ quả")], [
          [L("<code>start = tick_now()</code>", "<code>start = tick_now()</code>"), L("Drifts: every lateness is added to the period", "Bị trôi: mọi lần trễ đều cộng vào chu kỳ")],
          [L("<code>start += period</code>", "<code>start += period</code>"), L("No drift; after a long stall, the task runs several times in a row to catch up", "Không trôi; sau một lần treo lâu, tác vụ chạy liên tiếp vài lần để bắt kịp")],
          [L("<code>start += period</code>, and if still behind: <code>start = tick_now()</code>", "<code>start += period</code>, và nếu vẫn còn chậm: <code>start = tick_now()</code>"), L("No drift in normal operation, no burst after a stall: the course default", "Không trôi khi hoạt động bình thường, không chạy dồn sau khi treo: mặc định của khóa học")]
        ], "reg-table"),
        H("The super-loop", "Super-loop"),
        P("Each task is a function that checks its own time and returns quickly. The loop calls them in turn, forever. The worst-case loop time is the sum of the longest pass of each task; any task that blocks breaks the timing of all others. That is why trace output, the slowest thing in the program, gets its own task and sends at most one message per pass.",
          "Mỗi tác vụ là một hàm tự kiểm tra thời gian của nó và trả về nhanh. Vòng lặp gọi lần lượt chúng, mãi mãi. Thời gian vòng lặp trường hợp xấu nhất là tổng lần chạy dài nhất của mỗi tác vụ; bất kỳ tác vụ nào chặn sẽ làm hỏng định thời của mọi tác vụ khác. Vì vậy output trace, thứ chậm nhất trong chương trình, có tác vụ riêng và gửi tối đa một thông điệp mỗi vòng.")
      ],
      fw: [
        CODE("c", "tick.h", TICK_H),
        CODE("pseudo", L("Three tasks", "Ba tác vụ"), L(
          "PROCEDURE every(VAR start, period)          // TRUE once per period, no drift, no burst\n  IF TICK_ELAPSED(start) < period THEN RETURN FALSE\n  start = start + period\n  IF TICK_ELAPSED(start) >= period THEN start = tick_now()\n  RETURN TRUE\n\ntask_led:    IF every(t_led, 500)  THEN P1.5 latch = NOT P1.5\ntask_button: IF every(t_btn, 1)    THEN ev = button_sm(debounce_sample(NOT P1.2))   // 10.4 + 10.5\n             IF ev != NONE THEN queue_trace(0x80, [ev])\ntask_trace:  IF queue not empty AND every(t_tr, 20) THEN send one message\n\nENTRY main\n  boot sequence; tick_init(); EA = 1\n  LOOP: P0.5 latch = NOT P0.5; task_led(); task_button(); task_trace()",
          "PROCEDURE every(VAR start, period)          // TRUE một lần mỗi chu kỳ, không trôi, không chạy dồn\n  IF TICK_ELAPSED(start) < period THEN RETURN FALSE\n  start = start + period\n  IF TICK_ELAPSED(start) >= period THEN start = tick_now()\n  RETURN TRUE\n\ntask_led:    IF every(t_led, 500)  THEN latch P1.5 = NOT P1.5\ntask_button: IF every(t_btn, 1)    THEN ev = button_sm(debounce_sample(NOT P1.2))   // 10.4 + 10.5\n             IF ev != NONE THEN queue_trace(0x80, [ev])\ntask_trace:  IF queue không rỗng AND every(t_tr, 20) THEN gửi một thông điệp\n\nENTRY main\n  trình tự boot; tick_init(); EA = 1\n  LOOP: latch P0.5 = NOT P0.5; task_led(); task_button(); task_trace()")),
        CODE("c", L("C · SDCC: tick_now", "C · SDCC: tick_now"), L(
          "tick_t tick_now(void)\n{\n    tick_t t;\n    CRITICAL_BEGIN();          /* 16-bit shared value: 12.5 */\n    t = tick_ms;\n    CRITICAL_END();\n    return t;\n}",
          "tick_t tick_now(void)\n{\n    tick_t t;\n    CRITICAL_BEGIN();          /* giá trị dùng chung 16 bit: 12.5 */\n    t = tick_ms;\n    CRITICAL_END();\n    return t;\n}"))
      ],
      elec: [P("No wiring beyond the KIT.", "Không đấu nối gì ngoài KIT.")],
      meas: [
        TASK({
          title: L("Loop time and task timing", "Thời gian vòng lặp và định thời tác vụ"), tools: ["la"],
          setup: L("Program above. Capture 30 s; press SW4 short and long a few times.", "Chương trình ở trên. Capture 30 s; nhấn SW4 ngắn và dài vài lần."),
          steps: [
            L("Measure the P0.5 half-periods: typical and longest loop pass.", "Đo nửa chu kỳ P0.5: lần chạy vòng lặp điển hình và dài nhất."),
            L("Measure the LED half-period over 30 s.", "Đo nửa chu kỳ LED trong 30 s."),
            L("Check that every press gives one SHORT or LONG event in the trace.", "Kiểm tra mỗi lần nhấn cho một sự kiện SHORT hoặc LONG trong trace.")
          ],
          expect: L("Typical pass of a few µs; longest pass about one trace message. LED half-period 500 ms with no drift. Events correct while the LED keeps blinking.", "Lần chạy điển hình vài µs; lần dài nhất khoảng một thông điệp trace. Nửa chu kỳ LED 500 ms không trôi. Sự kiện đúng trong khi LED vẫn nhấp nháy."),
          record: L("Loop times; LED period; event counts.", "Thời gian vòng lặp; chu kỳ LED; số sự kiện.")
        }),
        TASK({
          title: L("Drift and burst policies", "Chính sách trôi và chạy dồn"), tools: ["la"],
          setup: L("Insert a 300 ms busy stall every 5 s into task_trace. Build with each of the three update policies.", "Chèn một lần treo busy 300 ms mỗi 5 s vào task_trace. Build với từng chính sách cập nhật trong ba chính sách."),
          steps: [L("Look at the LED edges after each stall.", "Xem các cạnh LED sau mỗi lần treo.")],
          expect: L("<code>start = tick_now()</code>: LED phase shifts and drifts. <code>start += period</code>: a fast double toggle after long stalls. Course policy: one late toggle, then the original phase.", "<code>start = tick_now()</code>: pha LED lệch và trôi. <code>start += period</code>: toggle kép nhanh sau các lần treo dài. Chính sách của khóa học: một lần toggle muộn, rồi trở lại pha ban đầu."),
          record: L("LED edge times around a stall for each policy.", "Thời điểm cạnh LED quanh một lần treo cho mỗi chính sách.")
        })
      ],
      fail: [
        UL([
          L("<strong>Comparing absolute ticks.</strong> Works for 65 s after reset, then fails once and recovers: a classic field bug.", "<strong>So sánh tick tuyệt đối.</strong> Chạy được 65 s sau reset, rồi sai một lần và tự phục hồi: một bug kinh điển ngoài thực tế."),
          L("<strong>One blocking task.</strong> A leftover <code>delay(100)</code> in any task makes the button miss presses.", "<strong>Một tác vụ chặn.</strong> Một <code>delay(100)</code> còn sót trong bất kỳ tác vụ nào làm nút nhấn bỏ lỡ các lần nhấn."),
          L("<strong>Reading <code>tick_ms</code> directly.</strong> The torn read of 12.5 returns, now at every low-byte wrap of the tick.", "<strong>Đọc trực tiếp <code>tick_ms</code>.</strong> Lỗi đọc xé của 12.5 quay lại, giờ ở mỗi lần byte thấp của tick quay vòng.")
        ])
      ],
      ts: [
        [L("LED period drifts", "Chu kỳ LED bị trôi"), L("Update policy in <code>every()</code>", "Chính sách cập nhật trong <code>every()</code>"), L("<code>start = tick_now()</code>", "<code>start = tick_now()</code>")],
        [L("Glitch once every 65 s", "Lỗi một lần mỗi 65 s"), L("Comparisons with tick values", "Các phép so sánh với giá trị tick"), L("Absolute compare or missing cast", "So sánh tuyệt đối hoặc thiếu ép kiểu")],
        [L("Button misses presses", "Nút nhấn bỏ lỡ lần nhấn"), L("Longest loop pass on P0.5", "Lần chạy vòng lặp dài nhất trên P0.5"), L("A task blocks", "Có tác vụ đang chặn")]
      ],
      refl: [
        L("Which busy waits remain in your firmware, and which of them must stay (for example µs delays in a protocol)?", "Những busy wait nào còn lại trong firmware của bạn, và cái nào phải giữ lại (ví dụ delay µs trong một giao thức)?"),
        L("Part IV is complete: which of its building blocks will every later chapter use?", "Part IV đã hoàn thành: những khối nào của nó sẽ được mọi chương sau sử dụng?")
      ],
      exer: [
        { lvl: "b", v: L("Show by hand that <code>(uint16_t)(0x0005 − 0xFFF0)</code> = 21.", "Chứng minh bằng tay rằng <code>(uint16_t)(0x0005 − 0xFFF0)</code> = 21.") },
        { lvl: "c", v: L("Add a software timer API: <code>swt_start(&amp;t, ms)</code>, <code>swt_expired(&amp;t)</code>, and use it for the LONG-press threshold.", "Thêm API software timer: <code>swt_start(&amp;t, ms)</code>, <code>swt_expired(&amp;t)</code>, và dùng nó cho ngưỡng nhấn LONG.") },
        { lvl: "x", v: L("Combine 13.5 and this lesson: sleep in Idle between ticks and measure how much of the time the CPU is actually awake.", "Kết hợp 13.5 với lesson này: ngủ ở Idle giữa các tick và đo xem CPU thực sự thức trong bao nhiêu phần thời gian.") }
      ]
    }
  ]);
})(window.LK);
