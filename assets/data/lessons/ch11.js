/*
 * Chapter 11: Outputs, loads & pin protection (15 h)
 * Facts: DS Rev 1.03 Table 8.2-6 p38 (output drive), Table 8.3-5 p44
 * (rise/fall), Table 8.7-1/8.7-2 p52 (absolute maximum), Table 8.2-5 p37
 * note 3; TRM Rev 1.05 PxSR p213–214 (address see M16), Table 6.1-1 p39.
 * Inconsistencies: doc-inconsistencies.md M16, M20–M24, M26.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  var LIMITS = TBL([L("Limit", "Giới hạn"), L("Value", "Giá trị"), L("Source", "Nguồn")], [
    [L("Input voltage on an I/O pin", "Điện áp input trên chân I/O"), "V<sub>SS</sub> − 0.3 V … 5.5 V", "DS Table 8.7-1 p52"],
    [L("Above VDD + 0.3 V", "Trên VDD + 0.3 V"), L("only with internal pull-ups disabled (input-only or open-drain)", "chỉ khi tắt pull-up nội (input-only hoặc open-drain)"), "DS Table 8.2-5 note 3 p37"],
    [L("Current sunk by one pin", "Dòng sink của một chân"), "22 mA", "DS Table 8.7-2 p52"],
    [L("Current sourced by one pin", "Dòng source của một chân"), "10 mA", "DS Table 8.7-2 p52"],
    [L("Total sunk / sourced by all pins", "Tổng dòng sink / source của mọi chân"), "100 mA / 100 mA", "DS Table 8.7-2 p52"],
    [L("Into VDD / out of VSS", "Vào VDD / ra VSS"), "200 mA / 200 mA", "DS Table 8.7-2 p52"],
    [L("Injection current", "Dòng injection"), L("\"must never be exceeded\", no value given (M26)", "\"must never be exceeded\", không cho giá trị (M26)"), "DS Table 8.7-2 note 3 p52"]
  ], "reg-table");

  var GPIO_H = L(
    "/* gpio.h: the only module that writes PxM1/PxM2 (Part III) */\n#include <stdint.h>\n\ntypedef enum { GPIO_QUASI = 0, GPIO_PP = 1, GPIO_IN = 2, GPIO_OD = 3 } gpio_mode_t;\n#define GPIO_PIN(port, bit)  (uint8_t)(((port) << 4) | (bit))   /* P1.5 = GPIO_PIN(1, 5) */\n\n/* allowed-mode masks, one bit per gpio_mode_t */\n#define ALLOW_ALL   0x0F\n#define ALLOW_IN    (1u << GPIO_IN)\n#define ALLOW_NOPP  (ALLOW_ALL & (uint8_t)~(1u << GPIO_PP))\n#define ALLOW_NONE  0x00\n\nint8_t gpio_mode(uint8_t pin, gpio_mode_t mode, uint8_t level);  /* 0 = ok, <0 = refused */\nvoid   pin_init(void);",
    "/* gpio.h: module duy nhất ghi PxM1/PxM2 (Part III) */\n#include <stdint.h>\n\ntypedef enum { GPIO_QUASI = 0, GPIO_PP = 1, GPIO_IN = 2, GPIO_OD = 3 } gpio_mode_t;\n#define GPIO_PIN(port, bit)  (uint8_t)(((port) << 4) | (bit))   /* P1.5 = GPIO_PIN(1, 5) */\n\n/* mặt nạ mode được phép, mỗi bit ứng với một gpio_mode_t */\n#define ALLOW_ALL   0x0F\n#define ALLOW_IN    (1u << GPIO_IN)\n#define ALLOW_NOPP  (ALLOW_ALL & (uint8_t)~(1u << GPIO_PP))\n#define ALLOW_NONE  0x00\n\nint8_t gpio_mode(uint8_t pin, gpio_mode_t mode, uint8_t level);  /* 0 = ok, <0 = bị từ chối */\nvoid   pin_init(void);");

  K.add("ch11", [
    /* ================================================================ 11.1 */
    {
      id: "l11-1", num: "11.1", h: 3,
      title: L("LED3: current, voltage drop and the source limit", "LED3: dòng, sụt áp và giới hạn source"),
      kw: ["LED3", "R4", "forward voltage", "VOH", "source current", "two-channel math", "current measurement", "absolute maximum", "quasi on an LED"],
      tools: ["osc"], hw: ["mcu", "led3", "c5"], ext: ["osc", "rc"], per: ["gpio"], pins: ["P1.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("LED3 is the only load on the KIT that the firmware drives, and it already sits close to a limit: lesson 02.3 estimated 6 … 9.7 mA against a 10 mA source limit per pin. This lesson measures the real current without a current meter, using two oscilloscope channels across R4, and relates the drop of V<sub>OH</sub> to the output resistance of the pin. It also shows why only push-pull can light the LED.",
          "LED3 là tải duy nhất trên KIT do firmware lái, và nó đã nằm sát giới hạn: lesson 02.3 ước lượng 6 … 9.7 mA so với giới hạn source 10 mA mỗi chân. Lesson này đo dòng thật mà không cần đồng hồ đo dòng, bằng hai kênh oscilloscope đặt hai đầu R4, và liên hệ độ sụt V<sub>OH</sub> với điện trở output của chân. Nó cũng cho thấy vì sao chỉ push-pull mới làm LED sáng được.")
      ],
      objectives: [
        L("Measure LED3 current as (CH1 − CH2) / R4.", "Đo dòng qua LED3 bằng (CH1 − CH2) / R4."),
        L("Estimate the pin's source resistance from V<sub>OH</sub> under load.", "Ước lượng điện trở source của chân từ V<sub>OH</sub> khi có tải."),
        L("Explain LED3's behaviour in each of the four modes.", "Giải thích hành vi của LED3 ở từng mode trong bốn mode.")
      ],
      prereq: { req: ["l09-2", "l03-5"], note: [] },
      scope: [
        { d: "MAN", s: "LED3", p: "—", what: L("P1.5 – R4 330R – LED3 – GND.", "P1.5 – R4 330R – LED3 – GND.") },
        { d: "DS", s: "Table 8.2-6", p: "38", what: L("Push-pull source −9 … −9.6 mA at VDD − 0.4 V (VDD 5.5 V); −6 … −6.6 mA at 3.3 V.", "Push-pull source −9 … −9.6 mA ở VDD − 0.4 V (VDD 5.5 V); −6 … −6.6 mA ở 3.3 V.") },
        { d: "DS", s: "Table 8.7-2", p: "52", what: L("10 mA maximum source per pin.", "Tối đa 10 mA source mỗi chân.") }
      ],
      hwNote: [P("P1.5 is reachable on header C5. The R4/LED3 node needs a probe on the pad between R4 and LED3 (gap g20). If you cannot reach it, use the alternative in Task 1.", "P1.5 có trên header C5. Nút R4/LED3 cần đặt probe vào pad giữa R4 và LED3 (gap g20). Nếu không chạm được, dùng cách thay thế trong Bài đo 1.")],
      extNote: [P("Both probes 10×, both channels at the same V/div, DC coupling, Math = CH1 − CH2.", "Cả hai probe 10×, hai kênh cùng V/div, DC coupling, Math = CH1 − CH2.")],
      theory: [
        H("The circuit as equations", "Mạch dưới dạng phương trình"),
        P("With P1.5 push-pull HIGH: V<sub>OH</sub> = VDD − I·R<sub>out</sub> and I = (V<sub>OH</sub> − V<sub>F</sub>) / 330 Ω. Two unknowns, V<sub>F</sub> and R<sub>out</sub>, and two probe points give both. From the DS table, R<sub>out</sub> ≈ 0.4 V / 9.3 mA ≈ 43 Ω at 5.5 V and ≈ 63 Ω at 3.3 V; expect around 50 Ω at 5.0 V. At 8 mA that is 0.4 V of drop: V<sub>OH</sub> ≈ 4.6 V, not 5.0 V.",
          "Khi P1.5 là push-pull HIGH: V<sub>OH</sub> = VDD − I·R<sub>out</sub> và I = (V<sub>OH</sub> − V<sub>F</sub>) / 330 Ω. Có hai ẩn, V<sub>F</sub> và R<sub>out</sub>, và hai điểm đo cho ra cả hai. Theo bảng DS, R<sub>out</sub> ≈ 0.4 V / 9.3 mA ≈ 43 Ω ở 5.5 V và ≈ 63 Ω ở 3.3 V; ở 5.0 V có thể khoảng 50 Ω. Ở 8 mA, đó là 0.4 V sụt áp: V<sub>OH</sub> ≈ 4.6 V, không phải 5.0 V."),
        TBL([L("Mode of P1.5", "Mode của P1.5"), L("LED3", "LED3"), L("Why", "Vì sao")], [
          [L("push-pull, latch 1", "push-pull, latch 1"), L("on, about 6–10 mA", "sáng, khoảng 6–10 mA"), L("strong pull-high", "strong pull-high")],
          [L("quasi, latch 1", "quasi, latch 1"), L("dark or barely visible", "tắt hoặc gần như không thấy"), L("tens of µA from the very weak pull-up", "vài chục µA từ very weak pull-up")],
          [L("open-drain or input-only", "open-drain hoặc input-only"), L("off", "tắt"), L("no pull-high at all", "hoàn toàn không có pull-high")],
          [L("any mode, latch 0", "mọi mode, latch 0"), L("off", "tắt"), L("LED is connected to GND", "LED nối xuống GND")]
        ]),
        NOTE("warn", L("No margin on P1.5", "P1.5 không còn dự trữ"), L("With a low-V<sub>F</sub> LED, P1.5 sources close to its 10 mA absolute maximum. Never add a second load to P1.5, and never drive it from another output. A better design would connect the LED to VDD and let the pin sink: the sink limit is 22 mA and the sink resistance is about half (lesson 11.2).", "Với LED có V<sub>F</sub> thấp, P1.5 source sát giới hạn absolute maximum 10 mA. Không bao giờ thêm tải thứ hai vào P1.5, và không bao giờ lái nó từ một output khác. Thiết kế tốt hơn sẽ nối LED lên VDD và để chân sink: giới hạn sink là 22 mA và điện trở sink chỉ khoảng một nửa (lesson 11.2)."))
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  boot sequence (pin_init: P1.5 push-pull, latch 0)\n  REPEAT forever\n    FOR mode IN [PUSH_PULL, QUASI, OPEN_DRAIN]\n      gpio_mode(P1.5, mode, 1)            // LED requested on\n      trace_msg(0x30, [mode]); WAIT 3 s\n      P1.5 latch = 0; WAIT 1 s\n    gpio_mode(P1.5, PUSH_PULL, 0)\nEND",
          "ENTRY main\n  trình tự boot (pin_init: P1.5 push-pull, latch 0)\n  REPEAT forever\n    FOR mode IN [PUSH_PULL, QUASI, OPEN_DRAIN]\n      gpio_mode(P1.5, mode, 1)            // yêu cầu LED sáng\n      trace_msg(0x30, [mode]); WAIT 3 s\n      latch P1.5 = 0; WAIT 1 s\n    gpio_mode(P1.5, PUSH_PULL, 0)\nEND"))
      ],
      elec: [
        P("The two-channel method measures a small difference of two large voltages. At 1 V/div an 8-bit oscilloscope resolves about 40 mV per step, so with ~2.6 V across R4 the current is known to a few percent. Averaging (scope acquisition mode) improves it. The probes' own error matters more: check that both read the same voltage on the same point before the measurement.",
          "Phương pháp hai kênh đo một hiệu nhỏ giữa hai điện áp lớn. Ở 1 V/div, oscilloscope 8-bit phân giải khoảng 40 mV mỗi bước, nên với khoảng 2.6 V trên R4, dòng được xác định với sai số vài phần trăm. Chế độ lấy trung bình (acquisition mode của oscilloscope) cải thiện thêm. Sai số của chính các probe quan trọng hơn: hãy kiểm tra hai probe đọc cùng một giá trị khi đặt trên cùng một điểm trước khi đo.")
      ],
      meas: [
        TASK({
          title: L("LED3 current with two channels", "Dòng LED3 bằng hai kênh"), tools: ["osc"],
          setup: L("CH1 on P1.5 (C5), CH2 on the R4/LED3 pad, both 1 V/div; first put both probes on P1.5 and note any offset between them.", "CH1 trên P1.5 (C5), CH2 trên pad R4/LED3, cả hai 1 V/div; trước tiên đặt cả hai probe lên P1.5 và ghi lại độ lệch giữa chúng."),
          steps: [
            L("In the push-pull phase, read VDD (separately, on VDD1), CH1, CH2 and Math.", "Ở giai đoạn push-pull, đọc VDD (riêng, trên VDD1), CH1, CH2 và Math."),
            L("Compute I = Math / 330 Ω, V<sub>F</sub> = CH2, R<sub>out</sub> = (VDD − CH1) / I.", "Tính I = Math / 330 Ω, V<sub>F</sub> = CH2, R<sub>out</sub> = (VDD − CH1) / I."),
            L("Read CH1 in the quasi and open-drain phases.", "Đọc CH1 ở giai đoạn quasi và open-drain."),
            L("If the pad is not reachable: measure only CH1, assume V<sub>F</sub> from the LED colour, and state that assumption with the result.", "Nếu không chạm được pad: chỉ đo CH1, giả định V<sub>F</sub> theo màu LED, và ghi rõ giả định đó cùng kết quả.")
          ],
          expect: L("I in the 6 … 9.7 mA range, V<sub>OH</sub> a few hundred mV below VDD, R<sub>out</sub> roughly 40–70 Ω. Quasi: CH1 close to V<sub>F</sub> or below, LED dark or barely glowing.", "I trong khoảng 6 … 9.7 mA, V<sub>OH</sub> thấp hơn VDD vài trăm mV, R<sub>out</sub> khoảng 40–70 Ω. Quasi: CH1 gần V<sub>F</sub> hoặc thấp hơn, LED tắt hoặc chỉ hơi le lói."),
          record: L("VDD, CH1, CH2, I, V<sub>F</sub>, R<sub>out</sub>; probe offset; LED colour. Send V<sub>F</sub> and colour to the KIT owner for gap g20.", "VDD, CH1, CH2, I, V<sub>F</sub>, R<sub>out</sub>; độ lệch probe; màu LED. Gửi V<sub>F</sub> và màu LED cho chủ KIT để đóng gap g20.")
        })
      ],
      fail: [
        UL([
          L("<strong>Channels at different V/div.</strong> Math then subtracts values with different quantisation and offset errors.", "<strong>Hai kênh khác V/div.</strong> Khi đó Math trừ hai giá trị có sai số lượng tử hóa và offset khác nhau."),
          L("<strong>Probe ground on the wrong GND.</strong> Use the KIT GND next to the measured point (lesson 04.3).", "<strong>Kẹp ground của probe sai chỗ GND.</strong> Dùng GND của KIT gần điểm đo (lesson 04.3).")
        ])
      ],
      ts: [
        [L("Calculated current above 10 mA", "Dòng tính ra lớn hơn 10 mA"), L("Probe offset, R4 value", "Độ lệch probe, giá trị R4"), L("Measurement error, or the LED has a very low V<sub>F</sub>: report it", "Sai số đo, hoặc LED có V<sub>F</sub> rất thấp: báo lại")],
        [L("LED glows in quasi mode", "LED le lói ở quasi mode"), L("Brightness in a dark room", "Độ sáng trong phòng tối"), L("Normal: tens of µA can be visible on an efficient LED", "Bình thường: vài chục µA có thể thấy được trên LED hiệu suất cao")]
      ],
      refl: [
        L("Why is V<sub>OH</sub> = VDD a dangerous assumption in a current calculation?", "Vì sao giả định V<sub>OH</sub> = VDD là nguy hiểm trong tính toán dòng?"),
        L("What would you change in the KIT schematic to drive LED3 with margin?", "Bạn sẽ sửa gì trong sơ đồ mạch KIT để lái LED3 có dự trữ?")
      ],
      exer: [
        { lvl: "b", v: L("Compute LED3 current for V<sub>F</sub> = 1.8, 2.1, 3.0 V with R<sub>out</sub> = 50 Ω included.", "Tính dòng LED3 với V<sub>F</sub> = 1.8, 2.1, 3.0 V, có tính R<sub>out</sub> = 50 Ω.") },
        { lvl: "c", v: L("Add an external LED with 1 kΩ from P0.4 to VDD (pin sinks) and compare its current and V<sub>OL</sub> with LED3.", "Thêm một LED ngoài có 1 kΩ từ P0.4 lên VDD (chân sink) và so sánh dòng và V<sub>OL</sub> của nó với LED3.") }
      ]
    },

    /* ================================================================ 11.2 */
    {
      id: "l11-2", num: "11.2", h: 3,
      title: L("Output resistance: how hard a pin can push and pull", "Điện trở output: chân đẩy và kéo mạnh tới đâu"),
      kw: ["output resistance", "source", "sink", "VOH", "VOL", "load line", "nonlinear", "push-pull", "quasi", "test resistor"],
      tools: ["osc"], hw: ["mcu", "clean", "c5", "c6"], ext: ["osc", "rc"], per: ["gpio"], pins: ["P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Every output is a voltage source with a resistance behind it, and that resistance is different for HIGH and LOW. This lesson measures both on a clean pin with known resistors, checks the result against the datasheet points, and shows where the simple resistor model stops being true. The numbers are used in 11.4 to calculate what a short circuit would do.",
          "Mỗi output là một nguồn áp có một điện trở phía sau, và điện trở đó khác nhau cho mức HIGH và LOW. Lesson này đo cả hai trên một chân sạch bằng các điện trở đã biết, đối chiếu kết quả với các điểm trong datasheet, và chỉ ra chỗ mô hình điện trở đơn giản không còn đúng. Các con số này được dùng ở 11.4 để tính điều gì xảy ra khi chập mạch.")
      ],
      objectives: [
        L("Measure source and sink resistance at two load currents.", "Đo điện trở source và sink ở hai mức dòng tải."),
        L("Compare with the DS points and explain the difference between HIGH and LOW.", "So sánh với các điểm trong DS và giải thích khác biệt giữa HIGH và LOW."),
        L("Choose test resistors that stay inside the absolute-maximum limits.", "Chọn điện trở thử nằm trong giới hạn absolute maximum.")
      ],
      prereq: { req: ["l11-1"], note: [] },
      scope: [
        { d: "DS", s: "Table 8.2-6", p: "38", what: L("Source −9 … −9.6 mA at VDD − 0.4 V and −18 … −20 mA at 2.4 V (VDD 5.5 V); sink 18 … 20 mA at 0.4 V (5.5 V), 16 … 18 mA (3.3 V).", "Source −9 … −9.6 mA ở VDD − 0.4 V và −18 … −20 mA ở 2.4 V (VDD 5.5 V); sink 18 … 20 mA ở 0.4 V (5.5 V), 16 … 18 mA (3.3 V).") },
        { d: "DS", s: "Table 8.7-2", p: "52", what: L("10 mA source, 22 mA sink per pin.", "10 mA source, 22 mA sink mỗi chân.") }
      ],
      hwNote: [P("P0.4 (C6); VDD1 and GND1 on C5.", "P0.4 (C6); VDD1 và GND1 trên C5.")],
      extNote: [P("Resistors 1 kΩ and 2.2 kΩ. Power off to change them. Never below 1 kΩ in this lesson: 5.0 V / 470 Ω = 10.6 mA would exceed the source limit.", "Điện trở 1 kΩ và 2.2 kΩ. Tắt nguồn khi thay. Không bao giờ dưới 1 kΩ trong lesson này: 5.0 V / 470 Ω = 10.6 mA sẽ vượt giới hạn source.")],
      theory: [
        H("Two measurements per side", "Hai phép đo cho mỗi phía"),
        TBL([L("Case", "Trường hợp"), L("Connection", "Cách nối"), L("Current", "Dòng"), L("Resistance", "Điện trở")], [
          [L("source", "source"), L("push-pull HIGH, R to GND", "push-pull HIGH, R xuống GND"), "I = V<sub>OH</sub> / R", "R<sub>src</sub> = (VDD − V<sub>OH</sub>) / I"],
          [L("sink", "sink"), L("push-pull LOW, R to VDD", "push-pull LOW, R lên VDD"), "I = (VDD − V<sub>OL</sub>) / R", "R<sub>snk</sub> = V<sub>OL</sub> / I"]
        ]),
        P("Prediction at 5.0 V with 1 kΩ: about 4.8 mA, V<sub>OH</sub> ≈ VDD − 0.24 V (R<sub>src</sub> ≈ 50 Ω) and V<sub>OL</sub> ≈ 0.10 V (R<sub>snk</sub> ≈ 21 Ω). The sink transistor is about twice as strong: the reason 8051-family designs traditionally sink LED current.",
          "Dự đoán ở 5.0 V với 1 kΩ: khoảng 4.8 mA, V<sub>OH</sub> ≈ VDD − 0.24 V (R<sub>src</sub> ≈ 50 Ω) và V<sub>OL</sub> ≈ 0.10 V (R<sub>snk</sub> ≈ 21 Ω). Transistor sink mạnh gấp khoảng hai lần: đó là lý do các thiết kế họ 8051 thường cho chân sink dòng LED."),
        H("Where the model stops", "Mô hình dừng ở đâu"),
        P("The second DS source point does not fit 43 Ω: at a 3.1 V drop (VIN = 2.4 V) the pin delivers 18–20 mA, which would be about 160 Ω. The output transistor stops behaving as a resistor and starts limiting current. Inside the absolute-maximum range the resistor model is close enough; for a short circuit it overestimates the current, which errs on the safe side.",
          "Điểm source thứ hai trong DS không khớp với 43 Ω: ở mức sụt 3.1 V (VIN = 2.4 V), chân cho 18–20 mA, tương đương khoảng 160 Ω. Transistor output thôi hoạt động như một điện trở và bắt đầu giới hạn dòng. Trong phạm vi absolute maximum, mô hình điện trở đủ gần đúng; với chập mạch, nó ước lượng dòng cao hơn thực tế, tức là sai về phía an toàn."),
        NOTE("warn", L("Document inconsistency M20", "Mâu thuẫn tài liệu M20"), L("The DS characterises the push-pull source at −18 … −20 mA (Table 8.2-6), twice the 10 mA absolute-maximum source current (Table 8.7-2). The characterisation shows what the pin can do, not what it may do. The course designs to the absolute maximum.", "DS đặc tính hóa push-pull source ở −18 … −20 mA (Table 8.2-6), gấp đôi dòng source absolute maximum 10 mA (Table 8.7-2). Số đặc tính hóa cho thấy chân làm được gì, không phải chân được phép làm gì. Khóa học thiết kế theo absolute maximum."))
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  boot sequence\n  REPEAT forever\n    gpio_mode(P0.4, PUSH_PULL, 1); trace_msg(0x31, [1]); WAIT 3 s\n    gpio_mode(P0.4, PUSH_PULL, 0); trace_msg(0x31, [0]); WAIT 3 s\n    gpio_mode(P0.4, QUASI, 1);     trace_msg(0x31, [2]); WAIT 3 s\nEND",
          "ENTRY main\n  trình tự boot\n  REPEAT forever\n    gpio_mode(P0.4, PUSH_PULL, 1); trace_msg(0x31, [1]); WAIT 3 s\n    gpio_mode(P0.4, PUSH_PULL, 0); trace_msg(0x31, [0]); WAIT 3 s\n    gpio_mode(P0.4, QUASI, 1);     trace_msg(0x31, [2]); WAIT 3 s\nEND"))
      ],
      elec: [
        P("The worst case here is push-pull HIGH into 1 kΩ: 5 mA, half the source limit. A push-pull LOW against 1 kΩ to VDD is the same 5 mA in the sink direction, a quarter of its limit. The quasi phase into 1 kΩ to GND is only a few tens of µA.",
          "Trường hợp nặng nhất ở đây là push-pull HIGH vào 1 kΩ: 5 mA, một nửa giới hạn source. Push-pull LOW chống lại 1 kΩ lên VDD cũng là 5 mA theo chiều sink, một phần tư giới hạn của nó. Giai đoạn quasi vào 1 kΩ xuống GND chỉ vài chục µA.")
      ],
      meas: [
        TASK({
          title: L("Source and sink resistance", "Điện trở source và sink"), tools: ["osc"],
          setup: L("R from P0.4 to GND1 for the HIGH phase, then (power off) to VDD1 for the LOW phase. CH1 on P0.4, CH2 on VDD1. For the small differences, use Math (CH2 − CH1) with acquisition averaging, or the vertical offset of CH1 at 50 mV/div if your oscilloscope has one.", "R từ P0.4 xuống GND1 cho giai đoạn HIGH, rồi (tắt nguồn) lên VDD1 cho giai đoạn LOW. CH1 trên P0.4, CH2 trên VDD1. Với các chênh lệch nhỏ, dùng Math (CH2 − CH1) có lấy trung bình, hoặc dùng vertical offset của CH1 ở 50 mV/div nếu oscilloscope có chức năng này."),
          steps: [
            L("Measure with 2.2 kΩ and with 1 kΩ for each phase.", "Đo với 2.2 kΩ và 1 kΩ cho mỗi giai đoạn."),
            L("Compute I, R<sub>src</sub> and R<sub>snk</sub> for each.", "Tính I, R<sub>src</sub> và R<sub>snk</sub> cho mỗi trường hợp."),
            L("Read the quasi-phase voltage with 1 kΩ to GND.", "Đọc điện áp ở giai đoạn quasi với 1 kΩ xuống GND.")
          ],
          expect: L("R<sub>src</sub> roughly 40–70 Ω, R<sub>snk</sub> roughly 20–30 Ω, about the same at both currents. Quasi into 1 kΩ: well below 0.1 V.", "R<sub>src</sub> khoảng 40–70 Ω, R<sub>snk</sub> khoảng 20–30 Ω, gần như nhau ở cả hai mức dòng. Quasi vào 1 kΩ: thấp hơn 0.1 V nhiều."),
          record: L("A table of R, V, I and the derived resistances, plus the measurement method and its resolution.", "Bảng R, V, I và các điện trở suy ra, kèm phương pháp đo và độ phân giải của nó.")
        })
      ],
      fail: [
        UL([
          L("<strong>Using a smaller resistor \"for a better reading\".</strong> Below 500 Ω at 5.0 V the source current exceeds 10 mA.", "<strong>Dùng điện trở nhỏ hơn \"để đọc rõ hơn\".</strong> Dưới 500 Ω ở 5.0 V, dòng source vượt 10 mA."),
          L("<strong>Assuming VDD = 5.00 V.</strong> Measure it: the KIT runs anywhere between 4.7 and 5.0 V (gap g4).", "<strong>Cho rằng VDD = 5.00 V.</strong> Hãy đo: KIT chạy ở bất kỳ mức nào trong khoảng 4.7 tới 5.0 V (gap g4).")
        ])
      ],
      ts: [
        [L("R<sub>src</sub> comes out negative or tiny", "R<sub>src</sub> ra âm hoặc rất nhỏ"), L("CH1 and CH2 agreement on the same point", "CH1 và CH2 có khớp nhau trên cùng một điểm không"), L("Probe offset larger than the drop", "Độ lệch probe lớn hơn độ sụt áp")],
        [L("Values change between resistors far more than expected", "Giá trị thay đổi giữa các điện trở nhiều hơn dự kiến"), L("Resistor tolerance and contact", "Dung sai và tiếp xúc của điện trở"), L("Breadboard contact resistance", "Điện trở tiếp xúc của breadboard")]
      ],
      refl: [
        L("Why does a 5 mA load already cost a quarter of a volt on a 5 V output?", "Vì sao tải 5 mA đã làm mất một phần tư vôn trên output 5 V?"),
        L("Which later chapters need a well-defined V<sub>OH</sub> (think of I2C, SPI, ADC references)?", "Những chương nào sau này cần V<sub>OH</sub> xác định rõ (hãy nghĩ tới I2C, SPI, tham chiếu ADC)?")
      ],
      exer: [
        { lvl: "b", v: L("Draw the load lines of your two resistors on a V–I plot with the measured output points.", "Vẽ các đường tải của hai điện trở trên đồ thị V–I cùng các điểm output đã đo.") },
        { lvl: "c", v: L("Repeat at both ends of the KIT supply range if you can switch between a PC port and an adaptor (gap g4).", "Lặp lại ở hai đầu dải nguồn của KIT nếu bạn chuyển được giữa cổng PC và adaptor (gap g4).") }
      ]
    },

    /* ================================================================ 11.3 */
    {
      id: "l11-3", num: "11.3", h: 3,
      title: L("Edges: rise time, slew rate and the probe", "Cạnh tín hiệu: rise time, slew rate và probe"),
      kw: ["rise time", "fall time", "10–90 %", "slew rate", "PxSR", "P0SR", "high-speed slew", "probe loading", "scope rise time", "open-drain rise", "RC"],
      tools: ["osc"], hw: ["mcu", "clean", "c6"], ext: ["osc", "rc"], per: ["gpio", "sfr"], pins: ["P0.4", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("How fast a pin switches decides how far its signal can travel, how much it rings and how much noise it radiates. The MS51 lets each pin choose a normal or a high-speed slew rate in PxSR. This lesson measures push-pull edges in both settings, learns how much of the measured edge is the oscilloscope itself, and then measures the slow rising edge of open-drain with a pull-up, from which the pin capacitance can be calculated.",
          "Tốc độ chuyển mức của chân quyết định tín hiệu đi được bao xa, ringing nhiều tới đâu và phát xạ bao nhiêu nhiễu. MS51 cho mỗi chân chọn slew rate normal hoặc high-speed trong PxSR. Lesson này đo cạnh push-pull ở cả hai cài đặt, tìm hiểu phần nào của cạnh đo được là do chính oscilloscope, rồi đo cạnh lên chậm của open-drain có pull-up, từ đó tính được điện dung của chân.")
      ],
      objectives: [
        L("Measure 10–90 % rise and fall times correctly.", "Đo đúng rise time và fall time 10–90 %."),
        L("Correct a measured edge for the oscilloscope's own rise time.", "Hiệu chỉnh cạnh đo được theo rise time của chính oscilloscope."),
        L("Calculate the node capacitance from an open-drain RC rise.", "Tính điện dung của nút từ sườn RC lên của open-drain."),
        L("Test the PxSR address (inconsistency M16).", "Kiểm tra địa chỉ PxSR (mâu thuẫn M16).")
      ],
      prereq: { req: ["l11-2", "l04-3"], note: [] },
      scope: [
        { d: "DS", s: "Table 8.3-5 I/O AC characteristics", p: "44", what: L("Normal and high slew rise/fall times at 10 and 30 pF, VDD 2.4, 3.3, 5.5 V; f<sub>max</sub> 24 MHz.", "Rise/fall time normal và high slew ở 10 và 30 pF, VDD 2.4, 3.3, 5.5 V; f<sub>max</sub> 24 MHz.") },
        { d: "TRM", s: "PnSR Port n Slew Rate Control", p: "213–214", what: L("0 = normal, 1 = high-speed; reset 00H; page 1.", "0 = normal, 1 = high-speed; reset 00H; page 1.") },
        { d: "TRM", s: "Table 6.1-1 SFR map", p: "39", what: L("P0SR = B2H, P1SR = B4H, P3SR = ADH, page 1.", "P0SR = B2H, P1SR = B4H, P3SR = ADH, page 1.") },
        { d: "DS", s: "Table 8.2-6", p: "38", what: L("C<sub>IO</sub> = 5 pF typical pin capacitance.", "C<sub>IO</sub> = 5 pF, điện dung chân điển hình.") }
      ],
      hwNote: [P("P0.4 on C6, nothing else connected for the push-pull part.", "P0.4 trên C6, không nối gì khác cho phần push-pull.")],
      extNote: [P("10× probe with the ground spring on the GND next to P0.4. 10 kΩ and 1 kΩ pull-ups for the open-drain part.", "Probe 10× với lò xo ground trên GND cạnh P0.4. Pull-up 10 kΩ và 1 kΩ cho phần open-drain.")],
      theory: [
        H("What the datasheet expects", "Datasheet dự kiến gì"),
        TBL([L("At 30 pF", "Ở 30 pF"), L("Normal rise", "Rise normal"), L("Normal fall", "Fall normal"), L("High-speed rise", "Rise high-speed"), L("High-speed fall", "Fall high-speed")], [
          [L("VDD 3.3 V (typ / max)", "VDD 3.3 V (typ / max)"), "8.1 / 9.4 ns", "6.6 / 8 ns", "6.4 / 7.4 ns", "4.9 / 5.8 ns"],
          [L("VDD 5.5 V (typ / max)", "VDD 5.5 V (typ / max)"), "5.6 / 6.1 ns", "4.6 / 5.1 ns", "4.8 / 5.2 ns", "4.0 / 4.3 ns"]
        ]),
        P("The KIT's 4.7–5.0 V lies between the two rows. A 10× probe adds roughly 10–15 pF, so the 30 pF row is the right comparison. The high-speed setting gains only about 1 ns at these loads.", "Dải 4.7–5.0 V của KIT nằm giữa hai hàng. Probe 10× thêm khoảng 10–15 pF, nên hàng 30 pF là phép so sánh đúng. Cài đặt high-speed chỉ nhanh hơn khoảng 1 ns ở các mức tải này."),
        NOTE("warn", L("Document inconsistencies M21, M22, M23", "Mâu thuẫn tài liệu M21, M22, M23"), L("Test conditions read \"VDD >= 5.5 V\" although 5.5 V is the maximum supply. One row (30 pF, 2.4 V) shows high-speed falling slower than normal. The f<sub>max</sub> formula in note 3 gives about 60 MHz from the 5.5 V values, while the table states 24 MHz. None of these changes the course rules; details in <code>doc-inconsistencies.md</code>.", "Điều kiện test ghi \"VDD >= 5.5 V\" dù 5.5 V là mức nguồn tối đa. Một hàng (30 pF, 2.4 V) cho thấy high-speed có fall chậm hơn normal. Công thức f<sub>max</sub> ở note 3 cho khoảng 60 MHz từ các giá trị 5.5 V, trong khi bảng ghi 24 MHz. Không điểm nào làm thay đổi quy tắc của khóa học; chi tiết ở <code>doc-inconsistencies.md</code>.")),
        H("The instrument is in the measurement", "Thiết bị đo nằm trong phép đo"),
        P("A 100 MHz oscilloscope has a rise time of about 0.35 / 100 MHz = 3.5 ns (the owner's model is specified below 3 ns). Rise times add roughly as squares: t<sub>meas</sub> ≈ √(t<sub>pin</sub>² + t<sub>scope</sub>²). A 5 ns edge measures about 6.1 ns. A 1 ns difference between slew settings is therefore at the limit of what this bench can show.",
          "Oscilloscope 100 MHz có rise time khoảng 0.35 / 100 MHz = 3.5 ns (máy của chủ KIT được ghi là dưới 3 ns). Rise time cộng gần đúng theo bình phương: t<sub>meas</sub> ≈ √(t<sub>pin</sub>² + t<sub>scope</sub>²). Cạnh 5 ns sẽ đo ra khoảng 6.1 ns. Vì vậy chênh lệch 1 ns giữa hai cài đặt slew nằm ở giới hạn mà bàn đo này thể hiện được."),
        H("Open-drain rise", "Sườn lên của open-drain"),
        P("With open-drain, the rising edge is set by the pull-up and the node capacitance, not by the pin: t<sub>r</sub>(10–90 %) = 2.2·R·C. With C ≈ 5 pF pin + 10–15 pF probe + a few pF wiring ≈ 20 pF, 10 kΩ gives about 0.44 µs and 1 kΩ about 44 ns. The falling edge stays fast because the pin pulls down actively. I2C (Ch 18) lives with exactly this asymmetry.",
          "Với open-drain, sườn lên do pull-up và điện dung của nút quyết định, không phải do chân: t<sub>r</sub>(10–90 %) = 2.2·R·C. Với C ≈ 5 pF của chân + 10–15 pF của probe + vài pF dây nối ≈ 20 pF, 10 kΩ cho khoảng 0.44 µs và 1 kΩ khoảng 44 ns. Sườn xuống vẫn nhanh vì chân chủ động kéo xuống. I2C (Ch 18) phải sống chung đúng với sự bất đối xứng này.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  boot sequence; gpio_mode(P0.4, PUSH_PULL, 0)\n  FOR slew IN [NORMAL, HIGH]\n    PAGE1_WRITE(P0SR, slew == HIGH ? 0x10 : 0x00)   // P0SR = B2H page 1 (M16)\n    trace_msg(0x32, [slew])\n    REPEAT for 5 s: CPL P0.4; WAIT 1 µs             // square wave for the scope\n  gpio_mode(P0.4, OPEN_DRAIN, 1)                   // part 2: external pull-up\n  REPEAT forever: P0.4 latch = 0; WAIT 5 µs; P0.4 latch = 1; WAIT 5 µs\nEND",
          "ENTRY main\n  trình tự boot; gpio_mode(P0.4, PUSH_PULL, 0)\n  FOR slew IN [NORMAL, HIGH]\n    PAGE1_WRITE(P0SR, slew == HIGH ? 0x10 : 0x00)   // P0SR = B2H page 1 (M16)\n    trace_msg(0x32, [slew])\n    REPEAT trong 5 s: CPL P0.4; WAIT 1 µs           // sóng vuông cho oscilloscope\n  gpio_mode(P0.4, OPEN_DRAIN, 1)                   // phần 2: pull-up ngoài\n  REPEAT forever: latch P0.4 = 0; WAIT 5 µs; latch P0.4 = 1; WAIT 5 µs\nEND")),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0xB2) P0SR;    /* PAGE 1, same address as P0M2 (TRM p39; see M16) */",
          "__sfr __at (0xB2) P0SR;    /* PAGE 1, cùng địa chỉ với P0M2 (TRM p39; xem M16) */"))
      ],
      elec: [
        P("Faster edges are not better by default. A 4 ns edge contains energy up to roughly 0.35 / 4 ns ≈ 90 MHz, which a 10 cm jumper wire radiates and couples into its neighbours. The course rule: normal slew everywhere, high-speed only where a measurement shows the edge is too slow for the job.",
          "Cạnh nhanh hơn không mặc nhiên là tốt hơn. Cạnh 4 ns chứa năng lượng lên tới khoảng 0.35 / 4 ns ≈ 90 MHz, thứ mà một dây jumper 10 cm sẽ phát xạ và ghép sang các dây bên cạnh. Quy tắc của khóa học: dùng normal slew ở mọi nơi, chỉ dùng high-speed khi phép đo cho thấy cạnh quá chậm so với yêu cầu.")
      ],
      meas: [
        TASK({
          title: L("Push-pull edges, two slew settings", "Cạnh push-pull, hai cài đặt slew"), tools: ["osc"],
          setup: L("Part 1. CH1 on P0.4 with the ground spring, 1 V/div, 5 ns/div, 20 MHz bandwidth limit OFF, rise/fall measurement on.", "Phần 1. CH1 trên P0.4 với lò xo ground, 1 V/div, 5 ns/div, tắt giới hạn băng thông 20 MHz, bật phép đo rise/fall."),
          steps: [
            L("Read rise and fall for normal and for high-speed (average 16 edges).", "Đọc rise và fall cho normal và cho high-speed (lấy trung bình 16 cạnh)."),
            L("Correct each value for the oscilloscope rise time.", "Hiệu chỉnh từng giá trị theo rise time của oscilloscope."),
            L("Repeat one setting with the long ground lead and compare.", "Lặp lại một cài đặt với dây ground dài và so sánh.")
          ],
          expect: L("Measured edges of about 5–10 ns, high-speed slightly faster or indistinguishable. The long ground lead adds more ringing than the slew setting changes the edge. If no difference is visible, M16 is not settled by this test.", "Cạnh đo được khoảng 5–10 ns, high-speed nhanh hơn một chút hoặc không phân biệt được. Dây ground dài thêm ringing nhiều hơn mức thay đổi do cài đặt slew. Nếu không thấy khác biệt, phép thử này chưa chốt được M16."),
          record: L("Four measured and corrected values, VDD, and the conclusion on M16.", "Bốn giá trị đo được và đã hiệu chỉnh, VDD, và kết luận về M16.")
        }),
        TASK({
          title: L("Open-drain RC rise and the node capacitance", "Sườn RC lên của open-drain và điện dung của nút"), tools: ["osc"],
          setup: L("Part 2. Power off, 10 kΩ from P0.4 to VDD1. CH1 on P0.4, 200 ns/div. Then 1 kΩ, 20 ns/div.", "Phần 2. Tắt nguồn, 10 kΩ từ P0.4 lên VDD1. CH1 trên P0.4, 200 ns/div. Rồi 1 kΩ, 20 ns/div."),
          steps: [
            L("Measure rise and fall times for both resistors.", "Đo rise time và fall time cho cả hai điện trở."),
            L("Compute C = t<sub>r</sub> / (2.2·R) for both.", "Tính C = t<sub>r</sub> / (2.2·R) cho cả hai.")
          ],
          expect: L("10 kΩ: rise a few hundred ns, fall a few ns. Both resistors give a similar C of about 15–30 pF.", "10 kΩ: rise vài trăm ns, fall vài ns. Cả hai điện trở cho C tương tự nhau, khoảng 15–30 pF."),
          record: L("t<sub>r</sub>, t<sub>f</sub>, C for both resistors.", "t<sub>r</sub>, t<sub>f</sub>, C cho cả hai điện trở.")
        })
      ],
      fail: [
        UL([
          L("<strong>Bandwidth limit left on.</strong> A 20 MHz limit turns every edge into about 17 ns.", "<strong>Quên tắt giới hạn băng thông.</strong> Giới hạn 20 MHz biến mọi cạnh thành khoảng 17 ns."),
          L("<strong>Reading edges from a single shot.</strong> Edge jitter and noise vary; average several.", "<strong>Đọc cạnh từ một lần chụp duy nhất.</strong> Jitter và nhiễu của cạnh thay đổi; hãy lấy trung bình nhiều lần.")
        ])
      ],
      ts: [
        [L("All edges about 17 ns", "Mọi cạnh khoảng 17 ns"), L("Bandwidth limit setting", "Cài đặt giới hạn băng thông"), L("20 MHz limit on", "Đang bật giới hạn 20 MHz")],
        [L("Large overshoot and ringing", "Overshoot và ringing lớn"), L("Ground connection of the probe", "Cách nối ground của probe"), L("Long ground lead", "Dây ground dài")]
      ],
      refl: [
        L("Why might a product use slow edges on purpose?", "Vì sao một sản phẩm có thể cố ý dùng cạnh chậm?"),
        L("Which measurement in this lesson is limited by the instrument, and which by the circuit?", "Phép đo nào trong lesson này bị thiết bị đo giới hạn, và phép đo nào bị mạch giới hạn?")
      ],
      exer: [
        { lvl: "b", v: L("Compute the maximum pull-up for a 400 kHz I2C bus with your measured C (rise time limit 300 ns).", "Tính pull-up lớn nhất cho bus I2C 400 kHz với C bạn đã đo (giới hạn rise time 300 ns).") },
        { lvl: "c", v: L("Measure the maximum toggle frequency of a <code>CPL</code> loop and compare it with the instruction clock counts in the .lst file.", "Đo tần số đảo lớn nhất của vòng lặp <code>CPL</code> và so sánh với số clock của các lệnh trong file .lst.") }
      ]
    },

    /* ================================================================ 11.4 */
    {
      id: "l11-4", num: "11.4", h: 3,
      title: L("Absolute maximum ratings, contention and injection", "Absolute maximum, tranh chấp output và injection"),
      kw: ["absolute maximum", "contention", "short circuit", "series resistor", "injection current", "clamp diode", "VIN", "current budget", "back-powering", "signal generator"],
      tools: ["osc"], hw: ["mcu", "clean", "c5", "c6"], ext: ["osc", "rc", "wire"], per: ["gpio"], pins: ["P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Most dead microcontrollers on a lab bench were killed by one of three things: two outputs driving against each other, a signal outside the supply range, or a signal applied while the board was unpowered. This lesson turns the absolute-maximum table into rules with numbers, calculates what a direct short would do using the resistances of 11.2, and demonstrates a contention safely through a series resistor.",
          "Phần lớn vi điều khiển chết trên bàn thí nghiệm là do một trong ba nguyên nhân: hai output lái chống nhau, tín hiệu nằm ngoài dải nguồn, hoặc tín hiệu được đưa vào khi board chưa cấp nguồn. Lesson này biến bảng absolute maximum thành các quy tắc có số liệu, tính xem một lần chập trực tiếp sẽ gây ra gì bằng các điện trở của 11.2, và minh họa tranh chấp output một cách an toàn qua một điện trở nối tiếp.")
      ],
      objectives: [
        L("State the KIT pin limits and where they come from.", "Nêu các giới hạn chân của KIT và nguồn gốc của chúng."),
        L("Calculate the current of a contention with and without a series resistor.", "Tính dòng của một lần tranh chấp output khi có và không có điện trở nối tiếp."),
        L("Explain injection and back-powering, and how to prevent them.", "Giải thích injection và back-powering, và cách phòng tránh.")
      ],
      prereq: { req: ["l11-2"], note: [] },
      scope: [
        { d: "DS", s: "8.7 Absolute Maximum Ratings, Tables 8.7-1, 8.7-2", p: "52", what: L("Voltage and current limits; note 3 on injection.", "Giới hạn điện áp và dòng; note 3 về injection.") },
        { d: "DS", s: "Table 8.2-5 note 3", p: "37", what: L("Above VDD + 0.3 V the internal pull-ups must be disabled.", "Trên VDD + 0.3 V phải tắt pull-up nội.") },
        { d: "MAN", s: "Hardware Constraints", p: "—", what: L("VDD 4.7–5.0 V.", "VDD 4.7–5.0 V.") }
      ],
      hwNote: [P("P0.4 (C6) and P0.5 (C5), linked by a jumper with 1 kΩ in series.", "P0.4 (C6) và P0.5 (C5), nối bằng dây jumper có 1 kΩ nối tiếp.")],
      extNote: [P("CH1 on P0.4, CH2 on P0.5. The 1 kΩ must be in place before power is applied.", "CH1 trên P0.4, CH2 trên P0.5. Điện trở 1 kΩ phải được lắp trước khi cấp nguồn.")],
      theory: [
        H("The limits", "Các giới hạn"),
        LIMITS,
        NOTE("warn", L("Document inconsistencies M24, M26", "Mâu thuẫn tài liệu M24, M26"), L("The units in Table 8.7-1 are shifted by one row (the supply range is printed in \"mV\"); the course reads −0.3 … 6.5 V for VDD − VSS and 50 mV for the differences. Note 3 of Table 8.7-2 says I<sub>INJ(PIN)</sub> must never be exceeded but the table gives no value: the course treats every injection as forbidden.", "Đơn vị trong Table 8.7-1 bị lệch một hàng (dải nguồn in là \"mV\"); khóa học đọc −0.3 … 6.5 V cho VDD − VSS và 50 mV cho các chênh lệch. Note 3 của Table 8.7-2 ghi I<sub>INJ(PIN)</sub> không bao giờ được vượt nhưng bảng không cho giá trị: khóa học coi mọi dòng injection là bị cấm.")),
        H("Contention in numbers", "Tranh chấp output bằng số liệu"),
        TBL([L("Connection", "Cách nối"), L("Current", "Dòng"), L("Verdict", "Kết luận")], [
          [L("push-pull HIGH directly to push-pull LOW", "push-pull HIGH nối thẳng vào push-pull LOW"), L("5.0 V / (50 + 21) Ω ≈ 70 mA (model; really current-limited around 20 mA by the source side)", "5.0 V / (50 + 21) Ω ≈ 70 mA (theo mô hình; thực tế phía source giới hạn quanh 20 mA)"), L("far above 10 mA source: damage risk", "vượt xa 10 mA source: nguy cơ hỏng")],
          [L("same, through 330 Ω", "như trên, qua 330 Ω"), "≈ 12.4 mA", L("above 10 mA: not allowed", "trên 10 mA: không được phép")],
          [L("same, through 1 kΩ", "như trên, qua 1 kΩ"), "≈ 4.7 mA", L("safe", "an toàn")],
          [L("push-pull HIGH directly to SW4 pressed (cf1)", "push-pull HIGH nối thẳng vào SW4 đang nhấn (cf1)"), L("short to GND", "chập xuống GND"), L("forbidden", "cấm")]
        ]),
        P("The minimum series resistor for any pin-to-pin wire is VDD / 10 mA = 500 Ω; the course uses 1 kΩ, which also keeps a push-pull pin far from its limit when it meets a stiff external source.", "Điện trở nối tiếp tối thiểu cho mọi dây nối chân với chân là VDD / 10 mA = 500 Ω; khóa học dùng 1 kΩ, giá trị này cũng giữ chân push-pull ở xa giới hạn khi gặp một nguồn ngoài cứng."),
        H("Injection and back-powering", "Injection và back-powering"),
        P("Each pin has protection diodes to VDD and VSS. A signal above VDD + 0.3 V or below VSS − 0.3 V forward-biases one of them and current flows into the supply rails: injection. If the KIT is unpowered and a signal is applied, that current can power the whole chip through the VDD diode, which is called back-powering, and the chip runs in an undefined state. Rules: power the KIT before any external signal, remove signals before powering down, and put a series resistor on every external input. The signal generator swings to about −1.25 V and must never reach a pin directly (cf10, Ch 21).",
          "Mỗi chân có diode bảo vệ lên VDD và xuống VSS. Tín hiệu trên VDD + 0.3 V hoặc dưới VSS − 0.3 V làm một trong hai diode phân cực thuận và dòng chạy vào đường nguồn: đó là injection. Nếu KIT chưa có nguồn mà đã có tín hiệu, dòng này có thể cấp nguồn cho cả chip qua diode VDD, gọi là back-powering, và chip chạy ở trạng thái không xác định. Quy tắc: cấp nguồn cho KIT trước mọi tín hiệu ngoài, gỡ tín hiệu trước khi tắt nguồn, và đặt điện trở nối tiếp cho mọi input ngoài. Bộ phát sóng dao động xuống khoảng −1.25 V và không bao giờ được nối thẳng vào chân (cf10, Ch 21).")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main                                       // 1 kΩ between P0.4 and P0.5 is fitted\n  boot sequence\n  gpio_mode(P0.4, PUSH_PULL, 1)                   // HIGH\n  gpio_mode(P0.5, PUSH_PULL, 0)                   // LOW: deliberate contention, limited by 1 kΩ\n  trace_msg(0x33, [1]); WAIT 5 s\n  gpio_mode(P0.4, PUSH_PULL, 0); gpio_mode(P0.5, PUSH_PULL, 1)   // reversed\n  trace_msg(0x33, [2]); WAIT 5 s\n  gpio_mode(P0.4, QUASI, 1); gpio_mode(P0.5, QUASI, 1)          // back to the pin plan\nEND",
          "ENTRY main                                       // đã lắp 1 kΩ giữa P0.4 và P0.5\n  trình tự boot\n  gpio_mode(P0.4, PUSH_PULL, 1)                   // HIGH\n  gpio_mode(P0.5, PUSH_PULL, 0)                   // LOW: cố ý tranh chấp, 1 kΩ giới hạn dòng\n  trace_msg(0x33, [1]); WAIT 5 s\n  gpio_mode(P0.4, PUSH_PULL, 0); gpio_mode(P0.5, PUSH_PULL, 1)   // đảo chiều\n  trace_msg(0x33, [2]); WAIT 5 s\n  gpio_mode(P0.4, QUASI, 1); gpio_mode(P0.5, QUASI, 1)          // trở về kế hoạch chân\nEND"))
      ],
      elec: [
        P("This program is the only place in the course where two outputs are made to fight, and it is safe only because of the 1 kΩ. Check it is fitted before every run. If you are unsure, stop: the KIT is cheap, but the lesson is that a fault you cannot rule out is a fault you must assume.",
          "Chương trình này là nơi duy nhất trong khóa học cố ý cho hai output chống nhau, và nó an toàn chỉ nhờ có 1 kΩ. Kiểm tra điện trở đã được lắp trước mỗi lần chạy. Nếu không chắc, dừng lại: KIT không đắt, nhưng bài học là một lỗi bạn không loại trừ được thì phải coi như nó đang xảy ra.")
      ],
      meas: [
        TASK({
          title: L("A contention you can survive", "Một lần tranh chấp output an toàn"), tools: ["osc"],
          setup: L("1 kΩ jumper P0.4 – P0.5, program above. CH1 on P0.4, CH2 on P0.5, 1 V/div, Math = CH1 − CH2.", "Dây jumper 1 kΩ giữa P0.4 và P0.5, chương trình ở trên. CH1 trên P0.4, CH2 trên P0.5, 1 V/div, Math = CH1 − CH2."),
          steps: [
            L("In each phase, read both pin voltages and Math.", "Ở mỗi giai đoạn, đọc điện áp cả hai chân và Math."),
            L("Compute I = Math / 1 kΩ, then R<sub>src</sub> of the HIGH pin and R<sub>snk</sub> of the LOW pin.", "Tính I = Math / 1 kΩ, rồi R<sub>src</sub> của chân HIGH và R<sub>snk</sub> của chân LOW."),
            L("Compare with 11.2.", "So sánh với 11.2.")
          ],
          expect: L("About 4.7 mA; HIGH pin a few hundred mV below VDD, LOW pin about 0.1 V; resistances matching 11.2. Both phases give the same picture with roles swapped.", "Khoảng 4.7 mA; chân HIGH thấp hơn VDD vài trăm mV, chân LOW khoảng 0.1 V; các điện trở khớp với 11.2. Hai giai đoạn cho cùng kết quả với vai trò hoán đổi."),
          record: L("Voltages, current and resistances for both phases.", "Điện áp, dòng và điện trở cho cả hai giai đoạn.")
        }),
        TASK({
          title: L("Current budget of the course setup", "Ngân sách dòng của cấu hình khóa học"), tools: [],
          setup: L("Pin plan of 09.5 plus LED3 on.", "Kế hoạch chân của 09.5 cộng LED3 sáng."),
          steps: [L("List every pin that sources or sinks current, with its worst-case value, and sum sources and sinks.", "Liệt kê mọi chân source hoặc sink dòng, với giá trị xấu nhất của nó, rồi cộng tổng source và tổng sink.")],
          expect: L("LED3 dominates at up to 10 mA source; trace pins and marker draw only the logic analyzer and probe inputs. The totals are far below 100 mA.", "LED3 chiếm phần lớn với tối đa 10 mA source; các chân trace và chân đánh dấu chỉ cấp dòng cho input của logic analyzer và probe. Tổng thấp hơn 100 mA rất nhiều."),
          record: L("The budget table, kept with the pin plan.", "Bảng ngân sách, lưu cùng kế hoạch chân.")
        })
      ],
      fail: [
        UL([
          L("<strong>\"It survived, so it is fine.\"</strong> Overstress can weaken a pin without killing it; it fails later.", "<strong>\"Nó vẫn sống, vậy là ổn.\"</strong> Quá tải có thể làm yếu một chân mà không giết nó ngay; nó sẽ hỏng sau."),
          L("<strong>Connecting the logic analyzer to a powered external board while the KIT is off.</strong> The KIT can be back-powered through its input pins.", "<strong>Nối logic analyzer vào một board ngoài đang có nguồn trong khi KIT đang tắt.</strong> KIT có thể bị back-powering qua các chân input.")
        ])
      ],
      ts: [
        [L("LED2 glows with the KIT unplugged", "LED2 le lói khi KIT đã rút nguồn"), L("Signals still connected to MS51 pins", "Tín hiệu vẫn đang nối vào chân MS51"), L("Back-powering through a pin", "Back-powering qua một chân")],
        [L("A pin reads wrong after an experiment", "Một chân đọc sai sau một thí nghiệm"), L("09.2 signature of that pin against another pin", "Đặc trưng 09.2 của chân đó so với một chân khác"), L("Possibly damaged: stop using the pin and record it", "Có thể đã hỏng: ngừng dùng chân đó và ghi lại")]
      ],
      refl: [
        L("Which KIT pins could meet an external driver without any firmware mistake?", "Những chân nào trên KIT có thể gặp nguồn lái ngoài mà không cần firmware mắc lỗi?"),
        L("Why is a series resistor useful even on a pin that is always an input?", "Vì sao điện trở nối tiếp vẫn có ích ngay cả trên chân luôn là input?")
      ],
      exer: [
        { lvl: "b", v: L("Compute the series resistor that limits injection to 1 mA for a 10 V spike on an input.", "Tính điện trở nối tiếp giới hạn dòng injection ở 1 mA với xung 10 V trên một input.") },
        { lvl: "c", v: L("Extend the current budget with the loads planned for Ch 18–21 (pull-ups, external modules) from the pin plan.", "Mở rộng ngân sách dòng với các tải dự kiến cho Ch 18–21 (pull-up, module ngoài) theo kế hoạch chân.") }
      ]
    },

    /* ================================================================ 11.5 */
    {
      id: "l11-5", num: "11.5", h: 3,
      title: L("A GPIO module that enforces the pin rules", "Module GPIO tự áp dụng quy tắc chân"),
      kw: ["gpio module", "pin rules", "allowed modes", "refusal", "self-test", "pin-protection checklist", "pin_init", "API", "Part III review"],
      tools: ["osc", "la"], hw: ["mcu", "led3", "sw4", "clean", "c5", "c6"], ext: ["osc", "la", "rc", "wire"], per: ["gpio", "sfr"], pins: ["P1.5", "P1.2", "P0.4", "P0.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Part III produced a set of rules: write the latch first, never push-pull on P1.2, never drive P0.7, leave the ICP pins alone, put every unused pin in quasi. Rules that live only in documents get broken. This lesson moves them into code: a <code>gpio</code> module that is the only writer of the mode registers and refuses forbidden combinations, plus a self-test and the pin-protection checklist used by every later chapter.",
          "Part III đã tạo ra một bộ quy tắc: ghi latch trước, không bao giờ push-pull trên P1.2, không bao giờ lái P0.7, không đụng tới chân ICP, đặt mọi chân chưa dùng ở quasi. Quy tắc chỉ nằm trong tài liệu thì sẽ bị vi phạm. Lesson này chuyển chúng vào code: một module <code>gpio</code> là nơi duy nhất ghi register mode và từ chối các tổ hợp bị cấm, kèm một self-test và checklist bảo vệ chân dùng cho mọi chương sau.")
      ],
      objectives: [
        L("Design a small GPIO API with a rule table.", "Thiết kế một API GPIO nhỏ có bảng quy tắc."),
        L("Implement safe ordering and refusal of forbidden modes.", "Hiện thực thứ tự an toàn và việc từ chối các mode bị cấm."),
        L("Prove the module with a self-test and with measurements from this Part.", "Chứng minh module bằng self-test và bằng các phép đo của Part này."),
        L("Apply the pin-protection checklist before wiring anything.", "Áp dụng checklist bảo vệ chân trước khi đấu nối bất cứ thứ gì.")
      ],
      prereq: { req: ["l09-5", "l11-4", "l10-5"], note: [] },
      scope: [
        { d: "MAN", s: "GPIO Audit, Clean GPIOs, Hardware Constraints", p: "—", what: L("Source of the rule table.", "Nguồn của bảng quy tắc.") },
        { d: "TRM", s: "6.4 GPIO", p: "201–214", what: L("Register behaviour the module relies on.", "Hành vi register mà module dựa vào.") }
      ],
      hwNote: [P("All MS51 pins. For the self-test: LED3, SW4, the P0.4/P0.5 jumper with 1 kΩ.", "Mọi chân MS51. Cho self-test: LED3, SW4, dây jumper P0.4/P0.5 có 1 kΩ.")],
      extNote: [P("Logic analyzer on the trace port; oscilloscope for the boot glitch check.", "Logic analyzer trên cổng trace; oscilloscope để kiểm tra glitch lúc boot.")],
      theory: [
        H("The rule table", "Bảng quy tắc"),
        TBL([L("Pin", "Chân"), L("Allowed modes", "Mode được phép"), L("Rule", "Quy tắc")], [
          ["P1.2", L("quasi, input-only, open-drain", "quasi, input-only, open-drain"), "cf1"],
          ["P0.7", L("input-only", "input-only"), "cf2"],
          ["P1.6, P0.2", L("none (not touched)", "không có (không đụng tới)"), "cf3"],
          ["P2.0", L("none (nRESET)", "không có (nRESET)"), "cf9"],
          ["P1.5", L("all; push-pull is the only useful one", "tất cả; chỉ push-pull là có ích"), "cf5"],
          [L("clean pins, P0.6", "chân sạch, P0.6"), L("all", "tất cả"), "—"]
        ]),
        P("A refused call changes nothing and returns an error. In a debug build it also sends a trace message, so a forbidden configuration is visible on the logic analyzer the first time it is attempted. The table lives in code memory (<code>__code</code>), costing no RAM.", "Lời gọi bị từ chối không thay đổi gì và trả về lỗi. Ở bản build debug, nó còn gửi một thông điệp trace, nên một cấu hình bị cấm lộ ra trên logic analyzer ngay lần đầu có người thử. Bảng nằm trong bộ nhớ code (<code>__code</code>), không tốn RAM."),
        H("Pin-protection checklist", "Checklist bảo vệ chân"),
        OL([
          L("Which pin, and what is already on it (Pin Audit, manifest)?", "Chân nào, và trên đó đã có gì (Pin Audit, manifest)?"),
          L("Is the intended mode allowed by the rule table?", "Mode dự định có được bảng quy tắc cho phép không?"),
          L("What does the pin do during reset, during the 60 ms ICP window, and before <code>pin_init()</code>?", "Chân làm gì trong lúc reset, trong cửa sổ ICP 60 ms, và trước <code>pin_init()</code>?"),
          L("Any wire to another pin or board: series resistor ≥ 1 kΩ fitted?", "Có dây nào nối sang chân khác hay board khác không: đã lắp điện trở nối tiếp ≥ 1 kΩ chưa?"),
          L("Voltage within V<sub>SS</sub> − 0.3 V … VDD + 0.3 V (5.5 V only in input-only or open-drain)?", "Điện áp nằm trong V<sub>SS</sub> − 0.3 V … VDD + 0.3 V (5.5 V chỉ ở input-only hoặc open-drain)?"),
          L("Current ≤ 10 mA source, ≤ 22 mA sink, totals ≤ 100 mA?", "Dòng ≤ 10 mA source, ≤ 22 mA sink, tổng ≤ 100 mA?"),
          L("Power order: KIT on before external signals, signals off before KIT off.", "Thứ tự nguồn: bật KIT trước tín hiệu ngoài, tắt tín hiệu trước khi tắt KIT."),
          L("Wiring changed only with power off.", "Chỉ thay đổi đấu nối khi đã tắt nguồn.")
        ])
      ],
      fw: [
        CODE("c", "C · SDCC · gpio.h", GPIO_H),
        CODE("pseudo", L("gpio_mode() and the self-test", "gpio_mode() và self-test"), L(
          "TABLE allow[pin] IN __code                     // built from the rule table above\n\nFUNCTION gpio_mode(pin, mode, level)\n  IF pin not on this package          THEN RETURN -1\n  IF NOT (allow[pin] has mode)        THEN trace_msg(0x3F, [pin, mode]); RETURN -2\n  CRITICAL_BEGIN()                                // lesson 07.3: no interrupt between the writes\n  set latch(pin) = level                          // 09.5: latch first\n  write M1/M2 in the safe order                   // 09.5\n  CRITICAL_END()\n  RETURN 0\nEND\n\nPROCEDURE gpio_selftest()\n  CHECK gpio_mode(P1.2, PUSH_PULL, 1) == -2       // refused\n  CHECK gpio_mode(P0.7, QUASI, 1)     == -2\n  CHECK gpio_mode(P1.6, INPUT, 0)     == -2\n  CHECK gpio_mode(P0.4, OPEN_DRAIN, 1) == 0; CHECK pin reads 1 through the pull-up\n  CHECK gpio_mode(P0.5, OPEN_DRAIN, 0) == 0; CHECK P0.4 reads 0 (loopback, 1 kΩ)\n  restore the pin plan; trace_msg(0x3E, [result bits])\nEND",
          "TABLE allow[pin] IN __code                     // dựng từ bảng quy tắc ở trên\n\nFUNCTION gpio_mode(pin, mode, level)\n  IF pin không có trên package này    THEN RETURN -1\n  IF NOT (allow[pin] có mode)         THEN trace_msg(0x3F, [pin, mode]); RETURN -2\n  CRITICAL_BEGIN()                                // lesson 07.3: không có interrupt giữa các lệnh ghi\n  đặt latch(pin) = level                          // 09.5: latch trước\n  ghi M1/M2 theo thứ tự an toàn                   // 09.5\n  CRITICAL_END()\n  RETURN 0\nEND\n\nPROCEDURE gpio_selftest()\n  CHECK gpio_mode(P1.2, PUSH_PULL, 1) == -2       // bị từ chối\n  CHECK gpio_mode(P0.7, QUASI, 1)     == -2\n  CHECK gpio_mode(P1.6, INPUT, 0)     == -2\n  CHECK gpio_mode(P0.4, OPEN_DRAIN, 1) == 0; CHECK chân đọc ra 1 qua pull-up\n  CHECK gpio_mode(P0.5, OPEN_DRAIN, 0) == 0; CHECK P0.4 đọc ra 0 (loopback, 1 kΩ)\n  khôi phục kế hoạch chân; trace_msg(0x3E, [các bit kết quả])\nEND")),
        P("The loopback checks need the P0.4–P0.5 jumper and a pull-up on P0.4; on a bare KIT the self-test skips them and says so in its result byte. From now on <code>gpio_selftest()</code> is an optional step in the boot sequence, after <code>boot_selftest()</code> of 07.3.", "Các phép kiểm tra loopback cần dây jumper P0.4–P0.5 và pull-up trên P0.4; trên KIT không đấu thêm gì, self-test bỏ qua chúng và ghi rõ trong byte kết quả. Từ giờ <code>gpio_selftest()</code> là một bước tùy chọn trong trình tự boot, sau <code>boot_selftest()</code> của 07.3.")
      ],
      elec: [
        P("The module cannot protect against wiring: a push-pull pin wired straight to another output is still a short, whatever the table says. The checklist covers what software cannot see. Together they cover the three killers of 11.4.", "Module không bảo vệ được trước lỗi đấu nối: một chân push-pull nối thẳng vào một output khác vẫn là chập mạch, bất kể bảng ghi gì. Checklist bao quát những gì phần mềm không thấy được. Cả hai cùng nhau xử lý ba nguyên nhân gây hỏng của 11.4.")
      ],
      meas: [
        TASK({
          title: L("Self-test on the logic analyzer", "Self-test trên logic analyzer"), tools: ["la"],
          setup: L("Jumper P0.4–P0.5 with 1 kΩ, 10 kΩ from P0.4 to VDD1. Boot sequence with <code>gpio_selftest()</code>.", "Dây jumper P0.4–P0.5 có 1 kΩ, 10 kΩ từ P0.4 lên VDD1. Trình tự boot có <code>gpio_selftest()</code>."),
          steps: [
            L("Decode the trace: three refusal messages (0x3F) and one result byte (0x3E).", "Giải mã trace: ba thông điệp từ chối (0x3F) và một byte kết quả (0x3E)."),
            L("Remove the jumper and run again.", "Tháo dây jumper và chạy lại.")
          ],
          expect: L("With jumper: all checks pass. Without: the loopback checks are reported as skipped or failed, the refusals are unchanged.", "Có jumper: mọi phép kiểm tra đều đạt. Không có jumper: các phép kiểm tra loopback được báo là bỏ qua hoặc không đạt, các lần từ chối giữ nguyên."),
          record: L("Both trace decodes.", "Cả hai bản giải mã trace.")
        }),
        TASK({
          title: L("Part III regression", "Kiểm thử hồi quy Part III"), tools: ["osc", "la"],
          setup: L("Rebuild the programs of 09.5 Task 1, 10.4 Task 1 and 11.1 Task 1 on top of the module.", "Build lại các chương trình của 09.5 Bài đo 1, 10.4 Bài đo 1 và 11.1 Bài đo 1 dựa trên module."),
          steps: [L("Repeat each measurement and compare with your earlier record.", "Lặp lại từng phép đo và so sánh với bản ghi trước đó.")],
          expect: L("No glitch at the mode change, all debounce tests pass, the same LED3 current.", "Không có glitch khi đổi mode, mọi phép thử debounce đều đạt, dòng LED3 như cũ."),
          record: L("Pass/fail per measurement; any difference investigated.", "Đạt/không đạt cho từng phép đo; mọi khác biệt đều được điều tra.")
        })
      ],
      fail: [
        UL([
          L("<strong>Writing PxM1 directly \"just this once\".</strong> The module only protects code that goes through it; search the code for <code>P0M1</code>, <code>P1M1</code> outside <code>gpio.c</code>.", "<strong>Ghi thẳng PxM1 \"chỉ lần này thôi\".</strong> Module chỉ bảo vệ code đi qua nó; hãy tìm <code>P0M1</code>, <code>P1M1</code> trong code bên ngoài <code>gpio.c</code>."),
          L("<strong>Refusing silently.</strong> A refusal nobody sees is a bug nobody fixes.", "<strong>Từ chối trong im lặng.</strong> Lời từ chối không ai thấy là bug không ai sửa.")
        ])
      ],
      ts: [
        [L("A mode change has no effect", "Đổi mode không có tác dụng"), L("Return value and 0x3F trace messages", "Giá trị trả về và thông điệp trace 0x3F"), L("Call refused by the rule table", "Lời gọi bị bảng quy tắc từ chối")],
        [L("Self-test fails only on one KIT", "Self-test chỉ hỏng trên một KIT"), L("09.2 signature of the failing pin", "Đặc trưng 09.2 của chân bị lỗi"), L("Wiring, or a damaged pin (11.4)", "Đấu nối, hoặc một chân đã hỏng (11.4)")]
      ],
      refl: [
        L("Which rule of Part III would you most likely have broken without the module?", "Quy tắc nào của Part III bạn dễ vi phạm nhất nếu không có module?"),
        L("Part III recorded twelve document inconsistencies (M15–M26). Which did your measurements settle, and which remain open?", "Part III đã ghi nhận mười hai mâu thuẫn tài liệu (M15–M26). Phép đo của bạn đã chốt được những cái nào, và cái nào vẫn còn mở?")
      ],
      exer: [
        { lvl: "b", v: L("Write the allowed-mode table as a C array and check it against the manifest line by line.", "Viết bảng mode được phép dưới dạng mảng C và đối chiếu từng dòng với manifest.") },
        { lvl: "c", v: L("Add <code>gpio_owner(pin, module_id)</code> so that two modules cannot configure the same pin.", "Thêm <code>gpio_owner(pin, module_id)</code> để hai module không thể cùng cấu hình một chân.") },
        { lvl: "x", v: L("Measure the code size and execution time of <code>gpio_mode()</code> and decide whether the checks should stay in a release build.", "Đo kích thước code và thời gian thực thi của <code>gpio_mode()</code> và quyết định xem các phép kiểm tra có nên giữ lại trong bản build release không.") }
      ]
    }
  ]);
})(window.LK);
