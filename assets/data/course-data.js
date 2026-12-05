/*
 * MS51FB9AE Bare-Metal Firmware Course: Curriculum Review data
 * --------------------------------------------------------------
 * Single source of truth for the review website, loaded with a plain
 * <script> tag so it works over file:// (no fetch, no server).
 *
 * Specification: TrainingCourse/training-course-v2.md (the ONLY spec).
 * Source priority (from v2):
 *   1. KIT_VDKv1.0/MS51FB9AE_Hardware_Manifest.md   -> "MAN"
 *   2. MS51 Datasheet Rev 1.03 (+ TRM Rev 1.05)      -> "DS" / "TRM"
 *   3. KIT_VDKv1.0/schematic.png (verification only) -> "SCH"
 *
 * Bilingual text: L(en, vi). Technical terms are never translated.
 * Page numbers are printed "Page N of M" numbers, taken from each PDF's
 * table of contents and spot-checked against page footers.
 */
(function () {
  function L(en, vi) { return { en: en, vi: vi }; }

  window.COURSE = {
    meta: {
      title: "MS51FB9AE Bare-Metal Firmware",
      subtitle: L("Self-contained offline course on KIT_VDK v1.0", "Khóa học offline trên KIT_VDK v1.0"),
      phase: L("Curriculum Review + Part I–IV lessons (draft)", "Curriculum Review + lesson Part I–IV (bản nháp)"),
      version: "0.9-review",
      date: "2026-12-05",
      spec: "TrainingCourse/training-course-v2.md",
      note: L("This version contains the approved Part → Chapter structure, its analysis, and draft lessons for Part I (Ch 01–04), Part II (Ch 05–08), Part III (Ch 09–11) and Part IV (Ch 12–16). Document inconsistencies found while writing are collected in doc-inconsistencies.md. Later Parts are generated one at a time after each review.",
              "Bản này gồm cấu trúc Part → Chapter đã duyệt, phần phân tích, và bản nháp lesson của Part I (Ch 01–04), Part II (Ch 05–08), Part III (Ch 09–11) và Part IV (Ch 12–16). Các mâu thuẫn tài liệu tìm thấy trong lúc soạn được tổng hợp trong doc-inconsistencies.md. Các Part sau được sinh lần lượt sau mỗi lần duyệt.")
    },

    /* ------------------------------------------------------------ sources */
    sources: [
      { id: "SPEC", name: "training-course-v2.md", file: "TrainingCourse/training-course-v2.md", rev: "2026-12-05", role: L("Course specification (the only spec)", "Đặc tả khóa học (đặc tả duy nhất)"), status: "ok" },
      { id: "MAN", name: "MS51FB9AE Hardware Manifest", file: "TrainingCourse/KIT_VDKv1.0/MS51FB9AE_Hardware_Manifest.md", rev: "—", role: L("Priority 1: authoritative KIT hardware", "Ưu tiên 1: mô tả phần cứng KIT chính thức"), status: "ok" },
      { id: "DS", name: "MS51FB9AE/XB9AE/XB9BE Datasheet", file: "Datasheet/DS_MS51FB9AE_MS51XB9AE_MS51XB9BE_EN_Rev1.pdf", rev: "Rev 1.03 (Feb. 8, 2022), 62 pages", role: L("Priority 2: pinout, features, electrical characteristics", "Ưu tiên 2: pinout, tính năng, đặc tính điện"), status: "ok", url: "https://www.nuvoton.com/export/resource-files/DS_MS51FB9AE_MS51XB9AE_MS51XB9BE_EN_Rev1.pdf" },
      { id: "TRM", name: "MS51FB9AE/XB9AE/XB9BE Technical Reference Manual", file: "Datasheet/en-us--TRM_MS51FB9AE_MS51XB9AE_MS51XB9BE_EN_Rev1.05.pdf", rev: "Rev 1.05 (Jan. 20, 2025), 366 pages", role: L("Priority 2: register and bit descriptions (the datasheet has none)", "Ưu tiên 2: mô tả register và bit (datasheet không có)"), status: "warn" },
      { id: "SCH", name: "KIT schematic", file: "TrainingCourse/KIT_VDKv1.0/schematic.png", rev: "Altium export (PNG)", role: L("Priority 3: verification only", "Ưu tiên 3: chỉ dùng để kiểm chứng"), status: "ok" },
      { id: "OWN", name: L("Owner decisions & confirmations", "Quyết định & xác nhận của chủ KIT"), file: "TrainingCourse/training-course-v2.md (PROJECT DECISIONS)", rev: "2026-12-05", role: L("Toolchain, tools and time plan; fills manifest gaps (VDD, C29, ICPCK)", "Toolchain, dụng cụ và kế hoạch thời gian; bổ sung chỗ thiếu của manifest (VDD, C29, ICPCK)"), status: "ok" }
    ],

    /* ------------------------------------------------------------ v2 training focus */
    focus: [
      { id: "dsnav", name: L("Datasheet navigation", "Tra cứu datasheet") },
      { id: "elec", name: L("Electrical understanding", "Hiểu biết điện tử") },
      { id: "reg", name: L("Register programming", "Lập trình register") },
      { id: "meas", name: L("Hardware measurement", "Đo kiểm phần cứng") },
      { id: "debug", name: L("Debugging", "Debugging") },
      { id: "arch", name: L("Firmware architecture", "Kiến trúc firmware") },
      { id: "fault", name: L("Fault handling", "Xử lý lỗi (fault handling)") },
      { id: "res", name: L("Resource planning", "Lập kế hoạch tài nguyên") }
    ],

    /* ------------------------------------------------------------ parts */
    parts: [
      { id: "p1", num: "I", title: L("Board, documents & tools", "Board, tài liệu & công cụ"), summary: L("What is on the KIT, how to read Nuvoton documents, how to build and program, how to measure.", "KIT có gì, cách đọc tài liệu Nuvoton, cách build và nạp, cách đo."), chapters: ["ch01", "ch02", "ch03", "ch04"] },
      { id: "p2", num: "II", title: L("MCU core", "Lõi MCU"), summary: L("The 8051 core, memory spaces, clock, SFR access protection and reset behaviour.", "Lõi 8051, các vùng nhớ, clock, cơ chế bảo vệ truy cập SFR và hành vi reset."), chapters: ["ch05", "ch06", "ch07", "ch08"] },
      { id: "p3", num: "III", title: L("GPIO & electrical interface", "GPIO & giao tiếp điện"), summary: L("Port structure, input conditioning and output loads, with electrical evidence.", "Cấu trúc port, xử lý tín hiệu vào và tải đầu ra, kèm bằng chứng đo điện."), chapters: ["ch09", "ch10", "ch11"] },
      { id: "p4", num: "IV", title: L("Interrupts & timers", "Interrupt & timer"), summary: L("Event handling and time measurement: the backbone of every later chapter.", "Xử lý sự kiện và đo thời gian, nền cho mọi chương sau."), chapters: ["ch12", "ch13", "ch14", "ch15", "ch16"] },
      { id: "p5", num: "V", title: L("Serial communication", "Giao tiếp nối tiếp"), summary: L("UART console, then I2C and SPI with external devices.", "UART console, sau đó I2C và SPI với thiết bị ngoài."), chapters: ["ch17", "ch18", "ch19"] },
      { id: "p6", num: "VI", title: L("Analog & waveform", "Analog & waveform"), summary: L("PWM generation and ADC acquisition.", "Tạo PWM và thu ADC."), chapters: ["ch20", "ch21"] },
      { id: "p7", num: "VII", title: L("Reliability, power & storage", "Độ tin cậy, nguồn & lưu trữ"), summary: L("Watchdog, supply monitoring, low-power operation and non-volatile data.", "Watchdog, giám sát nguồn, chế độ tiết kiệm năng lượng và dữ liệu không mất khi tắt nguồn."), chapters: ["ch22", "ch23", "ch24", "ch25"] },
      { id: "p8", num: "VIII", title: L("Firmware engineering", "Firmware engineering"), summary: L("Drivers, architecture, resource planning, debugging method and system integration.", "Driver, kiến trúc, lập kế hoạch tài nguyên, phương pháp debug và tích hợp hệ thống."), chapters: ["ch26", "ch27", "ch28", "ch29", "ch30"] }
    ],

    /* ------------------------------------------------------------ peripherals (names are technical terms) */
    peripherals: [
      { id: "mem", name: "Memory map (data/idata/xdata/code)", group: "Core", ds: "DS §6.1 p20", trm: "TRM §6.1 p22–31" },
      { id: "clk", name: "Clock: HIRC / LIRC / CLKO", group: "Core", ds: "DS §6.2.1 p21", trm: "TRM §6.2.1 p166" },
      { id: "sfr", name: "SFR page & Timed Access (TA)", group: "Core", ds: "—", trm: "TRM §6.1.6 p31–33" },
      { id: "intc", name: "Interrupt system & priority", group: "Core", ds: "DS §2 p8", trm: "TRM §6.2.4 p184" },
      { id: "gpio", name: "GPIO (PxM1/PxM2, latch/pin)", group: "I/O", ds: "DS §6.4 p23", trm: "TRM §6.4.1–6.4.3 p201–214" },
      { id: "extint", name: "External interrupt INT0/INT1", group: "I/O", ds: "DS §4.2 p16–18", trm: "TRM §6.4.4 p214" },
      { id: "pinint", name: "Pin interrupt", group: "I/O", ds: "DS §2 p10", trm: "TRM §6.4.5 p225" },
      { id: "t01", name: "Timer/Counter 0 & 1", group: "Timer", ds: "DS §6.5.1 p24", trm: "TRM §6.5.1 p231" },
      { id: "t2", name: "Timer2 & Input Capture", group: "Timer", ds: "DS §6.5.2 p24", trm: "TRM §6.5.2 p239" },
      { id: "t3", name: "Timer3", group: "Timer", ds: "DS §6.5.3 p24", trm: "TRM §6.5.3 p254" },
      { id: "wdt", name: "Watchdog Timer (WDT)", group: "Timer", ds: "DS §6.6 p25", trm: "TRM §6.6 p257" },
      { id: "wkt", name: "Self Wake-up Timer (WKT)", group: "Timer", ds: "DS §6.7 p26", trm: "TRM §6.7 p262" },
      { id: "uart0", name: "UART0", group: "Comm", ds: "DS §6.8 p27", trm: "TRM §6.8 p265" },
      { id: "uart1", name: "UART1", group: "Comm", ds: "DS §6.8 p27", trm: "TRM §6.8 p265" },
      { id: "i2c", name: "I2C0", group: "Comm", ds: "DS §6.10 p29", trm: "TRM §6.10 p298" },
      { id: "spi", name: "SPI0", group: "Comm", ds: "DS §6.9 p28", trm: "TRM §6.9 p286" },
      { id: "pwm", name: "PWM0", group: "Analog/Timing", ds: "DS §6.11 p30", trm: "TRM §6.11 p318" },
      { id: "adc", name: "ADC 12-bit", group: "Analog/Timing", ds: "DS §6.12 p31", trm: "TRM §6.12 p341" },
      { id: "iap", name: "IAP / Data Flash / UID", group: "System", ds: "DS §6.3.1 p22", trm: "TRM §6.3 p188–200" },
      { id: "rst", name: "Reset / POR / LVR / BOD", group: "System", ds: "DS §8.4.1 p45", trm: "TRM §6.2.3 p175" },
      { id: "pwr", name: "Idle / Power-down", group: "System", ds: "DS §8.2.1–8.2.2 p35–37", trm: "TRM §6.2.2 p173" }
    ],

    levels: {
      I: { label: L("Introduced", "Giới thiệu"), desc: L("First contact: explained and used minimally.", "Lần đầu gặp: giải thích và dùng ở mức tối thiểu.") },
      P: { label: L("Primary", "Trọng tâm"), desc: L("The chapter that teaches this peripheral.", "Chương dạy chính ngoại vi này.") },
      R: { label: L("Reused", "Dùng lại"), desc: L("Used again or integrated with other modules.", "Dùng lại hoặc tích hợp với module khác.") }
    },

    /* ------------------------------------------------------------ KIT hardware (Hardware Manifest) */
    hardware: [
      { id: "mcu", name: "MS51FB9AE (IC2)", kind: "MCU", conn: "TSSOP20, internal HIRC, FSYS 24 MHz", fw: true, src: "MAN", note: L("Datasheet: HIRC defaults to 16 MHz after reset; 24 MHz is selectable (DS §2 p8). Firmware must switch.", "Datasheet: HIRC mặc định 16 MHz sau reset, có thể chọn 24 MHz (DS §2 p8). Firmware phải tự chuyển.") },
      { id: "ch551", name: "CH551G (IC1)", kind: "USB bridge / ICP", conn: "USB Device, USB-UART bridge, ICP programmer", fw: false, src: "MAN", note: L("MS51 is not connected to USB directly.", "MS51 không nối trực tiếp với USB.") },
      { id: "usb", name: "J1 USB-C", kind: "Connector", conn: "D+/D− → CH551, VBUS → F1, GND", fw: false, src: "MAN", note: L("", "") },
      { id: "f1", name: "F1", kind: "Fuse / power path", conn: "VBUS → F1 → VDD (MS51 + CH551); VDD 4.7–5.0 V", fw: false, src: "MAN+OWN", note: L("Owner: VDD is 4.7–5.0 V depending on the source (PC USB port or adaptor). No regulator is listed, so VDD follows VBUS.", "Chủ KIT: VDD 4.7–5.0 V tùy nguồn cấp (cổng USB máy tính hoặc adaptor). Manifest không liệt kê regulator nên VDD đi theo VBUS.") },
      { id: "led1", name: "LED1 (BUSY)", kind: "LED", conn: "CH551.BUSY → R1 330R → LED1 → GND", fw: false, src: "MAN", note: L("Driven by CH551.", "Do CH551 điều khiển.") },
      { id: "led2", name: "LED2 (POWER)", kind: "LED", conn: "VDD (MS51 side of C29 VDD1↔VDD) → R3 330R → LED2 → GND", fw: false, src: "MAN+OWN", note: L("Owner: LED2 is on the MS51 side of the VDD jumper, so its current (several mA, depending on the undocumented LED forward voltage) is included in any VDD1 current measurement.", "Chủ KIT: LED2 nằm ở phía MS51 của jumper VDD, nên dòng của nó (vài mA, tùy điện áp thuận của LED, chưa có tài liệu) luôn nằm trong mọi phép đo dòng VDD1.") },
      { id: "led3", name: "LED3 (USER)", kind: "LED", conn: "P1.5 → R4 330R → LED3 → GND (active-high)", fw: true, src: "MAN", note: L("P1.5 is also PWM0_CH5 / IC7 / SPI0_SS.", "P1.5 cũng là PWM0_CH5 / IC7 / SPI0_SS.") },
      { id: "sw4", name: "SW4 (USER)", kind: "Button", conn: "P1.2, R6 10K pull-up to VDD, press → GND (active-low)", fw: true, src: "MAN", note: L("P1.2 is also PWM0_CH0 / IC0.", "P1.2 cũng là PWM0_CH0 / IC0.") },
      { id: "sw3", name: "SW3 (P2.0 / nRESET)", kind: "Button", conn: "P2.0, R5 10K pull-up, C8 1 µF to GND, press → GND", fw: true, src: "MAN", note: L("P2.0 is the nRESET pin; it is a GPIO input only when RPD (CONFIG0.2) = 0 (DS §4.2 p18).", "P2.0 là chân nRESET; chỉ là GPIO input khi RPD (CONFIG0.2) = 0 (DS §4.2 p18).") },
      { id: "uartb", name: "UART bridge", kind: "Signal path", conn: "CH551.CH_TX → P0.7 (UART0_RXD), CH551.CH_RX ← P0.6 (UART0_TXD), through C29 jumpers", fw: true, src: "MAN+OWN", note: L("Aliases: N76-TX = P0.6, N76-RX = P0.7. Removing the two C29 UART jumpers disconnects CH551 from P0.6/P0.7.", "Alias: N76-TX = P0.6, N76-RX = P0.7. Tháo hai jumper UART trên C29 sẽ ngắt CH551 khỏi P0.6/P0.7.") },
      { id: "icp", name: "ICP interface", kind: "Signal path", conn: "CH551.ICPDA → P1.6, CH551.ICPCK → P0.2, CH551.RST → MS51.RESET (P2.0), through C29 jumpers", fw: false, src: "MAN+OWN", note: L("Owner confirmed ICPCK_NET = P0.2. Removing the C29 ICP jumpers frees P1.6/P0.2/P2.0 from CH551; they must be refitted to program the MCU.", "Chủ KIT xác nhận ICPCK_NET = P0.2. Tháo các jumper ICP trên C29 sẽ giải phóng P1.6/P0.2/P2.0 khỏi CH551; phải cắm lại khi nạp firmware.") },
      { id: "c5", name: "Header C5", kind: "Header", conn: "P0.5, P0.6, P0.7, P2.0, P3.0, P1.7, GND1, P1.6, VDD1, P1.5", fw: true, src: "MAN+SCH", note: L("Pin list from the manifest; pin order and GND1/VDD1 from SCH.", "Danh sách pin từ manifest; thứ tự chân và GND1/VDD1 lấy từ SCH.") },
      { id: "c6", name: "Header C6", kind: "Header", conn: "P0.4, P0.3, P0.2, P0.1, P0.0, P1.0, P1.1, P1.2, P1.3, P1.4", fw: true, src: "MAN+SCH", note: L("", "") },
      { id: "c29", name: "Header C29 (jumper block)", kind: "Jumper block", conn: "Pairs (SCH): N76-TX↔CH-RX, N76-RX↔CH-TX, P20↔RST, P16↔ICPDA, P02↔ICPCK, VDD1↔VDD, GND1↔GND", fw: false, src: "MAN+SCH+OWN", note: L("Owner: C29 is a jumper block between CH551 and MS51; jumper caps connect or disconnect each signal. Pair list from SCH.", "Chủ KIT: C29 là khối jumper giữa CH551 và MS51; jumper cap dùng để nối hoặc ngắt từng tín hiệu. Danh sách cặp lấy từ SCH.") },
      { id: "clean", name: L("Clean GPIO (11 pins)", "GPIO sạch (11 chân)"), kind: "GPIO", conn: "P0.0, P0.1, P0.3, P0.4, P0.5, P1.0, P1.1, P1.3, P1.4, P1.7, P3.0", fw: true, src: "MAN", note: L("No LED, button, pull-up, capacitor, UART or ICP circuitry on the board.", "Không có LED, nút, pull-up, tụ, UART hay mạch ICP trên board.") },
      { id: "xtal", name: L("External crystal", "Thạch anh ngoài"), kind: "Clock", conn: "present: false", fw: false, src: "MAN", note: L("No external clock source: OSCIN/ECLK is out of scope on this KIT.", "Không có nguồn clock ngoài: OSCIN/ECLK ngoài phạm vi KIT.") }
    ],

    /* Tools and external hardware: v2 requires "measurement tools required" and
       "external hardware" per lesson; v2 does not say which are available. */
    external: [
      { id: "dmm", name: L("Digital multimeter (DMM)", "Đồng hồ vạn năng (DMM)"), kind: "tool", avail: false, note: L("Not in the owner's tool list. DC levels are read with the oscilloscope instead.", "Không có trong danh sách dụng cụ của chủ KIT. Mức DC được đọc bằng oscilloscope.") },
      { id: "la", name: L("Logic analyzer 24 MS/s (Saleae Logic app)", "Logic analyzer 24 MS/s (app Saleae Logic)"), kind: "tool", avail: true, note: L("Owner: 24 MHz sampling, used with the Saleae Logic PC app. Best for long captures and protocol decode (UART, I2C, SPI) of signals up to a few MHz; cannot resolve a 16/24 MHz clock such as CLKO.", "Chủ KIT: lấy mẫu 24 MHz, dùng app Saleae Logic trên PC. Phù hợp nhất cho capture dài và decode giao thức (UART, I2C, SPI) với tín hiệu tới vài MHz; không phân giải được clock 16/24 MHz như CLKO.") },
      { id: "osc", name: L("2-channel oscilloscope, 100 MHz", "Oscilloscope 2 kênh, 100 MHz"), kind: "tool", avail: true, note: L("Owner: 100 MHz, 1 GSa/s, 240 kpts, rise time < 3 ns, 8-bit, 50 mV/div–50 V/div, AC/DC coupling, FFT, X-Y. Channels share a common ground: measure across a component as CH1 − CH2. 240 kpts at 1 GSa/s is only 240 µs, so long events use a slower timebase or the logic analyzer. 8-bit at 50 mV/div gives about 1.6 mV per step.", "Chủ KIT: 100 MHz, 1 GSa/s, 240 kpts, rise time < 3 ns, 8-bit, 50 mV/div–50 V/div, coupling AC/DC, FFT, X-Y. Hai kênh chung mass: đo điện áp trên linh kiện bằng CH1 − CH2. 240 kpts ở 1 GSa/s chỉ được 240 µs, nên sự kiện dài cần timebase chậm hơn hoặc dùng logic analyzer. 8-bit ở 50 mV/div cho bước khoảng 1.6 mV.") },
      { id: "fgen", name: L("Signal generator (built into the oscilloscope)", "Bộ phát sóng (tích hợp trong oscilloscope)"), kind: "tool", avail: true, note: L("Owner: 1 channel, sine up to 10 MHz, square/triangle/sawtooth up to 2 MHz, about 2.5 Vpp, no DC offset. Used as an analog source through a coupling capacitor and a VDD/2 bias divider (cf10). Not connected directly to digital inputs.", "Chủ KIT: 1 kênh, sin tới 10 MHz, vuông/tam giác/răng cưa tới 2 MHz, khoảng 2.5 Vpp, không có DC offset. Dùng làm nguồn analog qua tụ ghép và cầu phân áp bias VDD/2 (cf10). Không nối trực tiếp vào digital input.") },
      { id: "term", name: L("Serial terminal (PC)", "Serial terminal (PC)"), kind: "tool", avail: true, note: L("Through the CH551 USB-UART bridge (C29 UART jumpers fitted).", "Qua USB-UART của CH551 (cắm jumper UART trên C29).") },
      { id: "prog", name: L("Hung Cuong ISP Prog v6 (PC)", "Hung Cuong ISP Prog v6 (PC)"), kind: "tool", avail: true, note: L("Owner: PC software that drives the CH551 ICP programmer. Needs the C29 ICP jumpers fitted.", "Chủ KIT: phần mềm PC điều khiển mạch nạp ICP CH551. Cần cắm jumper ICP trên C29.") },
      { id: "psu", name: L("Adjustable power supply", "Nguồn điều chỉnh được"), kind: "tool", avail: false, note: L("Not in the owner's tool list: BOD trip points (4.4 V and below) cannot be reached in a controlled way.", "Không có trong danh sách dụng cụ: không thể hạ VDD có kiểm soát tới ngưỡng BOD (4.4 V trở xuống).") },
      { id: "amm", name: L("µA current meter", "Máy đo dòng µA"), kind: "tool", avail: false, note: L("Not in the owner's tool list. A shunt in the C29 VDD1↔VDD position read by the oscilloscope resolves mA-level currents only, and LED2 adds several mA on that side.", "Không có trong danh sách dụng cụ. Shunt ở vị trí jumper VDD1↔VDD đọc bằng oscilloscope chỉ phân giải được dòng mức mA, và LED2 cộng thêm vài mA ở phía đó.") },
      { id: "wire", name: L("Jumper wires", "Dây jumper"), kind: "hw", note: L("Loopback from an MS51 timer/PWM output to INT0/INT1, T0/T1, IC and STADC inputs: the digital pulse source for this KIT.", "Loopback từ output timer/PWM của MS51 sang input INT0/INT1, T0/T1, IC và STADC: nguồn xung số cho KIT này.") },
      { id: "rc", name: L("R, C, LEDs, breadboard", "R, C, LED, breadboard"), kind: "hw", note: L("RC filters, extra loads, complementary PWM LEDs, shunt resistors, and the coupling capacitor + bias divider for generator signals.", "RC filter, tải thêm, LED cho PWM complementary, điện trở shunt, và tụ ghép + cầu phân áp bias cho tín hiệu từ bộ phát sóng.") },
      { id: "pot", name: "Potentiometer", kind: "hw", note: L("Analog source for the ADC (not on the KIT).", "Nguồn analog cho ADC (KIT không có).") },
      { id: "i2cdev", name: L("I2C module (EEPROM / RTC / sensor)", "Module I2C (EEPROM / RTC / cảm biến)"), kind: "hw", note: L("No I2C device and no pull-ups on P1.3/P1.4 on the KIT.", "KIT không có thiết bị I2C và không có pull-up trên P1.3/P1.4.") },
      { id: "spidev", name: L("SPI device (e.g. SPI Flash)", "Thiết bị SPI (vd. SPI Flash)"), kind: "hw", note: L("Check logic level against KIT VDD.", "Cần kiểm tra mức logic so với VDD của KIT.") }
    ],

    /* ------------------------------------------------------------ TSSOP20 pin audit */
    /* pin# + alternate functions: DS §4.2 p16–18. board/header/class: manifest. */
    pins: [
      { pin: 1, name: "P0.5", af: ["PWM0_CH2", "IC6", "T0", "ADC_CH4"], board: "—", hdr: ["C5"], cls: "clean", rules: [] },
      { pin: 2, name: "P0.6", af: ["UART0_TXD", "ADC_CH3"], board: "CH551.CH_RX (N76-TX)", hdr: ["C5", "C29"], cls: "shared", rules: [L("Reserved for the UART0 TX console", "Dành cho UART0 TX console"), L("ADC_CH3 usable only with the C29 TX jumper removed (no console then)", "Chỉ dùng được ADC_CH3 khi tháo jumper TX trên C29 (khi đó mất console)")] },
      { pin: 3, name: "P0.7", af: ["UART0_RXD", "ADC_CH2"], board: "CH551.CH_TX (N76-RX)", hdr: ["C5", "C29"], cls: "shared", rules: [L("Never an output while the C29 RX jumper is fitted: CH551 TX drives this pin", "Không cấu hình output khi cắm jumper RX trên C29: CH551 TX đang lái chân này"), L("ADC_CH2 usable only with the C29 RX jumper removed (no console then)", "Chỉ dùng được ADC_CH2 khi tháo jumper RX trên C29 (khi đó mất console)")] },
      { pin: 4, name: "P2.0", af: ["nRESET"], board: "SW3 + R5 10K pull-up + C8 1 µF; CH551.RST → RESET", hdr: ["C5", "C29"], cls: "shared", rules: [L("nRESET by default; input only when RPD (CONFIG0.2) = 0", "Mặc định là nRESET; chỉ là input khi RPD (CONFIG0.2) = 0"), L("C8 1 µF with 10K gives a slow RC edge", "C8 1 µF cùng 10K tạo cạnh RC chậm"), L("⚠ Effect of RPD = 0 on ICP not verified", "⚠ Ảnh hưởng của RPD = 0 tới ICP chưa xác minh")] },
      { pin: 5, name: "P3.0", af: ["INT0", "OSCIN", "ADC_CH1"], board: "—", hdr: ["C5"], cls: "clean", rules: [L("OSCIN unused (no external clock)", "OSCIN không dùng (không có clock ngoài)")] },
      { pin: 6, name: "P1.7", af: ["INT1", "ADC_CH0"], board: "—", hdr: ["C5"], cls: "clean", rules: [] },
      { pin: 7, name: "VSS", af: [], board: "GND", hdr: [], cls: "power", rules: [] },
      { pin: 8, name: "P1.6", af: ["ICPDA/OCDDA", "UART1_TXD", "[I2C0_SDA]"], board: "CH551.ICPDA", hdr: ["C5", "C4", "C29"], cls: "shared", rules: [L("ICP programming pin: avoid in normal lessons", "Chân nạp ICP: tránh dùng trong lesson thường"), L("UART1_TXD and the I2C remap collide with ICP", "UART1_TXD và I2C remap trùng chân ICP"), L("⚠ MAN lists Header C4, SCH does not show P16 on C4", "⚠ MAN ghi Header C4, SCH không thấy P16 trên C4")] },
      { pin: 9, name: "VDD", af: [], board: "VDD (VBUS via F1)", hdr: [], cls: "power", rules: [] },
      { pin: 10, name: "P1.5", af: ["PWM0_CH5", "IC7", "SPI0_SS"], board: "LED3 via R4 330R → GND", hdr: ["C5"], cls: "shared", rules: [L("The LED is a load on the pin: matters as input/SS", "LED là tải trên chân, ảnh hưởng khi dùng làm input/SS"), L("SPI0_SS in slave mode is pulled down by the LED", "SPI0_SS ở slave mode bị LED kéo xuống")] },
      { pin: 11, name: "P1.4", af: ["PWM0_CH1", "I2C0_SDA", "PWM0_BRAKE"], board: "—", hdr: ["C6"], cls: "clean", rules: [L("I2C0_SDA and PWM0_BRAKE are mutually exclusive", "I2C0_SDA và PWM0_BRAKE loại trừ nhau")] },
      { pin: 12, name: "P1.3", af: ["I2C0_SCL", "[STADC]"], board: "—", hdr: ["C6"], cls: "clean", rules: [] },
      { pin: 13, name: "P1.2", af: ["PWM0_CH0", "IC0"], board: "SW4 → GND, R6 10K pull-up", hdr: ["C6"], cls: "shared", rules: [L("NEVER push-pull/PWM output: pressing SW4 shorts a HIGH output to GND", "CẤM push-pull/PWM output: nhấn SW4 sẽ chập output HIGH xuống GND"), L("IC0 lets Timer2 capture SW4 bounce directly", "IC0 cho phép Timer2 capture trực tiếp bounce của SW4")] },
      { pin: 14, name: "P1.1", af: ["PWM0_CH1", "IC1", "ADC_CH7", "CLKO"], board: "—", hdr: ["C6"], cls: "clean", rules: [L("CLKO excludes ADC_CH7/PWM0_CH1 on the same pin", "CLKO loại trừ ADC_CH7/PWM0_CH1 trên cùng chân")] },
      { pin: 15, name: "P1.0", af: ["PWM0_CH2", "IC2", "SPI0_CLK"], board: "—", hdr: ["C6"], cls: "clean", rules: [] },
      { pin: 16, name: "P0.0", af: ["PWM0_CH3", "IC3", "SPI0_MOSI", "T1"], board: "—", hdr: ["C6"], cls: "clean", rules: [] },
      { pin: 17, name: "P0.1", af: ["PWM0_CH4", "IC4", "SPI0_MISO"], board: "—", hdr: ["C6"], cls: "clean", rules: [] },
      { pin: 18, name: "P0.2", af: ["ICPCK/OCDCK", "UART1_RXD", "[I2C0_SCL]"], board: "CH551.ICPCK via C29", hdr: ["C6", "C29"], cls: "shared", rules: [L("ICP clock pin: avoid in normal lessons", "Chân clock ICP: tránh dùng trong lesson thường"), L("UART1_RXD and the I2C remap collide with ICP", "UART1_RXD và I2C remap trùng chân ICP")] },
      { pin: 19, name: "P0.3", af: ["PWM0_CH5", "IC5", "ADC_CH6"], board: "—", hdr: ["C6"], cls: "clean", rules: [] },
      { pin: 20, name: "P0.4", af: ["PWM0_CH3", "IC3", "ADC_CH5", "STADC"], board: "—", hdr: ["C6"], cls: "clean", rules: [] }
    ],

    conflicts: [
      { id: "cf1", sev: "high", pins: ["P1.2"], title: L("SW4 vs push-pull/PWM0_CH0 output", "SW4 với output push-pull/PWM0_CH0"), detail: L("SW4 connects P1.2 straight to GND when pressed. A HIGH push-pull output or PWM0_CH0 would be shorted to GND.", "Khi nhấn, SW4 nối thẳng P1.2 xuống GND. Nếu P1.2 là push-pull output HIGH hoặc PWM0_CH0 thì output sẽ bị chập xuống GND."), rule: L("P1.2 is input-only or quasi only. PWM0_CH0, and therefore the complementary pair 0/1, is unusable on this KIT.", "P1.2 chỉ dùng input-only hoặc quasi. PWM0_CH0, và vì vậy cặp complementary 0/1, không dùng trên KIT.") },
      { id: "cf2", sev: "high", pins: ["P0.7"], title: L("UART0_RXD driven by CH551", "UART0_RXD do CH551 lái"), detail: L("CH551.CH_TX drives P0.7 through the C29 RX jumper. A push-pull output on P0.7 would fight it.", "CH551.CH_TX lái P0.7 qua jumper RX trên C29. Nếu P0.7 là push-pull output thì hai output sẽ tranh chấp."), rule: L("Keep P0.7 as input/UART RX while the jumper is fitted. Failure-case demos never use output contention or shorts.", "Giữ P0.7 là input/UART RX khi cắm jumper. Bài minh họa lỗi không được dùng tranh chấp output hay chập mạch.") },
      { id: "cf3", sev: "high", pins: ["P1.6", "P0.2", "P2.0"], title: L("ICP programming pins", "Chân ICP (nạp firmware)"), detail: L("P1.6 = ICPDA, P0.2 = ICPCK, P2.0 = nRESET, all through C29 jumpers. UART1 (P1.6/P0.2) and the I2C remap [P0.2/P1.6] sit on these pins.", "P1.6 = ICPDA, P0.2 = ICPCK, P2.0 = nRESET, đều qua jumper C29. UART1 (P1.6/P0.2) và I2C remap [P0.2/P1.6] nằm trên các chân này."), rule: L("Core chapters keep the ICP jumpers fitted and do not use UART1 or the I2C remap. Removing the jumpers frees the pins, but they must be refitted for every programming cycle.", "Các chương cốt lõi giữ jumper ICP và không dùng UART1 hay I2C remap. Tháo jumper sẽ giải phóng chân, nhưng phải cắm lại mỗi lần nạp.") },
      { id: "cf4", sev: "med", pins: ["P0.6", "P0.7"], title: L("ADC_CH2/CH3 vs UART0 console", "ADC_CH2/CH3 trùng UART0 console"), detail: L("The UART0 console occupies P0.6 and P0.7.", "Console UART0 chiếm P0.6 và P0.7."), rule: L("Use ADC CH0, CH1, CH4–CH7 and VBG while the console is used. CH2/CH3 need the C29 UART jumpers removed.", "Khi dùng console, ADC chỉ dùng CH0, CH1, CH4–CH7 và VBG. CH2/CH3 cần tháo jumper UART trên C29.") },
      { id: "cf5", sev: "med", pins: ["P1.5"], title: L("LED3 vs SPI0_SS / IC7", "LED3 với SPI0_SS / IC7"), detail: L("LED3 + R4 load P1.5 to GND. In SPI slave mode SS is an input and sees that load.", "LED3 cùng R4 là tải xuống GND trên P1.5. Ở SPI slave mode, SS là input và chịu tải này."), rule: L("SPI master mode only, CS on a clean GPIO. IC7 only if the LED load is acceptable.", "SPI chỉ dùng master mode, CS bằng GPIO sạch. IC7 chỉ dùng khi chấp nhận tải LED.") },
      { id: "cf6", sev: "med", pins: ["P1.4"], title: L("I2C0_SDA vs PWM0_BRAKE", "I2C0_SDA với PWM0_BRAKE"), detail: L("Same pin.", "Cùng một chân."), rule: L("Never run a brake demo together with I2C.", "Không chạy bài brake đồng thời với I2C.") },
      { id: "cf7", sev: "low", pins: ["P1.1"], title: L("CLKO vs ADC_CH7 / PWM0_CH1", "CLKO với ADC_CH7 / PWM0_CH1"), detail: L("Same pin.", "Cùng một chân."), rule: L("Separate their use in time (different chapters).", "Tách thời điểm sử dụng theo chương.") },
      { id: "cf8", sev: "low", pins: ["P0.0", "P0.4"], title: L("PWM0_CH3 / IC3 have two pin options", "PWM0_CH3 / IC3 có hai lựa chọn chân"), detail: L("The DS calls this an exclusive choice, not a duplicate function.", "DS ghi đây là lựa chọn loại trừ (exclusive choice), không phải hai chức năng riêng."), rule: L("Every lesson states the selected pin.", "Mỗi lesson phải ghi rõ chân được chọn.") },
      { id: "cf9", sev: "med", pins: ["P2.0"], title: L("SW3 is a reset button, not a GPIO button", "SW3 là nút reset, không phải nút GPIO"), detail: L("P2.0 is nRESET by default with a 10K/1 µF RC; CH551.RST also drives it.", "P2.0 mặc định là nRESET, có mạch RC 10K/1 µF; CH551.RST cũng lái chân này."), rule: L("SW3 is used only as an external reset source (Ch 08). Not a user button.", "SW3 chỉ dùng làm nguồn external reset (Ch 08). Không dùng làm user button.") },
      { id: "cf10", sev: "high", pins: [], title: L("Signal generator output has no DC offset", "Output bộ phát sóng không có DC offset"), detail: L("The generator gives about 2.5 Vpp with no DC offset. Owner: the output is symmetric around 0 V, so it swings to about −1.25 V, outside the absolute-maximum ratings (DS §8.7 p52), and its high level is well below VDD.", "Bộ phát sóng cho khoảng 2.5 Vpp và không có DC offset. Chủ KIT: output đối xứng quanh 0 V, nên tín hiệu xuống khoảng −1.25 V, ngoài giới hạn absolute maximum (DS §8.7 p52), và mức cao thấp hơn nhiều so với VDD."), rule: L("Never connect the generator directly to an MS51 pin. Analog use: coupling capacitor + VDD/2 bias divider + series resistor, checked on the oscilloscope first. Digital pulses come from another MS51 output through a jumper wire.", "Không bao giờ nối thẳng bộ phát sóng vào chân MS51. Dùng analog: tụ ghép + cầu phân áp bias VDD/2 + điện trở nối tiếp, kiểm tra trên oscilloscope trước. Xung số lấy từ output khác của MS51 qua dây jumper.") },
    ],

    /* ------------------------------------------------------------ MS51 capability coverage */
    /* st: full | part | ext | out */
    capabilities: [
      { cap: "HIRC 16/24 MHz, FSYS selection", per: "clk", st: "full", ch: ["ch06"], why: L("Verified through CLKO on P1.1 with the oscilloscope.", "Kiểm chứng qua CLKO trên P1.1 bằng oscilloscope.") },
      { cap: "LIRC 10 kHz", per: "clk", st: "full", ch: ["ch06", "ch22", "ch24"], why: L("Measured indirectly through WDT/WKT periods.", "Đo gián tiếp qua chu kỳ WDT/WKT.") },
      { cap: "External clock (ECLK/OSCIN)", per: "clk", st: "out", ch: [], why: L("MAN: no crystal or external clock source.", "MAN: không có thạch anh hay nguồn clock ngoài.") },
      { cap: "CLKO system clock output", per: "clk", st: "full", ch: ["ch04", "ch06"], why: L("P1.1 on header C6; measured with the 100 MHz oscilloscope (beyond the 24 MS/s logic analyzer).", "P1.1 trên header C6; đo bằng oscilloscope 100 MHz (vượt khả năng logic analyzer 24 MS/s).") },
      { cap: "SFR page / Timed Access", per: "sfr", st: "full", ch: ["ch07"], why: L("Pure firmware; observable through pin behaviour.", "Thuần firmware; quan sát được qua hành vi pin.") },
      { cap: "Memory spaces data/idata/xdata/code", per: "mem", st: "full", ch: ["ch05"], why: "" },
      { cap: "Dual DPTR", per: "mem", st: "full", ch: ["ch05"], why: L("DS §2 p8.", "DS §2 p8.") },
      { cap: "GPIO 4 modes", per: "gpio", st: "full", ch: ["ch09"], why: L("LED3, SW4 and clean pins.", "LED3, SW4 và các chân sạch.") },
      { cap: "Schmitt / TTL input", per: "gpio", st: "full", ch: ["ch10"], why: L("SW4 bounce is a natural slow/noisy source.", "Bounce của SW4 là nguồn tín hiệu chậm/nhiễu tự nhiên.") },
      { cap: "Internal pull-up / pull-down in input mode", per: "gpio", st: "part", ch: ["ch10"], why: L("Claimed in the feature list (DS p10), but no register enables it except P20UP for P2.0 (M18). Ch 10 uses the quasi very weak pull-up and external resistors.", "Có trong danh sách tính năng (DS p10), nhưng không register nào bật được, trừ P20UP cho P2.0 (M18). Ch 10 dùng very weak pull-up của quasi và điện trở ngoài.") },
      { cap: "Pin interrupt (edge/level)", per: "pinint", st: "full", ch: ["ch13", "ch24"], why: L("SW4 on P1.2.", "SW4 trên P1.2.") },
      { cap: "INT0 / INT1", per: "extint", st: "ext", ch: ["ch13"], why: L("P3.0/P1.7 are clean; drive them with a jumper wire from another MS51 output (e.g. a timer toggle).", "P3.0/P1.7 sạch; cấp tín hiệu bằng dây jumper từ output khác của MS51 (vd. timer toggle).") },
      { cap: "Interrupt priority (4 levels)", per: "intc", st: "full", ch: ["ch12"], why: "" },
      { cap: "Timer0/1 timer mode + toggle output", per: "t01", st: "full", ch: ["ch14"], why: L("T0 toggle on P0.5, T1 toggle on P0.0.", "T0 toggle trên P0.5, T1 toggle trên P0.0.") },
      { cap: "Timer0/1 counter mode", per: "t01", st: "ext", ch: ["ch14"], why: L("Pulse source: loopback wire from a PWM or timer-toggle output.", "Nguồn xung: dây loopback từ output PWM hoặc timer toggle.") },
      { cap: "Timer2 compare / auto-reload", per: "t2", st: "full", ch: ["ch15"], why: "" },
      { cap: "Timer2 input capture (9 pins)", per: "t2", st: "full", ch: ["ch15"], why: L("IC0 = SW4 (P1.2): real bounce can be captured.", "IC0 = SW4 (P1.2): capture được bounce thật.") },
      { cap: "Timer3 auto-reload / baud source", per: "t3", st: "full", ch: ["ch16", "ch17"], why: "" },
      { cap: "UART0 full-duplex", per: "uart0", st: "full", ch: ["ch17"], why: L("Through the CH551 USB-UART bridge.", "Qua USB-UART của CH551.") },
      { cap: "UART0 TX/RX swap (UART0PX)", per: "uart0", st: "out", ch: [], why: L("Swapping would make P0.7 an output against CH551 TX.", "Đổi TX/RX sẽ biến P0.7 thành output, tranh chấp với CH551 TX.") },
      { cap: "UART1", per: "uart1", st: "part", ch: ["ch17"], why: L("Pins P1.6/P0.2 are the ICP pins: analysed only (usable with the C29 ICP jumpers removed, refitted to program).", "Chân P1.6/P0.2 là chân ICP: chỉ phân tích (dùng được khi tháo jumper ICP trên C29, cắm lại khi nạp).") },
      { cap: "I2C0 master 100/400 kbps", per: "i2c", st: "ext", ch: ["ch18"], why: L("Needs an I2C module and external pull-ups on P1.3/P1.4.", "Cần module I2C và pull-up ngoài trên P1.3/P1.4.") },
      { cap: "I2C0 slave", per: "i2c", st: "out", ch: [], why: L("Needs an external master (e.g. a second KIT).", "Cần master ngoài, ví dụ KIT thứ hai.") },
      { cap: "I2C remap [P0.2/P1.6]", per: "i2c", st: "out", ch: [], why: L("Collides with ICP.", "Trùng chân ICP.") },
      { cap: "SPI0 master", per: "spi", st: "ext", ch: ["ch19"], why: L("Needs an external SPI device; CS on a clean GPIO.", "Cần thiết bị SPI ngoài; CS bằng GPIO sạch.") },
      { cap: "SPI0 slave", per: "spi", st: "out", ch: [], why: L("SS = P1.5 is loaded by LED3; needs an external master.", "SS = P1.5 bị LED3 làm tải; cần master ngoài.") },
      { cap: "PWM0 independent mode", per: "pwm", st: "full", ch: ["ch20"], why: L("LED3 = PWM0_CH5, plus clean pins.", "LED3 = PWM0_CH5, cùng các chân sạch.") },
      { cap: "PWM0 complementary + dead-time", per: "pwm", st: "part", ch: ["ch20"], why: L("Pairs 2/3 and 4/5 usable; pair 0/1 lost because CH0 exists only on P1.2 (SW4).", "Cặp 2/3 và 4/5 dùng được; mất cặp 0/1 vì CH0 chỉ có trên P1.2 (SW4).") },
      { cap: "PWM0 brake", per: "pwm", st: "ext", ch: ["ch20"], why: L("PWM0_BRAKE on P1.4 needs an external signal; shares the pin with I2C0_SDA.", "PWM0_BRAKE trên P1.4 cần tín hiệu ngoài; dùng chung chân với I2C0_SDA.") },
      { cap: "PWM → ADC trigger", per: "pwm", st: "full", ch: ["ch21"], why: L("Internal; observed with a debug marker.", "Tín hiệu nội; quan sát bằng debug marker.") },
      { cap: "ADC 12-bit, 8 channels", per: "adc", st: "part", ch: ["ch21"], why: L("6/8 channels while the console is used (CH2/CH3 = UART0 pins); analog source: potentiometer, or the generator through a bias network.", "6/8 kênh khi dùng console (CH2/CH3 = chân UART0); nguồn analog: potentiometer, hoặc bộ phát sóng qua mạch bias.") },
      { cap: "ADC internal VBG channel", per: "adc", st: "full", ch: ["ch21", "ch23"], why: "" },
      { cap: "ADC external trigger STADC", per: "adc", st: "ext", ch: ["ch21"], why: L("P0.4 or [P1.3], edge from another MS51 output through a jumper wire.", "P0.4 hoặc [P1.3], cạnh lấy từ output khác của MS51 qua dây jumper.") },
      { cap: "IAP Data Flash (128 B pages)", per: "iap", st: "full", ch: ["ch25"], why: "" },
      { cap: "UID / UCID read", per: "iap", st: "full", ch: ["ch25"], why: L("TRM §6.3.4 p200.", "TRM §6.3.4 p200.") },
      { cap: "LDROM / ISP boot", per: "iap", st: "part", ch: ["ch03"], why: L("Explained as a boot option; the KIT programs through ICP (CH551).", "Giải thích như một lựa chọn boot; KIT nạp qua ICP (CH551).") },
      { cap: "OCD (On-Chip Debugger)", per: "iap", st: "out", ch: [], why: L("The manifest describes ICP only, no OCD tool.", "Manifest chỉ mô tả ICP, không có công cụ OCD.") },
      { cap: "WDT reset / interrupt", per: "wdt", st: "full", ch: ["ch22"], why: "" },
      { cap: "WKT", per: "wkt", st: "full", ch: ["ch24"], why: "" },
      { cap: "External reset (nRESET)", per: "rst", st: "full", ch: ["ch08"], why: L("SW3 + RC on P2.0.", "SW3 + RC trên P2.0.") },
      { cap: "Software reset & reset-cause flags", per: "rst", st: "full", ch: ["ch08", "ch29"], why: "" },
      { cap: "BOD (4 levels) / LVR / POR", per: "rst", st: "part", ch: ["ch23"], why: L("VDD is 4.7–5.0 V and no adjustable supply is available: BOD is configured and analysed, not triggered.", "VDD 4.7–5.0 V và không có nguồn điều chỉnh được: BOD được cấu hình và phân tích, không kích thật.") },
      { cap: "Idle / Power-down + wake-up", per: "pwr", st: "full", ch: ["ch24"], why: L("Wake by SW4 (pin interrupt) and WKT, timed with a marker.", "Wake bằng SW4 (pin interrupt) và WKT, đo thời gian bằng marker.") },
      { cap: "Low-power current measurement", per: "pwr", st: "part", ch: ["ch24"], why: L("A shunt in the C29 VDD1↔VDD position shows mA-level run/Idle current, but LED2 (several mA) is on the same side and the oscilloscope cannot resolve µA: Power-down current cannot be measured on this KIT.", "Shunt ở vị trí jumper VDD1↔VDD cho thấy dòng mức mA khi chạy/Idle, nhưng LED2 (vài mA) cùng phía và oscilloscope không phân giải được µA: không đo được dòng Power-down trên KIT này.") }
    ],

    /* ------------------------------------------------------------ chapters */
    chapters: {
      ch01: {
        num: "01", w: 0.5, part: "p1", title: L("KIT orientation & hardware inventory", "Làm quen KIT & kiểm kê phần cứng"),
        scope: L("Power path, USB bridge, ICP, user LED/buttons, headers and clean pins; the first resource map of the board.", "Đường nguồn, USB bridge, ICP, LED/nút người dùng, header và chân sạch: bản đồ tài nguyên đầu tiên của board."),
        objectives: [L("Trace every on-board connection from the hardware description to the MCU pin.", "Lần theo mọi kết nối trên board, từ mô tả phần cứng tới chân MCU."), L("Separate package pins, board-connected pins and header-only pins.", "Phân biệt chân trên package, chân đã nối linh kiện và chân chỉ ra header."), L("Measure VDD on each power source and record the C29 jumper settings.", "Đo VDD với từng nguồn cấp và ghi lại cấu hình jumper C29.")],
        prereq: [], soft: [], focus: ["dsnav", "elec", "res"],
        hw: ["mcu", "ch551", "usb", "f1", "led1", "led2", "led3", "sw4", "sw3", "c5", "c6", "c29"], ext: ["osc"], tools: ["osc"], per: {},
        refs: [{ d: "DS", s: "4.1.1 TSSOP 20-pin Pin Diagram", p: "13" }, { d: "DS", s: "4.2 Pin Description", p: "16–18" }, { d: "DS", s: "7.1 Power Supply Scheme", p: "32" }, { d: "DS", s: "7.2 Peripheral Application Scheme", p: "33" }],
        risks: [L("VDD is 4.7–5.0 V depending on the source: record the source with every measurement.", "VDD 4.7–5.0 V tùy nguồn cấp: ghi lại nguồn cấp kèm mọi phép đo."), L("C29 jumper caps change what is connected: record their state at the start of every session.", "Jumper cap trên C29 thay đổi kết nối: ghi trạng thái jumper ở đầu mỗi buổi.")],
        kw: ["KIT", "pinout", "TSSOP20", "header", "power path", "CH551", "VDD"]
      },
      ch02: {
        num: "02", w: 0.5, part: "p1", title: L("Navigating the datasheet & TRM", "Tra cứu datasheet & TRM"),
        scope: L("How Nuvoton documents are organised: feature summary, pin description, SFR map, register descriptions, electrical tables, and which document answers which question.", "Cách tổ chức tài liệu Nuvoton: tóm tắt tính năng, pin description, bản đồ SFR, mô tả register, bảng đặc tính điện, và tài liệu nào trả lời câu hỏi nào."),
        objectives: [L("Find any register, bit and reset value from its name.", "Tìm được bất kỳ register, bit và reset value nào từ tên của nó."), L("Distinguish typical, minimum/maximum and absolute-maximum values.", "Phân biệt giá trị điển hình, min/max và absolute maximum."), L("Record a source reference (document, revision, section, page) for every fact.", "Ghi nguồn (tài liệu, revision, mục, trang) cho mọi thông số.")],
        prereq: ["ch01"], soft: [], focus: ["dsnav"],
        hw: [], ext: [], tools: [], per: {},
        refs: [{ d: "DS", s: "3.2 Selection Guide", p: "11" }, { d: "DS", s: "8 Electrical Characteristics", p: "34" }, { d: "DS", s: "8.7 Absolute Maximum Ratings", p: "52" }, { d: "TRM", s: "6.1.6 Special Function Register (SFR)", p: "31" }],
        risks: [L("The datasheet has no register descriptions: register facts come from the TRM.", "Datasheet không có mô tả register: thông tin register lấy từ TRM.")],
        kw: ["datasheet", "TRM", "SFR map", "reset value", "electrical characteristics", "absolute maximum"]
      },
      ch03: {
        num: "03", w: 1, part: "p1", title: L("Toolchain, build & ICP programming", "Toolchain, build & nạp qua ICP"),
        scope: L("SDCC: compiler options, startup code, memory models, HEX output; programming through the CH551 ICP (C29 ICP jumpers fitted); boot options (APROM/LDROM) and CONFIG bytes as they affect programming.", "SDCC: tùy chọn compiler, startup code, memory model, file HEX; nạp qua ICP của CH551 (cắm jumper ICP trên C29); các lựa chọn boot (APROM/LDROM) và CONFIG bytes trong phạm vi ảnh hưởng tới việc nạp."),
        objectives: [L("Build a minimal image and explain each output file.", "Build một image tối thiểu và giải thích từng file đầu ra."), L("Program the MCU through ICP and confirm a first observable pin change.", "Nạp MCU qua ICP và xác nhận lần thay đổi pin đầu tiên quan sát được."), L("Explain which CONFIG settings can lock you out of the chip.", "Giải thích thiết lập CONFIG nào có thể khiến không nạp lại được chip.")],
        prereq: ["ch01"], soft: ["ch02"], focus: ["reg", "debug"],
        hw: ["mcu", "ch551", "icp", "led3"], ext: ["prog", "la"], tools: ["prog", "la"], per: { gpio: "I", iap: "I" },
        refs: [{ d: "DS", s: "6.3 Flash Memory Control", p: "22" }, { d: "TRM", s: "6.1.4 Config Bytes", p: "24" }, { d: "TRM", s: "6.3.2 In-Circuit-Programming (ICP)", p: "198" }],
        risks: [L("Hung Cuong ISP Prog v6 needs the C29 ICP jumpers fitted.", "Hung Cuong ISP Prog v6 cần cắm jumper ICP trên C29."), L("Wrong CONFIG bytes can disable reset or lock the chip: review them before every programming cycle.", "CONFIG bytes sai có thể tắt reset hoặc khóa chip: kiểm tra trước mỗi lần nạp.")],
        kw: ["toolchain", "SDCC", "Hung Cuong ISP Prog", "compiler", "HEX", "ICP", "CONFIG", "LDROM", "APROM", "startup"]
      },
      ch04: {
        num: "04", w: 1, part: "p1", title: L("Measurement fundamentals", "Nền tảng đo kiểm"),
        scope: L("Logic analyzer (24 MS/s, Saleae Logic app) and 2-channel common-ground oscilloscope with built-in generator: probing, ground, sample rate, trigger, bandwidth, the limits of each tool; using a GPIO as a debug marker.", "Logic analyzer (24 MS/s, app Saleae Logic) và oscilloscope 2 kênh chung mass có bộ phát sóng: cách đặt probe, ground, sample rate, trigger, bandwidth, giới hạn của từng công cụ; dùng GPIO làm debug marker."),
        objectives: [L("Choose the right tool for a logic, timing or analog question.", "Chọn đúng công cụ cho câu hỏi về logic, timing hay analog."), L("Set sample rate and trigger so that a capture is trustworthy.", "Đặt sample rate và trigger để capture đáng tin cậy."), L("State what a measurement did not prove.", "Nêu rõ phép đo chưa chứng minh được điều gì.")],
        prereq: ["ch01"], soft: ["ch03"], focus: ["meas", "elec"],
        hw: ["led3", "clean"], ext: ["la", "osc", "fgen"], tools: ["la", "osc", "fgen"], per: { gpio: "R" },
        refs: [{ d: "DS", s: "8.1 General Operating Conditions", p: "34" }, { d: "DS", s: "8.2.3 I/O DC Characteristics", p: "37" }, { d: "DS", s: "8.3.4 I/O AC Characteristics", p: "44" }],
        risks: [L("Common-ground probes: a ground clip on a non-ground node shorts that node to GND.", "Probe chung mass: kẹp mass vào điểm không phải GND sẽ chập điểm đó xuống GND."), L("24 MS/s is too slow for 16/24 MHz signals: use the oscilloscope. 240 kpts limits the oscilloscope window at high sample rates.", "24 MS/s quá chậm cho tín hiệu 16/24 MHz: dùng oscilloscope. 240 kpts giới hạn cửa sổ của oscilloscope ở sample rate cao."), L("The generator has no DC offset: never connect it directly to a pin (cf10).", "Bộ phát sóng không có DC offset: không bao giờ nối thẳng vào chân (cf10).")],
        kw: ["Saleae Logic", "logic analyzer", "function generator", "common ground", "oscilloscope", "sample rate", "trigger", "bandwidth", "probe", "debug marker"]
      },
      ch05: {
        num: "05", w: 0.5, part: "p2", title: L("8051 core & memory map", "Lõi 8051 & bản đồ bộ nhớ"),
        scope: L("Program memory, internal RAM (data/idata), XRAM via MOVX, SFR space, dual DPTR, stack; what the compiler places where and why it matters on 256 B + 1 KB; instruction timing from the listing and a cycle-counted busy-wait delay.", "Program memory, RAM nội (data/idata), XRAM qua MOVX, vùng SFR, dual DPTR, stack; compiler đặt gì ở đâu và tại sao điều đó quan trọng với 256 B + 1 KB; thời gian thực thi lệnh từ listing và busy-wait delay đếm theo clock."),
        objectives: [L("Draw the full memory map of the MS51FB9AE.", "Vẽ bản đồ bộ nhớ đầy đủ của MS51FB9AE."), L("Predict and verify where variables end up.", "Dự đoán và kiểm chứng vị trí đặt biến."), L("Detect stack overflow risk from a build map.", "Phát hiện nguy cơ tràn stack từ map file."), L("Compute execution time from the assembly listing and write a delay with a known time.", "Tính thời gian thực thi từ listing assembly và viết delay có thời gian biết trước.")],
        prereq: ["ch02", "ch03"], soft: [], focus: ["dsnav", "reg", "res"],
        hw: ["mcu", "led3"], ext: ["la"], tools: ["la"], per: { mem: "P" },
        refs: [{ d: "DS", s: "6.1 Memory Organization", p: "20" }, { d: "TRM", s: "6.1.1 Program Memory", p: "22" }, { d: "TRM", s: "6.1.5 Data Memory", p: "29" }, { d: "TRM", s: "6.13 Instruction Set", p: "354" }],
        risks: [],
        kw: ["memory map", "data", "idata", "xdata", "code", "MOVX", "DPTR", "stack", "instruction timing", "clock cycle", "busy-wait", "delay"]
      },
      ch06: {
        num: "06", w: 0.5, part: "p2", title: L("Clock system", "Hệ thống clock"),
        scope: L("HIRC 16/24 MHz, LIRC 10 kHz, clock switching, CLKO output; accuracy limits from the datasheet versus measured frequency.", "HIRC 16/24 MHz, LIRC 10 kHz, chuyển clock, ngõ ra CLKO; giới hạn sai số theo datasheet so với tần số đo được."),
        objectives: [L("Switch FSYS from the 16 MHz reset default to 24 MHz safely.", "Chuyển FSYS an toàn từ 16 MHz (mặc định sau reset) sang 24 MHz."), L("Measure CLKO and compare with the HIRC tolerance.", "Đo CLKO và so sánh với dung sai HIRC."), L("Explain which peripherals depend on FSYS.", "Giải thích ngoại vi nào phụ thuộc FSYS.")],
        prereq: ["ch05", "ch04"], soft: [], focus: ["reg", "meas", "dsnav"],
        hw: ["mcu", "clean"], ext: ["osc", "la"], tools: ["osc", "la"], per: { clk: "P" },
        refs: [{ d: "DS", s: "6.2.1 Clock System", p: "21" }, { d: "DS", s: "8.3.1 HIRC", p: "40" }, { d: "DS", s: "8.3.3 LIRC", p: "43" }, { d: "TRM", s: "6.2.1 Clock System", p: "166" }],
        risks: [L("CLKO on P1.1 excludes ADC_CH7/PWM0_CH1 (cf7).", "CLKO trên P1.1 loại trừ ADC_CH7/PWM0_CH1 (cf7)."), L("CLKO at 16/24 MHz is beyond the 24 MS/s logic analyzer: use the 100 MHz oscilloscope.", "CLKO 16/24 MHz vượt khả năng logic analyzer 24 MS/s: dùng oscilloscope 100 MHz.")],
        kw: ["clock", "HIRC", "LIRC", "FSYS", "CLKO", "frequency", "tolerance"]
      },
      ch07: {
        num: "07", w: 0.5, part: "p2", title: L("SFR pages & Timed Access", "SFR page & Timed Access"),
        scope: L("SFR paging, TA-protected registers, the required write sequence, interrupt interaction and how a wrong sequence fails silently.", "SFR paging, register được bảo vệ bằng TA, trình tự ghi bắt buộc, tương tác với interrupt và cách một trình tự sai thất bại mà không báo lỗi."),
        objectives: [L("List the TA-protected registers needed in this course.", "Liệt kê các register được bảo vệ bằng TA cần dùng trong khóa học."), L("Write a safe accessor for paged/protected SFRs.", "Viết hàm truy cập an toàn cho SFR có page hoặc được bảo vệ."), L("Demonstrate the observable symptom of a broken sequence.", "Minh họa triệu chứng quan sát được khi trình tự bị sai.")],
        prereq: ["ch05"], soft: ["ch06"], focus: ["reg", "debug", "fault"],
        hw: ["mcu", "led3", "clean"], ext: ["la"], tools: ["la"], per: { sfr: "P" },
        refs: [{ d: "TRM", s: "6.1.6 SFR (TA p33)", p: "31–33" }],
        risks: [],
        kw: ["SFR page", "Timed Access", "TA", "protected register", "critical section"]
      },
      ch08: {
        num: "08", w: 0.5, part: "p2", title: L("Reset sources & CONFIG bytes", "Nguồn reset & CONFIG bytes"),
        scope: L("Power-on, external nRESET (SW3 with RC), software, watchdog and brown-out resets; reset-cause flags; CONFIG options and their effect at boot.", "Reset do power-on, nRESET ngoài (SW3 với RC), phần mềm, watchdog và brown-out; flag nguyên nhân reset; các tùy chọn CONFIG và ảnh hưởng của chúng khi khởi động."),
        objectives: [L("Measure the nRESET waveform produced by SW3 and the RC.", "Đo waveform nRESET do SW3 và mạch RC tạo ra."), L("Report the reset cause at boot.", "Báo nguyên nhân reset khi khởi động."), L("Explain why P2.0 stays nRESET in this course.", "Giải thích vì sao P2.0 được giữ là nRESET trong khóa học.")],
        prereq: ["ch07"], soft: ["ch06"], focus: ["elec", "meas", "fault"],
        hw: ["sw3", "led3", "icp"], ext: ["osc", "la"], tools: ["osc", "la"], per: { rst: "I" },
        refs: [{ d: "DS", s: "4.2 Pin Description (nRESET/RPD)", p: "18" }, { d: "DS", s: "8.4.1 Reset and Power Control", p: "45" }, { d: "TRM", s: "6.1.4 Config Bytes", p: "24" }, { d: "TRM", s: "6.2.3 Reset System", p: "175" }],
        risks: [L("CH551.RST also drives nRESET while the C29 RST jumper is fitted (cf3, cf9).", "CH551.RST cũng lái nRESET khi cắm jumper RST trên C29 (cf3, cf9).")],
        kw: ["reset", "nRESET", "POR", "software reset", "reset flag", "CONFIG", "RPD", "SW3"]
      },
      ch09: {
        num: "09", w: 1, part: "p3", title: L("GPIO modes & port structure", "GPIO mode & cấu trúc port"),
        scope: L("Quasi-bidirectional, push-pull, input-only and open-drain; output latch versus pin level; read-modify-write; glitch-free mode changes.", "Quasi-bidirectional, push-pull, input-only và open-drain; output latch so với mức trên pin; read-modify-write; đổi mode không gây glitch."),
        objectives: [L("Configure each mode and measure its electrical signature.", "Cấu hình từng mode và đo đặc trưng điện của nó."), L("Prove the latch-versus-pin difference with a loopback.", "Chứng minh khác biệt latch và pin bằng loopback."), L("Apply the KIT pin-safety rules.", "Áp dụng quy tắc an toàn chân của KIT.")],
        prereq: ["ch07", "ch04"], soft: [], focus: ["reg", "elec", "meas"],
        hw: ["led3", "sw4", "clean", "c5", "c6"], ext: ["osc", "la", "wire"], tools: ["osc", "la"], per: { gpio: "P", sfr: "R" },
        refs: [{ d: "DS", s: "6.4 GPIO (Table 6.4-1)", p: "23" }, { d: "TRM", s: "6.4.1 GPIO Mode", p: "201" }, { d: "TRM", s: "6.4.2 Register Description", p: "203" }, { d: "TRM", s: "6.4.3 Read-Modify-Write", p: "214" }],
        risks: [L("P1.2: no push-pull output (cf1).", "P1.2: không push-pull output (cf1)."), L("P0.7: no output (cf2).", "P0.7: không output (cf2).")],
        kw: ["GPIO", "PxM1", "PxM2", "quasi-bidirectional", "push-pull", "open-drain", "input-only", "latch", "read-modify-write"]
      },
      ch10: {
        num: "10", w: 1, part: "p3", title: L("Digital inputs: buttons, pull-ups & bounce", "Digital input: nút nhấn, pull-up & bounce"),
        scope: L("Pull-up/pull-down (external R6 and internal), Schmitt/TTL thresholds, contact bounce on SW4, the RC on SW3, and debounce algorithms.", "Pull-up/pull-down (R6 ngoài và nội), ngưỡng Schmitt/TTL, bounce của SW4, mạch RC trên SW3 và các giải thuật debounce."),
        objectives: [L("Characterise SW4 bounce in analog and logic views.", "Đặc trưng hóa bounce của SW4 ở dạng analog và logic."), L("Pick a debounce time from measured data.", "Chọn thời gian debounce dựa trên số liệu đo."), L("Implement a debounce state machine (pseudo-code first).", "Hiện thực state machine debounce (viết pseudo-code trước).")],
        prereq: ["ch09"], soft: [], focus: ["elec", "meas", "arch"],
        hw: ["sw4", "sw3", "led3", "clean"], ext: ["osc", "la"], tools: ["osc", "la"], per: { gpio: "P" },
        refs: [{ d: "DS", s: "8.2.3 I/O DC Characteristics", p: "37" }, { d: "TRM", s: "6.4.2 Register Description", p: "203" }],
        risks: [L("SW3 is only observed, not used as a user button (cf9).", "SW3 chỉ để quan sát, không dùng làm user button (cf9).")],
        kw: ["pull-up", "pull-down", "Schmitt", "TTL", "bounce", "debounce", "state machine", "SW4"]
      },
      ch11: {
        num: "11", w: 1, part: "p3", title: L("Outputs, loads & pin protection", "Output, tải & bảo vệ chân"),
        scope: L("LED3 current through R4, output drive versus VDD, source/sink limits, rise/fall time, and the absolute-maximum rules that keep the KIT alive.", "Dòng qua LED3 và R4, khả năng lái output theo VDD, giới hạn source/sink, rise/fall time và quy tắc absolute maximum để giữ KIT an toàn."),
        objectives: [L("Calculate LED3 current and verify it as (CH1 − CH2) / R4 with two scope channels.", "Tính dòng qua LED3 và kiểm chứng bằng (CH1 − CH2) / R4 với hai kênh oscilloscope."), L("Measure edge rates for push-pull and open-drain.", "Đo tốc độ cạnh của push-pull và open-drain."), L("Write the pin-protection checklist used in every later chapter.", "Viết checklist bảo vệ chân dùng cho mọi chương sau.")],
        prereq: ["ch09"], soft: [], focus: ["elec", "meas", "fault"],
        hw: ["led3", "clean"], ext: ["osc", "rc"], tools: ["osc"], per: { gpio: "P" },
        refs: [{ d: "DS", s: "8.2.3 I/O DC Characteristics", p: "37" }, { d: "DS", s: "8.3.4 I/O AC Characteristics", p: "44" }, { d: "DS", s: "8.7.2 Current Characteristics", p: "52" }],
        risks: [L("Never create failures by shorting or output contention.", "Không bao giờ tạo lỗi bằng chập mạch hay tranh chấp output.")],
        kw: ["LED", "current", "sink", "source", "rise time", "load", "absolute maximum", "protection"]
      },
      ch12: {
        num: "12", w: 1, part: "p4", title: L("Interrupt system", "Hệ thống interrupt"),
        scope: L("Vectors, enable bits, 4 priority levels, ISR rules, latency, shared data between ISR and main, and critical sections.", "Vector, bit enable, 4 mức ưu tiên, quy tắc viết ISR, latency, dữ liệu chia sẻ giữa ISR và main, và critical section."),
        objectives: [L("Measure interrupt latency with a debug marker.", "Đo interrupt latency bằng debug marker."), L("Show priority preemption in a capture.", "Thể hiện priority preemption trên capture."), L("Reproduce and fix a shared-data race.", "Tái hiện và sửa lỗi race trên dữ liệu chia sẻ.")],
        prereq: ["ch09"], soft: ["ch05"], focus: ["reg", "debug", "arch"],
        hw: ["led3", "clean"], ext: ["la"], tools: ["la"], per: { intc: "P" },
        refs: [{ d: "TRM", s: "6.2.4 Interrupt System", p: "184" }],
        risks: [],
        kw: ["interrupt", "ISR", "vector", "priority", "latency", "race", "critical section"]
      },
      ch13: {
        num: "13", w: 1, part: "p4", title: L("External & pin interrupts", "External interrupt & pin interrupt"),
        scope: L("Pin interrupt on SW4 (edge/level), INT0/INT1 through jumper wires, combining interrupts with debounce, and wake-up capability.", "Pin interrupt trên SW4 (edge/level), INT0/INT1 qua dây jumper, kết hợp interrupt với debounce và khả năng wake-up."),
        objectives: [L("Configure a pin interrupt for SW4 and measure edge-to-ISR delay.", "Cấu hình pin interrupt cho SW4 và đo độ trễ từ cạnh tới ISR."), L("Explain why bounce multiplies interrupts and how to contain it.", "Giải thích vì sao bounce làm interrupt xảy ra nhiều lần và cách khống chế."), L("Drive INT0/INT1 through a jumper wire from another MS51 output.", "Cấp tín hiệu cho INT0/INT1 bằng dây jumper từ output khác của MS51.")],
        prereq: ["ch12", "ch10"], soft: [], focus: ["reg", "meas", "debug"],
        hw: ["sw4", "led3", "clean"], ext: ["la", "osc", "wire"], tools: ["la", "osc"], per: { pinint: "P", extint: "P", intc: "R" },
        refs: [{ d: "TRM", s: "6.4.4 External Interrupt Pins", p: "214" }, { d: "TRM", s: "6.4.5 Pin Interrupt", p: "225" }],
        risks: [L("SW4 is not on INT0/INT1: use the pin interrupt.", "SW4 không nằm trên INT0/INT1: phải dùng pin interrupt.")],
        kw: ["pin interrupt", "INT0", "INT1", "edge", "level", "wake-up", "SW4"]
      },
      ch14: {
        num: "14", w: 1, part: "p4", title: L("Timer0 & Timer1", "Timer0 & Timer1"),
        scope: L("Modes, FSYS/12 versus FSYS clocking, reload calculation, toggle output on T0/T1, counter mode with a loopback wire.", "Các mode, clock FSYS/12 so với FSYS, tính giá trị reload, toggle output trên T0/T1, counter mode với dây loopback."),
        objectives: [L("Compute a period from FSYS and verify it on the toggle pin.", "Tính chu kỳ từ FSYS và kiểm chứng trên chân toggle."), L("Explain error between configured and measured period.", "Giải thích sai số giữa chu kỳ cấu hình và chu kỳ đo được."), L("Count external pulses in counter mode.", "Đếm xung ngoài ở counter mode.")],
        prereq: ["ch12", "ch06"], soft: [], focus: ["reg", "meas"],
        hw: ["clean", "led3"], ext: ["la", "osc", "wire"], tools: ["la", "osc"], per: { t01: "P", intc: "R", clk: "R" },
        refs: [{ d: "DS", s: "6.5.1 Timer/Counter 0 And 1", p: "24" }, { d: "TRM", s: "6.5.1 Timer/Counter 0 And 1", p: "231" }],
        risks: [],
        kw: ["Timer0", "Timer1", "TMOD", "CKCON", "reload", "toggle", "counter"]
      },
      ch15: {
        num: "15", w: 1, part: "p4", title: L("Timer2 & input capture", "Timer2 & input capture"),
        scope: L("Timer2 prescaler, compare and auto-reload, the 3-channel capture module with 9 selectable pins; capturing SW4 bounce through IC0.", "Prescaler Timer2, compare và auto-reload, module capture 3 kênh với 9 chân chọn được; capture bounce của SW4 qua IC0."),
        objectives: [L("Measure pulse width and period with capture.", "Đo độ rộng xung và chu kỳ bằng capture."), L("Capture SW4 bounce and compare with the analyzer.", "Capture bounce của SW4 và so sánh với logic analyzer."), L("Handle counter overflow between captures.", "Xử lý tràn counter giữa hai lần capture.")],
        prereq: ["ch14", "ch10"], soft: [], focus: ["reg", "meas", "debug"],
        hw: ["sw4", "clean"], ext: ["la", "wire"], tools: ["la"], per: { t2: "P", gpio: "R" },
        refs: [{ d: "DS", s: "6.5.2 Timer2 And Input Capture", p: "24" }, { d: "TRM", s: "6.5.2 Timer2 And Input Capture", p: "239" }],
        risks: [L("IC3 has two pin options (cf8).", "IC3 có hai lựa chọn chân (cf8).")],
        kw: ["Timer2", "input capture", "compare", "auto-reload", "prescaler", "pulse width", "IC0"]
      },
      ch16: {
        num: "16", w: 0.5, part: "p4", title: L("Timer3 & system time base", "Timer3 & time base hệ thống"),
        scope: L("Timer3 auto-reload, choosing a timer for the system tick, tick drift and jitter, non-blocking delays.", "Timer3 auto-reload, chọn timer làm system tick, độ trôi và jitter của tick, delay không chặn."),
        objectives: [L("Build a millisecond tick and measure its accuracy.", "Xây dựng tick mili giây và đo độ chính xác."), L("Replace busy-wait delays with tick-based timing.", "Thay delay busy-wait bằng timing dựa trên tick."), L("Justify which timer owns which job.", "Lập luận timer nào đảm nhận việc nào.")],
        prereq: ["ch14"], soft: [], focus: ["reg", "arch", "res"],
        hw: ["clean"], ext: ["la"], tools: ["la"], per: { t3: "P", t01: "R" },
        refs: [{ d: "DS", s: "6.5.3 Timer3", p: "24" }, { d: "TRM", s: "6.5.3 Timer3", p: "254" }],
        risks: [],
        kw: ["Timer3", "tick", "time base", "jitter", "drift", "non-blocking"]
      },
      ch17: {
        num: "17", w: 1, part: "p5", title: L("UART0 & debug console", "UART0 & debug console"),
        scope: L("UART0 through the CH551 bridge: frame format, baud generation from Timer1/Timer3, baud error, TX/RX buffering, a debug log channel; UART1 pin analysis.", "UART0 qua CH551 bridge: frame format, tạo baud từ Timer1/Timer3, sai số baud, buffer TX/RX, kênh debug log; phân tích chân UART1."),
        objectives: [L("Compute baud error and verify bit time on raw edges.", "Tính sai số baud và kiểm chứng bit time trên cạnh thô."), L("Build an interrupt-driven console reused by every later chapter.", "Xây dựng console dùng interrupt, dùng lại cho mọi chương sau."), L("Explain why UART1 collides with ICP on this KIT.", "Giải thích vì sao UART1 trùng ICP trên KIT này.")],
        prereq: ["ch16", "ch12"], soft: [], focus: ["reg", "meas", "debug"],
        hw: ["uartb", "ch551"], ext: ["la", "term"], tools: ["la", "term"], per: { uart0: "P", t3: "R", t01: "R", intc: "R", uart1: "I" },
        refs: [{ d: "DS", s: "6.8 Serial Port (UART0 & UART1)", p: "27" }, { d: "TRM", s: "6.8.2 Functional Description", p: "265" }, { d: "TRM", s: "6.8.3 Register Description", p: "273" }],
        risks: [L("Never swap TX/RX (UART0PX) on this KIT.", "Không swap TX/RX (UART0PX) trên KIT này."), L("UART1 = ICP pins (cf3).", "UART1 = chân ICP (cf3).")],
        kw: ["UART", "baud rate", "frame", "TX", "RX", "ring buffer", "console", "log"]
      },
      ch18: {
        num: "18", w: 1.5, part: "p5", title: L("I2C0 with an external device", "I2C0 với thiết bị ngoài"),
        scope: L("Open-drain bus, pull-up sizing and rise time, START/STOP/ACK/NACK, the I2C0 state machine, bus timeout and recovery; an external EEPROM, RTC or sensor on P1.3/P1.4.", "Bus open-drain, chọn pull-up và rise time, START/STOP/ACK/NACK, state machine của I2C0, timeout và phục hồi bus; EEPROM, RTC hoặc cảm biến ngoài trên P1.3/P1.4."),
        objectives: [L("Size pull-ups and verify rise time.", "Chọn pull-up và kiểm chứng rise time."), L("Decode a transaction and check raw bits.", "Decode một giao dịch và đối chiếu bit thô."), L("Recover from NACK and a stuck bus.", "Phục hồi khi gặp NACK và khi bus bị treo.")],
        prereq: ["ch17", "ch11"], soft: [], focus: ["elec", "reg", "meas", "fault"],
        hw: ["clean", "c6", "uartb"], ext: ["i2cdev", "rc", "la", "osc"], tools: ["la", "osc"], per: { i2c: "P", gpio: "R", uart0: "R" },
        refs: [{ d: "DS", s: "6.10 I2C", p: "29" }, { d: "DS", s: "8.5.2 I2C Dynamic Characteristics", p: "50" }, { d: "TRM", s: "6.10.2 Functional Description", p: "298" }, { d: "TRM", s: "6.10.3 Register Description", p: "310" }],
        risks: [L("No I2C remap [P0.2/P1.6] (cf3).", "Không dùng I2C remap [P0.2/P1.6] (cf3)."), L("The KIT runs at 4.7–5.0 V: the I2C module must be 5 V-compatible or level-shifted.", "KIT chạy ở 4.7–5.0 V: module I2C phải tương thích 5 V hoặc dùng level shifter.")],
        kw: ["I2C", "SDA", "SCL", "open-drain", "pull-up", "ACK", "NACK", "bus recovery", "EEPROM"]
      },
      ch19: {
        num: "19", w: 1, part: "p5", title: L("SPI0 with an external device", "SPI0 với thiết bị ngoài"),
        scope: L("SPI master, CPOL/CPHA, bit order, CS on a clean GPIO, transfer framing with an external SPI device; the SPI0_SS/LED3 conflict.", "SPI master, CPOL/CPHA, thứ tự bit, CS bằng GPIO sạch, đóng khung truyền với thiết bị SPI ngoài; xung đột SPI0_SS/LED3."),
        objectives: [L("Capture all four clock modes and pick the device's mode.", "Capture cả bốn clock mode và chọn mode của thiết bị."), L("Implement a CS-managed transfer routine.", "Hiện thực hàm truyền có quản lý CS."), L("Explain why SPI slave is not available here.", "Giải thích vì sao không dùng được SPI slave ở đây.")],
        prereq: ["ch17", "ch09"], soft: ["ch18"], focus: ["reg", "meas", "res"],
        hw: ["clean", "c6", "led3", "uartb"], ext: ["spidev", "la"], tools: ["la"], per: { spi: "P", gpio: "R", uart0: "R" },
        refs: [{ d: "DS", s: "6.9 SPI", p: "28" }, { d: "DS", s: "8.5.1 SPI Dynamic Characteristics", p: "49" }, { d: "TRM", s: "6.9.3 Functional Description", p: "286" }, { d: "TRM", s: "6.9.4 Register Description", p: "293" }],
        risks: [L("SPI0_SS = P1.5 = LED3 (cf5).", "SPI0_SS = P1.5 = LED3 (cf5)."), L("The KIT runs at 4.7–5.0 V: 3.3 V SPI devices need level shifting.", "KIT chạy ở 4.7–5.0 V: thiết bị SPI 3.3 V cần level shifter.")],
        kw: ["SPI", "MOSI", "MISO", "SCK", "CS", "CPOL", "CPHA", "SPI Flash"]
      },
      ch20: {
        num: "20", w: 1, part: "p6", title: L("PWM0", "PWM0"),
        scope: L("16-bit period/duty, independent and complementary modes, dead-time, mask/brake, pin selection through PIOx; LED3 dimming and RC filtering.", "Period/duty 16-bit, mode independent và complementary, dead-time, mask/brake, chọn chân qua PIOx; làm mờ LED3 và lọc RC."),
        objectives: [L("Compute period/duty and verify on LED3 and a clean pin.", "Tính period/duty và kiểm chứng trên LED3 và một chân sạch."), L("Measure dead-time on an available complementary pair.", "Đo dead-time trên một cặp complementary khả dụng."), L("Produce a conflict-free PWM pin plan.", "Lập bảng chọn chân PWM không xung đột.")],
        prereq: ["ch14", "ch11"], soft: [], focus: ["reg", "meas", "elec", "res"],
        hw: ["led3", "clean"], ext: ["la", "osc", "rc"], tools: ["la", "osc"], per: { pwm: "P", gpio: "R" },
        refs: [{ d: "DS", s: "6.11 PWM", p: "30" }, { d: "TRM", s: "6.11.2 Functional Description", p: "318" }, { d: "TRM", s: "6.11.3 Register Description", p: "324" }, { d: "TRM", s: "6.1.6 SFR PDTEN (pairs 0/1, 2/3, 4/5)", p: "159" }],
        risks: [L("PWM0_CH0 on P1.2 is forbidden (cf1).", "PWM0_CH0 trên P1.2 bị cấm (cf1)."), L("Brake on P1.4 shares the pin with I2C0_SDA (cf6).", "Brake trên P1.4 dùng chung chân với I2C0_SDA (cf6).")],
        kw: ["PWM", "duty cycle", "period", "complementary", "dead-time", "brake", "PIO", "RC filter"]
      },
      ch21: {
        num: "21", w: 1.5, part: "p6", title: L("ADC", "ADC"),
        scope: L("12-bit SAR ADC, channel selection, VBG, software/PWM/STADC triggers, conversion timing, source impedance, noise and averaging; potentiometer input, or the signal generator through a coupling capacitor and VDD/2 bias.", "ADC SAR 12-bit, chọn kênh, VBG, trigger bằng phần mềm/PWM/STADC, timing chuyển đổi, trở kháng nguồn, nhiễu và lấy trung bình; input từ potentiometer, hoặc bộ phát sóng qua tụ ghép và bias VDD/2."),
        objectives: [L("Compare ADC codes with voltage measured at the pin.", "So sánh mã ADC với điện áp đo tại chân."), L("Measure conversion timing with a marker and PWM trigger.", "Đo timing chuyển đổi bằng marker và trigger từ PWM."), L("Explain the effect of AVDD = VDD from USB.", "Giải thích ảnh hưởng của AVDD = VDD lấy từ USB.")],
        prereq: ["ch17", "ch12"], soft: ["ch20"], focus: ["elec", "meas", "reg"],
        hw: ["clean", "uartb"], ext: ["pot", "rc", "osc", "fgen"], tools: ["osc", "fgen", "term"], per: { adc: "P", pwm: "R", uart0: "R" },
        refs: [{ d: "DS", s: "6.12 ADC", p: "31" }, { d: "DS", s: "8.4.2 12-bit SAR ADC", p: "47" }, { d: "TRM", s: "6.12.3 Functional Description", p: "342" }, { d: "TRM", s: "6.12.4 Register Description", p: "344" }],
        risks: [L("ADC_CH2/CH3 are taken by UART0 (cf4).", "ADC_CH2/CH3 bị UART0 chiếm (cf4)."), L("AVDD = VDD = 4.7–5.0 V depending on the source: absolute readings shift unless referred to VBG.", "AVDD = VDD = 4.7–5.0 V tùy nguồn cấp: giá trị tuyệt đối thay đổi nếu không quy chiếu về VBG."), L("The generator has no DC offset: feed it through a coupling capacitor and a VDD/2 bias divider (cf10).", "Bộ phát sóng không có DC offset: đưa tín hiệu qua tụ ghép và cầu phân áp bias VDD/2 (cf10).")],
        kw: ["ADC", "SAR", "VBG", "STADC", "sampling", "noise", "averaging", "potentiometer", "AVDD"]
      },
      ch22: {
        num: "22", w: 0.5, part: "p7", title: L("Watchdog timer", "Watchdog timer"),
        scope: L("WDT clocked by LIRC, timeout range, reset versus interrupt mode, CONFIG-enabled WDT, kick strategy and where not to kick.", "WDT chạy bằng LIRC, dải timeout, mode reset và interrupt, WDT bật qua CONFIG, chiến lược kick và những chỗ không nên kick."),
        objectives: [L("Measure the WDT timeout and compare with the datasheet range.", "Đo timeout WDT và so sánh với dải trong datasheet."), L("Detect and report a watchdog reset at boot.", "Phát hiện và báo watchdog reset khi khởi động."), L("Design a kick policy that catches real hangs.", "Thiết kế chính sách kick bắt được treo thật.")],
        prereq: ["ch08", "ch14"], soft: [], focus: ["fault", "reg", "arch"],
        hw: ["led3", "uartb"], ext: ["la", "term"], tools: ["la", "term"], per: { wdt: "P", rst: "R", sfr: "R" },
        refs: [{ d: "DS", s: "6.6 WDT", p: "25" }, { d: "TRM", s: "6.6 WDT", p: "257" }, { d: "TRM", s: "6.1.4 Config Bytes", p: "24" }],
        risks: [],
        kw: ["WDT", "watchdog", "timeout", "kick", "LIRC", "reset cause"]
      },
      ch23: {
        num: "23", w: 0.5, part: "p7", title: L("Brown-out, LVR & supply monitoring", "Brown-out, LVR & giám sát nguồn"),
        scope: L("POR, LVR, BOD levels with interrupt/reset options, VBG-based supply estimation; what can and cannot be tested safely on a USB-powered KIT.", "POR, LVR, các mức BOD với tùy chọn interrupt/reset, ước lượng điện áp nguồn bằng VBG; điều gì kiểm tra an toàn được và điều gì không trên KIT lấy nguồn USB."),
        objectives: [L("Estimate VDD from the VBG channel and compare with the oscilloscope on both power sources.", "Ước lượng VDD từ kênh VBG và so sánh với oscilloscope trên cả hai nguồn cấp."), L("Configure BOD and explain the chosen level.", "Cấu hình BOD và giải thích mức đã chọn."), L("Explain why a 4.4 V BOD level leaves little margin on a 4.7–5.0 V supply.", "Giải thích vì sao mức BOD 4.4 V còn rất ít biên an toàn với nguồn 4.7–5.0 V.")],
        prereq: ["ch08", "ch21"], soft: [], focus: ["elec", "fault", "meas"],
        hw: ["f1", "c29", "uartb"], ext: ["osc"], tools: ["osc"], per: { rst: "P", adc: "R" },
        refs: [{ d: "DS", s: "8.1 General Operating Conditions", p: "34" }, { d: "DS", s: "8.4.1 Reset and Power Control", p: "45" }, { d: "TRM", s: "6.2.3 Reset System", p: "175" }],
        risks: [L("No adjustable supply in the inventory: BOD trip points are studied, not triggered. Never lower VDD by shorting or loading.", "Không có nguồn điều chỉnh được: chỉ phân tích ngưỡng BOD, không kích thật. Không bao giờ hạ VDD bằng cách chập hay tăng tải.")],
        kw: ["BOD", "brown-out", "LVR", "POR", "VBG", "supply monitoring"]
      },
      ch24: {
        num: "24", w: 1, part: "p7", title: L("Low-power modes & WKT", "Chế độ low-power & WKT"),
        scope: L("Idle and Power-down, wake sources (pin interrupt, WKT, WDT), wake-up latency, peripheral state across sleep, current measurement limits on this KIT.", "Idle và Power-down, nguồn wake (pin interrupt, WKT, WDT), độ trễ wake-up, trạng thái ngoại vi qua chu kỳ ngủ, giới hạn đo dòng trên KIT."),
        objectives: [L("Measure wake-up latency from event to marker.", "Đo độ trễ wake-up từ sự kiện tới marker."), L("Run a periodic WKT wake cycle.", "Chạy chu kỳ wake định kỳ bằng WKT."), L("Compare run and Idle current through a shunt and explain why Power-down current is out of reach on this KIT.", "So sánh dòng khi chạy và khi Idle qua shunt, và giải thích vì sao không đo được dòng Power-down trên KIT này.")],
        prereq: ["ch13", "ch22"], soft: [], focus: ["reg", "meas", "arch"],
        hw: ["sw4", "led3", "c29", "led2"], ext: ["la", "osc", "rc"], tools: ["la", "osc"], per: { pwr: "P", wkt: "P", pinint: "R", wdt: "R" },
        refs: [{ d: "DS", s: "6.7 WKT", p: "26" }, { d: "DS", s: "8.2.1 Supply Current", p: "35" }, { d: "DS", s: "8.2.2 Wakeup Time", p: "37" }, { d: "TRM", s: "6.2.2 Power Management", p: "173" }, { d: "TRM", s: "6.7 WKT", p: "262" }],
        risks: [L("Power-down current (µA) cannot be measured: LED2 (several mA) is on the MS51 side and the oscilloscope resolves about 1.6 mV per step. Only mA-level run/Idle current is compared (gap g5).", "Không đo được dòng Power-down (µA): LED2 (vài mA) nằm phía MS51 và oscilloscope chỉ phân giải khoảng 1.6 mV mỗi bước. Chỉ so sánh dòng mức mA khi chạy/Idle (gap g5).")],
        kw: ["low power", "Idle", "Power-down", "WKT", "wake-up", "latency", "current"]
      },
      ch25: {
        num: "25", w: 1, part: "p7", title: L("IAP & Data Flash", "IAP & Data Flash"),
        scope: L("IAP commands, reserving a data region in APROM, erase-before-program on 128 B pages, read-back verification, power-fail safety, endurance, UID/UCID read.", "Lệnh IAP, dành riêng vùng dữ liệu trong APROM, erase trước khi program trên page 128 B, kiểm tra read-back, an toàn khi mất nguồn, độ bền ghi xóa, đọc UID/UCID."),
        objectives: [L("Plan a data region that can never overwrite code or CONFIG.", "Lập vùng dữ liệu không bao giờ ghi đè code hay CONFIG."), L("Implement erase/program/verify with TA protection.", "Hiện thực erase/program/verify với bảo vệ TA."), L("Design a record format that survives power loss.", "Thiết kế định dạng bản ghi chịu được mất nguồn.")],
        prereq: ["ch07", "ch17"], soft: [], focus: ["reg", "fault", "res"],
        hw: ["led3", "sw4", "uartb"], ext: ["la", "term"], tools: ["la", "term"], per: { iap: "P", sfr: "R", uart0: "R" },
        refs: [{ d: "DS", s: "6.3.1 IAP", p: "22" }, { d: "DS", s: "8.6 Flash DC Characteristics", p: "51" }, { d: "TRM", s: "6.1.2 Data Flash", p: "23" }, { d: "TRM", s: "6.3.1 IAP", p: "188" }, { d: "TRM", s: "6.3.4 UCID", p: "200" }],
        risks: [L("A wrong address can erase the firmware: guard addresses in code.", "Địa chỉ sai có thể xóa firmware: phải chặn địa chỉ trong code.")],
        kw: ["IAP", "Data Flash", "APROM", "erase", "program", "page", "endurance", "UID", "UCID"]
      },
      ch26: {
        num: "26", w: 1, part: "p8", title: L("Driver design & hardware abstraction", "Thiết kế driver & trừu tượng hóa phần cứng"),
        scope: L("Driver contracts (inputs, outputs, ownership of pins/registers, error codes), board configuration versus driver code, a minimal HAL built from earlier modules.", "Hợp đồng driver (input, output, quyền sở hữu pin/register, mã lỗi), tách cấu hình board khỏi code driver, một HAL tối thiểu dựng từ các module đã có."),
        objectives: [L("Write a contract for each driver built so far.", "Viết hợp đồng cho từng driver đã xây dựng."), L("Separate board-specific configuration from drivers.", "Tách cấu hình riêng của board khỏi driver."), L("Show behaviour is unchanged after refactor, by capture.", "Chứng minh bằng capture rằng hành vi không đổi sau refactor.")],
        prereq: ["ch10", "ch17", "ch18", "ch19"], soft: [], focus: ["arch", "res", "fault"],
        hw: ["led3", "sw4", "uartb", "clean"], ext: ["la", "i2cdev", "spidev"], tools: ["la"], per: { gpio: "R", uart0: "R", i2c: "R", spi: "R", t01: "R" },
        refs: [{ d: "DS", s: "4.2 Pin Description", p: "16–18" }],
        risks: [],
        kw: ["driver", "HAL", "API", "contract", "ownership", "board config", "error code", "refactor"]
      },
      ch27: {
        num: "27", w: 1, part: "p8", title: L("Firmware architecture", "Kiến trúc firmware"),
        scope: L("Super-loop versus event-driven design, cooperative scheduling on the tick, state machines, ISR-to-task handoff, integrating sleep without losing events.", "Super-loop so với thiết kế event-driven, cooperative scheduling trên tick, state machine, chuyển việc từ ISR sang task, tích hợp chế độ ngủ mà không mất sự kiện."),
        objectives: [L("Design a non-blocking task structure (pseudo-code first).", "Thiết kế cấu trúc task không chặn (viết pseudo-code trước)."), L("Measure per-task timing and jitter.", "Đo timing và jitter của từng task."), L("Combine low-power with the scheduler safely.", "Kết hợp low-power với scheduler một cách an toàn.")],
        prereq: ["ch26", "ch16", "ch24"], soft: [], focus: ["arch", "meas"],
        hw: ["led3", "sw4", "uartb", "clean"], ext: ["la"], tools: ["la"], per: { t3: "R", intc: "R", pwr: "R", pinint: "R" },
        refs: [{ d: "TRM", s: "6.2.2 Power Management", p: "173" }, { d: "TRM", s: "6.2.4 Interrupt System", p: "184" }],
        risks: [],
        kw: ["architecture", "super-loop", "scheduler", "event-driven", "state machine", "jitter", "non-blocking"]
      },
      ch28: {
        num: "28", w: 0.5, part: "p8", title: L("Resource planning", "Lập kế hoạch tài nguyên"),
        scope: L("Pin multiplexing plans, timer ownership, interrupt priority map, RAM/XRAM/flash budgets, CPU load; all checked against the KIT conflict audit.", "Kế hoạch pin multiplexing, phân chia timer, bản đồ ưu tiên interrupt, ngân sách RAM/XRAM/flash, tải CPU; tất cả đối chiếu với bảng xung đột của KIT."),
        objectives: [L("Produce a conflict-free resource plan for a feature set.", "Lập kế hoạch tài nguyên không xung đột cho một tập tính năng."), L("Budget RAM and flash from build output.", "Lập ngân sách RAM và flash từ kết quả build."), L("Measure CPU load with a marker.", "Đo tải CPU bằng marker.")],
        prereq: ["ch27", "ch20", "ch21"], soft: [], focus: ["res", "arch", "dsnav"],
        hw: ["mcu", "clean", "c5", "c6"], ext: ["la"], tools: ["la"], per: { mem: "R", t01: "R", t2: "R", t3: "R", pwm: "R", adc: "R" },
        refs: [{ d: "DS", s: "3.2 Selection Guide", p: "11" }, { d: "DS", s: "4.2 Pin Description", p: "16–18" }, { d: "DS", s: "6.1 Memory Organization", p: "20" }],
        risks: [],
        kw: ["resource planning", "pin multiplexing", "timer allocation", "RAM budget", "CPU load", "priority map"]
      },
      ch29: {
        num: "29", w: 1, part: "p8", title: L("Debugging methodology & fault handling", "Phương pháp debug & xử lý lỗi"),
        scope: L("Hypothesis → evidence → conclusion; reproducible captures, logging levels, assertions, fault injection without hardware abuse, reset-cause forensics, recovery strategies.", "Giả thuyết → bằng chứng → kết luận; capture tái lập được, mức log, assertion, fault injection không lạm dụng phần cứng, truy vết nguyên nhân reset, chiến lược phục hồi."),
        objectives: [L("Localise a fault using only evidence.", "Khoanh vùng lỗi chỉ dựa trên bằng chứng."), L("Inject faults safely and verify recovery.", "Đưa lỗi vào một cách an toàn và kiểm chứng việc phục hồi."), L("Keep a persistent fault record across resets.", "Lưu bản ghi lỗi tồn tại qua các lần reset.")],
        prereq: ["ch27", "ch22"], soft: ["ch25"], focus: ["debug", "fault", "meas"],
        hw: ["led3", "sw4", "uartb", "clean"], ext: ["la", "osc", "term"], tools: ["la", "osc", "term"], per: { wdt: "R", rst: "R", uart0: "R", gpio: "R", iap: "R" },
        refs: [{ d: "TRM", s: "6.2.3 Reset System", p: "175" }, { d: "TRM", s: "6.6 WDT", p: "257" }],
        risks: [L("Fault injection must never short pins or fight outputs.", "Fault injection không bao giờ được chập chân hay để output tranh chấp nhau.")],
        kw: ["debugging", "fault handling", "fault injection", "assertion", "logging", "root cause", "recovery"]
      },
      ch30: {
        num: "30", w: 1, part: "p8", title: L("Integration project", "Dự án tích hợp"),
        scope: L("A complete device: requirements, resource plan, drivers, architecture, fault handling and acceptance by measurement.", "Một thiết bị hoàn chỉnh: yêu cầu, kế hoạch tài nguyên, driver, kiến trúc, xử lý lỗi và nghiệm thu bằng phép đo."),
        objectives: [L("Write requirements and a resource plan.", "Viết yêu cầu và kế hoạch tài nguyên."), L("Integrate at least one external bus, the console, WDT and low-power.", "Tích hợp ít nhất một bus ngoài, console, WDT và low-power."), L("Accept the system with a measurement report.", "Nghiệm thu hệ thống bằng báo cáo đo.")],
        prereq: ["ch28", "ch29"], soft: ["ch25"], focus: ["arch", "res", "fault", "meas", "debug"],
        hw: ["led3", "sw4", "sw3", "uartb", "clean", "c5", "c6"], ext: ["la", "osc", "i2cdev", "spidev", "pot"], tools: ["la", "osc", "term"], per: { gpio: "R", t01: "R", t2: "R", t3: "R", uart0: "R", i2c: "R", spi: "R", pwm: "R", adc: "R", iap: "R", wdt: "R", pwr: "R" },
        refs: [{ d: "DS", s: "4.2 Pin Description", p: "16–18" }],
        risks: [L("The resource plan must pass the KIT pin audit.", "Kế hoạch tài nguyên phải qua được pin audit của KIT.")],
        kw: ["integration", "project", "acceptance", "requirements", "system test"]
      }
    },

    /* Proposed pin allocation per chapter (resource planning; final wiring is fixed per lesson). */
    pinPlan: {
      ch01: ["P1.5", "P1.2", "P2.0", "P0.6", "P0.7", "P1.6", "P0.2"],
      ch02: [],
      ch03: ["P1.5", "P1.6", "P0.2", "P2.0"],
      ch04: ["P1.5", "P0.0"],
      ch05: ["P0.0", "P0.1", "P0.3"],
      ch06: ["P1.1", "P1.5"],
      ch07: ["P1.5", "P0.0", "P0.1", "P0.3"],
      ch08: ["P2.0", "P1.6", "P1.5", "P0.0", "P0.1", "P0.3"],
      ch09: ["P0.4", "P0.5", "P1.5", "P1.2", "P0.7", "P0.0", "P0.1", "P0.3"],
      ch10: ["P1.2", "P0.4", "P0.5", "P1.0", "P1.5", "P2.0", "P0.0", "P0.1", "P0.3"],
      ch11: ["P1.5", "P0.4", "P0.5", "P1.2", "P0.0", "P0.1", "P0.3"],
      ch12: ["P0.4", "P0.5", "P1.5", "P0.0", "P0.1", "P0.3"],
      ch13: ["P1.2", "P3.0", "P1.7", "P0.4", "P0.5", "P1.0", "P1.5", "P0.0", "P0.1", "P0.3"],
      ch14: ["P0.5", "P0.4", "P3.0", "P1.1", "P1.2", "P0.0", "P0.1", "P0.3"],
      ch15: ["P1.2", "P0.5", "P0.4", "P0.0", "P0.1", "P0.3"],
      ch16: ["P0.4", "P0.5", "P1.2", "P1.5", "P0.0", "P0.1", "P0.3"],
      ch17: ["P0.6", "P0.7", "P0.0"],
      ch18: ["P1.3", "P1.4", "P0.6", "P0.7"],
      ch19: ["P1.0", "P0.0", "P0.1", "P1.1", "P0.6", "P0.7"],
      ch20: ["P1.5", "P0.1", "P0.3", "P1.4"],
      ch21: ["P1.7", "P0.4", "P0.0", "P0.6", "P0.7"],
      ch22: ["P1.5", "P0.6", "P0.7", "P0.0"],
      ch23: ["P0.6", "P0.7"],
      ch24: ["P1.2", "P1.5", "P0.0"],
      ch25: ["P1.5", "P1.2", "P0.6", "P0.7", "P0.0"],
      ch26: ["P1.2", "P1.5", "P0.6", "P0.7", "P1.3", "P1.4", "P1.0", "P0.0", "P0.1", "P1.1"],
      ch27: ["P1.2", "P1.5", "P0.6", "P0.7", "P0.0"],
      ch28: ["P1.2", "P1.5", "P0.6", "P0.7", "P1.3", "P1.4", "P1.0", "P0.0", "P0.1", "P1.1", "P1.7", "P0.3"],
      ch29: ["P1.2", "P1.5", "P0.6", "P0.7", "P0.0", "P0.1"],
      ch30: ["P1.2", "P1.5", "P2.0", "P0.6", "P0.7", "P1.3", "P1.4", "P1.0", "P0.0", "P0.1", "P1.1", "P1.7"]
    },

    /* Peripheral facts with sources */
    periphFacts: {
      mem: [[L("16 KB APROM; LDROM 1/2/3/4 KB taken from APROM", "16 KB APROM; LDROM 1/2/3/4 KB lấy từ APROM"), "DS §2 p8"], [L("256 B internal RAM + 1 KB XRAM accessed by MOVX", "256 B RAM nội + 1 KB XRAM truy cập bằng MOVX"), "DS §2 p8"], [L("Dual Data Pointers (DPTRs)", "Dual Data Pointers (DPTR)"), "DS §2 p8"], [L("Flash organised in 128 B pages", "Flash chia page 128 B"), "DS §2 p8"]],
      clk: [[L("HIRC 16 MHz default, ±1% (25 °C, 3.3 V), ±2% (−20~105 °C)", "HIRC 16 MHz mặc định, ±1% (25 °C, 3.3 V), ±2% (−20~105 °C)"), "DS §2 p8"], [L("HIRC 24 MHz selectable", "HIRC 24 MHz chọn được"), "DS §2 p8"], [L("LIRC 10 kHz, ±10% typical", "LIRC 10 kHz, ±10% điển hình"), "DS §2 p8"], [L("CLKO on P1.1", "CLKO trên P1.1"), "DS §4.2 p17"]],
      sfr: [[L("TA register protects critical SFRs", "Register TA bảo vệ các SFR quan trọng"), "TRM §6.1.6 p33"], [L("Some SFRs are located outside page 0", "Một số SFR nằm ngoài page 0"), "TRM §6.1.6 p31"]],
      intc: [[L("4 interrupt priority levels", "4 mức ưu tiên interrupt"), "DS §2 p8"]],
      gpio: [[L("4 modes: quasi, push-pull, input-only, open-drain (PxM1/PxM2)", "4 mode: quasi, push-pull, input-only, open-drain (PxM1/PxM2)"), "DS §6.4 p23"], [L("Input-only after any reset", "Input-only sau mọi reset"), "DS §6.4 p23"], [L("Write Px → latch; read Px → pin level", "Ghi Px → latch; đọc Px → mức trên pin"), "DS §6.4 p23"], [L("Schmitt/TTL selectable; internal pull-up/down in input mode", "Chọn được Schmitt/TTL; pull-up/down nội ở input mode"), "DS §2 p10"], [L("Maximum I/O speed 24 MHz", "Tốc độ I/O tối đa 24 MHz"), "DS §2 p10"]],
      extint: [[L("INT0 on P3.0, INT1 on P1.7", "INT0 trên P3.0, INT1 trên P1.7"), "DS §4.2 p17–18"]],
      pinint: [[L("Every I/O can be an edge/level interrupt source", "Mọi I/O đều làm được nguồn interrupt edge/level"), "DS §2 p10"], [L("Enabling a pin interrupt also enables wake-up", "Bật pin interrupt đồng thời bật wake-up"), "DS §2 p10"]],
      t01: [[L("16-bit, clocked by FSYS/12 or FSYS (T0M/T1M in CKCON)", "16-bit, clock FSYS/12 hoặc FSYS (T0M/T1M trong CKCON)"), "DS §6.5.1 p24"], [L("Counter mode counts falling edges on T0/T1", "Counter mode đếm cạnh xuống trên T0/T1"), "DS §6.5.1 p24"], [L("Toggle output (T0OE/T1OE) shares the T0/T1 pins", "Toggle output (T0OE/T1OE) dùng chung chân T0/T1"), "DS §6.5.1 p24"]],
      t2: [[L("16-bit up counter, compare or auto-reload (CM/RL2)", "Up counter 16-bit, compare hoặc auto-reload (CM/RL2)"), "DS §6.5.2 p24"], [L("3-channel input capture, 9 selectable pins", "Input capture 3 kênh, chọn từ 9 chân"), "DS §2 p9"], [L("8-step prescaler from FSYS", "Prescaler 8 mức từ FSYS"), "DS §6.5.2 p24"]],
      t3: [[L("16-bit auto-reload, prescale T3PS[2:0]", "16-bit auto-reload, prescale T3PS[2:0]"), "DS §6.5.3 p24"], [L("Baud source for UART0 and UART1", "Nguồn baud cho UART0 và UART1"), "DS §2 p9"]],
      wdt: [[L("6-bit counter clocked by LIRC", "Counter 6-bit, clock LIRC"), "DS §2 p9"], [L("Timeout 6.40 ms ~ 1.638 s", "Timeout 6.40 ms ~ 1.638 s"), "DS §2 p9"], [L("Reset or interrupt; wakes from Idle/Power-down", "Reset hoặc interrupt; đánh thức từ Idle/Power-down"), "DS §2 p9"], [L("WDTEN[3:0] in CONFIG4", "WDTEN[3:0] trong CONFIG4"), "DS §6.6 p25"]],
      wkt: [[L("Single clock source: internal 10 kHz (LIRC)", "Một nguồn clock: 10 kHz nội (LIRC)"), "TRM §6.7.1 p262"], [L("8-bit auto-reload, prescale 1/1–1/2048 (WKPS[2:0])", "8-bit auto-reload, prescale 1/1–1/2048 (WKPS[2:0])"), "TRM §6.7.1 p262"], [L("FSYS must be more than twice the WKT clock", "FSYS phải lớn hơn hai lần clock WKT"), "TRM §6.7.1 p262"]],
      uart0: [[L("Full-duplex, programmable 9th bit", "Full-duplex, bit thứ 9 lập trình được"), "DS §2 p10"], [L("TX/RX swappable via UART0PX (AUXR1.2)", "TX/RX hoán đổi được bằng UART0PX (AUXR1.2)"), "DS §4.2 p18"], [L("SMOD doubles the baud with Timer1 as source", "SMOD nhân đôi baud khi dùng Timer1 làm nguồn"), "TRM p56"]],
      uart1: [[L("UART1_TXD = P1.6, UART1_RXD = P0.2", "UART1_TXD = P1.6, UART1_RXD = P0.2"), "DS §4.2 p16–17"]],
      i2c: [[L("Master/Slave, 7-bit addressing", "Master/Slave, địa chỉ 7-bit"), "DS §2 p10"], [L("100 kbps / 400 kbps", "100 kbps / 400 kbps"), "DS §2 p10"], [L("8-bit timeout counter; programmable hold time", "Timeout counter 8-bit; hold time lập trình được"), "DS §2 p10"], [L("Pin remap by I2CPX (I2CON.0)", "Remap chân bằng I2CPX (I2CON.0)"), "DS §4.2 p18"]],
      spi: [[L("Master/Slave, MSB-first or LSB-first", "Master/Slave, MSB-first hoặc LSB-first"), "DS §2 p10"], [L("Slave mode up to 12 MHz", "Slave mode đến 12 MHz"), "DS §2 p10"]],
      pwm: [[L("6 outputs, 16-bit counter, clock up to 24 MHz", "6 output, counter 16-bit, clock đến 24 MHz"), "DS §2 p9"], [L("Independent; complementary in 3 pairs (0/1, 2/3, 4/5)", "Independent; complementary theo 3 cặp (0/1, 2/3, 4/5)"), "DS §2 p9; TRM p159"], [L("8-bit dead-time; brake; ADC trigger", "Dead-time 8-bit; brake; trigger ADC"), "DS §2 p9"], [L("PIOx selects PWM or GPIO per pin", "PIOx chọn PWM hay GPIO cho từng chân"), "DS §4.2 p18"]],
      adc: [[L("12-bit, 10-bit accuracy guaranteed", "12-bit, đảm bảo độ chính xác 10-bit"), "DS §2 p9"], [L("8 single-ended channels + internal VBG", "8 kênh single-ended + VBG nội"), "DS §2 p9"], [L("Up to 500 ksps; input range 0 ~ AVDD", "Đến 500 ksps; dải vào 0 ~ AVDD"), "DS §2 p9"], [L("Triggers: ADCS (software), STADC (pin), PWM", "Trigger: ADCS (phần mềm), STADC (chân), PWM"), "DS §2 p9"], [L("STADC remap by STADCPX (ADCCON1.6)", "Remap STADC bằng STADCPX (ADCCON1.6)"), "DS §4.2 p18"]],
      iap: [[L("Whole APROM usable as Data Flash through IAP", "Toàn bộ APROM dùng được làm Data Flash qua IAP"), "DS §2 p8"], [L("128 B pages", "Page 128 B"), "DS §2 p8"], [L("96-bit UID, 128-bit UCID, 128 B SPROM", "UID 96-bit, UCID 128-bit, SPROM 128 B"), "DS §2 p8"]],
      rst: [[L("POR threshold 1.15 V", "Ngưỡng POR 1.15 V"), "DS §2 p8"], [L("BOD 4 levels 4.4/3.7/2.7/2.2 V with interrupt/reset", "BOD 4 mức 4.4/3.7/2.7/2.2 V, có interrupt/reset"), "DS §2 p8"], [L("LVR 2.0 V", "LVR 2.0 V"), "DS §2 p8"], [L("nRESET: Schmitt input with internal pull-up", "nRESET: Schmitt input, có pull-up nội"), "DS §4.2 p18"]],
      pwr: [[L("Idle mode and Power-down mode", "Idle mode và Power-down mode"), "TRM §6.2.2 p173"], [L("Wake-up timing: Table 7.2-4", "Thời gian wake-up: Table 7.2-4"), "DS §8.2.2 p37"]]
    },

    /* ------------------------------------------------------------ gaps */
    gaps: [
      { id: "g1", sev: "low", cat: L("Sources", "Nguồn"), title: L("Input file names in v2 differ from the repository", "Tên file đầu vào trong v2 khác tên trong repo"), detail: L("v2 names its inputs 02_…04_; the repository uses other names. The reference to 01_MASTER_COURSE_PROMPT.md was removed from v2 on 2026-12-05.", "v2 gọi các file đầu vào là 02_…04_, còn repo dùng tên khác. Tham chiếu tới 01_MASTER_COURSE_PROMPT.md đã được xóa khỏi v2 ngày 2026-12-05."), decision: L("02 → MS51FB9AE_Hardware_Manifest.md; 03 → DS Rev 1.03 + TRM Rev 1.05; 04 → schematic.png.", "02 → MS51FB9AE_Hardware_Manifest.md; 03 → DS Rev 1.03 + TRM Rev 1.05; 04 → schematic.png."), status: "info" },
      { id: "g2", sev: "low", cat: L("Spec", "Đặc tả"), title: L("Toolchain: SDCC + Hung Cuong ISP Prog v6", "Toolchain: SDCC + Hung Cuong ISP Prog v6"), detail: L("Owner decision 2026-12-05: SDCC compiler; Hung Cuong ISP Prog v6 drives the CH551 ICP programmer.", "Chủ KIT quyết định ngày 2026-12-05: compiler SDCC; Hung Cuong ISP Prog v6 điều khiển mạch nạp ICP CH551."), decision: L("All code samples, build and programming steps target these two tools (Ch 03).", "Mọi mẫu code, bước build và nạp dùng hai công cụ này (Ch 03)."), status: "info" },
      { id: "g3", sev: "low", cat: L("Tools", "Công cụ"), title: L("Measurement equipment confirmed", "Đã xác nhận thiết bị đo"), detail: L("Owner: 24 MHz logic analyzer (Saleae Logic app); 2-channel common-ground oscilloscope with a built-in square/sine/triangle generator. No DMM, adjustable supply or µA meter listed.", "Chủ KIT: logic analyzer 24 MHz (app Saleae Logic); oscilloscope 2 kênh chung mass có bộ phát sóng vuông/sin/tam giác. Không có DMM, nguồn điều chỉnh được hay máy đo µA."), decision: L("DC levels and LED current are read with the oscilloscope; 16/24 MHz signals use the oscilloscope only; the generator is the signal source for counter, capture, INT0/INT1, STADC and ADC.", "Mức DC và dòng LED đọc bằng oscilloscope; tín hiệu 16/24 MHz chỉ đo bằng oscilloscope; bộ phát sóng làm nguồn tín hiệu cho counter, capture, INT0/INT1, STADC và ADC."), status: "info" },
      { id: "g4", sev: "med", cat: L("Hardware", "Phần cứng"), title: L("VDD = 4.7–5.0 V", "VDD = 4.7–5.0 V"), detail: L("Owner: VDD is 4.7–5.0 V depending on the source (PC USB port or adaptor). Effects: the ADC reference (AVDD = VDD) shifts with the source; a 4.4 V BOD level leaves only 0.3–0.6 V margin; external modules must be 5 V-compatible; datasheet values specified at 3.3 V (e.g. HIRC ±1%) must be re-checked at 5 V.", "Chủ KIT: VDD 4.7–5.0 V tùy nguồn cấp (cổng USB máy tính hoặc adaptor). Hệ quả: điện áp tham chiếu ADC (AVDD = VDD) đổi theo nguồn; mức BOD 4.4 V chỉ còn 0.3–0.6 V biên; module ngoài phải tương thích 5 V; thông số datasheet ghi ở 3.3 V (vd. HIRC ±1%) phải tra lại cho 5 V."), decision: L("Every measurement records the power source. Ch 01, 21 and 23 measure and use VDD explicitly.", "Mọi phép đo ghi lại nguồn cấp. Ch 01, 21 và 23 đo và dùng VDD một cách tường minh."), status: "info" },
      { id: "g5", sev: "med", cat: L("Hardware", "Phần cứng"), title: L("C29 jumper block; LED2 on the MS51 side", "C29 là khối jumper; LED2 nằm phía MS51"), detail: L("Owner: C29 connects or disconnects each CH551↔MS51 signal with jumper caps, and LED2 is on the MS51 side of the VDD1↔VDD jumper. A shunt in that position therefore measures MCU + LED2 current, and the oscilloscope cannot resolve µA.", "Chủ KIT: C29 nối hoặc ngắt từng tín hiệu CH551↔MS51 bằng jumper cap, và LED2 nằm phía MS51 của jumper VDD1↔VDD. Vì vậy shunt ở vị trí đó đo dòng MCU + LED2, và oscilloscope không phân giải được µA."), decision: L("Core chapters assume all C29 jumpers fitted. Ch 24 compares mA-level run/Idle current only; Power-down current is marked out of reach.", "Các chương cốt lõi giả định cắm đủ jumper C29. Ch 24 chỉ so sánh dòng mức mA khi chạy/Idle; dòng Power-down được ghi là không đo được."), status: "info" },
      { id: "g6", sev: "low", cat: L("Hardware", "Phần cứng"), title: L("ICPCK = P0.2 confirmed", "Đã xác nhận ICPCK = P0.2"), detail: L("Owner confirmed ICPCK_NET connects to MS51 P0.2, matching DS §4.2 p16 and SCH.", "Chủ KIT xác nhận ICPCK_NET nối vào P0.2 của MS51, khớp DS §4.2 p16 và SCH."), decision: L("Recorded as fact. Suggest adding it to the Hardware Manifest.", "Ghi nhận là thông tin chính thức. Đề nghị bổ sung vào Hardware Manifest."), status: "info" },
      { id: "g7", sev: "low", cat: L("Hardware", "Phần cứng"), title: L("MAN lists P1.6 on Header C4; SCH does not", "MAN ghi P1.6 nối Header C4, SCH không thể hiện"), detail: L("On SCH, C4 belongs to the CH551 domain (D−, D+, P3.4, P3.3, P1.1). The P1.6 label on C1 may be CH551's own P1.6.", "Trên SCH, C4 thuộc miền CH551 (D−, D+, P3.4, P3.3, P1.1). Nhãn P1.6 trên C1 có thể là chân P1.6 của CH551."), decision: L("Kept as the manifest says (priority 1), marked ⚠.", "Giữ theo manifest (ưu tiên 1) và đánh dấu ⚠."), status: "verify" },
      { id: "g8", sev: "med", cat: L("Hardware", "Phần cứng"), title: L("SW3 sits on P2.0/nRESET", "SW3 nằm trên P2.0/nRESET"), detail: L("P2.0 is an input only when RPD (CONFIG0.2) = 0. CH551.RST also drives it, possibly for ICP. The 10K/1 µF RC makes slow edges.", "P2.0 chỉ là input khi RPD (CONFIG0.2) = 0. CH551.RST cũng lái chân này, có thể phục vụ ICP. Mạch RC 10K/1 µF tạo cạnh rất chậm."), decision: L("SW3 is an external-reset source (Ch 08) and an RC observation target (Ch 10). RPD is never changed.", "SW3 làm nguồn external reset (Ch 08) và đối tượng quan sát RC (Ch 10). Không bao giờ đổi RPD."), status: "review" },
      { id: "g9", sev: "med", cat: L("Hardware", "Phần cứng"), title: L("No external peripherals on the KIT", "KIT không có thiết bị ngoại vi ngoài"), detail: L("No analog source, I2C/SPI device or I2C pull-ups.", "Không có nguồn analog, thiết bị I2C/SPI hay pull-up I2C."), decision: L("Minimum external hardware: potentiometer, 5 V-compatible I2C module and SPI device, R/C/LEDs, jumper wires. The oscilloscope's generator is the signal source.", "Phần cứng ngoài tối thiểu: potentiometer, module I2C và thiết bị SPI tương thích 5 V, R/C/LED, dây jumper. Bộ phát sóng của oscilloscope làm nguồn tín hiệu."), status: "review" },
      { id: "g10", sev: "low", cat: L("Datasheet", "Datasheet"), title: L("WKT width reads inconsistently", "Mô tả độ rộng WKT không nhất quán"), detail: L("DS §2 p9 layout can be read as \"16-bit\"; TRM §6.7.1 p262 says 8-bit auto-reload.", "Bố cục DS §2 p9 có thể đọc thành \"16-bit\"; TRM §6.7.1 p262 ghi 8-bit auto-reload."), decision: L("Use the TRM; re-check when writing Ch 24.", "Dùng TRM; kiểm tra lại khi soạn Ch 24."), status: "verify" },
      { id: "g11", sev: "med", cat: L("Datasheet", "Datasheet"), title: L("The datasheet has no register descriptions", "Datasheet không có mô tả register"), detail: L("v2 requires register-level teaching. Register and bit descriptions exist only in the TRM.", "v2 yêu cầu dạy ở mức register. Mô tả register và bit chỉ có trong TRM."), decision: L("Treat DS + TRM together as input 03.", "Coi DS và TRM cùng là đầu vào 03."), status: "review" },
      { id: "g12", sev: "med", cat: L("Spec", "Đặc tả"), title: L("Time plan: 390 h in 26 or 13 weeks (approved)", "Kế hoạch thời gian: 390 h trong 26 hoặc 13 tuần (đã duyệt)"), detail: L("Owner: at most 6 months, optional 3-month sprint, at most 30 study hours per week.", "Chủ KIT: tối đa 6 tháng, có thể nước rút 3 tháng, tối đa 30 giờ học mỗi tuần."), decision: L("Approved by the owner 2026-12-05: about 390 h of content. Standard track 26 weeks × 15 h, leaving up to 15 h/week for extended exercises and repeated measurements. Sprint track 13 weeks × 30 h (at the limit), with extended exercises optional.", "Chủ KIT đã duyệt ngày 2026-12-05: khoảng 390 h nội dung. Lộ trình chuẩn 26 tuần × 15 h, còn tới 15 h/tuần cho bài tập mở rộng và đo lặp lại. Lộ trình nước rút 13 tuần × 30 h (đúng giới hạn), bài tập mở rộng là tùy chọn."), status: "info" },
      { id: "g13", sev: "med", cat: L("Peripherals", "Ngoại vi"), title: L("MS51 capabilities not exploitable on the KIT", "Năng lực MS51 không khai thác được trên KIT"), detail: L("ECLK, UART0 swap, UART1, SPI slave, I2C slave, I2C remap, PWM pair 0/1, OCD.", "ECLK, UART0 swap, UART1, SPI slave, I2C slave, I2C remap, PWM cặp 0/1, OCD."), decision: L("Marked out of scope or analysis-only (MS51 Capability Coverage).", "Đánh dấu ngoài phạm vi hoặc chỉ phân tích (xem MS51 Capability Coverage)."), status: "review" },
      { id: "g14", sev: "low", cat: L("Hardware", "Phần cứng"), title: L("Board is labelled \"MS51 / N76\"", "Board ghi \"MS51 / N76\""), detail: L("SCH: IC2 \"MS51 / N76\", an N76E003-compatible footprint.", "SCH ghi IC2 \"MS51 / N76\": footprint tương thích N76E003."), decision: L("The course targets MS51FB9AE only.", "Khóa học chỉ nhắm MS51FB9AE."), status: "info" },
      { id: "g15", sev: "low", cat: L("Spec", "Đặc tả"), title: L("Output format \"FILE: … <content>\"", "Định dạng xuất \"FILE: … <content>\""), detail: L("Printing every file into the chat is impractical at this size.", "In từng file ra chat là không thực tế với dung lượng này."), decision: L("Files are written to TrainingCourse/course-review/.", "File được ghi vào TrainingCourse/course-review/."), status: "info" },
      { id: "g16", sev: "med", cat: L("Tools", "Công cụ"), title: L("Generator has no DC offset", "Bộ phát sóng không có DC offset"), detail: L("Owner: about 2.5 Vpp, no DC offset, output symmetric around 0 V (about ±1.25 V).", "Chủ KIT: khoảng 2.5 Vpp, không có DC offset, output đối xứng quanh 0 V (khoảng ±1.25 V)."), decision: L("The generator is used only as an analog source through a coupling capacitor and a VDD/2 bias divider (Ch 21). Digital pulse sources are MS51 outputs via jumper wires. Ch 04 shows the negative swing on the oscilloscope and checks the biased signal stays within 0 V … VDD before it reaches a pin.", "Bộ phát sóng chỉ dùng làm nguồn analog qua tụ ghép và cầu phân áp bias VDD/2 (Ch 21). Nguồn xung số là output của MS51 qua dây jumper. Ch 04 cho thấy phần âm trên oscilloscope và kiểm tra tín hiệu sau bias nằm trong 0 V … VDD trước khi vào chân."), status: "info" },
      { id: "g17", sev: "low", cat: L("Tools", "Công cụ"), title: L("Oscilloscope: 100 MHz, 1 GSa/s", "Oscilloscope: 100 MHz, 1 GSa/s"), detail: L("Owner specs: 100 MHz, 1 GSa/s, 240 kpts, rise time < 3 ns, 8-bit, FFT. CLKO at 24 MHz and GPIO edges can be measured. Limits: 240 kpts window, about 1.6 mV per step at 50 mV/div.", "Thông số từ chủ KIT: 100 MHz, 1 GSa/s, 240 kpts, rise time < 3 ns, 8-bit, FFT. Đo được CLKO 24 MHz và cạnh GPIO. Giới hạn: cửa sổ 240 kpts, khoảng 1.6 mV mỗi bước ở 50 mV/div."), decision: L("Ch 04 teaches these limits; FFT is used for PWM and ADC noise (Ch 20, 21).", "Ch 04 dạy các giới hạn này; FFT dùng cho PWM và nhiễu ADC (Ch 20, 21)."), status: "info" },
      { id: "g18", sev: "med", cat: L("Tools", "Công cụ"), title: L("Hung Cuong ISP Prog v6: user interface not documented", "Hung Cuong ISP Prog v6: giao diện chưa có tài liệu"), detail: L("No course source describes target selection, the CONFIG editor, erase options, read-back, or whether reset is released after programming.", "Không nguồn nào của khóa học mô tả việc chọn chip, trình sửa CONFIG, tùy chọn erase, đọc lại flash, hay việc nhả reset sau khi nạp."), decision: L("Lessons 03.3 and 03.4 use neutral wording marked ⚠. The KIT owner is asked for the menu names and a screenshot of the CONFIG editor.", "Lesson 03.3 và 03.4 dùng cách diễn đạt trung tính có đánh dấu ⚠. Đề nghị chủ KIT cung cấp tên menu và ảnh chụp trình sửa CONFIG."), status: "verify" },
      { id: "g19", sev: "med", cat: L("Tools", "Công cụ"), title: L("Logic analyzer: input range, threshold and channel count unknown", "Logic analyzer: chưa rõ dải input, ngưỡng và số kênh"), detail: L("Known: 24 MS/s, used with the Saleae Logic app. Unknown: maximum input voltage (the KIT is at up to 5.0 V), logic threshold, number of channels.", "Đã biết: 24 MS/s, dùng với phần mềm Saleae Logic. Chưa biết: điện áp input tối đa (KIT lên tới 5.0 V), ngưỡng logic, số kênh."), decision: L("Lessons 03.3, 03.5 and 04.2 tell the learner to check the input range before probing. Lessons assume at least 3 channels.", "Lesson 03.3, 03.5 và 04.2 yêu cầu người học kiểm tra dải input trước khi đo. Các lesson giả định có ít nhất 3 kênh."), status: "verify" },
      { id: "g20", sev: "low", cat: L("Hardware", "Phần cứng"), title: L("LED2/LED3 colour and forward voltage; access to the R4/LED3 node", "Màu và điện áp thuận của LED2/LED3; khả năng chạm nút R4/LED3"), detail: L("The manifest gives no LED part number. LED current estimates (6 … 9.7 mA for LED3) depend on V<sub>F</sub>. Measuring across R4 needs a probe on the R4/LED3 pad.", "Manifest không ghi mã LED. Ước lượng dòng LED (6 … 9.7 mA cho LED3) phụ thuộc V<sub>F</sub>. Đo trên R4 cần đặt probe vào pad R4/LED3."), decision: L("Lessons 02.3 and 03.5 give ranges and measure on the KIT where possible. Owner to confirm LED colours and whether the pad is reachable.", "Lesson 02.3 và 03.5 đưa ra khoảng giá trị và đo trên KIT khi có thể. Chủ KIT xác nhận màu LED và pad có chạm được không."), status: "verify" },
      { id: "g21", sev: "med", cat: L("Peripherals", "Ngoại vi"), title: L("Location of the factory 24 MHz HIRC trim value", "Vị trí giá trị trim HIRC 24 MHz của nhà máy"), detail: L("TRM p168 says to reload the 24 MHz trim \"from after UID\" but gives no address; the UID itself is at 0000H … 000BH (p200). Nuvoton's MS51 BSP (not a course source) reads UID-read addresses 38H/39H for 24 MHz.", "TRM p168 bảo nạp lại trim 24 MHz \"from after UID\" nhưng không cho địa chỉ; bản thân UID ở 0000H … 000BH (p200). MS51 BSP của Nuvoton (không phải nguồn của khóa học) đọc địa chỉ UID-read 38H/39H cho 24 MHz."), decision: L("Lesson 06.3 treats the BSP addresses as a hypothesis, checks bit 4 as the TRM says and accepts 24 MHz only if CLO measures 24 MHz ± 2%. Otherwise the course runs at 16 MHz.", "Lesson 06.3 coi địa chỉ của BSP là giả thuyết, kiểm tra bit 4 như TRM nói và chỉ chấp nhận 24 MHz khi đo CLO được 24 MHz ± 2%. Nếu không, khóa học chạy ở 16 MHz."), status: "verify" },
      { id: "g22", sev: "med", cat: L("Hardware", "Phần cứng"), title: L("CH551.RST output type", "Kiểu output của CH551.RST"), detail: L("The manifest connects CH551.RST to MS51 nRESET (P2.0) through the C29 RST jumper but does not say whether it is push-pull, open-drain or high impedance when idle. If it drives HIGH push-pull, pressing SW3 shorts it to GND.", "Manifest nối CH551.RST với nRESET (P2.0) của MS51 qua jumper RST trên C29 nhưng không nói nó là push-pull, open-drain hay trở kháng cao khi nghỉ. Nếu nó lái HIGH kiểu push-pull, nhấn SW3 sẽ chập nó xuống GND."), decision: L("Lesson 08.2 measures it with the jumper removed first and short presses only. Owner to confirm from the programmer firmware if possible.", "Lesson 08.2 đo trước khi tháo jumper và chỉ nhấn ngắn. Chủ KIT xác nhận từ firmware mạch nạp nếu có thể."), status: "verify" },
    ],

    /* Lesson page format: exactly the 14 sections listed in v2 */
    lessonTemplate: [
      { id: "overview", name: L("Overview", "Tổng quan"), desc: L("What the lesson builds and why it matters on this KIT.", "Lesson xây dựng gì và vì sao quan trọng trên KIT này.") },
      { id: "objectives", name: L("Learning Objectives", "Mục tiêu học tập"), desc: L("Observable outcomes, each checkable by measurement or code.", "Kết quả quan sát được; mỗi kết quả kiểm chứng được bằng phép đo hoặc code.") },
      { id: "prereq", name: L("Prerequisites", "Kiến thức tiên quyết"), desc: L("Earlier chapters/lessons, linked.", "Chương/lesson trước đó, có link.") },
      { id: "dsscope", name: L("Datasheet Scope", "Phạm vi datasheet"), desc: L("Document, revision, section, page and the registers/bits to look up.", "Tài liệu, revision, mục, trang và các register/bit cần tra.") },
      { id: "hw", name: L("Hardware Used", "Phần cứng sử dụng"), desc: L("KIT resources and pins, taken from the pin audit.", "Tài nguyên và chân trên KIT, lấy từ pin audit.") },
      { id: "ext", name: L("External Hardware", "Phần cứng ngoài"), desc: L("Modules, components and tools not on the KIT, with wiring.", "Module, linh kiện và công cụ không có trên KIT, kèm cách nối.") },
      { id: "theory", name: L("Theory", "Lý thuyết"), desc: L("Only what the tasks need.", "Chỉ những gì các task cần.") },
      { id: "fw", name: L("Firmware Concepts", "Khái niệm firmware"), desc: L("Algorithms in pseudo-code first; C/Assembly only when register-level detail is the point.", "Giải thuật viết bằng pseudo-code trước; chỉ dùng C/Assembly khi chi tiết mức register là trọng tâm.") },
      { id: "elec", name: L("Electrical Concepts", "Khái niệm điện"), desc: L("Levels, currents, timing, loads relevant to the lesson.", "Mức logic, dòng, timing, tải liên quan tới lesson.") },
      { id: "meas", name: L("Measurement Tasks", "Bài đo kiểm"), desc: L("What to measure, with which tool and setup, and the expected range.", "Đo gì, bằng công cụ và thiết lập nào, kết quả mong đợi nằm trong khoảng nào.") },
      { id: "fail", name: L("Failure Cases", "Tình huống lỗi"), desc: L("Realistic mistakes and their observable symptoms (never by abusing hardware).", "Lỗi thực tế và triệu chứng quan sát được (không tạo bằng cách lạm dụng phần cứng).") },
      { id: "ts", name: L("Troubleshooting", "Troubleshooting"), desc: L("Symptom → check → cause tables.", "Bảng triệu chứng → kiểm tra → nguyên nhân.") },
      { id: "refl", name: L("Reflection Questions", "Câu hỏi suy ngẫm"), desc: L("Questions tied to the learner's own measurements.", "Câu hỏi gắn với chính phép đo của người học.") },
      { id: "exer", name: L("Exercise List", "Danh sách bài tập"), desc: L("Ordered exercises, from basic to extended.", "Bài tập theo thứ tự, từ cơ bản tới mở rộng.") }
    ]
  };
})();
