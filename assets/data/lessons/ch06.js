/*
 * Chapter 06: Clock system (7.5 h)
 * Facts: TRM Rev 1.05 §6.2.1 (p166–172); DS Rev 1.03 Tables 8.3-1, 8.3-2,
 * 8.3-4 (p40, p41, p43). CKSWT/CKEN/RCTRIMx are TA protected: the TA
 * sequence is used here as a recipe and explained in Ch 07.
 * The location of the factory 24 MHz trim value is not given by the TRM:
 * gap g21.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  var TA_RECIPE = NOTE("", L("Timed Access recipe (explained in Ch 07)", "Công thức Timed Access (giải thích ở Ch 07)"),
    L("CKSWT, CKEN, RCTRIM0, RCTRIM1, CHPCON and IAPTRG are TA protected. Write <code>TA = 0xAA; TA = 0x55;</code> and the protected write <em>directly</em> after it, with interrupts disabled. Part II programs enable no interrupts, so EA is already 0.",
      "CKSWT, CKEN, RCTRIM0, RCTRIM1, CHPCON và IAPTRG được bảo vệ bằng TA. Ghi <code>TA = 0xAA; TA = 0x55;</code> và lệnh ghi được bảo vệ <em>ngay</em> sau đó, khi interrupt đang tắt. Chương trình Part II không bật interrupt nào, nên EA vốn đã bằng 0."));

  K.add("ch06", [
    /* ================================================================ 06.1 */
    {
      id: "l06-1", num: "06.1", h: 2.5,
      title: L("Clock tree and CLKO: measuring FSYS", "Cây clock và CLKO: đo FSYS"),
      kw: ["clock", "HIRC", "LIRC", "FOSC", "FSYS", "CLKO", "CLO", "CLOEN", "CKCON", "tolerance", "frequency measurement"],
      tools: ["osc", "la"], hw: ["mcu", "c6", "clean"], ext: ["osc", "la"], per: ["clk", "gpio"], pins: ["P1.1"],
      overview: [
        P("Everything that counts time on the MS51 counts FSYS cycles: delay loops, timers, UART baud rates, ADC conversion. This lesson follows the clock from the oscillators to FSYS, outputs FSYS on the CLO pin (P1.1), and measures it. The measured value, not the nominal 16 MHz, is what later timing calculations start from.",
          "Mọi thứ đếm thời gian trên MS51 đều đếm chu kỳ FSYS: vòng lặp delay, timer, baud rate UART, chuyển đổi ADC. Lesson này lần theo clock từ bộ dao động tới FSYS, xuất FSYS ra chân CLO (P1.1) và đo nó. Giá trị đo được, không phải 16 MHz danh định, là điểm xuất phát của các tính toán timing sau này."),
        FIG("clockTree", null, L("Clock tree (TRM Figure 6.2-1).", "Cây clock (TRM Figure 6.2-1)."))
      ],
      objectives: [
        L("Trace FSYS from HIRC or LIRC through OSC and CKDIV.", "Lần theo FSYS từ HIRC hoặc LIRC qua OSC và CKDIV."),
        L("Enable CLO on P1.1 and measure its frequency and duty cycle.", "Bật CLO trên P1.1 và đo tần số và duty cycle."),
        L("Compare the measurement with the HIRC tolerance and the instrument limits.", "So sánh phép đo với dung sai HIRC và giới hạn của thiết bị đo."),
        L("Explain why the logic analyzer cannot measure a 16 MHz clock.", "Giải thích vì sao logic analyzer không đo được clock 16 MHz.")
      ],
      prereq: { req: ["l05-1", "l04-3"], note: [] },
      scope: [
        { d: "TRM", s: "6.2.1 Clock System, Figure 6.2-1", p: "166", what: L("HIRC 16 MHz (24 MHz via HIRC24), LIRC 10 kHz, default after power-on: HIRC.", "HIRC 16 MHz (24 MHz qua HIRC24), LIRC 10 kHz, mặc định sau khi cấp nguồn: HIRC.") },
        { d: "TRM", s: "System Clock Output, CKCON", p: "172–173", what: L("CLO on P1.1 = FSYS; CLOEN = CKCON.1; stops in Power-down.", "CLO trên P1.1 = FSYS; CLOEN = CKCON.1; dừng ở Power-down.") },
        { d: "DS", s: "8.3.1 Table 8.3-1 HIRC 16 MHz", p: "40", what: L("±1% at 25 °C / 3.3 V; ±2% at −20 … 105 °C, 2.4 … 5.5 V.", "±1% ở 25 °C / 3.3 V; ±2% ở −20 … 105 °C, 2.4 … 5.5 V.") },
        { d: "DS", s: "Table 8.3-5 I/O AC characteristics", p: "44", what: L("I/O maximum frequency 24 MHz.", "Tần số I/O tối đa 24 MHz.") }
      ],
      hwNote: [P("P1.1 on header C6 is a clean pin. Using it as CLO excludes ADC_CH7 and PWM0_CH1 on the same pin while CLO is on (cf7).", "P1.1 trên header C6 là chân sạch. Dùng nó làm CLO thì không dùng được ADC_CH7 và PWM0_CH1 trên cùng chân trong lúc bật CLO (cf7).")],
      extNote: [P("Oscillator 100 MHz for CLO. The 24 MS/s logic analyzer is used only for the slow LIRC clock in 06.2.", "Oscilloscope 100 MHz cho CLO. Logic analyzer 24 MS/s chỉ dùng cho clock LIRC chậm ở 06.2.")],
      theory: [
        H("From oscillator to FSYS", "Từ bộ dao động tới FSYS"),
        UL([
          L("<strong>HIRC</strong>: 16 MHz, factory trimmed; 24 MHz when HIRC24 (RCTRIM1.4) is set with a suitable trim (lesson 06.3).", "<strong>HIRC</strong>: 16 MHz, đã hiệu chỉnh từ nhà máy; 24 MHz khi đặt HIRC24 (RCTRIM1.4) với giá trị trim phù hợp (lesson 06.3)."),
          L("<strong>LIRC</strong>: 10 kHz, always on after power-up; also the clock of the WDT and WKT.", "<strong>LIRC</strong>: 10 kHz, luôn bật sau khi cấp nguồn; cũng là clock của WDT và WKT."),
          L("<strong>OSC[1:0]</strong> (CKSWT[2:1]) selects FOSC; <strong>CKDIV</strong> divides it into FSYS (lesson 06.2).", "<strong>OSC[1:0]</strong> (CKSWT[2:1]) chọn FOSC; <strong>CKDIV</strong> chia nó thành FSYS (lesson 06.2).")
        ]),
        P("After reset: HIRC selected, CKDIV = 00H, so FSYS = 16 MHz. The Hardware Manifest gives 24 MHz as the system clock: that is the configured target, reached only after firmware switches (lesson 06.3).",
          "Sau reset: chọn HIRC, CKDIV = 00H, nên FSYS = 16 MHz. Hardware Manifest ghi system clock là 24 MHz: đó là mục tiêu cấu hình, chỉ đạt được sau khi firmware chuyển đổi (lesson 06.3)."),
        H("What the tolerance means", "Dung sai nghĩa là gì"),
        CODE("text", L("HIRC 16 MHz at the KIT conditions", "HIRC 16 MHz ở điều kiện của KIT"), "DS Table 8.3-1 (p40): ±2 %  for  −20 … 105 °C, VDD 2.4 … 5.5 V\nf = 16 MHz × (1 ± 0.02)  =  15.68 … 16.32 MHz\nperiod                   =  61.3 … 63.8 ns\n(±1 % applies only at 25 °C and VDD 3.3 V, not at the KIT's 4.7 … 5.0 V)"),
        H("Measuring a 16 MHz square wave", "Đo sóng vuông 16 MHz"),
        P("At 24 MS/s the logic analyzer takes 1.5 samples per 16 MHz period: below Nyquist, it shows a meaningless pattern. The 100 MHz oscilloscope shows the shape; for frequency, use its frequency counter or measure across many periods (for example 100) and divide, which spreads the edge-placement error over the whole span.",
          "Ở 24 MS/s, logic analyzer lấy 1.5 mẫu mỗi chu kỳ 16 MHz: dưới tần số Nyquist, nó hiển thị một mẫu vô nghĩa. Oscilloscope 100 MHz cho thấy dạng sóng; để đo tần số, dùng bộ đếm tần số của máy hoặc đo qua nhiều chu kỳ (ví dụ 100) rồi chia, giúp sai số đặt cạnh trải đều trên cả khoảng đo.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  P1.1 = push-pull                  // drive the CLO pin\n  CKCON.CLOEN = 1                   // CLO = FSYS on P1.1\n  marker blink as in lesson 04.5    // proves the program runs\nEND",
          "ENTRY main\n  P1.1 = push-pull                  // lái chân CLO\n  CKCON.CLOEN = 1                   // CLO = FSYS trên P1.1\n  nhấp nháy chân đánh dấu như lesson 04.5   // chứng minh chương trình chạy\nEND")),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0x8E) CKCON;           /* all pages, reset 0000_0000b, TRM p173 */\n\nvoid clo_on(void)\n{\n    P1M1 &= (uint8_t)~0x02;           /* P1.1 push-pull */\n    P1M2 |= (uint8_t) 0x02;\n    CKCON |= 0x02;                    /* CLOEN */\n}",
          "__sfr __at (0x8E) CKCON;           /* mọi page, reset 0000_0000b, TRM p173 */\n\nvoid clo_on(void)\n{\n    P1M1 &= (uint8_t)~0x02;           /* P1.1 push-pull */\n    P1M2 |= (uint8_t) 0x02;\n    CKCON |= 0x02;                    /* CLOEN */\n}")),
        P("The TRM does not say whether CLO needs the pin's output mode. The course sets push-pull to be safe; exercise c checks what happens without it.", "TRM không nói CLO có cần mode output của chân hay không. Khóa học đặt push-pull cho an toàn; bài tập c kiểm tra điều gì xảy ra nếu không đặt.")
      ],
      elec: [
        P("A 16 MHz square wave is close to the I/O frequency limit (24 MHz, DS p44) and its edges are a few ns. Use the ×10 probe with the ground spring (lesson 04.3): with a long ground lead the ringing can be as large as the signal. TRM p172 advises leaving CLO off when noise or power matters.",
          "Sóng vuông 16 MHz gần giới hạn tần số I/O (24 MHz, DS p44) và cạnh chỉ vài ns. Dùng probe ×10 với lò xo mass (lesson 04.3): với dây mass dài, dao động có thể lớn như chính tín hiệu. TRM p172 khuyên tắt CLO khi nhiễu hoặc công suất là vấn đề.")
      ],
      meas: [
        TASK({
          title: L("Measure FSYS on CLO", "Đo FSYS trên CLO"), tools: ["osc"],
          setup: L("×10 probe on P1.1 (C6), ground spring to GND. 1 V/div, 20 ns/div, Normal trigger on the rising edge at VDD/2.", "Probe ×10 trên P1.1 (C6), lò xo mass xuống GND. 1 V/div, 20 ns/div, trigger Normal cạnh lên ở VDD/2."),
          steps: [
            L("Read frequency, duty cycle and V<sub>pp</sub>.", "Đọc tần số, duty cycle và V<sub>pp</sub>."),
            L("Change to 200 ns/div and measure 10 periods with cursors; compute the frequency.", "Chuyển sang 200 ns/div và đo 10 chu kỳ bằng cursor; tính tần số."),
            L("Repeat after 10 minutes of operation.", "Lặp lại sau 10 phút hoạt động.")
          ],
          expect: L("15.68 … 16.32 MHz (±2%), duty cycle near 50%. Cursor and counter readings agree within the scope's time-base accuracy.", "15.68 … 16.32 MHz (±2%), duty cycle gần 50%. Giá trị cursor và bộ đếm khớp nhau trong phạm vi độ chính xác time base của máy."),
          record: L("<code>&lt;measured&gt;</code> frequency (two methods), duty cycle, VDD, room temperature if known.", "Tần số <code>&lt;đo được&gt;</code> (hai cách), duty cycle, VDD, nhiệt độ phòng nếu biết.")
        }),
        TASK({
          title: L("See the logic analyzer fail", "Thấy logic analyzer thất bại"), tools: ["la"],
          setup: L("Logic analyzer CH0 on P1.1 at 24 MS/s.", "Logic analyzer CH0 trên P1.1 ở 24 MS/s."),
          steps: [L("Capture 1 ms and read the frequency the app reports.", "Capture 1 ms và đọc tần số phần mềm báo.")],
          expect: L("A frequency that has nothing to do with 16 MHz (aliasing). This is the reason for the risk note on Ch 06.", "Một tần số chẳng liên quan gì tới 16 MHz (aliasing). Đây là lý do cho ghi chú rủi ro ở Ch 06."),
          record: L("The reported value and an explanation.", "Giá trị phần mềm báo và giải thích.")
        })
      ],
      fail: [
        UL([
          L("<strong>Trusting nominal 16 MHz.</strong> A UART or timer budget computed from 16.000 MHz may fail on a chip at the edge of ±2%.", "<strong>Tin vào 16 MHz danh định.</strong> Ngân sách UART hay timer tính từ 16.000 MHz có thể hỏng trên chip nằm ở rìa ±2%."),
          L("<strong>CLO left on.</strong> A 16 MHz square wave on a header pin radiates and couples into neighbouring pins, for example ADC inputs (Ch 21).", "<strong>Quên tắt CLO.</strong> Sóng vuông 16 MHz trên chân header phát nhiễu và ghép sang các chân lân cận, ví dụ input ADC (Ch 21).")
        ])
      ],
      ts: [
        [L("No signal on P1.1", "Không có tín hiệu trên P1.1"), L("CLOEN, pin mode, probe position on C6", "CLOEN, mode chân, vị trí probe trên C6"), L("CLO not enabled or wrong pin", "Chưa bật CLO hoặc sai chân")],
        [L("Ringing larger than the signal", "Dao động lớn hơn tín hiệu"), L("Ground lead", "Dây mass"), L("Long ground clip", "Kẹp mass dài")],
        [L("Frequency outside ±2%", "Tần số ngoài ±2%"), L("Scope time base, probe ×1/×10, RCTRIM changes in code", "Time base, probe ×1/×10, code có đổi RCTRIM không"), L("Measurement setup or modified trim", "Thiết lập đo hoặc trim đã bị sửa")]
      ],
      refl: [
        L("Your chip runs at 16.2 MHz. Which later chapters must use this value instead of 16 MHz?", "Chip của bạn chạy 16.2 MHz. Những chương nào sau này phải dùng giá trị này thay cho 16 MHz?"),
        L("Why is measuring across 10 periods more accurate than measuring one?", "Vì sao đo qua 10 chu kỳ chính xác hơn đo một chu kỳ?")
      ],
      exer: [
        { lvl: "b", v: L("Compute the period range of FSYS at ±2% and ±4%.", "Tính dải chu kỳ của FSYS ở ±2% và ±4%.") },
        { lvl: "c", v: L("Leave P1.1 input-only and enable CLOEN. Is there a signal? Record the answer as a fact the TRM did not state.", "Để P1.1 ở input-only và bật CLOEN. Có tín hiệu không? Ghi câu trả lời như một thông tin TRM không nêu.") },
        { lvl: "x", v: L("Use the scope FFT on CLO and identify the fundamental and harmonics up to 100 MHz.", "Dùng FFT của oscilloscope trên CLO, xác định tần số cơ bản và các hài tới 100 MHz.") }
      ]
    },

    /* ================================================================ 06.2 */
    {
      id: "l06-2", num: "06.2", h: 2.5,
      title: L("CKDIV and LIRC: slowing the clock down", "CKDIV và LIRC: làm chậm clock"),
      kw: ["CKDIV", "clock divider", "LIRC", "CKSWT", "CKEN", "OSC", "CKSWTF", "HIRCST", "clock switching", "TA"],
      tools: ["osc", "la"], hw: ["mcu", "c6", "led3"], ext: ["osc", "la"], per: ["clk"], pins: ["P1.1", "P1.5"],
      overview: [
        P("FSYS can be divided by CKDIV or replaced by the 10 kHz LIRC. Both change every timing in the program at once, which is the point of this lesson: you see the LED3 blink, CLO and the delay loop scale together, measure the real LIRC frequency, and learn the switching rules that keep the chip running.",
          "FSYS có thể được chia bởi CKDIV hoặc thay bằng LIRC 10 kHz. Cả hai đều thay đổi mọi timing trong chương trình cùng lúc, và đó chính là mục đích của lesson này: bạn thấy nhấp nháy LED3, CLO và vòng lặp delay cùng co giãn, đo tần số LIRC thực tế, và học các quy tắc chuyển clock giúp chip tiếp tục chạy.")
      ],
      objectives: [
        L("Set CKDIV and predict FSYS from FSYS = FOSC / (2 × CKDIV).", "Đặt CKDIV và dự đoán FSYS từ FSYS = FOSC / (2 × CKDIV)."),
        L("Switch FSYS to LIRC and back following the TRM procedure.", "Chuyển FSYS sang LIRC và quay lại theo quy trình TRM."),
        L("Measure the LIRC frequency and compare with its ±10% / ±35% limits.", "Đo tần số LIRC và so với giới hạn ±10% / ±35%."),
        L("Explain what the hardware does with an illegal switch request.", "Giải thích phần cứng làm gì với một yêu cầu chuyển clock không hợp lệ.")
      ],
      prereq: { req: ["l06-1"], note: [] },
      scope: [
        { d: "TRM", s: "System Clock Switching, CKSWT, CKEN", p: "168–170", what: L("Enable, wait for stable, switch; illegal-operation rules; CKSWTF.", "Bật, chờ ổn định, chuyển; quy tắc khi thao tác sai; CKSWTF.") },
        { d: "TRM", s: "System Clock Divider, CKDIV", p: "170–171", what: L("FSYS = FOSC when 00H, FOSC / (2 × CKDIV) otherwise; change at any time.", "FSYS = FOSC khi 00H, FOSC / (2 × CKDIV) khi khác; đổi lúc nào cũng được.") },
        { d: "DS", s: "8.3.3 Table 8.3-4 LIRC", p: "43", what: L("10 kHz typ; ±10% at 25 °C, 5 V; ±35% over −40 … 105 °C without calibration.", "10 kHz điển hình; ±10% ở 25 °C, 5 V; ±35% ở −40 … 105 °C khi không hiệu chỉnh.") }
      ],
      hwNote: [P("CLO on P1.1 (C6), LED3 on P1.5.", "CLO trên P1.1 (C6), LED3 trên P1.5.")],
      extNote: [],
      theory: [
        H("CKDIV", "CKDIV"),
        TBL(["CKDIV", "FSYS (FOSC = 16 MHz)", L("Delay loop / blink", "Vòng lặp delay / nhấp nháy")], [
          ["00H", "16 MHz", L("as calibrated in 03.5", "như đã hiệu chỉnh ở 03.5")],
          ["01H", "8 MHz", L("2 × slower", "chậm 2 lần")],
          ["04H", "2 MHz", L("8 × slower", "chậm 8 lần")],
          ["FFH", "31.4 kHz", L("510 × slower", "chậm 510 lần")]
        ]),
        P("CKDIV is not TA protected and can be changed at any time without stopping the program (TRM p170). It is the safe way to experiment with a slower clock.",
          "CKDIV không được bảo vệ bằng TA và đổi được bất cứ lúc nào mà không dừng chương trình (TRM p170). Đây là cách an toàn để thử nghiệm với clock chậm hơn."),
        H("Switching the source", "Chuyển nguồn clock"),
        OL([
          L("Enable the target source in CKEN (HIRC: HIRCEN; LIRC is always on).", "Bật nguồn đích trong CKEN (HIRC: HIRCEN; LIRC luôn bật)."),
          L("Wait for its stable flag in CKSWT (HIRCST for HIRC).", "Chờ cờ ổn định của nó trong CKSWT (HIRCST cho HIRC)."),
          L("Write OSC[1:0]: 00 = HIRC, 10 = LIRC.", "Ghi OSC[1:0]: 00 = HIRC, 10 = LIRC."),
          L("Optionally disable the old source.", "Tùy chọn tắt nguồn cũ.")
        ]),
        P("If the rules are broken the chip protects itself (TRM p168): disabling the running source is ignored; switching to a disabled source leaves the clock unchanged and sets CKSWTF; switching to an unstable source waits in the background with CKSWTF = 1 until the switch succeeds. OSC[1:0] is write-only: its read-back may not match the real source.",
          "Nếu vi phạm quy tắc, chip tự bảo vệ (TRM p168): tắt nguồn đang chạy sẽ bị bỏ qua; chuyển sang nguồn đã tắt thì clock không đổi và CKSWTF được đặt; chuyển sang nguồn chưa ổn định thì phần cứng chờ ngầm với CKSWTF = 1 tới khi chuyển xong. OSC[1:0] chỉ ghi: giá trị đọc lại có thể không khớp nguồn thực."),
        NOTE("warn", L("Document inconsistency", "Mâu thuẫn trong tài liệu"), L("TRM p166 says \"set OSC[1:0] as [1,1] to select the HIRC\"; the CKSWT description on p169 says 00 = HIRC and 11 = reserved. The course follows the register description (00) and never writes 11.", "TRM p166 ghi \"set OSC[1:0] as [1,1] to select the HIRC\"; mô tả CKSWT ở p169 ghi 00 = HIRC và 11 = reserved. Khóa học theo mô tả register (00) và không bao giờ ghi 11.")),
        TA_RECIPE
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE to_lirc()\n  TA_WRITE(CKSWT, OSC = 10)         // LIRC is always enabled\n  // CPU now runs at about 10 kHz: every loop is ~1600 × slower\nEND\nPROCEDURE to_hirc()\n  TA_WRITE(CKEN, HIRCEN = 1)\n  WAIT UNTIL CKSWT.HIRCST == 1\n  TA_WRITE(CKSWT, OSC = 00)\n  IF CKEN.CKSWTF == 1 THEN report \"switch failed\"\nEND",
          "PROCEDURE to_lirc()\n  TA_WRITE(CKSWT, OSC = 10)         // LIRC luôn bật\n  // CPU giờ chạy khoảng 10 kHz: mọi vòng lặp chậm ~1600 lần\nEND\nPROCEDURE to_hirc()\n  TA_WRITE(CKEN, HIRCEN = 1)\n  WAIT UNTIL CKSWT.HIRCST == 1\n  TA_WRITE(CKSWT, OSC = 00)\n  IF CKEN.CKSWTF == 1 THEN báo \"chuyển thất bại\"\nEND")),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0xC7) TA;     /* all pages, TRM p33 */\n__sfr __at (0x95) CKDIV;  /* all pages */\n__sfr __at (0x96) CKSWT;  /* all pages, TA, reset 0011_0000b */\n__sfr __at (0x97) CKEN;   /* all pages, TA, reset 0011_0000b */\n\nvoid to_lirc(void)\n{\n    TA = 0xAA; TA = 0x55; CKSWT |= 0x04;          /* OSC[1:0] = 10 */\n}\n\nvoid to_hirc(void)\n{\n    TA = 0xAA; TA = 0x55; CKEN |= 0x20;           /* HIRCEN */\n    while ((CKSWT & 0x20) == 0) { }               /* HIRCST */\n    TA = 0xAA; TA = 0x55; CKSWT &= (uint8_t)~0x06; /* OSC[1:0] = 00 */\n}",
          "__sfr __at (0xC7) TA;     /* mọi page, TRM p33 */\n__sfr __at (0x95) CKDIV;  /* mọi page */\n__sfr __at (0x96) CKSWT;  /* mọi page, TA, reset 0011_0000b */\n__sfr __at (0x97) CKEN;   /* mọi page, TA, reset 0011_0000b */\n\nvoid to_lirc(void)\n{\n    TA = 0xAA; TA = 0x55; CKSWT |= 0x04;          /* OSC[1:0] = 10 */\n}\n\nvoid to_hirc(void)\n{\n    TA = 0xAA; TA = 0x55; CKEN |= 0x20;           /* HIRCEN */\n    while ((CKSWT & 0x20) == 0) { }               /* HIRCST */\n    TA = 0xAA; TA = 0x55; CKSWT &= (uint8_t)~0x06; /* OSC[1:0] = 00 */\n}")),
        P("<code>|=</code> and <code>&amp;=</code> on an SFR must compile to a single <code>ORL</code>/<code>ANL direct,#data</code> (4 clocks) so that the write lands inside the TA window. Check the <code>.lst</code> file; Ch 07 shows what happens when it does not. Because OSC reads back unreliably, these read-modify-write lines assume the known state after reset; Ch 07 replaces them with full-byte writes once the reserved bits are understood.",
          "<code>|=</code> và <code>&amp;=</code> trên SFR phải được biên dịch thành một lệnh <code>ORL</code>/<code>ANL direct,#data</code> duy nhất (4 clock) để lệnh ghi rơi vào cửa sổ TA. Kiểm tra file <code>.lst</code>; Ch 07 cho thấy chuyện gì xảy ra khi không phải vậy. Vì OSC đọc lại không tin cậy, các dòng đọc-sửa-ghi này giả định trạng thái đã biết sau reset; Ch 07 sẽ thay bằng ghi cả byte khi đã hiểu các bit reserved.")
      ],
      elec: [
        P("At FSYS = 10 kHz the CPU still drives pins with the same strength; only the timing changes. Power consumption drops (DS operating current tables, Ch 24 measures it indirectly).", "Ở FSYS = 10 kHz, CPU vẫn lái chân với cùng độ mạnh; chỉ timing thay đổi. Công suất tiêu thụ giảm (bảng dòng hoạt động trong DS; Ch 24 sẽ đo gián tiếp).")
      ],
      meas: [
        TASK({
          title: L("CKDIV scaling", "Co giãn theo CKDIV"), tools: ["osc"],
          setup: L("CLO on P1.1, scope CH1; LED3 blink from 03.5 running.", "CLO trên P1.1, CH1 oscilloscope; chương trình nhấp nháy LED3 từ 03.5 đang chạy."),
          steps: [L("Build with CKDIV = 00H, 01H, 04H; measure CLO and the blink period each time.", "Build với CKDIV = 00H, 01H, 04H; đo CLO và chu kỳ nhấp nháy mỗi lần.")],
          expect: L("CLO and blink period scale exactly by 1 : 2 : 8.", "CLO và chu kỳ nhấp nháy co giãn đúng tỉ lệ 1 : 2 : 8."),
          record: L("Three CLO frequencies, three blink periods.", "Ba tần số CLO, ba chu kỳ nhấp nháy.")
        }),
        TASK({
          title: L("Measure LIRC", "Đo LIRC"), tools: ["la"],
          setup: L("Program: switch to LIRC, CLO on. Logic analyzer CH0 on P1.1 at 1 MS/s, capture 1 s.", "Chương trình: chuyển sang LIRC, bật CLO. Logic analyzer CH0 trên P1.1 ở 1 MS/s, capture 1 s."),
          steps: [
            L("Measure the mean frequency over 1 s.", "Đo tần số trung bình trong 1 s."),
            L("Repeat after warming the chip with a finger for 30 s.", "Lặp lại sau khi làm ấm chip bằng ngón tay trong 30 s.")
          ],
          expect: L("9 … 11 kHz at room temperature and VDD near 5 V (±10%); a small shift with temperature.", "9 … 11 kHz ở nhiệt độ phòng và VDD gần 5 V (±10%); thay đổi nhỏ theo nhiệt độ."),
          record: L("<code>&lt;measured&gt;</code> LIRC frequency, both temperatures. Keep it: Ch 22 and Ch 24 use it.", "Tần số LIRC <code>&lt;đo được&gt;</code>, ở cả hai nhiệt độ. Giữ lại: Ch 22 và Ch 24 dùng giá trị này.")
        })
      ],
      fail: [
        UL([
          L("<strong>Busy-wait at 10 kHz.</strong> A delay calibrated for 16 MHz lasts 1600 times longer; the program looks frozen.", "<strong>Vòng chờ bận ở 10 kHz.</strong> Delay hiệu chỉnh cho 16 MHz kéo dài gấp 1600 lần; chương trình trông như bị treo."),
          L("<strong>TA write not adjacent.</strong> The switch is silently ignored; CLO keeps the old frequency.", "<strong>Lệnh ghi TA không liền kề.</strong> Việc chuyển clock bị bỏ qua mà không báo; CLO giữ tần số cũ.")
        ])
      ],
      ts: [
        [L("Clock does not change", "Clock không đổi"), L("<code>.lst</code> around the TA writes; CKSWTF", "<code>.lst</code> quanh các lệnh ghi TA; CKSWTF"), L("Protected write outside the window, or illegal switch", "Lệnh ghi được bảo vệ nằm ngoài cửa sổ, hoặc chuyển clock không hợp lệ")],
        [L("Program seems dead after LIRC switch", "Chương trình như chết sau khi chuyển sang LIRC"), L("Marker pin over a long capture", "Chân đánh dấu trong một capture dài"), L("Still running, just 1600 × slower", "Vẫn chạy, chỉ chậm 1600 lần")]
      ],
      refl: [
        L("Why is CKDIV not protected while CKSWT is?", "Vì sao CKDIV không được bảo vệ còn CKSWT thì có?"),
        L("Your LIRC measures 9.3 kHz. What does a WDT time-out specified in LIRC cycles become?", "LIRC của bạn đo được 9.3 kHz. Thời gian time-out của WDT tính theo chu kỳ LIRC sẽ thành bao nhiêu?")
      ],
      exer: [
        { lvl: "b", v: L("Find the CKDIV value that gives FSYS closest to 1 MHz from 16 MHz.", "Tìm giá trị CKDIV cho FSYS gần 1 MHz nhất từ 16 MHz.") },
        { lvl: "c", v: L("Try to disable HIRC in CKEN while running on HIRC. Use the trace port to report CKEN before and after.", "Thử tắt HIRC trong CKEN khi đang chạy bằng HIRC. Dùng cổng trace báo CKEN trước và sau.") },
        { lvl: "x", v: L("Measure the time the program needs to return from LIRC to HIRC (marker edges around <code>to_hirc()</code>) and compare with the HIRC stable time in DS Table 8.3-1.", "Đo thời gian chương trình cần để quay lại HIRC từ LIRC (cạnh đánh dấu quanh <code>to_hirc()</code>) và so với thời gian ổn định HIRC trong DS Table 8.3-1.") }
      ]
    },

    /* ================================================================ 06.3 */
    {
      id: "l06-3", num: "06.3", h: 2.5,
      title: L("Running at 24 MHz", "Chạy ở 24 MHz"),
      kw: ["24 MHz", "HIRC24", "RCTRIM0", "RCTRIM1", "trim", "UID", "IAP", "READ_UID", "IAPCN", "IAPTRG", "frequency verification"],
      tools: ["osc"], hw: ["mcu", "c6"], ext: ["osc"], per: ["clk", "iap"], pins: ["P1.1"],
      overview: [
        P("The course target clock is 24 MHz. Setting HIRC24 alone is not enough: the reset trim value is made for 16 MHz, and the TRM warns that the result can be more than 1% off. The correct procedure loads a 24 MHz trim value stored by the factory. This lesson explains that procedure, marks clearly what the TRM does not say, and verifies the result the only way that counts: by measuring CLO.",
          "Clock mục tiêu của khóa học là 24 MHz. Chỉ đặt HIRC24 thì chưa đủ: giá trị trim lúc reset làm cho 16 MHz, và TRM cảnh báo kết quả có thể lệch hơn 1%. Quy trình đúng là nạp giá trị trim 24 MHz do nhà máy lưu sẵn. Lesson này giải thích quy trình đó, đánh dấu rõ những gì TRM không nói, và kiểm chứng kết quả bằng cách duy nhất đáng tin: đo CLO.")
      ],
      objectives: [
        L("Explain the role of RCTRIM0/RCTRIM1 and HIRC24.", "Giải thích vai trò của RCTRIM0/RCTRIM1 và HIRC24."),
        L("Read factory data with the IAP Unique Code read command.", "Đọc dữ liệu nhà máy bằng lệnh IAP đọc Unique Code."),
        L("Switch to 24 MHz and verify CLO within the DS tolerance.", "Chuyển sang 24 MHz và kiểm chứng CLO nằm trong dung sai DS."),
        L("List what depends on FSYS and must be recalculated.", "Liệt kê những gì phụ thuộc FSYS và phải tính lại.")
      ],
      prereq: { req: ["l06-2"], note: [P("Ch 25 covers IAP in depth; here only a read command is used, which cannot change the flash.", "Ch 25 học kỹ IAP; ở đây chỉ dùng một lệnh đọc, không thể thay đổi flash.")] },
      scope: [
        { d: "TRM", s: "Internal Oscillators, RCTRIM0/RCTRIM1", p: "166–168", what: L("9-bit trim, about 40 kHz per step; HIRC24 = RCTRIM1.4; reload the 24 MHz value \"from after UID\".", "Trim 9-bit, khoảng 40 kHz mỗi bước; HIRC24 = RCTRIM1.4; nạp lại giá trị 24 MHz \"from after UID\".") },
        { d: "TRM", s: "6.3.1 IAP, IAP Commands", p: "188", what: L("IAPEN (CHPCON.0, TA), IAPCN, IAPAH/IAPAL, IAPFD, IAPGO (IAPTRG.0, TA).", "IAPEN (CHPCON.0, TA), IAPCN, IAPAH/IAPAL, IAPFD, IAPGO (IAPTRG.0, TA).") },
        { d: "TRM", s: "6.3.4 96-Bit Unique Code (UCID)", p: "200", what: L("Read only by IAP; command 0100 (04H), address 0000H … 000BH.", "Chỉ đọc bằng IAP; lệnh 0100 (04H), địa chỉ 0000H … 000BH.") },
        { d: "DS", s: "8.3.1.2 Table 8.3-2 HIRC 24 MHz", p: "41", what: L("±2% at −20 … 85 °C, 2.4 … 5.5 V.", "±2% ở −20 … 85 °C, 2.4 … 5.5 V.") }
      ],
      hwNote: [P("CLO on P1.1 (C6).", "CLO trên P1.1 (C6).")],
      extNote: [],
      theory: [
        H("Trim and HIRC24", "Trim và HIRC24"),
        P("HIRC frequency is set by a 9-bit trim value: HIRCTRIM[8:1] in RCTRIM0 (84H) and HIRCTRIM.0 in RCTRIM1 (85H). One step is about 40 kHz; a smaller value makes HIRC faster (TRM p166). HIRC24 (RCTRIM1.4) selects 24 MHz mode. Both registers are TA protected and reset to the 16 MHz factory value.",
          "Tần số HIRC được đặt bởi giá trị trim 9-bit: HIRCTRIM[8:1] trong RCTRIM0 (84H) và HIRCTRIM.0 trong RCTRIM1 (85H). Mỗi bước khoảng 40 kHz; giá trị nhỏ hơn làm HIRC nhanh hơn (TRM p166). HIRC24 (RCTRIM1.4) chọn mode 24 MHz. Cả hai register đều được bảo vệ bằng TA và reset về giá trị 16 MHz của nhà máy."),
        P("TRM p168: setting only HIRC24 on top of the 16 MHz trim gives a deviation of more than 1%; the 24 MHz trim value should be reloaded \"from after UID\", and its bit 4 checked to confirm it suits 24 MHz.",
          "TRM p168: chỉ đặt HIRC24 trên giá trị trim 16 MHz cho sai lệch hơn 1%; giá trị trim 24 MHz nên được nạp lại \"from after UID\", và kiểm tra bit 4 của nó để xác nhận nó phù hợp cho 24 MHz."),
        NOTE("warn", L("Not specified in the TRM ⚠ (gap g21)", "TRM không ghi rõ ⚠ (gap g21)"), L("The TRM does not give the address of the 24 MHz trim value: the UID itself is at 0000H … 000BH, and \"after UID\" is not defined. Nuvoton's MS51 BSP (sample code, not a course source) reads two bytes at UID-read addresses 38H/39H for 24 MHz and 30H/31H for 16 MHz. The course uses these addresses only as a hypothesis, checks bit 4 as the TRM says, and accepts the result only if CLO measures 24 MHz ± 2%.", "TRM không cho địa chỉ của giá trị trim 24 MHz: UID nằm ở 0000H … 000BH, còn \"after UID\" không được định nghĩa. MS51 BSP của Nuvoton (sample code, không phải nguồn của khóa học) đọc hai byte ở địa chỉ UID-read 38H/39H cho 24 MHz và 30H/31H cho 16 MHz. Khóa học chỉ dùng các địa chỉ này như giả thuyết, kiểm tra bit 4 như TRM nói, và chỉ chấp nhận kết quả khi đo CLO được 24 MHz ± 2%.")),
        H("What changes at 24 MHz", "Những gì thay đổi ở 24 MHz"),
        UL([
          L("Every busy-wait loop: 1.5 × faster (recalibrate DELAY_N from 03.5).", "Mọi vòng chờ bận: nhanh hơn 1.5 lần (hiệu chỉnh lại DELAY_N từ 03.5)."),
          L("Timer tick, UART baud rate, I2C/SPI clock, ADC timing: all computed from FSYS (Ch 14–21).", "Tick timer, baud rate UART, clock I2C/SPI, timing ADC: đều tính từ FSYS (Ch 14–21)."),
          L("The temperature range for ±2% is −20 … 85 °C, narrower than for 16 MHz (DS p41).", "Dải nhiệt độ cho ±2% là −20 … 85 °C, hẹp hơn so với 16 MHz (DS p41)."),
          L("CLO at 24 MHz is the I/O maximum frequency (DS p44): keep it only for measurement.", "CLO ở 24 MHz bằng tần số I/O tối đa (DS p44): chỉ bật khi đo.")
        ]),
        TA_RECIPE
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "FUNCTION uid_read(addr) RETURNS byte          // IAP command 04H, read only\n  TA_WRITE(CHPCON, IAPEN = 1)\n  IAPCN = 0x04; IAPAH = 0; IAPAL = addr\n  TA_WRITE(IAPTRG, IAPGO = 1)                  // CPU waits until done\n  b = IAPFD\n  TA_WRITE(CHPCON, IAPEN = 0)\n  RETURN b\nEND\n\nPROCEDURE hirc_24mhz()\n  t0 = uid_read(0x38); t1 = uid_read(0x39)     // ⚠ g21: addresses from BSP, unverified\n  IF (t1 AND 0x10) == 0 THEN STOP \"value not marked for 24 MHz\"\n  TA_WRITE(RCTRIM0, t0)\n  TA_WRITE(RCTRIM1, t1)                        // includes HIRC24 = 1\n  // then measure CLO: accept only 23.52 … 24.48 MHz\nEND",
          "FUNCTION uid_read(addr) RETURNS byte          // lệnh IAP 04H, chỉ đọc\n  TA_WRITE(CHPCON, IAPEN = 1)\n  IAPCN = 0x04; IAPAH = 0; IAPAL = addr\n  TA_WRITE(IAPTRG, IAPGO = 1)                  // CPU chờ tới khi xong\n  b = IAPFD\n  TA_WRITE(CHPCON, IAPEN = 0)\n  RETURN b\nEND\n\nPROCEDURE hirc_24mhz()\n  t0 = uid_read(0x38); t1 = uid_read(0x39)     // ⚠ g21: địa chỉ lấy từ BSP, chưa kiểm chứng\n  IF (t1 AND 0x10) == 0 THEN STOP \"giá trị không dành cho 24 MHz\"\n  TA_WRITE(RCTRIM0, t0)\n  TA_WRITE(RCTRIM1, t1)                        // gồm cả HIRC24 = 1\n  // sau đó đo CLO: chỉ chấp nhận 23.52 … 24.48 MHz\nEND")),
        P("Addresses (TRM SFR tables): CHPCON 9FH, IAPTRG A4H, IAPAL A6H, IAPAH A7H, IAPFD AEH, IAPCN AFH, RCTRIM0 84H, RCTRIM1 85H, all on every page. Write the C yourself from the pseudo-code, using the TA recipe for each protected write; trace the two bytes you read before you write them into RCTRIM.",
          "Địa chỉ (bảng SFR của TRM): CHPCON 9FH, IAPTRG A4H, IAPAL A6H, IAPAH A7H, IAPFD AEH, IAPCN AFH, RCTRIM0 84H, RCTRIM1 85H, tất cả có ở mọi page. Tự viết mã C từ pseudo-code, dùng công thức TA cho mỗi lệnh ghi được bảo vệ; trace hai byte đọc được trước khi ghi chúng vào RCTRIM.")
      ],
      elec: [
        P("Nothing changes electrically at the pins, but the higher FSYS raises the operating current (DS operating current tables) and the CLO edges come closer together: at 24 MHz a period is 41.7 ns, so the few-ns edges take a larger share of it.", "Về điện tại các chân không có gì thay đổi, nhưng FSYS cao hơn làm tăng dòng hoạt động (bảng dòng hoạt động trong DS) và các cạnh CLO gần nhau hơn: ở 24 MHz một chu kỳ là 41.7 ns, nên các cạnh vài ns chiếm tỉ lệ lớn hơn.")
      ],
      meas: [
        TASK({
          title: L("Three ways to reach 24 MHz", "Ba cách để đạt 24 MHz"), tools: ["osc"],
          setup: L("CLO on P1.1, ×10 probe with ground spring, frequency counter on.", "CLO trên P1.1, probe ×10 với lò xo mass, bật bộ đếm tần số."),
          steps: [
            L("Trace RCTRIM0/RCTRIM1 after reset, then the two bytes read at 30H/31H and 38H/39H.", "Trace RCTRIM0/RCTRIM1 sau reset, rồi hai byte đọc được ở 30H/31H và 38H/39H."),
            L("Case A: set only HIRC24 on top of the reset trim. Measure CLO.", "Trường hợp A: chỉ đặt HIRC24 trên giá trị trim lúc reset. Đo CLO."),
            L("Case B: load the 38H/39H values (if bit 4 is set). Measure CLO.", "Trường hợp B: nạp giá trị ở 38H/39H (nếu bit 4 bằng 1). Đo CLO."),
            L("Case C: back to 16 MHz with the reset trim (power cycle). Measure CLO.", "Trường hợp C: quay về 16 MHz với trim lúc reset (tắt bật nguồn). Đo CLO.")
          ],
          expect: L("If the bytes at 30H/31H equal the reset trim, that supports the BSP hypothesis. Case B within 23.52 … 24.48 MHz; case A possibly further off (TRM: more than 1%). If case B fails, record the values and stop: gap g21 stays open and the course runs at 16 MHz.", "Nếu các byte ở 30H/31H bằng trim lúc reset, điều đó ủng hộ giả thuyết từ BSP. Trường hợp B nằm trong 23.52 … 24.48 MHz; trường hợp A có thể lệch nhiều hơn (TRM: hơn 1%). Nếu B không đạt, ghi lại các giá trị và dừng: gap g21 vẫn mở và khóa học chạy ở 16 MHz."),
          record: L("All trim bytes, three CLO frequencies, the decision.", "Mọi byte trim, ba tần số CLO, quyết định cuối cùng.")
        })
      ],
      fail: [
        UL([
          L("<strong>HIRC24 without the right trim.</strong> The chip runs, but more than 1% off: UART at high baud rates fails intermittently (Ch 17).", "<strong>HIRC24 không có trim đúng.</strong> Chip vẫn chạy nhưng lệch hơn 1%: UART ở baud rate cao lỗi lúc có lúc không (Ch 17)."),
          L("<strong>Writing an unverified value into RCTRIM.</strong> A wrong trim can push HIRC far from 24 MHz. A reset restores the factory 16 MHz trim, so the chip is not damaged.", "<strong>Ghi giá trị chưa kiểm chứng vào RCTRIM.</strong> Trim sai có thể đẩy HIRC xa 24 MHz. Reset sẽ khôi phục trim 16 MHz của nhà máy, nên chip không hỏng.")
        ])
      ],
      ts: [
        [L("CLO unchanged after the procedure", "CLO không đổi sau quy trình"), L("TA writes adjacent? IAPEN set?", "Lệnh ghi TA có liền kề không? Đã đặt IAPEN chưa?"), L("Protected write discarded", "Lệnh ghi được bảo vệ bị bỏ")],
        [L("Bytes read are FFH", "Byte đọc được là FFH"), L("IAPCN value, IAPEN, address", "Giá trị IAPCN, IAPEN, địa chỉ"), L("Wrong command or address", "Sai lệnh hoặc địa chỉ")],
        [L("CLO near 24 MHz but outside ±2%", "CLO gần 24 MHz nhưng ngoài ±2%"), L("Which trim was loaded", "Đã nạp trim nào"), L("Case A behaviour, or wrong trim location", "Hành vi của trường hợp A, hoặc sai vị trí trim")]
      ],
      refl: [
        L("Which evidence would make you close gap g21, and which would keep it open?", "Bằng chứng nào khiến bạn đóng gap g21, và bằng chứng nào giữ nó mở?"),
        L("Is 24 MHz worth it for this course? List what you gain and what you pay.", "24 MHz có đáng không cho khóa học này? Liệt kê được gì và mất gì.")
      ],
      exer: [
        { lvl: "b", v: L("Rebuild <code>delay.c</code> of 05.4 with FSYS_HZ = 24000000, measure <code>delay_ms(250)</code> and <code>delay_us(100)</code> against the predicted 250.22 ms and 100.79 µs, and repeat Task 1 C/D of 05.4 at 24 MHz (M40).", "Build lại <code>delay.c</code> của 05.4 với FSYS_HZ = 24000000, đo <code>delay_ms(250)</code> và <code>delay_us(100)</code> so với giá trị dự đoán 250.22 ms và 100.79 µs, và lặp lại Bài đo 1 C/D của 05.4 ở 24 MHz (M40).") },
        { lvl: "c", v: L("Write <code>clock_init()</code> that selects 16 or 24 MHz and reports through the trace port which one is active and why.", "Viết <code>clock_init()</code> chọn 16 hoặc 24 MHz và báo qua cổng trace cái nào đang dùng và vì sao.") },
        { lvl: "x", v: L("Change the 24 MHz trim by ±1 step and measure the frequency change. Does it match the TRM's \"about 40 kHz\"?", "Đổi trim 24 MHz ±1 bước và đo thay đổi tần số. Có khớp \"khoảng 40 kHz\" của TRM không?") }
      ]
    }
  ]);
})(window.LK);
