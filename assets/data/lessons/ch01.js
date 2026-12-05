/*
 * Chapter 01: KIT orientation & hardware inventory (7.5 h)
 * Sources: Hardware Manifest (MAN), DS Rev 1.03, TRM Rev 1.05, schematic (SCH),
 * owner confirmations in training-course-v2.md (OWN). No invented values:
 * expected ranges are derived from cited tables; measured values are placeholders.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  K.add("ch01", [
    /* ================================================================ 01.1 */
    {
      id: "l01-1", num: "01.1", h: 2.5,
      title: L("The KIT and its power path", "KIT và đường cấp nguồn"),
      kw: ["KIT_VDK", "power path", "VBUS", "F1", "VDD", "CH551", "LED2", "block diagram"],
      tools: ["osc"], hw: ["usb", "f1", "ch551", "mcu", "led1", "led2", "c5"], ext: ["osc", "dmm"], per: [],
      pins: [],
      overview: [
        P("Before any firmware runs, you need to know what is on the board, where power comes from and how much of it there is. This lesson walks the KIT from the USB-C connector to the MS51 supply pin and ends with your first measurement: the real VDD of your KIT, recorded with its power source.",
          "Trước khi chạy firmware, bạn cần biết trên board có gì, nguồn đến từ đâu và điện áp bao nhiêu. Lesson này đi dọc KIT từ cổng USB-C tới chân cấp nguồn của MS51 và kết thúc bằng phép đo đầu tiên: VDD thật của KIT, ghi kèm nguồn cấp."),
        FIG("boardBlock", null, L("KIT_VDK v1.0 block diagram (from the Hardware Manifest).", "Sơ đồ khối KIT_VDK v1.0 (theo Hardware Manifest)."))
      ],
      objectives: [
        L("Name every device on the KIT and what it is connected to.", "Gọi tên mọi linh kiện trên KIT và nơi nó được nối tới."),
        L("Trace the power path USB-C VBUS → F1 → VDD and state which devices it powers.", "Lần theo đường nguồn USB-C VBUS → F1 → VDD và nêu các linh kiện được cấp nguồn."),
        L("Measure VDD with the oscilloscope for each power source and record it with the source.", "Đo VDD bằng oscilloscope với từng nguồn cấp và ghi lại kèm nguồn cấp."),
        L("Compare the measured VDD with the MS51 operating range and absolute-maximum rating.", "So sánh VDD đo được với dải hoạt động và giới hạn absolute maximum của MS51.")
      ],
      prereq: { req: [], note: [P("Basic knowledge of voltage, current and Ohm's law. No firmware knowledge is needed.", "Kiến thức cơ bản về điện áp, dòng điện và định luật Ohm. Chưa cần kiến thức firmware.")] },
      scope: [
        { d: "MAN", s: "Devices, Power, USB Interface", p: "", what: L("Device list, power path, powered devices, common ground, VDD range (owner confirmation).", "Danh sách linh kiện, đường nguồn, linh kiện được cấp nguồn, ground chung, dải VDD (chủ KIT xác nhận).") },
        { d: "DS", s: "7.1 Power Supply Scheme", p: "32", what: L("Recommended decoupling: 10 µF + 0.1 µF at the supply input, 0.1 µF close to VDD.", "Decoupling khuyến nghị: 10 µF + 0.1 µF ở đầu vào nguồn, 0.1 µF sát chân VDD.") },
        { d: "DS", s: "8.1 General Operating Conditions", p: "34", what: L("Table 8.1-1: VDD operation voltage 2.4 … 5.5 V.", "Table 8.1-1: điện áp hoạt động VDD 2.4 … 5.5 V.") },
        { d: "DS", s: "8.7 Absolute Maximum Ratings", p: "52", what: L("Table 8.7-1: VDD − VSS −0.3 … 6.5 V. Table 8.7-2: ΣIDD ≤ 200 mA.", "Table 8.7-1: VDD − VSS −0.3 … 6.5 V. Table 8.7-2: ΣIDD ≤ 200 mA.") }
      ],
      hwNote: [P("All measurements in this lesson are taken on header C5 (VDD1 and GND1 pins). Do not probe the USB-C connector.", "Mọi phép đo trong lesson này lấy trên header C5 (chân VDD1 và GND1). Không đặt probe vào cổng USB-C.")],
      extNote: [
        P("There is no multimeter in the tool list, so DC voltages are read with the oscilloscope in DC coupling. That works, but the reading is only as good as the oscilloscope's DC gain accuracy: look it up in the oscilloscope manual and write it next to every DC reading.",
          "Danh sách dụng cụ không có đồng hồ vạn năng, nên điện áp DC được đọc bằng oscilloscope ở chế độ DC coupling. Cách này dùng được, nhưng độ chính xác chỉ bằng độ chính xác DC gain của oscilloscope: tra trong manual của oscilloscope và ghi cạnh mỗi kết quả đo DC.")
      ],
      theory: [
        H("What is on the board", "Trên board có gì"),
        TBL([L("Device", "Linh kiện"), L("Role", "Vai trò"), L("Firmware access", "Firmware truy cập")], [
          ["MS51FB9AE (TSSOP20)", L("Target MCU, internal HIRC clock, no crystal", "MCU mục tiêu, clock HIRC nội, không có thạch anh"), L("yes", "có")],
          ["CH551G", L("USB device: USB-UART bridge and ICP programmer", "USB device: cầu USB-UART và mạch nạp ICP"), L("no (separate MCU)", "không (MCU riêng)")],
          ["J1 USB-C", L("Power and USB data (D+/D− go to CH551 only)", "Nguồn và dữ liệu USB (D+/D− chỉ tới CH551)"), "—"],
          ["F1", L("Fuse in the VBUS → VDD path", "Cầu chì trên đường VBUS → VDD"), "—"],
          ["LED1 BUSY", L("Driven by CH551", "Do CH551 điều khiển"), L("no", "không")],
          ["LED2 POWER", L("VDD1 → R3 330R → LED2 → GND, on the MS51 side of C29", "VDD1 → R3 330R → LED2 → GND, nằm phía MS51 của C29"), L("no", "không")],
          ["LED3 USER", L("P1.5 → R4 330R → LED3 → GND", "P1.5 → R4 330R → LED3 → GND"), L("yes (P1.5)", "có (P1.5)")],
          ["SW4 USER", L("P1.2 with R6 10K pull-up, press = GND", "P1.2 với R6 10K pull-up, nhấn = GND"), L("yes (P1.2)", "có (P1.2)")],
          ["SW3", L("P2.0/nRESET with R5 10K pull-up and C8 1 µF", "P2.0/nRESET với R5 10K pull-up và C8 1 µF"), L("reset pin", "chân reset")],
          ["C5, C6", L("10-pin headers with MCU pins, VDD1 and GND1", "Header 10 chân với chân MCU, VDD1 và GND1"), "—"],
          ["C29", L("Jumper block between CH551 and MS51 (lesson 01.3)", "Khối jumper giữa CH551 và MS51 (lesson 01.3)"), "—"]
        ]),
        H("The power path", "Đường cấp nguồn"),
        P("The Hardware Manifest gives one power path: USB-C VBUS → F1 → VDD, and VDD powers both MS51 and CH551 with a common ground. The KIT owner confirmed that VDD is 4.7 V … 5.0 V depending on the source: a PC USB port or a power adaptor. The MS51 does not get USB data at all: <code>D+</code>/<code>D−</code> end at the CH551.",
          "Hardware Manifest mô tả một đường nguồn: USB-C VBUS → F1 → VDD, và VDD cấp cho cả MS51 lẫn CH551 với ground chung. Chủ KIT xác nhận VDD là 4.7 V … 5.0 V tùy nguồn: cổng USB máy tính hoặc adaptor. MS51 hoàn toàn không nhận dữ liệu USB: <code>D+</code>/<code>D−</code> chỉ tới CH551."),
        P("Between the CH551 side (VDD) and the MS51 side (VDD1) there is one jumper on C29. LED2 sits on the VDD1 side, so LED2 shows that the MS51 side is powered, not just that USB is plugged in.",
          "Giữa phía CH551 (VDD) và phía MS51 (VDD1) có một jumper trên C29. LED2 nằm phía VDD1, nên LED2 cho biết phía MS51 đang có nguồn, không chỉ là USB đã cắm."),
        H("Three voltage numbers you must keep apart", "Ba con số điện áp cần phân biệt"),
        TBL([L("Number", "Con số"), L("Value", "Giá trị"), L("Source", "Nguồn")], [
          [L("Operating range", "Dải hoạt động"), "2.4 … 5.5 V", "DS §8.1 Table 8.1-1 p34"],
          [L("KIT supply", "Nguồn của KIT"), "4.7 … 5.0 V", L("KIT owner (v2 PROJECT DECISIONS)", "Chủ KIT (v2 PROJECT DECISIONS)")],
          [L("Absolute maximum", "Absolute maximum"), "−0.3 … 6.5 V", "DS §8.7 Table 8.7-1 p52"]
        ]),
        P("The KIT supply sits inside the operating range, close to its top. Later chapters use the measured VDD in every calculation (input thresholds such as 0.7 × VDD, ADC reference, LED currents), so a measured number is worth more than the nominal 5 V.",
          "Nguồn của KIT nằm trong dải hoạt động, gần đầu trên. Các chương sau dùng VDD đo được trong mọi phép tính (ngưỡng input như 0.7 × VDD, điện áp tham chiếu ADC, dòng LED), nên con số đo được có giá trị hơn mức danh định 5 V.")
      ],
      fw: [
        P("No firmware runs in this lesson. The firmware idea here is a habit: every later capture starts from a known board state. Write that state as data, the same way firmware would log it at boot.",
          "Lesson này chưa chạy firmware. Ý tưởng firmware ở đây là một thói quen: mọi lần capture sau đều bắt đầu từ một trạng thái board đã biết. Hãy ghi trạng thái đó dưới dạng dữ liệu, giống cách firmware ghi log lúc khởi động."),
        CODE("pseudo", "Pseudo-code", L(
          "RECORD session_header\n  date, KIT id\n  power_source   = PC_USB | ADAPTOR      // name the port or the adaptor\n  vdd_measured   = <measured> V          // header C5, VDD1 to GND1\n  tool           = oscilloscope, DC coupling, probe x10\n  dc_accuracy    = <from the oscilloscope manual>\n  c29_jumpers    = <state, lesson 01.3>\nEND",
          "RECORD session_header\n  ngày, mã KIT\n  power_source   = PC_USB | ADAPTOR      // ghi tên cổng hoặc adaptor\n  vdd_measured   = <đo được> V           // header C5, VDD1 tới GND1\n  tool           = oscilloscope, DC coupling, probe x10\n  dc_accuracy    = <lấy từ manual oscilloscope>\n  c29_jumpers    = <trạng thái, lesson 01.3>\nEND"))
      ],
      elec: [
        P("VDD is not a single fixed number. A USB port supplies about 5 V with some tolerance, the cable has resistance, and the fuse F1 adds a small drop. The drop grows with load current, which is why VDD can differ between sources and between an idle and a busy board.",
          "VDD không phải một con số cố định. Cổng USB cấp khoảng 5 V với một dung sai nhất định, cáp có điện trở, và cầu chì F1 thêm một độ sụt nhỏ. Độ sụt tăng theo dòng tải, vì vậy VDD có thể khác nhau giữa các nguồn và giữa lúc board rảnh và lúc board bận."),
        P("LED2 is a permanent load on VDD1: (VDD − V<sub>F</sub>) / 330 Ω. The LED forward voltage V<sub>F</sub> is not documented, so the current is only known within a range (about 5 … 10 mA for V<sub>F</sub> between 3 V and 1.8 V). That load matters in Ch 24 when current is measured.",
          "LED2 là tải thường trực trên VDD1: (VDD − V<sub>F</sub>) / 330 Ω. Điện áp thuận V<sub>F</sub> của LED không có tài liệu, nên dòng chỉ biết trong một khoảng (khoảng 5 … 10 mA với V<sub>F</sub> từ 3 V tới 1.8 V). Tải này sẽ quan trọng ở Ch 24 khi đo dòng."),
        NOTE("warn", L("Decoupling", "Decoupling"), L("DS §7.1 p32 recommends 10 µF + 0.1 µF at the supply input and 0.1 µF close to VDD. Find these capacitors on the schematic and note their reference designators; you will need them when you look at supply noise in Ch 04.",
          "DS §7.1 p32 khuyến nghị 10 µF + 0.1 µF ở đầu vào nguồn và 0.1 µF sát chân VDD. Tìm các tụ này trên schematic và ghi lại ký hiệu linh kiện; bạn sẽ cần chúng khi xem nhiễu nguồn ở Ch 04."))
      ],
      meas: [
        TASK({
          title: L("VDD on each power source", "VDD với từng nguồn cấp"), tools: ["osc"],
          setup: L("Oscilloscope CH1, DC coupling, probe ×10 (set the same factor in the channel menu), 1 V/div, timebase 10 ms/div. Ground clip on header C5 GND1, probe tip on C5 VDD1.",
            "Oscilloscope CH1, DC coupling, probe ×10 (đặt cùng hệ số trong menu kênh), 1 V/div, timebase 10 ms/div. Kẹp mass vào GND1 trên header C5, đầu probe vào VDD1 trên C5."),
          steps: [
            L("Power the KIT from a PC USB port. Read the mean voltage (measurement menu).", "Cấp nguồn KIT từ cổng USB máy tính. Đọc giá trị trung bình (menu measure)."),
            L("Repeat with the power adaptor.", "Lặp lại với adaptor."),
            L("Set the trigger to Single, rising edge at about 2.5 V, then plug the USB cable in. Capture how VDD rises.", "Đặt trigger Single, cạnh lên ở khoảng 2.5 V, rồi cắm cáp USB. Capture quá trình VDD tăng lên.")
          ],
          expect: L("Mean VDD between 4.7 V and 5.0 V (owner's range), always below 5.5 V (DS p34) and far below 6.5 V (DS p52). The power-up ramp has no fixed expected shape: record it.",
            "VDD trung bình nằm trong 4.7 V … 5.0 V (dải của chủ KIT), luôn dưới 5.5 V (DS p34) và còn xa 6.5 V (DS p52). Dạng sườn tăng lúc cấp nguồn không có giá trị mong đợi cố định: hãy ghi lại."),
          record: L("Source, <code>&lt;measured&gt;</code> V, DC accuracy of the oscilloscope, screenshot of the power-up ramp.", "Nguồn cấp, <code>&lt;đo được&gt;</code> V, độ chính xác DC của oscilloscope, ảnh chụp sườn tăng khi cấp nguồn.")
        }),
        TASK({
          title: L("Ripple and noise on VDD1", "Ripple và nhiễu trên VDD1"), tools: ["osc"],
          setup: L("Same probe point. AC coupling, 20 mV/div, 1 µs/div then 1 ms/div. Use the short ground spring of the probe if you have one.",
            "Cùng điểm đo. AC coupling, 20 mV/div, 1 µs/div rồi 1 ms/div. Dùng lò xo mass ngắn của probe nếu có."),
          steps: [
            L("Measure the peak-to-peak noise on each power source.", "Đo nhiễu peak-to-peak với từng nguồn cấp."),
            L("Repeat with the long ground lead and compare.", "Lặp lại với dây mass dài và so sánh.")
          ],
          expect: L("No datasheet limit applies here; the point is to learn your baseline. A long ground lead usually shows more noise than the spring: that extra noise is picked up by the probe, not present on the board.",
            "Không có giới hạn datasheet nào áp dụng ở đây; mục đích là biết mức nền của KIT. Dây mass dài thường cho thấy nhiễu nhiều hơn lò xo: phần nhiễu thêm đó do probe thu vào, không có trên board."),
          record: L("Vpp for each source and each ground method.", "Vpp với từng nguồn cấp và từng cách nối mass.")
        })
      ],
      fail: [
        UL([
          L("<strong>Probe factor mismatch.</strong> A ×10 probe with the channel set to ×1 reads 0.47 … 0.50 V instead of 4.7 … 5.0 V. The number looks plausible for a 'dead' board, so always check the factor first.", "<strong>Sai hệ số probe.</strong> Probe ×10 nhưng kênh đặt ×1 sẽ đọc 0.47 … 0.50 V thay vì 4.7 … 5.0 V. Con số trông như board 'chết', nên luôn kiểm tra hệ số trước."),
          L("<strong>AC coupling for a DC reading.</strong> AC coupling removes the DC level and shows about 0 V.", "<strong>Dùng AC coupling để đọc DC.</strong> AC coupling bỏ mức DC nên chỉ thấy khoảng 0 V."),
          L("<strong>LED2 off with USB plugged in.</strong> The C29 VDD jumper is open or F1 is open. Check the jumper first (lesson 01.3).", "<strong>LED2 tắt dù đã cắm USB.</strong> Jumper VDD trên C29 đang hở hoặc F1 bị đứt. Kiểm tra jumper trước (lesson 01.3).")
        ])
      ],
      ts: [
        [L("VDD reads about 0.5 V", "VDD đọc khoảng 0.5 V"), L("Probe switch and channel probe factor", "Công tắc probe và hệ số probe của kênh"), L("×10 probe, channel set to ×1", "Probe ×10, kênh đặt ×1")],
        [L("VDD reads 0 V, LED2 off", "VDD đọc 0 V, LED2 tắt"), L("C29 VDD1↔VDD jumper, USB cable, F1", "Jumper VDD1↔VDD trên C29, cáp USB, F1"), L("Jumper missing, charge-only or broken cable, open fuse", "Thiếu jumper, cáp chỉ sạc hoặc hỏng, cầu chì đứt")],
        [L("VDD differs by source", "VDD khác nhau theo nguồn"), L("Repeat both readings with the same probe", "Đo lại cả hai với cùng probe"), L("Normal: source and cable drop differ", "Bình thường: nguồn và độ sụt trên cáp khác nhau")],
        [L("Large noise only with the long ground lead", "Nhiễu lớn chỉ khi dùng dây mass dài"), L("Repeat with the ground spring", "Đo lại với lò xo mass"), L("Pick-up in the ground loop of the probe", "Nhiễu thu vào vòng mass của probe")]
      ],
      refl: [
        L("Your two VDD readings differ by some millivolts. Is that difference larger than the DC accuracy of your oscilloscope? What can you conclude?", "Hai lần đo VDD của bạn khác nhau vài millivolt. Chênh lệch đó có lớn hơn độ chính xác DC của oscilloscope không? Bạn kết luận được gì?"),
        L("Why does the course record the power source with every measurement instead of writing 'VDD = 5 V'?", "Vì sao khóa học ghi nguồn cấp kèm mọi phép đo thay vì viết 'VDD = 5 V'?"),
        L("LED2 is on. Which part of the power path does that prove, and which part does it not prove?", "LED2 đang sáng. Điều đó chứng minh phần nào của đường nguồn, và không chứng minh phần nào?")
      ],
      exer: [
        { lvl: "b", v: L("Draw the KIT block diagram from memory, then check it against the Hardware Manifest.", "Vẽ lại sơ đồ khối KIT theo trí nhớ, rồi đối chiếu với Hardware Manifest.") },
        { lvl: "b", v: L("Find R3, R4, R6, R5, C8 and the decoupling capacitors on the schematic. List their values.", "Tìm R3, R4, R6, R5, C8 và các tụ decoupling trên schematic. Liệt kê giá trị.") },
        { lvl: "c", v: L("Fill the session header (pseudo-code above) for both power sources.", "Điền session header (pseudo-code ở trên) cho cả hai nguồn cấp.") },
        { lvl: "x", v: L("Estimate the LED2 current range for V<sub>F</sub> = 1.8 V and 3.0 V at your measured VDD. Explain why this cannot be narrowed without knowing the LED.", "Ước lượng khoảng dòng LED2 với V<sub>F</sub> = 1.8 V và 3.0 V ở VDD bạn đo được. Giải thích vì sao không thu hẹp được khoảng này nếu không biết loại LED.") }
      ]
    },

    /* ================================================================ 01.2 */
    {
      id: "l01-2", num: "01.2", h: 3,
      title: L("Pin inventory and the resource map", "Kiểm kê chân và bản đồ tài nguyên"),
      kw: ["pinout", "TSSOP20", "clean pin", "shared pin", "resource map", "alternate function", "pin conflict", "header C5", "header C6"],
      tools: [], hw: ["mcu", "led3", "sw4", "sw3", "uartb", "icp", "c5", "c6", "clean"], ext: [], per: ["gpio"],
      pins: ["P1.5", "P1.2", "P2.0", "P0.6", "P0.7", "P1.6", "P0.2"],
      overview: [
        P("The MS51FB9AE in TSSOP20 has 20 pins: 18 I/O, VDD and VSS. On the KIT, seven of the I/O pins already have a job (LED, button, reset, UART, ICP). This lesson builds the resource map: a table that says, for every pin, what the board has connected to it and what you must never do with it. Every later chapter starts its pin plan from this map.",
          "MS51FB9AE gói TSSOP20 có 20 chân: 18 I/O, VDD và VSS. Trên KIT, bảy chân I/O đã có nhiệm vụ (LED, nút nhấn, reset, UART, ICP). Lesson này xây dựng bản đồ tài nguyên: một bảng cho biết với từng chân, board đã nối gì và điều gì tuyệt đối không được làm với chân đó. Mọi chương sau đều lập kế hoạch pin từ bản đồ này."),
        FIG("kitPinout", null, L("TSSOP20 pinout on the KIT: green = clean, amber = shared, grey = power.", "Pinout TSSOP20 trên KIT: xanh = sạch, vàng = dùng chung, xám = nguồn."))
      ],
      objectives: [
        L("Read the TSSOP20 pin diagram and the pin description table.", "Đọc sơ đồ chân TSSOP20 và bảng pin description."),
        L("Classify every pin as power, shared (board-connected) or clean.", "Phân loại từng chân: nguồn, dùng chung (đã nối linh kiện) hay sạch."),
        L("State the board rule for each shared pin and the reason behind it.", "Nêu quy tắc của board cho từng chân dùng chung và lý do."),
        L("Build your own resource map and compare it with the course Pin Audit.", "Tự xây dựng bản đồ tài nguyên và so sánh với Pin Audit của khóa học.")
      ],
      prereq: { req: ["l01-1"], note: [] },
      scope: [
        { d: "DS", s: "4.1.1 TSSOP 20-pin Pin Diagram", p: "13", what: L("Pin numbers and multi-function names.", "Số chân và tên các chức năng.") },
        { d: "DS", s: "4.2 Pin Description", p: "16–18", what: L("Every alternate function per pin, with notes [1]–[3] (remap options in brackets).", "Mọi chức năng thay thế của từng chân, kèm chú thích [1]–[3] (lựa chọn remap trong ngoặc vuông).") },
        { d: "MAN", s: "GPIO Audit, Clean GPIOs, Hardware Constraints", p: "", what: L("Board connections, header membership, classification.", "Kết nối trên board, chân thuộc header nào, phân loại.") },
        { d: "TRM", s: "6.1.4 Config Bytes (CONFIG0.2 RPD)", p: "25", what: L("Why P2.0 is nRESET by default.", "Vì sao P2.0 mặc định là nRESET.") }
      ],
      hwNote: [P("This is a desk lesson: you work from the manifest, the datasheet and the schematic. Keep the KIT next to you and find every header pin on the real board.", "Đây là lesson làm trên giấy: bạn làm việc với manifest, datasheet và schematic. Để KIT bên cạnh và tìm từng chân header trên board thật.")],
      extNote: [],
      theory: [
        H("Three classes of pins", "Ba loại chân"),
        TBL([L("Class", "Loại"), L("Pins", "Chân"), L("Meaning", "Ý nghĩa")], [
          [L("Power", "Nguồn"), "VDD (9), VSS (7)", L("Supply only.", "Chỉ cấp nguồn.")],
          [L("Shared", "Dùng chung"), "P0.6, P0.7, P2.0, P1.6, P1.5, P1.2, P0.2", L("Something on the board is connected. The pin works, but with rules.", "Trên board đã có linh kiện nối vào. Chân vẫn dùng được nhưng có quy tắc.")],
          [L("Clean", "Sạch"), "P0.0, P0.1, P0.3, P0.4, P0.5, P1.0, P1.1, P1.3, P1.4, P1.7, P3.0", L("Only a header pin. Free for experiments (manifest: Clean GPIOs).", "Chỉ ra header. Tự do cho thí nghiệm (manifest: Clean GPIOs).")]
        ]),
        H("Shared pins and their rules", "Chân dùng chung và quy tắc"),
        TBL([L("Pin", "Chân"), L("Board connection", "Kết nối trên board"), L("Rule", "Quy tắc"), L("Why", "Vì sao")], [
          ["P1.2", L("SW4 to GND, R6 10K pull-up", "SW4 xuống GND, R6 10K pull-up"), L("Never push-pull HIGH or PWM output (cf1)", "Không bao giờ push-pull HIGH hay PWM output (cf1)"), L("Pressing SW4 shorts the output to GND.", "Nhấn SW4 sẽ chập output xuống GND.")],
          ["P0.7", L("CH551 CH_TX → UART0_RXD", "CH551 CH_TX → UART0_RXD"), L("Never an output while the C29 RX jumper is fitted (cf2)", "Không làm output khi cắm jumper RX trên C29 (cf2)"), L("Two outputs would fight.", "Hai output sẽ tranh chấp.")],
          ["P0.6", L("UART0_TXD → CH551 CH_RX", "UART0_TXD → CH551 CH_RX"), L("Reserved for the console", "Dành cho console"), L("The console is the main debug channel from Ch 17.", "Console là kênh debug chính từ Ch 17.")],
          ["P1.6, P0.2", "ICPDA, ICPCK", L("Avoid in normal lessons (cf3)", "Tránh dùng trong lesson thường (cf3)"), L("They carry programming; a load there can break ICP.", "Chúng mang tín hiệu nạp; tải trên đó có thể làm hỏng ICP.")],
          ["P2.0", L("SW3, R5 10K, C8 1 µF, CH551 RST", "SW3, R5 10K, C8 1 µF, CH551 RST"), L("Keep as nRESET (cf9)", "Giữ là nRESET (cf9)"), L("RPD (CONFIG0.2) = 1 keeps the reset function; ICP needs nRESET.", "RPD (CONFIG0.2) = 1 giữ chức năng reset; ICP cần nRESET.")],
          ["P1.5", L("LED3 via R4 330R to GND", "LED3 qua R4 330R xuống GND"), L("Output is fine; as an input it sees the LED load (cf5)", "Output thì ổn; khi là input sẽ chịu tải LED (cf5)"), L("The LED and R4 form a path to GND.", "LED và R4 tạo đường xuống GND.")]
        ]),
        H("Reading the pin description", "Đọc pin description"),
        P("DS §4.2 lists functions per pin. A name in square brackets such as <code>[SCL]</code> on P0.2 is a remap option (note [3]); it is not available at the same time as the default pin. Some functions appear on two pins, for example PWM0_CH3 on P0.0 and P0.4: the datasheet calls this an exclusive choice (cf8), not two independent channels.",
          "DS §4.2 liệt kê chức năng theo từng chân. Tên trong ngoặc vuông như <code>[SCL]</code> trên P0.2 là lựa chọn remap (chú thích [3]); nó không dùng cùng lúc với chân mặc định. Một số chức năng xuất hiện trên hai chân, ví dụ PWM0_CH3 trên P0.0 và P0.4: datasheet gọi đây là lựa chọn loại trừ (cf8), không phải hai channel độc lập."),
        NOTE("", L("Datasheet text is not always exact", "Văn bản datasheet không phải lúc nào cũng chính xác"), L("On DS p16, the P0.5 row reads \"ADC_CH4: ADC input channel 5\". The symbol column says ADC_CH4. When text and symbol disagree, note it and check a second place (the ADC chapter in the TRM). Ch 02 practises this.",
          "Ở DS p16, dòng P0.5 ghi \"ADC_CH4: ADC input channel 5\". Cột symbol ghi ADC_CH4. Khi phần mô tả và symbol không khớp, hãy ghi lại và kiểm tra ở chỗ thứ hai (chương ADC trong TRM). Ch 02 sẽ luyện kỹ năng này."))
      ],
      fw: [
        P("A resource map is data that firmware design depends on. Before a lesson uses a pin, it runs a check like the one below. Ch 28 turns this into a full resource plan.",
          "Bản đồ tài nguyên là dữ liệu mà thiết kế firmware phụ thuộc vào. Trước khi một lesson dùng một chân, nó chạy kiểm tra như dưới đây. Ch 28 sẽ phát triển thành kế hoạch tài nguyên đầy đủ."),
        CODE("pseudo", "Pseudo-code", L(
          "FUNCTION can_use(pin, mode)             // mode: INPUT | PUSH_PULL | OPEN_DRAIN | PERIPHERAL\n  entry = RESOURCE_MAP[pin]\n  IF entry.class == POWER THEN RETURN NO\n  FOR EACH rule IN entry.rules\n    IF rule forbids mode THEN RETURN NO, rule.reason\n  IF pin already allocated in this lesson THEN RETURN CONFLICT\n  RETURN YES\nEND",
          "FUNCTION can_use(pin, mode)             // mode: INPUT | PUSH_PULL | OPEN_DRAIN | PERIPHERAL\n  entry = RESOURCE_MAP[pin]\n  IF entry.class == POWER THEN RETURN NO\n  FOR EACH rule IN entry.rules\n    IF rule forbids mode THEN RETURN NO, rule.reason   // lý do\n  IF pin đã được cấp trong lesson này THEN RETURN CONFLICT\n  RETURN YES\nEND"))
      ],
      elec: [
        P("Why is P1.2 dangerous as a push-pull output? With the pin driving HIGH and SW4 pressed, the pin is shorted straight to GND. The output then sources as much current as its driver can deliver. DS Table 8.2-6 p38 shows about 18 … 20 mA source current at V<sub>IN</sub> = 2.4 V and VDD = 5.5 V, and the absolute maximum for one pin is 10 mA sourced (DS Table 8.7-2 p52). A short-circuited output runs past that limit.",
          "Vì sao P1.2 làm output push-pull lại nguy hiểm? Khi chân đang xuất HIGH mà nhấn SW4, chân bị chập thẳng xuống GND. Output khi đó source dòng lớn nhất mà driver cho phép. DS Table 8.2-6 p38 cho thấy dòng source khoảng 18 … 20 mA ở V<sub>IN</sub> = 2.4 V và VDD = 5.5 V, trong khi absolute maximum của một chân là 10 mA source (DS Table 8.7-2 p52). Output bị chập vượt quá giới hạn đó."),
        P("Open-drain or input modes are safe on P1.2: the pin never drives HIGH, and the 10K pull-up limits the current to VDD / 10 kΩ ≈ 0.5 mA when SW4 is pressed.",
          "Mode open-drain hoặc input an toàn trên P1.2: chân không bao giờ xuất HIGH, và pull-up 10K giới hạn dòng ở VDD / 10 kΩ ≈ 0.5 mA khi nhấn SW4.")
      ],
      meas: [
        TASK({
          title: L("Header continuity by inspection", "Kiểm tra header bằng quan sát"), tools: [],
          setup: L("KIT unpowered. Schematic and manifest open.", "KIT không cấp nguồn. Mở schematic và manifest."),
          steps: [
            L("For every pin of headers C5 and C6, write the MCU pin it carries.", "Với từng chân của header C5 và C6, ghi chân MCU tương ứng."),
            L("Mark pin 1 of each header on the board (square pad or marking).", "Đánh dấu chân 1 của mỗi header trên board (pad vuông hoặc ký hiệu)."),
            L("Find where VDD1 and GND1 are on C5. You will clip the probe ground there in every lesson.", "Tìm VDD1 và GND1 trên C5. Bạn sẽ kẹp mass probe vào đó trong mọi lesson.")
          ],
          expect: L("C5: P0.5, P0.6, P0.7, P2.0, P3.0, P1.7, GND1, P1.6, VDD1, P1.5. C6: P0.4, P0.3, P0.2, P0.1, P0.0, P1.0, P1.1, P1.2, P1.3, P1.4 (manifest; physical order from the schematic).",
            "C5: P0.5, P0.6, P0.7, P2.0, P3.0, P1.7, GND1, P1.6, VDD1, P1.5. C6: P0.4, P0.3, P0.2, P0.1, P0.0, P1.0, P1.1, P1.2, P1.3, P1.4 (manifest; thứ tự vật lý theo schematic)."),
          record: L("A photo of the board with your header labels.", "Ảnh chụp board có nhãn header bạn tự ghi.")
        })
      ],
      fail: [
        UL([
          L("<strong>Using a pin because it is 'free' on the header.</strong> P1.6 is on header C5, but it is also ICPDA. A wire there can make programming fail.", "<strong>Dùng một chân vì nó 'trống' trên header.</strong> P1.6 có trên header C5 nhưng cũng là ICPDA. Một dây nối ở đó có thể làm việc nạp thất bại."),
          L("<strong>Counting header pins from the wrong end.</strong> Every connection is one pin off. Always find pin 1 first.", "<strong>Đếm chân header từ đầu sai.</strong> Mọi kết nối lệch một chân. Luôn tìm chân 1 trước."),
          L("<strong>Treating SW3 as a user button.</strong> It resets the MCU (P2.0 = nRESET).", "<strong>Coi SW3 là nút người dùng.</strong> Nó reset MCU (P2.0 = nRESET).")
        ])
      ],
      ts: [
        [L("Programming fails after wiring an experiment", "Nạp lỗi sau khi nối dây thí nghiệm"), L("Wires on P1.6, P0.2 or P2.0", "Dây trên P1.6, P0.2 hoặc P2.0"), L("Load on an ICP pin", "Tải trên chân ICP")],
        [L("Pressing SW3 restarts the program", "Nhấn SW3 làm chương trình chạy lại"), L("Pin description of P2.0", "Pin description của P2.0"), L("Expected: SW3 is the reset button", "Đúng như thiết kế: SW3 là nút reset")],
        [L("Your map and the course Pin Audit disagree", "Bản đồ của bạn và Pin Audit khác nhau"), L("Manifest, then schematic", "Manifest, rồi schematic"), L("Source priority: the manifest wins", "Thứ tự ưu tiên nguồn: manifest thắng")]
      ],
      refl: [
        L("Which shared pin would you sacrifice first if a project needed one more I/O, and what would you lose?", "Nếu dự án cần thêm một I/O, bạn sẽ hy sinh chân dùng chung nào trước, và mất gì?"),
        L("Why is a rule like \"never push-pull on P1.2\" written in the resource map instead of being remembered?", "Vì sao một quy tắc như \"không push-pull trên P1.2\" được ghi vào bản đồ tài nguyên thay vì để nhớ?"),
        L("Eleven pins are clean. Which alternate functions are lost because they only exist on shared pins?", "Có mười một chân sạch. Những chức năng thay thế nào bị mất vì chúng chỉ có trên chân dùng chung?")
      ],
      exer: [
        { lvl: "b", v: L("Copy the 20-pin table (pin number, name, alternate functions) from DS §4.2 by hand.", "Chép tay bảng 20 chân (số chân, tên, chức năng thay thế) từ DS §4.2.") },
        { lvl: "c", v: L("Build your resource map (pin, board connection, header, class, rules) and compare it row by row with the <a href=\"#/analysis/pins\">Pin &amp; Conflict Audit</a>.", "Xây dựng bản đồ tài nguyên của bạn (chân, kết nối trên board, header, loại, quy tắc) và so sánh từng dòng với <a href=\"#/analysis/pins\">Pin &amp; Conflict Audit</a>.") },
        { lvl: "c", v: L("For each alternate function in DS §4.2, mark whether it is usable on the KIT without removing a C29 jumper.", "Với từng chức năng thay thế trong DS §4.2, đánh dấu chức năng nào dùng được trên KIT mà không cần tháo jumper C29.") },
        { lvl: "x", v: L("Write the <code>can_use()</code> check as a table-driven procedure for three cases: LED on P1.5, button on P1.2, a wire to P1.6.", "Viết kiểm tra <code>can_use()</code> dưới dạng thủ tục dựa trên bảng cho ba trường hợp: LED trên P1.5, nút trên P1.2, dây nối vào P1.6.") }
      ]
    },

    /* ================================================================ 01.3 */
    {
      id: "l01-3", num: "01.3", h: 2,
      title: L("The C29 jumper block and the session record", "Khối jumper C29 và bản ghi phiên làm việc"),
      kw: ["C29", "jumper", "VDD1", "GND1", "back-powering", "session record", "UART bridge", "ICP"],
      tools: ["osc"], hw: ["c29", "uartb", "icp", "led2", "c5"], ext: ["osc"], per: [],
      pins: ["P0.6", "P0.7", "P2.0", "P1.6", "P0.2"],
      overview: [
        P("C29 is a jumper block between the CH551 and the MS51. Each jumper cap connects one signal: UART, ICP, power or ground. Remove a cap and that connection is gone. This makes the KIT flexible (a free pin, a shunt for current measurement), but it also means the board state changes with every cap you move. This lesson teaches the seven pairs, a safe order for removing them, and the session record that makes every later measurement reproducible.",
          "C29 là khối jumper giữa CH551 và MS51. Mỗi jumper cap nối một tín hiệu: UART, ICP, nguồn hoặc ground. Tháo cap là kết nối đó mất. Điều này làm KIT linh hoạt (có thêm chân trống, chỗ chèn shunt để đo dòng), nhưng cũng có nghĩa trạng thái board thay đổi theo từng cap bạn di chuyển. Lesson này dạy bảy cặp jumper, thứ tự tháo an toàn, và bản ghi phiên làm việc giúp mọi phép đo sau lặp lại được."),
        FIG("c29", null, L("C29 logical view. Pairs from the schematic; the jumper-block role confirmed by the KIT owner.", "Sơ đồ logic C29. Danh sách cặp từ schematic; vai trò khối jumper do chủ KIT xác nhận."))
      ],
      objectives: [
        L("Name the seven C29 pairs and what each one connects.", "Gọi tên bảy cặp trên C29 và mỗi cặp nối gì."),
        L("Explain back-powering and why signal jumpers come off before the VDD jumper.", "Giải thích hiện tượng back-powering và vì sao jumper tín hiệu phải tháo trước jumper VDD."),
        L("Confirm by measurement that LED2 is on the MS51 side.", "Xác nhận bằng phép đo rằng LED2 nằm phía MS51."),
        L("Keep a session record that fixes the board state for every capture.", "Giữ bản ghi phiên làm việc để cố định trạng thái board cho mọi lần capture.")
      ],
      prereq: { req: ["l01-1", "l01-2"], note: [] },
      scope: [
        { d: "MAN", s: "Jumper Block C29, Power, LED2", p: "", what: L("Pair list, VDD1 supply jumper, LED2 supply net.", "Danh sách cặp, jumper nguồn VDD1, net cấp nguồn LED2.") },
        { d: "SCH", s: "C29", p: "", what: L("Physical pin order of the jumper block.", "Thứ tự chân vật lý của khối jumper.") },
        { d: "DS", s: "8.2.3 I/O DC Characteristics", p: "37", what: L("Table 8.2-5 note 3: a pin above VDD + 0.3 V injects current.", "Table 8.2-5 chú thích 3: chân cao hơn VDD + 0.3 V sẽ có dòng injection.") },
        { d: "DS", s: "8.7 Absolute Maximum Ratings", p: "52", what: L("Table 8.7-1: V<sub>IN</sub> ≤ 5.5 V; Table 8.7-2 note 3: injection current must never be exceeded.", "Table 8.7-1: V<sub>IN</sub> ≤ 5.5 V; Table 8.7-2 chú thích 3: không bao giờ vượt dòng injection.") }
      ],
      hwNote: [P("Default state for the whole course: all seven C29 jumpers fitted. Any lesson that removes one says so in its Hardware Used section.", "Trạng thái mặc định cho toàn khóa: cắm đủ bảy jumper C29. Lesson nào tháo jumper sẽ ghi rõ trong mục Phần cứng sử dụng.")],
      extNote: [],
      theory: [
        H("The seven pairs", "Bảy cặp jumper"),
        TBL([L("Pair", "Cặp"), L("Function", "Chức năng"), L("If removed", "Nếu tháo")], [
          ["CH_RX ↔ P0.6", "UART0 TX → PC", L("No console output; P0.6 becomes a free pin (ADC_CH3)", "Không có output console; P0.6 thành chân trống (ADC_CH3)")],
          ["CH_TX ↔ P0.7", "PC → UART0 RX", L("No console input; P0.7 becomes a free pin (ADC_CH2)", "Không có input console; P0.7 thành chân trống (ADC_CH2)")],
          ["RST ↔ P2.0", L("CH551 resets MS51, ICP entry", "CH551 reset MS51, vào ICP"), L("No ICP programming; SW3 still resets", "Không nạp ICP được; SW3 vẫn reset")],
          ["ICPDA ↔ P1.6", "ICP data", L("No ICP programming", "Không nạp ICP được")],
          ["ICPCK ↔ P0.2", "ICP clock", L("No ICP programming", "Không nạp ICP được")],
          ["VDD ↔ VDD1", L("MS51 supply", "Nguồn MS51"), L("MS51 and LED2 unpowered; position for a current shunt (Ch 24)", "MS51 và LED2 mất nguồn; vị trí chèn shunt đo dòng (Ch 24)")],
          ["GND ↔ GND1", "Ground", L("Never remove while anything is powered", "Không bao giờ tháo khi còn cấp nguồn")]
        ]),
        H("Back-powering", "Back-powering"),
        P("Every MS51 I/O pin has protection structures towards VDD. If the MS51 side is unpowered (VDD1 jumper open) while the CH551 still drives a HIGH on <code>CH_TX</code> or <code>RST</code>, current flows from that signal into the MS51 supply through the protection path. The MS51 then runs partly powered, or not at all, and the injected current is outside what DS §8.7 p52 allows (\"I<sub>INJ(PIN)</sub> must never be exceeded\"). The cure is simple: remove signal jumpers before the VDD jumper, and refit VDD before the signals.",
          "Mỗi chân I/O của MS51 có cấu trúc bảo vệ hướng về VDD. Nếu phía MS51 mất nguồn (jumper VDD1 hở) trong khi CH551 vẫn xuất HIGH trên <code>CH_TX</code> hoặc <code>RST</code>, dòng sẽ chạy từ tín hiệu đó vào nguồn MS51 qua đường bảo vệ. MS51 khi đó chạy với nguồn chập chờn hoặc không chạy, và dòng injection vượt quá mức DS §8.7 p52 cho phép (\"I<sub>INJ(PIN)</sub> must never be exceeded\"). Cách tránh rất đơn giản: tháo jumper tín hiệu trước jumper VDD, và cắm lại VDD trước các tín hiệu."),
        NOTE("bad", L("Never remove GND ↔ GND1", "Không bao giờ tháo GND ↔ GND1"), L("Without a common ground, every signal and the probe ground lose their reference. Treat this jumper as permanent.", "Không có ground chung, mọi tín hiệu và mass của probe đều mất điểm tham chiếu. Coi jumper này là cố định."))
      ],
      fw: [
        P("Firmware cannot see C29, so the session record is the only place the board state lives. Write it before the first capture and update it whenever a cap moves.",
          "Firmware không thấy được C29, nên bản ghi phiên làm việc là nơi duy nhất lưu trạng thái board. Viết nó trước lần capture đầu tiên và cập nhật mỗi khi di chuyển cap."),
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE isolate_ms51_supply           // e.g. to insert a shunt\n  REMOVE jumpers CH_RX, CH_TX, RST, ICPDA, ICPCK\n  REMOVE jumper VDD\n  // ... work ...\n  FIT jumper VDD\n  FIT jumpers RST, ICPDA, ICPCK, CH_TX, CH_RX\n  UPDATE session_record.c29\nEND\n\nRECORD c29_state\n  CH_RX, CH_TX, RST, ICPDA, ICPCK, VDD, GND = FITTED | OPEN\nEND",
          "PROCEDURE isolate_ms51_supply           // vd. để chèn shunt\n  REMOVE jumpers CH_RX, CH_TX, RST, ICPDA, ICPCK\n  REMOVE jumper VDD\n  // ... làm việc ...\n  FIT jumper VDD\n  FIT jumpers RST, ICPDA, ICPCK, CH_TX, CH_RX\n  UPDATE session_record.c29\nEND\n\nRECORD c29_state\n  CH_RX, CH_TX, RST, ICPDA, ICPCK, VDD, GND = FITTED | OPEN\nEND"))
      ],
      elec: [
        P("Why is the VDD jumper a good place for a current shunt? All current into the MS51 side flows through it: the MCU, LED2, and whatever is wired to the MS51 pins. That is also its limit: LED2 alone draws several mA, so the shunt measures MCU + LED2, never the MCU alone (gap <a href=\"#/analysis/gaps/g5\">g5</a>).",
          "Vì sao jumper VDD là chỗ tốt để chèn shunt đo dòng? Toàn bộ dòng vào phía MS51 đều chạy qua nó: MCU, LED2, và mọi thứ nối vào chân MS51. Đó cũng là giới hạn của nó: riêng LED2 đã lấy vài mA, nên shunt đo được MCU + LED2, không bao giờ chỉ riêng MCU (gap <a href=\"#/analysis/gaps/g5\">g5</a>).")
      ],
      meas: [
        TASK({
          title: L("Where is LED2?", "LED2 nằm ở đâu?"), tools: ["osc"],
          setup: L("KIT powered from USB, all jumpers fitted. Oscilloscope CH1 on C5 VDD1, ground on C5 GND1, DC coupling, 1 V/div.", "KIT cấp nguồn từ USB, cắm đủ jumper. Oscilloscope CH1 trên VDD1 của C5, mass ở GND1 của C5, DC coupling, 1 V/div."),
          steps: [
            L("Remove CH_RX, CH_TX, RST, ICPDA and ICPCK (in any order). Record.", "Tháo CH_RX, CH_TX, RST, ICPDA và ICPCK (thứ tự bất kỳ). Ghi lại."),
            L("Remove the VDD jumper. Watch LED2 and VDD1.", "Tháo jumper VDD. Quan sát LED2 và VDD1."),
            L("Refit VDD, then the five signal jumpers. Check that LED2 and VDD1 return.", "Cắm lại VDD, rồi năm jumper tín hiệu. Kiểm tra LED2 và VDD1 trở lại.")
          ],
          expect: L("With the VDD jumper open, LED2 goes off and VDD1 decays: LED2 is on the MS51 side, as the owner stated. LED2 stops conducting below its forward voltage, so the last part of the decay is slow. LED1 behaviour depends on the CH551 and is not specified.",
            "Khi jumper VDD hở, LED2 tắt và VDD1 giảm dần: LED2 nằm phía MS51 như chủ KIT đã xác nhận. LED2 ngừng dẫn khi điện áp thấp hơn điện áp thuận của nó, nên đoạn cuối của quá trình giảm diễn ra chậm. Hành vi của LED1 phụ thuộc CH551, không có đặc tả."),
          record: L("LED2 state and VDD1 for each step; how fast VDD1 decays (it shows the capacitance on VDD1 discharging through LED2).", "Trạng thái LED2 và VDD1 ở từng bước; tốc độ VDD1 giảm (cho thấy tụ trên VDD1 xả qua LED2).")
        })
      ],
      fail: [
        UL([
          L("<strong>VDD jumper removed first.</strong> LED2 may glow dimly or VDD1 may sit at a few volts: the MS51 side is being back-powered through a signal pin. Refit VDD immediately.", "<strong>Tháo jumper VDD trước.</strong> LED2 có thể sáng mờ hoặc VDD1 nằm ở vài volt: phía MS51 đang bị back-power qua một chân tín hiệu. Cắm lại VDD ngay."),
          L("<strong>Lost cap.</strong> A missing RST cap shows up much later as \"programming fails\". The session record catches it at the start.", "<strong>Mất cap.</strong> Thiếu cap RST sẽ lộ ra rất lâu sau dưới dạng \"nạp lỗi\". Bản ghi phiên làm việc phát hiện ngay từ đầu.")
        ])
      ],
      ts: [
        [L("VDD1 is a few volts with the VDD jumper open", "VDD1 còn vài volt khi jumper VDD hở"), L("Which signal jumpers are still fitted", "Jumper tín hiệu nào còn cắm"), L("Back-powering through CH_TX or RST", "Back-power qua CH_TX hoặc RST")],
        [L("No console text", "Không thấy chữ trên console"), L("CH_RX ↔ P0.6 jumper", "Jumper CH_RX ↔ P0.6"), L("Jumper open", "Jumper đang hở")],
        [L("ICP cannot connect", "ICP không kết nối được"), L("RST, ICPDA, ICPCK jumpers", "Jumper RST, ICPDA, ICPCK"), L("One of the three is open", "Một trong ba jumper đang hở")]
      ],
      refl: [
        L("Your measurement showed LED2 going off with the VDD jumper. What else could explain that observation, and how would you rule it out?", "Phép đo cho thấy LED2 tắt khi tháo jumper VDD. Còn cách giải thích nào khác, và bạn loại trừ nó thế nào?"),
        L("Why does the safe order (signals off first, VDD on first) work?", "Vì sao thứ tự an toàn (tháo tín hiệu trước, cắm VDD trước) có tác dụng?"),
        L("Which later chapters will need a jumper removed, and why?", "Những chương nào sau này cần tháo jumper, và vì sao?")
      ],
      exer: [
        { lvl: "b", v: L("Draw C29 from the schematic with the physical pin order and label each pair.", "Vẽ C29 từ schematic theo thứ tự chân vật lý và ghi nhãn từng cặp.") },
        { lvl: "c", v: L("Create your session record template (power source, VDD, C29 state, tools and settings) and fill it for today.", "Tạo mẫu bản ghi phiên làm việc (nguồn cấp, VDD, trạng thái C29, dụng cụ và thiết lập) và điền cho hôm nay.") },
        { lvl: "x", v: L("Measure how long VDD1 takes to fall from its normal value to 3 V after the VDD jumper is removed. Estimate the capacitance on VDD1 from C = I · Δt / ΔV, stating your assumption about the LED2 + MCU current.", "Đo thời gian VDD1 giảm từ giá trị bình thường xuống 3 V sau khi tháo jumper VDD. Ước lượng điện dung trên VDD1 bằng C = I · Δt / ΔV, nêu rõ giả định về dòng LED2 + MCU.") }
      ]
    }
  ]);
})(window.LK);
