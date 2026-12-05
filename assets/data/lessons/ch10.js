/*
 * Chapter 10: Digital inputs: buttons, pull-ups & bounce (15 h)
 * Facts: DS Rev 1.03 Table 8.2-5 p37 (input thresholds, leakage),
 * Table 8.2-6 p38 (quasi pull-up current), nRESET p39; TRM Rev 1.05
 * §6.4.2 PxS (p211–212, address see M15), P2S p213, Table 6.1-1 p39.
 * Inconsistencies: doc-inconsistencies.md M15, M18, M19.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  var THRESH = TBL([L("Input type", "Loại input"), L("Reads LOW below", "Đọc LOW khi dưới"), L("Reads HIGH above", "Đọc HIGH khi trên"), L("At VDD = 5.0 V", "Ở VDD = 5.0 V"), L("At VDD = 4.7 V", "Ở VDD = 4.7 V")], [
    ["TTL (PxS.n = 0)", "V<sub>IL1</sub> = 0.2·VDD − 0.1", "V<sub>IH</sub> = 0.2·VDD + 0.9", "0.90 V / 1.90 V", "0.84 V / 1.84 V"],
    ["Schmitt (PxS.n = 1)", "V<sub>IL</sub> = 0.3·VDD", "V<sub>IH1</sub> = 0.7·VDD", "1.50 V / 3.50 V", "1.41 V / 3.29 V"],
    [L("Schmitt hysteresis (typ)", "Hysteresis Schmitt (typ)"), "—", "V<sub>HY</sub> = 0.2·VDD", "1.0 V", "0.94 V"],
    ["nRESET (DS p39)", "V<sub>ILR</sub> = 0.3·VDD", "V<sub>IHR</sub> = 0.7·VDD", "1.50 V / 3.50 V", "1.41 V / 3.29 V"]
  ], "reg-table");

  var DEBOUNCE_PSEUDO = L(
    "CONST N = 10                       // samples (1 ms each) needed to change state\nVAR count = 0, state = RELEASED\n\nPROCEDURE debounce_sample(raw)      // called every 1 ms; raw = 1 while pressed\n  IF raw THEN count = MIN(count + 1, N)\n  ELSE        count = MAX(count - 1, 0)\n  IF state == RELEASED AND count == N THEN state = PRESSED;  RETURN EV_PRESS\n  IF state == PRESSED  AND count == 0 THEN state = RELEASED; RETURN EV_RELEASE\n  RETURN EV_NONE\nEND",
    "CONST N = 10                       // số mẫu (mỗi mẫu 1 ms) cần để đổi trạng thái\nVAR count = 0, state = RELEASED\n\nPROCEDURE debounce_sample(raw)      // gọi mỗi 1 ms; raw = 1 khi đang nhấn\n  IF raw THEN count = MIN(count + 1, N)\n  ELSE        count = MAX(count - 1, 0)\n  IF state == RELEASED AND count == N THEN state = PRESSED;  RETURN EV_PRESS\n  IF state == PRESSED  AND count == 0 THEN state = RELEASED; RETURN EV_RELEASE\n  RETURN EV_NONE\nEND");

  K.add("ch10", [
    /* ================================================================ 10.1 */
    {
      id: "l10-1", num: "10.1", h: 3,
      title: L("Input thresholds: TTL and Schmitt trigger", "Ngưỡng input: TTL và Schmitt trigger"),
      kw: ["VIL", "VIH", "TTL", "Schmitt trigger", "hysteresis", "PxS", "P0S", "slow edge", "RC ramp", "chatter", "nRESET threshold"],
      tools: ["osc", "la"], hw: ["mcu", "clean", "c5", "c6", "sw3"], ext: ["osc", "la", "rc", "wire"], per: ["gpio", "sfr"], pins: ["P0.4", "P0.5", "P1.0", "P2.0", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("A digital input turns a voltage into 0 or 1, and the datasheet only promises where that decision is guaranteed, not where it happens. Each MS51 pin can use a TTL-level input or a Schmitt trigger with hysteresis, selected in PxS on SFR page 1. This lesson feeds a pin a slow RC ramp, measures both thresholds of both input types, and shows why a slow or noisy edge needs hysteresis.",
          "Input số biến một điện áp thành 0 hoặc 1, và datasheet chỉ hứa vùng nào chắc chắn cho kết quả, không nói quyết định thực sự xảy ra ở đâu. Mỗi chân MS51 có thể dùng input mức TTL hoặc Schmitt trigger có hysteresis, chọn trong PxS ở SFR page 1. Lesson này đưa vào chân một sườn RC chậm, đo cả hai ngưỡng của cả hai loại input, và cho thấy vì sao cạnh chậm hoặc có nhiễu cần hysteresis."),
        FIG("ioThresholds", null, L("Guaranteed input bands at VDD = 5.0 V (DS Table 8.2-5 p37). The grey zone is where the datasheet promises nothing.", "Các vùng input được bảo đảm ở VDD = 5.0 V (DS Table 8.2-5 p37). Vùng xám là nơi datasheet không hứa gì."))
      ],
      objectives: [
        L("Read the input-threshold table and compute the guaranteed bands for the KIT's VDD.", "Đọc bảng ngưỡng input và tính các vùng được bảo đảm cho VDD của KIT."),
        L("Measure the actual rising and falling thresholds for TTL and Schmitt inputs.", "Đo ngưỡng lên và ngưỡng xuống thực tế cho input TTL và Schmitt."),
        L("Explain chatter on a slow edge and how hysteresis removes it.", "Giải thích hiện tượng chatter trên cạnh chậm và cách hysteresis loại bỏ nó."),
        L("Confirm the P0S address on hardware (inconsistency M15).", "Xác nhận địa chỉ P0S trên phần cứng (mâu thuẫn M15).")
      ],
      prereq: { req: ["l09-5", "l07-3"], note: [] },
      scope: [
        { d: "DS", s: "Table 8.2-5 I/O input characteristics", p: "37", what: L("V<sub>IL</sub>, V<sub>IL1</sub>, V<sub>IH</sub>, V<sub>IH1</sub>, V<sub>HY</sub>, I<sub>LK</sub>.", "V<sub>IL</sub>, V<sub>IL1</sub>, V<sub>IH</sub>, V<sub>IH1</sub>, V<sub>HY</sub>, I<sub>LK</sub>.") },
        { d: "TRM", s: "6.4.2 Input Type Select, PnS", p: "211–212", what: L("PnS.n = 0: TTL, 1: Schmitt; reset 00H; page 1.", "PnS.n = 0: TTL, 1: Schmitt; reset 00H; page 1.") },
        { d: "TRM", s: "Table 6.1-1 SFR map", p: "39", what: L("P0S = B1H, P1S = B3H, P3S = ACH, page 1.", "P0S = B1H, P1S = B3H, P3S = ACH, page 1.") },
        { d: "DS", s: "nRESET characteristics", p: "39", what: L("V<sub>ILR</sub> ≤ 0.3·VDD, V<sub>IHR</sub> ≥ 0.7·VDD.", "V<sub>ILR</sub> ≤ 0.3·VDD, V<sub>IHR</sub> ≥ 0.7·VDD.") }
      ],
      hwNote: [P("P0.5 (C5) drives the RC; P0.4 (C6) is the input under test; P1.0 (C6) mirrors what P0.4 reads. SW3 on P2.0 for the optional nRESET comparison.", "P0.5 (C5) lái mạch RC; P0.4 (C6) là input cần thử; P1.0 (C6) phản chiếu giá trị P0.4 đọc được. SW3 trên P2.0 cho phép so sánh tùy chọn với nRESET.")],
      extNote: [P("100 kΩ from P0.5 to the node, 1 µF from the node to GND (τ = 100 ms), node to P0.4. CH1 on the node, CH2 on P1.0.", "100 kΩ từ P0.5 tới nút, 1 µF từ nút xuống GND (τ = 100 ms), nút nối vào P0.4. CH1 trên nút, CH2 trên P1.0.")],
      theory: [
        H("What the table promises", "Bảng hứa những gì"),
        THRESH,
        NOTE("warn", L("Document inconsistency M19", "Mâu thuẫn tài liệu M19"), L("Only V<sub>IL1</sub> (TTL) and V<sub>IH1</sub> (Schmitt and XIN) say which input they belong to. The course reads the unlabelled V<sub>IL</sub> as the Schmitt low limit and V<sub>IH</sub> as the TTL high limit, the only reading in which each input type gets both limits. The measurements below test that reading.",
          "Chỉ V<sub>IL1</sub> (TTL) và V<sub>IH1</sub> (Schmitt và XIN) ghi rõ thuộc loại input nào. Khóa học đọc V<sub>IL</sub> không nhãn là giới hạn thấp của Schmitt và V<sub>IH</sub> là giới hạn cao của TTL; đây là cách đọc duy nhất mà mỗi loại input đều có đủ hai giới hạn. Các phép đo bên dưới kiểm tra cách đọc này.")),
        H("Why hysteresis", "Vì sao cần hysteresis"),
        P("On a slow edge the input voltage spends a long time near the threshold. A few millivolts of noise then cross it several times, and the input reports a burst of transitions: chatter. A Schmitt trigger has two thresholds: once the input has switched HIGH, it must fall below the lower one to switch back. With about 1 V of hysteresis, the noise would have to be 1 V peak-to-peak to cause a second transition.",
          "Trên cạnh chậm, điện áp input ở gần ngưỡng trong thời gian dài. Khi đó vài milivôn nhiễu cũng vượt ngưỡng nhiều lần, và input báo về một loạt chuyển trạng thái: chatter. Schmitt trigger có hai ngưỡng: khi input đã chuyển sang HIGH, nó phải xuống dưới ngưỡng thấp mới chuyển lại được. Với khoảng 1 V hysteresis, nhiễu phải đạt 1 V đỉnh-đỉnh mới gây được lần chuyển thứ hai."),
        P("The RC ramp crosses 1.4 V at a slope of about (5.0 − 1.4) V / 100 ms ≈ 36 mV/ms. With 10 mV of noise the signal stays in the danger zone for roughly 0.3 ms, which is hundreds of polling samples.",
          "Sườn RC đi qua 1.4 V với độ dốc khoảng (5.0 − 1.4) V / 100 ms ≈ 36 mV/ms. Với 10 mV nhiễu, tín hiệu nằm trong vùng nguy hiểm khoảng 0.3 ms, tức hàng trăm mẫu polling.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  boot sequence; gpio_mode(P0.5, PUSH_PULL, 0); gpio_mode(P0.4, INPUT); gpio_mode(P1.0, PUSH_PULL, 0)\n  FOR type IN [TTL, SCHMITT]\n    PAGE1_WRITE(P0S, type == SCHMITT ? 0x10 : 0x00)    // P0S = B1H page 1 (M15)\n    REPEAT 4 times\n      P0.5 latch = NOT P0.5 latch                     // start a ramp\n      edges = 0; last = P0.4\n      FOR 1 s                                         // tight loop, no delay\n        now = P0.4; P1.0 latch = now\n        IF now != last THEN edges = edges + 1; last = now\n      trace_msg(0x20, [type, P0.5 latch, LOW(edges), HIGH(edges)])\nEND",
          "ENTRY main\n  trình tự boot; gpio_mode(P0.5, PUSH_PULL, 0); gpio_mode(P0.4, INPUT); gpio_mode(P1.0, PUSH_PULL, 0)\n  FOR type IN [TTL, SCHMITT]\n    PAGE1_WRITE(P0S, type == SCHMITT ? 0x10 : 0x00)    // P0S = B1H page 1 (M15)\n    REPEAT 4 lần\n      latch P0.5 = NOT latch P0.5                     // bắt đầu một sườn\n      edges = 0; last = P0.4\n      TRONG 1 s                                       // vòng lặp chặt, không delay\n        now = P0.4; latch P1.0 = now\n        IF now != last THEN edges = edges + 1; last = now\n      trace_msg(0x20, [type, latch P0.5, LOW(edges), HIGH(edges)])\nEND")),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0xB1) P0S;     /* PAGE 1, same address as P0M1 (TRM p39; see M15) */\n__sbit __at (0x90) P1_0;\n\n/* the loop body: one read, one write, one compare */\nnow = P0_4;\nP1_0 = now;\nif (now != last) { edges++; last = now; }",
          "__sfr __at (0xB1) P0S;     /* PAGE 1, cùng địa chỉ với P0M1 (TRM p39; xem M15) */\n__sbit __at (0x90) P1_0;\n\n/* thân vòng lặp: một lần đọc, một lần ghi, một phép so sánh */\nnow = P0_4;\nP1_0 = now;\nif (now != last) { edges++; last = now; }")),
        P("The edge counter is the MCU's own view: it counts what the input logic decided, at the polling rate of the loop. The mirror on P1.0 lets the oscilloscope show the same decision against the analog voltage.", "Bộ đếm cạnh là góc nhìn của chính MCU: nó đếm những gì logic input đã quyết định, ở tốc độ polling của vòng lặp. Chân phản chiếu P1.0 cho oscilloscope thấy cùng quyết định đó, đặt cạnh điện áp analog.")
      ],
      elec: [
        P("P0.5 drives 100 kΩ: at most 50 µA. The input draws at most 1 µA leakage (DS p37), so the RC is not loaded. The 1 µF must be charged to VDD at most: never connect it to the generator, which swings below 0 V (cf10).",
          "P0.5 lái 100 kΩ: tối đa 50 µA. Input hút tối đa 1 µA dòng rò (DS p37), nên mạch RC không bị tải. Tụ 1 µF chỉ được nạp tối đa tới VDD: không bao giờ nối nó vào bộ phát sóng, vì bộ này dao động xuống dưới 0 V (cf10).")
      ],
      meas: [
        TASK({
          title: L("Four thresholds", "Bốn ngưỡng"), tools: ["osc", "la"],
          setup: L("Wiring and program above. CH1 on the node (1 V/div, 50 ms/div), CH2 on P1.0. Logic analyzer on the trace port.", "Đấu nối và chương trình ở trên. CH1 trên nút (1 V/div, 50 ms/div), CH2 trên P1.0. Logic analyzer trên cổng trace."),
          steps: [
            L("For TTL, place a cursor on CH1 at each CH2 edge: read the rising and falling thresholds.", "Với TTL, đặt cursor trên CH1 tại mỗi cạnh của CH2: đọc ngưỡng lên và ngưỡng xuống."),
            L("Repeat for Schmitt.", "Lặp lại với Schmitt."),
            L("Read the traced edge counts for each ramp.", "Đọc số cạnh đã trace của mỗi sườn.")
          ],
          expect: L("TTL: both thresholds between 0.9 and 1.9 V, close to each other. Schmitt: rising below 3.5 V, falling above 1.5 V, about 1 V apart. Schmitt edge count is always 1 per ramp; TTL may show more than 1.", "TTL: cả hai ngưỡng nằm giữa 0.9 và 1.9 V, sát nhau. Schmitt: ngưỡng lên dưới 3.5 V, ngưỡng xuống trên 1.5 V, cách nhau khoảng 1 V. Số cạnh với Schmitt luôn là 1 mỗi sườn; với TTL có thể nhiều hơn 1."),
          record: L("VDD, four thresholds, hysteresis, edge counts; whether the Schmitt setting took effect (M15).", "VDD, bốn ngưỡng, hysteresis, số cạnh; cài đặt Schmitt có tác dụng hay không (M15).")
        }),
        TASK({
          title: L("Chatter close up", "Chatter nhìn gần"), tools: ["osc"],
          setup: L("TTL. CH2 trigger on the first P1.0 edge, 20 µs/div.", "TTL. CH2 trigger ở cạnh P1.0 đầu tiên, 20 µs/div."),
          steps: [L("Capture several rising ramps; look for extra edges right after the first.", "Capture vài sườn lên; tìm các cạnh thừa ngay sau cạnh đầu tiên.")],
          expect: L("Some captures show a short burst of edges; others show one clean edge. Whether chatter appears depends on the noise on your bench.", "Một số bản capture có một loạt cạnh ngắn; số khác chỉ có một cạnh sạch. Chatter có xuất hiện hay không tùy nhiễu trên bàn đo của bạn."),
          record: L("Number of extra edges and burst duration.", "Số cạnh thừa và thời gian kéo dài của loạt cạnh.")
        }),
        TASK({
          title: L("Optional: the nRESET input", "Tùy chọn: input nRESET"), tools: ["osc"],
          setup: L("Remove the C29 RST jumper first (lesson 08.2, gap g22). CH1 on P2.0, CH2 on P0.0 (marker goes HIGH in <code>pin_init()</code>).", "Tháo jumper RST trên C29 trước (lesson 08.2, gap g22). CH1 trên P2.0, CH2 trên P0.0 (chân đánh dấu lên HIGH trong <code>pin_init()</code>)."),
          steps: [L("Short press on SW3; read P2.0 at the moment the program restarts.", "Nhấn ngắn SW3; đọc P2.0 tại thời điểm chương trình chạy lại.")],
          expect: L("The program restarts once on the slow R5/C8 ramp, near or below 0.7·VDD: nRESET behaves like a Schmitt input.", "Chương trình chạy lại một lần trên sườn chậm R5/C8, gần hoặc dưới 0.7·VDD: nRESET hoạt động như một input Schmitt."),
          record: L("Release voltage and delay from release to marker.", "Điện áp lúc nhả và độ trễ từ lúc nhả tới chân đánh dấu.")
        })
      ],
      fail: [
        UL([
          L("<strong>Designing to the measured threshold.</strong> Your chip switches at 1.4 V today; the next one is only guaranteed between 0.9 and 1.9 V. Design to the table.", "<strong>Thiết kế theo ngưỡng đo được.</strong> Chip của bạn hôm nay chuyển ở 1.4 V; chip tiếp theo chỉ được bảo đảm trong khoảng 0.9 tới 1.9 V. Thiết kế theo bảng."),
          L("<strong>Forgetting the page.</strong> Writing P0S without SFRS = 1 changes P0M1 instead and switches P0.4 to another mode.", "<strong>Quên page.</strong> Ghi P0S mà không có SFRS = 1 sẽ thay đổi P0M1 và đổi P0.4 sang mode khác.")
        ])
      ],
      ts: [
        [L("Schmitt and TTL give the same thresholds", "Schmitt và TTL cho cùng ngưỡng"), L("Traced P0S after the write (page 1 read)", "P0S đã trace sau lệnh ghi (đọc ở page 1)"), L("Wrong address or page (M15)", "Sai địa chỉ hoặc page (M15)")],
        [L("Mirror switches far from any threshold", "Chân phản chiếu chuyển ở xa mọi ngưỡng"), L("Mode of P0.4", "Mode của P0.4"), L("P0.4 still quasi: its pull-up shifts the node", "P0.4 vẫn là quasi: pull-up của nó làm lệch nút")]
      ],
      refl: [
        L("When would you choose TTL over Schmitt for an input?", "Khi nào bạn sẽ chọn TTL thay vì Schmitt cho một input?"),
        L("Your quasi-to-GND measurement in 09.2 gave about 0.8 V. How would each input type read it?", "Phép đo quasi xuống GND ở 09.2 cho khoảng 0.8 V. Mỗi loại input sẽ đọc giá trị này ra sao?")
      ],
      exer: [
        { lvl: "b", v: L("Compute the guaranteed bands at VDD = 4.7 V and 5.0 V and mark them on your measurement plot.", "Tính các vùng được bảo đảm ở VDD = 4.7 V và 5.0 V và đánh dấu chúng trên đồ thị đo của bạn.") },
        { lvl: "c", v: L("Replace the 100 kΩ with 1 MΩ (τ = 1 s) and count TTL edges again.", "Thay 100 kΩ bằng 1 MΩ (τ = 1 s) và đếm lại số cạnh với TTL.") },
        { lvl: "x", v: L("Use the oscilloscope X-Y mode (CH1 = node, CH2 = mirror) to draw the transfer curve with its hysteresis loop.", "Dùng chế độ X-Y của oscilloscope (CH1 = nút, CH2 = chân phản chiếu) để vẽ đường truyền đạt cùng vòng hysteresis.") }
      ]
    },

    /* ================================================================ 10.2 */
    {
      id: "l10-2", num: "10.2", h: 3,
      title: L("Pull-ups, pull-downs and floating inputs", "Pull-up, pull-down và input thả nổi"),
      kw: ["pull-up", "pull-down", "floating input", "R6", "R5", "P20UP", "very weak pull-up", "leakage", "input-only", "noise"],
      tools: ["osc", "la"], hw: ["mcu", "clean", "sw4", "c6"], ext: ["osc", "la", "rc", "wire"], per: ["gpio"], pins: ["P0.4", "P1.0", "P1.2", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("An input pin with nothing driving it has no level of its own. A resistor to VDD or GND gives it one, and the value of that resistor trades current against noise immunity and speed. The KIT has two external pull-ups (R6 on SW4, R5 on SW3). The MS51 feature list also promises internal pull-ups and pull-downs in input mode, but no register to enable them exists. This lesson measures a floating input, uses the quasi pull-up instead, and shows why quasi plus an external pull-down is a bad mix.",
          "Một chân input không có gì lái thì không có mức riêng. Một điện trở lên VDD hoặc xuống GND cho nó một mức, và giá trị điện trở đó đánh đổi giữa dòng tiêu thụ với khả năng chống nhiễu và tốc độ. KIT có hai pull-up ngoài (R6 trên SW4, R5 trên SW3). Danh sách tính năng của MS51 cũng hứa có pull-up và pull-down nội ở input mode, nhưng không tồn tại register nào để bật chúng. Lesson này đo một input thả nổi, dùng pull-up của quasi thay thế, và cho thấy vì sao quasi đi cùng pull-down ngoài là một tổ hợp tồi.")
      ],
      objectives: [
        L("Show a floating input on the logic analyzer and remove the problem.", "Cho thấy một input thả nổi trên logic analyzer và xử lý nó."),
        L("Choose a pull-up value from current, leakage and speed limits.", "Chọn giá trị pull-up dựa trên giới hạn dòng, dòng rò và tốc độ."),
        L("Explain why internal pull-ups in input mode are not available on this chip (M18).", "Giải thích vì sao pull-up nội ở input mode không dùng được trên chip này (M18).")
      ],
      prereq: { req: ["l10-1", "l09-2"], note: [] },
      scope: [
        { d: "DS", s: "Features, GPIO", p: "10", what: L("\"I/O pin internal pull-up or pull-down resistor enabled in input mode\" (also TRM p11).", "\"I/O pin internal pull-up or pull-down resistor enabled in input mode\" (cũng có ở TRM p11).") },
        { d: "TRM", s: "6.4.2 Register Description", p: "203–214", what: L("No pull-up or pull-down register; only P20UP (P2S.7, p213) for P2.0 when RPD = 0.", "Không có register pull-up hay pull-down; chỉ có P20UP (P2S.7, p213) cho P2.0 khi RPD = 0.") },
        { d: "DS", s: "Table 8.2-5", p: "37", what: L("Leakage ±1 µA in input-only and open-drain mode.", "Dòng rò ±1 µA ở input-only và open-drain mode.") },
        { d: "MAN", s: "SW4, SW3", p: "—", what: L("R6 10K pull-up on P1.2; R5 10K pull-up and C8 1 µF on P2.0.", "R6 10K pull-up trên P1.2; R5 10K pull-up và C8 1 µF trên P2.0.") }
      ],
      hwNote: [P("P0.4 with a 10 cm loose jumper wire as an antenna; P1.0 mirror. SW4/R6 on P1.2.", "P0.4 với một dây jumper 10 cm thả lỏng làm anten; P1.0 làm chân phản chiếu. SW4/R6 trên P1.2.")],
      extNote: [P("Logic analyzer on P1.0 for 10 s captures; 10 kΩ for the pull-down test.", "Logic analyzer trên P1.0 cho các bản capture 10 s; 10 kΩ cho phép thử pull-down.")],
      theory: [
        H("No internal pulls in input mode", "Không có pull nội ở input mode"),
        NOTE("warn", L("Document inconsistency M18", "Mâu thuẫn tài liệu M18"), L("The feature lists (DS p10, TRM p11) claim internal pull-up or pull-down resistors in input mode. The SFR map (p39) and the GPIO register description (§6.4.2) contain no register for them, except P20UP for P2.0, which is usable only when RPD = 0 and therefore not on this KIT (Ch 08). The course treats input-only pins as having no pulls. The capability matrix entry was corrected to \"Partial\".",
          "Danh sách tính năng (DS p10, TRM p11) khẳng định có điện trở pull-up hoặc pull-down nội ở input mode. SFR map (p39) và mô tả register GPIO (§6.4.2) không có register nào cho chúng, trừ P20UP cho P2.0, chỉ dùng được khi RPD = 0, nên không dùng được trên KIT này (Ch 08). Khóa học coi chân input-only là không có pull nào. Mục tương ứng trong ma trận năng lực đã được sửa thành \"Partial\".")),
        P("What the chip does have is the very weak pull-up of quasi mode (lesson 09.2): about 7.5 µA near VDD, rising to about 58 µA at 2.4 V. It is a usable internal pull-up for a button. There is no internal pull-down at all: a pin that must rest LOW needs an external resistor and input-only mode.",
          "Thứ chip thực sự có là very weak pull-up của quasi mode (lesson 09.2): khoảng 7.5 µA gần VDD, tăng tới khoảng 58 µA ở 2.4 V. Nó dùng được làm pull-up nội cho nút nhấn. Hoàn toàn không có pull-down nội: chân cần nghỉ ở LOW phải có điện trở ngoài và để ở input-only mode."),
        H("Choosing a pull-up value", "Chọn giá trị pull-up"),
        TBL([L("Limit", "Giới hạn"), L("Formula", "Công thức"), L("R6 = 10 kΩ at 5.0 V", "R6 = 10 kΩ ở 5.0 V")], [
          [L("Current while pressed", "Dòng khi nhấn"), "VDD / R", "0.5 mA"],
          [L("HIGH level with leakage", "Mức HIGH khi có dòng rò"), "VDD − R·I<sub>LK</sub> ≥ V<sub>IH</sub>", L("5.0 − 0.01 V: no concern below ~1 MΩ", "5.0 − 0.01 V: không đáng lo khi dưới khoảng 1 MΩ")],
          [L("Rise time after release", "Rise time sau khi nhả"), "2.2·R·C", L("≈ 0.4 µs with 20 pF", "≈ 0.4 µs với 20 pF")],
          [L("Noise pickup", "Nhiễm nhiễu"), L("higher R, more pickup", "R càng lớn càng nhiễm nhiều"), L("low", "thấp")]
        ]),
        P("A button on short wires works anywhere between about 4.7 kΩ and 100 kΩ. 10 kΩ is a common compromise. A long cable or a noisy environment pushes the choice down.", "Nút nhấn với dây ngắn hoạt động ở bất kỳ giá trị nào trong khoảng 4.7 kΩ tới 100 kΩ. 10 kΩ là lựa chọn dung hòa phổ biến. Dây dài hoặc môi trường nhiều nhiễu đẩy lựa chọn xuống thấp hơn."),
        H("Quasi plus a pull-down", "Quasi cùng pull-down"),
        P("A quasi pin with latch 1 and an external 10 kΩ pull-down settles near 0.8 V (lesson 09.2). Lesson 10.1 put the TTL low limit at 0.9 V: the level is inside the guaranteed LOW band by only about 0.1 V. With Schmitt input the margin is 0.7 V. A pin with an external pull-down belongs in input-only mode.",
          "Chân quasi với latch 1 và pull-down ngoài 10 kΩ ổn định gần 0.8 V (lesson 09.2). Lesson 10.1 xác định giới hạn LOW của TTL là 0.9 V: mức này chỉ nằm trong vùng LOW được bảo đảm khoảng 0.1 V. Với input Schmitt thì dư 0.7 V. Chân có pull-down ngoài phải để ở input-only mode.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  boot sequence; gpio_mode(P1.0, PUSH_PULL, 0)\n  FOR setup IN [INPUT, QUASI]                 // P0.4 with the antenna wire\n    gpio_mode(P0.4, setup, 1)\n    edges = 0; last = P0.4\n    FOR 10 s: now = P0.4; P1.0 latch = now; IF now != last THEN edges++; last = now\n    trace_msg(0x21, [setup, LOW(edges), HIGH(edges)])\nEND",
          "ENTRY main\n  trình tự boot; gpio_mode(P1.0, PUSH_PULL, 0)\n  FOR setup IN [INPUT, QUASI]                 // P0.4 có dây anten\n    gpio_mode(P0.4, setup, 1)\n    edges = 0; last = P0.4\n    TRONG 10 s: now = P0.4; latch P1.0 = now; IF now != last THEN edges++; last = now\n    trace_msg(0x21, [setup, LOW(edges), HIGH(edges)])\nEND"))
      ],
      elec: [
        P("A floating CMOS input is not just a logic problem. When its voltage drifts into the middle of the supply, both transistors of the input stage conduct a little, and the chip draws extra current. That is the leakage the TRM warns about for input-only and open-drain pins (p202–203), and the reason <code>pin_init()</code> puts unused pins in quasi.",
          "Input CMOS thả nổi không chỉ là vấn đề logic. Khi điện áp của nó trôi vào khoảng giữa nguồn, cả hai transistor của tầng input cùng dẫn một chút, và chip hút thêm dòng. Đó là dòng rò mà TRM cảnh báo cho chân input-only và open-drain (p202–203), và là lý do <code>pin_init()</code> đặt các chân chưa dùng ở quasi.")
      ],
      meas: [
        TASK({
          title: L("A floating input", "Một input thả nổi"), tools: ["la"],
          setup: L("Program above, antenna wire on P0.4, logic analyzer on P1.0.", "Chương trình ở trên, dây anten trên P0.4, logic analyzer trên P1.0."),
          steps: [
            L("During the input-only phase, move your hand near the wire, touch it, plug a mains charger in nearby.", "Trong giai đoạn input-only, đưa tay lại gần dây, chạm vào dây, cắm một bộ sạc điện lưới gần đó."),
            L("Repeat the same actions in the quasi phase.", "Lặp lại các thao tác đó trong giai đoạn quasi.")
          ],
          expect: L("Input-only: random edges, sometimes bursts at mains frequency; the traced count is large and varies run to run. Quasi: no edges unless you touch the wire to GND.", "Input-only: các cạnh ngẫu nhiên, đôi khi thành loạt theo tần số điện lưới; số cạnh đã trace lớn và thay đổi giữa các lần chạy. Quasi: không có cạnh nào, trừ khi bạn chạm dây xuống GND."),
          record: L("Edge counts for both phases, and what you did during each.", "Số cạnh của cả hai giai đoạn, và bạn đã làm gì trong mỗi giai đoạn.")
        }),
        TASK({
          title: L("Quasi against a pull-down", "Quasi chống lại pull-down"), tools: ["osc"],
          setup: L("10 kΩ from P0.4 to GND, antenna removed. P0.4 quasi latch 1; mirror P0.4 to P1.0. Run once with TTL, once with Schmitt (P0S.4).", "10 kΩ từ P0.4 xuống GND, đã tháo anten. P0.4 quasi latch 1; phản chiếu P0.4 ra P1.0. Chạy một lần với TTL, một lần với Schmitt (P0S.4)."),
          steps: [L("Read the P0.4 voltage and the mirror level in both cases.", "Đọc điện áp P0.4 và mức của chân phản chiếu trong cả hai trường hợp.")],
          expect: L("About 0.8 V on P0.4. The mirror reads LOW in both cases, but with TTL the level sits within about 0.1 V of the guaranteed limit.", "Khoảng 0.8 V trên P0.4. Chân phản chiếu đọc ra LOW trong cả hai trường hợp, nhưng với TTL mức này chỉ cách giới hạn được bảo đảm khoảng 0.1 V."),
          record: L("Voltage, both mirror levels, and the margin to the limits of 10.1.", "Điện áp, cả hai mức phản chiếu, và độ dư so với các giới hạn của 10.1.")
        })
      ],
      fail: [
        UL([
          L("<strong>Trusting the feature list.</strong> Designing a board that relies on internal pull-downs would leave those inputs floating.", "<strong>Tin danh sách tính năng.</strong> Thiết kế board dựa vào pull-down nội sẽ để các input đó thả nổi."),
          L("<strong>Testing a floating input on a quiet bench.</strong> It may read correctly for hours and fail in the field.", "<strong>Thử input thả nổi trên bàn đo yên tĩnh.</strong> Nó có thể đọc đúng hàng giờ rồi hỏng khi ra thực tế.")
        ])
      ],
      ts: [
        [L("Input changes when a hand comes near", "Input thay đổi khi đưa tay lại gần"), L("Pull resistor and mode", "Điện trở pull và mode"), L("Floating input-only pin", "Chân input-only thả nổi")],
        [L("Input reads LOW but unreliably", "Input đọc ra LOW nhưng không ổn định"), L("Pin voltage against the threshold table", "Điện áp chân so với bảng ngưỡng"), L("Quasi pull-up fighting an external pull-down", "Pull-up của quasi chống lại pull-down ngoài")]
      ],
      refl: [
        L("How would you have discovered M18 if you had not read the register description?", "Bạn sẽ phát hiện ra M18 bằng cách nào nếu không đọc mô tả register?"),
        L("Why is the TRM recommendation \"leave floating pins quasi\" a power advice as much as a noise advice?", "Vì sao khuyến nghị \"để chân thả nổi ở quasi\" của TRM vừa là lời khuyên về công suất vừa là lời khuyên về nhiễu?")
      ],
      exer: [
        { lvl: "b", v: L("Compute the SW4 current while pressed in input-only and in quasi mode.", "Tính dòng của SW4 khi nhấn ở input-only và ở quasi mode.") },
        { lvl: "c", v: L("Find the largest pull-up that keeps a 1 m wire on P0.4 from toggling on your bench.", "Tìm giá trị pull-up lớn nhất giữ cho một dây 1 m trên P0.4 không bị đảo trạng thái trên bàn đo của bạn.") }
      ]
    },

    /* ================================================================ 10.3 */
    {
      id: "l10-3", num: "10.3", h: 3,
      title: L("Contact bounce: measuring SW4", "Bounce tiếp điểm: đo SW4"),
      kw: ["contact bounce", "SW4", "press", "release", "bounce time", "statistics", "single trigger", "edge count", "polling rate", "P1S"],
      tools: ["osc", "la"], hw: ["mcu", "sw4", "c6"], ext: ["osc", "la"], per: ["gpio"], pins: ["P1.2", "P1.0", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("A mechanical contact does not close once: it closes, opens and closes again for a while. That bounce time is a property of the switch and is not published for SW4. This lesson measures it properly: the analog shape on the oscilloscope, many presses on the logic analyzer, and the edge count the MCU itself sees. The result is the number the debouncer of 10.4 is designed against.",
          "Một tiếp điểm cơ khí không đóng chỉ một lần: nó đóng, mở rồi đóng lại trong một khoảng thời gian. Thời gian bounce này là đặc tính của từng công tắc và không được công bố cho SW4. Lesson này đo nó cho đúng cách: hình dạng analog trên oscilloscope, nhiều lần nhấn trên logic analyzer, và số cạnh mà chính MCU thấy. Kết quả là con số mà bộ debounce ở 10.4 được thiết kế theo.")
      ],
      objectives: [
        L("Capture SW4 bounce in analog and logic views and describe its shape.", "Capture bounce của SW4 ở dạng analog và logic và mô tả hình dạng của nó."),
        L("Collect statistics over at least 20 presses and 20 releases.", "Thu thống kê qua ít nhất 20 lần nhấn và 20 lần nhả."),
        L("Compare what the logic analyzer, the TTL input and the Schmitt input report.", "So sánh những gì logic analyzer, input TTL và input Schmitt báo về.")
      ],
      prereq: { req: ["l10-2", "l04-2"], note: [P("Lesson 04.2 captured a first bounce as a measurement exercise; this lesson turns it into data.", "Lesson 04.2 đã capture bounce lần đầu như một bài tập đo; lesson này biến nó thành số liệu.")] },
      scope: [
        { d: "MAN", s: "SW4", p: "—", what: L("VDD – R6 10K – P1.2 – SW4 – GND, active low, no capacitor.", "VDD – R6 10K – P1.2 – SW4 – GND, tích cực mức thấp, không có tụ.") },
        { d: "TRM", s: "PnS (P1S = B3H page 1)", p: "212, 39", what: L("Schmitt on P1.2 for the comparison.", "Schmitt trên P1.2 để so sánh.") },
        { d: "DS", s: "Table 8.2-5", p: "37", what: L("Input thresholds that decide what the MCU sees.", "Các ngưỡng input quyết định MCU thấy gì.") }
      ],
      hwNote: [P("SW4 on P1.2 in input-only mode (R6 is the pull-up). P1.0 mirrors P1.2 for the oscilloscope.", "SW4 trên P1.2 ở input-only mode (R6 là pull-up). P1.0 phản chiếu P1.2 cho oscilloscope.")],
      extNote: [P("CH1 on P1.2, CH2 on P1.0. Logic analyzer on P1.2 at its highest rate (24 MS/s), and on the trace port.", "CH1 trên P1.2, CH2 trên P1.0. Logic analyzer trên P1.2 ở tốc độ cao nhất (24 MS/s), và trên cổng trace.")],
      theory: [
        H("What bounce looks like", "Bounce trông như thế nào"),
        UL([
          L("<strong>Press:</strong> the first contact pulls P1.2 to 0 V in nanoseconds. Each opening lets R6 recharge the pin capacitance, so rising parts are slower (2.2 × 10 kΩ × 20 pF ≈ 0.4 µs) and may not reach VDD before the next contact.", "<strong>Nhấn:</strong> lần tiếp xúc đầu tiên kéo P1.2 xuống 0 V trong vài nano giây. Mỗi lần hở ra, R6 nạp lại điện dung của chân, nên các đoạn đi lên chậm hơn (2.2 × 10 kΩ × 20 pF ≈ 0.4 µs) và có thể chưa tới VDD thì đã tiếp xúc lại."),
          L("<strong>Release:</strong> usually fewer bounces, but sometimes intermediate levels while the contact surfaces separate.", "<strong>Nhả:</strong> thường ít bounce hơn, nhưng đôi khi có các mức trung gian khi bề mặt tiếp điểm tách ra."),
          L("<strong>Bounce time:</strong> from the first edge to the last edge of one action. Typical tactile switches stay below a few milliseconds; SW4 must be measured.", "<strong>Thời gian bounce:</strong> từ cạnh đầu tiên tới cạnh cuối cùng của một thao tác. Nút bấm tactile thông thường dưới vài mili giây; SW4 phải được đo.")
        ]),
        H("Three observers", "Ba người quan sát"),
        P("The logic analyzer samples every 42 ns with its own threshold. The MCU polling loop samples less often, perhaps every 0.5–1 µs, with the pin threshold of 10.1. They can disagree: a pulse shorter than the polling period may be missed by the MCU, and a level between thresholds may be read differently by each. Lesson 04.1 warned about this; here it changes the edge count.",
          "Logic analyzer lấy mẫu mỗi 42 ns với ngưỡng riêng của nó. Vòng lặp polling của MCU lấy mẫu thưa hơn, có thể mỗi 0.5–1 µs, với ngưỡng chân của 10.1. Chúng có thể cho kết quả khác nhau: xung ngắn hơn chu kỳ polling có thể bị MCU bỏ sót, và một mức nằm giữa các ngưỡng có thể được mỗi bên đọc khác nhau. Lesson 04.1 đã cảnh báo điều này; ở đây nó làm thay đổi số cạnh.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  boot sequence; gpio_mode(P1.2, INPUT); gpio_mode(P1.0, PUSH_PULL, 1)\n  FOR type IN [TTL, SCHMITT]: PAGE1_WRITE(P1S, type == SCHMITT ? 0x04 : 0x00)\n    REPEAT 20 actions                          // press or release\n      WAIT UNTIL P1.2 changes                  // first edge\n      t0 = loop_count; edges = 1; last = P1.2\n      FOR 50 ms: now = P1.2; P1.0 latch = now; IF now != last THEN edges++; last = now; t_last = loop_count\n      trace_msg(0x22, [type, last, edges, LOW(t_last - t0), HIGH(t_last - t0)])\nEND",
          "ENTRY main\n  trình tự boot; gpio_mode(P1.2, INPUT); gpio_mode(P1.0, PUSH_PULL, 1)\n  FOR type IN [TTL, SCHMITT]: PAGE1_WRITE(P1S, type == SCHMITT ? 0x04 : 0x00)\n    REPEAT 20 thao tác                         // nhấn hoặc nhả\n      CHỜ TỚI KHI P1.2 thay đổi                // cạnh đầu tiên\n      t0 = loop_count; edges = 1; last = P1.2\n      TRONG 50 ms: now = P1.2; latch P1.0 = now; IF now != last THEN edges++; last = now; t_last = loop_count\n      trace_msg(0x22, [type, last, edges, LOW(t_last - t0), HIGH(t_last - t0)])\nEND")),
        P("<code>loop_count</code> counts iterations of the polling loop. Calibrate it once against the logic analyzer (toggle P1.0 every 1000 loops, measure the period) to turn it into microseconds. This also gives the MCU's sampling period, which you need to interpret the edge counts.",
          "<code>loop_count</code> đếm số vòng của vòng lặp polling. Hiệu chỉnh nó một lần với logic analyzer (đảo P1.0 mỗi 1000 vòng, đo chu kỳ) để đổi ra micro giây. Việc này cũng cho biết chu kỳ lấy mẫu của MCU, thứ bạn cần để hiểu các số cạnh.")
      ],
      elec: [
        P("SW4 shorts a 10 kΩ pull-up to GND: 0.5 mA through the contact, and P1.2 in input-only mode draws only leakage. No firmware setting can damage anything here except push-pull HIGH on P1.2, which <code>pin_init()</code> never sets (cf1).",
          "SW4 nối một pull-up 10 kΩ xuống GND: 0.5 mA qua tiếp điểm, và P1.2 ở input-only mode chỉ hút dòng rò. Không cài đặt firmware nào làm hỏng được gì ở đây, trừ push-pull HIGH trên P1.2, điều mà <code>pin_init()</code> không bao giờ đặt (cf1).")
      ],
      meas: [
        TASK({
          title: L("The shape of one bounce", "Hình dạng của một lần bounce"), tools: ["osc"],
          setup: L("CH1 on P1.2, 1 V/div, single trigger on the falling edge, 200 µs/div; then on the rising edge for releases.", "CH1 trên P1.2, 1 V/div, trigger single ở cạnh xuống, 200 µs/div; rồi ở cạnh lên cho các lần nhả."),
          steps: [
            L("Capture 5 presses and 5 releases. Zoom into the worst one.", "Capture 5 lần nhấn và 5 lần nhả. Phóng to lần tệ nhất."),
            L("Look for pulses that do not reach a valid level.", "Tìm các xung không đạt tới mức hợp lệ.")
          ],
          expect: L("A burst of edges lasting from microseconds to a few milliseconds; fast falling parts, slower rising parts; some pulses stop between the thresholds of 10.1.", "Một loạt cạnh kéo dài từ vài micro giây tới vài mili giây; đoạn đi xuống nhanh, đoạn đi lên chậm hơn; một số xung dừng ở giữa các ngưỡng của 10.1."),
          record: L("Screenshots, the longest bounce time seen, and the slowest rising part.", "Ảnh chụp màn hình, thời gian bounce dài nhất thấy được, và đoạn đi lên chậm nhất.")
        }),
        TASK({
          title: L("Statistics: 20 presses, three observers", "Thống kê: 20 lần nhấn, ba người quan sát"), tools: ["la"],
          setup: L("Program above, logic analyzer on P1.2 and the trace port, capture long enough for 20 presses and releases per input type.", "Chương trình ở trên, logic analyzer trên P1.2 và cổng trace, capture đủ dài cho 20 lần nhấn và nhả với mỗi loại input."),
          steps: [
            L("For every action, note the logic analyzer edge count and bounce time.", "Với mỗi thao tác, ghi số cạnh và thời gian bounce theo logic analyzer."),
            L("Next to it, the traced MCU edge count and time for TTL and Schmitt.", "Bên cạnh đó, ghi số cạnh và thời gian MCU đã trace cho TTL và Schmitt."),
            L("Compute minimum, median and maximum of each column.", "Tính giá trị nhỏ nhất, trung vị và lớn nhất của mỗi cột.")
          ],
          expect: L("The MCU usually counts fewer edges than the logic analyzer (missed short pulses), and Schmitt fewer than TTL. Bounce times agree within the MCU sampling period.", "MCU thường đếm ít cạnh hơn logic analyzer (bỏ sót xung ngắn), và Schmitt ít hơn TTL. Thời gian bounce khớp nhau trong phạm vi chu kỳ lấy mẫu của MCU."),
          record: L("A table of 40 actions × 3 observers, plus summary statistics. This table is the input of lesson 10.4.", "Bảng 40 thao tác × 3 người quan sát, cùng các số liệu thống kê tóm tắt. Bảng này là đầu vào của lesson 10.4.")
        })
      ],
      fail: [
        UL([
          L("<strong>Measuring three presses.</strong> Bounce varies widely; the maximum, not the typical value, sets the debounce time.", "<strong>Chỉ đo ba lần nhấn.</strong> Bounce thay đổi rất nhiều; giá trị lớn nhất, không phải giá trị điển hình, quyết định thời gian debounce."),
          L("<strong>Forgetting releases.</strong> A debouncer that handles only presses reports phantom presses on release.", "<strong>Quên các lần nhả.</strong> Bộ debounce chỉ xử lý lần nhấn sẽ báo các lần nhấn ma khi nhả.")
        ])
      ],
      ts: [
        [L("Logic analyzer shows no bounce at all", "Logic analyzer không thấy bounce nào"), L("Sampling rate and capture zoom", "Tốc độ lấy mẫu và mức phóng to capture"), L("Rate too low, or bounce shorter than one sample", "Tốc độ quá thấp, hoặc bounce ngắn hơn một mẫu")],
        [L("MCU edge count is even for a press", "Số cạnh MCU đếm là số chẵn cho một lần nhấn"), L("Final level traced", "Mức cuối cùng đã trace"), L("The 50 ms window ended inside the bounce: lengthen it", "Cửa sổ 50 ms kết thúc giữa lúc bounce: kéo dài cửa sổ")]
      ],
      refl: [
        L("Which observer is the \"truth\" for the firmware, and why?", "Người quan sát nào là \"sự thật\" đối với firmware, và vì sao?"),
        L("Would your table still hold after 100 000 presses or in a cold room?", "Bảng của bạn có còn đúng sau 100 000 lần nhấn hoặc trong phòng lạnh không?")
      ],
      exer: [
        { lvl: "b", v: L("Plot a histogram of bounce times for presses and for releases.", "Vẽ histogram thời gian bounce cho lần nhấn và cho lần nhả.") },
        { lvl: "c", v: L("Add 100 nF across SW4 (power off) and measure again. What happens to the bounce, and to the press current at the first contact?", "Thêm 100 nF song song SW4 (tắt nguồn) và đo lại. Điều gì xảy ra với bounce, và với dòng nhấn ở lần tiếp xúc đầu tiên?") }
      ]
    },

    /* ================================================================ 10.4 */
    {
      id: "l10-4", num: "10.4", h: 3,
      title: L("Debounce algorithms and a test bench", "Giải thuật debounce và bàn thử"),
      kw: ["debounce", "lockout", "integrator", "counter", "shift register", "sampling period", "latency", "synthetic bounce", "test bench", "open-drain"],
      tools: ["osc", "la"], hw: ["mcu", "sw4", "led3", "c5", "c6"], ext: ["osc", "la", "wire", "rc"], per: ["gpio"], pins: ["P1.2", "P0.5", "P1.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Debouncing turns a bouncing input into one event per action. There are several ways to do it, and they differ in delay, in how they treat a short noise spike, and in how much RAM and CPU they use. This lesson picks the debounce time from the data of 10.3, compares three algorithms, and tests them with a repeatable synthetic bounce generated by the MCU itself on an open-drain pin wired to SW4.",
          "Debounce biến một input có bounce thành đúng một sự kiện cho mỗi thao tác. Có nhiều cách làm, và chúng khác nhau ở độ trễ, ở cách xử lý xung nhiễu ngắn, và ở lượng RAM và CPU sử dụng. Lesson này chọn thời gian debounce từ số liệu của 10.3, so sánh ba giải thuật, và kiểm thử chúng bằng bounce tổng hợp lặp lại được, do chính MCU tạo trên một chân open-drain nối vào SW4."),
        FIG("debounce", null, L("Integrator debounce: the raw input bounces, the counter moves one step per 1 ms sample, the output changes only at the limits.", "Debounce kiểu integrator: input thô có bounce, bộ đếm di chuyển một bước mỗi mẫu 1 ms, output chỉ đổi khi chạm giới hạn."))
      ],
      objectives: [
        L("Derive a debounce time and sampling period from measured bounce data.", "Suy ra thời gian debounce và chu kỳ lấy mẫu từ số liệu bounce đã đo."),
        L("Implement the integrator algorithm from pseudo-code.", "Hiện thực giải thuật integrator từ pseudo-code."),
        L("Test a debouncer against defined input patterns and measure its latency.", "Kiểm thử một bộ debounce với các mẫu input xác định và đo độ trễ của nó.")
      ],
      prereq: { req: ["l10-3", "l09-4"], note: [P("Timers arrive in Ch 14 and the system time base in Ch 16. Until then the 1 ms sample period is a calibrated busy loop, as in 03.5.", "Timer được dạy ở Ch 14 và time base hệ thống ở Ch 16. Cho tới lúc đó, chu kỳ lấy mẫu 1 ms là một vòng lặp chờ đã hiệu chỉnh, như ở 03.5.")] },
      scope: [
        { d: "MAN", s: "SW4", p: "—", what: L("R6 pull-up makes an open-drain injection on P1.2 safe.", "Pull-up R6 làm cho việc bơm tín hiệu open-drain vào P1.2 an toàn.") },
        { d: "TRM", s: "Open-Drain Mode", p: "203", what: L("P0.5 can only pull low: it cannot fight R6 or SW4.", "P0.5 chỉ kéo xuống được: nó không thể tranh chấp với R6 hay SW4.") }
      ],
      hwNote: [P("Jumper with 1 kΩ from P0.5 (C5) to P1.2 (C6). P0.5 open-drain acts as a second, programmable SW4. LED3 shows the debounced state.", "Dây jumper có 1 kΩ từ P0.5 (C5) tới P1.2 (C6). P0.5 open-drain đóng vai một SW4 thứ hai có thể lập trình. LED3 hiển thị trạng thái đã debounce.")],
      extNote: [P("CH1 on P1.2, CH2 on P1.5; logic analyzer on the trace port.", "CH1 trên P1.2, CH2 trên P1.5; logic analyzer trên cổng trace.")],
      theory: [
        H("Choosing the numbers", "Chọn các con số"),
        UL([
          L("<strong>Debounce time T<sub>db</sub></strong> ≥ 2 × the longest bounce in your 10.3 table, rounded up. If the longest was 1.5 ms, 5 ms is a reasonable start; many designs use 10–20 ms.", "<strong>Thời gian debounce T<sub>db</sub></strong> ≥ 2 × lần bounce dài nhất trong bảng 10.3 của bạn, làm tròn lên. Nếu dài nhất là 1.5 ms, 5 ms là điểm khởi đầu hợp lý; nhiều thiết kế dùng 10–20 ms."),
          L("<strong>Sampling period</strong> well below T<sub>db</sub> (here 1 ms), so that T<sub>db</sub> covers several samples.", "<strong>Chu kỳ lấy mẫu</strong> nhỏ hơn T<sub>db</sub> nhiều (ở đây 1 ms), để T<sub>db</sub> bao gồm nhiều mẫu."),
          L("<strong>Upper limit:</strong> people notice a delay above roughly 50–100 ms between pressing and the reaction.", "<strong>Giới hạn trên:</strong> người dùng nhận ra độ trễ khi khoảng thời gian từ lúc nhấn tới lúc phản ứng vượt khoảng 50–100 ms.")
        ]),
        H("Three algorithms", "Ba giải thuật"),
        TBL([L("Algorithm", "Giải thuật"), L("Idea", "Ý tưởng"), L("Latency", "Độ trễ"), L("Single noise spike", "Một xung nhiễu đơn lẻ"), L("RAM", "RAM")], [
          [L("Lockout", "Lockout"), L("act on the first edge, then ignore the input for T<sub>db</sub>", "phản ứng ở cạnh đầu tiên, rồi bỏ qua input trong T<sub>db</sub>"), L("none", "không"), L("reported as a press", "bị báo là một lần nhấn"), L("1 timer", "1 bộ đếm thời gian")],
          [L("Integrator", "Integrator"), L("count up while pressed, down while released; act at N or 0", "đếm lên khi nhấn, đếm xuống khi nhả; phản ứng khi chạm N hoặc 0"), "≥ N samples", L("ignored", "bị bỏ qua"), L("1 byte", "1 byte")],
          [L("Shift register", "Shift register"), L("keep the last 8 samples; act on 00H or FFH", "giữ 8 mẫu gần nhất; phản ứng khi bằng 00H hoặc FFH"), "8 samples", L("ignored", "bị bỏ qua"), L("1 byte", "1 byte")]
        ]),
        CODE("pseudo", L("Integrator (the course default)", "Integrator (mặc định của khóa học)"), DEBOUNCE_PSEUDO),
        H("A test bench on the same chip", "Bàn thử ngay trên chip"),
        P("A real finger never presses twice the same way, which makes a debouncer hard to test. P0.5 in open-drain mode, wired to P1.2 through 1 kΩ, can pull the SW4 line low exactly like the switch. The program plays a list of patterns on P0.5 and runs the debouncer on P1.2 in the same 100 µs loop, so each test is repeatable and its expected result is known in advance.",
          "Ngón tay thật không bao giờ nhấn hai lần giống nhau, nên khó kiểm thử bộ debounce. P0.5 ở open-drain mode, nối vào P1.2 qua 1 kΩ, có thể kéo đường SW4 xuống thấp đúng như công tắc. Chương trình phát một danh sách mẫu tín hiệu trên P0.5 và chạy bộ debounce trên P1.2 trong cùng một vòng lặp 100 µs, nên mỗi phép thử đều lặp lại được và biết trước kết quả mong đợi."),
        TBL([L("Pattern on P0.5", "Mẫu trên P0.5"), L("Expected events (N = 10)", "Sự kiện mong đợi (N = 10)")], [
          [L("clean press 200 ms", "nhấn sạch 200 ms"), L("1 PRESS, 1 RELEASE", "1 PRESS, 1 RELEASE")],
          [L("press with 3 ms of 0.3 ms bursts, release with 2 ms of bursts", "nhấn kèm 3 ms các loạt xung 0.3 ms, nhả kèm 2 ms các loạt xung"), L("1 PRESS, 1 RELEASE", "1 PRESS, 1 RELEASE")],
          [L("single 0.5 ms spike while idle", "một xung 0.5 ms khi đang nghỉ"), L("nothing", "không có gì")],
          [L("press 5 ms (shorter than T<sub>db</sub>)", "nhấn 5 ms (ngắn hơn T<sub>db</sub>)"), L("nothing", "không có gì")],
          [L("two presses 30 ms apart", "hai lần nhấn cách nhau 30 ms"), L("2 PRESS, 2 RELEASE", "2 PRESS, 2 RELEASE")]
        ])
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  boot sequence; gpio_mode(P0.5, OPEN_DRAIN, 1); gpio_mode(P1.2, INPUT)\n  FOR test IN patterns\n    gen_start(test); n = 0; tick = 0\n    REPEAT every 100 µs (calibrated loop)\n      P0.5 latch = gen_step()               // 0 = pull SW4 line low\n      n = n + 1\n      IF n == 10 THEN                       // every 1 ms\n        n = 0; tick = tick + 1\n        ev = debounce_sample(NOT P1.2)      // pressed = LOW\n        IF ev != EV_NONE THEN P1.5 latch = (ev == EV_PRESS); trace_msg(0x23, [test.id, ev, LOW(tick), HIGH(tick)])\n    UNTIL gen_done()\n    trace_msg(0x24, [test.id, presses, releases])\nEND",
          "ENTRY main\n  trình tự boot; gpio_mode(P0.5, OPEN_DRAIN, 1); gpio_mode(P1.2, INPUT)\n  FOR test IN patterns\n    gen_start(test); n = 0; tick = 0\n    REPEAT mỗi 100 µs (vòng lặp đã hiệu chỉnh)\n      latch P0.5 = gen_step()               // 0 = kéo đường SW4 xuống thấp\n      n = n + 1\n      IF n == 10 THEN                       // mỗi 1 ms\n        n = 0; tick = tick + 1\n        ev = debounce_sample(NOT P1.2)      // nhấn = LOW\n        IF ev != EV_NONE THEN latch P1.5 = (ev == EV_PRESS); trace_msg(0x23, [test.id, ev, LOW(tick), HIGH(tick)])\n    UNTIL gen_done()\n    trace_msg(0x24, [test.id, presses, releases])\nEND")),
        P("Write the integrator in C from the pseudo-code yourself. Keep <code>count</code> and <code>state</code> in one small structure: lesson 10.5 needs one per button, and Ch 26 turns it into a driver.", "Tự viết integrator bằng C từ pseudo-code. Giữ <code>count</code> và <code>state</code> trong một cấu trúc nhỏ: lesson 10.5 cần một cấu trúc cho mỗi nút, và Ch 26 biến nó thành driver.")
      ],
      elec: [
        P("Open-drain P0.5 can only pull the SW4 line low, exactly like SW4. If both are active at once, two low drivers meet: no current flows between them. If a bug sets P0.5 to push-pull HIGH while SW4 is pressed, the 1 kΩ limits the current to 5 mA, within the 10 mA source limit. Two layers of protection, as lesson 11.5 will require for every pin-to-pin wire.",
          "P0.5 open-drain chỉ kéo đường SW4 xuống thấp được, đúng như SW4. Nếu cả hai cùng tác động, hai nguồn kéo xuống gặp nhau: không có dòng chạy giữa chúng. Nếu một bug đặt P0.5 thành push-pull HIGH trong lúc SW4 đang được nhấn, 1 kΩ giới hạn dòng ở 5 mA, trong giới hạn 10 mA source. Hai lớp bảo vệ, đúng như lesson 11.5 sẽ yêu cầu cho mọi dây nối giữa hai chân.")
      ],
      meas: [
        TASK({
          title: L("Run the test bench", "Chạy bàn thử"), tools: ["la"],
          setup: L("Program above with the five patterns, logic analyzer on the trace port and on P1.2.", "Chương trình ở trên với năm mẫu, logic analyzer trên cổng trace và trên P1.2."),
          steps: [
            L("Compare the traced event counts with the expected table.", "So sánh số sự kiện đã trace với bảng mong đợi."),
            L("Change N to 3 and run again. Which test fails first?", "Đổi N thành 3 và chạy lại. Phép thử nào hỏng trước?")
          ],
          expect: L("N = 10: every test matches. N = 3: the 5 ms press is reported, and with long release bursts a phantom press may appear.", "N = 10: mọi phép thử đều khớp. N = 3: lần nhấn 5 ms bị báo, và với các loạt xung nhả dài có thể xuất hiện lần nhấn ma."),
          record: L("Pass/fail table for N = 10 and N = 3.", "Bảng đạt/không đạt cho N = 10 và N = 3.")
        }),
        TASK({
          title: L("Latency with a real finger", "Độ trễ với ngón tay thật"), tools: ["osc"],
          setup: L("Remove the P0.5 jumper. CH1 on P1.2, CH2 on P1.5, trigger on CH1 falling edge, 5 ms/div.", "Tháo dây jumper P0.5. CH1 trên P1.2, CH2 trên P1.5, trigger cạnh xuống của CH1, 5 ms/div."),
          steps: [L("Press SW4 10 times; measure from the first P1.2 edge to the LED3 edge.", "Nhấn SW4 10 lần; đo từ cạnh P1.2 đầu tiên tới cạnh LED3.")],
          expect: L("Latency between N ms and N ms + bounce time, about 10–13 ms for N = 10. Exactly one LED change per press.", "Độ trễ nằm giữa N ms và N ms + thời gian bounce, khoảng 10–13 ms với N = 10. Đúng một lần LED đổi trạng thái cho mỗi lần nhấn."),
          record: L("10 latency values and the count of LED changes.", "10 giá trị độ trễ và số lần LED đổi trạng thái.")
        })
      ],
      fail: [
        UL([
          L("<strong>Delay-based debounce in the main loop.</strong> <code>wait 20 ms after an edge</code> blocks everything else for 20 ms.", "<strong>Debounce bằng delay trong main loop.</strong> <code>chờ 20 ms sau một cạnh</code> chặn mọi việc khác trong 20 ms."),
          L("<strong>Debouncing only the press.</strong> Release bounce then produces a second press.", "<strong>Chỉ debounce lần nhấn.</strong> Bounce khi nhả sẽ sinh ra lần nhấn thứ hai.")
        ])
      ],
      ts: [
        [L("Two events per press", "Hai sự kiện cho mỗi lần nhấn"), L("N against the measured bounce", "N so với bounce đã đo"), L("T<sub>db</sub> shorter than the bounce", "T<sub>db</sub> ngắn hơn bounce")],
        [L("Presses are missed", "Bị sót lần nhấn"), L("Real sample period (marker toggle)", "Chu kỳ lấy mẫu thực (đảo chân đánh dấu)"), L("Loop slower than assumed, or N too large for short presses", "Vòng lặp chậm hơn giả định, hoặc N quá lớn với lần nhấn ngắn")]
      ],
      refl: [
        L("For which kind of input would you choose lockout despite its noise weakness?", "Với loại input nào bạn vẫn chọn lockout dù nó yếu trước nhiễu?"),
        L("What does the synthetic test bench prove, and what can only a real switch prove?", "Bàn thử tổng hợp chứng minh được gì, và điều gì chỉ công tắc thật mới chứng minh được?")
      ],
      exer: [
        { lvl: "b", v: L("Implement the shift-register debouncer and run the same five tests.", "Hiện thực bộ debounce kiểu shift register và chạy cùng năm phép thử.") },
        { lvl: "c", v: L("Add a sixth pattern that breaks the integrator with N = 10, and explain why no real switch produces it.", "Thêm mẫu thứ sáu làm integrator với N = 10 hỏng, và giải thích vì sao không công tắc thật nào tạo ra nó.") },
        { lvl: "x", v: L("Measure the CPU time of one <code>debounce_sample()</code> call with the marker pin and compute the load at 1 ms sampling.", "Đo thời gian CPU của một lần gọi <code>debounce_sample()</code> bằng chân đánh dấu và tính tải CPU khi lấy mẫu 1 ms.") }
      ]
    },

    /* ================================================================ 10.5 */
    {
      id: "l10-5", num: "10.5", h: 3,
      title: L("From debounced input to button events", "Từ input đã debounce tới sự kiện nút nhấn"),
      kw: ["state machine", "button event", "short press", "long press", "release", "event queue", "tick", "SW4", "SW3 is not a button", "test scenario"],
      tools: ["la"], hw: ["mcu", "sw4", "led3", "c5", "c6"], ext: ["la", "wire", "rc"], per: ["gpio"], pins: ["P1.2", "P0.5", "P1.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("An application rarely wants \"the button is down\". It wants \"short press\" or \"held for one second\". This lesson puts a small state machine on top of the debouncer, defines its events and timing, and tests it with scripted scenarios on the bench of 10.4 before trying it with a finger. The result is the button module used until Ch 13 moves it onto a pin interrupt.",
          "Ứng dụng hiếm khi cần biết \"nút đang được giữ\". Nó cần \"nhấn ngắn\" hoặc \"giữ một giây\". Lesson này đặt một state machine nhỏ lên trên bộ debounce, định nghĩa các sự kiện và thời gian của nó, và kiểm thử bằng các kịch bản trên bàn thử của 10.4 trước khi thử bằng ngón tay. Kết quả là module nút nhấn dùng cho tới khi Ch 13 chuyển nó sang pin interrupt.")
      ],
      objectives: [
        L("Specify button events and their timing as a state diagram.", "Đặc tả các sự kiện nút nhấn và thời gian của chúng bằng sơ đồ trạng thái."),
        L("Implement the state machine without blocking delays.", "Hiện thực state machine mà không dùng delay chặn."),
        L("Verify it against scripted scenarios with expected event lists.", "Kiểm chứng nó với các kịch bản có danh sách sự kiện mong đợi.")
      ],
      prereq: { req: ["l10-4"], note: [] },
      scope: [
        { d: "MAN", s: "SW4, SW3", p: "—", what: L("SW4 is the only user button. SW3 is the reset button (cf9).", "SW4 là nút người dùng duy nhất. SW3 là nút reset (cf9).") }
      ],
      hwNote: [P("SW4 and the P0.5 → 1 kΩ → P1.2 bench of 10.4. LED3 shows events: one blink for SHORT, three blinks for LONG.", "SW4 và bàn thử P0.5 → 1 kΩ → P1.2 của 10.4. LED3 hiển thị sự kiện: nháy một lần cho SHORT, ba lần cho LONG.")],
      extNote: [P("Logic analyzer on the trace port and P1.2.", "Logic analyzer trên cổng trace và P1.2.")],
      theory: [
        H("Events and states", "Sự kiện và trạng thái"),
        TBL([L("State", "Trạng thái"), L("On debounced PRESS", "Khi có PRESS đã debounce"), L("On debounced RELEASE", "Khi có RELEASE đã debounce"), L("On each 1 ms tick", "Mỗi tick 1 ms")], [
          ["IDLE", L("t = 0 → DOWN", "t = 0 → DOWN"), "—", "—"],
          ["DOWN", "—", L("emit SHORT → IDLE", "phát SHORT → IDLE"), L("t++; if t ≥ 1000 → emit LONG → HELD", "t++; nếu t ≥ 1000 → phát LONG → HELD")],
          ["HELD", "—", L("→ IDLE (no event)", "→ IDLE (không có sự kiện)"), "—"]
        ]),
        P("LONG is emitted while the button is still down, so the user gets feedback at the one-second mark. SHORT is emitted on release, because until then it could still become LONG. Both are measured from the debounced edges, so the 1 s includes no bounce.",
          "LONG được phát khi nút vẫn đang được giữ, nên người dùng nhận được phản hồi đúng lúc tròn một giây. SHORT được phát khi nhả, vì trước đó nó vẫn có thể thành LONG. Cả hai đều tính từ các cạnh đã debounce, nên 1 s không bao gồm bounce."),
        H("Events, not actions", "Sự kiện, không phải hành động"),
        P("The button module only produces events into a one-entry mailbox; the application reads them when it is ready. Blinking LED3 inside the button module would block the 1 ms sampling and mix two jobs. Ch 27 generalises this into an event queue.",
          "Module nút nhấn chỉ tạo sự kiện vào một hộp thư một phần tử; ứng dụng đọc chúng khi sẵn sàng. Nháy LED3 ngay trong module nút nhấn sẽ chặn việc lấy mẫu 1 ms và trộn hai việc với nhau. Ch 27 tổng quát hóa điều này thành một hàng đợi sự kiện."),
        NOTE("", L("SW3 is not a second button", "SW3 không phải nút thứ hai"), L("SW3 is on P2.0, which is nRESET on this KIT (RPD stays unprogrammed, Ch 08). Pressing it resets the chip; it can never produce a button event (cf9).", "SW3 nằm trên P2.0, là nRESET trên KIT này (RPD không bao giờ được nạp, Ch 08). Nhấn nó sẽ reset chip; nó không bao giờ tạo được sự kiện nút nhấn (cf9)."))
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "VAR bstate = IDLE, t = 0, mailbox = NONE\n\nPROCEDURE button_tick()                    // every 1 ms\n  ev = debounce_sample(NOT P1.2)\n  CASE bstate OF\n    IDLE: IF ev == EV_PRESS THEN t = 0; bstate = DOWN\n    DOWN: IF ev == EV_RELEASE THEN post(SHORT); bstate = IDLE\n          ELSE t = t + 1; IF t >= 1000 THEN post(LONG); bstate = HELD\n    HELD: IF ev == EV_RELEASE THEN bstate = IDLE\n  END\nEND\n\nPROCEDURE post(e): IF mailbox == NONE THEN mailbox = e ELSE overflow = overflow + 1\nFUNCTION button_get(): e = mailbox; mailbox = NONE; RETURN e\n\nENTRY main                                  // application: non-blocking LED patterns\n  REPEAT every 1 ms\n    button_tick()\n    e = button_get()\n    IF e != NONE THEN trace_msg(0x25, [e, LOW(now), HIGH(now)]); led_pattern_start(e)\n    led_pattern_step()\nEND",
          "VAR bstate = IDLE, t = 0, mailbox = NONE\n\nPROCEDURE button_tick()                    // mỗi 1 ms\n  ev = debounce_sample(NOT P1.2)\n  CASE bstate OF\n    IDLE: IF ev == EV_PRESS THEN t = 0; bstate = DOWN\n    DOWN: IF ev == EV_RELEASE THEN post(SHORT); bstate = IDLE\n          ELSE t = t + 1; IF t >= 1000 THEN post(LONG); bstate = HELD\n    HELD: IF ev == EV_RELEASE THEN bstate = IDLE\n  END\nEND\n\nPROCEDURE post(e): IF mailbox == NONE THEN mailbox = e ELSE overflow = overflow + 1\nFUNCTION button_get(): e = mailbox; mailbox = NONE; RETURN e\n\nENTRY main                                  // ứng dụng: các mẫu LED không chặn\n  REPEAT mỗi 1 ms\n    button_tick()\n    e = button_get()\n    IF e != NONE THEN trace_msg(0x25, [e, LOW(now), HIGH(now)]); led_pattern_start(e)\n    led_pattern_step()\nEND")),
        P("<code>led_pattern_step()</code> advances the LED blink by one tick, so the LED pattern never blocks button sampling. The <code>overflow</code> counter makes a lost event visible instead of silent.", "<code>led_pattern_step()</code> đẩy mẫu nháy LED đi một tick, nên mẫu LED không bao giờ chặn việc lấy mẫu nút nhấn. Bộ đếm <code>overflow</code> làm cho một sự kiện bị mất lộ ra thay vì biến mất trong im lặng.")
      ],
      elec: [
        P("Nothing new electrically: the same SW4 and open-drain bench as 10.4. Keep the 1 kΩ in the jumper.", "Không có gì mới về điện: cùng SW4 và bàn thử open-drain như 10.4. Giữ điện trở 1 kΩ trên dây jumper.")
      ],
      meas: [
        TASK({
          title: L("Scripted scenarios", "Các kịch bản có kịch bản sẵn"), tools: ["la"],
          setup: L("Generator of 10.4 with scenarios: 200 ms press; 1.5 s press; 990 ms press; 1010 ms press; three 150 ms presses 300 ms apart; each with bounce bursts.", "Bộ tạo mẫu của 10.4 với các kịch bản: nhấn 200 ms; nhấn 1.5 s; nhấn 990 ms; nhấn 1010 ms; ba lần nhấn 150 ms cách nhau 300 ms; mỗi kịch bản đều có các loạt bounce."),
          steps: [
            L("Write the expected event list for each scenario before running.", "Viết danh sách sự kiện mong đợi cho mỗi kịch bản trước khi chạy."),
            L("Run and compare with the traced events and timestamps.", "Chạy và so sánh với các sự kiện và mốc thời gian đã trace.")
          ],
          expect: L("SHORT; LONG at about 1.0 s after the press; SHORT; LONG; three SHORT. The 990/1010 ms pair shows how sharp the boundary is: debounce delay shifts it by N ms.", "SHORT; LONG ở khoảng 1.0 s sau lần nhấn; SHORT; LONG; ba lần SHORT. Cặp 990/1010 ms cho thấy ranh giới sắc tới đâu: độ trễ debounce làm nó lệch đi N ms."),
          record: L("Expected and traced event lists with times; overflow count.", "Danh sách sự kiện mong đợi và đã trace cùng thời gian; số lần overflow.")
        }),
        TASK({
          title: L("Hand test", "Thử bằng tay"), tools: ["la"],
          setup: L("Jumper removed; use SW4.", "Đã tháo dây jumper; dùng SW4."),
          steps: [L("Do 10 short presses and 5 long ones in a sequence you write down first.", "Thực hiện 10 lần nhấn ngắn và 5 lần nhấn dài theo một thứ tự bạn ghi ra trước.")],
          expect: L("The traced sequence matches yours. Any mismatch is either a bug or a press near the 1 s boundary.", "Chuỗi đã trace khớp với chuỗi của bạn. Mọi chỗ không khớp là bug, hoặc là một lần nhấn sát ranh giới 1 s."),
          record: L("Both sequences and any mismatches with their timestamps.", "Cả hai chuỗi và mọi chỗ không khớp kèm mốc thời gian.")
        })
      ],
      fail: [
        UL([
          L("<strong>Emitting SHORT on press.</strong> Every long press then starts with a short one.", "<strong>Phát SHORT khi nhấn.</strong> Khi đó mọi lần nhấn dài đều bắt đầu bằng một lần nhấn ngắn."),
          L("<strong>Blocking inside the event handler.</strong> A 300 ms LED blink with a delay stops the debouncer for 300 ms.", "<strong>Chặn trong hàm xử lý sự kiện.</strong> Nháy LED 300 ms bằng delay làm bộ debounce ngừng 300 ms.")
        ])
      ],
      ts: [
        [L("LONG fires late", "LONG được phát muộn"), L("Real tick period", "Chu kỳ tick thực"), L("Loop longer than 1 ms because of the trace output", "Vòng lặp dài hơn 1 ms do xuất trace")],
        [L("Events lost", "Mất sự kiện"), L("Overflow counter", "Bộ đếm overflow"), L("Application reads the mailbox too rarely", "Ứng dụng đọc hộp thư quá thưa")]
      ],
      refl: [
        L("What changes when the 1 ms tick comes from a timer interrupt (Ch 14, 16) instead of a busy loop?", "Điều gì thay đổi khi tick 1 ms đến từ timer interrupt (Ch 14, 16) thay vì vòng lặp chờ?"),
        L("Which parts of this module depend on SW4 and which could serve any button?", "Phần nào của module này phụ thuộc vào SW4, và phần nào dùng được cho mọi nút nhấn?")
      ],
      exer: [
        { lvl: "b", v: L("Draw the state diagram including the HELD state and all transitions.", "Vẽ sơ đồ trạng thái gồm cả trạng thái HELD và mọi chuyển trạng thái.") },
        { lvl: "c", v: L("Add DOUBLE (two SHORT within 400 ms) without delaying a single SHORT more than necessary; extend the scripted tests.", "Thêm DOUBLE (hai SHORT trong vòng 400 ms) mà không làm SHORT đơn trễ hơn mức cần thiết; mở rộng các kịch bản kiểm thử.") },
        { lvl: "x", v: L("Add auto-repeat while HELD (an event every 200 ms) and argue whether it belongs in the button module or in the application.", "Thêm tự lặp khi HELD (một sự kiện mỗi 200 ms) và lập luận xem nó thuộc về module nút nhấn hay ứng dụng.") }
      ]
    }
  ]);
})(window.LK);
