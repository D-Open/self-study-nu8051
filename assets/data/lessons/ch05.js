/*
 * Chapter 05: 8051 core & memory map (7.5 h)
 * Facts: TRM Rev 1.05 §6.1 (p22–37), §6.13 Instruction Set (p354+);
 * DS Rev 1.03 §3.2 p11. SDCC behaviour: SDCC user manual of the installed
 * version; anything version-dependent is said so.
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  var TRACE_C = L(
    "/* trace.c: send one byte on two clean pins, decoded by the logic analyzer   */\n/* TDAT = P0.3, TCLK = P0.1 (header C6). Both push-pull, idle LOW.             */\n__sbit __at (0x83) TDAT;          /* P0.3 */\n__sbit __at (0x81) TCLK;          /* P0.1 */\n\nvoid trace_init(void)\n{\n    TDAT = 0; TCLK = 0;               /* latch first                         */\n    P0M1 &= (uint8_t)~0x0A;           /* P0.3, P0.1: M1 = 0                  */\n    P0M2 |= (uint8_t) 0x0A;           /*             M2 = 1 -> push-pull     */\n}\n\nvoid trace_byte(uint8_t b)          /* MSB first, data valid on rising TCLK */\n{\n    uint8_t i;\n    for (i = 0; i < 8; i++) {\n        TDAT = (b & 0x80) ? 1 : 0;\n        TCLK = 1;\n        TCLK = 0;\n        b <<= 1;\n    }\n}",
    "/* trace.c: gửi một byte trên hai chân sạch, logic analyzer giải mã         */\n/* TDAT = P0.3, TCLK = P0.1 (header C6). Cả hai push-pull, nghỉ ở LOW.        */\n__sbit __at (0x83) TDAT;          /* P0.3 */\n__sbit __at (0x81) TCLK;          /* P0.1 */\n\nvoid trace_init(void)\n{\n    TDAT = 0; TCLK = 0;               /* latch trước                         */\n    P0M1 &= (uint8_t)~0x0A;           /* P0.3, P0.1: M1 = 0                  */\n    P0M2 |= (uint8_t) 0x0A;           /*             M2 = 1 -> push-pull     */\n}\n\nvoid trace_byte(uint8_t b)          /* MSB trước, data hợp lệ ở cạnh lên TCLK */\n{\n    uint8_t i;\n    for (i = 0; i < 8; i++) {\n        TDAT = (b & 0x80) ? 1 : 0;\n        TCLK = 1;\n        TCLK = 0;\n        b <<= 1;\n    }\n}");

  K.add("ch05", [
    /* ================================================================ 05.1 */
    {
      id: "l05-1", num: "05.1", h: 2.5,
      title: L("Three address spaces and how the CPU reaches them", "Ba không gian địa chỉ và cách CPU truy cập"),
      kw: ["memory map", "APROM", "LDROM", "internal RAM", "SFR", "XRAM", "direct", "indirect", "MOVX", "MOVC", "DPTR", "register bank", "bit-addressable", "1T"],
      tools: [], hw: ["mcu"], ext: [], per: ["mem"], pins: [],
      overview: [
        P("The 8051 has separate address spaces for code, internal data and external data. The same number, for example 23H, names three different bytes depending on the instruction. This lesson builds the full memory map of the MS51FB9AE from the TRM and connects each region to the instructions that reach it, which is what the compiler has to choose for every variable.",
          "8051 có các không gian địa chỉ riêng cho code, data nội và data ngoài. Cùng một số, ví dụ 23H, chỉ ba byte khác nhau tùy theo lệnh. Lesson này dựng memory map đầy đủ của MS51FB9AE từ TRM và gắn mỗi vùng với các lệnh truy cập được nó, cũng là điều compiler phải chọn cho mỗi biến."),
        FIG("memMap", null, L("MS51FB9AE memory spaces (TRM Figures 6.1-1 and 6.1-5).", "Các không gian nhớ của MS51FB9AE (TRM Figure 6.1-1 và 6.1-5)."))
      ],
      objectives: [
        L("Draw the code, internal data and XDATA spaces with their sizes and boundaries.", "Vẽ các vùng code, data nội và XDATA cùng kích thước và ranh giới."),
        L("Explain why 80H–FFH means SFR with direct addressing and RAM with indirect addressing.", "Giải thích vì sao 80H–FFH là SFR khi direct addressing và là RAM khi indirect addressing."),
        L("Name the instruction family for each space (MOV, MOV @Ri, MOVX, MOVC).", "Gọi tên nhóm lệnh cho mỗi vùng (MOV, MOV @Ri, MOVX, MOVC)."),
        L("Estimate instruction time on the 1T core from the TRM clock-cycle table.", "Ước lượng thời gian lệnh trên lõi 1T từ bảng chu kỳ clock của TRM.")
      ],
      prereq: { req: ["l03-2"], note: [] },
      scope: [
        { d: "TRM", s: "6.1 Memory Organization, 6.1.1 Program Memory", p: "22", what: L("APROM/LDROM, reset at 0000H, vectors 8 bytes apart.", "APROM/LDROM, reset ở 0000H, vector cách nhau 8 byte.") },
        { d: "TRM", s: "6.1.5 Data Memory, Figures 6.1-5/6.1-6", p: "29–30", what: L("Lower/upper 128, SFR space, register banks, bit area, SP = 07H after reset.", "128 dưới/trên, vùng SFR, register bank, vùng bit, SP = 07H sau reset.") },
        { d: "TRM", s: "On-Chip XRAM", p: "31", what: L("1 KB via MOVX @DPTR or MOVX @Ri; no stack in XRAM.", "1 KB qua MOVX @DPTR hoặc MOVX @Ri; không đặt stack trong XRAM.") },
        { d: "TRM", s: "Dual DPTRs, AUXR1", p: "35, 38", what: L("Two data pointers selected by DPS.", "Hai data pointer chọn bằng DPS.") },
        { d: "TRM", s: "6.13 Instruction Set, Table 6.13-2", p: "354–", what: L("Bytes and clock cycles per instruction (1T core).", "Số byte và chu kỳ clock mỗi lệnh (lõi 1T).") }
      ],
      hwNote: [P("No hardware: this lesson is a paper-and-listing lesson.", "Không dùng phần cứng: lesson làm trên giấy và trên file listing.")],
      extNote: [],
      theory: [
        H("Code space", "Vùng code"),
        P("After any reset the CPU starts at 0000H (TRM p22). With the factory CONFIG1 there is no LDROM and APROM covers 0000H–3FFFH (16 KB). Interrupt vectors sit at fixed addresses 8 bytes apart: 0003H, 000BH, 0013H, 001BH and so on. Code space can also hold constant tables, read with <code>MOVC</code>.",
          "Sau mọi reset CPU bắt đầu ở 0000H (TRM p22). Với CONFIG1 xuất xưởng, không có LDROM và APROM chiếm 0000H–3FFFH (16 KB). Interrupt vector nằm ở các địa chỉ cố định cách nhau 8 byte: 0003H, 000BH, 0013H, 001BH v.v. Vùng code cũng chứa được bảng hằng số, đọc bằng <code>MOVC</code>."),
        H("Internal data space: 256 addresses, two meanings above 7FH", "Vùng data nội: 256 địa chỉ, hai nghĩa phía trên 7FH"),
        TBL([L("Range", "Dải"), L("Direct (MOV A, 23H)", "Direct (MOV A, 23H)"), L("Indirect (MOV A, @R0)", "Indirect (MOV A, @R0)")], [
          ["00H–1FH", L("Register banks 0–3 (R0–R7)", "Register bank 0–3 (R0–R7)"), L("same bytes", "cùng các byte đó")],
          ["20H–2FH", L("Bit-addressable RAM, bit addresses 00H–7FH", "RAM bit-addressable, địa chỉ bit 00H–7FH"), L("same bytes", "cùng các byte đó")],
          ["30H–7FH", L("General RAM", "RAM thường"), L("same bytes", "cùng các byte đó")],
          ["80H–FFH", "<strong>SFR</strong>", L("<strong>upper 128 bytes of RAM</strong>", "<strong>128 byte RAM phía trên</strong>")]
        ]),
        P("The SFR space and the upper 128 bytes share the addresses 80H–FFH but are physically separate (TRM p29). The addressing mode, not the number, decides which one you reach. SFRs whose address ends in 0H or 8H are bit-addressable.",
          "Vùng SFR và 128 byte phía trên dùng chung địa chỉ 80H–FFH nhưng tách biệt về vật lý (TRM p29). Kiểu addressing, không phải con số, quyết định bạn truy cập vùng nào. SFR có địa chỉ tận cùng 0H hoặc 8H là bit-addressable."),
        H("XDATA", "XDATA"),
        P("The 1 KB XRAM is reached only with <code>MOVX</code>: <code>MOVX @DPTR</code> (16-bit address) or <code>MOVX @Ri</code> (8-bit address). The stack can never be placed there (TRM p31). The MS51 has two DPTRs selected by DPS (AUXR1.0, TRM p38), which helps block copies.",
          "XRAM 1 KB chỉ truy cập được bằng <code>MOVX</code>: <code>MOVX @DPTR</code> (địa chỉ 16-bit) hoặc <code>MOVX @Ri</code> (địa chỉ 8-bit). Không bao giờ đặt stack ở đó được (TRM p31). MS51 có hai DPTR chọn bằng DPS (AUXR1.0, TRM p38), giúp chép khối dữ liệu."),
        NOTE("warn", L("Document inconsistencies", "Mâu thuẫn trong tài liệu"), L("TRM p31 says XRAM \"occupies the address space from 00H through FFH\", while Figure 6.1-5 shows 0000H–03FFH; 1 KB needs the figure's range. TRM p35 calls the DPTR select bit \"DPS (AUXR0.0)\", while the register is AUXR1 at A2H (p38). The course uses AUXR1 and 0000H–03FFH.", "TRM p31 ghi XRAM \"occupies the address space from 00H through FFH\", trong khi Figure 6.1-5 vẽ 0000H–03FFH; 1 KB cần dải như hình. TRM p35 gọi bit chọn DPTR là \"DPS (AUXR0.0)\", trong khi register là AUXR1 ở A2H (p38). Khóa học dùng AUXR1 và 0000H–03FFH.")),
        H("Time per instruction", "Thời gian mỗi lệnh"),
        P("The MS51 is a 1T core: one clock per machine cycle (TRM §6.13 p354). Instructions still take several clocks each. A few values from Table 6.13-2:",
          "MS51 là lõi 1T: một clock mỗi machine cycle (TRM §6.13 p354). Mỗi lệnh vẫn tốn vài clock. Một vài giá trị trong Table 6.13-2:"),
        TBL([L("Instruction", "Lệnh"), L("Bytes", "Byte"), L("Clocks", "Clock"), L("At 16 MHz", "Ở 16 MHz")], [
          ["MOV direct, #data", "3", "3", "187.5 ns"],
          ["MOV A, @Ri", "1", "4", "250 ns"],
          ["MOVX A, @DPTR", "1", "4", "250 ns"],
          ["SETB bit / CLR bit / CPL bit", "2", "4", "250 ns"],
          ["LCALL addr16", "3", "4", "250 ns"],
          ["RET", "1", "5", "312.5 ns"]
        ])
      ],
      fw: [
        P("The same C assignment becomes different instructions depending on where the variable lives. Read the generated code, not the C:", "Cùng một phép gán C trở thành các lệnh khác nhau tùy biến nằm ở đâu. Đọc mã được sinh ra, không phải mã C:"),
        CODE("c", "C · SDCC", L(
          "__data  uint8_t d;   /* MOV  _d,#0x5A          direct          */\n__idata uint8_t i;   /* MOV  R0,#_i ; MOV @R0,#0x5A   indirect */\n__xdata uint8_t x;   /* MOV  DPTR,#_x ; MOV A,#0x5A ; MOVX @DPTR,A */\n\nvoid store(void) { d = 0x5A; i = 0x5A; x = 0x5A; }",
          "__data  uint8_t d;   /* MOV  _d,#0x5A          direct          */\n__idata uint8_t i;   /* MOV  R0,#_i ; MOV @R0,#0x5A   indirect */\n__xdata uint8_t x;   /* MOV  DPTR,#_x ; MOV A,#0x5A ; MOVX @DPTR,A */\n\nvoid store(void) { d = 0x5A; i = 0x5A; x = 0x5A; }")),
        P("The comments show the expected shape; the exact instructions depend on the SDCC version and options. Your <code>.lst</code> file is the evidence.", "Comment cho thấy dạng mong đợi; lệnh chính xác phụ thuộc phiên bản và tùy chọn SDCC. File <code>.lst</code> của bạn mới là bằng chứng.")
      ],
      elec: [],
      meas: [
        TASK({
          title: L("Map and listing", "Memory map và listing"), tools: [],
          setup: L("<code>store()</code> above, built with the course options (lesson 03.1).", "Hàm <code>store()</code> ở trên, build với tùy chọn của khóa học (lesson 03.1)."),
          steps: [
            L("Draw the memory map from memory, then check it against the figure.", "Vẽ memory map theo trí nhớ, rồi đối chiếu với hình."),
            L("In the <code>.lst</code> file, find the code for each assignment; write its bytes and clocks from Table 6.13-2.", "Trong file <code>.lst</code>, tìm mã của từng phép gán; ghi số byte và clock theo Table 6.13-2."),
            L("In the <code>.map</code> file, find the addresses of <code>_d</code>, <code>_i</code> and <code>_x</code> and the space each one is in.", "Trong file <code>.map</code>, tìm địa chỉ của <code>_d</code>, <code>_i</code> và <code>_x</code> và vùng nhớ của mỗi biến.")
          ],
          expect: L("<code>__data</code> is cheapest, <code>__xdata</code> the most expensive in bytes and clocks. <code>_i</code> may sit below or above 80H; <code>_x</code> is in XDATA from 0000H.", "<code>__data</code> rẻ nhất, <code>__xdata</code> đắt nhất về byte và clock. <code>_i</code> có thể nằm dưới hoặc trên 80H; <code>_x</code> nằm trong XDATA từ 0000H."),
          record: L("Bytes and clocks per assignment; the three addresses.", "Số byte và clock mỗi phép gán; ba địa chỉ.")
        })
      ],
      fail: [
        UL([
          L("<strong>Pointer to the wrong space.</strong> A generic pointer costs a space tag and runtime checks; a space-specific pointer used for another space reads the wrong byte without any error.", "<strong>Con trỏ trỏ sai vùng.</strong> Con trỏ generic tốn thêm thẻ vùng nhớ và kiểm tra lúc chạy; con trỏ dành cho một vùng mà dùng cho vùng khác sẽ đọc sai byte mà không báo lỗi."),
          L("<strong>Writing 80H+ directly in assembly expecting RAM.</strong> It writes an SFR.", "<strong>Ghi 80H+ bằng direct trong assembly vì nghĩ là RAM.</strong> Thực ra là ghi vào SFR.")
        ])
      ],
      ts: [
        [L("Variable reads back a different value", "Biến đọc lại ra giá trị khác"), L("Pointer type and the space in <code>.map</code>", "Kiểu con trỏ và vùng nhớ trong <code>.map</code>"), L("Access in the wrong space", "Truy cập sai vùng nhớ")],
        [L("Code slower than expected", "Code chậm hơn mong đợi"), L("<code>.lst</code>: MOVX in a hot loop", "<code>.lst</code>: có MOVX trong vòng lặp chạy nhiều"), L("Hot variable in XDATA", "Biến dùng nhiều nằm ở XDATA")]
      ],
      refl: [
        L("Why can the upper 128 bytes of RAM not hold a variable accessed with direct addressing?", "Vì sao 128 byte RAM phía trên không chứa được biến truy cập bằng direct addressing?"),
        L("A table of 64 constant bytes: <code>__code</code> or <code>__xdata</code>? What decides?", "Bảng 64 byte hằng: <code>__code</code> hay <code>__xdata</code>? Điều gì quyết định?")
      ],
      exer: [
        { lvl: "b", v: L("Compute the time of <code>trace_byte()</code>-style loops from Table 6.13-2 before you measure them in 05.2.", "Tính thời gian của các vòng lặp kiểu <code>trace_byte()</code> từ Table 6.13-2 trước khi đo ở 05.2.") },
        { lvl: "c", v: L("Write a 16-byte block copy from XDATA to XDATA using both DPTRs (pseudo-code, then check what SDCC generates for <code>memcpy</code>).", "Viết đoạn chép khối 16 byte từ XDATA sang XDATA dùng cả hai DPTR (pseudo-code, rồi xem SDCC sinh gì cho <code>memcpy</code>).") }
      ]
    },

    /* ================================================================ 05.2 */
    {
      id: "l05-2", num: "05.2", h: 2.5,
      title: L("Where SDCC puts things, and a trace output without UART", "SDCC đặt dữ liệu ở đâu, và trace output khi chưa có UART"),
      kw: ["map file", "mem file", "storage class", "model-small", "__code", "const", "trace", "bit-bang", "SPI decoder", "logic analyzer"],
      tools: ["la"], hw: ["mcu", "c6"], ext: ["la"], per: ["mem", "gpio"], pins: ["P0.0", "P0.1", "P0.3"],
      overview: [
        P("Until UART arrives in Ch 17, the firmware has no voice. This lesson builds one: a two-pin trace output that the logic analyzer decodes as SPI, so the program can report bytes such as addresses, register values and reset flags. You then use it to check, on the running chip, the addresses the linker claims in the <code>.map</code> file.",
          "Cho tới khi có UART ở Ch 17, firmware không có cách nào lên tiếng. Lesson này tạo một cách: trace output hai chân được logic analyzer giải mã như SPI, để chương trình báo ra các byte như địa chỉ, giá trị register và cờ reset. Sau đó bạn dùng nó kiểm tra, trên chip đang chạy, các địa chỉ mà linker ghi trong file <code>.map</code>.")
      ],
      objectives: [
        L("Read the <code>.map</code> and <code>.mem</code> files to find every variable and the space left.", "Đọc file <code>.map</code> và <code>.mem</code> để tìm mọi biến và chỗ còn trống."),
        L("Implement and verify a bit-banged trace output.", "Viết và kiểm chứng một trace output bit-bang."),
        L("Confirm with the trace that a variable is where the linker says.", "Xác nhận bằng trace rằng biến nằm đúng chỗ linker ghi."),
        L("Choose <code>__code</code> for constant tables and see the RAM saved.", "Chọn <code>__code</code> cho bảng hằng và thấy RAM tiết kiệm được.")
      ],
      prereq: { req: ["l05-1", "l04-2", "l04-5"], note: [] },
      scope: [
        { d: "TRM", s: "6.1.5 Data Memory", p: "29", what: L("Spaces the linker fills.", "Các vùng nhớ linker sắp xếp.") },
        { d: "TRM", s: "Table 6.1-1 SFR map", p: "39", what: L("P0 at 80H (bit-addressable), P0M1 B1H, P0M2 B2H, page 0.", "P0 ở 80H (bit-addressable), P0M1 B1H, P0M2 B2H, page 0.") },
        { d: "TRM", s: "6.4.1 GPIO Mode", p: "201", what: L("Push-pull for the trace pins.", "Push-pull cho các chân trace.") },
        { d: "SDCC", s: "SDCC user manual: memory models, storage classes", p: "", what: L("Default placement in <code>--model-small</code>; <code>__code</code> and <code>const</code>.", "Vị trí mặc định ở <code>--model-small</code>; <code>__code</code> và <code>const</code>.") }
      ],
      hwNote: [P("P0.0 (marker), P0.1 (TCLK) and P0.3 (TDAT) on header C6. All three are clean pins: nothing else is connected on the KIT.", "P0.0 (đánh dấu), P0.1 (TCLK) và P0.3 (TDAT) trên header C6. Cả ba là chân sạch: không có gì khác nối vào trên KIT.")],
      extNote: [P("Logic analyzer with at least 3 channels and an SPI decoder in the PC app (gap <a href=\"#/analysis/gaps/g19\">g19</a> for the channel count).", "Logic analyzer có ít nhất 3 kênh và bộ giải mã SPI trong phần mềm PC (gap <a href=\"#/analysis/gaps/g19\">g19</a> về số kênh).")],
      theory: [
        H("What the linker tells you", "Linker cho bạn biết gì"),
        UL([
          L("<code>.map</code>: every area (DATA, IDATA, XDATA, CODE …) with its start address and size, and every global symbol with its address.", "<code>.map</code>: mọi vùng (DATA, IDATA, XDATA, CODE …) với địa chỉ bắt đầu và kích thước, và mọi symbol toàn cục với địa chỉ."),
          L("<code>.mem</code>: a picture of internal RAM (register banks, bit area, variables, stack) plus totals for XDATA and code.", "<code>.mem</code>: hình ảnh RAM nội (register bank, vùng bit, biến, stack) cộng tổng XDATA và code.")
        ]),
        P("In <code>--model-small</code>, a global with no storage class goes to <code>__data</code>. A <code>const</code> table is usually placed in code space by SDCC, but say <code>__code</code> explicitly: it documents the intent and does not depend on compiler defaults.",
          "Ở <code>--model-small</code>, biến toàn cục không ghi storage class nằm ở <code>__data</code>. Bảng <code>const</code> thường được SDCC đặt vào vùng code, nhưng hãy ghi rõ <code>__code</code>: nó ghi lại ý định và không phụ thuộc mặc định của compiler."),
        H("A trace port in two pins", "Cổng trace bằng hai chân"),
        P("Shift the bits out MSB first on TDAT and pulse TCLK after each bit. Configure the logic analyzer SPI decoder with clock = TCLK, MOSI = TDAT, CPOL = 0, CPHA = 0, MSB first, 8 bits, no enable line. The marker on P0.0 frames a message: LOW while the bytes are sent.",
          "Dịch bit ra trên TDAT, MSB trước, và phát một xung TCLK sau mỗi bit. Cấu hình bộ giải mã SPI của logic analyzer: clock = TCLK, MOSI = TDAT, CPOL = 0, CPHA = 0, MSB trước, 8 bit, không có chân enable. Chân đánh dấu P0.0 bao quanh một thông điệp: LOW trong lúc gửi các byte."),
        P("Each bit takes a few instructions of 3–4 clocks (lesson 05.1), so at 16 MHz a TCLK pulse is a few hundred ns wide: 24 MS/s gives several samples per pulse. Check the width on the capture before you trust the decoder.",
          "Mỗi bit tốn vài lệnh 3–4 clock (lesson 05.1), nên ở 16 MHz xung TCLK rộng vài trăm ns: 24 MS/s cho vài mẫu mỗi xung. Kiểm tra độ rộng trên capture trước khi tin bộ giải mã.")
      ],
      fw: [
        CODE("c", "C · SDCC", TRACE_C),
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE trace_msg(tag, bytes[])\n  MARK_LO()                         // frame start on P0.0\n  trace_byte(tag)                   // which message this is\n  FOR EACH b IN bytes  DO trace_byte(b)\n  MARK_HI()                         // frame end\nEND\n\n// example: report where a variable is\nx = 0x5A\ntrace_msg(0x01, [ LOW(&x), HIGH(&x), x ])",
          "PROCEDURE trace_msg(tag, bytes[])\n  MARK_LO()                         // bắt đầu khung trên P0.0\n  trace_byte(tag)                   // thông điệp nào\n  FOR EACH b IN bytes  DO trace_byte(b)\n  MARK_HI()                         // kết thúc khung\nEND\n\n// ví dụ: báo biến nằm ở đâu\nx = 0x5A\ntrace_msg(0x01, [ LOW(&x), HIGH(&x), x ])"))
      ],
      elec: [
        P("The trace pins are push-pull outputs driving only the logic analyzer inputs (high impedance), so the output current is negligible and V<sub>OH</sub> stays close to VDD. Their signal levels need no check; their timing does.", "Các chân trace là output push-pull chỉ lái input logic analyzer (trở kháng cao), nên dòng output không đáng kể và V<sub>OH</sub> gần VDD. Không cần kiểm tra mức tín hiệu, chỉ cần kiểm tra timing.")
      ],
      meas: [
        TASK({
          title: L("Verify the trace port", "Kiểm chứng cổng trace"), tools: ["la"],
          setup: L("CH0 P0.0, CH1 P0.1 (TCLK), CH2 P0.3 (TDAT), ground on C5 GND1. 24 MS/s, trigger on the falling edge of CH0. SPI decoder as described above.", "CH0 P0.0, CH1 P0.1 (TCLK), CH2 P0.3 (TDAT), mass ở GND1 của C5. 24 MS/s, trigger cạnh xuống CH0. Bộ giải mã SPI như mô tả ở trên."),
          steps: [
            L("Send the fixed pattern 55H, AAH, 01H, 80H once after reset.", "Gửi mẫu cố định 55H, AAH, 01H, 80H một lần sau reset."),
            L("Read the decoder output; measure the narrowest TCLK pulse and the time per byte.", "Đọc kết quả bộ giải mã; đo xung TCLK hẹp nhất và thời gian mỗi byte.")
          ],
          expect: L("The decoder shows exactly 55 AA 01 80. The narrowest pulse spans at least 3 samples (125 ns); if not, the decoder result is not evidence.", "Bộ giải mã hiện đúng 55 AA 01 80. Xung hẹp nhất dài ít nhất 3 mẫu (125 ns); nếu không, kết quả bộ giải mã không phải bằng chứng."),
          record: L("Decoded bytes, narrowest TCLK pulse, time per byte.", "Các byte giải mã được, xung TCLK hẹp nhất, thời gian mỗi byte.")
        }),
        TASK({
          title: L("Linker map against the running chip", "Map của linker so với chip đang chạy"), tools: ["la"],
          setup: L("Globals <code>__data uint8_t d</code>, <code>__idata uint8_t i</code>, <code>__xdata uint8_t x</code>; report their addresses with <code>trace_msg</code>.", "Các biến toàn cục <code>__data uint8_t d</code>, <code>__idata uint8_t i</code>, <code>__xdata uint8_t x</code>; báo địa chỉ của chúng bằng <code>trace_msg</code>."),
          steps: [
            L("Write the expected addresses from the <code>.map</code> file before programming.", "Ghi địa chỉ mong đợi từ file <code>.map</code> trước khi nạp."),
            L("Program, capture, compare.", "Nạp, capture, so sánh."),
            L("Add a 32-byte table without <code>__code</code>, rebuild, and compare <code>.mem</code>; then add <code>__code</code>.", "Thêm một bảng 32 byte không có <code>__code</code>, build lại và so sánh <code>.mem</code>; rồi thêm <code>__code</code>.")
          ],
          expect: L("Addresses match the map. Without <code>__code</code> a non-const table uses 32 bytes of RAM; with <code>__code</code> it moves to flash.", "Địa chỉ khớp với map. Không có <code>__code</code>, bảng không const chiếm 32 byte RAM; có <code>__code</code> nó chuyển sang flash."),
          record: L("Expected and measured addresses; RAM used in both table versions.", "Địa chỉ mong đợi và đo được; RAM dùng trong cả hai phiên bản bảng.")
        })
      ],
      fail: [
        UL([
          L("<strong>Decoder set to CPHA = 1.</strong> Every byte is shifted by one bit; the result looks plausible but is wrong. Always send a known pattern first.", "<strong>Bộ giải mã đặt CPHA = 1.</strong> Mỗi byte lệch một bit; kết quả trông hợp lý nhưng sai. Luôn gửi một mẫu đã biết trước."),
          L("<strong>Trace inside a timing measurement.</strong> Sending bytes takes tens of µs and changes the timing you wanted to see.", "<strong>Trace bên trong một phép đo timing.</strong> Gửi byte tốn hàng chục µs và làm thay đổi timing bạn muốn xem.")
        ])
      ],
      ts: [
        [L("Decoder shows garbage", "Bộ giải mã ra dữ liệu rác"), L("Channel mapping, CPOL/CPHA, bit order", "Gán kênh, CPOL/CPHA, thứ tự bit"), L("Decoder settings", "Thiết lập bộ giải mã")],
        [L("No edges on TCLK", "Không có cạnh trên TCLK"), L("P0M1/P0M2 bits for P0.1", "Các bit P0M1/P0M2 của P0.1"), L("Pin left input-only", "Chân vẫn ở input-only")],
        [L("Bytes shifted by one bit", "Các byte lệch một bit"), L("Pulse width in samples", "Độ rộng xung tính theo mẫu"), L("Pulses too short for the sample rate", "Xung quá ngắn so với sample rate")]
      ],
      refl: [
        L("What does the trace port cost in code size, time and pins, and when would you remove it?", "Cổng trace tốn bao nhiêu code, thời gian và chân, và khi nào bạn bỏ nó đi?"),
        L("The map says one thing and the trace another. Which do you believe and how do you find out?", "Map nói một đằng, trace nói một nẻo. Bạn tin cái nào và làm sao tìm ra?")
      ],
      exer: [
        { lvl: "b", v: L("Add <code>trace_u16()</code> that sends a 16-bit value high byte first.", "Thêm <code>trace_u16()</code> gửi giá trị 16-bit, byte cao trước.") },
        { lvl: "c", v: L("Dump 16 bytes of XDATA starting at 0000H after reset, power off for a minute, and dump again. What does this say about RAM content after power-on (TRM p176)?", "Dump 16 byte XDATA từ 0000H sau reset, tắt nguồn một phút rồi dump lại. Điều này nói gì về nội dung RAM sau khi cấp nguồn (TRM p176)?") },
        { lvl: "x", v: L("Make the trace pins configurable at build time and measure the time cost of one <code>trace_byte()</code> with the marker.", "Cho phép chọn chân trace lúc build và đo thời gian của một lần <code>trace_byte()</code> bằng chân đánh dấu.") }
      ]
    },

    /* ================================================================ 05.3 */
    {
      id: "l05-3", num: "05.3", h: 2.5,
      title: L("The stack: how deep it goes and how to catch an overflow", "Stack: sâu tới đâu và cách bắt tràn stack"),
      kw: ["stack", "SP", "stack pointer", "call depth", "overflow", "high-water mark", "stack painting", "reentrant", "overlay", "idata"],
      tools: ["la"], hw: ["mcu", "c6"], ext: ["la"], per: ["mem"], pins: ["P0.0", "P0.1", "P0.3"],
      overview: [
        P("The 8051 stack lives in the 256 bytes of internal RAM, together with registers and variables. It grows upward from wherever SP starts, and nothing stops it when it reaches the top. This lesson estimates stack use from the code, then measures the real maximum on the running chip by painting unused RAM with a pattern and reading it back.",
          "Stack của 8051 nằm trong 256 byte RAM nội, cùng với register và biến. Nó tăng dần lên từ chỗ SP bắt đầu, và không có gì ngăn nó lại khi tới đỉnh. Lesson này ước lượng lượng stack dùng từ code, rồi đo mức tối đa thực tế trên chip đang chạy bằng cách tô RAM chưa dùng bằng một mẫu và đọc lại.")
      ],
      objectives: [
        L("Explain how SP moves on CALL, RET, PUSH, POP and an interrupt.", "Giải thích SP thay đổi thế nào khi CALL, RET, PUSH, POP và khi có interrupt."),
        L("Estimate worst-case stack depth from the call tree.", "Ước lượng độ sâu stack tệ nhất từ cây lời gọi hàm."),
        L("Measure the stack high-water mark with stack painting.", "Đo mức cao nhất của stack bằng phương pháp tô stack."),
        L("Recognise the symptoms of a stack collision.", "Nhận biết triệu chứng của stack đè lên vùng khác.")
      ],
      prereq: { req: ["l05-2"], note: [] },
      scope: [
        { d: "TRM", s: "6.1.5 Data Memory (stack)", p: "29", what: L("SP = 07H after reset; pre-increment on push, post-decrement on pop; any return address goes on the stack.", "SP = 07H sau reset; tăng trước khi push, giảm sau khi pop; mọi địa chỉ trả về đều nằm trên stack.") },
        { d: "TRM", s: "On-Chip XRAM", p: "31", what: L("The stack cannot be placed in XRAM.", "Không đặt stack trong XRAM được.") },
        { d: "TRM", s: "Table 6.13-2", p: "354–", what: L("LCALL pushes 2 bytes; PUSH/POP 1 byte.", "LCALL push 2 byte; PUSH/POP 1 byte.") },
        { d: "SDCC", s: "SDCC user manual: stack, overlaying, reentrant functions", p: "", what: L("Where SDCC starts the stack; why locals are not on the stack by default.", "SDCC đặt stack bắt đầu ở đâu; vì sao biến local mặc định không nằm trên stack.") }
      ],
      hwNote: [P("Trace port of lesson 05.2.", "Cổng trace của lesson 05.2.")],
      extNote: [],
      theory: [
        H("How SP moves", "SP di chuyển thế nào"),
        P("SP points to the last used byte. A push first increments SP, then writes; a pop first reads, then decrements (TRM p29). LCALL pushes the 2-byte return address. An interrupt also pushes 2 bytes, and the ISR pushes every register it saves (from Ch 12 this is often 10 bytes or more).",
          "SP trỏ tới byte đã dùng cuối cùng. Push tăng SP trước rồi mới ghi; pop đọc trước rồi mới giảm (TRM p29). LCALL push 2 byte địa chỉ trả về. Interrupt cũng push 2 byte, và ISR push mọi register mà nó lưu (từ Ch 12, con số này thường từ 10 byte trở lên)."),
        H("Why locals usually do not use the stack", "Vì sao biến local thường không dùng stack"),
        P("By default SDCC places the locals and parameters of non-reentrant functions in fixed RAM locations and lets functions that never run at the same time share them (overlaying). The stack then holds mainly return addresses and saved registers. Functions declared <code>__reentrant</code> put their locals on the stack, which is where deep recursion or large local arrays become dangerous.",
          "Mặc định SDCC đặt biến local và tham số của hàm không reentrant ở các vị trí RAM cố định, và cho các hàm không bao giờ chạy cùng lúc dùng chung chúng (overlaying). Khi đó stack chủ yếu chứa địa chỉ trả về và register được lưu. Hàm khai báo <code>__reentrant</code> đặt biến local trên stack, và đó là lúc đệ quy sâu hay mảng local lớn trở nên nguy hiểm."),
        H("Estimate, then measure", "Ước lượng rồi đo"),
        CODE("text", L("Worst-case estimate", "Ước lượng tệ nhất"), "depth(main) = max over call paths of  Σ ( 2 bytes per call + saved registers )\n             + worst ISR frame (from Ch 12)\nspace       = top of RAM (FFH) − initial SP\nmargin      = space − depth            // must stay clearly positive"),
        P("Estimates miss compiler helper calls and indirect calls, so the course always confirms with a measurement: fill the free area with a known pattern at startup, run the worst case, then search from the top down for the first byte that is no longer the pattern.",
          "Ước lượng thường bỏ sót các lời gọi hàm hỗ trợ của compiler và lời gọi gián tiếp, nên khóa học luôn xác nhận bằng phép đo: tô vùng trống bằng một mẫu đã biết lúc khởi động, chạy trường hợp tệ nhất, rồi tìm từ trên xuống byte đầu tiên không còn là mẫu.")
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "CONST PAINT = 0xA5\nPROCEDURE paint_stack()            // early in main(), before deep calls\n  FOR a FROM SP + 8 TO 0xFF  DO idata[a] = PAINT   // keep a guard above live frames\nEND\nFUNCTION stack_high_water() RETURNS address\n  a = 0xFF\n  WHILE a > SP AND idata[a] == PAINT  DO a = a - 1\n  RETURN a                          // highest address ever written\nEND",
          "CONST PAINT = 0xA5\nPROCEDURE paint_stack()            // sớm trong main(), trước các lời gọi sâu\n  FOR a FROM SP + 8 TO 0xFF  DO idata[a] = PAINT   // chừa vùng đệm phía trên các frame đang dùng\nEND\nFUNCTION stack_high_water() RETURNS address\n  a = 0xFF\n  WHILE a > SP AND idata[a] == PAINT  DO a = a - 1\n  RETURN a                          // địa chỉ cao nhất từng bị ghi\nEND")),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0x81) SP;\n\nvoid paint_stack(void)\n{\n    __idata uint8_t *p = (__idata uint8_t *)(SP + 8);\n    while ((uint8_t)p != 0) { *p = 0xA5; p++; }   /* up to FFH, wraps to 00H */\n}\n\nuint8_t stack_high_water(void)\n{\n    uint8_t a = 0xFF;\n    while (a > SP && *(__idata uint8_t *)a == 0xA5) a--;\n    return a;\n}",
          "__sfr __at (0x81) SP;\n\nvoid paint_stack(void)\n{\n    __idata uint8_t *p = (__idata uint8_t *)(SP + 8);\n    while ((uint8_t)p != 0) { *p = 0xA5; p++; }   /* tới FFH, quay về 00H */\n}\n\nuint8_t stack_high_water(void)\n{\n    uint8_t a = 0xFF;\n    while (a > SP && *(__idata uint8_t *)a == 0xA5) a--;\n    return a;\n}")),
        P("The painting must not overwrite live data: it starts a guard distance above the current SP and runs early, before any deep call. A random program byte that happens to equal A5H makes the result one byte optimistic; repeat with a second pattern to rule this out.", "Việc tô stack không được ghi đè dữ liệu đang dùng: nó bắt đầu cách SP hiện tại một khoảng đệm và chạy sớm, trước mọi lời gọi sâu. Một byte của chương trình vô tình bằng A5H làm kết quả lạc quan một byte; lặp lại với mẫu thứ hai để loại trừ.")
      ],
      elec: [],
      meas: [
        TASK({
          title: L("Measure stack depth", "Đo độ sâu stack"), tools: ["la"],
          setup: L("Program with three nested functions (depth 3) and the paint/measure code; trace port connected.", "Chương trình có ba hàm lồng nhau (độ sâu 3) và code tô/đo stack; cổng trace đã nối."),
          steps: [
            L("Read the initial SP from the <code>.map</code>/<code>.mem</code> files and predict the high-water mark.", "Đọc SP ban đầu từ file <code>.map</code>/<code>.mem</code> và dự đoán mức cao nhất."),
            L("Run, then trace initial SP and high-water mark.", "Chạy, rồi trace SP ban đầu và mức cao nhất."),
            L("Increase the nesting to 6, then make the deepest function <code>__reentrant</code> with a 16-byte local array. Measure each case.", "Tăng độ lồng lên 6, rồi đổi hàm sâu nhất thành <code>__reentrant</code> với mảng local 16 byte. Đo từng trường hợp.")
          ],
          expect: L("About 2 bytes per extra call level; the reentrant array adds about 16 bytes. Any difference from your estimate points to helper calls or saved registers: find them in the <code>.lst</code> file.", "Khoảng 2 byte mỗi cấp gọi thêm; mảng reentrant thêm khoảng 16 byte. Mọi chênh lệch so với ước lượng chỉ ra lời gọi hỗ trợ hoặc register được lưu: tìm chúng trong file <code>.lst</code>."),
          record: L("Initial SP, high-water mark per case, margin to FFH.", "SP ban đầu, mức cao nhất mỗi trường hợp, khoảng dự trữ tới FFH.")
        })
      ],
      fail: [
        UL([
          L("<strong>Silent collision.</strong> The 8051 has no stack limit check: an overflow wraps past FFH and overwrites registers and variables in low RAM; the program then fails somewhere unrelated.", "<strong>Đè lên nhau mà không báo.</strong> 8051 không kiểm tra giới hạn stack: tràn stack quay vòng qua FFH và ghi đè register và biến ở RAM thấp; chương trình sau đó lỗi ở một chỗ chẳng liên quan."),
          L("<strong>Only measuring the easy path.</strong> The high-water mark is only as good as the worst case you actually ran, including interrupts (Ch 12).", "<strong>Chỉ đo nhánh dễ.</strong> Mức cao nhất chỉ đáng tin bằng trường hợp tệ nhất mà bạn thực sự đã chạy, kể cả interrupt (Ch 12).")
        ])
      ],
      ts: [
        [L("Program fails after adding a feature far from the failure", "Chương trình lỗi sau khi thêm một chức năng ở xa chỗ lỗi"), L("High-water mark versus FFH", "Mức cao nhất so với FFH"), L("Stack overflow", "Tràn stack")],
        [L("High-water equals SP + 8", "Mức cao nhất bằng SP + 8"), L("Was the worst case run after painting?", "Trường hợp tệ nhất có chạy sau khi tô không?"), L("Measurement made too early", "Đo quá sớm")]
      ],
      refl: [
        L("Why is a stack overflow on the 8051 usually reported as a different bug?", "Vì sao tràn stack trên 8051 thường bị báo như một lỗi khác?"),
        L("What margin would you require before calling a design finished, and why?", "Bạn yêu cầu khoảng dự trữ bao nhiêu trước khi coi một thiết kế là xong, và vì sao?")
      ],
      exer: [
        { lvl: "b", v: L("Compute by hand the stack depth of a call chain main → a → b → c with no saved registers.", "Tính bằng tay độ sâu stack của chuỗi gọi main → a → b → c khi không lưu register.") },
        { lvl: "c", v: L("Write a recursive factorial as <code>__reentrant</code>; find the largest argument that keeps a 32-byte margin.", "Viết hàm giai thừa đệ quy <code>__reentrant</code>; tìm đối số lớn nhất mà vẫn giữ được 32 byte dự trữ.") },
        { lvl: "x", v: L("Add a periodic stack check that lights LED3 when the margin falls below 16 bytes. Where in the program must it run?", "Thêm kiểm tra stack định kỳ làm sáng LED3 khi khoảng dự trữ dưới 16 byte. Nó phải chạy ở đâu trong chương trình?") }
      ]
    }
  ]);
})(window.LK);
