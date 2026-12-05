/*
 * Chapter 04: Measurement tools & evidence (15 h)
 * Tools confirmed by the owner: logic analyzer 24 MS/s (Saleae Logic app),
 * oscilloscope 100 MHz / 1 GSa/s / 240 kpts / rise time < 3 ns / 8-bit / FFT,
 * signal generator about 2.5 Vpp, symmetric around 0 V, no DC offset.
 * No DMM, PSU or ammeter. Unknown logic analyzer limits: gap g19.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  K.add("ch04", [
    /* ================================================================ 04.1 */
    {
      id: "l04-1", num: "04.1", h: 2.5,
      title: L("Choosing the right tool for a question", "Chọn đúng công cụ cho một câu hỏi"),
      kw: ["logic analyzer", "oscilloscope", "signal generator", "terminal", "measurement question", "resolution", "bandwidth", "evidence"],
      tools: ["la", "osc", "fgen", "term"], hw: [], ext: ["la", "osc", "fgen", "term"], per: [], pins: [],
      overview: [
        P("Every measurement starts with a question, not with a probe. This lesson maps the questions firmware work asks (when, how long, which order, what level, what shape) to the four tools on the bench, and states what this bench cannot do: there is no multimeter, no bench supply and no ammeter.",
          "Mọi phép đo bắt đầu từ một câu hỏi, không phải từ probe. Lesson này ghép các câu hỏi thường gặp khi làm firmware (khi nào, bao lâu, thứ tự nào, mức nào, dạng nào) với bốn công cụ trên bàn, và nêu rõ bàn đo này không làm được gì: không có đồng hồ vạn năng, không có nguồn lab và không có ampe kế.")
      ],
      objectives: [
        L("Turn a vague problem into a measurable question.", "Biến một vấn đề mơ hồ thành câu hỏi đo được."),
        L("Choose between logic analyzer and oscilloscope from the question.", "Chọn giữa logic analyzer và oscilloscope theo câu hỏi."),
        L("State the limit of each tool on this bench.", "Nêu giới hạn của từng công cụ trên bàn đo này."),
        L("Replace a missing instrument with an indirect method and state its uncertainty.", "Thay công cụ còn thiếu bằng phương pháp gián tiếp và nêu độ bất định.")
      ],
      prereq: { req: ["ch01"], note: [] },
      scope: [
        { d: "DS", s: "8.3 AC Electrical Characteristics, Table 8.3-5", p: "44", what: L("I/O rise/fall times and the 24 MHz maximum I/O frequency: what the tools must resolve.", "Rise/fall time của I/O và tần số I/O tối đa 24 MHz: những gì công cụ phải phân giải được.") },
        { d: "DS", s: "8.2 DC Electrical Characteristics", p: "37–39", what: L("Logic levels: what a measured voltage is compared with.", "Mức logic: điện áp đo được so sánh với gì.") }
      ],
      hwNote: [],
      extNote: [P("All four tools are described in <a href=\"#/view/kit\">KIT view</a>. Missing: DMM, PSU, ammeter.", "Bốn công cụ được mô tả ở <a href=\"#/view/kit\">KIT view</a>. Thiếu: DMM, PSU, ampe kế.")],
      theory: [
        H("Questions and tools", "Câu hỏi và công cụ"),
        TBL([L("Question", "Câu hỏi"), L("Tool", "Công cụ"), L("Why", "Lý do")], [
          [L("When does X happen, how long does it last, in which order?", "X xảy ra khi nào, kéo dài bao lâu, theo thứ tự nào?"), L("Logic analyzer", "Logic analyzer"), L("Many channels, long captures, protocol decoders", "Nhiều kênh, capture dài, giải mã giao thức")],
          [L("What voltage? What does the edge look like? Is there ringing or noise?", "Điện áp bao nhiêu? Cạnh trông thế nào? Có dao động hay nhiễu không?"), L("Oscilloscope", "Oscilloscope"), L("Analog view, 8-bit amplitude, 1 GSa/s", "Hiển thị analog, biên độ 8-bit, 1 GSa/s")],
          [L("What does the firmware think is happening?", "Firmware nghĩ điều gì đang xảy ra?"), L("Terminal (UART)", "Terminal (UART)"), L("Text from the program (from Ch 17)", "Chữ do chương trình in ra (từ Ch 17)")],
          [L("How does the input react to a known analog signal?", "Input phản ứng thế nào với tín hiệu analog đã biết?"), L("Signal generator + oscilloscope", "Bộ phát sóng + oscilloscope"), L("Only through the bias network (lesson 04.4)", "Chỉ qua mạch bias (lesson 04.4)")]
        ]),
        H("Without a multimeter, supply or ammeter", "Không có đồng hồ vạn năng, nguồn lab hay ampe kế"),
        UL([
          L("<strong>DC voltage:</strong> oscilloscope in DC coupling, read the mean. Uncertainty: the 8-bit step at the chosen V/div plus the scope's DC accuracy.", "<strong>Điện áp DC:</strong> oscilloscope ở DC coupling, đọc giá trị trung bình. Độ bất định: bước 8-bit ở V/div đã chọn cộng độ chính xác DC của máy."),
          L("<strong>Current:</strong> voltage across a known resistor, as CH1 − CH2 with both grounds on GND. Uncertainty: resistor tolerance plus two voltage readings.", "<strong>Dòng điện:</strong> điện áp trên một điện trở đã biết, tính bằng CH1 − CH2 với cả hai mass ở GND. Độ bất định: dung sai điện trở cộng hai lần đọc điện áp."),
          L("<strong>Supply:</strong> the KIT supply (4.7 … 5.0 V) is fixed by the USB source; experiments that need another VDD are analysis-only.", "<strong>Nguồn:</strong> nguồn KIT (4.7 … 5.0 V) do nguồn USB quyết định; thí nghiệm cần VDD khác chỉ ở dạng phân tích.")
        ]),
        NOTE("", L("Resolution is not accuracy", "Độ phân giải không phải độ chính xác"), L("A 24 MS/s capture places an edge to within one sample (about 41.7 ns), but the time base it uses has its own error. An 8-bit scope shows 256 levels, but the gain error is separate. Write both into the record.", "Capture 24 MS/s đặt được cạnh trong phạm vi một mẫu (khoảng 41.7 ns), nhưng time base của nó có sai số riêng. Oscilloscope 8-bit hiển thị 256 mức, nhưng sai số gain là chuyện khác. Ghi cả hai vào bản ghi."))
      ],
      fw: [
        P("Firmware can help the tools: a spare pin toggled at a known point turns an invisible event into an edge (lesson 04.5).", "Firmware có thể giúp công cụ: một chân trống được đảo tại một điểm đã biết biến sự kiện vô hình thành một cạnh (lesson 04.5)."),
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE plan_measurement(problem)\n  question = rewrite problem as WHEN / HOW LONG / ORDER / LEVEL / SHAPE\n  IF question is LEVEL or SHAPE THEN tool = oscilloscope\n  ELSE tool = logic analyzer\n  needed_resolution = smallest time or voltage step that changes the answer\n  CHECK tool limit < needed_resolution   ELSE choose another method\n  WRITE expected result BEFORE measuring\nEND",
          "PROCEDURE plan_measurement(problem)\n  question = viết lại problem thành KHI NÀO / BAO LÂU / THỨ TỰ / MỨC / DẠNG\n  IF question là MỨC hoặc DẠNG THEN tool = oscilloscope\n  ELSE tool = logic analyzer\n  needed_resolution = bước thời gian hoặc điện áp nhỏ nhất làm thay đổi câu trả lời\n  CHECK giới hạn tool < needed_resolution   ELSE chọn phương pháp khác\n  WRITE kết quả mong đợi TRƯỚC khi đo\nEND"))
      ],
      elec: [],
      meas: [
        TASK({
          title: L("Plan, do not measure yet", "Lập kế hoạch, chưa đo"), tools: [],
          setup: L("Paper only.", "Chỉ cần giấy."),
          steps: [
            L("For each problem, write the question, the tool, the settings and the expected result: (a) LED3 blink period; (b) V<sub>OH</sub> of P1.5 with LED3 on; (c) whether SW4 bounces; (d) the time from reset release to the first instruction of <code>main()</code>.", "Với mỗi vấn đề, viết câu hỏi, công cụ, thiết lập và kết quả mong đợi: (a) chu kỳ nhấp nháy LED3; (b) V<sub>OH</sub> của P1.5 khi LED3 sáng; (c) SW4 có dội phím không; (d) thời gian từ lúc nhả reset tới lệnh đầu tiên của <code>main()</code>."),
            L("Mark which ones need firmware help.", "Đánh dấu vấn đề nào cần firmware hỗ trợ.")
          ],
          expect: L("(a) logic analyzer; (b) oscilloscope; (c) both: logic analyzer for timing, oscilloscope for the analog shape; (d) logic analyzer with a marker pin set at the start of <code>main()</code>.", "(a) logic analyzer; (b) oscilloscope; (c) cả hai: logic analyzer cho timing, oscilloscope cho dạng analog; (d) logic analyzer với chân đánh dấu được đặt ở đầu <code>main()</code>."),
          record: L("The four plans; keep them for lesson 04.5.", "Bốn kế hoạch; giữ lại cho lesson 04.5.")
        })
      ],
      fail: [
        UL([
          L("<strong>Measuring first, asking later.</strong> A capture without a question becomes a picture without a conclusion.", "<strong>Đo trước, hỏi sau.</strong> Một lần capture không có câu hỏi thành ra một bức ảnh không có kết luận."),
          L("<strong>Logic analyzer for an analog question.</strong> It only says above or below its threshold; a pin at 2.5 V may read as 1 or 0.", "<strong>Dùng logic analyzer cho câu hỏi analog.</strong> Nó chỉ cho biết trên hay dưới ngưỡng; một chân ở 2.5 V có thể đọc là 1 hoặc 0.")
        ])
      ],
      ts: [
        [L("The capture shows nothing useful", "Capture không cho thấy gì hữu ích"), L("Was there a written question?", "Có câu hỏi viết ra trước không?"), L("No question, wrong tool", "Không có câu hỏi, sai công cụ")],
        [L("Two tools disagree", "Hai công cụ cho kết quả khác nhau"), L("Threshold versus analog level", "Ngưỡng so với mức analog"), L("The signal sits near the logic analyzer threshold", "Tín hiệu nằm gần ngưỡng của logic analyzer")]
      ],
      refl: [
        L("Which question in Part I could you not answer with this bench, and what would you need?", "Câu hỏi nào trong Part I bạn không trả lời được với bàn đo này, và cần gì để trả lời?"),
        L("Why write the expected result before the measurement?", "Vì sao phải viết kết quả mong đợi trước khi đo?")
      ],
      exer: [
        { lvl: "b", v: L("Write measurement plans for three problems from Ch 01 lessons.", "Viết kế hoạch đo cho ba vấn đề từ các lesson Ch 01.") },
        { lvl: "c", v: L("Estimate the uncertainty of an LED current obtained as (CH1 − CH2) / 330 Ω with 5% resistors and 1 V/div.", "Ước lượng độ bất định của dòng LED tính bằng (CH1 − CH2) / 330 Ω với điện trở 5% và 1 V/div.") }
      ]
    },

    /* ================================================================ 04.2 */
    {
      id: "l04-2", num: "04.2", h: 3,
      title: L("Logic analyzer: sampling, threshold and trigger", "Logic analyzer: lấy mẫu, ngưỡng và trigger"),
      kw: ["logic analyzer", "sample rate", "24 MS/s", "oversampling", "threshold", "trigger", "glitch", "Saleae Logic", "protocol decoder"],
      tools: ["la"], hw: ["led3", "c5", "c6", "sw4"], ext: ["la"], per: ["gpio"], pins: ["P1.5", "P1.2"],
      overview: [
        P("A logic analyzer samples each input at fixed intervals and stores one bit per sample: above or below its threshold. Everything it shows follows from that. This lesson sets up the 24 MS/s analyzer with the Saleae Logic app, chooses a sample rate for a given signal, uses triggers, and shows the two classic illusions: missed pulses and false timing.",
          "Logic analyzer lấy mẫu mỗi input theo chu kỳ cố định và lưu một bit cho mỗi mẫu: trên hay dưới ngưỡng. Mọi thứ nó hiển thị đều bắt nguồn từ đó. Lesson này thiết lập logic analyzer 24 MS/s với phần mềm Saleae Logic, chọn sample rate cho một tín hiệu, dùng trigger, và cho thấy hai ảo ảnh kinh điển: mất xung và sai timing.")
      ],
      objectives: [
        L("Choose a sample rate from the shortest pulse you must see.", "Chọn sample rate theo xung ngắn nhất cần thấy."),
        L("State the timing uncertainty of a capture (±1 sample per edge).", "Nêu độ bất định timing của một capture (±1 mẫu mỗi cạnh)."),
        L("Use an edge trigger and a pre-trigger buffer.", "Dùng trigger cạnh và vùng đệm trước trigger."),
        L("Explain why a logic analyzer cannot show a bad level.", "Giải thích vì sao logic analyzer không thể cho thấy mức điện áp sai.")
      ],
      prereq: { req: ["l04-1"], note: [] },
      scope: [
        { d: "DS", s: "Table 8.2-7 Input characteristics", p: "39", what: L("MS51 V<sub>IL</sub>/V<sub>IH</sub>: compare with the analyzer threshold.", "V<sub>IL</sub>/V<sub>IH</sub> của MS51: so với ngưỡng của logic analyzer.") },
        { d: "DS", s: "Table 8.3-5 I/O AC characteristics", p: "44", what: L("I/O maximum frequency 24 MHz: faster than the analyzer can resolve.", "Tần số I/O tối đa 24 MHz: nhanh hơn khả năng phân giải của logic analyzer.") }
      ],
      hwNote: [P("LED3 blink program from lesson 03.5 on P1.5; SW4 on P1.2 (header C6) for the bounce capture.", "Chương trình nhấp nháy LED3 từ lesson 03.5 trên P1.5; SW4 trên P1.2 (header C6) để capture dội phím.")],
      extNote: [
        NOTE("warn", L("Unknown limits ⚠ (gap g19)", "Giới hạn chưa biết ⚠ (gap g19)"), L("Input voltage range, logic threshold and channel count of this analyzer are not documented in the course sources. Check them in the analyzer's own documentation before connecting it to a 5 V KIT. The lessons assume at least 3 channels.", "Dải điện áp input, ngưỡng logic và số kênh của logic analyzer này không có trong tài liệu khóa học. Kiểm tra trong tài liệu của chính thiết bị trước khi nối vào KIT 5 V. Các lesson giả định có ít nhất 3 kênh."))
      ],
      theory: [
        H("Sampling", "Lấy mẫu"),
        P("At 24 MS/s the analyzer takes a sample every 1 / 24 MHz ≈ 41.7 ns. An edge is known only to lie between two samples, so each edge time has an uncertainty of one sample, and a measured width has up to ±1 sample (±41.7 ns) of error. A pulse shorter than one sample may vanish completely.",
          "Ở 24 MS/s, logic analyzer lấy một mẫu mỗi 1 / 24 MHz ≈ 41.7 ns. Chỉ biết cạnh nằm giữa hai mẫu, nên thời điểm mỗi cạnh có độ bất định một mẫu, và độ rộng đo được có sai số tới ±1 mẫu (±41.7 ns). Xung ngắn hơn một mẫu có thể biến mất hoàn toàn."),
        TBL([L("Shortest pulse", "Xung ngắn nhất"), L("Rule of thumb", "Quy tắc kinh nghiệm"), L("This analyzer", "Logic analyzer này")], [
          ["≥ 1 ms", L("10 × oversampling or more", "Lấy mẫu dư ≥ 10 lần"), L("1 MS/s is enough", "1 MS/s là đủ")],
          ["≈ 1 µs", L("≥ 4 samples per pulse", "≥ 4 mẫu mỗi xung"), L("24 MS/s gives 24 samples", "24 MS/s cho 24 mẫu")],
          ["≈ 125 ns (two CPU clocks at 16 MHz)", L("≥ 4 samples per pulse", "≥ 4 mẫu mỗi xung"), L("Only 3 samples: unreliable, use the oscilloscope", "Chỉ 3 mẫu: không tin cậy, dùng oscilloscope")],
          ["< 41.7 ns", "—", L("May be missed entirely", "Có thể bị mất hoàn toàn")]
        ]),
        H("Threshold", "Ngưỡng"),
        P("Each sample is compared with one threshold. A signal that never reaches a valid MS51 V<sub>IH</sub> may still look perfect on the analyzer if it crosses the analyzer threshold, and the opposite. The analyzer answers \"when\", never \"is this level valid\".",
          "Mỗi mẫu được so sánh với một ngưỡng. Tín hiệu không bao giờ đạt V<sub>IH</sub> hợp lệ của MS51 vẫn có thể trông hoàn hảo trên logic analyzer nếu nó vượt ngưỡng của analyzer, và ngược lại. Logic analyzer trả lời \"khi nào\", không bao giờ trả lời \"mức này có hợp lệ không\"."),
        H("Trigger and buffer", "Trigger và bộ đệm"),
        P("A trigger defines time zero: for example, the first falling edge on CH0. Data before the trigger (pre-trigger) shows what led to the event. Long captures at high rates use a lot of PC memory; choose the rate from the table, not the maximum.",
          "Trigger xác định thời điểm 0: ví dụ, cạnh xuống đầu tiên trên CH0. Dữ liệu trước trigger (pre-trigger) cho thấy điều gì dẫn tới sự kiện. Capture dài ở tốc độ cao dùng nhiều bộ nhớ PC; chọn sample rate theo bảng, không phải chọn mức cao nhất.")
      ],
      fw: [
        P("No new firmware: the lesson reuses the LED3 blink and the reset-time behaviour of SW4 (input-only after reset, with the KIT pull-up).", "Không có firmware mới: lesson dùng lại chương trình nhấp nháy LED3 và hành vi sau reset của SW4 (input-only sau reset, có pull-up trên KIT).")
      ],
      elec: [
        P("Ground first, then signal. The analyzer ground clip joins its USB ground (the PC) with the KIT ground: both are already connected through the KIT USB cable if the analyzer and the KIT use the same PC, so no current flows in the clip. With a second PC or a laptop on another supply, connect the ground before any signal.",
          "Nối mass trước, tín hiệu sau. Kẹp mass của logic analyzer nối mass USB của nó (máy tính) với mass KIT: hai mass này đã nối với nhau qua cáp USB của KIT nếu analyzer và KIT cùng cắm một PC, nên không có dòng chạy qua kẹp. Với PC thứ hai hoặc laptop dùng nguồn khác, nối mass trước mọi tín hiệu.")
      ],
      meas: [
        TASK({
          title: L("Sample rate and timing error", "Sample rate và sai số timing"), tools: ["la"],
          setup: L("CH0 on P1.5 (C5), ground on C5 GND1; LED3 blink running.", "CH0 trên P1.5 (C5), mass ở GND1 của C5; chương trình nhấp nháy LED3 đang chạy."),
          steps: [
            L("Capture 5 s at 24 MS/s, then at 1 MS/s, then at the lowest rate the app offers.", "Capture 5 s ở 24 MS/s, rồi 1 MS/s, rồi sample rate thấp nhất mà phần mềm cho phép."),
            L("Measure the same HIGH time in each capture.", "Đo cùng một thời gian HIGH ở mỗi capture.")
          ],
          expect: L("The three values agree within one sample period of the slowest capture. Increasing the rate beyond that adds nothing for this signal.", "Ba giá trị trùng nhau trong phạm vi một chu kỳ mẫu của capture chậm nhất. Tăng sample rate hơn nữa không thêm gì cho tín hiệu này."),
          record: L("HIGH time at each rate and the sample period.", "Thời gian HIGH ở mỗi sample rate và chu kỳ mẫu.")
        }),
        TASK({
          title: L("Capture switch bounce", "Capture dội phím"), tools: ["la"],
          setup: L("CH1 on P1.2 (SW4, header C6). 24 MS/s, trigger on the falling edge of CH1, 10% pre-trigger, 100 ms capture. Any program that leaves P1.2 input-only (the blink is fine).", "CH1 trên P1.2 (SW4, header C6). 24 MS/s, trigger cạnh xuống của CH1, pre-trigger 10%, capture 100 ms. Chương trình nào để P1.2 ở input-only đều được (chương trình nhấp nháy là đủ)."),
          steps: [
            L("Press SW4 ten times; count the edges after each trigger.", "Nhấn SW4 mười lần; đếm số cạnh sau mỗi lần trigger."),
            L("Measure the time from the first to the last edge of each press.", "Đo thời gian từ cạnh đầu tới cạnh cuối của mỗi lần nhấn.")
          ],
          expect: L("Anything from one clean edge to a burst of edges; the bounce time is a property of this switch and is not published. Record it: Ch 10 uses it to choose the debounce time.", "Từ một cạnh sạch tới một chùm cạnh; thời gian dội là đặc tính của nút này và không có thông số công bố. Ghi lại: Ch 10 dùng nó để chọn thời gian chống dội."),
          record: L("Number of edges and bounce time for each press; the longest.", "Số cạnh và thời gian dội của mỗi lần nhấn; giá trị dài nhất.")
        })
      ],
      fail: [
        UL([
          L("<strong>Too low a rate.</strong> Short bounce pulses disappear; the switch looks clean.", "<strong>Sample rate quá thấp.</strong> Các xung dội ngắn biến mất; nút trông sạch."),
          L("<strong>Probe on the wrong header pin.</strong> A flat line looks like \"the firmware does nothing\". Check one known signal first.", "<strong>Probe sai chân header.</strong> Một đường phẳng trông như \"firmware không làm gì\". Kiểm tra một tín hiệu đã biết trước."),
          L("<strong>Trusting the level.</strong> The analyzer shows clean 0/1 even for a signal that is invalid for the MS51.", "<strong>Tin vào mức điện áp.</strong> Logic analyzer vẫn hiển thị 0/1 sạch kể cả với tín hiệu không hợp lệ cho MS51.")
        ])
      ],
      ts: [
        [L("Flat line on every channel", "Đường phẳng trên mọi kênh"), L("Ground clip, channel mapping in the app", "Kẹp mass, gán kênh trong phần mềm"), L("No ground or wrong channel", "Không có mass hoặc sai kênh")],
        [L("Capture never starts", "Capture không bao giờ bắt đầu"), L("Trigger channel and edge", "Kênh và cạnh trigger"), L("Waiting for an edge that never comes", "Chờ một cạnh không bao giờ đến")],
        [L("Widths differ slightly between captures", "Độ rộng khác nhau chút ít giữa các capture"), L("Sample period", "Chu kỳ mẫu"), L("±1 sample quantisation: expected", "Lượng tử hóa ±1 mẫu: bình thường")]
      ],
      refl: [
        L("A 100 ns glitch appears in one capture and not in the next. What do you conclude, and what do you check next?", "Một glitch 100 ns xuất hiện ở capture này mà không có ở capture sau. Bạn kết luận gì, và kiểm tra gì tiếp?"),
        L("Why can the analyzer show a clean edge while the MS51 reads the same signal wrongly?", "Vì sao logic analyzer thấy cạnh sạch nhưng MS51 lại đọc sai cùng tín hiệu đó?")
      ],
      exer: [
        { lvl: "b", v: L("Compute the minimum sample rate for a 10 µs pulse with at least 5 samples per pulse.", "Tính sample rate tối thiểu cho xung 10 µs với ít nhất 5 mẫu mỗi xung.") },
        { lvl: "c", v: L("Capture 50 presses of SW4 and draw a histogram of bounce times.", "Capture 50 lần nhấn SW4 và vẽ histogram thời gian dội.") },
        { lvl: "x", v: L("Probe P1.5 with the logic analyzer and the oscilloscope at the same time in quasi mode (lesson 03.5). Explain any disagreement.", "Đo P1.5 bằng logic analyzer và oscilloscope cùng lúc ở mode quasi (lesson 03.5). Giải thích mọi khác biệt.") }
      ]
    },

    /* ================================================================ 04.3 */
    {
      id: "l04-3", num: "04.3", h: 3.5,
      title: L("Oscilloscope: bandwidth, probes and grounding", "Oscilloscope: băng thông, probe và nối mass"),
      kw: ["oscilloscope", "bandwidth", "rise time", "probe", "×1", "×10", "ground spring", "trigger", "Auto", "Normal", "Single", "memory depth", "FFT", "8-bit"],
      tools: ["osc"], hw: ["led3", "c5"], ext: ["osc"], per: ["gpio"], pins: ["P1.5"],
      overview: [
        P("The oscilloscope shows voltage against time, but every part of the chain (probe, ground lead, bandwidth, sample memory) changes what you see. This lesson works out what the 100 MHz, 1 GSa/s, 240 kpts, 8-bit scope can and cannot show of an MS51 edge, and how a long ground lead creates ringing that is not on the board.",
          "Oscilloscope hiển thị điện áp theo thời gian, nhưng mọi phần trong chuỗi đo (probe, dây mass, băng thông, bộ nhớ mẫu) đều thay đổi điều bạn thấy. Lesson này tính xem oscilloscope 100 MHz, 1 GSa/s, 240 kpts, 8-bit có thể và không thể cho thấy gì của một cạnh MS51, và vì sao dây mass dài tạo ra dao động không có trên board.")
      ],
      objectives: [
        L("Estimate the measured rise time from the signal and scope rise times.", "Ước lượng rise time đo được từ rise time của tín hiệu và của oscilloscope."),
        L("Choose ×1 or ×10, and compensate a ×10 probe.", "Chọn ×1 hay ×10, và bù probe ×10."),
        L("Explain the time window set by the 240 kpts memory.", "Giải thích cửa sổ thời gian do bộ nhớ 240 kpts quyết định."),
        L("Use Auto, Normal and Single trigger modes deliberately.", "Dùng có chủ đích các chế độ trigger Auto, Normal và Single.")
      ],
      prereq: { req: ["l04-1", "l03-5"], note: [] },
      scope: [
        { d: "DS", s: "Table 8.3-5 I/O AC characteristics", p: "44", what: L("Output rise/fall times depend on C<sub>L</sub>, VDD and the PxSR slew-rate bit; from a few ns to about 20 ns. The text layout of this table is hard to read: use the PDF page.", "Rise/fall time của output phụ thuộc C<sub>L</sub>, VDD và bit slew rate PxSR; từ vài ns tới khoảng 20 ns. Bố cục bảng này khó đọc: xem trực tiếp trang PDF.") }
      ],
      hwNote: [P("LED3 blink (lesson 03.5) on P1.5, oscilloscope on header C5.", "Chương trình nhấp nháy LED3 (lesson 03.5) trên P1.5, oscilloscope trên header C5.")],
      extNote: [P("Owner specs (gap g17): 100 MHz, 1 GSa/s, 240 kpts, rise time &lt; 3 ns, 8-bit, FFT.", "Thông số từ chủ KIT (gap g17): 100 MHz, 1 GSa/s, 240 kpts, rise time &lt; 3 ns, 8-bit, FFT.")],
      theory: [
        H("Bandwidth and rise time", "Băng thông và rise time"),
        P("For a scope with bandwidth BW, its own rise time is about 0.35 / BW: 0.35 / 100 MHz = 3.5 ns (the owner's figure \"&lt; 3 ns\" is consistent). The measured rise time combines both:",
          "Với oscilloscope có băng thông BW, rise time của chính nó khoảng 0.35 / BW: 0.35 / 100 MHz = 3.5 ns (con số \"&lt; 3 ns\" của chủ KIT là phù hợp). Rise time đo được là tổ hợp của cả hai:"),
        CODE("text", L("Rise time combination", "Tổ hợp rise time"), "t_meas ≈ sqrt( t_signal² + t_scope² + t_probe² )\n\nexample: t_signal = 5 ns, t_scope = 3.5 ns, probe ignored\n         t_meas ≈ sqrt(25 + 12.25) ≈ 6.1 ns   (+22 %)"),
        P("So an MS51 edge of a few ns is visible but stretched; an edge of 15 … 20 ns is measured almost correctly. Report fast edges as \"≤ measured value\", never as the true value.",
          "Vì vậy cạnh MS51 vài ns nhìn thấy được nhưng bị kéo dài; cạnh 15 … 20 ns được đo gần đúng. Ghi cạnh nhanh dưới dạng \"≤ giá trị đo\", không bao giờ coi là giá trị thật."),
        H("Probes", "Probe"),
        TBL([L("Setting", "Thiết lập"), L("Good for", "Phù hợp cho"), L("Watch out", "Cần chú ý")], [
          ["×1", L("Small signals, slow DC levels", "Tín hiệu nhỏ, mức DC chậm"), L("Bandwidth typically only a few MHz; heavier load", "Băng thông thường chỉ vài MHz; tải nặng hơn")],
          ["×10", L("Edges, anything digital", "Cạnh, mọi tín hiệu số"), L("Must be compensated on the scope calibrator; scope channel set to ×10", "Phải bù trên đầu calibrator của máy; đặt kênh ở ×10")]
        ]),
        P("The ground lead is an inductor: a 15 cm clip lead and the probe capacitance form a resonant circuit that rings on fast edges. A short ground spring on the probe tip removes most of it. If the ringing changes when you move the ground lead, it is in the measurement, not on the board.",
          "Dây mass là một cuộn cảm: dây kẹp 15 cm cùng điện dung probe tạo mạch cộng hưởng, dao động khi có cạnh nhanh. Lò xo mass ngắn ở đầu probe loại bỏ phần lớn hiện tượng này. Nếu dao động thay đổi khi bạn di chuyển dây mass, nó nằm ở phép đo chứ không phải trên board."),
        H("Memory, sample rate and time window", "Bộ nhớ, sample rate và cửa sổ thời gian"),
        P("240 kpts at 1 GSa/s covers only 240 µs. On slower time bases the scope lowers its sample rate to keep the window: at 10 ms/div (100 ms on screen) it samples at about 2.4 MSa/s, so a 125 ns pulse can disappear. Zoom in on a slow capture and you are looking at fewer samples than you think.",
          "240 kpts ở 1 GSa/s chỉ phủ 240 µs. Ở time base chậm hơn, máy giảm sample rate để giữ cửa sổ: ở 10 ms/div (100 ms trên màn hình) nó lấy mẫu khoảng 2.4 MSa/s, nên xung 125 ns có thể biến mất. Phóng to một capture chậm, bạn đang xem ít mẫu hơn bạn nghĩ."),
        H("Trigger modes", "Chế độ trigger"),
        UL([
          L("<strong>Auto:</strong> draws even without a trigger; good for finding a signal and for DC levels.", "<strong>Auto:</strong> vẫn vẽ khi không có trigger; tốt để tìm tín hiệu và đo mức DC."),
          L("<strong>Normal:</strong> draws only on trigger; good for repeating events.", "<strong>Normal:</strong> chỉ vẽ khi có trigger; tốt cho sự kiện lặp lại."),
          L("<strong>Single:</strong> one capture, then stop; the only right choice for a one-time event like reset or power-up.", "<strong>Single:</strong> capture một lần rồi dừng; lựa chọn duy nhất đúng cho sự kiện một lần như reset hay cấp nguồn.")
        ]),
        P("8 bits give 256 levels over the screen height: at 1 V/div with 8 divisions, one step is about 31 mV. FFT is introduced here and used for PWM and ADC noise in Ch 20 and Ch 21.",
          "8 bit cho 256 mức trên chiều cao màn hình: ở 1 V/div với 8 ô, một bước khoảng 31 mV. FFT được giới thiệu ở đây và dùng cho PWM và nhiễu ADC ở Ch 20 và Ch 21.")
      ],
      fw: [
        P("To see edges clearly you need edges close together. A tight toggle loop gives the fastest square wave the code can make; its period depends on the generated code at 16 MHz.", "Để thấy cạnh rõ, cần các cạnh gần nhau. Vòng lặp đảo chân liên tục cho sóng vuông nhanh nhất code tạo được; chu kỳ phụ thuộc mã được sinh ra ở 16 MHz."),
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  P1.5 = push-pull                 // as in lesson 03.5\n  REPEAT forever\n    toggle P1.5                    // no delay: fastest toggle\nEND",
          "ENTRY main\n  P1.5 = push-pull                 // như lesson 03.5\n  REPEAT mãi mãi\n    đảo P1.5                       // không delay: đảo nhanh nhất\nEND"))
      ],
      elec: [
        FIG("commonGround", null, L("Both probe grounds on GND. A ground clip on any other node shorts it to GND.", "Cả hai mass probe ở GND. Kẹp mass vào nút nào khác sẽ chập nút đó xuống GND."))
      ],
      meas: [
        TASK({
          title: L("Compensate and ground", "Bù probe và nối mass"), tools: ["osc"],
          setup: L("×10 probe on the scope calibrator output.", "Probe ×10 trên đầu ra calibrator của máy."),
          steps: [
            L("Adjust the probe trimmer until the square wave has flat tops.", "Chỉnh trimmer của probe tới khi sóng vuông có đỉnh phẳng."),
            L("On P1.5 (fast toggle), view a rising edge at 5 ns/div with the long ground clip, then with the ground spring on C5 GND1.", "Trên P1.5 (đảo nhanh), xem một cạnh lên ở 5 ns/div với kẹp mass dài, rồi với lò xo mass ở GND1 của C5.")
          ],
          expect: L("Visible ringing with the long clip that shrinks with the spring. The 10–90% rise time reads a few ns and is an upper bound.", "Có dao động rõ với kẹp dài và giảm khi dùng lò xo. Rise time 10–90% đọc được vài ns và là giới hạn trên."),
          record: L("Rise time with clip and with spring; overshoot in each case.", "Rise time với kẹp và với lò xo; overshoot trong mỗi trường hợp.")
        }),
        TASK({
          title: L("Lose a pulse on purpose", "Cố ý làm mất xung"), tools: ["osc"],
          setup: L("Quasi mode on P1.5 (lesson 03.5 Task 3), CH1, Normal trigger on the rising edge.", "Mode quasi trên P1.5 (Bài đo 3 của lesson 03.5), CH1, trigger Normal cạnh lên."),
          steps: [
            L("At 100 ns/div, find the short strong pull-up pulse.", "Ở 100 ns/div, tìm xung pull-up mạnh ngắn."),
            L("Change to 10 ms/div without changing anything else. Read the sample rate the scope shows.", "Chuyển sang 10 ms/div mà không đổi gì khác. Đọc sample rate máy hiển thị."),
            L("Zoom into the edge again.", "Phóng to lại vào cạnh.")
          ],
          expect: L("At 10 ms/div the sample rate drops to the MSa/s range and the short pulse is no longer resolved.", "Ở 10 ms/div sample rate giảm về mức MSa/s và xung ngắn không còn phân giải được."),
          record: L("Sample rate at each time base; whether the pulse is visible.", "Sample rate ở mỗi time base; xung có thấy được không.")
        })
      ],
      fail: [
        UL([
          L("<strong>Uncompensated ×10 probe.</strong> Overshoot or rounded edges that are not on the board.", "<strong>Probe ×10 chưa bù.</strong> Overshoot hoặc cạnh bị bo tròn không có trên board."),
          L("<strong>Channel at ×1 with a ×10 probe.</strong> Every reading is ten times too small.", "<strong>Kênh đặt ×1 khi dùng probe ×10.</strong> Mọi giá trị đọc được nhỏ đi mười lần."),
          L("<strong>Ground clip on a signal node.</strong> The node is shorted to GND through the scope; with a USB-powered KIT this can also stress the PC ground.", "<strong>Kẹp mass vào nút tín hiệu.</strong> Nút bị chập xuống GND qua oscilloscope; với KIT cấp nguồn USB còn có thể gây hại cho mass của PC.")
        ])
      ],
      ts: [
        [L("Ringing on every edge", "Dao động trên mọi cạnh"), L("Ground lead length", "Chiều dài dây mass"), L("Measurement artefact", "Sai lệch do phép đo")],
        [L("Amplitude ten times off", "Biên độ lệch mười lần"), L("Probe switch and channel probe setting", "Công tắc probe và thiết lập probe của kênh"), L("×1/×10 mismatch", "Không khớp ×1/×10")],
        [L("Short pulse seen, then gone", "Thấy xung ngắn rồi mất"), L("Time base and sample rate", "Time base và sample rate"), L("Memory limit lowered the sample rate", "Giới hạn bộ nhớ làm giảm sample rate")]
      ],
      refl: [
        L("Your measured rise time is 6 ns. What is the most you can say about the real edge?", "Rise time đo được là 6 ns. Bạn có thể nói nhiều nhất điều gì về cạnh thật?"),
        L("When is the logic analyzer the better tool even though the scope samples 40 times faster?", "Khi nào logic analyzer là công cụ tốt hơn dù oscilloscope lấy mẫu nhanh hơn 40 lần?")
      ],
      exer: [
        { lvl: "b", v: L("Compute the scope time window for 1 ms/div and 1 µs/div with 240 kpts, assuming 10 divisions.", "Tính cửa sổ thời gian của oscilloscope ở 1 ms/div và 1 µs/div với 240 kpts, giả sử có 10 ô.") },
        { lvl: "c", v: L("Measure the period of the fast toggle loop and count the instructions in the <code>.lst</code> file. Do the two agree at 16 MHz?", "Đo chu kỳ của vòng lặp đảo nhanh và đếm lệnh trong file <code>.lst</code>. Hai kết quả có khớp nhau ở 16 MHz không?") },
        { lvl: "x", v: L("Use the FFT on the fast toggle and identify the fundamental and the odd harmonics. Why are the even ones small?", "Dùng FFT trên tín hiệu đảo nhanh, xác định tần số cơ bản và các hài bậc lẻ. Vì sao hài bậc chẵn nhỏ?") }
      ]
    },

    /* ================================================================ 04.4 */
    {
      id: "l04-4", num: "04.4", h: 3,
      title: L("Signal generator: safe use with a 0 V-centred output", "Bộ phát sóng: dùng an toàn khi output đối xứng quanh 0 V"),
      kw: ["signal generator", "DC offset", "negative voltage", "coupling capacitor", "bias", "VDD/2", "high-pass", "series resistor", "VIN", "clamp"],
      tools: ["fgen", "osc"], hw: [], ext: ["fgen", "osc", "rc", "wire"], per: [], pins: [],
      overview: [
        P("The generator on this bench swings about ±1.25 V around 0 V and has no DC offset. Connected directly to an MS51 pin, half of every cycle is below GND, outside the absolute maximum rating. This lesson shows the negative swing on the oscilloscope, then builds and checks a bias network that shifts the signal to the middle of 0 … VDD. Nothing is connected to the MS51 in this lesson.",
          "Bộ phát sóng trên bàn đo này dao động khoảng ±1.25 V quanh 0 V và không có DC offset. Nối thẳng vào chân MS51, nửa mỗi chu kỳ nằm dưới GND, vượt giới hạn absolute maximum. Lesson này cho thấy phần âm trên oscilloscope, rồi lắp và kiểm tra mạch bias dịch tín hiệu về giữa khoảng 0 … VDD. Trong lesson này không có gì được nối vào MS51."),
        FIG("bias", null, L("Coupling capacitor and VDD/2 bias divider. Node B is checked on the scope before it reaches any pin.", "Tụ ghép và cầu phân áp bias VDD/2. Nút B được kiểm tra trên oscilloscope trước khi vào bất kỳ chân nào."))
      ],
      objectives: [
        L("Show that the generator output goes below 0 V and why that forbids a direct connection.", "Chứng minh output của bộ phát sóng xuống dưới 0 V và vì sao điều đó cấm nối trực tiếp."),
        L("Design a coupling-capacitor bias network and compute its node voltages and corner frequency.", "Thiết kế mạch bias có tụ ghép và tính điện áp các nút cùng tần số cắt."),
        L("Verify on the oscilloscope that the biased signal stays inside 0 … VDD.", "Kiểm tra trên oscilloscope rằng tín hiệu sau bias nằm trong 0 … VDD."),
        L("Explain why a 0 V-centred signal is no digital source for the MS51.", "Giải thích vì sao tín hiệu đối xứng quanh 0 V không phải nguồn số cho MS51.")
      ],
      prereq: { req: ["l04-3", "l02-3"], note: [] },
      scope: [
        { d: "DS", s: "8.7 Absolute Maximum Ratings, Table 8.7-1", p: "52", what: L("V<sub>IN</sub> on I/O: V<sub>SS</sub> − 0.3 V minimum.", "V<sub>IN</sub> trên I/O: tối thiểu V<sub>SS</sub> − 0.3 V.") },
        { d: "DS", s: "Table 8.2-7 Input characteristics", p: "39", what: L("V<sub>IL</sub>/V<sub>IH</sub>: the +1.25 V peak is not a valid HIGH at VDD 4.7 … 5.0 V.", "V<sub>IL</sub>/V<sub>IH</sub>: đỉnh +1.25 V không phải mức HIGH hợp lệ ở VDD 4.7 … 5.0 V.") }
      ],
      hwNote: [P("No MS51 pin is used. VDD1 and GND for the divider come from header C5/C6 power pins.", "Không dùng chân MS51 nào. VDD1 và GND cho cầu phân áp lấy từ chân nguồn của header C5/C6.")],
      extNote: [P("Generator, oscilloscope, breadboard, 1 µF capacitor, 2 × 10 kΩ, 1 kΩ, jumper wires.", "Bộ phát sóng, oscilloscope, breadboard, tụ 1 µF, 2 × 10 kΩ, 1 kΩ, dây jumper.")],
      theory: [
        H("Why not directly", "Vì sao không nối trực tiếp"),
        P("A 2.5 Vpp signal centred on 0 V reaches about −1.25 V every cycle. The absolute maximum V<sub>IN</sub> on DS §8.7 p52 is V<sub>SS</sub> − 0.3 V; −1.25 V is far outside it, so the pin's protection diodes would conduct and inject current into the chip. Even the positive half does not help: +1.25 V is below the V<sub>IH</sub> of lesson 02.3 at VDD 4.7 … 5.0 V, so it never reads as a valid HIGH. Hence course rule cf10: the generator never connects directly to an MS51 pin.",
          "Tín hiệu 2.5 Vpp đối xứng quanh 0 V xuống khoảng −1.25 V mỗi chu kỳ. V<sub>IN</sub> absolute maximum ở DS §8.7 p52 là V<sub>SS</sub> − 0.3 V; −1.25 V nằm xa ngoài dải, nên diode bảo vệ của chân sẽ dẫn và bơm dòng vào chip. Phần dương cũng không giúp gì: +1.25 V thấp hơn V<sub>IH</sub> ở lesson 02.3 khi VDD 4.7 … 5.0 V, nên không bao giờ được đọc là HIGH hợp lệ. Do đó có quy tắc cf10: không bao giờ nối bộ phát sóng trực tiếp vào chân MS51."),
        H("The bias network", "Mạch bias"),
        P("A capacitor blocks the generator's DC (0 V) and passes the AC part. Two 10 kΩ resistors from VDD1 to GND hold node B at VDD/2. A 1 kΩ series resistor limits current if anything goes wrong.",
          "Tụ chặn thành phần DC (0 V) của bộ phát sóng và cho thành phần AC đi qua. Hai điện trở 10 kΩ từ VDD1 xuống GND giữ nút B ở VDD/2. Điện trở nối tiếp 1 kΩ hạn dòng nếu có sự cố."),
        CODE("text", L("Node B and corner frequency", "Nút B và tần số cắt"), "V_B(DC)  = VDD / 2               = 2.35 V … 2.50 V   (VDD 4.7 … 5.0 V)\nV_B(min) = VDD/2 − 1.25 V        ≈ 1.10 V\nV_B(max) = VDD/2 + 1.25 V        ≈ 3.75 V\nR_bias   = 10 kΩ ∥ 10 kΩ         = 5 kΩ\nf_c      = 1 / (2π · 1 µF · 5 kΩ) ≈ 32 Hz\n=> use signal frequencies well above 32 Hz (for example ≥ 320 Hz)"),
        P("Below f<sub>c</sub> the amplitude at node B falls. The values are a teaching example; Ch 21 adapts them to the ADC input.",
          "Dưới f<sub>c</sub> biên độ ở nút B giảm. Các giá trị trên là ví dụ giảng dạy; Ch 21 điều chỉnh cho input ADC."),
        NOTE("bad", L("Rule cf10", "Quy tắc cf10"), L("The generator output is never connected to an MS51 pin, directly or through a resistor only. Digital test signals come from another MS51 output through a jumper wire.", "Output bộ phát sóng không bao giờ được nối vào chân MS51, trực tiếp hay chỉ qua điện trở. Tín hiệu số để thử lấy từ một output khác của MS51 qua dây jumper."))
      ],
      fw: [
        P("No firmware in this lesson: it is a safety lesson. Write the check as a procedure you will repeat in Ch 21:", "Lesson này không có firmware: đây là lesson an toàn. Viết phần kiểm tra thành quy trình sẽ lặp lại ở Ch 21:"),
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE check_before_pin(nodeB)\n  scope CH1 on nodeB, DC coupling, Auto trigger\n  READ v_min, v_max over at least 10 periods\n  IF v_min < 0.2 V OR v_max > VDD − 0.2 V THEN STOP \"reduce amplitude or fix bias\"\n  IF frequency < 10 × f_c THEN WARN \"amplitude reduced by the high-pass\"\n  ONLY THEN connect nodeB to the pin (Ch 21)\nEND",
          "PROCEDURE check_before_pin(nodeB)\n  scope CH1 trên nodeB, DC coupling, trigger Auto\n  READ v_min, v_max trong ít nhất 10 chu kỳ\n  IF v_min < 0.2 V OR v_max > VDD − 0.2 V THEN STOP \"giảm biên độ hoặc sửa bias\"\n  IF tần số < 10 × f_c THEN WARN \"biên độ bị mạch high-pass làm giảm\"\n  CHỈ KHI ĐÓ mới nối nodeB vào chân (Ch 21)\nEND"))
      ],
      elec: [
        P("The 0.2 V margins in the check are a course choice to stay well inside 0 … VDD; they are not datasheet values. The 1 kΩ series resistor limits a fault current to a few mA if node B is ever shorted to a rail.", "Mức dự trữ 0.2 V trong phần kiểm tra là lựa chọn của khóa học để nằm chắc trong 0 … VDD; không phải thông số datasheet. Điện trở nối tiếp 1 kΩ hạn dòng sự cố ở vài mA nếu nút B bị chập vào một đường nguồn.")
      ],
      meas: [
        TASK({
          title: L("See the negative swing", "Thấy phần âm"), tools: ["fgen", "osc"],
          setup: L("Generator output directly to the scope CH1 (nothing else), DC coupling, 500 mV/div, sine 1 kHz.", "Output bộ phát sóng nối thẳng vào CH1 của oscilloscope (không gì khác), DC coupling, 500 mV/div, sine 1 kHz."),
          steps: [
            L("Read the maximum and minimum.", "Đọc giá trị lớn nhất và nhỏ nhất."),
            L("Switch to a square wave; read the levels again.", "Chuyển sang sóng vuông; đọc lại các mức.")
          ],
          expect: L("About +1.25 V and −1.25 V for both shapes.", "Khoảng +1.25 V và −1.25 V cho cả hai dạng sóng."),
          record: L("<code>&lt;measured&gt;</code> Vmax, Vmin, Vpp.", "<code>&lt;đo được&gt;</code> Vmax, Vmin, Vpp.")
        }),
        TASK({
          title: L("Build and verify the bias network", "Lắp và kiểm tra mạch bias"), tools: ["fgen", "osc"],
          setup: L("Bias network on a breadboard, VDD1/GND from the KIT header; CH1 on node B, CH2 on the generator output, both grounds on GND.", "Mạch bias trên breadboard, VDD1/GND lấy từ header KIT; CH1 trên nút B, CH2 trên output bộ phát sóng, cả hai mass ở GND."),
          steps: [
            L("With the generator off, read V<sub>B</sub>(DC).", "Khi tắt bộ phát sóng, đọc V<sub>B</sub>(DC)."),
            L("Sine 1 kHz on: read V<sub>B</sub> min and max; run <code>check_before_pin()</code>.", "Bật sine 1 kHz: đọc V<sub>B</sub> min và max; chạy <code>check_before_pin()</code>."),
            L("Lower the frequency to 32 Hz and 10 Hz; compare the amplitude at node B with CH2.", "Giảm tần số xuống 32 Hz và 10 Hz; so biên độ ở nút B với CH2.")
          ],
          expect: L("V<sub>B</sub>(DC) ≈ VDD/2; at 1 kHz about 1.1 … 3.8 V; at 32 Hz the amplitude is about 0.71 of CH2 (−3 dB), at 10 Hz lower still.", "V<sub>B</sub>(DC) ≈ VDD/2; ở 1 kHz khoảng 1.1 … 3.8 V; ở 32 Hz biên độ khoảng 0.71 lần CH2 (−3 dB), ở 10 Hz còn thấp hơn."),
          record: L("V<sub>B</sub>(DC), V<sub>B</sub> min/max at 1 kHz, amplitude ratio at 32 Hz and 10 Hz, VDD.", "V<sub>B</sub>(DC), V<sub>B</sub> min/max ở 1 kHz, tỉ lệ biên độ ở 32 Hz và 10 Hz, VDD.")
        })
      ],
      fail: [
        UL([
          L("<strong>\"Just through a resistor\".</strong> A series resistor limits the clamp current but the pin still sees a negative voltage; still forbidden by cf10.", "<strong>\"Chỉ qua một điện trở\".</strong> Điện trở nối tiếp hạn dòng diode kẹp nhưng chân vẫn thấy điện áp âm; vẫn bị cf10 cấm."),
          L("<strong>AC coupling on the scope.</strong> The scope removes the DC; node B looks centred on 0 V and the check is meaningless. Use DC coupling.", "<strong>AC coupling trên oscilloscope.</strong> Máy loại bỏ thành phần DC; nút B trông như quanh 0 V và phép kiểm tra vô nghĩa. Dùng DC coupling."),
          L("<strong>Polarised capacitor reversed.</strong> If an electrolytic is used, its + side must face node B (higher DC).", "<strong>Tụ có cực bị đảo.</strong> Nếu dùng tụ hóa, cực + phải hướng về nút B (DC cao hơn).")
        ])
      ],
      ts: [
        [L("Node B at 0 V", "Nút B ở 0 V"), L("Divider supply wires", "Dây cấp nguồn cho cầu phân áp"), L("VDD1 not connected", "Chưa nối VDD1")],
        [L("Node B centred on 0 V on screen", "Nút B quanh 0 V trên màn hình"), L("Scope coupling", "Coupling của oscilloscope"), L("AC coupling selected", "Đang chọn AC coupling")],
        [L("Amplitude at node B too small", "Biên độ ở nút B quá nhỏ"), L("Signal frequency versus f<sub>c</sub>", "Tần số tín hiệu so với f<sub>c</sub>"), L("Too close to the 32 Hz corner", "Quá gần tần số cắt 32 Hz")]
      ],
      refl: [
        L("Why can the MS51 not use the generator's square wave as a digital input even after biasing?", "Vì sao MS51 không thể dùng sóng vuông của bộ phát sóng làm input số kể cả sau khi bias?"),
        L("What changes at node B if VDD drops from 5.0 V to 4.7 V?", "Nút B thay đổi gì nếu VDD giảm từ 5.0 V xuống 4.7 V?")
      ],
      exer: [
        { lvl: "b", v: L("Compute C for f<sub>c</sub> = 10 Hz with the same resistors.", "Tính C cho f<sub>c</sub> = 10 Hz với cùng các điện trở.") },
        { lvl: "c", v: L("After biasing, the square wave spans about 1.1 … 3.8 V. Compare with V<sub>IL</sub>/V<sub>IH</sub> from lesson 02.3: which levels are valid?", "Sau bias, sóng vuông nằm khoảng 1.1 … 3.8 V. So với V<sub>IL</sub>/V<sub>IH</sub> ở lesson 02.3: mức nào hợp lệ?") },
        { lvl: "x", v: L("Design a bias for an input range of 0.5 … 4.5 V with the same generator. Is it possible? Explain.", "Thiết kế mạch bias cho dải input 0.5 … 4.5 V với cùng bộ phát sóng. Có làm được không? Giải thích.") }
      ]
    },

    /* ================================================================ 04.5 */
    {
      id: "l04-5", num: "04.5", h: 3,
      title: L("GPIO debug marker and the measurement report", "Chân đánh dấu GPIO và báo cáo đo"),
      kw: ["debug marker", "GPIO marker", "P0.0", "instrumentation", "measurement report", "evidence", "uncertainty", "what was not proved"],
      tools: ["la", "osc"], hw: ["c6", "sw3", "led3"], ext: ["la", "osc"], per: ["gpio", "rst"], pins: ["P0.0", "P1.5", "P2.0"],
      overview: [
        P("Firmware events are invisible until you make them visible. A spare pin, set at the start of a code section and cleared at its end, turns execution into edges a logic analyzer can time. This lesson adds a debug marker on P0.0, uses it to measure the time from reset release to <code>main()</code>, and closes Part I with the measurement report format used for the rest of the course.",
          "Các sự kiện trong firmware là vô hình cho tới khi bạn làm chúng hiện ra. Một chân trống, set ở đầu một đoạn code và clear ở cuối đoạn, biến việc thực thi thành các cạnh mà logic analyzer đo được thời gian. Lesson này thêm chân đánh dấu trên P0.0, dùng nó đo thời gian từ lúc nhả reset tới <code>main()</code>, và khép lại Part I bằng mẫu báo cáo đo dùng cho phần còn lại của khóa học.")
      ],
      objectives: [
        L("Add a debug marker with the least possible disturbance.", "Thêm chân đánh dấu với mức xáo trộn ít nhất."),
        L("Measure firmware timing with marker edges.", "Đo timing firmware bằng các cạnh của chân đánh dấu."),
        L("Estimate the cost of the marker itself.", "Ước lượng chi phí của chính chân đánh dấu."),
        L("Write a measurement report that states what was not proved.", "Viết báo cáo đo có nêu rõ những gì chưa được chứng minh.")
      ],
      prereq: { req: ["l04-2", "l03-5"], note: [] },
      scope: [
        { d: "TRM", s: "6.4.1 GPIO Mode", p: "201", what: L("Push-pull output for the marker.", "Output push-pull cho chân đánh dấu.") },
        { d: "TRM", s: "Table 6.1-1 SFR map", p: "39", what: L("P0 at 80H, bit-addressable: P0.0 = bit 80H.", "P0 ở 80H, bit-addressable: P0.0 = bit 80H.") },
        { d: "DS", s: "4.2 Pin Description", p: "16", what: L("P0.0 pin 16; clean on the KIT (header C6).", "P0.0 chân 16; sạch trên KIT (header C6).") }
      ],
      hwNote: [P("P0.0 on header C6 is a clean pin: nothing else is connected on the KIT. It is the course debug marker unless a lesson needs it for something else.", "P0.0 trên header C6 là chân sạch: không có gì khác nối vào trên KIT. Đây là chân đánh dấu debug của khóa học trừ khi lesson cần nó cho việc khác.")],
      extNote: [],
      theory: [
        H("Making code visible", "Làm cho code nhìn thấy được"),
        P("A bit-addressable port compiles a single-bit write to one <code>SETB</code> or <code>CLR</code> instruction. That is the cheapest marker the MS51 can make: a few CPU clocks, no registers changed, no stack. Check the <code>.lst</code> file to confirm SDCC generated exactly that.",
          "Port bit-addressable biên dịch lệnh ghi một bit thành một lệnh <code>SETB</code> hoặc <code>CLR</code>. Đó là chân đánh dấu rẻ nhất MS51 có thể tạo: vài CPU clock, không đổi register nào, không dùng stack. Kiểm tra file <code>.lst</code> để xác nhận SDCC sinh ra đúng như vậy."),
        H("What a marker measures", "Chân đánh dấu đo được gì"),
        UL([
          L("The time between two points in the code, including the marker instructions themselves.", "Thời gian giữa hai điểm trong code, bao gồm cả các lệnh đánh dấu."),
          L("The order of events, if several markers or pins are captured together.", "Thứ tự các sự kiện, nếu capture cùng lúc nhiều chân đánh dấu hoặc nhiều chân."),
          L("Not: what the CPU did between the edges. Interrupts (from Ch 12) can stretch a section without any visible sign.", "Không đo được: CPU làm gì giữa hai cạnh. Interrupt (từ Ch 12) có thể kéo dài một đoạn mà không để lại dấu hiệu nào.")
        ]),
        H("The measurement report", "Báo cáo đo"),
        TBL([L("Field", "Mục"), L("Content", "Nội dung")], [
          [L("Question", "Câu hỏi"), L("One sentence, written before measuring", "Một câu, viết trước khi đo")],
          [L("Setup", "Thiết lập"), L("Board state (session record), firmware version, tool, channels, settings", "Trạng thái board (bản ghi phiên), phiên bản firmware, công cụ, kênh, thiết lập")],
          [L("Expected", "Mong đợi"), L("Value or range with its source (DS/TRM page or calculation)", "Giá trị hoặc khoảng với nguồn (trang DS/TRM hoặc phép tính)")],
          [L("Measured", "Đo được"), L("Values, number of repeats, spread", "Giá trị, số lần lặp, độ phân tán")],
          [L("Uncertainty", "Độ bất định"), L("Resolution, tool limits, method", "Độ phân giải, giới hạn công cụ, phương pháp")],
          [L("Conclusion", "Kết luận"), L("Answer to the question", "Câu trả lời cho câu hỏi")],
          [L("Not proved", "Chưa chứng minh"), L("What this measurement does not show", "Những gì phép đo này không cho thấy")]
        ])
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  P0.0 latch = 1; P0.0 = push-pull      // marker HIGH: main() has started\n  P1.5 = push-pull\n  REPEAT forever\n    P0.0 = 0                           // section start\n    toggle P1.5\n    P0.0 = 1                           // section end\n    WAIT about 250 ms\nEND",
          "ENTRY main\n  P0.0 latch = 1; P0.0 = push-pull      // chân đánh dấu HIGH: main() đã bắt đầu\n  P1.5 = push-pull\n  REPEAT mãi mãi\n    P0.0 = 0                           // bắt đầu đoạn\n    đảo P1.5\n    P0.0 = 1                           // kết thúc đoạn\n    WAIT khoảng 250 ms\nEND")),
        CODE("c", "C · SDCC", L(
          "#define MARK_LO()  (P0_0 = 0)   /* one CLR instruction: check .lst */\n#define MARK_HI()  (P0_0 = 1)   /* one SETB instruction            */\n\nvoid main(void)\n{\n    P0_0 = 1;                           /* latch first                 */\n    P0M1 &= (uint8_t)~0x01;             /* P0.0 push-pull              */\n    P0M2 |= (uint8_t) 0x01;\n    /* ... LED3 setup as in lesson 03.5 ... */\n    for (;;) {\n        MARK_LO();\n        P1_5 = !P1_5;\n        MARK_HI();\n        delay(DELAY_N);\n    }\n}",
          "#define MARK_LO()  (P0_0 = 0)   /* một lệnh CLR: kiểm tra .lst */\n#define MARK_HI()  (P0_0 = 1)   /* một lệnh SETB               */\n\nvoid main(void)\n{\n    P0_0 = 1;                           /* latch trước                 */\n    P0M1 &= (uint8_t)~0x01;             /* P0.0 push-pull              */\n    P0M2 |= (uint8_t) 0x01;\n    /* ... thiết lập LED3 như lesson 03.5 ... */\n    for (;;) {\n        MARK_LO();\n        P1_5 = !P1_5;\n        MARK_HI();\n        delay(DELAY_N);\n    }\n}"))
      ],
      elec: [
        P("Before <code>main()</code> sets the mode, P0.0 is input-only and floats: the logic analyzer may read anything. The \"main started\" edge is the first defined level, not necessarily a clean 0 → 1. For a well-defined start, look at the time from the nRESET rising edge to the first stable HIGH.",
          "Trước khi <code>main()</code> đặt mode, P0.0 là input-only và thả nổi: logic analyzer có thể đọc bất kỳ giá trị nào. Cạnh \"main đã bắt đầu\" là mức xác định đầu tiên, không nhất thiết là cạnh 0 → 1 sạch. Để có điểm bắt đầu rõ ràng, đo thời gian từ cạnh lên của nRESET tới mức HIGH ổn định đầu tiên.")
      ],
      meas: [
        TASK({
          title: L("Reset release to main()", "Từ lúc nhả reset tới main()"), tools: ["la"],
          setup: L("CH0 on P2.0 (C5), CH1 on P0.0 (C6), CH2 on P1.5 (C5); ground on GND1. 24 MS/s, trigger on the rising edge of CH0, 20% pre-trigger.", "CH0 trên P2.0 (C5), CH1 trên P0.0 (C6), CH2 trên P1.5 (C5); mass ở GND1. 24 MS/s, trigger cạnh lên của CH0, pre-trigger 20%."),
          steps: [
            L("Press and release SW3. Measure from the CH0 edge to the first stable HIGH on CH1.", "Nhấn rồi nhả SW3. Đo từ cạnh CH0 tới mức HIGH ổn định đầu tiên trên CH1."),
            L("Repeat ten times.", "Lặp lại mười lần."),
            L("Add a global array of 100 initialised bytes; rebuild and measure again.", "Thêm một mảng toàn cục 100 byte có giá trị khởi tạo; build lại và đo lại.")
          ],
          expect: L("A fixed delay after the logic-analyzer threshold crossing on nRESET (the slow RC edge of lesson 03.4 makes that crossing time itself uncertain), plus the startup code. More initialised data means a longer startup.", "Một độ trễ cố định sau khi nRESET vượt ngưỡng logic analyzer (cạnh RC chậm ở lesson 03.4 làm chính thời điểm vượt ngưỡng đó không chắc chắn), cộng với thời gian chạy startup code. Nhiều dữ liệu khởi tạo hơn nghĩa là startup lâu hơn."),
          record: L("Ten values with and without the array, mean and spread.", "Mười giá trị có và không có mảng, trung bình và độ phân tán.")
        }),
        TASK({
          title: L("Cost of the marker", "Chi phí của chân đánh dấu"), tools: ["la", "osc"],
          setup: L("Same program. Oscilloscope CH1 on P0.0 at 100 ns/div, Normal trigger on the falling edge.", "Cùng chương trình. Oscilloscope CH1 trên P0.0 ở 100 ns/div, trigger Normal cạnh xuống."),
          steps: [
            L("Measure the LOW width of the marker.", "Đo độ rộng mức LOW của chân đánh dấu."),
            L("Count the instructions between <code>CLR</code> and <code>SETB</code> in the <code>.lst</code> file.", "Đếm số lệnh giữa <code>CLR</code> và <code>SETB</code> trong file <code>.lst</code>."),
            L("Compare the width with the logic analyzer reading.", "So độ rộng với giá trị đọc trên logic analyzer.")
          ],
          expect: L("A width of a few hundred ns at 16 MHz, set by the toggle instructions. The logic analyzer value differs from the scope by up to ±1 sample (±41.7 ns).", "Độ rộng vài trăm ns ở 16 MHz, do các lệnh đảo chân quyết định. Giá trị của logic analyzer khác oscilloscope tối đa ±1 mẫu (±41.7 ns)."),
          record: L("Width on the scope, width on the logic analyzer, instruction count.", "Độ rộng trên oscilloscope, độ rộng trên logic analyzer, số lệnh.")
        }),
        TASK({
          title: L("Write the Part I report", "Viết báo cáo Part I"), tools: [],
          setup: L("Results from Task 1.", "Kết quả của Bài đo 1."),
          steps: [L("Fill in every field of the report table, including \"Not proved\".", "Điền mọi mục của bảng báo cáo, kể cả \"Chưa chứng minh\".")],
          expect: L("For example, not proved: the startup time at another VDD, the time from power-on (only SW3 reset was tested), the behaviour with interrupts enabled.", "Ví dụ chưa chứng minh: thời gian startup ở VDD khác, thời gian từ lúc cấp nguồn (chỉ thử reset bằng SW3), hành vi khi bật interrupt."),
          record: L("The report, stored with the session record.", "Báo cáo, lưu cùng bản ghi phiên làm việc.")
        })
      ],
      fail: [
        UL([
          L("<strong>Marker through a function call.</strong> A call adds stack use and many clocks; the marker then measures itself.", "<strong>Đánh dấu qua lời gọi hàm.</strong> Lời gọi hàm thêm việc dùng stack và nhiều clock; khi đó chân đánh dấu đo chính nó."),
          L("<strong>Marker pin with another use.</strong> A marker on an ICP or LED pin changes the circuit you are measuring.", "<strong>Chân đánh dấu đang có chức năng khác.</strong> Đánh dấu trên chân ICP hoặc chân LED làm thay đổi chính mạch đang đo."),
          L("<strong>No \"not proved\" section.</strong> A single capture becomes a general claim.", "<strong>Không có mục \"chưa chứng minh\".</strong> Một lần capture biến thành một khẳng định chung.")
        ])
      ],
      ts: [
        [L("Marker never moves", "Chân đánh dấu không đổi"), L("P0M1/P0M2 bits; probe on C6 P0.0", "Các bit P0M1/P0M2; probe trên P0.0 của C6"), L("Mode not set or wrong header pin", "Chưa đặt mode hoặc sai chân header")],
        [L("Marker width larger than expected", "Độ rộng chân đánh dấu lớn hơn mong đợi"), L("<code>.lst</code> around the marker", "<code>.lst</code> quanh chân đánh dấu"), L("Compiler generated more than one instruction", "Compiler sinh ra nhiều hơn một lệnh")],
        [L("Startup time varies a lot", "Thời gian startup thay đổi nhiều"), L("Trigger point on the slow nRESET edge", "Điểm trigger trên cạnh nRESET chậm"), L("Threshold crossing of an RC edge is uncertain", "Thời điểm vượt ngưỡng của cạnh RC không chắc chắn")]
      ],
      refl: [
        L("Which conclusion in your report would change if the logic analyzer threshold were 1.5 V instead of 2.5 V?", "Kết luận nào trong báo cáo sẽ thay đổi nếu ngưỡng logic analyzer là 1.5 V thay vì 2.5 V?"),
        L("Looking back at Part I, which fact of the KIT did you verify yourself, and which do you still only believe?", "Nhìn lại Part I, thông tin nào về KIT bạn đã tự kiểm chứng, và thông tin nào bạn vẫn chỉ tin?")
      ],
      exer: [
        { lvl: "b", v: L("Measure the time of one <code>delay(1)</code> call with the marker.", "Đo thời gian của một lần gọi <code>delay(1)</code> bằng chân đánh dấu.") },
        { lvl: "c", v: L("Use two markers (P0.0 and another clean pin from lesson 01.2) to measure two nested sections at once.", "Dùng hai chân đánh dấu (P0.0 và một chân sạch khác từ lesson 01.2) để đo hai đoạn lồng nhau cùng lúc.") },
        { lvl: "x", v: L("Write a full report for the LED3 current measurement of lesson 03.5, including uncertainty and \"not proved\".", "Viết báo cáo đầy đủ cho phép đo dòng LED3 ở lesson 03.5, gồm độ bất định và \"chưa chứng minh\".") }
      ]
    }
  ]);
})(window.LK);
