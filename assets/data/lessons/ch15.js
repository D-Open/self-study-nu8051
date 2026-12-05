/*
 * Chapter 15: Timer2 & input capture (15 h)
 * Facts: TRM Rev 1.05 §6.5.2 Timer2 and Input Capture p239–253 (Figures
 * 6.5-5…7, T2CON C8H, T2MOD C9H, RCMP2L/H CAH/CBH, TL2 CCH, TH2 CDH,
 * CAPCON0–2 92H–94H, CAPCON3 F1H, CAPCON4 F2H, C0L–C2H), Table 6.1-1 p39,
 * Table 6.2-1 p184 (Timer2 002BH, capture 0063H).
 * Inconsistencies: doc-inconsistencies.md M33, M34, M35, M36.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  var T2_REGS = TBL([L("Register", "Register"), L("Address", "Địa chỉ"), L("Bits", "Bit")], [
    ["T2CON", L("C8H, all pages, bit-addressable", "C8H, mọi page, bit-addressable"), L("TF2.7 (software clear), TR2.2, CM/RL2.0 (0 auto-reload, 1 compare)", "TF2.7 (phần mềm xóa), TR2.2, CM/RL2.0 (0 auto-reload, 1 compare)")],
    ["T2MOD", L("C9H, all pages", "C9H, mọi page"), L("LDEN.7, T2DIV[6:4], CAPCR.3, CMPCR.2, LDTS[1:0]", "LDEN.7, T2DIV[6:4], CAPCR.3, CMPCR.2, LDTS[1:0]")],
    ["RCMP2L / RCMP2H", L("CAH / CBH, all pages", "CAH / CBH, mọi page"), L("Reload value or compare value", "Giá trị reload hoặc giá trị compare")],
    ["TL2 / TH2", L("CCH / CDH, page 0 (M36)", "CCH / CDH, page 0 (M36)"), L("Counter; stop with TR2 = 0 before access", "Bộ đếm; dừng bằng TR2 = 0 trước khi truy cập")]
  ], "reg-table");

  var T2DIV = TBL(["T2DIV", L("Divider", "Hệ số chia"), L("Tick at 24 MHz", "Tick ở 24 MHz"), L("Wrap (65536 ticks)", "Quay vòng (65536 tick)")], [
    ["000", "1/1", "41.7 ns", "2.731 ms"], ["001", "1/4", "167 ns", "10.92 ms"], ["010", "1/16", "0.667 µs", "43.69 ms"], ["011", "1/32", "1.333 µs", "87.38 ms"],
    ["100", "1/64", "2.667 µs", "174.8 ms"], ["101", "1/128", "5.333 µs", "349.5 ms"], ["110", "1/256", "10.67 µs", "699.1 ms"], ["111", "1/512", "21.33 µs", "1.398 s"]
  ], "reg-table");

  var CAP_REGS = TBL([L("Register", "Register"), L("Address", "Địa chỉ"), L("Bits", "Bit")], [
    ["CAPCON0", L("92H, all pages", "92H, mọi page"), L("CAPEN2.6 CAPEN1.5 CAPEN0.4; CAPF2.2 CAPF1.1 CAPF0.0 (software clear)", "CAPEN2.6 CAPEN1.5 CAPEN0.4; CAPF2.2 CAPF1.1 CAPF0.0 (phần mềm xóa)")],
    ["CAPCON1", L("93H, all pages", "93H, mọi page"), L("CAP2LS[5:4], CAP1LS[3:2], CAP0LS[1:0]: 00 falling, 01 rising, 10 either", "CAP2LS[5:4], CAP1LS[3:2], CAP0LS[1:0]: 00 cạnh xuống, 01 cạnh lên, 10 cả hai")],
    ["CAPCON2", L("94H, all pages", "94H, mọi page"), L("ENF2.6 ENF1.5 ENF0.4: noise filter, rejects glitches under 4 FSYS clocks", "ENF2.6 ENF1.5 ENF0.4: bộ lọc nhiễu, loại xung nhiễu dưới 4 clock FSYS")],
    ["CAPCON3", L("F1H, all pages", "F1H, mọi page"), L("CAP1[7:4], CAP0[3:0]: pin select of channels 1 and 0", "CAP1[7:4], CAP0[3:0]: chọn chân cho kênh 1 và 0")],
    ["CAPCON4", L("F2H, all pages", "F2H, mọi page"), L("CAP2[3:0]: pin select of channel 2", "CAP2[3:0]: chọn chân cho kênh 2")],
    ["C0L/C0H, C1L/C1H, C2L/C2H", L("E4/E5, E6/E7, ED/EE (SFR map, M35)", "E4/E5, E6/E7, ED/EE (SFR map, M35)"), L("Captured TH2:TL2", "Giá trị TH2:TL2 đã capture")]
  ], "reg-table");

  var PINSEL = TBL([L("Code", "Mã"), L("Pin (CAPCON3/4 tables)", "Chân (bảng CAPCON3/4)"), L("Pin (Figures 6.5-5…7)", "Chân (Figure 6.5-5…7)"), L("KIT", "KIT")], [
    ["0000", "P1.2 / IC0", L("unlabelled", "không nhãn"), L("SW4", "SW4")],
    ["0001", "P1.1 / IC1", "P1.2 / IC0", "CLO (Ch 06)"],
    ["0010", "P1.0 / IC2", "P1.1 / IC1", L("clean", "sạch")],
    ["0011", "P0.0 / IC3", "P1.0 / IC2", L("marker", "marker")],
    ["0100", "P0.4 / IC3", "P0.0 / IC3", L("clean", "sạch")],
    ["0101", "P0.1 / IC4", "P0.4 / IC3", L("trace TCLK", "trace TCLK")],
    ["0110", "P0.3 / IC5", "P0.3 / IC5", L("trace TDAT", "trace TDAT")],
    ["0111", "P0.5 / IC6", "P0.5 / IC6", L("T0 toggle (14.3)", "T0 toggle (14.3)")],
    ["1000", "P1.5 / IC7", "P1.5 / IC7", "LED3"],
    [L("others", "khác"), "P1.2 / IC0", "—", ""]
  ], "reg-table");

  K.add("ch15", [
    /* ================================================================ 15.1 */
    {
      id: "l15-1", num: "15.1", h: 3,
      title: L("Timer2: prescaler and auto-reload", "Timer2: prescaler và auto-reload"),
      kw: ["Timer2", "T2CON", "T2MOD", "T2DIV", "prescaler", "auto-reload", "LDEN", "LDTS", "RCMP2", "TF2", "software clear", "TH2 page 0"],
      tools: ["la", "osc"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la", "osc"], per: ["t2", "intc", "sfr"], pins: ["P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Timer2 is a 16-bit up-counter with its own prescaler (1/1 to 1/512) and a 16-bit reload/compare register pair. In auto-reload mode the hardware reloads it at overflow, so a periodic interrupt has no software error, unlike the 16-bit Timer0 of 14.2. Its flag TF2 is not cleared by hardware. This lesson builds a 1 ms periodic interrupt, checks the prescaler table, and shows what a forgotten TF2 clear does.",
          "Timer2 là bộ đếm lên 16 bit có prescaler riêng (1/1 tới 1/512) và một cặp register reload/compare 16 bit. Ở auto-reload mode, phần cứng nạp lại nó lúc tràn, nên interrupt định kỳ không có sai số phần mềm, khác với Timer0 16 bit ở 14.2. Cờ TF2 của nó không được phần cứng xóa. Lesson này tạo một interrupt định kỳ 1 ms, kiểm tra bảng prescaler, và cho thấy hậu quả khi quên xóa TF2.")
      ],
      objectives: [
        L("Configure Timer2 auto-reload for a given period with the right prescaler.", "Cấu hình Timer2 auto-reload cho một chu kỳ cho trước với prescaler phù hợp."),
        L("Verify the period at several T2DIV settings.", "Kiểm chứng chu kỳ ở một số giá trị T2DIV."),
        L("Clear TF2 correctly and observe the ISR storm when it is not cleared.", "Xóa TF2 đúng cách và quan sát bão ISR khi không xóa."),
        L("Confirm the page of TL2 and TH2 (M36).", "Xác nhận page của TL2 và TH2 (M36).")
      ],
      prereq: { req: ["l14-2", "l12-5"], note: [] },
      scope: [
        { d: "TRM", s: "6.5.2 Timer2, Figure 6.5-6", p: "239–240", what: L("Auto-reload: RCMP2 to TH2:TL2 when LDEN = 1 and the LDTS event occurs.", "Auto-reload: RCMP2 nạp vào TH2:TL2 khi LDEN = 1 và sự kiện LDTS xảy ra.") },
        { d: "TRM", s: "T2CON, T2MOD", p: "242–244", what: L("TF2 not cleared by hardware; T2DIV table.", "TF2 không được phần cứng xóa; bảng T2DIV.") },
        { d: "TRM", s: "RCMP2L/H, TL2, TH2", p: "245–246", what: L("Addresses, stop before access.", "Địa chỉ, dừng trước khi truy cập.") }
      ],
      hwNote: [P("P0.4 is toggled in the Timer2 ISR.", "P0.4 được toggle trong ISR Timer2.")],
      extNote: [P("Oscilloscope frequency counter on P0.4.", "Bộ đếm tần số của oscilloscope trên P0.4.")],
      theory: [
        T2_REGS,
        NOTE("warn", L("Document inconsistency M36", "Mâu thuẫn tài liệu M36"), L("The TL2 page says \"CCH, all pages\", the TH2 page says \"CDH, Page 0\", and the SFR map puts PWM4L and PWM5L at CCH and CDH on page 1. The course treats both TL2 and TH2 as page 0 and checks TL2 below.", "Trang TL2 ghi \"CCH, all pages\", trang TH2 ghi \"CDH, Page 0\", và SFR map đặt PWM4L và PWM5L ở CCH và CDH trên page 1. Khóa học coi cả TL2 và TH2 là page 0 và kiểm tra TL2 bên dưới.")),
        T2DIV,
        H("Period", "Chu kỳ"),
        P("With LDEN = 1 and LDTS = 00, an overflow from FFFFH sets TF2 and reloads RCMP2H:RCMP2L. Period = (65536 − RCMP2) × div / FSYS. For 1 ms at 24 MHz, div = 1 gives 24 000 ticks, RCMP2 = A240H; div = 4 gives 6000 ticks, RCMP2 = E890H (16 MHz: C180H and F060H). Choose the smallest divider whose range covers the period: it gives the finest resolution.",
          "Với LDEN = 1 và LDTS = 00, lần tràn từ FFFFH bật TF2 và nạp lại RCMP2H:RCMP2L. Chu kỳ = (65536 − RCMP2) × div / FSYS. Cho 1 ms ở 24 MHz, div = 1 cho 24 000 tick, RCMP2 = A240H; div = 4 cho 6000 tick, RCMP2 = E890H (16 MHz: C180H và F060H). Chọn hệ số chia nhỏ nhất mà phạm vi vẫn bao được chu kỳ: nó cho độ phân giải mịn nhất."),
        P("The first period after TR2 = 1 starts from whatever TH2:TL2 holds. Load TH2:TL2 with the reload value too before starting, or the first interrupt comes early or late.",
          "Chu kỳ đầu tiên sau TR2 = 1 bắt đầu từ giá trị TH2:TL2 đang có. Nạp cả TH2:TL2 bằng giá trị reload trước khi chạy, nếu không interrupt đầu tiên sẽ đến sớm hoặc muộn.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE t2_periodic(div_code, reload)\n  TR2 = 0; ET2 = 0\n  T2CON.CM_RL2 = 0                                  // auto-reload mode\n  T2MOD = 0x80 OR (div_code << 4)                   // LDEN = 1, LDTS = 00, no auto-clear\n  RCMP2H = HIGH(reload); RCMP2L = LOW(reload)\n  SFRS = 0; TH2 = HIGH(reload); TL2 = LOW(reload)   // page 0 (M36)\n  TF2 = 0; ET2 = 1; TR2 = 1\nEND\n\nISR t2 (vector 002BH)\n  TF2 = 0                                           // not cleared by hardware\n  P0.4 latch = NOT P0.4",
          "PROCEDURE t2_periodic(div_code, reload)\n  TR2 = 0; ET2 = 0\n  T2CON.CM_RL2 = 0                                  // auto-reload mode\n  T2MOD = 0x80 OR (div_code << 4)                   // LDEN = 1, LDTS = 00, không auto-clear\n  RCMP2H = HIGH(reload); RCMP2L = LOW(reload)\n  SFRS = 0; TH2 = HIGH(reload); TL2 = LOW(reload)   // page 0 (M36)\n  TF2 = 0; ET2 = 1; TR2 = 1\nEND\n\nISR t2 (vector 002BH)\n  TF2 = 0                                           // phần cứng không xóa\n  latch P0.4 = NOT P0.4")),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0xC9) T2MOD;   __sfr __at (0xCA) RCMP2L;  __sfr __at (0xCB) RCMP2H;\n__sfr __at (0xCC) TL2;     __sfr __at (0xCD) TH2;       /* page 0 */\n__sbit __at (0xCF) TF2;    __sbit __at (0xCA) TR2;    __sbit __at (0xC8) CM_RL2;\n\nvoid t2_isr(void) __interrupt(5)     /* 002BH */\n{\n    TF2 = 0;\n    P0_4 = !P0_4;\n}",
          "__sfr __at (0xC9) T2MOD;   __sfr __at (0xCA) RCMP2L;  __sfr __at (0xCB) RCMP2H;\n__sfr __at (0xCC) TL2;     __sfr __at (0xCD) TH2;       /* page 0 */\n__sbit __at (0xCF) TF2;    __sbit __at (0xCA) TR2;    __sbit __at (0xC8) CM_RL2;\n\nvoid t2_isr(void) __interrupt(5)     /* 002BH */\n{\n    TF2 = 0;\n    P0_4 = !P0_4;\n}")),
        P("Note the two meanings of 0xCA: as an <code>__sfr</code> it is RCMP2L, as an <code>__sbit</code> it is T2CON.2 (TR2). Bit addresses and byte addresses are different spaces (lesson 05.1).", "Chú ý hai nghĩa của 0xCA: là <code>__sfr</code> thì đó là RCMP2L, là <code>__sbit</code> thì đó là T2CON.2 (TR2). Địa chỉ bit và địa chỉ byte là hai không gian khác nhau (lesson 05.1).")
      ],
      elec: [P("No wiring.", "Không đấu nối.")],
      meas: [
        TASK({
          title: L("Periods and dividers", "Chu kỳ và hệ số chia"), tools: ["osc"],
          setup: L("<code>t2_periodic</code> with (div 1, A240H), (div 4, E890H), (div 128, reload for 100 ms).", "<code>t2_periodic</code> với (div 1, A240H), (div 4, E890H), (div 128, reload cho 100 ms)."),
          steps: [
            L("Compute the 100 ms reload for div 128 first (div 512 gives 4687.5 ticks at 24 MHz: not exact).", "Tính giá trị reload 100 ms cho div 128 trước (div 512 cho 4687.5 tick ở 24 MHz: không chẵn)."),
            L("Measure each P0.4 half-period.", "Đo nửa chu kỳ P0.4 của mỗi cấu hình.")
          ],
          expect: L("1 ms, 1 ms, 100 ms, each within the oscillator error, with no drift from interrupt latency.", "1 ms, 1 ms, 100 ms, mỗi giá trị nằm trong sai số oscillator, không trôi do interrupt latency."),
          record: L("Reload values and measured half-periods.", "Giá trị reload và nửa chu kỳ đo được.")
        }),
        TASK({
          title: L("TF2 storm and TL2 page", "Bão TF2 và page của TL2"), tools: ["la"],
          setup: L("Build A: ISR without <code>TF2 = 0</code>. Build B: correct ISR, main writes TL2 with SFRS = 1 and traces TL2 on both pages.", "Build A: ISR không có <code>TF2 = 0</code>. Build B: ISR đúng, main ghi TL2 khi SFRS = 1 và trace TL2 ở cả hai page."),
          steps: [L("A: observe P0.4 and P0.0 (main loop toggle). B: read the trace.", "A: quan sát P0.4 và P0.0 (toggle của vòng main). B: đọc trace.")],
          expect: L("A: P0.4 toggles as fast as the ISR can run; P0.0 almost never moves. B: the page-1 write does not reach TL2 if TL2 is page 0 only.", "A: P0.4 toggle nhanh nhất mà ISR chạy được; P0.0 hầu như không đổi. B: lệnh ghi ở page 1 không tới TL2 nếu TL2 chỉ có ở page 0."),
          record: L("ISR rate in A; TL2 values in B; result for M36.", "Tần suất ISR ở A; giá trị TL2 ở B; kết quả cho M36.")
        })
      ],
      fail: [
        UL([
          L("<strong>Forgetting TF2.</strong> The most common Timer2 bug: the system looks dead.", "<strong>Quên TF2.</strong> Bug Timer2 phổ biến nhất: hệ thống trông như chết."),
          L("<strong>LDEN = 0 by accident.</strong> Without LDEN the counter wraps from 0000H: period 65 536 ticks regardless of RCMP2.", "<strong>Vô tình để LDEN = 0.</strong> Không có LDEN, bộ đếm quay vòng từ 0000H: chu kỳ 65 536 tick bất kể RCMP2.")
        ])
      ],
      ts: [
        [L("Period always 2.731 ms × div", "Chu kỳ luôn bằng 2.731 ms × div"), L("T2MOD.LDEN", "T2MOD.LDEN"), L("Reload disabled", "Reload bị tắt")],
        [L("First period wrong, rest fine", "Chu kỳ đầu sai, các chu kỳ sau đúng"), L("TH2:TL2 before TR2 = 1", "TH2:TL2 trước TR2 = 1"), L("Counter not preloaded", "Bộ đếm chưa được nạp trước")]
      ],
      refl: [
        L("Timer2 or Timer0 for a 1 ms tick? List one reason for each.", "Timer2 hay Timer0 cho tick 1 ms? Nêu một lý do cho mỗi lựa chọn."),
        L("Why does a hardware reload remove the drift of 14.2 but not the oscillator error?", "Vì sao reload phần cứng loại bỏ được độ trôi ở 14.2 nhưng không loại bỏ được sai số oscillator?")
      ],
      exer: [
        { lvl: "b", v: L("Compute divider and reload for 250 µs, 20 ms and 1 s at 16 MHz.", "Tính hệ số chia và giá trị reload cho 250 µs, 20 ms và 1 s ở 16 MHz.") },
        { lvl: "c", v: L("Change RCMP2 while the timer runs and show from which period the change takes effect.", "Đổi RCMP2 khi timer đang chạy và cho thấy thay đổi có tác dụng từ chu kỳ nào.") },
        { lvl: "x", v: L("Measure the 10 s drift of Timer2 against the compensated Timer0 of 14.2 and explain the result.", "Đo độ trôi 10 s của Timer2 so với Timer0 có bù ở 14.2 và giải thích kết quả.") }
      ]
    },

    /* ================================================================ 15.2 */
    {
      id: "l15-2", num: "15.2", h: 3,
      title: L("Compare mode", "Compare mode"),
      kw: ["compare mode", "CM/RL2", "CMPCR", "match", "off-by-one", "period", "phase"],
      tools: ["la", "osc"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la", "osc"], per: ["t2", "intc"], pins: ["P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("In compare mode RCMP2 is no longer a reload value but a target: TF2 is set when TH2:TL2 equals it. With CMPCR = 1 the counter clears to 0000H at the match, giving a period set by the compare value instead of by 65536 minus it. The TRM does not say whether the period is N or N + 1 ticks. This lesson measures it, then uses compare mode to place an event at a fixed delay after a start.",
          "Ở compare mode, RCMP2 không còn là giá trị reload mà là mục tiêu: TF2 được bật khi TH2:TL2 bằng nó. Với CMPCR = 1, bộ đếm xóa về 0000H khi khớp, cho chu kỳ do giá trị compare quyết định thay vì 65536 trừ đi giá trị đó. TRM không nói chu kỳ là N hay N + 1 tick. Lesson này đo điều đó, rồi dùng compare mode để đặt một sự kiện ở độ trễ cố định sau một lần khởi động.")
      ],
      objectives: [
        L("Configure compare mode with and without auto-clear.", "Cấu hình compare mode có và không có auto-clear."),
        L("Measure whether the period is N or N + 1 ticks.", "Đo xem chu kỳ là N hay N + 1 tick."),
        L("Generate a one-shot delay with compare mode.", "Tạo độ trễ một lần (one-shot) bằng compare mode."),
        L("Choose between auto-reload and compare mode for a task.", "Chọn giữa auto-reload và compare mode cho một tác vụ.")
      ],
      prereq: { req: ["l15-1"], note: [] },
      scope: [
        { d: "TRM", s: "Compare Mode, Figure 6.5-7", p: "241–242", what: L("TF2 at TH2:TL2 = RCMP2; CMPCR clears the counter at the match.", "TF2 khi TH2:TL2 = RCMP2; CMPCR xóa bộ đếm khi khớp.") },
        { d: "TRM", s: "T2MOD CMPCR", p: "244", what: L("Valid only in compare mode.", "Chỉ có hiệu lực ở compare mode.") }
      ],
      hwNote: [P("P0.4 toggles in the ISR; P0.5 marks the start of a one-shot.", "P0.4 toggle trong ISR; P0.5 đánh dấu lúc bắt đầu one-shot.")],
      extNote: [P("Oscilloscope for the periods; logic analyzer for the one-shot delay.", "Oscilloscope cho các chu kỳ; logic analyzer cho độ trễ one-shot.")],
      theory: [
        H("Two counting patterns", "Hai kiểu đếm"),
        TBL([L("Mode", "Mode"), L("Counter runs", "Bộ đếm chạy"), L("Period", "Chu kỳ")], [
          [L("Auto-reload (15.1)", "Auto-reload (15.1)"), "RCMP2 → FFFFH, reload", "65536 − RCMP2"],
          [L("Compare, CMPCR = 1", "Compare, CMPCR = 1"), L("0000H → RCMP2, clear", "0000H → RCMP2, xóa"), L("RCMP2 or RCMP2 + 1: measure", "RCMP2 hoặc RCMP2 + 1: cần đo")],
          [L("Compare, CMPCR = 0", "Compare, CMPCR = 0"), L("0000H → FFFFH, match on the way", "0000H → FFFFH, khớp trên đường đi"), L("65536 (match once per wrap)", "65536 (khớp một lần mỗi vòng)")]
        ], "reg-table"),
        P("To find the off-by-one, use a large divider so that one tick is easy to see: with div 512 at 24 MHz a tick is 21.33 µs (32 µs at 16 MHz). RCMP2 = 9 gives either 192 µs (N) or 213.3 µs (N + 1) per period.",
          "Để tìm sai lệch một tick, dùng hệ số chia lớn để dễ thấy một tick: với div 512 ở 24 MHz, một tick là 21.33 µs (32 µs ở 16 MHz). RCMP2 = 9 cho mỗi chu kỳ hoặc 192 µs (N) hoặc 213.3 µs (N + 1)."),
        H("One-shot delay", "Độ trễ one-shot"),
        P("Without auto-clear: stop, set TH2:TL2 = 0, set RCMP2 = delay, start. TF2 fires exactly once at the delay, then again only after a full wrap; the ISR stops the timer. The delay is now set by hardware from the TR2 = 1 instruction, not by the latency of the next interrupt.",
          "Không có auto-clear: dừng, đặt TH2:TL2 = 0, đặt RCMP2 = độ trễ, chạy. TF2 kích hoạt đúng một lần tại độ trễ đó, rồi chỉ lặp lại sau một vòng đầy đủ; ISR dừng timer. Độ trễ giờ được phần cứng đặt từ lệnh TR2 = 1, không phụ thuộc latency của interrupt tiếp theo.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "// part 1: period with CMPCR\nTR2 = 0; T2CON.CM_RL2 = 1                    // compare mode\nT2MOD = (7 << 4) OR 0x04                     // div 512, CMPCR = 1, LDEN = 0\nRCMP2 = 9; TH2 = 0; TL2 = 0; TF2 = 0; ET2 = 1; TR2 = 1\nISR t2: TF2 = 0; P0.4 latch = NOT P0.4\n\n// part 2: one-shot\nPROCEDURE oneshot(ticks)                      // div 16: 0.667 µs per tick\n  TR2 = 0; T2MOD = (2 << 4)                   // CMPCR = 0\n  TH2 = 0; TL2 = 0; RCMP2 = ticks; TF2 = 0\n  P0.5 = 1; TR2 = 1                           // start marker, then start\nISR t2: TF2 = 0; TR2 = 0; P0.5 = 0           // end marker",
          "// phần 1: chu kỳ với CMPCR\nTR2 = 0; T2CON.CM_RL2 = 1                    // compare mode\nT2MOD = (7 << 4) OR 0x04                     // div 512, CMPCR = 1, LDEN = 0\nRCMP2 = 9; TH2 = 0; TL2 = 0; TF2 = 0; ET2 = 1; TR2 = 1\nISR t2: TF2 = 0; latch P0.4 = NOT P0.4\n\n// phần 2: one-shot\nPROCEDURE oneshot(ticks)                      // div 16: 0.667 µs mỗi tick\n  TR2 = 0; T2MOD = (2 << 4)                   // CMPCR = 0\n  TH2 = 0; TL2 = 0; RCMP2 = ticks; TF2 = 0\n  P0.5 = 1; TR2 = 1                           // marker bắt đầu, rồi chạy\nISR t2: TF2 = 0; TR2 = 0; P0.5 = 0           // marker kết thúc"))
      ],
      elec: [P("No wiring.", "Không đấu nối.")],
      meas: [
        TASK({
          title: L("N or N + 1", "N hay N + 1"), tools: ["osc"],
          setup: L("Part 1 with RCMP2 = 9, then 99.", "Phần 1 với RCMP2 = 9, rồi 99."),
          steps: [L("Measure the P0.4 half-period; divide by 21.33 µs.", "Đo nửa chu kỳ P0.4; chia cho 21.33 µs.")],
          expect: L("Either 9 and 99 ticks or 10 and 100 ticks. Record which; the course uses your result from now on.", "Hoặc 9 và 99 tick, hoặc 10 và 100 tick. Ghi lại kết quả nào; khóa học dùng kết quả của bạn từ đây."),
          record: L("Half-periods; ticks; the rule (N or N + 1).", "Nửa chu kỳ; số tick; quy tắc (N hay N + 1).")
        }),
        TASK({
          title: L("One-shot accuracy", "Độ chính xác one-shot"), tools: ["la"],
          setup: L("Part 2 with 15, 150 and 7500 ticks (10 µs, 100 µs, 5 ms), repeated 100 times each with random main-loop load.", "Phần 2 với 15, 150 và 7500 tick (10 µs, 100 µs, 5 ms), mỗi giá trị lặp lại 100 lần với tải ngẫu nhiên trên vòng main."),
          steps: [L("Measure the P0.5 pulse width spread.", "Đo độ dao động độ rộng xung P0.5.")],
          expect: L("Width = ticks × 0.667 µs plus a constant (the ISR latency), with a spread of only the latency jitter (12.3).", "Độ rộng = số tick × 0.667 µs cộng một hằng số (latency của ISR), với độ dao động chỉ bằng jitter của latency (12.3)."),
          record: L("Mean and spread per delay.", "Trung bình và độ dao động cho mỗi độ trễ.")
        })
      ],
      fail: [
        UL([
          L("<strong>CMPCR in auto-reload mode.</strong> It has no effect there (T2MOD p244).", "<strong>CMPCR ở auto-reload mode.</strong> Nó không có tác dụng ở đó (T2MOD p244)."),
          L("<strong>RCMP2 = 0 with CMPCR.</strong> The match is immediate and continuous: an ISR storm.", "<strong>RCMP2 = 0 với CMPCR.</strong> Khớp ngay lập tức và liên tục: bão ISR.")
        ])
      ],
      ts: [
        [L("Period 65536 ticks", "Chu kỳ 65536 tick"), L("CMPCR, CM/RL2", "CMPCR, CM/RL2"), L("Auto-clear not active", "Auto-clear không hoạt động")],
        [L("One-shot fires again after seconds", "One-shot kích hoạt lại sau vài giây"), L("TR2 in the ISR", "TR2 trong ISR"), L("Timer not stopped: next match after a wrap", "Timer không được dừng: khớp lần sau khi quay vòng")]
      ],
      refl: [
        L("When does compare mode simplify the arithmetic compared with auto-reload?", "Khi nào compare mode làm phép tính đơn giản hơn so với auto-reload?"),
        L("Why is the one-shot start marker set before TR2 = 1 and not after?", "Vì sao marker bắt đầu one-shot được đặt trước TR2 = 1 mà không phải sau?")
      ],
      exer: [
        { lvl: "b", v: L("Express the 1 ms tick of 15.1 in compare mode using your N/N + 1 result.", "Biểu diễn tick 1 ms của 15.1 ở compare mode dùng kết quả N/N + 1 của bạn.") },
        { lvl: "c", v: L("Make the one-shot retriggerable: each SW4 press restarts a 500 ms delay that turns LED3 off.", "Làm one-shot có thể kích hoạt lại: mỗi lần nhấn SW4 khởi động lại độ trễ 500 ms tắt LED3.") },
        { lvl: "x", v: L("Without CMPCR, schedule several events at different counter values by updating RCMP2 in each ISR.", "Không dùng CMPCR, lên lịch nhiều sự kiện ở các giá trị bộ đếm khác nhau bằng cách cập nhật RCMP2 trong mỗi ISR.") }
      ]
    },

    /* ================================================================ 15.3 */
    {
      id: "l15-3", num: "15.3", h: 3,
      title: L("Input capture: period and pulse width", "Input capture: chu kỳ và độ rộng xung"),
      kw: ["input capture", "CAPCON0", "CAPCON1", "CAPCON3", "CAPF", "C0L", "C0H", "edge select", "pin select", "period", "pulse width", "M34"],
      tools: ["la", "osc"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la", "osc", "wire"], per: ["t2", "intc", "t01", "gpio"], pins: ["P0.5", "P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Input capture copies the free-running Timer2 count into a capture register at the instant a selected edge arrives, in hardware. The ISR may come later; the timestamp is already exact. There are three channels, each able to watch one of nine pins. This lesson captures the jitter-free T0 toggle output of 14.3, computes its period and pulse width, and settles the pin-select code conflict M34.",
          "Input capture chép giá trị Timer2 đang chạy tự do vào một register capture ngay lúc một cạnh được chọn xuất hiện, bằng phần cứng. ISR có thể đến muộn hơn; dấu thời gian đã chính xác sẵn. Có ba kênh, mỗi kênh có thể theo dõi một trong chín chân. Lesson này capture toggle output không jitter của T0 ở 14.3, tính chu kỳ và độ rộng xung của nó, và giải quyết mâu thuẫn mã chọn chân M34."),
        FIG("capture", null, L("One capture channel: pin mux, noise filter, edge detector, capture registers fed by Timer2 (TRM Figure 6.5-5 p240, codes from CAPCON3/4).", "Một kênh capture: mux chân, bộ lọc nhiễu, bộ phát hiện cạnh, register capture lấy từ Timer2 (TRM Figure 6.5-5 p240, mã theo CAPCON3/4)."))
      ],
      objectives: [
        L("Configure a capture channel: pin, edge, filter, enable, interrupt.", "Cấu hình một kênh capture: chân, cạnh, bộ lọc, enable, interrupt."),
        L("Compute period and pulse width from timestamps with unsigned 16-bit arithmetic.", "Tính chu kỳ và độ rộng xung từ dấu thời gian bằng phép tính 16 bit không dấu."),
        L("Resolve M34 by selecting code 0100 and finding which pin it captures.", "Giải quyết M34 bằng cách chọn mã 0100 và tìm xem nó capture chân nào."),
        L("Compare capture results with the scope and the timer arithmetic of 14.3.", "So sánh kết quả capture với oscilloscope và phép tính timer ở 14.3.")
      ],
      prereq: { req: ["l15-1", "l14-3"], note: [] },
      scope: [
        { d: "TRM", s: "Input Capture Module", p: "241", what: L("Three channels, own filter and edge detector, shared Timer2; CAPFn set by hardware, cleared by software; one vector.", "Ba kênh, mỗi kênh có bộ lọc và bộ phát hiện cạnh riêng, dùng chung Timer2; CAPFn do phần cứng bật, phần mềm xóa; một vector.") },
        { d: "TRM", s: "CAPCON0–4, CnL/CnH", p: "247–253", what: L("Bits, pin-select codes.", "Các bit, mã chọn chân.") },
        { d: "TRM", s: "Table 6.1-1 SFR map", p: "39", what: L("C0L E4H, C0H E5H, C1L E6H, C1H E7H, C2L EDH, C2H EEH.", "C0L E4H, C0H E5H, C1L E6H, C1H E7H, C2L EDH, C2H EEH.") }
      ],
      hwNote: [P("T0 toggle output on P0.5 (14.3) as the signal. Wire P0.5 → 1 kΩ → P0.4 for the M34 test; P0.4 input-only.", "Toggle output của T0 trên P0.5 (14.3) làm tín hiệu. Dây P0.5 → 1 kΩ → P0.4 cho phép thử M34; P0.4 ở input-only.")],
      extNote: [P("Oscilloscope frequency counter on P0.5 as the reference.", "Bộ đếm tần số của oscilloscope trên P0.5 làm tham chiếu.")],
      theory: [
        CAP_REGS,
        H("Pin select codes", "Mã chọn chân"),
        PINSEL,
        NOTE("warn", L("Document inconsistency M34, M35", "Mâu thuẫn tài liệu M34, M35"), L("The block diagrams number the pin mux one code higher than the CAPCON3/4 tables for the first five pins (P0.0 is 0011 in the table, 0100 in the figure; P0.4 is 0100 in the table, 0101 in the figure). The course follows the tables and tests code 0100 below. Separately, the CnH register box lists E4H for C0H; the SFR map gives E5H, which the course uses.",
          "Sơ đồ khối đánh số mux chân cao hơn bảng CAPCON3/4 một mã cho năm chân đầu (P0.0 là 0011 trong bảng, 0100 trong hình; P0.4 là 0100 trong bảng, 0101 trong hình). Khóa học theo bảng và kiểm tra mã 0100 bên dưới. Ngoài ra, hộp register CnH ghi E4H cho C0H; SFR map ghi E5H, và khóa học dùng giá trị này.")),
        H("Timestamps", "Dấu thời gian"),
        P("With Timer2 free-running (auto-reload mode, LDEN = 0), each capture is a 16-bit timestamp. The difference of two timestamps, computed as <code>uint16_t</code>, is correct across one wrap: 0x0010 − 0xFFF0 = 0x0020. It fails only if more than one full wrap passes between the two edges (15.5).",
          "Khi Timer2 chạy tự do (auto-reload mode, LDEN = 0), mỗi lần capture là một dấu thời gian 16 bit. Hiệu của hai dấu thời gian, tính bằng <code>uint16_t</code>, vẫn đúng khi qua một vòng quay: 0x0010 − 0xFFF0 = 0x0020. Nó chỉ sai nếu giữa hai cạnh có hơn một vòng quay đầy đủ (15.5)."),
        UL([
          L("<strong>Period:</strong> capture on one edge type; period = t<sub>n</sub> − t<sub>n−1</sub>.", "<strong>Chu kỳ:</strong> capture một loại cạnh; chu kỳ = t<sub>n</sub> − t<sub>n−1</sub>."),
          L("<strong>Pulse width:</strong> capture on either edge and read the pin level in the ISR to know which edge it was; or use two channels on the same pin, one rising, one falling.", "<strong>Độ rộng xung:</strong> capture cả hai cạnh và đọc mức chân trong ISR để biết là cạnh nào; hoặc dùng hai kênh trên cùng một chân, một kênh cạnh lên, một kênh cạnh xuống.")
        ])
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "// signal: T0 toggle on P0.5, 60 kHz (14.3)\n// Timer2 free-running, div 1 (41.7 ns)\nTR2 = 0; T2CON.CM_RL2 = 0; T2MOD = 0x00; TH2 = 0; TL2 = 0; TR2 = 1\n\nCAPCON3 = (CAPCON3 AND 0xF0) OR 0x7        // CAP0 = 0111: P0.5 / IC6\nCAPCON1 = (CAPCON1 AND NOT 0x03) OR 0x01    // CAP0LS = 01: rising edge\nCAPCON2 = CAPCON2 OR 0x10                   // ENF0: filter on\nCAPCON0 = (CAPCON0 AND NOT 0x01) OR 0x10    // clear CAPF0, CAPEN0 = 1\nECAP = 1; EA = 1\n\nISR capture (vector 0063H)\n  IF CAPF0 THEN\n    CAPCON0 = CAPCON0 AND NOT 0x01            // clear CAPF0\n    t = C0H:C0L; period = t - last; last = t; fresh = 1\n\nmain every 100 ms: IF fresh THEN copy period in a critical section; trace_msg(0x70, [HIGH, LOW])",
          "// tín hiệu: T0 toggle trên P0.5, 60 kHz (14.3)\n// Timer2 chạy tự do, div 1 (41.7 ns)\nTR2 = 0; T2CON.CM_RL2 = 0; T2MOD = 0x00; TH2 = 0; TL2 = 0; TR2 = 1\n\nCAPCON3 = (CAPCON3 AND 0xF0) OR 0x7        // CAP0 = 0111: P0.5 / IC6\nCAPCON1 = (CAPCON1 AND NOT 0x03) OR 0x01    // CAP0LS = 01: cạnh lên\nCAPCON2 = CAPCON2 OR 0x10                   // ENF0: bật bộ lọc\nCAPCON0 = (CAPCON0 AND NOT 0x01) OR 0x10    // xóa CAPF0, CAPEN0 = 1\nECAP = 1; EA = 1\n\nISR capture (vector 0063H)\n  IF CAPF0 THEN\n    CAPCON0 = CAPCON0 AND NOT 0x01            // xóa CAPF0\n    t = C0H:C0L; period = t - last; last = t; fresh = 1\n\nmain mỗi 100 ms: IF fresh THEN chép period trong critical section; trace_msg(0x70, [HIGH, LOW])")),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0x92) CAPCON0;  __sfr __at (0x93) CAPCON1;  __sfr __at (0x94) CAPCON2;\n__sfr __at (0xF1) CAPCON3;  __sfr __at (0xF2) CAPCON4;\n__sfr __at (0xE4) C0L;      __sfr __at (0xE5) C0H;      /* SFR map (M35) */\n\nvolatile uint16_t cap_period;  volatile uint8_t cap_fresh;\nstatic uint16_t cap_last;\n\nvoid cap_isr(void) __interrupt(12)        /* 0063H */\n{\n    uint16_t t;\n    if (CAPCON0 & 0x01) {\n        CAPCON0 &= (uint8_t)~0x01;\n        t = ((uint16_t)C0H << 8) | C0L;   /* hardware copy: stable */\n        cap_period = t - cap_last;        /* unsigned: correct over one wrap */\n        cap_last = t;\n        cap_fresh = 1;\n    }\n}",
          "__sfr __at (0x92) CAPCON0;  __sfr __at (0x93) CAPCON1;  __sfr __at (0x94) CAPCON2;\n__sfr __at (0xF1) CAPCON3;  __sfr __at (0xF2) CAPCON4;\n__sfr __at (0xE4) C0L;      __sfr __at (0xE5) C0H;      /* SFR map (M35) */\n\nvolatile uint16_t cap_period;  volatile uint8_t cap_fresh;\nstatic uint16_t cap_last;\n\nvoid cap_isr(void) __interrupt(12)        /* 0063H */\n{\n    uint16_t t;\n    if (CAPCON0 & 0x01) {\n        CAPCON0 &= (uint8_t)~0x01;\n        t = ((uint16_t)C0H << 8) | C0L;   /* bản sao phần cứng: ổn định */\n        cap_period = t - cap_last;        /* không dấu: đúng qua một vòng quay */\n        cap_last = t;\n        cap_fresh = 1;\n    }\n}")),
        P("A capture register can be overwritten by the next edge before the ISR reads it. At 60 kHz the next rising edge is 16.7 µs away, far longer than the ISR; at higher rates the ISR time becomes the limit (15.4).", "Register capture có thể bị cạnh tiếp theo ghi đè trước khi ISR đọc. Ở 60 kHz, cạnh lên tiếp theo cách 16.7 µs, dài hơn nhiều so với ISR; ở tốc độ cao hơn, thời gian ISR trở thành giới hạn (15.4).")
      ],
      elec: [P("For the M34 test P0.4 must be input-only: P0.5 drives it through 1 kΩ.", "Cho phép thử M34, P0.4 phải ở input-only: P0.5 lái nó qua 1 kΩ.")],
      meas: [
        TASK({
          title: L("Period of the T0 toggle", "Chu kỳ của T0 toggle"), tools: ["osc", "la"],
          setup: L("Program above. Scope frequency counter on P0.5.", "Chương trình ở trên. Bộ đếm tần số của oscilloscope trên P0.5."),
          steps: [
            L("Read the traced period (ticks) and convert: ticks × 41.7 ns.", "Đọc chu kỳ đã trace (tick) và đổi: tick × 41.7 ns."),
            L("Change TH0 in steps of one and check the period changes by 2 × 41.7 ns × 1.", "Đổi TH0 từng bước một và kiểm tra chu kỳ đổi đúng 2 × 41.7 ns × 1.")
          ],
          expect: L("Exactly 400 ticks for N = 200, every time: both timers share FSYS, so the oscillator error cancels. The scope shows 60 kHz × (1 + FSYS error).", "Đúng 400 tick với N = 200, lần nào cũng vậy: cả hai timer dùng chung FSYS, nên sai số oscillator triệt tiêu. Oscilloscope cho thấy 60 kHz × (1 + sai số FSYS)."),
          record: L("Traced ticks for three N; scope frequencies.", "Số tick đã trace cho ba giá trị N; tần số trên oscilloscope.")
        }),
        TASK({
          title: L("Pulse width with either edge", "Độ rộng xung bằng cả hai cạnh"), tools: ["la"],
          setup: L("CAP0LS = 10 (either edge). In the ISR, read P0.5 after the capture to know the edge.", "CAP0LS = 10 (cả hai cạnh). Trong ISR, đọc P0.5 sau khi capture để biết cạnh nào."),
          steps: [L("Trace high time and low time.", "Trace thời gian mức cao và mức thấp.")],
          expect: L("High = low = 200 ticks for the symmetric toggle.", "Mức cao = mức thấp = 200 tick với toggle đối xứng."),
          record: L("High and low ticks.", "Số tick mức cao và mức thấp.")
        }),
        TASK({
          title: L("M34: what does code 0100 select?", "M34: mã 0100 chọn chân nào?"), tools: ["la"],
          setup: L("Wire P0.5 → 1 kΩ → P0.4. CAP0 = 0100. P0.0 marker idle high.", "Dây P0.5 → 1 kΩ → P0.4. CAP0 = 0100. Marker P0.0 nghỉ ở mức cao."),
          steps: [L("Run 1 s; count captures. Then remove the wire and run again.", "Chạy 1 s; đếm số lần capture. Rồi tháo dây và chạy lại.")],
          expect: L("If the tables are right (P0.4), captures at 60 kHz with the wire and none without. If the figures are right (P0.0), captures follow the marker, not the wire.", "Nếu bảng đúng (P0.4), có capture ở 60 kHz khi có dây và không có khi tháo dây. Nếu hình đúng (P0.0), capture đi theo marker, không theo dây."),
          record: L("Capture counts with and without wire; result for M34.", "Số lần capture có và không có dây; kết quả cho M34.")
        })
      ],
      fail: [
        UL([
          L("<strong>Clearing CAPCON0 with <code>= 0</code>.</strong> That also disables every channel.", "<strong>Xóa CAPCON0 bằng <code>= 0</code>.</strong> Lệnh đó còn disable mọi kênh."),
          L("<strong>Signed difference.</strong> <code>int16_t</code> arithmetic or a comparison before subtracting breaks the wrap case.", "<strong>Hiệu có dấu.</strong> Phép tính <code>int16_t</code> hoặc so sánh trước khi trừ làm hỏng trường hợp quay vòng."),
          L("<strong>Timer2 not running.</strong> Capture copies a frozen counter: every timestamp is the same.", "<strong>Timer2 không chạy.</strong> Capture chép một bộ đếm đứng yên: mọi dấu thời gian đều giống nhau.")
        ])
      ],
      ts: [
        [L("No capture interrupts", "Không có interrupt capture"), L("CAPEN0, ECAP (EIE.2), pin code, edge code", "CAPEN0, ECAP (EIE.2), mã chân, mã cạnh"), L("Channel or interrupt not enabled", "Kênh hoặc interrupt chưa enable")],
        [L("Period half or double", "Chu kỳ bằng nửa hoặc gấp đôi"), L("CAP0LS", "CAP0LS"), L("Either-edge selected instead of one edge", "Chọn cả hai cạnh thay vì một cạnh")]
      ],
      refl: [
        L("Why does capture remove the latency jitter that limited 14.3's ISR toggle?", "Vì sao capture loại bỏ được jitter latency vốn giới hạn toggle trong ISR ở 14.3?"),
        L("Which three signals would you assign to the three channels in a real product?", "Bạn sẽ gán ba tín hiệu nào cho ba kênh trong một sản phẩm thực?")
      ],
      exer: [
        { lvl: "b", v: L("Write the CAPCON values for channel 1 on P1.0, falling edge, filter on.", "Viết các giá trị CAPCON cho kênh 1 trên P1.0, cạnh xuống, bật bộ lọc.") },
        { lvl: "c", v: L("Measure the duty cycle of a mode-1 Timer0 toggle whose high and low times differ.", "Đo duty cycle của toggle Timer0 mode 1 có thời gian mức cao và mức thấp khác nhau.") },
        { lvl: "x", v: L("Use two channels on P0.5, one rising and one falling, and compare with the single-channel either-edge method.", "Dùng hai kênh trên P0.5, một kênh cạnh lên và một kênh cạnh xuống, và so sánh với phương pháp một kênh cả hai cạnh.") }
      ]
    },

    /* ================================================================ 15.4 */
    {
      id: "l15-4", num: "15.4", h: 3,
      title: L("Capturing SW4 bounce through IC0", "Capture bounce của SW4 qua IC0"),
      kw: ["IC0", "P1.2", "SW4", "bounce", "timestamp", "ring buffer", "noise filter", "lost edge", "ISR throughput"],
      tools: ["la"], hw: ["mcu", "sw4", "clean", "c5", "c6"], ext: ["la", "wire"], per: ["t2", "t01", "intc"], pins: ["P1.2", "P0.5", "P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("SW4 is on P1.2, which is IC0. Capture can therefore timestamp every bounce edge with Timer2 resolution and no software timing, something the logic analyzer did in 10.3 from the outside. This lesson records a whole press into a ring buffer, compares it edge by edge with the analyzer, and finds the shortest edge spacing the ISR can keep up with.",
          "SW4 nằm trên P1.2, cũng là IC0. Vì vậy capture có thể đóng dấu thời gian cho mọi cạnh bounce với độ phân giải của Timer2 mà không cần định thời phần mềm, điều mà logic analyzer đã làm từ bên ngoài ở 10.3. Lesson này ghi toàn bộ một lần nhấn vào ring buffer, so sánh từng cạnh với logic analyzer, và tìm khoảng cách cạnh ngắn nhất mà ISR còn theo kịp.")
      ],
      objectives: [
        L("Record the bounce of one press as a list of timestamps.", "Ghi bounce của một lần nhấn thành danh sách dấu thời gian."),
        L("Compare the capture record with the analyzer and with the Timer0 hardware count of 14.4.", "So sánh bản ghi capture với logic analyzer và với số đếm phần cứng Timer0 ở 14.4."),
        L("Measure the effect of the noise filter on real bounce.", "Đo ảnh hưởng của bộ lọc nhiễu lên bounce thật."),
        L("Find and explain lost edges: the ISR throughput limit.", "Tìm và giải thích các cạnh bị mất: giới hạn thông lượng của ISR.")
      ],
      prereq: { req: ["l15-3", "l10-3", "l14-4"], note: [] },
      scope: [
        { d: "TRM", s: "CAPCON3 CAP0", p: "253", what: L("0000 = P1.2 / IC0.", "0000 = P1.2 / IC0.") },
        { d: "TRM", s: "Input Capture Module", p: "241", what: L("Filter rejects glitches under 4 system clocks; flags cleared by software.", "Bộ lọc loại xung nhiễu dưới 4 clock hệ thống; cờ do phần mềm xóa.") }
      ],
      hwNote: [P("SW4 on P1.2 = IC0. Optional wire P1.2 → 1 kΩ → P0.5 for the Timer0 edge count (14.4).", "SW4 trên P1.2 = IC0. Dây tùy chọn P1.2 → 1 kΩ → P0.5 cho số đếm cạnh của Timer0 (14.4).")],
      extNote: [P("Logic analyzer at its highest sample rate on P1.2 and P0.4 (ISR marker).", "Logic analyzer ở tốc độ lấy mẫu cao nhất trên P1.2 và P0.4 (marker ISR).")],
      theory: [
        H("Recording a press", "Ghi lại một lần nhấn"),
        P("Either-edge capture on IC0, Timer2 at div 4 (167 ns, wrap 10.9 ms). The ISR stores the 16-bit timestamp and the pin level in a ring buffer of 32 entries in <code>__idata</code>; main prints the buffer once the pin has been stable for 50 ms. The first timestamp is the reference; every other entry is printed as the time since the first.",
          "Capture cả hai cạnh trên IC0, Timer2 ở div 4 (167 ns, quay vòng 10.9 ms). ISR lưu dấu thời gian 16 bit và mức chân vào ring buffer 32 phần tử trong <code>__idata</code>; main in buffer ra khi chân đã ổn định 50 ms. Dấu thời gian đầu tiên là mốc; mọi phần tử khác được in ra dưới dạng thời gian kể từ mốc."),
        H("How fast can it go?", "Nhanh được tới đâu?"),
        P("The hardware takes a new timestamp at every edge, but there is only one capture register per channel and one flag. If a second edge comes before the ISR has read C0H:C0L, the first timestamp is overwritten and the flag, already set, records nothing new. The shortest spacing that is never lost is the latency plus the time until the ISR has read C0L and C0H: a few µs. Bounce edges closer than that are lost; the Timer0 count shows how many.",
          "Phần cứng lấy dấu thời gian mới ở mỗi cạnh, nhưng mỗi kênh chỉ có một register capture và một cờ. Nếu cạnh thứ hai đến trước khi ISR đọc C0H:C0L, dấu thời gian đầu bị ghi đè và cờ, vốn đã bật, không ghi nhận gì mới. Khoảng cách ngắn nhất không bao giờ bị mất bằng latency cộng thời gian tới khi ISR đọc xong C0L và C0H: vài µs. Các cạnh bounce gần nhau hơn mức đó sẽ bị mất; số đếm Timer0 cho biết mất bao nhiêu."),
        P("The noise filter removes pulses under 4 FSYS clocks (167 ns at 24 MHz, 250 ns at 16 MHz). Real bounce often contains such spikes; with ENF0 the record becomes shorter and closer to what a debounced input would see.",
          "Bộ lọc nhiễu loại các xung dưới 4 clock FSYS (167 ns ở 24 MHz, 250 ns ở 16 MHz). Bounce thật thường chứa những xung nhọn như vậy; với ENF0, bản ghi ngắn hơn và gần với những gì một input đã debounce nhìn thấy.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "CONST NBUF = 32\n__idata buf_t[NBUF], buf_lvl[NBUF]; VOLATILE head = 0\n\nTimer2 free-running, div 4\nCAP0 = 0000 (P1.2); CAP0LS = 10 (either edge); ENF0 = filter option\nCAPEN0 = 1; ECAP = 1; EA = 1\n\nISR capture\n  P0.4 = 1\n  CAPCON0 = CAPCON0 AND NOT 0x01\n  IF head < NBUF THEN buf_t[head] = C0H:C0L; buf_lvl[head] = P1.2; head = head + 1\n  P0.4 = 0\n\nLOOP                                          // main\n  IF head > 0 AND pin stable for 50 ms THEN\n    n = head\n    FOR i IN 0 .. n-1: trace_msg(0x71, [i, buf_lvl[i], HIGH(buf_t[i] - buf_t[0]), LOW(...)])\n    trace_msg(0x72, [n, TL0])                 // capture count, Timer0 edge count\n    head = 0; TL0 = 0",
          "CONST NBUF = 32\n__idata buf_t[NBUF], buf_lvl[NBUF]; VOLATILE head = 0\n\nTimer2 chạy tự do, div 4\nCAP0 = 0000 (P1.2); CAP0LS = 10 (cả hai cạnh); ENF0 = tùy chọn bộ lọc\nCAPEN0 = 1; ECAP = 1; EA = 1\n\nISR capture\n  P0.4 = 1\n  CAPCON0 = CAPCON0 AND NOT 0x01\n  IF head < NBUF THEN buf_t[head] = C0H:C0L; buf_lvl[head] = P1.2; head = head + 1\n  P0.4 = 0\n\nLOOP                                          // main\n  IF head > 0 AND chân ổn định 50 ms THEN\n    n = head\n    FOR i IN 0 .. n-1: trace_msg(0x71, [i, buf_lvl[i], HIGH(buf_t[i] - buf_t[0]), LOW(...)])\n    trace_msg(0x72, [n, TL0])                 // số lần capture, số cạnh Timer0\n    head = 0; TL0 = 0")),
        P("Only the ISR writes <code>head</code> while recording, and main resets it only when the input has been quiet for 50 ms, so no critical section is needed for this simple single-shot buffer. The \"stable for 50 ms\" test uses the 1 ms busy loop of 10.4 until Ch 16.", "Chỉ ISR ghi <code>head</code> trong lúc ghi, và main chỉ đặt lại nó khi input đã yên 50 ms, nên buffer một lần đơn giản này không cần critical section. Phép kiểm tra \"ổn định 50 ms\" dùng vòng busy 1 ms của 10.4 cho tới Ch 16.")
      ],
      elec: [P("No change to SW4 wiring; the optional T0 wire is the same as 14.4 source 3.", "Không thay đổi đấu nối SW4; dây T0 tùy chọn giống nguồn 3 ở 14.4.")],
      meas: [
        TASK({
          title: L("Edge-by-edge comparison", "So sánh từng cạnh"), tools: ["la"],
          setup: L("Filter off. Logic analyzer triggered on the first P1.2 falling edge.", "Tắt bộ lọc. Logic analyzer trigger ở cạnh xuống đầu tiên của P1.2."),
          steps: [
            L("Press SW4 once; export the analyzer edge times.", "Nhấn SW4 một lần; xuất thời điểm các cạnh từ logic analyzer."),
            L("Match each traced timestamp to an analyzer edge.", "Ghép mỗi dấu thời gian đã trace với một cạnh trên logic analyzer.")
          ],
          expect: L("Matching edges agree within a sample of the analyzer plus 167 ns. Edges spaced closer than a few µs appear on the analyzer but not in the record.", "Các cạnh ghép được khớp trong vòng một mẫu của logic analyzer cộng 167 ns. Các cạnh cách nhau ngắn hơn vài µs có trên logic analyzer nhưng không có trong bản ghi."),
          record: L("Edges seen by analyzer, capture and Timer0; smallest captured spacing.", "Số cạnh logic analyzer, capture và Timer0 thấy; khoảng cách nhỏ nhất đã capture.")
        }),
        TASK({
          title: L("Filter on", "Bật bộ lọc"), tools: ["la"],
          setup: L("ENF0 = 1. 10 presses with filter off, 10 with filter on.", "ENF0 = 1. 10 lần nhấn tắt bộ lọc, 10 lần nhấn bật bộ lọc."),
          steps: [L("Compare the number of recorded edges and the total bounce duration.", "So sánh số cạnh ghi được và tổng thời gian bounce.")],
          expect: L("Fewer edges with the filter; the bounce duration (first to last edge) changes little.", "Ít cạnh hơn khi bật bộ lọc; thời gian bounce (từ cạnh đầu tới cạnh cuối) thay đổi ít."),
          record: L("Mean edges and duration, filter off and on.", "Số cạnh và thời gian trung bình, khi tắt và bật bộ lọc.")
        })
      ],
      fail: [
        UL([
          L("<strong>Tracing from the ISR.</strong> One trace message takes longer than the whole bounce: everything after the first edge is lost.", "<strong>Trace từ ISR.</strong> Một thông điệp trace tốn thời gian hơn toàn bộ bounce: mọi thứ sau cạnh đầu tiên bị mất."),
          L("<strong>Buffer in <code>__data</code> with a full stack.</strong> 64 bytes of buffer leave little room; <code>__idata</code> or <code>__xdata</code> is the place.", "<strong>Buffer trong <code>__data</code> khi stack đã đầy.</strong> 64 byte buffer để lại rất ít chỗ; <code>__idata</code> hoặc <code>__xdata</code> mới là nơi phù hợp.")
        ])
      ],
      ts: [
        [L("Only one entry per press", "Chỉ có một phần tử mỗi lần nhấn"), L("CAP0LS, head reset timing", "CAP0LS, thời điểm đặt lại head"), L("One edge type or buffer reset too early", "Chỉ một loại cạnh hoặc buffer bị đặt lại quá sớm")],
        [L("Levels do not alternate", "Mức không luân phiên"), L("Spacing of those entries", "Khoảng cách giữa các phần tử đó"), L("Edges lost between them", "Có cạnh bị mất giữa chúng")]
      ],
      refl: [
        L("Which bounce statistic from 10.3 would you now measure with capture rather than the analyzer?", "Thống kê bounce nào từ 10.3 bạn sẽ đo bằng capture thay vì logic analyzer?"),
        L("How would you make the ISR shorter to lose fewer edges?", "Bạn sẽ làm ISR ngắn hơn thế nào để mất ít cạnh hơn?")
      ],
      exer: [
        { lvl: "b", v: L("Compute the buffer RAM needed for 64 edges and decide where it goes.", "Tính RAM buffer cần cho 64 cạnh và quyết định đặt nó ở đâu.") },
        { lvl: "c", v: L("Rewrite the ISR as a naked assembly routine using a register bank of its own and measure the new shortest spacing.", "Viết lại ISR thành routine assembly naked dùng register bank riêng và đo khoảng cách ngắn nhất mới.") },
        { lvl: "x", v: L("Feed the bounce bench (13.3) into IC0 with bursts of decreasing spacing and plot captured edges against spacing.", "Đưa bàn thử bounce (13.3) vào IC0 với các loạt cạnh có khoảng cách giảm dần và vẽ đồ thị số cạnh capture được theo khoảng cách.") }
      ]
    },

    /* ================================================================ 15.5 */
    {
      id: "l15-5", num: "15.5", h: 3,
      title: L("Long intervals: overflow extension and auto-clear", "Khoảng thời gian dài: mở rộng tràn và auto-clear"),
      kw: ["overflow extension", "32-bit timestamp", "TF2", "race", "CAPCR", "period measurement", "M33", "capture driver"],
      tools: ["la"], hw: ["mcu", "sw4", "clean", "c5", "c6"], ext: ["la", "wire"], per: ["t2", "intc"], pins: ["P1.2", "P0.5", "P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("A 16-bit timestamp wraps every 65 536 ticks. Measuring the time between two button presses, seconds apart, needs either a coarse prescaler or a software extension that counts overflows. The extension has a subtle race between the overflow and the capture. This lesson builds it correctly, compares it with the CAPCR auto-clear shortcut, and packages capture into a small driver.",
          "Dấu thời gian 16 bit quay vòng sau mỗi 65 536 tick. Đo thời gian giữa hai lần nhấn nút, cách nhau vài giây, cần hoặc một prescaler thô hoặc một phần mở rộng bằng phần mềm đếm số lần tràn. Phần mở rộng đó có một race tinh vi giữa lần tràn và lần capture. Lesson này xây dựng nó đúng cách, so sánh với lối tắt auto-clear CAPCR, và đóng gói capture thành một driver nhỏ.")
      ],
      objectives: [
        L("Extend Timer2 timestamps to 32 bits with an overflow counter.", "Mở rộng dấu thời gian Timer2 lên 32 bit bằng bộ đếm tràn."),
        L("Explain and fix the overflow-versus-capture race.", "Giải thích và sửa race giữa tràn và capture."),
        L("Use CAPCR for direct period readings and know what it costs (M33).", "Dùng CAPCR để đọc chu kỳ trực tiếp và biết cái giá phải trả (M33)."),
        L("Write <code>cap.h</code>: init, channel setup, 32-bit timestamp read.", "Viết <code>cap.h</code>: init, thiết lập kênh, đọc dấu thời gian 32 bit.")
      ],
      prereq: { req: ["l15-4", "l12-4"], note: [] },
      scope: [
        { d: "TRM", s: "Input Capture Module", p: "241", what: L("CAPCR described as CAPCON2.3: clears Timer2 after each capture.", "CAPCR được mô tả là CAPCON2.3: xóa Timer2 sau mỗi lần capture.") },
        { d: "TRM", s: "T2MOD CAPCR", p: "244", what: L("CAPCR = T2MOD.3; valid only in auto-reload mode; with LDEN it only clears.", "CAPCR = T2MOD.3; chỉ có hiệu lực ở auto-reload mode; khi có LDEN thì chỉ xóa.") },
        { d: "TRM", s: "Table 6.2-3 Natural priority", p: "186", what: L("Timer2 (13) before capture (14) at equal level.", "Timer2 (13) đứng trước capture (14) khi cùng mức.") }
      ],
      hwNote: [P("SW4 on IC0 for long intervals; T0 toggle on P0.5 (IC6) for the CAPCR test.", "SW4 trên IC0 cho khoảng thời gian dài; T0 toggle trên P0.5 (IC6) cho phép thử CAPCR.")],
      extNote: [P("Logic analyzer for reference times between presses.", "Logic analyzer cho thời gian tham chiếu giữa các lần nhấn.")],
      theory: [
        H("The race", "Race"),
        P("The Timer2 ISR increments <code>ovf</code> at each TF2. The capture ISR builds the timestamp as <code>ovf:C0H:C0L</code>. Suppose the edge arrives just after the counter wraps to 0000H, and the capture ISR runs before the Timer2 ISR: the capture is small, but <code>ovf</code> has not yet been incremented. The result is 65 536 ticks too early. The opposite case, a capture just before the wrap with <code>ovf</code> already incremented, gives 65 536 ticks too late.",
          "ISR Timer2 tăng <code>ovf</code> ở mỗi lần TF2. ISR capture tạo dấu thời gian là <code>ovf:C0H:C0L</code>. Giả sử cạnh đến ngay sau khi bộ đếm quay về 0000H, và ISR capture chạy trước ISR Timer2: giá trị capture nhỏ, nhưng <code>ovf</code> chưa được tăng. Kết quả sớm hơn 65 536 tick. Trường hợp ngược lại, capture ngay trước khi quay vòng mà <code>ovf</code> đã được tăng, cho kết quả muộn hơn 65 536 tick."),
        H("The fix", "Cách sửa"),
        OL([
          L("Give Timer2 and capture the same priority level, so neither ISR interrupts the other.", "Cho Timer2 và capture cùng mức ưu tiên, để không ISR nào ngắt ISR kia."),
          L("In the capture ISR: read C0H:C0L, then read <code>ovf</code> and TF2.", "Trong ISR capture: đọc C0H:C0L, rồi đọc <code>ovf</code> và TF2."),
          L("If TF2 is set (an overflow not yet counted) and the capture is in the lower half (below 8000H), the edge came after that overflow: use <code>ovf + 1</code>.", "Nếu TF2 đang bật (một lần tràn chưa được đếm) và giá trị capture nằm ở nửa dưới (dưới 8000H), cạnh đến sau lần tràn đó: dùng <code>ovf + 1</code>."),
          L("Otherwise use <code>ovf</code>. A capture in the upper half with TF2 set came before the overflow.", "Ngược lại dùng <code>ovf</code>. Giá trị capture ở nửa trên khi TF2 đang bật thì đến trước lần tràn.")
        ]),
        P("This works because both ISRs are short compared with half a wrap (1.37 ms at div 1, 5.46 ms at div 4).", "Cách này đúng vì cả hai ISR đều ngắn so với nửa vòng quay (1.37 ms ở div 1, 5.46 ms ở div 4)."),
        H("CAPCR: period without subtraction", "CAPCR: chu kỳ không cần phép trừ"),
        P("With CAPCR = 1, the capture also clears TH2:TL2, so each captured value is directly the time since the previous edge. The price: Timer2 is no longer a free-running time base, every channel shares the same clear, and no other job can use Timer2.",
          "Với CAPCR = 1, lần capture cũng xóa TH2:TL2, nên mỗi giá trị capture chính là thời gian kể từ cạnh trước. Cái giá: Timer2 không còn là time base chạy tự do, mọi kênh dùng chung lệnh xóa đó, và không việc nào khác dùng được Timer2."),
        NOTE("warn", L("Document inconsistency M33", "Mâu thuẫn tài liệu M33"), L("The capture text puts CAPCR at CAPCON2.3; the T2MOD register page puts it at T2MOD.3, and CAPCON2 bit 3 is reserved. The T2MOD text also says the counter is cleared after being \"transferred into RCMP2H and RCMP2L\", while capture stores into CnH:CnL. The course uses T2MOD.3 and CnH:CnL and tests it below.",
          "Văn bản capture đặt CAPCR ở CAPCON2.3; trang register T2MOD đặt nó ở T2MOD.3, và bit 3 của CAPCON2 là reserved. Văn bản T2MOD còn nói bộ đếm được xóa sau khi \"transferred into RCMP2H and RCMP2L\", trong khi capture lưu vào CnH:CnL. Khóa học dùng T2MOD.3 và CnH:CnL và kiểm tra bên dưới."))
      ],
      fw: [
        CODE("c", L("C · SDCC: 32-bit timestamps", "C · SDCC: dấu thời gian 32 bit"), L(
          "static volatile uint16_t t2_ovf;\n\nvoid t2_isr(void) __interrupt(5)  { TF2 = 0; t2_ovf++; }\n\nvoid cap_isr(void) __interrupt(12)\n{\n    uint16_t c, hi;\n    if (CAPCON0 & 0x01) {\n        CAPCON0 &= (uint8_t)~0x01;\n        c  = ((uint16_t)C0H << 8) | C0L;\n        hi = t2_ovf;\n        if (TF2 && c < 0x8000u) hi++;      /* edge came after an uncounted wrap */\n        ts_push(((uint32_t)hi << 16) | c);\n    }\n}\n/* both ISRs at the same priority level (12.4) */",
          "static volatile uint16_t t2_ovf;\n\nvoid t2_isr(void) __interrupt(5)  { TF2 = 0; t2_ovf++; }\n\nvoid cap_isr(void) __interrupt(12)\n{\n    uint16_t c, hi;\n    if (CAPCON0 & 0x01) {\n        CAPCON0 &= (uint8_t)~0x01;\n        c  = ((uint16_t)C0H << 8) | C0L;\n        hi = t2_ovf;\n        if (TF2 && c < 0x8000u) hi++;      /* cạnh đến sau một lần quay vòng chưa đếm */\n        ts_push(((uint32_t)hi << 16) | c);\n    }\n}\n/* cả hai ISR cùng mức ưu tiên (12.4) */")),
        CODE("pseudo", L("Race provocation and CAPCR test", "Khơi race và kiểm tra CAPCR"), L(
          "// race test: T0 toggle on P0.5 at a frequency that drifts slowly against the Timer2 wrap\n// (TH0 chosen so that captures sweep through 0000H every few seconds); IC6 = P0.5\n// check: every interval t[n] - t[n-1] must equal the known period; report any outlier (tag 0x73)\n// build A: without the TF2 correction; build B: with it\n\n// CAPCR test: T2MOD = T2MOD OR 0x08 (CAPCR, T2MOD.3); capture P0.5 rising\n//   expect every C0H:C0L = period directly (tag 0x74)",
          "// kiểm tra race: T0 toggle trên P0.5 ở tần số trôi chậm so với chu kỳ quay vòng của Timer2\n// (chọn TH0 để các lần capture quét qua 0000H vài giây một lần); IC6 = P0.5\n// kiểm tra: mọi khoảng t[n] - t[n-1] phải bằng chu kỳ đã biết; báo mọi giá trị bất thường (tag 0x73)\n// build A: không có hiệu chỉnh TF2; build B: có hiệu chỉnh\n\n// kiểm tra CAPCR: T2MOD = T2MOD OR 0x08 (CAPCR, T2MOD.3); capture cạnh lên P0.5\n//   dự kiến mọi C0H:C0L = chu kỳ trực tiếp (tag 0x74)"))
      ],
      elec: [P("Same wiring as 15.3 and 15.4.", "Cùng đấu nối như 15.3 và 15.4.")],
      meas: [
        TASK({
          title: L("The race in numbers", "Race bằng con số"), tools: ["la"],
          setup: L("Builds A and B of the race test, Timer2 div 1. Run 60 s each.", "Build A và B của phép kiểm tra race, Timer2 div 1. Chạy mỗi build 60 s."),
          steps: [L("Count outliers; read the size of each.", "Đếm số giá trị bất thường; đọc độ lớn của từng giá trị.")],
          expect: L("A: occasional outliers of exactly ±65 536 ticks. B: none.", "A: thỉnh thoảng có giá trị bất thường đúng ±65 536 tick. B: không có."),
          record: L("Outliers per minute for A and B.", "Số giá trị bất thường mỗi phút cho A và B.")
        }),
        TASK({
          title: L("Time between presses", "Thời gian giữa các lần nhấn"), tools: ["la"],
          setup: L("Build B on IC0 (SW4), falling edge, div 1. The analyzer records P1.2.", "Build B trên IC0 (SW4), cạnh xuống, div 1. Logic analyzer ghi P1.2."),
          steps: [L("Press SW4 at intervals of 1 to 10 s; compare first-edge-to-first-edge times.", "Nhấn SW4 cách nhau 1 tới 10 s; so sánh thời gian từ cạnh đầu tới cạnh đầu.")],
          expect: L("Agreement within the analyzer resolution and the FSYS error.", "Khớp trong phạm vi độ phân giải của logic analyzer và sai số FSYS."),
          record: L("Five intervals, both methods.", "Năm khoảng thời gian, cả hai cách.")
        }),
        TASK({
          title: L("M33: CAPCR", "M33: CAPCR"), tools: ["la"],
          setup: L("CAPCR test build. Also try setting CAPCON2 bit 3 instead.", "Build kiểm tra CAPCR. Thử cả việc bật bit 3 của CAPCON2 thay thế."),
          steps: [L("Read the traced captures.", "Đọc các giá trị capture đã trace.")],
          expect: L("With T2MOD.3: every capture equals the period (400 ticks for N = 200). With CAPCON2.3: plain timestamps.", "Với T2MOD.3: mọi giá trị capture bằng chu kỳ (400 tick với N = 200). Với CAPCON2.3: dấu thời gian bình thường."),
          record: L("Captured values for both; result for M33.", "Giá trị capture cho cả hai; kết quả cho M33.")
        })
      ],
      fail: [
        UL([
          L("<strong>Different priorities for Timer2 and capture.</strong> The higher one can run in the middle of the other and break the correction.", "<strong>Timer2 và capture khác mức ưu tiên.</strong> ISR mức cao có thể chạy giữa chừng ISR kia và làm hỏng phép hiệu chỉnh."),
          L("<strong>Reading the 32-bit value in main without protection.</strong> Four bytes: use the critical-section copy of 12.5.", "<strong>Đọc giá trị 32 bit trong main mà không bảo vệ.</strong> Bốn byte: dùng bản sao trong critical section của 12.5.")
        ])
      ],
      ts: [
        [L("Intervals off by 65 536 ticks now and then", "Khoảng thời gian thỉnh thoảng lệch 65 536 tick"), L("TF2 test in the capture ISR; priorities", "Phép kiểm tra TF2 trong ISR capture; mức ưu tiên"), L("Overflow-capture race", "Race giữa tràn và capture")],
        [L("Intervals off by much more", "Khoảng thời gian lệch nhiều hơn thế"), L("Is ET2 enabled? Is the Timer2 ISR clearing TF2?", "ET2 có được enable không? ISR Timer2 có xóa TF2 không?"), L("Overflows not counted", "Số lần tràn không được đếm")]
      ],
      refl: [
        L("Would a coarse prescaler (div 512, 2 s wrap) be simpler for button intervals? What would you lose?", "Prescaler thô (div 512, quay vòng 2 s) có đơn giản hơn cho khoảng thời gian giữa các lần nhấn không? Bạn sẽ mất gì?"),
        L("Which Timer2 job can coexist with CAPCR, and which cannot?", "Việc nào của Timer2 có thể tồn tại cùng CAPCR, và việc nào thì không?")
      ],
      exer: [
        { lvl: "b", v: L("Work through the four cases (capture low/high × TF2 set/clear) by hand.", "Xét tay bốn trường hợp (capture thấp/cao × TF2 bật/tắt).") },
        { lvl: "c", v: L("Measure a 1 Hz signal (a slow Timer0 toggle) with 41.7 ns resolution and report it in µs.", "Đo một tín hiệu 1 Hz (toggle Timer0 chậm) với độ phân giải 41.7 ns và báo kết quả theo µs.") },
        { lvl: "x", v: L("Complete <code>cap.h/.c</code>: <code>cap_init(div)</code>, <code>cap_channel(ch, pin_code, edge, filter)</code>, <code>cap_now32()</code>, a ring buffer per channel and a self-test against the T0 toggle.", "Hoàn thiện <code>cap.h/.c</code>: <code>cap_init(div)</code>, <code>cap_channel(ch, pin_code, edge, filter)</code>, <code>cap_now32()</code>, một ring buffer cho mỗi kênh và self-test với T0 toggle.") }
      ]
    }
  ]);
})(window.LK);
