/*
 * Chapter 08: Reset sources & CONFIG bytes (7.5 h)
 * Facts: TRM Rev 1.05 §6.2.3 Reset System (p175–183), §6.1.4 Config Bytes
 * (p24–28), BODCON0 p82, Table 6.1-2 note 3 p44; DS Rev 1.03 §8.2.3.3
 * nRESET Input Characteristics p39. CH551.RST drive type unknown: gap g22.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  K.add("ch08", [
    /* ================================================================ 08.1 */
    {
      id: "l08-1", num: "08.1", h: 2.5,
      title: L("Reset sources and the flags they leave", "Các nguồn reset và cờ chúng để lại"),
      kw: ["reset", "POR", "nRESET", "software reset", "WDT reset", "brown-out reset", "LVR", "hard fault", "POF", "RSTPINF", "SWRF", "HardF", "BORF", "WDTRF", "reset cause"],
      tools: ["la"], hw: ["mcu", "sw3", "c6", "usb"], ext: ["la"], per: ["rst"], pins: ["P2.0", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("Every reset starts the program at 0000H, but not every reset means the same thing. A power-up is normal; a watchdog or brown-out reset means something went wrong. The MS51 leaves a flag for each cause. This lesson maps the flags, builds a boot report that sends them through the trace port, and triggers four of the five reset sources on the bench.",
          "Mọi reset đều bắt đầu chương trình ở 0000H, nhưng không phải reset nào cũng mang cùng ý nghĩa. Cấp nguồn là bình thường; reset do watchdog hay brown-out nghĩa là có chuyện không ổn. MS51 để lại một cờ cho mỗi nguyên nhân. Lesson này lập bản đồ các cờ, xây dựng boot report gửi chúng qua cổng trace, và kích hoạt bốn trong năm nguồn reset ngay trên bàn đo.")
      ],
      objectives: [
        L("List the reset sources and the flag each one sets.", "Liệt kê các nguồn reset và cờ mỗi nguồn đặt."),
        L("Explain which flags survive which resets.", "Giải thích cờ nào được giữ qua loại reset nào."),
        L("Read, report and clear the flags at boot.", "Đọc, báo cáo và xóa các cờ lúc khởi động."),
        L("Trigger power-on, external, software and hard-fault resets and identify each from the report.", "Kích hoạt reset power-on, external, software và hard fault và nhận diện từng loại từ báo cáo.")
      ],
      prereq: { req: ["l07-3", "l05-2"], note: [] },
      scope: [
        { d: "TRM", s: "6.2.3 Reset System, Figure 6.2-2", p: "175–176", what: L("Five reset ways; POF set by power-on; RAM undetermined after power-on.", "Năm cách reset; POF đặt bởi power-on; RAM không xác định sau khi cấp nguồn.") },
        { d: "TRM", s: "PCON, Brown-Out Detect and Reset", p: "177", what: L("POF = PCON.4 (87H); BORF behaviour.", "POF = PCON.4 (87H); hành vi của BORF.") },
        { d: "TRM", s: "BODCON0", p: "178", what: L("BORF = BODCON0.1, TA protected.", "BORF = BODCON0.1, có TA.") },
        { d: "TRM", s: "External Reset and Hard Fault Reset, AUXR1", p: "178–179", what: L("RSTPINF, HardF; AUXR1 reset values per source.", "RSTPINF, HardF; reset value của AUXR1 theo từng nguồn.") },
        { d: "TRM", s: "Watchdog Timer Reset, WDCON; Software Reset, CHPCON", p: "179–181", what: L("WDTRF = WDCON.3 (TA); SWRST = CHPCON.7 (TA); SWRF = AUXR1.7.", "WDTRF = WDCON.3 (TA); SWRST = CHPCON.7 (TA); SWRF = AUXR1.7.") }
      ],
      hwNote: [P("SW3 on P2.0 (nRESET); USB connector J1 for power cycling; trace port on header C6.", "SW3 trên P2.0 (nRESET); cổng USB J1 để tắt/bật nguồn; cổng trace trên header C6.")],
      extNote: [],
      theory: [
        H("Sources and flags", "Nguồn reset và cờ"),
        TBL([L("Source", "Nguồn"), L("Flag", "Cờ"), L("Register", "Register"), L("Kept by other resets?", "Giữ qua reset khác?"), L("On this bench", "Trên bàn đo này")], [
          [L("Power-on (POR)", "Power-on (POR)"), "POF", "PCON.4 (87H)", L("yes, until software clears it", "có, tới khi phần mềm xóa"), L("unplug / replug USB", "rút / cắm lại USB")],
          [L("nRESET pin low", "Chân nRESET ở mức thấp"), "RSTPINF", "AUXR1.6 (A2H)", L("yes, except POR", "có, trừ POR"), "SW3"],
          [L("Software (SWRST)", "Software (SWRST)"), "SWRF", "AUXR1.7", L("yes, except POR", "có, trừ POR"), L("lesson 07.2", "lesson 07.2")],
          [L("Hard fault (fetch beyond flash)", "Hard fault (fetch vượt flash)"), "HardF", "AUXR1.5", L("yes, except POR and nRESET", "có, trừ POR và nRESET"), L("exercise x", "bài tập x")],
          [L("Brown-out (BOD)", "Brown-out (BOD)"), "BORF", L("BODCON0.1 (A3H, TA)", "BODCON0.1 (A3H, TA)"), L("yes, except POR", "có, trừ POR"), L("analysis only: no adjustable supply", "chỉ phân tích: không có nguồn điều chỉnh được")],
          [L("Watchdog (WDT)", "Watchdog (WDT)"), "WDTRF", L("WDCON.3 (AAH, TA)", "WDCON.3 (AAH, TA)"), L("yes, except POR", "có, trừ POR"), "Ch 22"],
          [L("Low-voltage reset (LVR)", "Low-voltage reset (LVR)"), L("— (no flag named in §6.2.3)", "— (§6.2.3 không nêu cờ)"), "—", "—", L("analysis only", "chỉ phân tích")]
        ]),
        P("The AUXR1 reset value tells the story in one byte (TRM p179): POR gives 0000_0000b, a software reset 1U00_0000b, an nRESET reset U100_0000b, any other reset UUU0_0000b (U = unchanged). So flags accumulate: if software never clears them, an old cause remains visible after a new one.",
          "Reset value của AUXR1 kể lại câu chuyện chỉ trong một byte (TRM p179): POR cho 0000_0000b, software reset 1U00_0000b, reset qua nRESET U100_0000b, mọi reset khác UUU0_0000b (U = giữ nguyên). Vì vậy các cờ tích lũy: nếu phần mềm không bao giờ xóa, nguyên nhân cũ vẫn còn thấy được sau một nguyên nhân mới."),
        NOTE("warn", L("Document inconsistency", "Mâu thuẫn trong tài liệu"), L("The reset-system text calls these bits RSTPINF (AUXR0.6), HardF (AUXR0.5) and SWRF (AUXR0.7); the register itself is AUXR1 at A2H (p179, p181). The course uses AUXR1.", "Phần văn bản về reset system gọi các bit này là RSTPINF (AUXR0.6), HardF (AUXR0.5) và SWRF (AUXR0.7); còn register thực tế là AUXR1 ở A2H (p179, p181). Khóa học dùng AUXR1.")),
        H("Read, report, clear", "Đọc, báo cáo, xóa"),
        P("Read every flag as early as possible, report it, then clear it, so that the next boot reports only the next cause. Clearing BORF and WDTRF needs Timed Access (Ch 07); POF and the AUXR1 flags do not.",
          "Đọc mọi cờ càng sớm càng tốt, báo cáo, rồi xóa, để lần khởi động sau chỉ báo nguyên nhân tiếp theo. Xóa BORF và WDTRF cần Timed Access (Ch 07); POF và các cờ trong AUXR1 thì không.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE boot_report()                      // first thing in main()\n  pcon = PCON; aux = AUXR1; bod = BODCON0; wdc = WDCON\n  cause = NONE\n  IF pcon.POF      THEN cause = POWER_ON\n  ELSE IF aux.SWRF  THEN cause = SOFTWARE\n  ELSE IF aux.RSTPINF THEN cause = PIN\n  ELSE IF aux.HardF THEN cause = HARD_FAULT\n  ELSE IF bod.BORF  THEN cause = BROWN_OUT\n  ELSE IF wdc.WDTRF THEN cause = WATCHDOG\n  trace_msg(0x08, [cause, pcon, aux, bod, wdc])\n  PCON.POF = 0; AUXR1 &= ~(SWRF | RSTPINF | HardF)\n  TA_AND(BODCON0, ~BORF); TA_AND(WDCON, ~WDTRF)\nEND",
          "PROCEDURE boot_report()                      // việc đầu tiên trong main()\n  pcon = PCON; aux = AUXR1; bod = BODCON0; wdc = WDCON\n  cause = NONE\n  IF pcon.POF      THEN cause = POWER_ON\n  ELSE IF aux.SWRF  THEN cause = SOFTWARE\n  ELSE IF aux.RSTPINF THEN cause = PIN\n  ELSE IF aux.HardF THEN cause = HARD_FAULT\n  ELSE IF bod.BORF  THEN cause = BROWN_OUT\n  ELSE IF wdc.WDTRF THEN cause = WATCHDOG\n  trace_msg(0x08, [cause, pcon, aux, bod, wdc])\n  PCON.POF = 0; AUXR1 &= ~(SWRF | RSTPINF | HardF)\n  TA_AND(BODCON0, ~BORF); TA_AND(WDCON, ~WDTRF)\nEND")),
        P("The priority order is a course choice: after clearing, only one flag should be set at a time, and the raw bytes are traced anyway, so no information is lost. Raw bytes are the evidence; <code>cause</code> is a convenience.", "Thứ tự ưu tiên là lựa chọn của khóa học: sau khi xóa, mỗi lần chỉ nên có một cờ được đặt, và các byte thô vẫn được trace nên không mất thông tin. Byte thô là bằng chứng; <code>cause</code> chỉ để tiện."),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0x87) PCON;     /* all pages, POR 0001_0000b      */\n__sfr __at (0xA2) AUXR1;    /* all pages                      */\n__sfr __at (0xA3) BODCON0;  /* all pages, TA                  */\n__sfr __at (0xAA) WDCON;    /* all pages, TA                  */\n\n#define POF      0x10\n#define SWRF     0x80\n#define RSTPINF  0x40\n#define HARDF    0x20\n#define BORF     0x02\n#define WDTRF    0x08",
          "__sfr __at (0x87) PCON;     /* mọi page, POR 0001_0000b       */\n__sfr __at (0xA2) AUXR1;    /* mọi page                       */\n__sfr __at (0xA3) BODCON0;  /* mọi page, TA                   */\n__sfr __at (0xAA) WDCON;    /* mọi page, TA                   */\n\n#define POF      0x10\n#define SWRF     0x80\n#define RSTPINF  0x40\n#define HARDF    0x20\n#define BORF     0x02\n#define WDTRF    0x08"))
      ],
      elec: [],
      meas: [
        TASK({
          title: L("Identify four resets", "Nhận diện bốn loại reset"), tools: ["la"],
          setup: L("<code>boot_report()</code> first in <code>main()</code>, then the LED3 blink; trace port and logic analyzer connected; trigger on the falling edge of P0.0.", "<code>boot_report()</code> đầu tiên trong <code>main()</code>, rồi nhấp nháy LED3; đã nối cổng trace và logic analyzer; trigger cạnh xuống P0.0."),
          steps: [
            L("Unplug and replug the USB cable (power-on). Record the report.", "Rút rồi cắm lại cáp USB (power-on). Ghi lại báo cáo."),
            L("Press SW3. Record.", "Nhấn SW3. Ghi lại."),
            L("Add a call to <code>sw_reset_ok()</code> (07.2) after 2 s, behind a flag in XDATA so that it fires only once. Record. (Declare the flag at a fixed address, for example <code>__xdata __at (0x03F0) uint8_t once;</code>: check in the <code>.map</code> file that it lies outside the area the startup code clears, and see the note below.)", "Thêm lời gọi <code>sw_reset_ok()</code> (07.2) sau 2 s, kèm một cờ trong XDATA để chỉ chạy một lần. Ghi lại. (Khai báo cờ ở địa chỉ cố định, ví dụ <code>__xdata __at (0x03F0) uint8_t once;</code>: kiểm tra trong file <code>.map</code> rằng nó nằm ngoài vùng startup code xóa, và xem ghi chú bên dưới.)"),
            L("Program the chip again with the ICP programmer and record the first report after programming.", "Nạp lại chip bằng mạch nạp ICP và ghi báo cáo đầu tiên sau khi nạp.")
          ],
          expect: L("Power-on: POF = 1, AUXR1 = 00H. SW3: RSTPINF = 1. Software: SWRF = 1. After programming: no published expectation; it depends on how the programmer releases the chip (gap <a href=\"#/analysis/gaps/g18\">g18</a>), most likely a pin reset.", "Power-on: POF = 1, AUXR1 = 00H. SW3: RSTPINF = 1. Software: SWRF = 1. Sau khi nạp: không có kết quả công bố; phụ thuộc cách mạch nạp nhả chip (gap <a href=\"#/analysis/gaps/g18\">g18</a>), nhiều khả năng là reset qua chân."),
          record: L("The raw bytes of each report.", "Các byte thô của mỗi báo cáo.")
        })
      ],
      fail: [
        NOTE("", L("Keeping data across a warm reset", "Giữ dữ liệu qua warm reset"), L("The SDCC startup code clears or initialises the variables it manages after every reset (lesson 03.2). A value that must survive a warm reset needs a fixed address outside those areas, and is undetermined after power-on (TRM p176): validate it, for example with a magic byte, and trust it only when POF = 0.", "Startup code của SDCC xóa hoặc khởi tạo các biến nó quản lý sau mỗi lần reset (lesson 03.2). Giá trị cần giữ qua warm reset phải nằm ở địa chỉ cố định ngoài các vùng đó, và không xác định sau khi cấp nguồn (TRM p176): kiểm tra tính hợp lệ, ví dụ bằng một byte magic, và chỉ tin khi POF = 0.")),
        UL([
          L("<strong>Flags never cleared.</strong> After one SW3 press, every later reset also looks like a pin reset.", "<strong>Không bao giờ xóa cờ.</strong> Sau một lần nhấn SW3, mọi reset sau đó đều trông như reset qua chân."),
          L("<strong>Report read too late.</strong> Code that runs before the report (a long init, a clock switch) can itself fail and reset, hiding the original cause.", "<strong>Đọc báo cáo quá muộn.</strong> Code chạy trước báo cáo (một khởi tạo dài, một lần chuyển clock) có thể tự lỗi và reset, che mất nguyên nhân ban đầu."),
          L("<strong>Using RAM content to detect a warm reset.</strong> RAM is undetermined after power-on (TRM p176); use POF.", "<strong>Dùng nội dung RAM để phát hiện warm reset.</strong> RAM không xác định sau khi cấp nguồn (TRM p176); hãy dùng POF.")
        ])
      ],
      ts: [
        [L("Every report says \"pin\"", "Mọi báo cáo đều ghi \"pin\""), L("Clearing code; AUXR1 after clearing", "Code xóa cờ; AUXR1 sau khi xóa"), L("Flag not cleared", "Chưa xóa cờ")],
        [L("BORF / WDTRF never clear", "BORF / WDTRF không bao giờ được xóa"), L("TA sequence in the listing", "Trình tự TA trong listing"), L("Clear discarded: missed TA window", "Lệnh xóa bị bỏ: lỡ cửa sổ TA")],
        [L("Report missing after power-on", "Không có báo cáo sau khi cấp nguồn"), L("Logic analyzer trigger, capture started before power", "Trigger logic analyzer, đã bắt đầu capture trước khi cấp nguồn chưa"), L("Capture timing", "Thời điểm capture")]
      ],
      refl: [
        L("In a field product without a trace port, where would you keep the last reset cause?", "Trong sản phẩm thực tế không có cổng trace, bạn sẽ lưu nguyên nhân reset gần nhất ở đâu?"),
        L("Why does the TRM recommend clearing POF in software?", "Vì sao TRM khuyên xóa POF bằng phần mềm?")
      ],
      exer: [
        { lvl: "b", v: L("Decode by hand: PCON = 10H, AUXR1 = 40H. What happened?", "Giải mã bằng tay: PCON = 10H, AUXR1 = 40H. Chuyện gì đã xảy ra?") },
        { lvl: "c", v: L("Count resets of each type in XDATA across warm resets and report the counters; explain why the counters are lost on power-on.", "Đếm số reset mỗi loại trong XDATA qua các lần warm reset và báo các bộ đếm; giải thích vì sao bộ đếm mất khi cấp nguồn.") },
        { lvl: "x", v: L("Cause a hard fault: call a function pointer set to 4000H (beyond the 16 KB APROM). Confirm HardF in the report. Explain why EHFI (EIE1.4) must be 0 for a reset to happen.", "Gây hard fault: gọi một con trỏ hàm đặt bằng 4000H (vượt APROM 16 KB). Xác nhận HardF trong báo cáo. Giải thích vì sao EHFI (EIE1.4) phải bằng 0 thì mới có reset.") }
      ]
    },

    /* ================================================================ 08.2 */
    {
      id: "l08-2", num: "08.2", h: 2.5,
      title: L("nRESET as a circuit: SW3, the RC and the CH551", "nRESET như một mạch điện: SW3, mạch RC và CH551"),
      kw: ["nRESET", "Schmitt trigger", "VILR", "VIHR", "RRST", "RC", "R5", "C8", "SW3", "CH551.RST", "contention", "power-on timing", "ICP pins after reset"],
      tools: ["osc", "la"], hw: ["sw3", "c29", "c5", "ch551", "icp"], ext: ["osc", "la"], per: ["rst"], pins: ["P2.0", "P1.6"],
      overview: [
        P("P2.0 is the reset input of the MS51 and three things drive it on the KIT: R5 10K with C8 1 µF, the SW3 button, and the CH551 RST output through the C29 RST jumper. This lesson measures the reset waveform, checks it against the Schmitt thresholds, finds out how the CH551 drives the line, and looks at what other pins do right after reset.",
          "P2.0 là input reset của MS51 và trên KIT có ba thứ lái nó: R5 10K với C8 1 µF, nút SW3, và output RST của CH551 qua jumper RST trên C29. Lesson này đo dạng sóng reset, đối chiếu với các ngưỡng Schmitt, tìm hiểu CH551 lái đường này thế nào, và xem các chân khác làm gì ngay sau reset.")
      ],
      objectives: [
        L("Measure the nRESET release waveform and the time to V<sub>IHR</sub>.", "Đo dạng sóng nhả nRESET và thời gian tới V<sub>IHR</sub>."),
        L("Explain the minimum reset pulse and the input response time.", "Giải thích độ rộng xung reset tối thiểu và thời gian đáp ứng input."),
        L("Determine safely whether SW3 and CH551.RST can fight.", "Xác định an toàn xem SW3 và CH551.RST có xung đột không."),
        L("Observe the ICP pins' behaviour after reset.", "Quan sát hành vi của chân ICP sau reset.")
      ],
      prereq: { req: ["l08-1", "l04-3"], note: [P("Uses the RC measurement of lesson 03.4.", "Dùng phép đo RC của lesson 03.4.")] },
      scope: [
        { d: "DS", s: "8.2.3.3 nRESET Input Characteristics", p: "39", what: L("V<sub>ILR</sub> ≤ 0.3 × VDD, V<sub>IHR</sub> ≥ 0.7 × VDD; R<sub>RST</sub> 45 … 60 kΩ at 5.5 V; t<sub>FR</sub> 1.5 µs typ.", "V<sub>ILR</sub> ≤ 0.3 × VDD, V<sub>IHR</sub> ≥ 0.7 × VDD; R<sub>RST</sub> 45 … 60 kΩ ở 5.5 V; t<sub>FR</sub> 1.5 µs điển hình.") },
        { d: "TRM", s: "External Reset", p: "178", what: L("Hold nRESET low for at least 24 FSYS cycles; synchronous; execution from 0000H after release.", "Giữ nRESET thấp ít nhất 24 chu kỳ FSYS; đồng bộ; chạy từ 0000H sau khi nhả.") },
        { d: "TRM", s: "Figure 6.2-2 Power on and Reset timing", p: "175", what: L("Thresholds V<sub>POR</sub>, V<sub>LVR</sub>, V<sub>BOD</sub>; CONFIG load before execution.", "Các ngưỡng V<sub>POR</sub>, V<sub>LVR</sub>, V<sub>BOD</sub>; nạp CONFIG trước khi thực thi.") },
        { d: "TRM", s: "Table 6.1-2 note 3", p: "44", what: L("After reset, OCDDA/OCDCK stay quasi with pull-up for 600 LIRC clocks; P2.0 reads 0 while RPD = 1.", "Sau reset, OCDDA/OCDCK giữ quasi có pull-up trong 600 chu kỳ LIRC; P2.0 đọc ra 0 khi RPD = 1.") }
      ],
      hwNote: [
        P("P2.0 on header C5, R5 10K, C8 1 µF, SW3; CH551.RST via the C29 RST jumper; P1.6 (ICPDA) on C5 via the C29 ICPDA jumper.", "P2.0 trên header C5, R5 10K, C8 1 µF, SW3; CH551.RST qua jumper RST trên C29; P1.6 (ICPDA) trên C5 qua jumper ICPDA trên C29."),
        NOTE("warn", L("Unknown driver ⚠ (gap g22)", "Driver chưa biết ⚠ (gap g22)"), L("No source states whether CH551.RST is push-pull, open-drain, or high impedance when idle. If it drives HIGH push-pull, pressing SW3 with the RST jumper fitted shorts that output to GND. Task 2 finds out with short presses and the jumper removed first.", "Không nguồn nào ghi CH551.RST là push-pull, open-drain hay trở kháng cao khi nghỉ. Nếu nó lái HIGH kiểu push-pull, nhấn SW3 khi đang cắm jumper RST sẽ chập output đó xuống GND. Bài đo 2 tìm hiểu bằng những lần nhấn ngắn và tháo jumper trước."))
      ],
      extNote: [],
      theory: [
        H("Release timing", "Timing lúc nhả reset"),
        CODE("text", L("Release from SW3", "Nhả SW3"), "R  = R5 ∥ R_RST  = 10 kΩ ∥ (45 … 60 kΩ)  ≈ 8.2 … 8.6 kΩ\nτ  = R × C8      ≈ 8.2 … 8.6 ms\nV_IHR = 0.7 × VDD  →  t = τ × ln(1 / 0.3) ≈ 1.2 τ  ≈ 10 ms\nV_ILR = 0.3 × VDD  →  t ≈ 0.36 τ ≈ 3 ms   (start of the hysteresis band)"),
        P("Lesson 03.4 used R5 alone (≈ 12 ms); the internal pull-up in parallel makes it slightly faster. The Schmitt input makes the slow edge safe: the chip leaves reset once, at V<sub>IHR</sub>, not many times while the voltage creeps through the middle.",
          "Lesson 03.4 chỉ dùng R5 (≈ 12 ms); pull-up nội song song làm nó nhanh hơn một chút. Input Schmitt làm cạnh chậm trở nên an toàn: chip thoát reset một lần duy nhất, ở V<sub>IHR</sub>, chứ không phải nhiều lần trong lúc điện áp bò qua vùng giữa."),
        H("How short can a reset be?", "Reset ngắn nhất là bao nhiêu?"),
        P("The pin must stay low for at least 24 FSYS cycles (TRM p178): 1.5 µs at 16 MHz, 1 µs at 24 MHz, 2.4 ms at 10 kHz LIRC. The input itself needs t<sub>FR</sub> ≈ 1.5 µs (DS p39). A button press is far longer; a glitch from a noisy cable may not be.",
          "Chân phải ở mức thấp ít nhất 24 chu kỳ FSYS (TRM p178): 1.5 µs ở 16 MHz, 1 µs ở 24 MHz, 2.4 ms ở LIRC 10 kHz. Bản thân input cần t<sub>FR</sub> ≈ 1.5 µs (DS p39). Một lần nhấn nút dài hơn nhiều; một xung nhiễu từ cáp ồn thì có thể không."),
        H("Pins right after reset", "Các chân ngay sau reset"),
        P("All I/O pins are input-only after reset, with one exception: the OCD pins (P1.6 OCDDA, P0.2 OCDCK) stay quasi-bidirectional with pull-up for 600 LIRC clocks before becoming inputs (TRM Table 6.1-2 note 3, p44). At 10 kHz that is about 60 ms, or 54 … 67 ms with ±10% LIRC. During this time anything connected to P1.6 or P0.2 sees a weak HIGH.",
          "Mọi chân I/O đều ở input-only sau reset, với một ngoại lệ: các chân OCD (P1.6 OCDDA, P0.2 OCDCK) giữ quasi-bidirectional có pull-up trong 600 chu kỳ LIRC trước khi thành input (TRM Table 6.1-2 note 3, p44). Ở 10 kHz là khoảng 60 ms, hay 54 … 67 ms với LIRC ±10%. Trong thời gian này, mọi thứ nối vào P1.6 hay P0.2 thấy một mức HIGH yếu.")
      ],
      fw: [
        P("Only the marker is needed: set P0.0 HIGH as the first statement of <code>main()</code> to time reset release against the first instruction of the program.", "Chỉ cần chân đánh dấu: đặt P0.0 lên HIGH ngay câu lệnh đầu tiên của <code>main()</code> để đo thời gian từ lúc nhả reset tới lệnh đầu tiên của chương trình.")
      ],
      elec: [
        P("Pressing SW3 discharges C8 (1 µF) through the switch contact in a fraction of a µs. If the RST jumper is fitted and the CH551 drives HIGH, the CH551 output current flows into the closed switch for as long as you press. That is why the first measurement in Task 2 is done with the jumper removed and every press with the jumper fitted is short.",
          "Nhấn SW3 sẽ xả C8 (1 µF) qua tiếp điểm công tắc trong chưa tới một µs. Nếu đang cắm jumper RST và CH551 lái HIGH, dòng output của CH551 chảy vào công tắc đang đóng suốt thời gian bạn nhấn. Vì vậy phép đo đầu tiên trong Bài đo 2 làm khi đã tháo jumper, và mỗi lần nhấn khi đang cắm jumper đều phải ngắn.")
      ],
      meas: [
        TASK({
          title: L("Release waveform and first instruction", "Dạng sóng nhả reset và lệnh đầu tiên"), tools: ["osc"],
          setup: L("Scope CH1 on P2.0 (C5), CH2 on P0.0 (C6), both grounds on GND. DC, 1 V/div, 2 ms/div, Single trigger on CH1 rising at 0.5 × VDD.", "Oscilloscope CH1 trên P2.0 (C5), CH2 trên P0.0 (C6), cả hai mass ở GND. DC, 1 V/div, 2 ms/div, trigger Single trên cạnh lên CH1 ở 0.5 × VDD."),
          steps: [
            L("Press and release SW3.", "Nhấn rồi nhả SW3."),
            L("Measure the time from release to 0.7 × VDD on CH1, and from 0.7 × VDD to the CH2 rising edge.", "Đo thời gian từ lúc nhả tới 0.7 × VDD trên CH1, và từ 0.7 × VDD tới cạnh lên CH2."),
            L("Repeat five times.", "Lặp lại năm lần.")
          ],
          expect: L("About 10 ms to 0.7 × VDD; the marker follows after the startup code (lesson 04.5). The exact release point lies somewhere between V<sub>ILR</sub> and V<sub>IHR</sub>: only V<sub>IHR</sub> is guaranteed.", "Khoảng 10 ms tới 0.7 × VDD; chân đánh dấu lên sau thời gian chạy startup code (lesson 04.5). Điểm nhả chính xác nằm đâu đó giữa V<sub>ILR</sub> và V<sub>IHR</sub>: chỉ V<sub>IHR</sub> là được đảm bảo."),
          record: L("Both times, five repeats, VDD.", "Cả hai khoảng thời gian, năm lần lặp, VDD.")
        }),
        TASK({
          title: L("How does CH551.RST drive the line?", "CH551.RST lái đường reset thế nào?"), tools: ["osc"],
          setup: L("Scope CH1 on P2.0. Start with the C29 RST jumper removed.", "Oscilloscope CH1 trên P2.0. Bắt đầu khi đã tháo jumper RST trên C29."),
          steps: [
            L("Jumper removed: read the idle level of P2.0 (R5 pull-up only).", "Đã tháo jumper: đọc mức nghỉ của P2.0 (chỉ có pull-up R5)."),
            L("Measure the CH551 side of the RST jumper pair with the jumper still removed: idle level, and its level while programming (ground on GND).", "Đo phía CH551 của cặp jumper RST khi vẫn tháo jumper: mức nghỉ, và mức trong lúc nạp (mass ở GND)."),
            L("Fit the jumper. Press SW3 for less than one second and read the LOW level on P2.0.", "Cắm jumper. Nhấn SW3 dưới một giây và đọc mức LOW trên P2.0.")
          ],
          expect: L("If the CH551 side is high impedance or open-drain when idle, the LOW level with SW3 is close to 0 V and there is no conflict. A LOW level clearly above 0 V, or a CH551-side idle level that stays at VDD under load, means it drives push-pull: then do not press SW3 with the RST jumper fitted and report it to close gap g22.", "Nếu phía CH551 ở trở kháng cao hoặc open-drain khi nghỉ, mức LOW khi nhấn SW3 gần 0 V và không có xung đột. Mức LOW cao hẳn trên 0 V, hoặc mức nghỉ phía CH551 vẫn giữ ở VDD khi có tải, nghĩa là nó lái push-pull: khi đó đừng nhấn SW3 khi đang cắm jumper RST và báo lại để đóng gap g22."),
          record: L("Idle levels, the LOW level with SW3, and the conclusion.", "Các mức nghỉ, mức LOW khi nhấn SW3, và kết luận.")
        }),
        TASK({
          title: L("ICP pins after reset", "Chân ICP sau reset"), tools: ["la"],
          setup: L("Remove the C29 ICPDA jumper so that only the MS51 drives P1.6. Logic analyzer CH0 on P2.0, CH1 on P1.6 (MS51 side), 1 MS/s, trigger on CH0 rising.", "Tháo jumper ICPDA trên C29 để chỉ MS51 lái P1.6. Logic analyzer CH0 trên P2.0, CH1 trên P1.6 (phía MS51), 1 MS/s, trigger cạnh lên CH0."),
          steps: [
            L("Press and release SW3; capture 200 ms.", "Nhấn rồi nhả SW3; capture 200 ms."),
            L("Measure how long P1.6 stays HIGH after reset release, then refit the jumper.", "Đo P1.6 giữ HIGH bao lâu sau khi nhả reset, rồi cắm lại jumper.")
          ],
          expect: L("P1.6 HIGH (weak pull-up) for about 60 ms, then floating: the analyzer may show anything afterwards. The duration scales with your measured LIRC frequency (lesson 06.2).", "P1.6 HIGH (pull-up yếu) khoảng 60 ms, sau đó thả nổi: logic analyzer có thể hiện bất kỳ giá trị nào sau đó. Thời gian tỉ lệ với tần số LIRC bạn đã đo (lesson 06.2)."),
          record: L("HIGH duration; LIRC frequency from 06.2; computed 600 / f<sub>LIRC</sub>.", "Thời gian HIGH; tần số LIRC từ 06.2; giá trị tính 600 / f<sub>LIRC</sub>.")
        })
      ],
      fail: [
        UL([
          L("<strong>A larger reset capacitor \"for safety\".</strong> Slower release, longer boot, and a slower recovery path for the programmer.", "<strong>Tụ reset lớn hơn \"cho an toàn\".</strong> Nhả chậm hơn, khởi động lâu hơn, và đường khôi phục của mạch nạp chậm hơn."),
          L("<strong>A device on P1.6/P0.2 that must stay LOW at boot.</strong> It is driven HIGH for about 60 ms after every reset.", "<strong>Thiết bị trên P1.6/P0.2 phải giữ LOW lúc khởi động.</strong> Nó bị kéo HIGH khoảng 60 ms sau mỗi lần reset."),
          L("<strong>Reading P2.0 as an input.</strong> It reads 0 while RPD = 1 (TRM note 3, p44): the pin is the reset, not a GPIO.", "<strong>Đọc P2.0 như input.</strong> Nó đọc ra 0 khi RPD = 1 (TRM note 3, p44): chân này là reset, không phải GPIO.")
        ])
      ],
      ts: [
        [L("Reset release much slower than 10 ms", "Nhả reset chậm hơn nhiều so với 10 ms"), L("C8 value, CH551 side holding LOW", "Giá trị C8, phía CH551 đang giữ LOW"), L("Something else holds the line", "Có thứ khác đang giữ đường reset")],
        [L("Random resets when cables move", "Reset ngẫu nhiên khi dây bị xê dịch"), L("Glitches on P2.0 (Normal trigger, falling edge)", "Xung nhiễu trên P2.0 (trigger Normal, cạnh xuống)"), L("Noise coupling into nRESET", "Nhiễu ghép vào nRESET")],
        [L("Programming fails after SW3 experiments", "Nạp lỗi sau các thí nghiệm với SW3"), L("C29 RST/ICPDA jumpers", "Jumper RST/ICPDA trên C29"), L("Jumper left out", "Quên cắm lại jumper")]
      ],
      refl: [
        L("Which of the three drivers of P2.0 would you remove in a product, and why?", "Trong ba thứ lái P2.0, bạn sẽ bỏ cái nào trong sản phẩm, và vì sao?"),
        L("Why is a slow RC edge acceptable on nRESET but not on a clock input?", "Vì sao cạnh RC chậm chấp nhận được trên nRESET nhưng không được trên input clock?")
      ],
      exer: [
        { lvl: "b", v: L("Compute the release time to 0.7 × VDD for C8 = 10 µF (the value DS §7.2 recommends).", "Tính thời gian nhả tới 0.7 × VDD với C8 = 10 µF (giá trị DS §7.2 khuyến nghị).") },
        { lvl: "c", v: L("Capture SW3 bounce on P2.0 with the oscilloscope (Normal trigger, falling edge). Does the RC hide it?", "Capture dội phím SW3 trên P2.0 bằng oscilloscope (trigger Normal, cạnh xuống). Mạch RC có che được không?") },
        { lvl: "x", v: L("Power-up timing: trigger the scope on the USB VDD rise (CH1 on VDD1) with the marker on CH2; measure from VDD crossing 4 V to the first marker edge. Compare with Figure 6.2-2 and say which part of the time you cannot attribute.", "Timing khi cấp nguồn: trigger oscilloscope trên cạnh lên VDD từ USB (CH1 trên VDD1) với chân đánh dấu ở CH2; đo từ lúc VDD vượt 4 V tới cạnh đầu tiên của chân đánh dấu. So với Figure 6.2-2 và nói phần thời gian nào bạn không giải thích được.") }
      ]
    },

    /* ================================================================ 08.3 */
    {
      id: "l08-3", num: "08.3", h: 2.5,
      title: L("CONFIG at boot and the Part II boot sequence", "CONFIG lúc khởi động và trình tự boot của Part II"),
      kw: ["CONFIG", "reload", "BS", "CBS", "BODEN", "BOV", "BORST", "RPD", "boot sequence", "boot report", "clock_init", "self-test"],
      tools: ["la", "prog"], hw: ["mcu", "c6", "icp"], ext: ["la", "prog"], per: ["rst", "clk", "sfr"], pins: ["P0.0", "P0.1", "P0.3", "P2.0"],
      overview: [
        P("CONFIG bytes act through SFR copies that the hardware loads at reset. This lesson reads those copies from firmware, compares them with what the programmer reports, explains why P2.0 must stay nRESET in this course, and assembles everything from Part II into one boot sequence that every later chapter starts from.",
          "CONFIG bytes tác động thông qua các bản sao trong SFR mà phần cứng nạp lúc reset. Lesson này đọc các bản sao đó từ firmware, so với những gì mạch nạp báo, giải thích vì sao P2.0 phải luôn là nRESET trong khóa học, và ghép mọi thứ của Part II thành một trình tự boot mà mọi chương sau đều bắt đầu từ đó.")
      ],
      objectives: [
        L("Name the SFR bits loaded from CONFIG and when they are loaded.", "Gọi tên các bit SFR được nạp từ CONFIG và thời điểm nạp."),
        L("Report the CONFIG-derived state at boot and compare it with the programmer read-out.", "Báo trạng thái suy ra từ CONFIG lúc khởi động và so với giá trị mạch nạp đọc được."),
        L("Justify the course rule that RPD is never programmed.", "Giải thích quy tắc của khóa học: không bao giờ nạp RPD."),
        L("Write the Part II boot sequence and measure its duration.", "Viết trình tự boot của Part II và đo thời gian của nó.")
      ],
      prereq: { req: ["l08-1", "l03-4", "l06-3", "l07-3"], note: [] },
      scope: [
        { d: "TRM", s: "6.1.4 Config Bytes, Figures 6.1-3/6.1-4", p: "24–27", what: L("CONFIG0 → CHPCON.BS after every reset except software reset; CONFIG2 → BODCON0 on power-on reset.", "CONFIG0 → CHPCON.BS sau mọi reset trừ software reset; CONFIG2 → BODCON0 khi power-on reset.") },
        { d: "TRM", s: "BODCON0 note 1", p: "82", what: L("BODEN, BOV, BORST loaded from CONFIG2 \"after all resets\".", "BODEN, BOV, BORST nạp từ CONFIG2 \"after all resets\".") },
        { d: "TRM", s: "Boot Select, Figure 6.2-3", p: "181–182", what: L("BS = inverted CBS; hardware boots from BS, not CBS.", "BS = CBS đảo; phần cứng boot theo BS, không theo CBS.") },
        { d: "TRM", s: "CONFIG0 RPD", p: "25", what: L("RPD = 0: P2.0 becomes an input-only pin, no external reset.", "RPD = 0: P2.0 thành chân input-only, không còn reset ngoài.") }
      ],
      hwNote: [P("ICP programmer for the CONFIG read-out (lesson 03.4); trace port and marker on header C6.", "Mạch nạp ICP để đọc CONFIG (lesson 03.4); cổng trace và chân đánh dấu trên header C6.")],
      extNote: [P("Hung Cuong ISP Prog v6 CONFIG read-out ⚠ (gap <a href=\"#/analysis/gaps/g18\">g18</a>).", "Đọc CONFIG bằng Hung Cuong ISP Prog v6 ⚠ (gap <a href=\"#/analysis/gaps/g18\">g18</a>).")],
      theory: [
        H("CONFIG to SFR", "Từ CONFIG sang SFR"),
        TBL([L("CONFIG bit", "Bit CONFIG"), L("SFR copy", "Bản sao SFR"), L("Loaded", "Thời điểm nạp"), L("Factory value seen by firmware", "Giá trị xuất xưởng firmware thấy")], [
          ["CONFIG0.7 CBS", L("CHPCON.1 BS (inverted)", "CHPCON.1 BS (đảo)"), L("every reset except software", "mọi reset trừ software"), "BS = 0 → APROM"],
          ["CONFIG2.7 CBODEN", "BODCON0.7 BODEN", L("see note", "xem ghi chú"), L("1: BOD on", "1: BOD bật")],
          ["CONFIG2 CBOV", "BODCON0 BOV", L("see note", "xem ghi chú"), L("11: 2.2 V", "11: 2.2 V")],
          ["CONFIG2.2 CBORST", "BODCON0.2 BORST", L("see note", "xem ghi chú"), L("1: BOD reset on", "1: bật BOD reset")],
          ["CONFIG4 WDTEN", L("WDT behaviour (Ch 22)", "hành vi WDT (Ch 22)"), L("reset", "reset"), L("1111: disabled", "1111: tắt")],
          ["CONFIG0.2 RPD", L("P2.0 function (no SFR copy)", "chức năng P2.0 (không có bản sao SFR)"), L("reset", "reset"), L("1: P2.0 = nRESET", "1: P2.0 = nRESET")]
        ]),
        NOTE("warn", L("Document inconsistency", "Mâu thuẫn trong tài liệu"), L("Figure 6.1-4 (p27) is titled \"CONFIG2 Power-On Reset Reloading\", while the BODCON0 note (p82) says the bits are loaded \"after all resets\". The difference only matters if software changes BODCON0: Task 1 tests which statement holds. Also, the CONFIG0 table repeated on p183 omits RPD, which p25 lists as bit 2; the course follows p25.", "Figure 6.1-4 (p27) có tiêu đề \"CONFIG2 Power-On Reset Reloading\", trong khi ghi chú BODCON0 (p82) nói các bit được nạp \"after all resets\". Khác biệt chỉ quan trọng khi phần mềm thay đổi BODCON0: Bài đo 1 kiểm tra phát biểu nào đúng. Ngoài ra, bảng CONFIG0 lặp lại ở p183 thiếu RPD, trong khi p25 ghi đó là bit 2; khóa học theo p25.")),
        H("Why P2.0 stays nRESET", "Vì sao P2.0 luôn là nRESET"),
        UL([
          L("ICP uses nRESET to enter programming mode (TRM §6.3.2): it is the recovery path for every mistake in this course.", "ICP dùng nRESET để vào chế độ nạp (TRM §6.3.2): đó là đường khôi phục cho mọi sai sót trong khóa học."),
          L("SW3 and the CH551 are wired to it; as a GPIO the pin would carry their loads anyway.", "SW3 và CH551 được nối vào chân này; dù dùng làm GPIO, chân vẫn phải mang tải của chúng."),
          L("The pin would gain only an input-only function (RPD = 0) on a KIT that has clean pins to spare (lesson 01.2).", "Chân chỉ thêm được chức năng input-only (RPD = 0) trên một KIT vốn còn dư chân sạch (lesson 01.2).")
        ]),
        H("The Part II boot sequence", "Trình tự boot của Part II"),
        P("Order matters: report the reset cause before anything that could itself cause a reset; switch the clock before anything that depends on FSYS.", "Thứ tự là quan trọng: báo nguyên nhân reset trước mọi thứ có thể tự gây reset; chuyển clock trước mọi thứ phụ thuộc FSYS.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main                                   // after the SDCC startup code (05.2)\n  marker_init(); trace_init()                 // two port-mode writes, page 0\n  boot_report()                               // 08.1: cause + raw flags\n  trace_msg(0x09, [CHPCON, BODCON0])          // CONFIG-derived state\n  boot_selftest()                             // 07.3: pages, TA, EA\n  clock_init(TARGET)                          // 06.3: 24 MHz if verified, else 16 MHz\n  trace_msg(0x0A, [clock_id])\n  paint_stack()                               // 05.3\n  application()                               // LED3 blink for now\nEND",
          "ENTRY main                                   // sau startup code của SDCC (05.2)\n  marker_init(); trace_init()                 // hai lệnh ghi mode port, page 0\n  boot_report()                               // 08.1: nguyên nhân + cờ thô\n  trace_msg(0x09, [CHPCON, BODCON0])          // trạng thái suy ra từ CONFIG\n  boot_selftest()                             // 07.3: page, TA, EA\n  clock_init(TARGET)                          // 06.3: 24 MHz nếu đã kiểm chứng, không thì 16 MHz\n  trace_msg(0x0A, [clock_id])\n  paint_stack()                               // 05.3\n  application()                               // tạm thời là nhấp nháy LED3\nEND")),
        P("From Ch 09 on, every lesson program starts with this sequence. Its trace messages are the first thing to look at when a lesson program does not behave.", "Từ Ch 09 trở đi, mọi chương trình lesson đều bắt đầu bằng trình tự này. Các thông điệp trace của nó là thứ đầu tiên cần xem khi chương trình lesson chạy không đúng.")
      ],
      elec: [],
      meas: [
        TASK({
          title: L("CONFIG state from both sides", "Trạng thái CONFIG từ cả hai phía"), tools: ["la", "prog"],
          setup: L("Boot sequence above; CONFIG bytes read with the programmer (03.4).", "Trình tự boot ở trên; CONFIG bytes đọc bằng mạch nạp (03.4)."),
          steps: [
            L("Compare message 09H (CHPCON, BODCON0) with the programmer's CONFIG0/CONFIG2 values.", "So thông điệp 09H (CHPCON, BODCON0) với giá trị CONFIG0/CONFIG2 mạch nạp đọc được."),
            L("In firmware, clear BORST with TA and trigger a software reset (07.2). Report BODCON0 after the software reset, then after SW3, then after power-on.", "Trong firmware, xóa BORST bằng TA và gây software reset (07.2). Báo BODCON0 sau software reset, rồi sau SW3, rồi sau power-on.")
          ],
          expect: L("BS = 0 and BODCON0 bits matching CONFIG2 = FFh. After the software change, BORST returns to 1 on power-on in any case; whether SW3 or a software reset restores it tells you which TRM statement (p27 or p82) is right.", "BS = 0 và các bit BODCON0 khớp CONFIG2 = FFh. Sau khi phần mềm thay đổi, BORST chắc chắn trở về 1 khi power-on; việc SW3 hoặc software reset có khôi phục nó hay không cho biết phát biểu nào của TRM (p27 hay p82) là đúng."),
          record: L("CONFIG bytes, message 09H after each reset type, the conclusion.", "Các CONFIG byte, thông điệp 09H sau mỗi loại reset, kết luận.")
        }),
        TASK({
          title: L("Time the boot sequence", "Đo thời gian trình tự boot"), tools: ["la"],
          setup: L("Marker P0.0 LOW at the start of <code>main()</code>, HIGH just before <code>application()</code>.", "Chân đánh dấu P0.0 xuống LOW ở đầu <code>main()</code>, lên HIGH ngay trước <code>application()</code>."),
          steps: [L("Capture after SW3; measure the LOW time and the share of each trace message.", "Capture sau khi nhấn SW3; đo thời gian LOW và phần của mỗi thông điệp trace.")],
          expect: L("Some hundred µs to a few ms, dominated by the trace messages and stack painting. No published value: this is the KIT's own baseline for later chapters.", "Vài trăm µs tới vài ms, phần lớn do các thông điệp trace và việc tô stack. Không có giá trị công bố: đây là mốc riêng của KIT cho các chương sau."),
          record: L("Boot time, with and without trace messages.", "Thời gian boot, có và không có thông điệp trace.")
        })
      ],
      fail: [
        UL([
          L("<strong>Clock switch before the reset report.</strong> If the switch faults, the report never runs and you lose the original cause.", "<strong>Chuyển clock trước khi báo cáo reset.</strong> Nếu việc chuyển lỗi, báo cáo không bao giờ chạy và bạn mất nguyên nhân ban đầu."),
          L("<strong>Assuming BS follows CBS immediately.</strong> After a software reset BS is not reloaded (Figure 6.1-3); a program that changed BS boots from its own choice.", "<strong>Cho rằng BS theo CBS ngay lập tức.</strong> Sau software reset, BS không được nạp lại (Figure 6.1-3); chương trình đã đổi BS sẽ boot theo lựa chọn của chính nó.")
        ])
      ],
      ts: [
        [L("BS = 1 at boot", "BS = 1 lúc khởi động"), L("CONFIG0.CBS; previous program wrote BS", "CONFIG0.CBS; chương trình trước có ghi BS không"), L("Boot from LDROM selected", "Đang chọn boot từ LDROM")],
        [L("BODCON0 different from CONFIG2", "BODCON0 khác CONFIG2"), L("Software writes to BODCON0; last reset type", "Phần mềm có ghi BODCON0 không; loại reset gần nhất"), L("Software change not yet reloaded", "Thay đổi của phần mềm chưa được nạp lại")]
      ],
      refl: [
        L("Which part of the boot sequence would you keep in a product, and which would you compile out?", "Phần nào của trình tự boot bạn sẽ giữ trong sản phẩm, và phần nào sẽ loại bỏ khi build?"),
        L("Part II recorded several TRM inconsistencies. Which did you settle by measurement, and which are still open?", "Part II đã ghi nhận nhiều mâu thuẫn của TRM. Cái nào bạn đã giải quyết bằng phép đo, và cái nào vẫn còn mở?")
      ],
      exer: [
        { lvl: "b", v: L("Draw the boot sequence as a timeline from VDD rising to <code>application()</code>, using your measurements from 08.2 and 08.3.", "Vẽ trình tự boot thành một dòng thời gian từ lúc VDD tăng tới <code>application()</code>, dùng các phép đo của 08.2 và 08.3.") },
        { lvl: "c", v: L("Make <code>clock_init()</code> fall back to 16 MHz and report why when the 24 MHz trim check fails.", "Cho <code>clock_init()</code> quay về 16 MHz và báo lý do khi kiểm tra trim 24 MHz thất bại.") },
        { lvl: "x", v: L("Write a one-page Part II report in the format of lesson 04.5: clock, memory, protection and reset facts measured on your KIT, with \"not proved\" for each.", "Viết báo cáo Part II một trang theo mẫu lesson 04.5: các thông tin về clock, bộ nhớ, bảo vệ và reset đã đo trên KIT của bạn, mỗi mục có phần \"chưa chứng minh\".") }
      ]
    }
  ]);
})(window.LK);
