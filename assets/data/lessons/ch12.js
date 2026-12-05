/*
 * Chapter 12: Interrupt system (15 h)
 * Facts: TRM Rev 1.05 §6.2.4 Interrupt System p184–187 (vectors Table 6.2-1,
 * natural priority Table 6.2-3, latency, RETI rules), IE/EIE/EIE1/IP/IPH/EIP/
 * EIPH/EIP1/EIPH1 p216–224, TCON p235, instruction timing Table p355–357.
 * Inconsistencies: doc-inconsistencies.md M28, M29, M30.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  var VECTORS = TBL([L("Source", "Nguồn"), "Vector", L("SDCC number", "Số trong SDCC"), L("Flag", "Cờ"), L("Enable", "Enable"), L("Natural priority", "Ưu tiên tự nhiên"), L("Wakes from PD", "Đánh thức từ PD")], [
    ["INT0 (P3.0)", "0003H", "0", "IE0 (TCON.1)", "EX0 (IE.0)", "1", "✓"],
    ["Timer0", "000BH", "1", "TF0 (TCON.5)", "ET0 (IE.1)", "4", ""],
    ["INT1 (P1.7)", "0013H", "2", "IE1 (TCON.3)", "EX1 (IE.2)", "7", "✓"],
    ["Timer1", "001BH", "3", "TF1 (TCON.7)", "ET1 (IE.3)", "9", ""],
    ["UART0", "0023H", "4", "RI, TI", "ES (IE.4)", "10", ""],
    ["Timer2", "002BH", "5", "TF2 (T2CON.7)", "ET2 (EIE.7)", "13", ""],
    ["I2C", "0033H", "6", "SI, I2TOF", "EI2C (EIE.0)", "5", ""],
    [L("Pin interrupt", "Pin interrupt"), "003BH", "7", "PIF.0–7", "EPI (EIE.1)", "8", "✓"],
    ["BOD", "0043H", "8", "BOF", "EBOD (IE.5)", "2", "✓"],
    ["SPI", "004BH", "9", "SPIF, MODF, SPIOVF", "ESPI (EIE.6)", "12", ""],
    ["WDT", "0053H", "10", "WDTF", "EWDT (EIE.4)", "3", "✓"],
    ["ADC", "005BH", "11", "ADCF", "EADC (IE.6)", "6", ""],
    [L("Input capture", "Input capture"), "0063H", "12", "CAPF0–2", "ECAP (EIE.2)", "14", ""],
    ["PWM", "006BH", "13", "PWMF", "EPWM (EIE.3)", "15", ""],
    ["Fault Brake", "0073H", "14", "FBF", "EFB (EIE.5)", "11", ""],
    ["UART1", "007BH", "15", "RI_1, TI_1", "ES_1 (EIE1.0)", "16", ""],
    ["Timer3", "0083H", "16", "TF3 (T3CON.4)", "ET3 (EIE1.1)", "17", ""],
    ["WKT", "008BH", "17", "WKTF", "EWKT (EIE1.2)", "18", "✓"]
  ], "reg-table");

  var PRIO = TBL([L("Register", "Register"), L("Address / page", "Địa chỉ / page"), L("Bits (7 … 0)", "Bit (7 … 0)")], [
    ["IE", L("A8H, all pages, bit-addressable", "A8H, mọi page, bit-addressable"), "EA EADC EBOD ES ET1 EX1 ET0 EX0"],
    ["EIE", L("9BH, all pages", "9BH, mọi page"), "ET2 ESPI EFB EWDT EPWM ECAP EPI EI2C"],
    ["EIE1", L("9CH, all pages", "9CH, mọi page"), "– – – – – EWKT ET3 ES_1"],
    ["IP", L("B8H, all pages, bit-addressable", "B8H, mọi page, bit-addressable"), "– PADC PBOD PS PT1 PX1 PT0 PX0"],
    ["IPH", L("B7H, page 0", "B7H, page 0"), "– PADCH PBODH PSH PT1H PX1H PT0H PX0H"],
    ["EIP", L("EFH, all pages", "EFH, mọi page"), "PT2 PSPI PFB PWDT PPWM PCAP PPI PI2C"],
    ["EIPH", L("F7H, all pages", "F7H, mọi page"), L("same layout, H suffix", "cùng bố cục, hậu tố H")],
    ["EIP1", L("FEH, page 0", "FEH, page 0"), "– – – – – PWKT PT3 PS_1"],
    ["EIPH1", L("FFH, page 0", "FFH, page 0"), "– – – – – PWKTH PT3H PSH_1"]
  ], "reg-table");

  var T0_BLACKBOX = L(
    "PROCEDURE t0_start_blackbox()          // Timer0 as an event source; Ch 14 explains every bit\n  TR0 = 0\n  TMOD = (TMOD AND 0xF0) OR 0x02          // Timer0 mode 2: 8-bit auto-reload\n  TH0 = 0x00; TL0 = 0x00                  // 256 counts of FSYS/12 = 128 µs at 24 MHz (192 µs at 16 MHz)\n  TF0 = 0; TR0 = 1\nEND",
    "PROCEDURE t0_start_blackbox()          // Timer0 làm nguồn sự kiện; Ch 14 giải thích từng bit\n  TR0 = 0\n  TMOD = (TMOD AND 0xF0) OR 0x02          // Timer0 mode 2: 8-bit auto-reload\n  TH0 = 0x00; TL0 = 0x00                  // 256 lần đếm FSYS/12 = 128 µs ở 24 MHz (192 µs ở 16 MHz)\n  TF0 = 0; TR0 = 1\nEND");

  K.add("ch12", [
    /* ================================================================ 12.1 */
    {
      id: "l12-1", num: "12.1", h: 3,
      title: L("From polling to interrupts: flags, enables and vectors", "Từ polling tới interrupt: cờ, enable và vector"),
      kw: ["interrupt", "vector", "ISR", "IE", "EIE", "EIE1", "EA", "flag", "__interrupt", "polling", "pending"],
      tools: ["la"], hw: ["mcu", "clean", "led3", "c5", "c6"], ext: ["la"], per: ["intc", "t01", "gpio"], pins: ["P0.4", "P0.5", "P1.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Up to now the main loop has asked every peripheral, again and again, whether something happened. An interrupt turns the question around: the peripheral raises a flag, and if that flag is enabled, the CPU stops what it is doing and calls a fixed address, the vector. This lesson walks one flag (Timer0 overflow) through the whole path, writes the first ISR in SDCC, and shows what happens when one link in the chain is missing.",
          "Tới giờ vòng lặp main vẫn liên tục hỏi từng ngoại vi xem có gì xảy ra chưa. Interrupt đảo ngược câu hỏi: ngoại vi bật một cờ, và nếu cờ đó được enable, CPU dừng việc đang làm và gọi một địa chỉ cố định, gọi là vector. Lesson này đi theo một cờ (tràn Timer0) qua toàn bộ đường đi, viết ISR đầu tiên bằng SDCC, và cho thấy chuyện gì xảy ra khi thiếu một mắt xích."),
        FIG("irqPath", null, L("A flag reaches the CPU only through its own enable bit, EA and the priority resolver (TRM §6.2.4 p184).", "Cờ chỉ tới được CPU qua bit enable riêng, EA và bộ phân xử ưu tiên (TRM §6.2.4 p184)."))
      ],
      objectives: [
        L("Name the flag, enable bit, vector and SDCC interrupt number of any interrupt source from the TRM tables.", "Tra được cờ, bit enable, vector và số interrupt SDCC của mọi nguồn interrupt từ bảng TRM."),
        L("Write and link an SDCC ISR and find its vector in the listing.", "Viết và link một ISR SDCC và tìm vector của nó trong listing."),
        L("Show on the logic analyzer that a flag without its enable, or without EA, is pending but not served.", "Cho thấy trên logic analyzer rằng cờ thiếu enable, hoặc thiếu EA, thì pending nhưng không được phục vụ."),
        L("Compare the response of a polled loop and an ISR to the same event.", "So sánh đáp ứng của vòng polling và của ISR với cùng một sự kiện.")
      ],
      prereq: { req: ["l09-5", "l05-2", "l05-1"], note: [L("Timer0 is used here only as an event source. Its registers are explained in Ch 14.", "Timer0 ở đây chỉ dùng làm nguồn sự kiện. Các register của nó được giải thích ở Ch 14.")] },
      scope: [
        { d: "TRM", s: "6.2.4 Interrupt System", p: "184–185", what: L("Vector table, enable path, EA.", "Bảng vector, đường enable, EA.") },
        { d: "TRM", s: "Table 6.2-1 Interrupt vectors", p: "184", what: L("18 vectors from 0003H to 008BH.", "18 vector từ 0003H tới 008BH.") },
        { d: "TRM", s: "IE, EIE, EIE1", p: "216–218", what: L("Enable bits and addresses.", "Bit enable và địa chỉ.") },
        { d: "SDCC", s: "SDCC manual: interrupt service routines", p: "", what: L("<code>__interrupt(n)</code>, vector = 8·n + 3.", "<code>__interrupt(n)</code>, vector = 8·n + 3.") }
      ],
      hwNote: [P("P0.4 and P0.5 (C5/C6) are free pins used as ISR markers. LED3 on P1.5 gives a visible sign that the ISR runs.", "P0.4 và P0.5 (C5/C6) là chân trống dùng làm marker của ISR. LED3 trên P1.5 cho dấu hiệu nhìn thấy được rằng ISR đang chạy.")],
      extNote: [P("Logic analyzer: CH0 P0.0 (marker), CH1 P0.1, CH2 P0.3 (trace), CH3 P0.4, CH4 P0.5.", "Logic analyzer: CH0 P0.0 (marker), CH1 P0.1, CH2 P0.3 (trace), CH3 P0.4, CH4 P0.5.")],
      theory: [
        H("The chain", "Chuỗi điều kiện"),
        OL([
          L("A peripheral event sets a <strong>flag</strong> in an SFR, whether or not interrupts are enabled. Polling reads this flag.", "Một sự kiện ngoại vi bật <strong>cờ</strong> trong một SFR, dù interrupt có được enable hay không. Polling đọc chính cờ này."),
          L("The <strong>individual enable</strong> bit (ET0, EX0, EPI …) lets the flag request an interrupt.", "Bit <strong>enable riêng</strong> (ET0, EX0, EPI …) cho phép cờ yêu cầu interrupt."),
          L("<strong>EA</strong> (IE.7) gates every source at once.", "<strong>EA</strong> (IE.7) chặn hoặc mở mọi nguồn cùng lúc."),
          L("The <strong>priority resolver</strong> picks one request (lesson 12.4).", "<strong>Bộ phân xử ưu tiên</strong> chọn một yêu cầu (lesson 12.4)."),
          L("The CPU finishes the current instruction and executes a hardware LCALL to the <strong>vector</strong>. The vector holds an LJMP to your ISR.", "CPU hoàn thành lệnh hiện tại và thực hiện một LCALL phần cứng tới <strong>vector</strong>. Vector chứa một LJMP tới ISR của bạn.")
        ]),
        VECTORS,
        NOTE("warn", L("Document inconsistency M28, M29", "Mâu thuẫn tài liệu M28, M29"), L("The TRM text speaks of \"30 interrupt sources\" and of registers named EIE0 and EIP2. The vector table has 18 entries, and the register pages name them EIE, EIE1, EIP and EIP1. The course uses the table and the register pages.",
          "Văn bản TRM nói tới \"30 interrupt sources\" và các register tên EIE0 và EIP2. Bảng vector có 18 mục, và các trang register gọi chúng là EIE, EIE1, EIP và EIP1. Khóa học theo bảng và trang register.")),
        H("Pending and polling cycles", "Pending và chu kỳ polling"),
        P("While EA = 0 or the enable bit is 0, a flag that stays set is simply pending: the moment the enable path opens, the interrupt is taken. The TRM adds a rule that matters later: the request is looked at again in every polling cycle. A level-sensitive request that goes away before it is served is not remembered (\"every polling cycle is new\", p185).",
          "Khi EA = 0 hoặc bit enable bằng 0, một cờ vẫn còn bật chỉ đơn giản là pending: ngay khi đường enable mở, interrupt được thực hiện. TRM thêm một quy tắc quan trọng về sau: yêu cầu được xét lại ở mỗi chu kỳ polling. Một yêu cầu theo mức biến mất trước khi được phục vụ thì không được ghi nhớ (\"every polling cycle is new\", p185)."),
        H("Which flags clear themselves", "Cờ nào tự xóa"),
        UL([
          L("Cleared by hardware on ISR entry: TF0, TF1, TF3, and IE0/IE1 in edge mode.", "Phần cứng tự xóa khi vào ISR: TF0, TF1, TF3, và IE0/IE1 ở edge mode."),
          L("Must be cleared by the ISR: TF2, PIF, CAPF0–2, RI/TI, WKTF, ADCF and most others. If the ISR forgets, it is entered again right after RETI, forever.", "ISR phải tự xóa: TF2, PIF, CAPF0–2, RI/TI, WKTF, ADCF và phần lớn các cờ khác. Nếu ISR quên, nó được gọi lại ngay sau RETI, mãi mãi.")
        ])
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", T0_BLACKBOX),
        CODE("c", "C · SDCC", L(
          "__sbit __at (0x8D) TF0;   __sbit __at (0x8C) TR0;   /* TCON 88H */\n__sbit __at (0xA9) ET0;   __sbit __at (0xAF) EA;    /* IE   A8H */\n__sbit __at (0x84) P0_4;\n\nvoid t0_isr(void) __interrupt(1)      /* vector 000BH = 8*1 + 3 */\n{\n    P0_4 = !P0_4;                      /* one CPL: the ISR is alive */\n}\n\n/* The ISR must be visible in the file that contains main(),\n   or SDCC will not put the LJMP at 000BH. */\n\nvoid main(void)\n{\n    boot_sequence();                   /* 08.3, includes pin_init() */\n    t0_start_blackbox();\n    /* step A: flag only        */ delay_ms(200);\n    ET0 = 1;  /* step B: enable */ delay_ms(200);\n    EA  = 1;  /* step C: global */\n    for (;;) { }\n}",
          "__sbit __at (0x8D) TF0;   __sbit __at (0x8C) TR0;   /* TCON 88H */\n__sbit __at (0xA9) ET0;   __sbit __at (0xAF) EA;    /* IE   A8H */\n__sbit __at (0x84) P0_4;\n\nvoid t0_isr(void) __interrupt(1)      /* vector 000BH = 8*1 + 3 */\n{\n    P0_4 = !P0_4;                      /* một lệnh CPL: ISR đang chạy */\n}\n\n/* ISR phải nhìn thấy được trong file chứa main(),\n   nếu không SDCC sẽ không đặt LJMP ở 000BH. */\n\nvoid main(void)\n{\n    boot_sequence();                   /* 08.3, gồm pin_init() */\n    t0_start_blackbox();\n    /* bước A: chỉ có cờ      */ delay_ms(200);\n    ET0 = 1;  /* bước B: enable */ delay_ms(200);\n    EA  = 1;  /* bước C: toàn cục */\n    for (;;) { }\n}")),
        P("Open the <code>.rst</code> or <code>.lst</code> file and find address 000BH: it must contain <code>ljmp _t0_isr</code>. If the ISR lives in another source file, its prototype with <code>__interrupt(1)</code> must be included in the file with <code>main()</code>.",
          "Mở file <code>.rst</code> hoặc <code>.lst</code> và tìm địa chỉ 000BH: nó phải chứa <code>ljmp _t0_isr</code>. Nếu ISR nằm ở file nguồn khác, prototype có <code>__interrupt(1)</code> phải được include trong file chứa <code>main()</code>."),
        CODE("pseudo", L("Polling versus interrupt", "Polling so với interrupt"), L(
          "// version P: polling\nLOOP\n  IF TF0 THEN TF0 = 0; P0.5 latch = NOT P0.5\n  busy_work(500 µs)                       // stands for the rest of the application\n\n// version I: interrupt\nISR t0: P0.4 latch = NOT P0.4\nLOOP\n  busy_work(500 µs)",
          "// phiên bản P: polling\nLOOP\n  IF TF0 THEN TF0 = 0; latch P0.5 = NOT P0.5\n  busy_work(500 µs)                       // đại diện cho phần còn lại của ứng dụng\n\n// phiên bản I: interrupt\nISR t0: latch P0.4 = NOT P0.4\nLOOP\n  busy_work(500 µs)"))
      ],
      elec: [P("Only push-pull marker pins without loads: no electrical risk. Keep P0.4 and P0.5 free of other wiring during this chapter.", "Chỉ có các chân marker push-pull không tải: không có rủi ro điện. Giữ P0.4 và P0.5 không nối gì khác trong chương này.")],
      meas: [
        TASK({
          title: L("Three steps of the chain", "Ba bước của chuỗi"), tools: ["la"],
          setup: L("Program above. Capture 1 s at 4 MS/s, trigger on the first P0.4 edge with 300 ms pre-trigger.", "Chương trình ở trên. Capture 1 s ở 4 MS/s, trigger ở cạnh P0.4 đầu tiên, pre-trigger 300 ms."),
          steps: [
            L("Find step A (no activity), step B (still none) and step C (P0.4 toggles).", "Tìm bước A (không có hoạt động), bước B (vẫn không) và bước C (P0.4 toggle)."),
            L("Measure the P0.4 period and compare with 2 × 128 µs.", "Đo chu kỳ P0.4 và so sánh với 2 × 128 µs."),
            L("Swap the order (EA first, then ET0) and capture again.", "Đổi thứ tự (EA trước, rồi ET0) và capture lại.")
          ],
          expect: L("P0.4 starts toggling only when both ET0 and EA are 1, in either order. Half-period ≈ 128 µs at 24 MHz (192 µs at 16 MHz). The first ISR comes almost immediately after the last enable: TF0 was already pending.", "P0.4 chỉ bắt đầu toggle khi cả ET0 và EA bằng 1, theo thứ tự nào cũng vậy. Nửa chu kỳ ≈ 128 µs ở 24 MHz (192 µs ở 16 MHz). ISR đầu tiên đến gần như ngay sau lệnh enable cuối: TF0 đã pending sẵn."),
          record: L("Half-period, delay from the last enable to the first P0.4 edge.", "Nửa chu kỳ, độ trễ từ lệnh enable cuối tới cạnh P0.4 đầu tiên.")
        }),
        TASK({
          title: L("Polling against interrupt", "Polling so với interrupt"), tools: ["la"],
          setup: L("Run version P, then version I. busy_work is a calibrated delay loop.", "Chạy phiên bản P, rồi phiên bản I. busy_work là vòng delay đã hiệu chỉnh."),
          steps: [L("Measure the spread of the toggle interval on P0.5 (P) and on P0.4 (I).", "Đo độ dao động của khoảng toggle trên P0.5 (P) và trên P0.4 (I).")],
          expect: L("Version P: intervals jump between about 192 and 500+ µs, and overflows are lost while busy_work runs. Version I: every interval ≈ 128 µs within a few clock cycles.", "Phiên bản P: khoảng thời gian nhảy giữa khoảng 192 và hơn 500 µs, và các lần tràn bị mất trong lúc busy_work chạy. Phiên bản I: mọi khoảng ≈ 128 µs, sai lệch chỉ vài clock."),
          record: L("Minimum and maximum interval for each version; number of missed overflows in P.", "Khoảng nhỏ nhất và lớn nhất của từng phiên bản; số lần tràn bị bỏ lỡ ở P.")
        })
      ],
      fail: [
        UL([
          L("<strong>ISR not linked to the vector.</strong> The ISR compiles, but the vector holds RETI or nothing, because the prototype was not visible in the <code>main()</code> file.", "<strong>ISR không được nối vào vector.</strong> ISR vẫn biên dịch được, nhưng vector chứa RETI hoặc không có gì, vì prototype không nhìn thấy được trong file <code>main()</code>."),
          L("<strong>Wrong number.</strong> <code>__interrupt(11)</code> instead of <code>__interrupt(1)</code> puts the jump at 005BH (ADC). Compute 8·n + 3 and check the listing.", "<strong>Sai số.</strong> <code>__interrupt(11)</code> thay vì <code>__interrupt(1)</code> đặt lệnh nhảy ở 005BH (ADC). Tính 8·n + 3 và kiểm tra listing."),
          L("<strong>Enabling before configuring.</strong> If EA and ET0 are set before the timer is set up, a stale flag fires the ISR at once.", "<strong>Enable trước khi cấu hình.</strong> Nếu EA và ET0 được bật trước khi timer được thiết lập, một cờ cũ sẽ gọi ISR ngay lập tức.")
        ])
      ],
      ts: [
        [L("P0.4 never toggles", "P0.4 không bao giờ toggle"), L("000BH in the listing; ET0 and EA in a trace", "000BH trong listing; ET0 và EA trong trace"), L("ISR not at the vector, or an enable missing", "ISR không ở vector, hoặc thiếu enable")],
        [L("Main loop stops when EA = 1", "Vòng main dừng khi EA = 1"), L("Does the ISR clear a flag that needs software clearing?", "ISR có xóa cờ cần phần mềm xóa không?"), L("ISR re-entered forever (not TF0, but e.g. TF2 later)", "ISR bị gọi lại mãi (không phải TF0, nhưng ví dụ TF2 về sau)")],
        [L("Program restarts when EA = 1", "Chương trình chạy lại khi EA = 1"), L("Vector of another enabled source", "Vector của nguồn khác đang được enable"), L("Enabled source without an ISR: vector empty, execution falls into code at 0000H", "Nguồn được enable nhưng không có ISR: vector trống, CPU chạy vào code ở 0000H")]
      ],
      refl: [
        L("Which events in your future application can tolerate polling, and which cannot?", "Những sự kiện nào trong ứng dụng tương lai của bạn chấp nhận được polling, và những sự kiện nào thì không?"),
        L("Why does a flag that needs software clearing make the ISR responsible for more than its own work?", "Vì sao cờ cần phần mềm xóa khiến ISR phải chịu trách nhiệm nhiều hơn công việc của chính nó?")
      ],
      exer: [
        { lvl: "b", v: L("For each of INT1, Pin, Timer3 and WKT, write the SDCC prototype and the vector address.", "Với mỗi nguồn INT1, Pin, Timer3 và WKT, viết prototype SDCC và địa chỉ vector.") },
        { lvl: "c", v: L("Enable ET1 and EA without writing a Timer1 ISR. Predict, then observe, what happens when Timer1 overflows.", "Bật ET1 và EA mà không viết ISR cho Timer1. Dự đoán, rồi quan sát, chuyện gì xảy ra khi Timer1 tràn.") },
        { lvl: "x", v: L("Fill every unused vector with a handler that writes its own number to the trace port and halts. Use it as a safety net for the rest of the course.", "Điền mọi vector chưa dùng bằng một handler ghi số của chính nó ra cổng trace rồi dừng. Dùng nó làm lưới an toàn cho phần còn lại của khóa học.") }
      ]
    },

    /* ================================================================ 12.2 */
    {
      id: "l12-2", num: "12.2", h: 3,
      title: L("What happens on entry and exit: LCALL, prologue and RETI", "Chuyện gì xảy ra khi vào và ra: LCALL, prologue và RETI"),
      kw: ["LCALL", "RETI", "RET", "prologue", "epilogue", "PSW", "register bank", "__using", "__naked", "context save", "stack"],
      tools: ["la"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la"], per: ["intc", "t01", "mem"], pins: ["P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("The hardware does very little when it takes an interrupt: it pushes the program counter and jumps. Everything else that keeps the interrupted code safe, such as saving ACC, PSW and the working registers, is code that the compiler writes into the ISR prologue. This lesson reads that code, measures what it costs, and shows the two classic ways to break the return path.",
          "Phần cứng làm rất ít khi nhận một interrupt: nó push program counter và nhảy. Mọi thứ khác để giữ an toàn cho đoạn code bị ngắt, như lưu ACC, PSW và các thanh ghi làm việc, là code mà compiler viết vào prologue của ISR. Lesson này đọc đoạn code đó, đo chi phí của nó, và cho thấy hai cách kinh điển làm hỏng đường quay về.")
      ],
      objectives: [
        L("List what the hardware saves (PC only) and what the SDCC prologue saves.", "Liệt kê những gì phần cứng lưu (chỉ PC) và những gì prologue của SDCC lưu."),
        L("Measure prologue and epilogue time with markers and relate it to the instruction table.", "Đo thời gian prologue và epilogue bằng marker và đối chiếu với bảng lệnh."),
        L("Use <code>__using(n)</code> and see the saving; know when it is unsafe.", "Dùng <code>__using(n)</code> và thấy phần tiết kiệm; biết khi nào nó không an toàn."),
        L("Explain why RETI and not RET must end an ISR.", "Giải thích vì sao ISR phải kết thúc bằng RETI chứ không phải RET.")
      ],
      prereq: { req: ["l12-1", "l05-3"], note: [] },
      scope: [
        { d: "TRM", s: "6.2.4 Interrupt System", p: "185–186", what: L("Hardware LCALL pushes PC only; PSW is not saved; RETI restores the priority state.", "LCALL phần cứng chỉ push PC; PSW không được lưu; RETI khôi phục trạng thái ưu tiên.") },
        { d: "TRM", s: "Instruction set table", p: "355–357", what: L("PUSH 4, POP 3, LCALL 4, LJMP 4, RETI 5 clocks.", "PUSH 4, POP 3, LCALL 4, LJMP 4, RETI 5 clock.") },
        { d: "SDCC", s: "SDCC manual: interrupt service routines, __using, __naked", p: "", what: L("What the compiler saves and when.", "Compiler lưu gì và khi nào.") }
      ],
      hwNote: [P("Same pins as 12.1.", "Cùng các chân như 12.1.")],
      extNote: [P("Logic analyzer at 24 MS/s or faster (41.7 ns per sample); one clock at 24 MHz is also 41.7 ns, so one clock is one sample: use the scope when a single clock matters.", "Logic analyzer ở 24 MS/s hoặc nhanh hơn (41.7 ns mỗi mẫu); một clock ở 24 MHz cũng là 41.7 ns, tức một clock bằng một mẫu: dùng oscilloscope khi cần phân giải từng clock.")],
      theory: [
        H("Hardware part", "Phần phần cứng"),
        P("On acceptance the CPU pushes the 16-bit PC (2 bytes of stack) and loads the vector address. It does not save PSW, ACC or any register. It also records internally which priority level is now active. RETI pops the PC and clears that record; RET pops the PC only, so the CPU still believes it is inside an ISR of that level and blocks every further interrupt of the same or lower level (TRM p185).",
          "Khi chấp nhận interrupt, CPU push PC 16 bit (2 byte stack) và nạp địa chỉ vector. Nó không lưu PSW, ACC hay thanh ghi nào. Nó cũng ghi nhận bên trong mức ưu tiên nào đang hoạt động. RETI pop PC và xóa ghi nhận đó; RET chỉ pop PC, nên CPU vẫn tin rằng nó đang ở trong một ISR của mức đó và chặn mọi interrupt khác cùng mức hoặc thấp hơn (TRM p185)."),
        H("Compiler part", "Phần compiler"),
        P("SDCC saves what the ISR body may change. A body that only toggles a bit with CPL needs nothing. A body that does arithmetic saves ACC, B, DPL, DPH and PSW, and switches to register bank 0 unless told otherwise. A body that calls a function saves R0–R7 as well, because the compiler cannot see which registers the callee uses. Each PUSH is 4 clocks and each POP 3 clocks, so a full save costs 13 pushes and 13 pops: about 91 clocks, 3.8 µs at 24 MHz (5.7 µs at 16 MHz).",
          "SDCC lưu những gì thân ISR có thể thay đổi. Thân ISR chỉ toggle một bit bằng CPL thì không cần lưu gì. Thân ISR có tính toán thì lưu ACC, B, DPL, DPH và PSW, và chuyển sang register bank 0 nếu không được chỉ định khác. Thân ISR có gọi hàm thì lưu thêm R0–R7, vì compiler không biết hàm được gọi dùng thanh ghi nào. Mỗi PUSH tốn 4 clock và mỗi POP 3 clock, nên lưu đầy đủ tốn 13 lần push và 13 lần pop: khoảng 91 clock, 3.8 µs ở 24 MHz (5.7 µs ở 16 MHz)."),
        TBL([L("ISR body", "Thân ISR"), L("Typical SDCC save", "SDCC thường lưu"), L("Approx. overhead", "Chi phí xấp xỉ")], [
          [L("<code>P0_4 = !P0_4;</code>", "<code>P0_4 = !P0_4;</code>"), L("nothing", "không lưu gì"), L("LJMP + RETI ≈ 9 clk", "LJMP + RETI ≈ 9 clk")],
          [L("<code>count++;</code> (8-bit)", "<code>count++;</code> (8 bit)"), L("often nothing (INC direct)", "thường không lưu (INC direct)"), "≈ 9–13 clk"],
          [L("16-bit arithmetic", "Tính toán 16 bit"), "ACC, PSW, R6/R7 …", "≈ 30–50 clk"],
          [L("calls a function", "gọi một hàm"), "ACC, B, DPL, DPH, PSW, R0–R7", "≈ 100 clk"]
        ], "reg-table"),
        P("Always confirm with the listing: the numbers above are what to expect, not a promise of the compiler.", "Luôn xác nhận bằng listing: các con số trên là điều có thể dự đoán, không phải lời hứa của compiler."),
        H("Register banks", "Register bank"),
        P("<code>__using(1)</code> makes the ISR switch PSW to bank 1 instead of pushing R0–R7. It is fast, but it is safe only if no other code that can run at the same time uses bank 1, and only if every function the ISR calls was compiled for bank 1. Two ISRs of different priority must never share a bank: the higher one would overwrite the lower one's registers.",
          "<code>__using(1)</code> làm ISR chuyển PSW sang bank 1 thay vì push R0–R7. Cách này nhanh, nhưng chỉ an toàn nếu không có code nào khác có thể chạy cùng lúc dùng bank 1, và chỉ khi mọi hàm ISR gọi đều được biên dịch cho bank 1. Hai ISR khác mức ưu tiên không bao giờ được dùng chung bank: ISR mức cao sẽ ghi đè thanh ghi của ISR mức thấp."),
        NOTE("bad", L("Never end an ISR with RET", "Không bao giờ kết thúc ISR bằng RET"), L("A <code>__naked</code> ISR written in assembly must end with <code>reti</code>. With <code>ret</code> the program seems to work once, then that interrupt and every lower-priority interrupt stop for good.", "ISR <code>__naked</code> viết bằng assembly phải kết thúc bằng <code>reti</code>. Với <code>ret</code>, chương trình có vẻ chạy được một lần, rồi interrupt đó và mọi interrupt có ưu tiên thấp hơn dừng vĩnh viễn."))
      ],
      fw: [
        CODE("c", L("C · SDCC: three ISR bodies", "C · SDCC: ba thân ISR"), L(
          "volatile uint16_t n16;\n\nvoid t0_isr(void) __interrupt(1)\n{\n    P0_5 = 1;                 /* first statement: entry marker      */\n#if BODY == 1\n    P0_4 = !P0_4;\n#elif BODY == 2\n    n16 += 3;                 /* 16-bit arithmetic                  */\n#else\n    helper();                 /* a call: forces a full save        */\n#endif\n    P0_5 = 0;                 /* last statement: exit marker        */\n}",
          "volatile uint16_t n16;\n\nvoid t0_isr(void) __interrupt(1)\n{\n    P0_5 = 1;                 /* lệnh đầu: marker vào               */\n#if BODY == 1\n    P0_4 = !P0_4;\n#elif BODY == 2\n    n16 += 3;                 /* tính toán 16 bit                   */\n#else\n    helper();                 /* một lời gọi: buộc lưu đầy đủ      */\n#endif\n    P0_5 = 0;                 /* lệnh cuối: marker ra               */\n}")),
        CODE("asm", L("A naked ISR and the bug", "ISR naked và bug"), L(
          "_t0_naked:                 ; void t0_naked(void) __interrupt(1) __naked\n        cpl  _P0_4          ; 4 clk, touches no register\n        reti                ; 5 clk; with 'ret' here the next T0 interrupt never comes",
          "_t0_naked:                 ; void t0_naked(void) __interrupt(1) __naked\n        cpl  _P0_4          ; 4 clk, không đụng thanh ghi nào\n        reti                ; 5 clk; nếu là 'ret' thì interrupt T0 tiếp theo không bao giờ tới")),
        P("To see the hidden cost, the main loop toggles P0.0 continuously. Every gap in that square wave is time stolen by the interrupt: hardware LCALL, LJMP, prologue, body, epilogue and RETI. The P0.5 pulse shows only the body; the difference between the gap and the P0.5 pulse is the overhead.",
          "Để thấy chi phí ẩn, vòng main liên tục toggle P0.0. Mỗi khoảng hở trong sóng vuông đó là thời gian interrupt lấy đi: LCALL phần cứng, LJMP, prologue, thân, epilogue và RETI. Xung P0.5 chỉ thể hiện phần thân; hiệu giữa khoảng hở và xung P0.5 là chi phí phụ.")
      ],
      elec: [P("No new wiring.", "Không có đấu nối mới.")],
      meas: [
        TASK({
          title: L("Cost of three bodies", "Chi phí của ba thân ISR"), tools: ["la"],
          setup: L("Main: <code>for(;;) P0_0 = !P0_0;</code>. Build with BODY = 1, 2, 3. Capture at 24 MS/s; trigger on P0.5 rising.", "Main: <code>for(;;) P0_0 = !P0_0;</code>. Build với BODY = 1, 2, 3. Capture ở 24 MS/s; trigger ở cạnh lên của P0.5."),
          steps: [
            L("For each build, count PUSH and POP in the listing.", "Với mỗi bản build, đếm số PUSH và POP trong listing."),
            L("Measure the gap in P0.0 and the width of the P0.5 pulse.", "Đo khoảng hở trên P0.0 và độ rộng xung P0.5."),
            L("Predict the gap from the instruction table, then compare.", "Dự đoán khoảng hở từ bảng lệnh, rồi so sánh.")
          ],
          expect: L("The gap grows from about 1–2 µs (BODY 1) to several µs (BODY 3). Measured and predicted gaps agree within a few clocks.", "Khoảng hở tăng từ khoảng 1–2 µs (BODY 1) lên vài µs (BODY 3). Khoảng hở đo được và dự đoán khớp nhau trong vòng vài clock."),
          record: L("Pushes, pops, predicted and measured gap per build.", "Số push, pop, khoảng hở dự đoán và đo được cho mỗi bản build.")
        }),
        TASK({
          title: L("__using and the RET bug", "__using và bug RET"), tools: ["la"],
          setup: L("BODY 3 with <code>__using(1)</code>; then the naked ISR with <code>ret</code> instead of <code>reti</code>.", "BODY 3 với <code>__using(1)</code>; rồi ISR naked với <code>ret</code> thay vì <code>reti</code>."),
          steps: [L("Measure the new gap; then capture the naked RET version for 10 ms.", "Đo khoảng hở mới; rồi capture phiên bản naked dùng RET trong 10 ms.")],
          expect: L("<code>__using(1)</code> removes the R0–R7 pushes and pops (about 56 clocks less). With RET, P0.4 toggles exactly once and never again, while the main loop keeps running.", "<code>__using(1)</code> bỏ các lần push và pop R0–R7 (ít hơn khoảng 56 clock). Với RET, P0.4 toggle đúng một lần rồi không bao giờ nữa, trong khi vòng main vẫn chạy."),
          record: L("Gap with and without <code>__using(1)</code>; number of toggles with RET.", "Khoảng hở có và không có <code>__using(1)</code>; số lần toggle với RET.")
        })
      ],
      fail: [
        UL([
          L("<strong>Two ISRs on one bank.</strong> Works until the higher one preempts the lower one, then corrupts it at random.", "<strong>Hai ISR dùng chung một bank.</strong> Chạy được cho tới khi ISR mức cao chen ngang ISR mức thấp, rồi làm hỏng nó một cách ngẫu nhiên."),
          L("<strong>Stack budget forgotten.</strong> Each nesting level adds PC (2) plus the prologue (up to 13 bytes). Add this to the 05.3 stack measurement.", "<strong>Quên ngân sách stack.</strong> Mỗi mức lồng thêm PC (2) cộng prologue (tới 13 byte). Cộng phần này vào phép đo stack ở 05.3."),
          L("<strong>Naked ISR that touches ACC or PSW.</strong> An <code>add</code> or <code>cjne</code> in a naked ISR changes the flags of the interrupted code.", "<strong>ISR naked đụng tới ACC hoặc PSW.</strong> Một lệnh <code>add</code> hoặc <code>cjne</code> trong ISR naked làm thay đổi cờ của đoạn code bị ngắt.")
        ])
      ],
      ts: [
        [L("Interrupt works once only", "Interrupt chỉ chạy một lần"), L("Last instruction of the ISR in the listing", "Lệnh cuối của ISR trong listing"), L("RET instead of RETI", "RET thay vì RETI")],
        [L("Main loop variables change at random", "Biến của vòng main thay đổi ngẫu nhiên"), L("Prologue, <code>__using</code>, naked ISRs", "Prologue, <code>__using</code>, ISR naked"), L("A register not saved", "Một thanh ghi không được lưu")]
      ],
      refl: [
        L("How many bytes of stack does your worst case now need, counting one nesting level?", "Trường hợp xấu nhất của bạn giờ cần bao nhiêu byte stack, tính cả một mức lồng?"),
        L("When is it worth writing an ISR in assembly?", "Khi nào đáng viết ISR bằng assembly?")
      ],
      exer: [
        { lvl: "b", v: L("Annotate the listing of BODY 2: mark every instruction as hardware, prologue, body or epilogue, with its clocks.", "Chú thích listing của BODY 2: đánh dấu mỗi lệnh là phần cứng, prologue, thân hay epilogue, kèm số clock.") },
        { lvl: "c", v: L("Rewrite BODY 3 so that it does not call a function, and measure the saving.", "Viết lại BODY 3 để không gọi hàm, và đo phần tiết kiệm.") },
        { lvl: "x", v: L("Use the stack paint of 05.3 to measure the deepest stack while Timer0 interrupts run during the main program.", "Dùng kỹ thuật tô stack của 05.3 để đo độ sâu stack lớn nhất khi interrupt Timer0 chạy trong lúc chương trình main hoạt động.") }
      ]
    },

    /* ================================================================ 12.3 */
    {
      id: "l12-3", num: "12.3", h: 3,
      title: L("Interrupt latency and jitter", "Interrupt latency và jitter"),
      kw: ["latency", "jitter", "5 clocks", "16 clocks", "longest instruction", "MOVX", "critical section", "EA", "software-pended flag"],
      tools: ["la", "osc"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la", "osc"], per: ["intc", "t01"], pins: ["P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Latency is the time from the moment a flag is set to the first instruction of the ISR. On the MS51 it is at least 5 clocks and normally at most 16, but code that disables interrupts can stretch it without limit. This lesson sets the flag by software at a known instant, measures the latency with a naked ISR, and then makes it worse on purpose with long instructions and critical sections.",
          "Latency là thời gian từ lúc cờ được bật tới lệnh đầu tiên của ISR. Trên MS51, latency tối thiểu là 5 clock và thường tối đa là 16, nhưng code tắt interrupt có thể kéo dài nó không giới hạn. Lesson này bật cờ bằng phần mềm tại thời điểm biết trước, đo latency bằng một ISR naked, rồi cố tình làm nó tệ hơn bằng các lệnh dài và critical section.")
      ],
      objectives: [
        L("Compute minimum and maximum latency from the TRM rules.", "Tính latency tối thiểu và tối đa từ các quy tắc của TRM."),
        L("Measure latency and its spread (jitter) with a software-pended flag.", "Đo latency và độ dao động (jitter) bằng một cờ được bật bởi phần mềm."),
        L("Show how a critical section adds directly to the worst-case latency.", "Cho thấy critical section cộng thẳng vào latency trường hợp xấu nhất."),
        L("State a latency budget for the rest of the course.", "Đặt ngân sách latency cho phần còn lại của khóa học.")
      ],
      prereq: { req: ["l12-2", "l07-3"], note: [] },
      scope: [
        { d: "TRM", s: "6.2.4 Interrupt latency", p: "186", what: L("Minimum 5 clocks; maximum 16 = RETI 5 + longest instruction 6 + 1 + LCALL 4.", "Tối thiểu 5 clock; tối đa 16 = RETI 5 + lệnh dài nhất 6 + 1 + LCALL 4.") },
        { d: "TRM", s: "6.2.4 Interrupt System", p: "185", what: L("No LCALL right after a write to IE/IP registers or after RETI.", "Không LCALL ngay sau lệnh ghi register IE/IP hoặc sau RETI.") },
        { d: "TRM", s: "Instruction set table", p: "355–357", what: L("SETB/CLR bit 4, NOP 1, MUL/DIV 4, MOVX @Ri,A 6 clocks.", "SETB/CLR bit 4, NOP 1, MUL/DIV 4, MOVX @Ri,A 6 clock.") }
      ],
      hwNote: [P("Same pins as 12.1.", "Cùng các chân như 12.1.")],
      extNote: [P("Oscilloscope CH1 on P0.5, CH2 on P0.4, for single-clock resolution; the logic analyzer for long statistics.", "Oscilloscope CH1 trên P0.5, CH2 trên P0.4, để có độ phân giải một clock; logic analyzer cho thống kê dài.")],
      theory: [
        H("Where the clocks go", "Các clock đi đâu"),
        P("The interrupt is detected at the end of an instruction. If the current instruction is the last one, 1 clock of detection and a 4-clock hardware LCALL follow: 5 clocks. If the flag rises just after the start of a long instruction, the CPU must finish it first (MOVX @Ri,A: 6 clocks). If the CPU is executing a RETI, or an instruction that writes IE or IP, one more instruction must run before the LCALL. Together: 5 (RETI) + 6 + 1 + 4 = 16 clocks, 0.67 µs at 24 MHz (1.0 µs at 16 MHz).",
          "Interrupt được phát hiện ở cuối một lệnh. Nếu lệnh hiện tại là lệnh cuối, tiếp theo là 1 clock phát hiện và LCALL phần cứng 4 clock: 5 clock. Nếu cờ lên ngay sau khi một lệnh dài bắt đầu, CPU phải hoàn thành lệnh đó trước (MOVX @Ri,A: 6 clock). Nếu CPU đang thực hiện RETI, hoặc một lệnh ghi IE hay IP, phải chạy thêm một lệnh nữa trước LCALL. Cộng lại: 5 (RETI) + 6 + 1 + 4 = 16 clock, 0.67 µs ở 24 MHz (1.0 µs ở 16 MHz)."),
        P("This is the hardware part only. To reach your first C statement add the vector LJMP (4) and the prologue (lesson 12.2). And all of it assumes the interrupt is allowed: while EA = 0, while a higher or equal priority ISR runs, the request waits.",
          "Đây chỉ là phần phần cứng. Để tới lệnh C đầu tiên của bạn, cộng thêm LJMP ở vector (4) và prologue (lesson 12.2). Và tất cả giả định interrupt được phép: khi EA = 0, khi một ISR cùng mức hoặc cao hơn đang chạy, yêu cầu phải chờ."),
        H("A measurable trigger", "Một trigger đo được"),
        P("TF0 can be written by software. Setting it while ET0 and EA are 1 requests the interrupt at a known instant. The main loop raises P0.5 with <code>setb</code> and sets TF0 with the next <code>setb</code>; a naked ISR lowers P0.5 with <code>clr</code>. Both pin instructions are of the same type, so their own delay to the pin cancels out.",
          "TF0 có thể được ghi bằng phần mềm. Bật nó khi ET0 và EA bằng 1 sẽ yêu cầu interrupt tại thời điểm biết trước. Vòng main nâng P0.5 bằng <code>setb</code> và bật TF0 bằng lệnh <code>setb</code> tiếp theo; một ISR naked hạ P0.5 bằng <code>clr</code>. Cả hai lệnh tác động chân cùng loại, nên độ trễ riêng tới chân của chúng triệt tiêu nhau."),
        TBL([L("Segment", "Đoạn"), L("Clocks", "Clock")], [
          [L("<code>setb TF0</code> after the P0.5 edge", "<code>setb TF0</code> sau cạnh P0.5"), "4"],
          [L("Detection + hardware LCALL", "Phát hiện + LCALL phần cứng"), "5"],
          [L("<code>ljmp</code> at 000BH", "<code>ljmp</code> ở 000BH"), "4"],
          [L("<code>clr _P0_5</code> until the pin moves", "<code>clr _P0_5</code> tới khi chân đổi"), "4"],
          [L("Predicted P0.5 pulse", "Xung P0.5 dự đoán"), L("≈ 17 clk = 0.71 µs at 24 MHz (1.06 µs at 16 MHz)", "≈ 17 clk = 0.71 µs ở 24 MHz (1.06 µs ở 16 MHz)")]
        ], "reg-table"),
        P("The exact count depends on the moment within an instruction when the flag counts as set, so expect ±1–2 clocks. That is what the measurement is for.",
          "Con số chính xác phụ thuộc vào thời điểm trong một lệnh mà cờ được tính là đã bật, nên dự kiến sai lệch ±1–2 clock. Phép đo dùng để làm rõ điều đó.")
      ],
      fw: [
        CODE("asm", "ASM (SDCC inline)", L(
          "_t0_naked:                    ; __interrupt(1) __naked\n        clr   _P0_5            ; 4 clk\n        reti\n\nloop:   setb  _P0_5            ; start of measurement\n        setb  _TF0             ; request the interrupt\n        nop                    ; landing instructions (vary these)\n        nop\n        mov   r7,#200          ; wait about 33 µs\n1$:     djnz  r7,1$\n        sjmp  loop",
          "_t0_naked:                    ; __interrupt(1) __naked\n        clr   _P0_5            ; 4 clk\n        reti\n\nloop:   setb  _P0_5            ; bắt đầu phép đo\n        setb  _TF0             ; yêu cầu interrupt\n        nop                    ; các lệnh \"hạ cánh\" (thay đổi chúng)\n        nop\n        mov   r7,#200          ; chờ khoảng 33 µs\n1$:     djnz  r7,1$\n        sjmp  loop")),
        P("Timer0 itself is stopped (TR0 = 0) so that only the software request is present.", "Bản thân Timer0 bị dừng (TR0 = 0) để chỉ còn yêu cầu từ phần mềm."),
        CODE("pseudo", L("Jitter experiment", "Thí nghiệm jitter"), L(
          "// Timer0 runs freely (mode 2, 128 µs); naked ISR: CPL P0.4\n// variant A  main: LOOP nop\n// variant B  main: LOOP movx @r0,a; mul ab; div ab        // long instructions\n// variant C  main: LOOP CRITICAL_BEGIN; WAIT 20 µs; CRITICAL_END; WAIT 7 µs\n// measure the spread of the P0.4 half-period in each variant",
          "// Timer0 chạy tự do (mode 2, 128 µs); ISR naked: CPL P0.4\n// biến thể A  main: LOOP nop\n// biến thể B  main: LOOP movx @r0,a; mul ab; div ab        // các lệnh dài\n// biến thể C  main: LOOP CRITICAL_BEGIN; WAIT 20 µs; CRITICAL_END; WAIT 7 µs\n// đo độ dao động nửa chu kỳ P0.4 ở mỗi biến thể"))
      ],
      elec: [P("No new wiring.", "Không có đấu nối mới.")],
      meas: [
        TASK({
          title: L("Hardware latency", "Latency phần cứng"), tools: ["osc"],
          setup: L("Program above. CH1 on P0.5, 500 ns/div, trigger rising edge. Note FSYS from Ch 06.", "Chương trình ở trên. CH1 trên P0.5, 500 ns/div, trigger cạnh lên. Ghi lại FSYS từ Ch 06."),
          steps: [
            L("Measure the P0.5 pulse width; convert to clocks.", "Đo độ rộng xung P0.5; đổi ra số clock."),
            L("Replace the landing NOPs by <code>movx @r0,a</code> and by <code>mul ab</code>; measure again.", "Thay các NOP hạ cánh bằng <code>movx @r0,a</code> và bằng <code>mul ab</code>; đo lại.")
          ],
          expect: L("About 17 clocks with NOPs. A landing instruction that is still executing when the flag is seen adds its remaining clocks.", "Khoảng 17 clock với NOP. Lệnh hạ cánh còn đang thực hiện khi cờ được nhận thấy sẽ cộng thêm số clock còn lại của nó."),
          record: L("Pulse width in ns and clocks per landing instruction.", "Độ rộng xung theo ns và theo clock cho mỗi lệnh hạ cánh.")
        }),
        TASK({
          title: L("Jitter A, B, C", "Jitter A, B, C"), tools: ["la"],
          setup: L("Three builds of the jitter experiment. Capture 1 s at 24 MS/s; export the P0.4 edge times.", "Ba bản build của thí nghiệm jitter. Capture 1 s ở 24 MS/s; xuất thời điểm các cạnh P0.4."),
          steps: [L("Compute minimum, maximum and spread of the half-period for each build.", "Tính giá trị nhỏ nhất, lớn nhất và độ dao động của nửa chu kỳ cho mỗi bản build.")],
          expect: L("A: spread of a few samples. B: up to about 6 clocks more. C: up to about 20 µs: the critical section dominates everything.", "A: dao động vài mẫu. B: thêm tới khoảng 6 clock. C: tới khoảng 20 µs: critical section lấn át mọi thứ."),
          record: L("Spread per build; your latency budget.", "Độ dao động cho mỗi bản build; ngân sách latency của bạn.")
        })
      ],
      fail: [
        UL([
          L("<strong>Measuring to the C statement.</strong> Including the prologue in \"latency\" hides how much is hardware and how much is your code.", "<strong>Đo tới lệnh C.</strong> Gộp prologue vào \"latency\" che mất phần nào do phần cứng và phần nào do code của bạn."),
          L("<strong>Long critical sections.</strong> A critical section around a trace message (hundreds of µs) delays every interrupt by that much.", "<strong>Critical section dài.</strong> Một critical section bao quanh thông điệp trace (hàng trăm µs) làm trễ mọi interrupt đúng chừng đó.")
        ])
      ],
      ts: [
        [L("Pulse much longer than 1 µs", "Xung dài hơn nhiều so với 1 µs"), L("Is the ISR naked? Is EA = 1 before the test?", "ISR có naked không? EA có bằng 1 trước phép thử không?"), L("Prologue included or interrupt held off", "Có prologue, hoặc interrupt bị chặn")],
        [L("P0.5 never falls", "P0.5 không bao giờ xuống"), L("ET0, EA; vector 000BH", "ET0, EA; vector 000BH"), L("Interrupt not enabled", "Interrupt chưa được enable")]
      ],
      refl: [
        L("Which code in Parts I–III ran with EA = 0, and for how long?", "Code nào ở Part I–III chạy với EA = 0, và trong bao lâu?"),
        L("Define the latency budget you will promise for a 1 ms tick ISR.", "Xác định ngân sách latency bạn sẽ cam kết cho một ISR tick 1 ms.")
      ],
      exer: [
        { lvl: "b", v: L("Compute the worst-case hardware latency at 24 MHz and at 16 MHz / CKDIV 2.", "Tính latency phần cứng trường hợp xấu nhất ở 24 MHz và ở 16 MHz / CKDIV 2.") },
        { lvl: "c", v: L("Place the <code>setb TF0</code> right after an <code>orl IE,#…</code> and show the extra instruction rule.", "Đặt <code>setb TF0</code> ngay sau một lệnh <code>orl IE,#…</code> và cho thấy quy tắc thêm một lệnh.") },
        { lvl: "x", v: L("Measure a histogram of 10 000 latencies with the analyzer export and a short script.", "Đo histogram của 10 000 lần latency bằng dữ liệu xuất từ logic analyzer và một script ngắn.") }
      ]
    },

    /* ================================================================ 12.4 */
    {
      id: "l12-4", num: "12.4", h: 3,
      title: L("Four priority levels and preemption", "Bốn mức ưu tiên và preemption"),
      kw: ["priority", "IP", "IPH", "EIP", "EIPH", "EIP1", "EIPH1", "preemption", "nesting", "natural priority", "starvation"],
      tools: ["la"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la"], per: ["intc", "t01", "sfr"], pins: ["P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("When two requests arrive together, or a new one arrives while an ISR runs, the priority logic decides. Each source has a 2-bit level, 0 (lowest) to 3, split over an IP-type and an IPH-type register. A higher level preempts a running lower one; inside one level the fixed natural order only breaks ties. This lesson builds two timer interrupts with long ISRs and makes preemption visible.",
          "Khi hai yêu cầu đến cùng lúc, hoặc một yêu cầu mới đến khi đang chạy ISR, logic ưu tiên quyết định. Mỗi nguồn có một mức 2 bit, từ 0 (thấp nhất) tới 3, chia trên một register loại IP và một register loại IPH. Mức cao hơn chen ngang mức thấp hơn đang chạy; trong cùng một mức, thứ tự tự nhiên cố định chỉ dùng để phân xử khi trùng. Lesson này tạo hai interrupt timer với ISR dài và làm preemption hiện lên."),
        FIG("preempt", null, L("A level-1 ISR preempts a level-0 ISR; requests of the same level wait (TRM p185–186).", "ISR mức 1 chen ngang ISR mức 0; yêu cầu cùng mức phải chờ (TRM p185–186)."))
      ],
      objectives: [
        L("Set the priority of any source in the right register pair, including paged ones.", "Đặt mức ưu tiên cho mọi nguồn trong đúng cặp register, kể cả các register có page."),
        L("Show preemption and its absence on the analyzer.", "Thể hiện preemption và trường hợp không có preemption trên logic analyzer."),
        L("Distinguish natural priority (tie-break) from priority levels (preemption).", "Phân biệt ưu tiên tự nhiên (phân xử khi trùng) với mức ưu tiên (preemption)."),
        L("Spot starvation: a lower ISR delayed indefinitely by a busy higher one.", "Nhận ra starvation: ISR mức thấp bị trì hoãn vô hạn bởi ISR mức cao bận rộn.")
      ],
      prereq: { req: ["l12-3", "l07-1"], note: [] },
      scope: [
        { d: "TRM", s: "Table 6.2-2 Priority level setting", p: "185", what: L("IPH.x : IP.x = 00 level 0 (lowest) … 11 level 3 (highest).", "IPH.x : IP.x = 00 mức 0 (thấp nhất) … 11 mức 3 (cao nhất).") },
        { d: "TRM", s: "Table 6.2-3 Natural priority", p: "186", what: L("INT0 first … WKT last.", "INT0 đầu … WKT cuối.") },
        { d: "TRM", s: "IP, IPH, EIP, EIPH, EIP1, EIPH1", p: "219–224", what: L("Addresses and pages.", "Địa chỉ và page.") }
      ],
      hwNote: [P("P0.4 marks the low-priority ISR, P0.5 the high-priority ISR.", "P0.4 đánh dấu ISR mức thấp, P0.5 đánh dấu ISR mức cao.")],
      extNote: [P("Logic analyzer, 4 MS/s, 100 ms capture.", "Logic analyzer, 4 MS/s, capture 100 ms.")],
      theory: [
        H("Where the bits are", "Các bit nằm ở đâu"),
        PRIO,
        NOTE("warn", L("Paged priority registers", "Register ưu tiên có page"), L("IPH, EIP1 and EIPH1 are on page 0 only; on page 1 the same addresses are other registers. Write them with SFRS = 0, the default after reset, and never from code that may run while page 1 is selected (lesson 07.3).", "IPH, EIP1 và EIPH1 chỉ có ở page 0; ở page 1 các địa chỉ đó là register khác. Ghi chúng khi SFRS = 0, mặc định sau reset, và không bao giờ ghi từ code có thể chạy khi page 1 đang được chọn (lesson 07.3).")),
        NOTE("warn", L("Document inconsistency M30", "Mâu thuẫn tài liệu M30"), L("The IPH bit descriptions name the bits PADC and PBOD, the register box says PADCH and PBODH; the EIP description skips bit 1 (PPI); one row of Table 6.2-3 lacks the SPI name and vector. The course uses the register boxes and the vector table.", "Phần mô tả bit IPH gọi các bit là PADC và PBOD, hộp register ghi PADCH và PBODH; phần mô tả EIP bỏ qua bit 1 (PPI); một dòng của Table 6.2-3 thiếu tên SPI và vector. Khóa học theo hộp register và bảng vector.")),
        H("Rules", "Quy tắc"),
        UL([
          L("An ISR can be preempted only by a request of a <strong>strictly higher</strong> level.", "Một ISR chỉ bị chen ngang bởi yêu cầu có mức <strong>cao hơn hẳn</strong>."),
          L("Requests of the same or lower level wait until RETI, then the highest pending request wins; among equal levels, natural priority decides.", "Yêu cầu cùng mức hoặc thấp hơn phải chờ tới RETI, rồi yêu cầu pending có mức cao nhất thắng; trong các mức bằng nhau, ưu tiên tự nhiên quyết định."),
          L("After every RETI at least one instruction of the interrupted code runs before the next ISR, so main always makes progress, however slowly.", "Sau mỗi RETI, ít nhất một lệnh của đoạn code bị ngắt được chạy trước ISR tiếp theo, nên main luôn tiến lên được, dù chậm."),
          L("A flag that is set again while its ISR still runs is served once afterwards; two events during one ISR are seen as one.", "Một cờ bị bật lại khi ISR của nó còn đang chạy sẽ được phục vụ một lần sau đó; hai sự kiện trong lúc một ISR chạy được coi như một.")
        ])
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "// Timer0: mode 2, overflow every 128 µs    -> ISR A: P0.4 = 1; WAIT 80 µs;  P0.4 = 0\n// Timer1: mode 2, overflow every 106.5 µs  -> ISR B: P0.5 = 1; WAIT 10 µs;  P0.5 = 0\n// (TH1 = 256 - 213 at FSYS/12; Ch 14 explains)\n\nCASE experiment OF\n  1: PT0 = 0; PT1 = 0                         // both level 0\n  2: PT1 = 1                                  // Timer1 level 1: preempts A\n  3: PT0 = 1; PT1 = 0                         // Timer0 level 1: B waits\n  4: PT0H = 1; PT0 = 1; PT1 = 1               // levels 3 and 1 (IPH on page 0)\nEA = 1\nLOOP: P0.0 = NOT P0.0                         // main progress",
          "// Timer0: mode 2, tràn mỗi 128 µs    -> ISR A: P0.4 = 1; WAIT 80 µs;  P0.4 = 0\n// Timer1: mode 2, tràn mỗi 106.5 µs  -> ISR B: P0.5 = 1; WAIT 10 µs;  P0.5 = 0\n// (TH1 = 256 - 213 ở FSYS/12; Ch 14 giải thích)\n\nCASE experiment OF\n  1: PT0 = 0; PT1 = 0                         // cả hai mức 0\n  2: PT1 = 1                                  // Timer1 mức 1: chen ngang A\n  3: PT0 = 1; PT1 = 0                         // Timer0 mức 1: B phải chờ\n  4: PT0H = 1; PT0 = 1; PT1 = 1               // mức 3 và 1 (IPH ở page 0)\nEA = 1\nLOOP: latch P0.0 = NOT P0.0                   // tiến độ của main")),
        CODE("c", "C · SDCC", L(
          "__sbit __at (0xB9) PT0;   __sbit __at (0xBB) PT1;   /* IP B8H, bit-addressable */\n__sfr  __at (0xB7) IPH;                              /* page 0 */\n\nvoid set_prio_t0(uint8_t level)      /* level 0..3 */\n{\n    PT0 = level & 1;\n    if (level & 2) IPH |= 0x02; else IPH &= (uint8_t)~0x02;   /* PT0H = IPH.1 */\n}",
          "__sbit __at (0xB9) PT0;   __sbit __at (0xBB) PT1;   /* IP B8H, bit-addressable */\n__sfr  __at (0xB7) IPH;                              /* page 0 */\n\nvoid set_prio_t0(uint8_t level)      /* mức 0..3 */\n{\n    PT0 = level & 1;\n    if (level & 2) IPH |= 0x02; else IPH &= (uint8_t)~0x02;   /* PT0H = IPH.1 */\n}")),
        P("Change priorities only while the source is disabled, or inside a critical section: a level change in the middle of an ISR of that source has no clean meaning.", "Chỉ đổi mức ưu tiên khi nguồn đang bị disable, hoặc trong critical section: đổi mức giữa chừng ISR của chính nguồn đó không có ý nghĩa rõ ràng.")
      ],
      elec: [P("No new wiring.", "Không có đấu nối mới.")],
      meas: [
        TASK({
          title: L("Four priority experiments", "Bốn thí nghiệm ưu tiên"), tools: ["la"],
          setup: L("Build experiments 1–4. Capture 100 ms each.", "Build các thí nghiệm 1–4. Capture mỗi lần 100 ms."),
          steps: [
            L("For each, find a B pulse that falls inside an A pulse, or note that none does.", "Với mỗi thí nghiệm, tìm một xung B nằm trong một xung A, hoặc ghi nhận rằng không có."),
            L("Measure the delay of B from its nominal 106.5 µs grid in experiments 1 and 3.", "Đo độ trễ của B so với lưới 106.5 µs danh định trong thí nghiệm 1 và 3."),
            L("Look at P0.0: when does main stop?", "Nhìn P0.0: khi nào main dừng?")
          ],
          expect: L("1 and 3: B never inside A; B delayed up to 80 µs. 2 and 4: B pulses appear inside A pulses, which grow by 10 µs each time. P0.0 toggles only between ISRs.", "1 và 3: B không bao giờ nằm trong A; B bị trễ tới 80 µs. 2 và 4: xung B xuất hiện bên trong xung A, và xung A dài thêm 10 µs mỗi lần. P0.0 chỉ toggle giữa các ISR."),
          record: L("Maximum delay of B and maximum length of A for each experiment.", "Độ trễ lớn nhất của B và độ dài lớn nhất của A cho mỗi thí nghiệm.")
        }),
        TASK({
          title: L("Starvation", "Starvation"), tools: ["la"],
          setup: L("Experiment 2, but ISR B waits 100 µs instead of 10 µs.", "Thí nghiệm 2, nhưng ISR B chờ 100 µs thay vì 10 µs."),
          steps: [L("Count A pulses per 100 ms and compare with the expected 781 (100 ms / 128 µs).", "Đếm số xung A trong 100 ms và so sánh với con số dự kiến 781 (100 ms / 128 µs).")],
          expect: L("B uses almost all of the CPU: A runs rarely and Timer0 overflows are lost (two overflows during one wait count as one). P0.0 almost never toggles.", "B dùng gần hết CPU: A hiếm khi chạy và các lần tràn Timer0 bị mất (hai lần tràn trong một lần chờ được tính là một). P0.0 hầu như không toggle."),
          record: L("A count, B count, P0.0 toggles per 100 ms.", "Số lần A, số lần B, số lần toggle P0.0 trong 100 ms.")
        })
      ],
      fail: [
        UL([
          L("<strong>Priority as a fix for a slow ISR.</strong> Raising a priority moves the delay to someone else; shortening the ISR removes it.", "<strong>Dùng ưu tiên để chữa ISR chậm.</strong> Nâng ưu tiên chỉ chuyển độ trễ sang chỗ khác; rút ngắn ISR mới loại bỏ nó."),
          L("<strong>IPH written on page 1.</strong> The write goes to another register and the level stays 0 or 1.", "<strong>Ghi IPH khi đang ở page 1.</strong> Lệnh ghi đi vào register khác và mức chỉ còn 0 hoặc 1.")
        ])
      ],
      ts: [
        [L("No preemption although PT1 = 1", "Không có preemption dù PT1 = 1"), L("IP in a trace; ISR B enabled?", "IP trong trace; ISR B có được enable không?"), L("Wrong bit or wrong register", "Sai bit hoặc sai register")],
        [L("Low ISR corrupted after preemption", "ISR mức thấp bị hỏng sau preemption"), L("<code>__using</code> of both ISRs; shared variables", "<code>__using</code> của cả hai ISR; biến dùng chung"), L("Bank clash or race (lesson 12.5)", "Đụng bank hoặc race (lesson 12.5)")]
      ],
      refl: [
        L("Which future interrupt deserves the highest level: the 1 ms tick, UART receive or capture? Why?", "Interrupt nào trong tương lai xứng đáng mức cao nhất: tick 1 ms, UART receive hay capture? Vì sao?"),
        L("Why is the natural priority not enough on its own?", "Vì sao chỉ ưu tiên tự nhiên thôi thì không đủ?")
      ],
      exer: [
        { lvl: "b", v: L("Write <code>set_prio(source, level)</code> for Timer3 and WKT using EIP1/EIPH1, respecting the page.", "Viết <code>set_prio(source, level)</code> cho Timer3 và WKT dùng EIP1/EIPH1, tuân thủ page.") },
        { lvl: "c", v: L("Trigger TF0 and TF1 by software in the same instruction slot and show which ISR runs first at equal level.", "Bật TF0 và TF1 bằng phần mềm ở cùng thời điểm và cho thấy ISR nào chạy trước khi cùng mức.") },
        { lvl: "x", v: L("Build a three-level nesting (levels 0, 1, 2) and measure the stack depth at the deepest point.", "Xây dựng lồng ba mức (mức 0, 1, 2) và đo độ sâu stack tại điểm sâu nhất.") }
      ]
    },

    /* ================================================================ 12.5 */
    {
      id: "l12-5", num: "12.5", h: 3,
      title: L("Shared data, races and critical sections", "Dữ liệu chia sẻ, race và critical section"),
      kw: ["race condition", "volatile", "atomic", "16-bit tearing", "critical section", "__critical", "EA", "reentrant", "mailbox", "ISR rules"],
      tools: ["la"], hw: ["mcu", "clean", "led3", "c5", "c6"], ext: ["la"], per: ["intc", "t01", "mem"], pins: ["P0.4", "P0.5", "P1.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("An ISR can run between any two instructions of main. When both touch the same data, main can see a value that never existed: half old, half new. On an 8-bit CPU every 16-bit variable is two bytes, read in two instructions. This lesson provokes such a race until it is caught in a trace, fixes it in three ways, and ends with the ISR rules the course follows from now on.",
          "ISR có thể chạy giữa hai lệnh bất kỳ của main. Khi cả hai cùng đụng tới một dữ liệu, main có thể thấy một giá trị chưa từng tồn tại: nửa cũ, nửa mới. Trên CPU 8 bit, mỗi biến 16 bit là hai byte, đọc bằng hai lệnh. Lesson này khơi ra một race như vậy cho tới khi bắt được nó trên trace, sửa nó theo ba cách, và kết thúc bằng các quy tắc ISR mà khóa học tuân theo từ đây.")
      ],
      objectives: [
        L("Reproduce 16-bit tearing and catch it with a monotonic check.", "Tái hiện lỗi tearing 16 bit và bắt nó bằng một phép kiểm tra đơn điệu."),
        L("Fix it with a critical section, with a read-until-stable loop, and by design (8-bit flag plus mailbox).", "Sửa nó bằng critical section, bằng vòng đọc cho tới khi ổn định, và bằng thiết kế (cờ 8 bit cộng mailbox)."),
        L("Explain what <code>volatile</code> does and what it does not do.", "Giải thích <code>volatile</code> làm gì và không làm gì."),
        L("Apply the course ISR rules, including no non-reentrant calls and no trace from an ISR.", "Áp dụng các quy tắc ISR của khóa học, gồm không gọi hàm non-reentrant và không trace từ ISR.")
      ],
      prereq: { req: ["l12-4", "l07-3", "l10-5"], note: [] },
      scope: [
        { d: "TRM", s: "6.2.4 Interrupt System", p: "185", what: L("EA gates all interrupts; pending requests are served when EA returns to 1.", "EA chặn mọi interrupt; yêu cầu pending được phục vụ khi EA trở lại 1.") },
        { d: "SDCC", s: "SDCC manual: __critical, volatile, reentrancy, overlaying", p: "", what: L("Compiler support for critical sections and reentrant functions.", "Hỗ trợ của compiler cho critical section và hàm reentrant.") }
      ],
      hwNote: [P("LED3 lights when a race has been detected.", "LED3 sáng khi phát hiện được race.")],
      extNote: [P("Logic analyzer with SPI decoder on the trace port.", "Logic analyzer với bộ giải mã SPI trên cổng trace.")],
      theory: [
        H("Anatomy of a torn read", "Giải phẫu một lần đọc bị xé"),
        P("The Timer0 ISR increments <code>volatile uint16_t ticks</code>. Main copies it to a local with two MOVs, low byte first. If ticks is 0x01FF and the ISR runs between the two MOVs, main reads low = 0xFF, then high = 0x02: it sees 0x02FF, 256 too far. The next read gives 0x0200, and time appears to run backwards.",
          "ISR Timer0 tăng <code>volatile uint16_t ticks</code>. Main chép nó vào biến cục bộ bằng hai lệnh MOV, byte thấp trước. Nếu ticks là 0x01FF và ISR chạy giữa hai lệnh MOV, main đọc low = 0xFF, rồi high = 0x02: nó thấy 0x02FF, vượt 256. Lần đọc tiếp theo cho 0x0200, và thời gian có vẻ chạy lùi."),
        P("<code>volatile</code> forces the compiler to read the variable from memory every time; without it the loop may read it once and never again. But volatile makes nothing atomic: the two MOVs remain two MOVs.",
          "<code>volatile</code> buộc compiler đọc biến từ bộ nhớ mỗi lần; không có nó, vòng lặp có thể đọc một lần rồi không bao giờ đọc lại. Nhưng volatile không làm gì thành atomic: hai lệnh MOV vẫn là hai lệnh MOV."),
        H("Three fixes", "Ba cách sửa"),
        TBL([L("Fix", "Cách sửa"), L("How", "Cách làm"), L("Cost", "Chi phí")], [
          [L("Critical section", "Critical section"), L("<code>CRITICAL_BEGIN</code> (save EA, EA = 0), copy, <code>CRITICAL_END</code> (restore EA). Also <code>__critical { }</code> in SDCC.", "<code>CRITICAL_BEGIN</code> (lưu EA, EA = 0), chép, <code>CRITICAL_END</code> (khôi phục EA). Hoặc <code>__critical { }</code> của SDCC."), L("Adds its length (a few clocks) to every interrupt latency.", "Cộng độ dài của nó (vài clock) vào latency của mọi interrupt.")],
          [L("Read until stable", "Đọc tới khi ổn định"), L("Read high, low, high again; repeat while the two highs differ.", "Đọc high, low, rồi high lần nữa; lặp lại khi hai lần high khác nhau."), L("No effect on latency; works only for counters that change slowly.", "Không ảnh hưởng latency; chỉ dùng được cho bộ đếm thay đổi chậm.")],
          [L("Design it away", "Loại bỏ bằng thiết kế"), L("ISR sets an 8-bit flag or writes a mailbox byte; main does the 16-bit work.", "ISR bật một cờ 8 bit hoặc ghi một byte mailbox; main làm phần việc 16 bit."), L("Best when possible: single-byte access is atomic.", "Tốt nhất khi làm được: truy cập một byte là atomic.")]
        ], "reg-table"),
        P("Writes from main need the same care. <code>flags |= 0x01</code> on a direct-addressed byte becomes one <code>orl</code> and is atomic; <code>count16++</code> is not. When in doubt, read the listing.",
          "Lệnh ghi từ main cũng cần cẩn thận tương tự. <code>flags |= 0x01</code> trên một byte định địa chỉ trực tiếp trở thành một lệnh <code>orl</code> và là atomic; <code>count16++</code> thì không. Khi nghi ngờ, hãy đọc listing."),
        H("Course ISR rules", "Quy tắc ISR của khóa học"),
        OL([
          L("Keep ISRs short: capture the event, clear the flag, hand the work to main.", "Giữ ISR ngắn: ghi nhận sự kiện, xóa cờ, giao phần việc cho main."),
          L("Clear the flag explicitly when the hardware does not.", "Xóa cờ một cách tường minh khi phần cứng không tự xóa."),
          L("Share data through <code>volatile</code> bytes or protected copies; never read a multi-byte shared value without one of the three fixes.", "Chia sẻ dữ liệu qua byte <code>volatile</code> hoặc bản sao được bảo vệ; không bao giờ đọc giá trị dùng chung nhiều byte mà không dùng một trong ba cách sửa."),
          L("Do not call from an ISR any function that main also calls, unless it is <code>__reentrant</code>: SDCC overlays the locals of non-reentrant functions in fixed RAM.", "Không gọi từ ISR bất kỳ hàm nào mà main cũng gọi, trừ khi hàm đó là <code>__reentrant</code>: SDCC chồng (overlay) biến cục bộ của hàm non-reentrant lên vùng RAM cố định."),
          L("No <code>trace_msg</code> from an ISR: it is slow and not reentrant. Store the bytes, trace them from main.", "Không gọi <code>trace_msg</code> từ ISR: nó chậm và không reentrant. Lưu các byte lại, trace chúng từ main."),
          L("Critical sections are short and never contain a wait.", "Critical section phải ngắn và không bao giờ chứa lệnh chờ.")
        ])
      ],
      fw: [
        CODE("pseudo", L("Race detector", "Bộ phát hiện race"), L(
          "VOLATILE ticks16 = 0\nISR t0 (every 128 µs): ticks16 = ticks16 + 1\n\nENTRY main\n  boot sequence; t0_start_blackbox(); ET0 = 1; EA = 1\n  prev = 0; races = 0\n  LOOP\n    now = READ(ticks16)                  // variant 1: plain; 2: critical; 3: stable loop\n    IF now < prev OR now > prev + 1 THEN\n      races = races + 1; P1.5 latch = 1  // LED3 on\n      trace_msg(0x40, [LOW(prev), HIGH(prev), LOW(now), HIGH(now), races])\n    prev = now",
          "VOLATILE ticks16 = 0\nISR t0 (mỗi 128 µs): ticks16 = ticks16 + 1\n\nENTRY main\n  trình tự boot; t0_start_blackbox(); ET0 = 1; EA = 1\n  prev = 0; races = 0\n  LOOP\n    now = READ(ticks16)                  // biến thể 1: đọc thường; 2: critical; 3: vòng ổn định\n    IF now < prev OR now > prev + 1 THEN\n      races = races + 1; latch P1.5 = 1  // LED3 sáng\n      trace_msg(0x40, [LOW(prev), HIGH(prev), LOW(now), HIGH(now), races])\n    prev = now")),
        CODE("c", L("C · SDCC: the three reads", "C · SDCC: ba cách đọc"), L(
          "volatile uint16_t ticks16;\n\nuint16_t read_plain(void)    { return ticks16; }            /* two MOVs: unsafe */\n\nuint16_t read_critical(void)\n{\n    uint16_t v;\n    CRITICAL_BEGIN();                                    /* 07.3: saves EA   */\n    v = ticks16;\n    CRITICAL_END();\n    return v;\n}\n\nuint16_t read_stable(void)\n{\n    uint8_t h, l;\n    do { h = ((volatile uint8_t *)&ticks16)[1];\n         l = ((volatile uint8_t *)&ticks16)[0];\n    } while (h != ((volatile uint8_t *)&ticks16)[1]);\n    return ((uint16_t)h << 8) | l;\n}",
          "volatile uint16_t ticks16;\n\nuint16_t read_plain(void)    { return ticks16; }            /* hai MOV: không an toàn */\n\nuint16_t read_critical(void)\n{\n    uint16_t v;\n    CRITICAL_BEGIN();                                    /* 07.3: lưu EA     */\n    v = ticks16;\n    CRITICAL_END();\n    return v;\n}\n\nuint16_t read_stable(void)\n{\n    uint8_t h, l;\n    do { h = ((volatile uint8_t *)&ticks16)[1];\n         l = ((volatile uint8_t *)&ticks16)[0];\n    } while (h != ((volatile uint8_t *)&ticks16)[1]);\n    return ((uint16_t)h << 8) | l;\n}")),
        P("The detector itself contains a race between <code>now</code> and the trace call, but the trace only reports; it never feeds back into the check.", "Bản thân bộ phát hiện cũng chứa race giữa <code>now</code> và lời gọi trace, nhưng trace chỉ báo cáo; nó không bao giờ ảnh hưởng ngược lại phép kiểm tra.")
      ],
      elec: [P("No new wiring.", "Không có đấu nối mới.")],
      meas: [
        TASK({
          title: L("Catch the race", "Bắt race"), tools: ["la"],
          setup: L("Variant 1. Capture 10 s; decode tag 0x40.", "Biến thể 1. Capture 10 s; giải mã tag 0x40."),
          steps: [
            L("Read the first race report: prev and now.", "Đọc báo cáo race đầu tiên: prev và now."),
            L("Check that now − prev is 256, followed by a backwards step.", "Kiểm tra now − prev bằng 256, rồi tới một bước lùi."),
            L("Count races per 10 s.", "Đếm số race trong 10 s.")
          ],
          expect: L("Reports appear within seconds, always at a low-byte wrap (prev low byte = 0xFF). LED3 lights.", "Báo cáo xuất hiện trong vòng vài giây, luôn ở lúc byte thấp quay vòng (byte thấp của prev = 0xFF). LED3 sáng."),
          record: L("Races per 10 s; first reported pair.", "Số race trong 10 s; cặp giá trị báo cáo đầu tiên.")
        }),
        TASK({
          title: L("Fixes and their price", "Các cách sửa và giá phải trả"), tools: ["la"],
          setup: L("Variants 2 and 3; in variant 2, also mark the critical section on P0.5.", "Biến thể 2 và 3; ở biến thể 2, đánh dấu thêm critical section trên P0.5."),
          steps: [
            L("Run each for 60 s and count races.", "Chạy mỗi biến thể 60 s và đếm số race."),
            L("Measure the critical section width on P0.5.", "Đo độ rộng critical section trên P0.5.")
          ],
          expect: L("Zero races in both. The critical section is well under 1 µs: a few MOVs plus the EA save and restore.", "Không có race ở cả hai. Critical section ngắn hơn nhiều so với 1 µs: vài lệnh MOV cộng lưu và khôi phục EA."),
          record: L("Races, critical section width.", "Số race, độ rộng critical section.")
        })
      ],
      fail: [
        UL([
          L("<strong>\"It never happened in testing.\"</strong> A race with a 1-in-1000 chance per wrap shows up in the field within hours.", "<strong>\"Lúc thử chưa từng xảy ra.\"</strong> Một race có xác suất 1 phần 1000 mỗi lần quay vòng sẽ xuất hiện ngoài thực tế trong vòng vài giờ."),
          L("<strong>EA = 1 at the end of a critical section.</strong> Unconditionally re-enabling breaks nesting: use the save/restore form of 07.3.", "<strong>EA = 1 ở cuối critical section.</strong> Bật lại vô điều kiện làm hỏng việc lồng nhau: dùng dạng lưu/khôi phục của 07.3."),
          L("<strong>Shared helper function.</strong> <code>delay()</code> called from both main and an ISR overwrites its own loop counter.", "<strong>Hàm trợ giúp dùng chung.</strong> <code>delay()</code> được gọi từ cả main lẫn ISR sẽ ghi đè bộ đếm vòng lặp của chính nó.")
        ])
      ],
      ts: [
        [L("Values jump by 256", "Giá trị nhảy 256"), L("Listing of the read", "Listing của lệnh đọc"), L("Torn 16-bit read", "Đọc 16 bit bị xé")],
        [L("Loop never sees the ISR's change", "Vòng lặp không bao giờ thấy thay đổi từ ISR"), L("Is the variable <code>volatile</code>?", "Biến có <code>volatile</code> không?"), L("Compiler kept it in a register", "Compiler giữ nó trong thanh ghi")],
        [L("Interrupts stop after a library call", "Interrupt dừng sau một lời gọi thư viện"), L("EA after the call", "EA sau lời gọi"), L("Critical section without restore", "Critical section không khôi phục")]
      ],
      refl: [
        L("List every variable shared between ISRs and main in your current project; which fix does each one need?", "Liệt kê mọi biến dùng chung giữa ISR và main trong dự án hiện tại của bạn; mỗi biến cần cách sửa nào?"),
        L("The button mailbox of 10.5 will soon be written by an ISR. Is it still safe?", "Mailbox nút nhấn của 10.5 sắp được ghi bởi một ISR. Nó có còn an toàn không?")
      ],
      exer: [
        { lvl: "b", v: L("Mark every line of the 10.5 state machine as \"main\", \"ISR\" or \"both\" if SW4 sampling moves into an ISR.", "Đánh dấu mỗi dòng của state machine 10.5 là \"main\", \"ISR\" hay \"cả hai\" nếu việc lấy mẫu SW4 chuyển vào ISR.") },
        { lvl: "c", v: L("Write a single-producer, single-consumer ring buffer of 8 bytes that needs no critical section.", "Viết một ring buffer 8 byte một bên ghi, một bên đọc mà không cần critical section.") },
        { lvl: "x", v: L("Write <code>irq.h</code>: <code>CRITICAL_BEGIN/END</code>, <code>set_prio()</code>, the default trap handlers of 12.1, and a short header comment with the course ISR rules.", "Viết <code>irq.h</code>: <code>CRITICAL_BEGIN/END</code>, <code>set_prio()</code>, các handler bẫy mặc định của 12.1, và một chú thích đầu file ngắn ghi các quy tắc ISR của khóa học.") }
      ]
    }
  ]);
})(window.LK);
