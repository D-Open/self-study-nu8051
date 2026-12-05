/*
 * Chapter 13: External & pin interrupts (15 h)
 * Facts: TRM Rev 1.05 §6.4.4 External Interrupt Pins p214–215 (TCON),
 * §6.4.5 Pin Interrupt p225–230 (Figure 6.4-5, PICON E9H, PINEN EAH,
 * PIPEN EBH, PIF ECH), §6.2.4 p184–187, Idle/Power-down p173–174 (PCON 87H);
 * DS Rev 1.03 pin table p16–18 (INT0 = P3.0, INT1 = P1.7).
 * Inconsistencies: doc-inconsistencies.md M31.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  var PINT_REGS = TBL([L("Register", "Register"), L("Address", "Địa chỉ"), L("Meaning", "Ý nghĩa")], [
    ["PICON", L("E9H, all pages", "E9H, mọi page"), L("PIPS[1:0] (bits 1:0): port for all 8 channels (00 P0, 01 P1, 10 P2, 11 P3). PIT0–PIT3 (bits 2–5), PIT45 (6), PIT67 (7): 1 = edge, 0 = level.", "PIPS[1:0] (bit 1:0): port cho cả 8 kênh (00 P0, 01 P1, 10 P2, 11 P3). PIT0–PIT3 (bit 2–5), PIT45 (6), PIT67 (7): 1 = edge, 0 = level.")],
    ["PINEN", L("EAH, all pages", "EAH, mọi page"), L("Bit n: channel n on falling edge / low level.", "Bit n: kênh n theo cạnh xuống / mức thấp.")],
    ["PIPEN", L("EBH, all pages", "EBH, mọi page"), L("Bit n: channel n on rising edge / high level.", "Bit n: kênh n theo cạnh lên / mức cao.")],
    ["PIF", L("ECH, all pages", "ECH, mọi page"), L("Bit n: channel n flag. Set by hardware, cleared by software.", "Bit n: cờ của kênh n. Phần cứng bật, phần mềm xóa.")],
    ["EIE.1 EPI", L("9BH", "9BH"), L("Enables the shared pin-interrupt vector 003BH.", "Enable vector pin interrupt dùng chung 003BH.")]
  ], "reg-table");

  var PINT_INIT = L(
    "PROCEDURE sw4_irq_init(mode)            // SW4 = P1.2 = pin-interrupt channel 2\n  EPI = 0                                 // no interrupt while configuring\n  PICON = (PICON AND NOT 0x03) OR 0x01    // PIPS = 01: port 1 for all channels\n  IF mode == EDGE THEN PICON = PICON OR 0x10      // PIT2 = 1\n  ELSE                 PICON = PICON AND NOT 0x10\n  PIPEN = PIPEN AND NOT 0x04              // no rising edge / high level\n  PINEN = PINEN OR 0x04                   // falling edge / low level\n  PIF = PIF AND NOT 0x04                  // drop a stale flag\n  EPI = 1                                 // EIE.1\nEND",
    "PROCEDURE sw4_irq_init(mode)            // SW4 = P1.2 = kênh pin interrupt 2\n  EPI = 0                                 // không có interrupt khi đang cấu hình\n  PICON = (PICON AND NOT 0x03) OR 0x01    // PIPS = 01: port 1 cho mọi kênh\n  IF mode == EDGE THEN PICON = PICON OR 0x10      // PIT2 = 1\n  ELSE                 PICON = PICON AND NOT 0x10\n  PIPEN = PIPEN AND NOT 0x04              // không theo cạnh lên / mức cao\n  PINEN = PINEN OR 0x04                   // cạnh xuống / mức thấp\n  PIF = PIF AND NOT 0x04                  // bỏ cờ cũ\n  EPI = 1                                 // EIE.1\nEND");

  K.add("ch13", [
    /* ================================================================ 13.1 */
    {
      id: "l13-1", num: "13.1", h: 3,
      title: L("The pin interrupt on SW4", "Pin interrupt trên SW4"),
      kw: ["pin interrupt", "PICON", "PIPS", "PINEN", "PIPEN", "PIF", "EPI", "channel", "SW4", "edge-to-ISR delay"],
      tools: ["la", "osc"], hw: ["mcu", "sw4", "clean", "led3", "c5", "c6"], ext: ["la", "osc"], per: ["pinint", "intc", "gpio"], pins: ["P1.2", "P1.5", "P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("SW4 sits on P1.2, which is neither INT0 nor INT1. The MS51 still lets any pin interrupt the CPU: the pin interrupt block has 8 channels, channel n watches bit n of one selected port, and all channels share one vector. This lesson configures channel 2 on port 1 for a falling edge, measures the delay from the button edge to the ISR, and counts how many interrupts one press really produces.",
          "SW4 nằm trên P1.2, không phải INT0 cũng không phải INT1. MS51 vẫn cho phép mọi chân ngắt CPU: khối pin interrupt có 8 kênh, kênh n theo dõi bit n của một port được chọn, và mọi kênh dùng chung một vector. Lesson này cấu hình kênh 2 trên port 1 cho cạnh xuống, đo độ trễ từ cạnh nút nhấn tới ISR, và đếm xem một lần nhấn thực sự sinh ra bao nhiêu interrupt.")
      ],
      objectives: [
        L("Map a pin to a pin-interrupt channel and port select; know the one-port limitation.", "Ánh xạ một chân sang kênh pin interrupt và port select; biết giới hạn chỉ một port."),
        L("Configure SW4 for a falling-edge interrupt in a safe order.", "Cấu hình SW4 cho interrupt cạnh xuống theo thứ tự an toàn."),
        L("Measure the edge-to-ISR delay with the oscilloscope.", "Đo độ trễ từ cạnh tới ISR bằng oscilloscope."),
        L("Count interrupts per press and connect the count to the bounce of 10.3.", "Đếm số interrupt mỗi lần nhấn và liên hệ con số đó với bounce ở 10.3.")
      ],
      prereq: { req: ["l12-5", "l10-3"], note: [] },
      scope: [
        { d: "TRM", s: "6.4.5 Pin Interrupt, Figure 6.4-5", p: "225–226", what: L("8 channels, one port select, per-channel polarity and type, shared flag register.", "8 kênh, một port select, cực tính và kiểu riêng cho từng kênh, register cờ dùng chung.") },
        { d: "TRM", s: "PICON, PINEN, PIPEN, PIF", p: "227–230", what: L("Bit layout and addresses.", "Bố cục bit và địa chỉ.") },
        { d: "TRM", s: "Table 6.2-1", p: "184", what: L("Pin interrupt vector 003BH, SDCC number 7.", "Vector pin interrupt 003BH, số SDCC là 7.") }
      ],
      hwNote: [P("SW4 pulls P1.2 to GND; R6 pulls it up. P1.2 stays input-only, as set in <code>pin_init()</code>.", "SW4 kéo P1.2 xuống GND; R6 kéo nó lên. P1.2 giữ ở input-only, như đã đặt trong <code>pin_init()</code>.")],
      extNote: [P("Oscilloscope CH1 on P1.2, CH2 on P0.4 (ISR marker). Logic analyzer on the trace port.", "Oscilloscope CH1 trên P1.2, CH2 trên P0.4 (marker ISR). Logic analyzer trên cổng trace.")],
      theory: [
        H("One port, eight channels", "Một port, tám kênh"),
        P("Channel n of the pin interrupt always looks at bit n; PIPS selects which port that bit comes from, for all channels at once. With PIPS = 01 the channels watch P1.0 … P1.7. Channel 2 is therefore P1.2 = SW4. A design that also needs an interrupt from P0.4 cannot have both: channel 4 would look at P1.4. Some channel and port combinations are reserved (Figure 6.4-5): on port 2 only channel 0 (P2.0) exists.",
          "Kênh n của pin interrupt luôn nhìn vào bit n; PIPS chọn bit đó lấy từ port nào, cho mọi kênh cùng lúc. Với PIPS = 01, các kênh theo dõi P1.0 … P1.7. Vì vậy kênh 2 là P1.2 = SW4. Một thiết kế cần thêm interrupt từ P0.4 thì không có được cả hai: kênh 4 sẽ nhìn vào P1.4. Một số tổ hợp kênh và port là reserved (Figure 6.4-5): trên port 2 chỉ có kênh 0 (P2.0)."),
        PINT_REGS,
        P("The flags in PIF are not cleared on ISR entry. The ISR must clear the bit of the channel it served. PIF at ECH is not bit-addressable, so write <code>PIF &amp;= ~0x04</code>, which SDCC compiles to a single <code>anl</code>.",
          "Các cờ trong PIF không tự xóa khi vào ISR. ISR phải xóa bit của kênh mà nó đã phục vụ. PIF ở ECH không bit-addressable, nên viết <code>PIF &amp;= ~0x04</code>, SDCC biên dịch thành một lệnh <code>anl</code> duy nhất."),
        H("Edge-to-ISR delay", "Độ trễ từ cạnh tới ISR"),
        P("The delay from the pin edge to the ISR marker adds the input synchroniser, the latency of 12.3 and the ISR prologue. With a naked or minimal ISR, expect around 1 µs at 24 MHz (1–2 µs at 16 MHz). Measure it once now; it is the reference for INT0 in 13.4 and for wake-up in 13.5.",
          "Độ trễ từ cạnh chân tới marker ISR gồm bộ đồng bộ input, latency ở 12.3 và prologue của ISR. Với ISR naked hoặc tối giản, dự kiến khoảng 1 µs ở 24 MHz (1–2 µs ở 16 MHz). Đo nó một lần bây giờ; đó là mốc tham chiếu cho INT0 ở 13.4 và cho wake-up ở 13.5.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", PINT_INIT),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0xE9) PICON;  __sfr __at (0xEA) PINEN;\n__sfr __at (0xEB) PIPEN;  __sfr __at (0xEC) PIF;\n__sfr __at (0x9B) EIE;\n\nvolatile uint8_t sw4_irqs;               /* 8-bit: atomic for main */\n\nvoid pin_isr(void) __interrupt(7)        /* 003BH */\n{\n    P0_4 = 1;                            /* entry marker */\n    if (PIF & 0x04) {\n        PIF &= (uint8_t)~0x04;           /* clear channel 2 only */\n        sw4_irqs++;\n    }\n    P0_4 = 0;\n}",
          "__sfr __at (0xE9) PICON;  __sfr __at (0xEA) PINEN;\n__sfr __at (0xEB) PIPEN;  __sfr __at (0xEC) PIF;\n__sfr __at (0x9B) EIE;\n\nvolatile uint8_t sw4_irqs;               /* 8 bit: atomic với main */\n\nvoid pin_isr(void) __interrupt(7)        /* 003BH */\n{\n    P0_4 = 1;                            /* marker vào */\n    if (PIF & 0x04) {\n        PIF &= (uint8_t)~0x04;           /* chỉ xóa kênh 2 */\n        sw4_irqs++;\n    }\n    P0_4 = 0;\n}")),
        CODE("pseudo", L("Main: report per press", "Main: báo cáo mỗi lần nhấn"), L(
          "LOOP\n  IF sw4_irqs != 0 THEN\n    WAIT 200 ms                         // let the press finish bouncing\n    CRITICAL_BEGIN; n = sw4_irqs; sw4_irqs = 0; CRITICAL_END\n    trace_msg(0x50, [n])\n    P1.5 latch = NOT P1.5               // LED3 toggles once per report",
          "LOOP\n  IF sw4_irqs != 0 THEN\n    WAIT 200 ms                         // để lần nhấn bounce xong\n    CRITICAL_BEGIN; n = sw4_irqs; sw4_irqs = 0; CRITICAL_END\n    trace_msg(0x50, [n])\n    latch P1.5 = NOT P1.5               // LED3 toggle một lần mỗi báo cáo"))
      ],
      elec: [P("No new wiring. Do not change P1.2 to quasi or push-pull: a latch of 0 would hold SW4 permanently pressed (09.3).", "Không có đấu nối mới. Không đổi P1.2 sang quasi hay push-pull: latch bằng 0 sẽ giữ SW4 ở trạng thái nhấn vĩnh viễn (09.3).")],
      meas: [
        TASK({
          title: L("Edge to ISR", "Từ cạnh tới ISR"), tools: ["osc"],
          setup: L("CH1 P1.2 (trigger falling), CH2 P0.4, 1 µs/div.", "CH1 P1.2 (trigger cạnh xuống), CH2 P0.4, 1 µs/div."),
          steps: [
            L("Press SW4 several times; measure from the first falling crossing of 0.3·VDD to the rising edge of P0.4.", "Nhấn SW4 vài lần; đo từ lần đầu P1.2 đi xuống qua 0.3·VDD tới cạnh lên của P0.4."),
            L("Read the ISR prologue in the listing and estimate its share.", "Đọc prologue của ISR trong listing và ước lượng phần đóng góp của nó.")
          ],
          expect: L("A delay of about 1 µs at 24 MHz (1–2 µs at 16 MHz), repeatable to a few hundred ns.", "Độ trễ khoảng 1 µs ở 24 MHz (1–2 µs ở 16 MHz), lặp lại được với sai lệch vài trăm ns."),
          record: L("Minimum and maximum delay over 10 presses.", "Độ trễ nhỏ nhất và lớn nhất qua 10 lần nhấn.")
        }),
        TASK({
          title: L("Interrupts per press", "Số interrupt mỗi lần nhấn"), tools: ["la"],
          setup: L("Logic analyzer on P1.2, P0.4 and the trace port.", "Logic analyzer trên P1.2, P0.4 và cổng trace."),
          steps: [
            L("Make 20 presses: 10 slow, 10 fast; and 5 releases with a slight wiggle.", "Nhấn 20 lần: 10 lần chậm, 10 lần nhanh; và 5 lần nhả có lắc nhẹ."),
            L("Compare each traced count n with the falling edges on P1.2 in the capture.", "So sánh mỗi số n đã trace với số cạnh xuống trên P1.2 trong capture.")
          ],
          expect: L("n is often greater than 1 and equals the number of falling edges, including those of release bounce. A value of n smaller than the edge count means two edges came during one ISR.", "n thường lớn hơn 1 và bằng số cạnh xuống, kể cả các cạnh của bounce khi nhả. Giá trị n nhỏ hơn số cạnh nghĩa là hai cạnh đã đến trong lúc một ISR chạy."),
          record: L("Histogram of n; largest n.", "Histogram của n; n lớn nhất.")
        })
      ],
      fail: [
        UL([
          L("<strong>Clearing the whole PIF.</strong> <code>PIF = 0</code> also clears flags of other channels that have not been served yet.", "<strong>Xóa cả PIF.</strong> <code>PIF = 0</code> cũng xóa cờ của các kênh khác chưa được phục vụ."),
          L("<strong>Changing PIPS later.</strong> Another module that changes PIPS moves all eight channels to another port.", "<strong>Đổi PIPS về sau.</strong> Một module khác đổi PIPS sẽ chuyển cả tám kênh sang port khác."),
          L("<strong>Forgetting the flag.</strong> The ISR runs again and again while the main loop stops.", "<strong>Quên cờ.</strong> ISR chạy liên tục trong khi vòng main dừng lại.")
        ])
      ],
      ts: [
        [L("No interrupt on press", "Nhấn không có interrupt"), L("PICON, PINEN, EIE and PIF in a trace", "PICON, PINEN, EIE và PIF trong trace"), L("Wrong port select or EPI not set", "Sai port select hoặc chưa bật EPI")],
        [L("Main stops after first press", "Main dừng sau lần nhấn đầu"), L("Is the PIF bit cleared in the ISR?", "Bit PIF có được xóa trong ISR không?"), L("ISR storm", "ISR chạy liên tục")]
      ],
      refl: [
        L("Which pins of your future design need interrupts? Do they fit on one port?", "Những chân nào trong thiết kế tương lai của bạn cần interrupt? Chúng có nằm vừa trên một port không?"),
        L("Why is counting interrupts per press a better bounce measure than looking at LED3?", "Vì sao đếm số interrupt mỗi lần nhấn là cách đo bounce tốt hơn so với nhìn LED3?")
      ],
      exer: [
        { lvl: "b", v: L("Write the PICON, PINEN and PIPEN values to watch P0.4 rising and P0.7 falling at the same time.", "Viết giá trị PICON, PINEN và PIPEN để theo dõi đồng thời cạnh lên của P0.4 và cạnh xuống của P0.7.") },
        { lvl: "c", v: L("Enable both PINEN and PIPEN for channel 2 and count interrupts per press.", "Bật cả PINEN và PIPEN cho kênh 2 và đếm số interrupt mỗi lần nhấn.") },
        { lvl: "x", v: L("Use the synthetic bounce bench of 10.4 (P0.5 open-drain → 1 kΩ → P1.2) to send bursts of 2, 5 and 20 edges 2 µs apart and find when the count starts to fall short.", "Dùng bàn thử bounce nhân tạo của 10.4 (P0.5 open-drain → 1 kΩ → P1.2) để gửi các loạt 2, 5 và 20 cạnh cách nhau 2 µs và tìm lúc số đếm bắt đầu thiếu.") }
      ]
    },

    /* ================================================================ 13.2 */
    {
      id: "l13-2", num: "13.2", h: 3,
      title: L("Edge or level: two kinds of request", "Edge hay level: hai loại yêu cầu"),
      kw: ["edge trigger", "level trigger", "PIT2", "flag follows input", "interrupt storm", "both edges", "missed event", "M31"],
      tools: ["la"], hw: ["mcu", "sw4", "clean", "c5", "c6"], ext: ["la"], per: ["pinint", "intc"], pins: ["P1.2", "P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("An edge-triggered request remembers that something changed; a level-triggered request only says what the pin is now. The difference decides what happens when the ISR is late, when the button is held, and when the pin changes twice. This lesson runs the same SW4 handler in both modes and measures the consequences.",
          "Yêu cầu theo cạnh ghi nhớ rằng đã có thay đổi; yêu cầu theo mức chỉ cho biết chân hiện đang ở mức nào. Sự khác biệt đó quyết định chuyện gì xảy ra khi ISR đến trễ, khi nút được giữ, và khi chân đổi hai lần. Lesson này chạy cùng một handler SW4 ở cả hai mode và đo hệ quả.")
      ],
      objectives: [
        L("Predict ISR behaviour in edge and level mode for press, hold and release.", "Dự đoán hành vi ISR ở edge mode và level mode khi nhấn, giữ và nhả."),
        L("Measure the ISR rate while SW4 is held in level mode.", "Đo tần suất ISR khi giữ SW4 ở level mode."),
        L("Use level mode safely by disabling the channel in the ISR.", "Dùng level mode an toàn bằng cách disable kênh trong ISR."),
        L("Test the level-mode flag behaviour described in the TRM (M31).", "Kiểm tra hành vi cờ ở level mode như TRM mô tả (M31).")
      ],
      prereq: { req: ["l13-1"], note: [] },
      scope: [
        { d: "TRM", s: "PICON PITn", p: "227", what: L("1 = edge, 0 = level.", "1 = edge, 0 = level.") },
        { d: "TRM", s: "PIF", p: "230", what: L("Edge: set by hardware, cleared by software. Level: \"follows the inverse of the input signal's logic level\".", "Edge: phần cứng bật, phần mềm xóa. Level: \"follows the inverse of the input signal's logic level\".") },
        { d: "TRM", s: "6.2.4 Interrupt System", p: "185", what: L("\"Every polling cycle is new\": a vanished level request is lost.", "\"Every polling cycle is new\": yêu cầu theo mức đã biến mất thì bị mất.") }
      ],
      hwNote: [P("SW4; P0.4 marks the ISR, P0.5 mirrors the PIF bit read in main.", "SW4; P0.4 đánh dấu ISR, P0.5 phản chiếu bit PIF mà main đọc được.")],
      extNote: [P("Logic analyzer at 4 MS/s.", "Logic analyzer ở 4 MS/s.")],
      theory: [
        TBL([L("Situation", "Tình huống"), L("Edge mode", "Edge mode"), L("Level mode", "Level mode")], [
          [L("Press", "Nhấn"), L("One request per falling edge, bounce included", "Một yêu cầu mỗi cạnh xuống, kể cả bounce"), L("Request while the pin is low", "Có yêu cầu khi chân ở mức thấp")],
          [L("Hold", "Giữ"), L("Nothing more", "Không có gì thêm"), L("ISR again right after every RETI: the CPU is busy", "ISR chạy lại ngay sau mỗi RETI: CPU bận liên tục")],
          [L("Short glitch while EA = 0", "Xung nhiễu ngắn khi EA = 0"), L("Remembered: served later", "Được ghi nhớ: phục vụ sau"), L("Lost if gone before EA = 1", "Bị mất nếu biến mất trước khi EA = 1")],
          [L("Typical use", "Dùng điển hình"), L("Buttons, counting events", "Nút nhấn, đếm sự kiện"), L("Wake-up, shared \"attention\" lines that stay asserted until handled", "Wake-up, đường \"cần chú ý\" dùng chung, giữ nguyên cho tới khi được xử lý")]
        ], "reg-table"),
        NOTE("warn", L("Document inconsistency M31", "Mâu thuẫn tài liệu M31"), L("For level mode the PIF text says the flag follows the <em>inverse</em> of the input, with no mention of polarity. That matches a low-level channel (PINEN), but for a high-level channel (PIPEN) an inverse flag would be 1 while the pin is low, the opposite of the request. The course expects the flag to follow the <em>active</em> level and tests it below with PINEN and with PIPEN.",
          "Với level mode, phần mô tả PIF nói cờ đi theo <em>giá trị đảo</em> của input, không nhắc tới cực tính. Điều đó khớp với kênh mức thấp (PINEN), nhưng với kênh mức cao (PIPEN), cờ đảo sẽ bằng 1 khi chân ở mức thấp, ngược với yêu cầu. Khóa học dự đoán cờ đi theo mức <em>tích cực</em> và kiểm tra điều đó bên dưới với PINEN và với PIPEN.")),
        H("Using level mode without a storm", "Dùng level mode mà không bị bão ISR"),
        P("A level ISR must remove the cause before RETI, or disable its own channel. For a button: clear PINEN.2 in the ISR, let main debounce, and re-enable the channel only after the pin has been high for the debounce time. This turns level mode into a clean \"wake me when pressed\" signal.",
          "ISR theo mức phải loại bỏ nguyên nhân trước RETI, hoặc disable kênh của chính nó. Với nút nhấn: xóa PINEN.2 trong ISR, để main debounce, và chỉ bật lại kênh sau khi chân đã ở mức cao đủ thời gian debounce. Cách này biến level mode thành một tín hiệu \"đánh thức tôi khi được nhấn\" sạch sẽ.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "// experiment 1: edge mode, ISR counts\n// experiment 2: level mode (PIT2 = 0), same ISR: count while held\n// experiment 3: level mode, ISR disables its channel\nISR pin\n  P0.4 = 1\n  IF experiment == 3 THEN PINEN = PINEN AND NOT 0x04; pending = 1\n  PIF = PIF AND NOT 0x04; irqs = irqs + 1\n  P0.4 = 0\n\nLOOP                                         // main\n  P0.5 latch = (PIF AND 0x04) != 0           // flag as main sees it\n  IF experiment == 3 AND pending AND released_for(20 ms) THEN\n    pending = 0; PIF = PIF AND NOT 0x04; PINEN = PINEN OR 0x04\n  every 500 ms: trace_msg(0x51, [experiment, irqs]); irqs = 0",
          "// thí nghiệm 1: edge mode, ISR đếm\n// thí nghiệm 2: level mode (PIT2 = 0), cùng ISR: đếm khi giữ nút\n// thí nghiệm 3: level mode, ISR disable kênh của nó\nISR pin\n  P0.4 = 1\n  IF experiment == 3 THEN PINEN = PINEN AND NOT 0x04; pending = 1\n  PIF = PIF AND NOT 0x04; irqs = irqs + 1\n  P0.4 = 0\n\nLOOP                                         // main\n  latch P0.5 = (PIF AND 0x04) != 0           // cờ theo góc nhìn của main\n  IF experiment == 3 AND pending AND released_for(20 ms) THEN\n    pending = 0; PIF = PIF AND NOT 0x04; PINEN = PINEN OR 0x04\n  mỗi 500 ms: trace_msg(0x51, [experiment, irqs]); irqs = 0")),
        CODE("pseudo", L("M31 test: flag with EPI = 0", "Kiểm tra M31: cờ khi EPI = 0"), L(
          "EPI = 0                                    // only watch the flag, no ISR\nFOR pol IN [PINEN, PIPEN]                  // low level, then high level\n  configure channel 2, level mode, polarity pol\n  REPEAT 10 s\n    PIF = PIF AND NOT 0x04                   // try to clear\n    P0.5 latch = (PIF AND 0x04) != 0         // compare with P1.2 on the analyzer",
          "EPI = 0                                    // chỉ theo dõi cờ, không có ISR\nFOR pol IN [PINEN, PIPEN]                  // mức thấp, rồi mức cao\n  cấu hình kênh 2, level mode, cực tính pol\n  REPEAT 10 s\n    PIF = PIF AND NOT 0x04                   // thử xóa\n    latch P0.5 = (PIF AND 0x04) != 0         // so sánh với P1.2 trên logic analyzer"))
      ],
      elec: [P("No new wiring.", "Không có đấu nối mới.")],
      meas: [
        TASK({
          title: L("Three experiments", "Ba thí nghiệm"), tools: ["la"],
          setup: L("Run experiments 1, 2 and 3; in each, press and hold SW4 for about 1 s, five times.", "Chạy thí nghiệm 1, 2 và 3; ở mỗi thí nghiệm, nhấn và giữ SW4 khoảng 1 s, năm lần."),
          steps: [
            L("Read the traced counts.", "Đọc số đếm đã trace."),
            L("In experiment 2, measure the P0.4 pulse rate while held and check whether P0.0 or the trace still runs.", "Ở thí nghiệm 2, đo tần suất xung P0.4 khi giữ nút và kiểm tra P0.0 hoặc trace còn chạy không.")
          ],
          expect: L("1: a few counts per press. 2: tens of thousands per second while held; the main loop barely progresses. 3: exactly 1 per press.", "1: vài lần đếm mỗi lần nhấn. 2: hàng chục nghìn lần mỗi giây khi giữ; vòng main hầu như không tiến. 3: đúng 1 lần mỗi lần nhấn."),
          record: L("Counts per press in each experiment; ISR rate in 2.", "Số đếm mỗi lần nhấn ở mỗi thí nghiệm; tần suất ISR ở 2.")
        }),
        TASK({
          title: L("M31: level-mode flag", "M31: cờ ở level mode"), tools: ["la"],
          setup: L("The M31 test program. P1.2 and P0.5 on the analyzer.", "Chương trình kiểm tra M31. P1.2 và P0.5 trên logic analyzer."),
          steps: [L("Press SW4 several times with PINEN, then with PIPEN.", "Nhấn SW4 vài lần với PINEN, rồi với PIPEN.")],
          expect: L("PINEN: P0.5 high exactly while P1.2 is low, even right after the clear. PIPEN: P0.5 high while P1.2 is high, if the course reading is right; low while P1.2 is high, if the TRM text is literal.", "PINEN: P0.5 lên cao đúng khi P1.2 ở mức thấp, kể cả ngay sau lệnh xóa. PIPEN: P0.5 lên cao khi P1.2 ở mức cao nếu cách đọc của khóa học đúng; xuống thấp khi P1.2 ở mức cao nếu văn bản TRM đúng theo nghĩa đen."),
          record: L("Flag versus pin for both polarities; result for M31 in doc-inconsistencies.md.", "Cờ so với chân cho cả hai cực tính; kết quả cho M31 trong doc-inconsistencies.md.")
        })
      ],
      fail: [
        UL([
          L("<strong>Level mode with a held button.</strong> The system looks frozen as long as the button is held.", "<strong>Level mode với nút đang giữ.</strong> Hệ thống trông như bị treo chừng nào nút còn được giữ."),
          L("<strong>Expecting edge memory from level mode.</strong> A short pulse during a critical section is gone.", "<strong>Mong level mode ghi nhớ như edge.</strong> Một xung ngắn trong lúc critical section sẽ mất.")
        ])
      ],
      ts: [
        [L("Main stops only while the button is held", "Main chỉ dừng khi giữ nút"), L("PIT2 in PICON", "PIT2 trong PICON"), L("Level mode by mistake", "Nhầm sang level mode")],
        [L("Some presses are missed in edge mode", "Một số lần nhấn bị bỏ lỡ ở edge mode"), L("Two edges inside one ISR? Long critical section?", "Hai cạnh trong một ISR? Critical section dài?"), L("Flags merge: one bit per channel", "Các cờ gộp lại: mỗi kênh một bit")]
      ],
      refl: [
        L("Which mode will you use for SW4 in the final application, and why?", "Bạn sẽ dùng mode nào cho SW4 trong ứng dụng cuối cùng, và vì sao?"),
        L("Describe a peripheral line for which level mode is the right choice.", "Mô tả một đường tín hiệu ngoại vi mà level mode là lựa chọn đúng.")
      ],
      exer: [
        { lvl: "b", v: L("Draw the PIF bit and the ISR marker for press, hold and release in both modes.", "Vẽ bit PIF và marker ISR khi nhấn, giữ và nhả ở cả hai mode.") },
        { lvl: "c", v: L("Make the level ISR in experiment 2 last 1 ms and measure how far the main loop falls behind.", "Cho ISR theo mức ở thí nghiệm 2 kéo dài 1 ms và đo vòng main bị chậm lại bao nhiêu.") },
        { lvl: "x", v: L("With the bounce bench, find the shortest low pulse that edge mode still records and the shortest that level mode still records.", "Với bàn thử bounce, tìm xung thấp ngắn nhất mà edge mode vẫn ghi nhận và ngắn nhất mà level mode vẫn ghi nhận.") }
      ]
    },

    /* ================================================================ 13.3 */
    {
      id: "l13-3", num: "13.3", h: 3,
      title: L("Interrupts and debounce together", "Kết hợp interrupt với debounce"),
      kw: ["debounce", "lockout", "interrupt as trigger", "integrator", "state machine", "mailbox", "bounce bench", "ISR budget"],
      tools: ["la", "osc"], hw: ["mcu", "sw4", "clean", "led3", "c5", "c6"], ext: ["la", "osc", "wire", "rc"], per: ["pinint", "intc", "gpio"], pins: ["P1.2", "P0.5", "P1.5", "P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Bounce turns one press into many interrupts. The interrupt should therefore not decide what a press is; it should only say \"look now\". This lesson compares three designs: debounce inside the ISR (wrong), an ISR lockout, and an interrupt that starts the 10.4 integrator and the 10.5 state machine. The synthetic bounce bench stresses each design with known bursts.",
          "Bounce biến một lần nhấn thành nhiều interrupt. Vì vậy interrupt không nên quyết định thế nào là một lần nhấn; nó chỉ nên báo \"hãy nhìn ngay\". Lesson này so sánh ba thiết kế: debounce bên trong ISR (sai), khóa ISR (lockout), và interrupt khởi động integrator của 10.4 cùng state machine của 10.5. Bàn thử bounce nhân tạo thử thách mỗi thiết kế bằng các loạt cạnh biết trước.")
      ],
      objectives: [
        L("Explain why waiting inside an ISR is wrong, with a measurement.", "Giải thích bằng phép đo vì sao chờ bên trong ISR là sai."),
        L("Implement a lockout: the ISR disables its channel, main re-enables it.", "Cài đặt lockout: ISR disable kênh của nó, main bật lại."),
        L("Connect the pin interrupt to the 10.4 integrator and 10.5 state machine.", "Nối pin interrupt với integrator của 10.4 và state machine của 10.5."),
        L("Verify with the bounce bench that each burst produces exactly one event.", "Kiểm chứng bằng bàn thử bounce rằng mỗi loạt cạnh sinh ra đúng một sự kiện.")
      ],
      prereq: { req: ["l13-2", "l10-4", "l10-5"], note: [L("Sampling still uses the 1 ms busy loop of 10.4; Ch 16 moves it to a timer tick.", "Việc lấy mẫu vẫn dùng vòng busy 1 ms của 10.4; Ch 16 sẽ chuyển nó sang tick của timer.")] },
      scope: [
        { d: "TRM", s: "6.4.5 Pin Interrupt", p: "225–230", what: L("Disable a channel by clearing its PINEN bit.", "Disable một kênh bằng cách xóa bit PINEN của nó.") },
        { d: "TRM", s: "6.2.4 Interrupt System", p: "185", what: L("Blocking same/lower levels while an ISR runs.", "Chặn các mức cùng hoặc thấp hơn khi một ISR đang chạy.") }
      ],
      hwNote: [P("SW4 for real presses; for the bench, P0.5 open-drain → 1 kΩ → P1.2 (10.4). LED3 toggles on each SHORT event.", "SW4 cho các lần nhấn thật; với bàn thử, P0.5 open-drain → 1 kΩ → P1.2 (10.4). LED3 toggle ở mỗi sự kiện SHORT.")],
      extNote: [P("One jumper wire with a 1 kΩ series resistor; logic analyzer.", "Một dây jumper với điện trở nối tiếp 1 kΩ; logic analyzer.")],
      theory: [
        H("Design A: debounce in the ISR", "Thiết kế A: debounce trong ISR"),
        P("The ISR waits 10 ms and reads the pin again. It works on the bench, but for 10 ms nothing of the same or lower priority runs, and the main loop stops. Every other interrupt of the course will suffer this latency.",
          "ISR chờ 10 ms rồi đọc lại chân. Nó chạy được trên bàn thử, nhưng trong 10 ms không có gì cùng mức hoặc thấp hơn được chạy, và vòng main dừng. Mọi interrupt khác của khóa học sẽ chịu latency này."),
        H("Design B: lockout", "Thiết kế B: lockout"),
        P("The ISR reports the event, clears PINEN.2 and PIF.2, and returns. Main re-enables the channel once the pin has been high for 20 ms. One event per press, small ISR, but a second press within the lockout is not seen, and release bounce must be included in the wait.",
          "ISR báo sự kiện, xóa PINEN.2 và PIF.2, rồi trả về. Main bật lại kênh khi chân đã ở mức cao 20 ms. Một sự kiện mỗi lần nhấn, ISR nhỏ, nhưng lần nhấn thứ hai trong thời gian lockout không được thấy, và bounce khi nhả phải được tính vào thời gian chờ."),
        H("Design C: interrupt as a trigger", "Thiết kế C: interrupt làm trigger"),
        P("The ISR only sets <code>sw4_wake = 1</code> and disables the channel. Main, on seeing the flag, runs the 10.4 integrator every 1 ms until the 10.5 state machine is back in IDLE with the pin released, then re-enables the channel. All press logic, including LONG, stays in one place. When nothing happens, main does not sample at all: this is the basis of the wake-up design in 13.5.",
          "ISR chỉ đặt <code>sw4_wake = 1</code> và disable kênh. Main khi thấy cờ sẽ chạy integrator của 10.4 mỗi 1 ms cho tới khi state machine của 10.5 trở về IDLE với chân đã nhả, rồi bật lại kênh. Toàn bộ logic nhấn, kể cả LONG, nằm ở một chỗ. Khi không có gì xảy ra, main không lấy mẫu chút nào: đây là nền tảng cho thiết kế wake-up ở 13.5."),
        FIG("debounce", null, L("The integrator of 10.4, now started by the pin interrupt.", "Integrator của 10.4, giờ được khởi động bởi pin interrupt."))
      ],
      fw: [
        CODE("pseudo", L("Design C", "Thiết kế C"), L(
          "VOLATILE sw4_wake = 0\nISR pin\n  IF PIF AND 0x04 THEN\n    PINEN = PINEN AND NOT 0x04              // lock the channel\n    PIF = PIF AND NOT 0x04\n    sw4_wake = 1\n\nLOOP                                        // main\n  IF sw4_wake THEN\n    ev = button_sm(debounce_sample(NOT P1.2))  // 10.4 + 10.5, once per 1 ms\n    IF ev == SHORT THEN P1.5 latch = NOT P1.5; trace_msg(0x52, [SHORT])\n    IF ev == LONG  THEN trace_msg(0x52, [LONG])\n    IF button_idle() AND P1.2 == 1 THEN\n      sw4_wake = 0\n      PIF = PIF AND NOT 0x04; PINEN = PINEN OR 0x04   // re-arm\n    WAIT 1 ms\n  other_work()",
          "VOLATILE sw4_wake = 0\nISR pin\n  IF PIF AND 0x04 THEN\n    PINEN = PINEN AND NOT 0x04              // khóa kênh\n    PIF = PIF AND NOT 0x04\n    sw4_wake = 1\n\nLOOP                                        // main\n  IF sw4_wake THEN\n    ev = button_sm(debounce_sample(NOT P1.2))  // 10.4 + 10.5, mỗi 1 ms một lần\n    IF ev == SHORT THEN latch P1.5 = NOT P1.5; trace_msg(0x52, [SHORT])\n    IF ev == LONG  THEN trace_msg(0x52, [LONG])\n    IF button_idle() AND P1.2 == 1 THEN\n      sw4_wake = 0\n      PIF = PIF AND NOT 0x04; PINEN = PINEN OR 0x04   // bật lại\n    WAIT 1 ms\n  other_work()")),
        CODE("pseudo", L("Bench stimulus", "Kích thích của bàn thử"), L(
          "// on the bounce bench, P0.5 open-drain drives P1.2 through 1 kΩ (SW4 not pressed)\nFOR burst IN [1, 3, 8, 20]\n  REPEAT burst times: P0.5 = 0; WAIT 50 µs; P0.5 = 1; WAIT 80 µs   // press bounce\n  P0.5 = 0; WAIT 300 ms                                              // held\n  REPEAT burst times: P0.5 = 1; WAIT 80 µs; P0.5 = 0; WAIT 50 µs   // release bounce\n  P0.5 = 1; WAIT 500 ms",
          "// trên bàn thử bounce, P0.5 open-drain lái P1.2 qua 1 kΩ (SW4 không nhấn)\nFOR burst IN [1, 3, 8, 20]\n  REPEAT burst lần: P0.5 = 0; WAIT 50 µs; P0.5 = 1; WAIT 80 µs   // bounce khi nhấn\n  P0.5 = 0; WAIT 300 ms                                             // giữ\n  REPEAT burst lần: P0.5 = 1; WAIT 80 µs; P0.5 = 0; WAIT 50 µs   // bounce khi nhả\n  P0.5 = 1; WAIT 500 ms")),
        P("The stimulus runs in the same program as the handler only if it does not use busy waits while the handler needs the CPU. Simplest: run the stimulus in main with the handler purely interrupt- and flag-driven, and accept that the 1 ms sampling becomes approximate during the bursts.",
          "Kích thích chỉ chạy được trong cùng chương trình với handler nếu nó không dùng busy wait trong lúc handler cần CPU. Cách đơn giản nhất: chạy kích thích trong main, còn handler hoàn toàn dựa trên interrupt và cờ, và chấp nhận việc lấy mẫu 1 ms trở nên gần đúng trong các loạt cạnh.")
      ],
      elec: [P("P0.5 must be open-drain: in push-pull with latch 1 it would fight SW4 when pressed. The 1 kΩ limits that current to 5 mA in any case (11.4).", "P0.5 phải là open-drain: ở push-pull với latch 1, nó sẽ tranh chấp với SW4 khi nhấn. Dù sao điện trở 1 kΩ cũng giới hạn dòng đó ở 5 mA (11.4).")],
      meas: [
        TASK({
          title: L("Cost of design A", "Chi phí của thiết kế A"), tools: ["la"],
          setup: L("Design A; a free-running Timer0 ISR toggles P0.4 as in 12.1.", "Thiết kế A; một ISR Timer0 chạy tự do toggle P0.4 như 12.1."),
          steps: [L("Press SW4; measure the gap in P0.4 toggling.", "Nhấn SW4; đo khoảng hở trong việc toggle P0.4.")],
          expect: L("A gap of 10 ms or more on each press, at equal priority. Raising Timer0 to level 1 removes the gap: priority hides the problem, it does not fix the design.", "Khoảng hở 10 ms hoặc hơn ở mỗi lần nhấn, khi cùng mức ưu tiên. Nâng Timer0 lên mức 1 làm mất khoảng hở: ưu tiên che giấu vấn đề, không sửa thiết kế."),
          record: L("Gap per press.", "Khoảng hở mỗi lần nhấn.")
        }),
        TASK({
          title: L("Bench test of B and C", "Thử B và C trên bàn thử"), tools: ["la"],
          setup: L("Bench wiring; stimulus above; designs B and C in turn.", "Đấu nối bàn thử; kích thích ở trên; lần lượt thiết kế B và C."),
          steps: [
            L("Count events per burst in the trace.", "Đếm số sự kiện mỗi loạt cạnh trong trace."),
            L("Count ISR entries (P0.4 pulses) per burst.", "Đếm số lần vào ISR (xung P0.4) mỗi loạt cạnh.")
          ],
          expect: L("Both: exactly one event per burst. ISR entries: 1 per burst (the channel is locked after the first edge).", "Cả hai: đúng một sự kiện mỗi loạt cạnh. Số lần vào ISR: 1 mỗi loạt cạnh (kênh bị khóa sau cạnh đầu tiên)."),
          record: L("Events and ISR entries per burst size.", "Số sự kiện và số lần vào ISR theo kích thước loạt cạnh.")
        }),
        TASK({
          title: L("Real presses, SHORT and LONG", "Nhấn thật, SHORT và LONG"), tools: ["la"],
          setup: L("Design C, SW4, bench wire removed.", "Thiết kế C, SW4, đã tháo dây bàn thử."),
          steps: [L("20 short and 5 long presses.", "20 lần nhấn ngắn và 5 lần nhấn dài.")],
          expect: L("20 SHORT and 5 LONG events, no extras.", "20 sự kiện SHORT và 5 sự kiện LONG, không thừa."),
          record: L("Event counts; any extra or missing event with its capture.", "Số sự kiện; mọi sự kiện thừa hoặc thiếu kèm capture của nó.")
        })
      ],
      fail: [
        UL([
          L("<strong>Re-arming without clearing PIF.</strong> A flag left from the release bounce fires immediately on re-arm.", "<strong>Bật lại mà không xóa PIF.</strong> Cờ còn sót từ bounce khi nhả sẽ kích hoạt ngay khi bật lại."),
          L("<strong>Re-arming while the pin is low.</strong> In level mode that is an instant storm; in edge mode the release is missed by the state machine.", "<strong>Bật lại khi chân đang thấp.</strong> Ở level mode đó là bão ISR tức thì; ở edge mode state machine bỏ lỡ lần nhả.")
        ])
      ],
      ts: [
        [L("Double SHORT events", "Sự kiện SHORT bị đôi"), L("Re-arm condition and PIF clearing", "Điều kiện bật lại và việc xóa PIF"), L("Release bounce re-triggers", "Bounce khi nhả kích hoạt lại")],
        [L("No events after the first", "Không có sự kiện nào sau lần đầu"), L("Is the channel ever re-enabled?", "Kênh có bao giờ được bật lại không?"), L("Re-arm path not reached", "Không tới được đường bật lại")]
      ],
      refl: [
        L("Which design would you choose for a keypad of 4 buttons on one port?", "Bạn sẽ chọn thiết kế nào cho bàn phím 4 nút trên cùng một port?"),
        L("What does design C cost in RAM and code compared to 10.5 alone?", "Thiết kế C tốn thêm bao nhiêu RAM và code so với chỉ dùng 10.5?")
      ],
      exer: [
        { lvl: "b", v: L("Write the state diagram of design C including the armed and locked states.", "Vẽ sơ đồ trạng thái của thiết kế C, gồm trạng thái armed và locked.") },
        { lvl: "c", v: L("Extend design C to two buttons on P1.2 and P1.3 (channels 2 and 3).", "Mở rộng thiết kế C cho hai nút trên P1.2 và P1.3 (kênh 2 và 3).") },
        { lvl: "x", v: L("Add a self-check: if more than 50 ISR entries arrive in 1 s, disable the channel and report a stuck or noisy input.", "Thêm tự kiểm tra: nếu có hơn 50 lần vào ISR trong 1 s, disable kênh và báo input bị kẹt hoặc nhiễu.") }
      ]
    },

    /* ================================================================ 13.4 */
    {
      id: "l13-4", num: "13.4", h: 3,
      title: L("INT0 and INT1 through jumper wires", "INT0 và INT1 qua dây jumper"),
      kw: ["INT0", "INT1", "P3.0", "P1.7", "IT0", "IE0", "TCON", "falling edge", "low level", "sampled every clock", "loopback", "natural priority"],
      tools: ["la", "osc"], hw: ["mcu", "clean", "c5", "c6"], ext: ["la", "osc", "wire", "rc"], per: ["extint", "intc", "gpio"], pins: ["P3.0", "P1.7", "P0.4", "P1.0", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("INT0 (P3.0) and INT1 (P1.7) are the classic 8051 external interrupts: one pin each, falling edge or low level, their own vectors, and the two highest natural priorities after reset. No KIT circuit drives these pins, so this lesson feeds them from other MS51 outputs through 1 kΩ wires, finds the shortest pulse they detect, and compares them with the pin interrupt.",
          "INT0 (P3.0) và INT1 (P1.7) là các external interrupt kinh điển của 8051: mỗi cái một chân, cạnh xuống hoặc mức thấp, có vector riêng, và nằm trong nhóm ưu tiên tự nhiên cao nhất. Không có mạch nào trên KIT lái các chân này, nên lesson này cấp tín hiệu cho chúng từ các output khác của MS51 qua dây 1 kΩ, tìm xung ngắn nhất chúng phát hiện được, và so sánh chúng với pin interrupt.")
      ],
      objectives: [
        L("Configure INT0 and INT1 for edge and level with TCON and IE.", "Cấu hình INT0 và INT1 cho edge và level bằng TCON và IE."),
        L("Wire a safe loopback from an output pin to an interrupt input.", "Đấu loopback an toàn từ một chân output tới một input interrupt."),
        L("Measure the shortest detectable pulse and relate it to the sampling rule.", "Đo xung ngắn nhất phát hiện được và liên hệ nó với quy tắc lấy mẫu."),
        L("Choose between INT0/1 and the pin interrupt for a given signal.", "Chọn giữa INT0/1 và pin interrupt cho một tín hiệu cho trước.")
      ],
      prereq: { req: ["l13-2", "l11-4"], note: [] },
      scope: [
        { d: "TRM", s: "6.4.4 External Interrupt Pins", p: "214", what: L("Edge mode: sampled every system clock; high in one cycle, low in the next sets IEx.", "Edge mode: lấy mẫu mỗi clock hệ thống; cao ở một chu kỳ, thấp ở chu kỳ sau thì bật IEx.") },
        { d: "TRM", s: "TCON", p: "215", what: L("IT0/IT1: 1 falling edge, 0 low level; IEx auto-cleared in edge mode, follows the pin inverted in level mode.", "IT0/IT1: 1 cạnh xuống, 0 mức thấp; IEx tự xóa ở edge mode, đi theo chân đảo ở level mode.") },
        { d: "DS", s: "Pin description", p: "16–18", what: L("INT0 on P3.0 (also OSCIN, ADC_CH1), INT1 on P1.7 (also ADC_CH0).", "INT0 trên P3.0 (cũng là OSCIN, ADC_CH1), INT1 trên P1.7 (cũng là ADC_CH0).") }
      ],
      hwNote: [P("P3.0 and P1.7 are clean pins on the headers. Leave both input-only; they are inputs in this lesson.", "P3.0 và P1.7 là chân sạch trên header. Để cả hai ở input-only; chúng là input trong lesson này.")],
      extNote: [P("Wire 1: P0.4 (push-pull) → 1 kΩ → P3.0. Wire 2: P1.0 (push-pull) → 1 kΩ → P1.7. Scope CH1 on P3.0, CH2 on P0.5 (ISR marker).", "Dây 1: P0.4 (push-pull) → 1 kΩ → P3.0. Dây 2: P1.0 (push-pull) → 1 kΩ → P1.7. Oscilloscope CH1 trên P3.0, CH2 trên P0.5 (marker ISR).")],
      theory: [
        H("Registers", "Register"),
        TBL([L("Bit", "Bit"), L("Address", "Địa chỉ"), L("Meaning", "Ý nghĩa")], [
          ["IT0 / IT1", "TCON.0 (88H) / TCON.2 (8AH)", L("1 = falling edge, 0 = low level", "1 = cạnh xuống, 0 = mức thấp")],
          ["IE0 / IE1", "TCON.1 (89H) / TCON.3 (8BH)", L("Request flag; edge: cleared on ISR entry", "Cờ yêu cầu; edge: tự xóa khi vào ISR")],
          ["EX0 / EX1", "IE.0 (A8H) / IE.2 (AAH)", L("Enable", "Enable")],
          ["PX0 / PX1, PX0H / PX1H", "IP.0 / IP.2, IPH.0 / IPH.2", L("Priority", "Ưu tiên")]
        ], "reg-table"),
        P("In edge mode the pin is sampled every system clock: one sample high followed by one sample low sets IEx. In principle a high-low sequence of 2 clocks is enough, 83 ns at 24 MHz (125 ns at 16 MHz). In practice the pin edge must cross the input threshold, so a slow or filtered signal needs more. In level mode, IEx simply shows the inverted pin; the request must stay low until the ISR starts.",
          "Ở edge mode, chân được lấy mẫu mỗi clock hệ thống: một mẫu cao rồi một mẫu thấp sẽ bật IEx. Về nguyên tắc, chuỗi cao-thấp 2 clock là đủ, 83 ns ở 24 MHz (125 ns ở 16 MHz). Thực tế cạnh của chân phải vượt qua ngưỡng input, nên tín hiệu chậm hoặc đã lọc cần nhiều hơn. Ở level mode, IEx chỉ phản ánh chân đã đảo; yêu cầu phải giữ mức thấp cho tới khi ISR bắt đầu."),
        H("INT0/1 or pin interrupt?", "INT0/1 hay pin interrupt?"),
        TBL([L("Property", "Đặc điểm"), "INT0 / INT1", L("Pin interrupt", "Pin interrupt")], [
          [L("Pins", "Chân"), L("Fixed: P3.0, P1.7", "Cố định: P3.0, P1.7"), L("Any 8 bits of one port", "8 bit bất kỳ của một port")],
          [L("Edges", "Cạnh"), L("Falling only", "Chỉ cạnh xuống"), L("Falling, rising or both", "Cạnh xuống, cạnh lên hoặc cả hai")],
          [L("Vector", "Vector"), L("Own vector each", "Mỗi cái một vector"), L("One shared vector", "Một vector dùng chung")],
          [L("Flag clear", "Xóa cờ"), L("Automatic (edge)", "Tự động (edge)"), L("Software", "Phần mềm")],
          [L("Natural priority", "Ưu tiên tự nhiên"), "1 / 7", "8"],
          [L("Timer gate", "Gate của timer"), L("INT0 gates Timer0, INT1 gates Timer1 (14.5)", "INT0 gate Timer0, INT1 gate Timer1 (14.5)"), L("No", "Không")]
        ], "reg-table")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "gpio_mode(P0.4, PUSH_PULL, 1); gpio_mode(P1.0, PUSH_PULL, 1)   // idle high\nIT0 = 1; IE0 = 0; EX0 = 1                                        // INT0 falling edge\nIT1 = 0; EX1 = 1                                                 // INT1 low level\nEA = 1\n\nISR int0: P0.5 = 1; count0 = count0 + 1; P0.5 = 0\nISR int1: count1 = count1 + 1; P1.0 latch = 1                    // remove the cause\n\nFOR width IN [8, 4, 2, 1] instructions                           // shrinking pulses on P0.4\n  REPEAT 1000: P0.4 = 0; (width-1) × NOP; P0.4 = 1; WAIT 20 µs\n  trace_msg(0x53, [width, LOW(count0), HIGH(count0)]); count0 = 0\nREPEAT 10: P1.0 = 0; WAIT 1 ms                                   // INT1 level request\ntrace_msg(0x54, [count1])",
          "gpio_mode(P0.4, PUSH_PULL, 1); gpio_mode(P1.0, PUSH_PULL, 1)   // nghỉ ở mức cao\nIT0 = 1; IE0 = 0; EX0 = 1                                        // INT0 cạnh xuống\nIT1 = 0; EX1 = 1                                                 // INT1 mức thấp\nEA = 1\n\nISR int0: P0.5 = 1; count0 = count0 + 1; P0.5 = 0\nISR int1: count1 = count1 + 1; latch P1.0 = 1                    // loại bỏ nguyên nhân\n\nFOR width IN [8, 4, 2, 1] lệnh                                   // các xung ngắn dần trên P0.4\n  REPEAT 1000: P0.4 = 0; (width-1) × NOP; P0.4 = 1; WAIT 20 µs\n  trace_msg(0x53, [width, LOW(count0), HIGH(count0)]); count0 = 0\nREPEAT 10: P1.0 = 0; WAIT 1 ms                                   // yêu cầu theo mức của INT1\ntrace_msg(0x54, [count1])")),
        CODE("c", "C · SDCC", L(
          "__sbit __at (0x88) IT0;  __sbit __at (0x89) IE0;  __sbit __at (0xA8) EX0;\n__sbit __at (0x8A) IT1;  __sbit __at (0xAA) EX1;\n\nvoid int0_isr(void) __interrupt(0) { P0_5 = 1; count0++; P0_5 = 0; }   /* 0003H */\nvoid int1_isr(void) __interrupt(2) { count1++; P1_0 = 1; }              /* 0013H */",
          "__sbit __at (0x88) IT0;  __sbit __at (0x89) IE0;  __sbit __at (0xA8) EX0;\n__sbit __at (0x8A) IT1;  __sbit __at (0xAA) EX1;\n\nvoid int0_isr(void) __interrupt(0) { P0_5 = 1; count0++; P0_5 = 0; }   /* 0003H */\nvoid int1_isr(void) __interrupt(2) { count1++; P1_0 = 1; }              /* 0013H */")),
        P("The INT1 ISR ends the request by raising its own source. A level-triggered input driven by another chip cannot be fixed that way: the ISR must tell the source to release the line, or disable EX1.",
          "ISR INT1 kết thúc yêu cầu bằng cách nâng chính nguồn của nó lên. Một input theo mức do chip khác lái thì không sửa được kiểu đó: ISR phải báo nguồn nhả đường tín hiệu, hoặc disable EX1.")
      ],
      elec: [
        P("Both receiving pins stay input-only. If one is accidentally made push-pull with the opposite level, the 1 kΩ limits the current to 5 mA (11.4). P3.0 is also OSCIN: never select the external clock while a wire drives it.",
          "Cả hai chân nhận giữ ở input-only. Nếu một chân vô tình bị đặt thành push-pull với mức ngược lại, điện trở 1 kΩ giới hạn dòng ở 5 mA (11.4). P3.0 cũng là OSCIN: không bao giờ chọn clock ngoài khi có dây lái chân này.")
      ],
      meas: [
        TASK({
          title: L("Shortest INT0 pulse", "Xung INT0 ngắn nhất"), tools: ["osc", "la"],
          setup: L("Wire 1. CH1 on P3.0 at the pin side of the resistor.", "Dây 1. CH1 trên P3.0, ở phía chân của điện trở."),
          steps: [
            L("For each width, measure the pulse on P3.0 and read count0 from the trace.", "Với mỗi độ rộng, đo xung trên P3.0 và đọc count0 từ trace."),
            L("Repeat with 1 nF from P3.0 to GND (RC = 1 µs).", "Lặp lại với tụ 1 nF từ P3.0 xuống GND (RC = 1 µs).")
          ],
          expect: L("Without capacitor: all 1000 pulses counted down to the 1-instruction pulse (4 clocks = 167 ns at 24 MHz). With 1 nF: short pulses no longer reach the threshold and counts drop.", "Không có tụ: đếm đủ 1000 xung cho tới xung 1 lệnh (4 clock = 167 ns ở 24 MHz). Với 1 nF: xung ngắn không còn vượt ngưỡng và số đếm giảm."),
          record: L("Count per width, with and without capacitor; pulse amplitude at the pin.", "Số đếm theo độ rộng, có và không có tụ; biên độ xung tại chân.")
        }),
        TASK({
          title: L("INT1 level and INT0 delay", "INT1 theo mức và độ trễ INT0"), tools: ["osc"],
          setup: L("Wire 2 added. CH1 P3.0 (trigger falling), CH2 P0.5.", "Thêm dây 2. CH1 P3.0 (trigger cạnh xuống), CH2 P0.5."),
          steps: [
            L("Measure edge-to-ISR delay for INT0 and compare with 13.1.", "Đo độ trễ từ cạnh tới ISR của INT0 và so sánh với 13.1."),
            L("Read count1 after the 10 level requests.", "Đọc count1 sau 10 yêu cầu theo mức.")
          ],
          expect: L("INT0 delay similar to the pin interrupt (same latency path). count1 = 10: each request is ended by the ISR.", "Độ trễ INT0 tương tự pin interrupt (cùng đường latency). count1 = 10: mỗi yêu cầu được ISR kết thúc."),
          record: L("Delays; count1.", "Các độ trễ; count1.")
        })
      ],
      fail: [
        UL([
          L("<strong>Driving P3.0 in push-pull from both ends.</strong> Without the resistor this is a short between two outputs.", "<strong>Lái P3.0 ở push-pull từ cả hai đầu.</strong> Không có điện trở thì đây là ngắn mạch giữa hai output."),
          L("<strong>Using INT1 level mode for a button.</strong> A held button blocks every lower-priority source (13.2).", "<strong>Dùng INT1 level mode cho nút nhấn.</strong> Nút được giữ sẽ chặn mọi nguồn có ưu tiên thấp hơn (13.2).")
        ])
      ],
      ts: [
        [L("INT0 never fires", "INT0 không bao giờ kích hoạt"), L("Pin level with the scope; IT0, EX0, EA", "Mức chân bằng oscilloscope; IT0, EX0, EA"), L("Wire on the wrong header pin or missing enable", "Dây cắm sai chân header hoặc thiếu enable")],
        [L("Counts higher than pulses sent", "Số đếm lớn hơn số xung đã gửi"), L("Ringing on the wire", "Ringing trên dây"), L("Long wire without series resistor at the source", "Dây dài không có điện trở nối tiếp ở nguồn")]
      ],
      refl: [
        L("Which source on the future application board deserves INT0?", "Nguồn nào trên bo mạch ứng dụng tương lai xứng đáng dùng INT0?"),
        L("Why does edge sampling make an 83 ns pulse detectable but not a 30 ns one?", "Vì sao lấy mẫu cạnh làm xung 83 ns phát hiện được nhưng xung 30 ns thì không?")
      ],
      exer: [
        { lvl: "b", v: L("Write the four TCON values for INT0/INT1 edge/level combinations.", "Viết bốn giá trị TCON cho các tổ hợp edge/level của INT0/INT1.") },
        { lvl: "c", v: L("Send a pulse to INT0 and P1.2 bench at the same time and show which ISR runs first.", "Gửi một xung đồng thời tới INT0 và bàn thử P1.2 và cho thấy ISR nào chạy trước.") },
        { lvl: "x", v: L("Measure the INT0 detection limit at CKDIV = 8 (FSYS = 24 MHz / 16 = 1.5 MHz) and confirm it scales with the clock.", "Đo giới hạn phát hiện của INT0 ở CKDIV = 8 (FSYS = 24 MHz / 16 = 1.5 MHz) và xác nhận nó tỉ lệ với clock.") }
      ]
    },

    /* ================================================================ 13.5 */
    {
      id: "l13-5", num: "13.5", h: 3,
      title: L("Waking up from Idle and Power-down", "Đánh thức từ Idle và Power-down"),
      kw: ["Idle", "Power-down", "PCON", "IDL", "PD", "wake-up source", "wake-up time", "HIRC restart", "event-driven main loop"],
      tools: ["osc", "la"], hw: ["mcu", "sw4", "clean", "led3", "c5", "c6", "sw3"], ext: ["osc", "la"], per: ["pinint", "pwr", "intc"], pins: ["P1.2", "P1.5", "P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Most of the time a button-driven program has nothing to do. Idle mode stops the CPU but keeps the peripherals running; Power-down stops every clock. An enabled interrupt ends either mode, and the pin interrupt is one of the few that can end Power-down. This lesson puts design C of 13.3 to sleep between presses and measures how long the chip takes to wake up.",
          "Phần lớn thời gian, một chương trình điều khiển bằng nút nhấn không có gì để làm. Idle mode dừng CPU nhưng giữ ngoại vi chạy; Power-down dừng mọi clock. Một interrupt đã enable sẽ kết thúc cả hai mode, và pin interrupt là một trong số ít nguồn có thể kết thúc Power-down. Lesson này cho thiết kế C của 13.3 ngủ giữa các lần nhấn và đo thời gian chip cần để thức dậy.")
      ],
      objectives: [
        L("Enter Idle and Power-down and return through an ISR.", "Vào Idle và Power-down và quay lại qua một ISR."),
        L("Measure wake-up time from the SW4 edge to the first ISR instruction in both modes.", "Đo thời gian wake-up từ cạnh SW4 tới lệnh đầu tiên của ISR ở cả hai mode."),
        L("List which interrupts can end Power-down and why timers cannot.", "Liệt kê interrupt nào có thể kết thúc Power-down và vì sao timer thì không."),
        L("Restructure the main loop as event-driven: sleep, wake, handle, sleep.", "Cấu trúc lại vòng main theo hướng sự kiện: ngủ, thức, xử lý, ngủ.")
      ],
      prereq: { req: ["l13-3", "l06-1"], note: [L("Current measurement in low-power modes comes later in the course; here only timing and behaviour are measured.", "Đo dòng ở các mode tiết kiệm năng lượng đến sau trong khóa học; ở đây chỉ đo thời gian và hành vi.")] },
      scope: [
        { d: "TRM", s: "Idle mode", p: "173", what: L("IDL (PCON.0); peripherals keep running; any enabled interrupt exits; execution resumes after the IDL instruction.", "IDL (PCON.0); ngoại vi vẫn chạy; mọi interrupt đã enable đều làm thoát; chương trình chạy tiếp sau lệnh IDL.") },
        { d: "TRM", s: "Power-down mode", p: "173–174", what: L("PD (PCON.1); all clocks stop; RAM and pins hold; INT0, INT1, pin, WDT, WKT and BOD interrupts wake it; the system clock restarts asynchronously.", "PD (PCON.1); mọi clock dừng; RAM và chân giữ nguyên; interrupt INT0, INT1, pin, WDT, WKT và BOD đánh thức được; clock hệ thống khởi động lại bất đồng bộ.") },
        { d: "TRM", s: "PCON", p: "174", what: L("87H, all pages.", "87H, mọi page.") }
      ],
      hwNote: [P("SW4 wakes the chip. SW3 (reset) is the way out if a program sleeps with no wake-up source enabled.", "SW4 đánh thức chip. SW3 (reset) là lối thoát nếu chương trình ngủ mà không có nguồn wake-up nào được enable.")],
      extNote: [P("Scope CH1 on P1.2 (trigger falling), CH2 on P0.4 (first instruction of the ISR).", "Oscilloscope CH1 trên P1.2 (trigger cạnh xuống), CH2 trên P0.4 (lệnh đầu tiên của ISR).")],
      theory: [
        TBL([L("Mode", "Mode"), L("Enter", "Vào"), L("Stops", "Dừng"), L("Woken by", "Đánh thức bởi"), L("Resumes", "Chạy tiếp")], [
          ["Idle", L("<code>PCON |= 0x01</code>", "<code>PCON |= 0x01</code>"), L("CPU clock", "Clock CPU"), L("Any enabled interrupt, any reset except software reset", "Mọi interrupt đã enable, mọi reset trừ software reset"), L("ISR, then the instruction after the IDL write", "ISR, rồi lệnh sau lệnh ghi IDL")],
          ["Power-down", L("<code>PCON |= 0x02</code>", "<code>PCON |= 0x02</code>"), L("All clocks: CPU, timers, UART", "Mọi clock: CPU, timer, UART"), "INT0, INT1, Pin, WDT, WKT, BOD; resets", L("After the oscillator is stable: ISR, then the instruction after the PD write", "Sau khi oscillator ổn định: ISR, rồi lệnh sau lệnh ghi PD")]
        ], "reg-table"),
        P("A timer cannot wake the chip from Power-down because it has no clock there. WDT and WKT run from LIRC, which can stay on. The pin interrupt detects the edge without a system clock and restarts HIRC; the wake-up time therefore includes the HIRC start-up, much longer than the latency of 12.3.",
          "Timer không đánh thức được chip từ Power-down vì nó không có clock ở đó. WDT và WKT chạy từ LIRC, có thể vẫn bật. Pin interrupt phát hiện cạnh mà không cần clock hệ thống và khởi động lại HIRC; vì vậy thời gian wake-up gồm cả thời gian khởi động HIRC, dài hơn nhiều so với latency ở 12.3."),
        H("The sleep race", "Race khi đi ngủ"),
        P("Main checks <code>sw4_wake</code>, finds 0, and goes to sleep. If the interrupt comes between the check and the PD write, its event is handled by the ISR, but main sleeps until the next press. The classic fix: write PD in the instruction right after the check, with interrupts enabled, so the window is one instruction; or check the flag again after waking, which design C already does in its loop.",
          "Main kiểm tra <code>sw4_wake</code>, thấy bằng 0, rồi đi ngủ. Nếu interrupt đến giữa lúc kiểm tra và lúc ghi PD, sự kiện của nó được ISR xử lý, nhưng main sẽ ngủ tới lần nhấn sau. Cách sửa kinh điển: ghi PD ở lệnh ngay sau lệnh kiểm tra, với interrupt đang bật, để cửa sổ chỉ còn một lệnh; hoặc kiểm tra cờ lần nữa sau khi thức, điều mà thiết kế C đã làm trong vòng lặp của nó."),
        NOTE("warn", L("Do not lock yourself out", "Đừng tự khóa mình ở ngoài"), L("A program that enters Power-down with no wake-up source enabled sleeps until reset. SW3 or the programmer's reset always recovers it; ICP programming still works because it resets the chip first.", "Chương trình vào Power-down mà không có nguồn wake-up nào được enable sẽ ngủ cho tới khi reset. SW3 hoặc reset của bộ nạp luôn khôi phục được; nạp ICP vẫn hoạt động vì nó reset chip trước."))
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  boot sequence; sw4_irq_init(EDGE); EA = 1\n  trace_msg(0x55, [mode])                  // mode = IDLE or PD, chosen at build\n  LOOP\n    IF NOT sw4_wake THEN\n      P1.5 latch = 0                       // LED3 off while asleep\n      IF mode == PD THEN PCON = PCON OR 0x02 ELSE PCON = PCON OR 0x01\n      // execution continues here after the ISR\n    handle design C (13.3) until idle again\n    wakes = wakes + 1; trace_msg(0x56, [wakes])\n\nISR pin: P0.4 = 1; (design C body); P0.4 = 0",
          "ENTRY main\n  trình tự boot; sw4_irq_init(EDGE); EA = 1\n  trace_msg(0x55, [mode])                  // mode = IDLE hoặc PD, chọn lúc build\n  LOOP\n    IF NOT sw4_wake THEN\n      latch P1.5 = 0                       // LED3 tắt khi ngủ\n      IF mode == PD THEN PCON = PCON OR 0x02 ELSE PCON = PCON OR 0x01\n      // chương trình chạy tiếp ở đây sau ISR\n    xử lý theo thiết kế C (13.3) cho tới khi rảnh trở lại\n    wakes = wakes + 1; trace_msg(0x56, [wakes])\n\nISR pin: P0.4 = 1; (thân thiết kế C); P0.4 = 0")),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0x87) PCON;\n\nstatic void sleep_pd(void)\n{\n    PCON |= 0x02;      /* ORL: the last instruction before Power-down */\n    __asm nop __endasm; /* first instruction after the wake-up ISR    */\n}",
          "__sfr __at (0x87) PCON;\n\nstatic void sleep_pd(void)\n{\n    PCON |= 0x02;      /* ORL: lệnh cuối cùng trước Power-down     */\n    __asm nop __endasm; /* lệnh đầu tiên sau ISR wake-up          */\n}"))
      ],
      elec: [P("Pins keep their state in both modes: LED3 must be switched off before sleeping if it should not draw current.", "Các chân giữ nguyên trạng thái ở cả hai mode: phải tắt LED3 trước khi ngủ nếu không muốn nó tiêu thụ dòng.")],
      meas: [
        TASK({
          title: L("Wake-up time", "Thời gian wake-up"), tools: ["osc"],
          setup: L("Build with mode = IDLE, then PD. CH1 P1.2, CH2 P0.4. Start at 2 µs/div for Idle, 20 µs/div for PD.", "Build với mode = IDLE, rồi PD. CH1 P1.2, CH2 P0.4. Bắt đầu ở 2 µs/div cho Idle, 20 µs/div cho PD."),
          steps: [
            L("Press SW4 10 times in each mode; measure edge to P0.4.", "Nhấn SW4 10 lần ở mỗi mode; đo từ cạnh tới P0.4."),
            L("Compare with the awake delay of 13.1.", "So sánh với độ trễ khi thức ở 13.1.")
          ],
          expect: L("Idle: about the same as awake (the clock never stopped). Power-down: clearly longer, by the oscillator start-up time, typically tens of µs; record your value.", "Idle: gần bằng khi thức (clock chưa bao giờ dừng). Power-down: dài hơn rõ rệt, thêm thời gian khởi động oscillator, thường vài chục µs; ghi lại giá trị của bạn."),
          record: L("Min/max wake-up time in each mode.", "Thời gian wake-up nhỏ nhất/lớn nhất ở mỗi mode.")
        }),
        TASK({
          title: L("Behaviour checks", "Kiểm tra hành vi"), tools: ["la"],
          setup: L("PD build. A Timer0 ISR toggling P0.5 is also enabled.", "Bản build PD. Thêm một ISR Timer0 toggle P0.5 được enable."),
          steps: [
            L("Observe P0.5 while asleep and after a press.", "Quan sát P0.5 khi ngủ và sau một lần nhấn."),
            L("Check that SHORT/LONG events still work and that the wake counter increases once per press.", "Kiểm tra sự kiện SHORT/LONG vẫn hoạt động và bộ đếm thức tăng một lần mỗi lần nhấn.")
          ],
          expect: L("P0.5 frozen while in PD; it toggles again while awake. Events correct. In the Idle build P0.5 keeps toggling and wakes the CPU every 128 µs: Idle with a running timer is not much of a sleep.", "P0.5 đứng yên khi ở PD; nó toggle lại khi thức. Sự kiện đúng. Ở bản build Idle, P0.5 vẫn toggle và đánh thức CPU mỗi 128 µs: Idle với timer đang chạy thì không ngủ được bao nhiêu."),
          record: L("Observations; event counts.", "Quan sát; số sự kiện.")
        })
      ],
      fail: [
        UL([
          L("<strong>Sleeping with the wake source disabled.</strong> A locked channel (design C) must be re-armed before the next sleep.", "<strong>Ngủ khi nguồn wake-up đang bị disable.</strong> Kênh bị khóa (thiết kế C) phải được bật lại trước lần ngủ tiếp theo."),
          L("<strong>Expecting a timer to wake Power-down.</strong> Use WKT (later chapter) for periodic wake-ups.", "<strong>Mong timer đánh thức Power-down.</strong> Dùng WKT (chương sau) để thức dậy định kỳ."),
          L("<strong>Trace while asleep.</strong> A trace message is cut if the program sleeps right after it; finish output before sleeping.", "<strong>Trace khi đang ngủ.</strong> Thông điệp trace bị cắt nếu chương trình ngủ ngay sau nó; hoàn thành output trước khi ngủ.")
        ])
      ],
      ts: [
        [L("Never wakes", "Không bao giờ thức"), L("EPI, EA and PINEN just before PD", "EPI, EA và PINEN ngay trước PD"), L("No enabled wake-up source", "Không có nguồn wake-up nào được enable")],
        [L("Wakes but misses the press", "Thức nhưng bỏ lỡ lần nhấn"), L("Where is <code>sw4_wake</code> checked?", "<code>sw4_wake</code> được kiểm tra ở đâu?"), L("Sleep race", "Race khi đi ngủ")]
      ],
      refl: [
        L("Which parts of Parts I–IV would stop working in Power-down?", "Những phần nào từ Part I–IV sẽ ngừng hoạt động trong Power-down?"),
        L("Is a wake-up time of tens of µs acceptable for a button? For a UART start bit?", "Thời gian wake-up vài chục µs có chấp nhận được cho nút nhấn không? Cho start bit của UART thì sao?")
      ],
      exer: [
        { lvl: "b", v: L("List, for each wake-up source, the enable bits needed before PD.", "Liệt kê, với mỗi nguồn wake-up, các bit enable cần có trước PD.") },
        { lvl: "c", v: L("Wake from PD with INT0 driven by the wire of 13.4 and compare its wake-up time with the pin interrupt.", "Đánh thức từ PD bằng INT0 do dây của 13.4 lái và so sánh thời gian wake-up với pin interrupt.") },
        { lvl: "x", v: L("Repeat the PD wake-up measurement at 16 MHz and with CKDIV = 8 and explain the difference.", "Lặp lại phép đo wake-up từ PD ở 16 MHz và với CKDIV = 8 và giải thích sự khác biệt.") }
      ]
    }
  ]);
})(window.LK);
