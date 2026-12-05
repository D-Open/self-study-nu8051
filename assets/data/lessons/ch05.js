/*
 * Chapter 05: 8051 core & memory map (7.5 h)
 * Facts: TRM Rev 1.05 §6.1 (p22–37), §6.13 Instruction Set (p354–357);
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
      id: "l05-1", num: "05.1", h: 2,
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
      id: "l05-2", num: "05.2", h: 2,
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
      id: "l05-3", num: "05.3", h: 1.5,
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
    },
    /* ================================================================ 05.4 */
    {
      id: "l05-4", num: "05.4", h: 2,
      title: L("Counting clocks: execution time from the assembly listing, and a busy-wait delay", "Đếm clock: thời gian thực thi từ listing ASM, và hàm delay bằng vòng lặp"),
      kw: ["clock cycle", "machine cycle", "1T core", "instruction timing", "Table 6.13-2", ".lst", ".rst", "NOP", "DJNZ", "busy-wait", "delay_us", "delay_ms", "inline assembly", "__naked", "calling convention", "DPL", "M40"],
      tools: ["osc", "la"], hw: ["mcu", "c6"], ext: ["osc", "la"], per: ["mem"], pins: ["P0.0"],
      overview: [
        P("So far a delay was found by trial: change a constant, measure, repeat (03.5). On the MS51 every instruction takes a fixed number of clocks, and the TRM lists them. In this lesson you read the assembly that SDCC generated, add up the clocks, turn them into time with FSYS, and check the prediction with the marker. The lesson ends with <code>delay_us()</code> and <code>delay_ms()</code> written in assembly, so their time is known before the first measurement. The course uses these two functions until 16.3 replaces busy waits with the system tick.",
          "Tới giờ, delay được tìm bằng cách thử: đổi hằng số, đo, lặp lại (03.5). Trên MS51, mỗi lệnh tốn một số clock cố định và TRM liệt kê chúng. Trong lesson này bạn đọc mã assembly do SDCC sinh ra, cộng số clock, đổi ra thời gian theo FSYS, rồi kiểm tra dự đoán bằng chân đánh dấu. Lesson kết thúc với <code>delay_us()</code> và <code>delay_ms()</code> viết bằng assembly, nên thời gian của chúng đã biết trước lần đo đầu tiên. Khóa học dùng hai hàm này cho tới khi 16.3 thay các busy wait bằng system tick.")
      ],
      objectives: [
        L("Find the clock count of any instruction in TRM Table 6.13-2.", "Tìm số clock của bất kỳ lệnh nào trong TRM Table 6.13-2."),
        L("Read the SDCC listing of a C function and mark its entry, loop body and exit.", "Đọc listing SDCC của một hàm C và đánh dấu phần vào, thân vòng lặp và phần ra."),
        L("Write the execution time of a loop as T(n) = a·n + b clocks and convert it at 24 and 16 MHz.", "Viết thời gian thực thi của vòng lặp dưới dạng T(n) = a·n + b clock và đổi ra thời gian ở 24 và 16 MHz."),
        L("Build <code>delay_us()</code> and <code>delay_ms()</code> whose time follows from the listing, and verify them with the marker.", "Xây dựng <code>delay_us()</code> và <code>delay_ms()</code> có thời gian suy ra từ listing, và kiểm chứng bằng chân đánh dấu."),
        L("Name what makes a busy-wait delay longer than computed.", "Nêu được những gì làm busy-wait delay dài hơn giá trị tính toán.")
      ],
      prereq: { req: ["l05-1", "l03-5", "l04-5"], note: [P("The listing files of 03.1 and the P0.0 marker of 04.5 are used throughout.", "Lesson dùng các file listing của 03.1 và chân đánh dấu P0.0 của 04.5.")] },
      scope: [
        { d: "TRM", s: "6.13.1 Instruction Set and Address Mode", p: "354", what: L("1T core: one clock per machine cycle; instruction timing differs from the 12T 80C51.", "Lõi 1T: một clock mỗi machine cycle; thời gian lệnh khác 80C51 12T.") },
        { d: "TRM", s: "Table 6.13-2 Instruction Set", p: "355–357", what: L("Bytes and clock cycles of every instruction.", "Số byte và số clock của mọi lệnh.") },
        { d: "TRM", s: "6.2.1 Clock System", p: "166", what: L("FSYS = 16 MHz HIRC after reset; 24 MHz from 06.3.", "FSYS = 16 MHz HIRC sau reset; 24 MHz từ 06.3.") },
        { d: "DS", s: "8.3.1 HIRC", p: "40", what: L("HIRC tolerance: the accuracy limit of any delay derived from FSYS.", "Dung sai HIRC: giới hạn độ chính xác của mọi delay suy ra từ FSYS.") },
        { d: "SDCC", s: "SDCC user manual: parameter passing, inline assembly, __naked", p: "", what: L("First parameter in DPL (DPH:DPL for 16 bit); <code>__asm … __endasm</code>; a naked function has no compiler-made entry or exit code. Version-dependent: check your listing.", "Tham số đầu tiên nằm trong DPL (DPH:DPL nếu 16 bit); <code>__asm … __endasm</code>; hàm naked không có code vào/ra do compiler tạo. Phụ thuộc phiên bản: kiểm tra listing của bạn.") }
      ],
      hwNote: [P("P0.0 marker on header C6, as in 04.5. No other wiring.", "Chân đánh dấu P0.0 trên header C6, như ở 04.5. Không đấu nối gì thêm.")],
      extNote: [P("Oscilloscope for pulses below a few µs: one clock is 62.5 ns at 16 MHz, more than one sample of the 24 MS/s logic analyzer only barely. Logic analyzer for delays in the ms range.", "Oscilloscope cho xung ngắn hơn vài µs: một clock là 62.5 ns ở 16 MHz, chỉ hơn một mẫu của logic analyzer 24 MS/s một chút. Logic analyzer cho delay cỡ ms.")],
      theory: [
        H("Clocks, not machine cycles", "Clock, không phải machine cycle"),
        P("The classic 80C51 needs 12 oscillator clocks per machine cycle. The MS51 has a 1T core: one clock per machine cycle (TRM p354), and each instruction takes 1 to 6 clocks. Time therefore follows directly: t = clocks / FSYS. One clock is 41.7 ns at 24 MHz and 62.5 ns at 16 MHz. Until 06.3 switches the clock, the chip runs at the 16 MHz reset default, so this lesson measures at 16 MHz and also predicts the 24 MHz values that 06.3 checks.",
          "80C51 cổ điển cần 12 clock oscillator cho mỗi machine cycle. MS51 có lõi 1T: một clock mỗi machine cycle (TRM p354), và mỗi lệnh tốn từ 1 tới 6 clock. Vì vậy thời gian suy ra trực tiếp: t = số clock / FSYS. Một clock là 41.7 ns ở 24 MHz và 62.5 ns ở 16 MHz. Cho tới khi 06.3 chuyển clock, chip chạy ở 16 MHz mặc định sau reset, nên lesson này đo ở 16 MHz và dự đoán luôn giá trị ở 24 MHz để 06.3 kiểm tra."),
        TBL([L("Instruction", "Lệnh"), L("Bytes", "Byte"), L("Clocks", "Clock"), L("Typical use", "Dùng cho")], [
          ["NOP", "1", "1", L("Padding", "Chèn thêm thời gian")],
          ["MOV A,Rn / MOV Rn,A", "1", "1", L("Register copy", "Chép register")],
          ["MOV Rn,#data", "2", "2", L("Load a loop counter", "Nạp bộ đếm vòng lặp")],
          ["MOV A,direct", "2", "3", L("Read a variable or DPL", "Đọc biến hoặc DPL")],
          ["MOV direct,direct", "3", "4", L("Copy DPL into a RAM variable", "Chép DPL vào biến RAM")],
          ["ORL A,direct", "2", "3", L("Test a 16-bit value for zero", "Kiểm tra giá trị 16 bit bằng 0")],
          ["DEC Rn / DEC direct", "1 / 2", "3 / 4", L("Decrement", "Giảm 1")],
          ["DJNZ Rn,rel", "2", "4", L("The cheapest loop", "Vòng lặp rẻ nhất")],
          ["DJNZ direct,rel", "3", "5", L("Loop on a RAM variable", "Vòng lặp trên biến RAM")],
          ["CJNE Rn,#data,rel", "3", "4", L("Compare and loop", "So sánh và lặp")],
          ["JZ / JNZ rel", "2", "3", L("Test A", "Kiểm tra A")],
          ["SJMP rel", "2", "3", L("Jump back", "Nhảy về")],
          ["SETB bit / CLR bit", "2", "4", L("Marker (04.5)", "Chân đánh dấu (04.5)")],
          ["LCALL addr16", "3", "4", L("Call", "Gọi hàm")],
          ["RET", "1", "5", L("Return", "Trở về")]
        ], "reg-table"),
        P("Excerpt of TRM Table 6.13-2 (p355–357). Every number used below comes from this table; look up any other instruction there.", "Trích TRM Table 6.13-2 (p355–357). Mọi con số dùng bên dưới lấy từ bảng này; tra mọi lệnh khác ở đó."),
        NOTE("warn", L("Document inconsistency M40", "Mâu thuẫn tài liệu M40"), L("Table 6.13-2 gives one clock count for each conditional jump (JZ, JNZ, DJNZ, CJNE, JB …). It does not say whether the count is the same when the jump is taken and when it falls through, and it says nothing about flash wait states at 24 MHz. The course assumes the same count on both paths and no wait states, and Task 1 checks both assumptions.",
          "Table 6.13-2 cho mỗi lệnh nhảy có điều kiện (JZ, JNZ, DJNZ, CJNE, JB …) một số clock duy nhất. Bảng không nói số clock có giống nhau khi lệnh nhảy và khi không nhảy hay không, và không nói gì về wait state của flash ở 24 MHz. Khóa học giả định số clock như nhau ở cả hai nhánh và không có wait state; Bài đo 1 kiểm tra cả hai giả định.")),
        H("Where to read the assembly", "Đọc assembly ở đâu"),
        P("For each C file SDCC writes a <code>.lst</code> file with the generated assembly under each C line; after linking, the <code>.rst</code> file shows the same code with final addresses (03.1). Count in the <code>.lst</code>; use the <code>.rst</code> when an address matters. Search for the label <code>_name</code> of the function, then write the clock count from Table 6.13-2 next to every instruction.",
          "Với mỗi file C, SDCC tạo file <code>.lst</code> chứa assembly sinh ra dưới từng dòng C; sau khi link, file <code>.rst</code> cho thấy cùng code đó với địa chỉ cuối cùng (03.1). Đếm trên <code>.lst</code>; dùng <code>.rst</code> khi cần địa chỉ. Tìm nhãn <code>_name</code> của hàm, rồi ghi số clock theo Table 6.13-2 cạnh từng lệnh."),
        H("From listing to formula", "Từ listing tới công thức"),
        P("A loop has three parts: entry code that runs once, a body that runs n times, and exit code that runs once. Add the call itself: the caller loads the argument and executes LCALL, and the function ends with RET. The result is a straight line, T(n) = a·n + b clocks: a is the cost of one pass, b the fixed overhead.",
          "Một vòng lặp có ba phần: code vào chạy một lần, thân chạy n lần, và code ra chạy một lần. Cộng thêm chính lời gọi hàm: bên gọi nạp đối số và thực hiện LCALL, và hàm kết thúc bằng RET. Kết quả là một đường thẳng, T(n) = a·n + b clock: a là chi phí một vòng, b là phần cố định."),
        CODE("asm", L("Example: a C loop and a typical SDCC listing", "Ví dụ: vòng lặp C và listing SDCC điển hình"), L(
          "; void delay8(uint8_t n) { volatile uint8_t i; for (i = n; i != 0; i--) ; }\n; typical SDCC output: names and order differ between versions\n;                                                       clocks\n_delay8:\n        mov   _delay8_i_65536_1,dpl    ; i = n            4   once\n00101$:\n        mov   a,_delay8_i_65536_1      ; test i           3   n passes\n        jz    00103$                   ;                  3   n passes\n        dec   _delay8_i_65536_1        ; i--              4   n passes\n        sjmp  00101$                   ;                  3   n passes\n00103$:\n        ret                            ;                  5   once\n; last test (i = 0): mov a + jz = 6 clocks, once\n; caller: mov dpl,#n (3) + lcall _delay8 (4)",
          "; void delay8(uint8_t n) { volatile uint8_t i; for (i = n; i != 0; i--) ; }\n; output SDCC điển hình: tên và thứ tự khác nhau giữa các phiên bản\n;                                                       clock\n_delay8:\n        mov   _delay8_i_65536_1,dpl    ; i = n            4   một lần\n00101$:\n        mov   a,_delay8_i_65536_1      ; kiểm tra i       3   n vòng\n        jz    00103$                   ;                  3   n vòng\n        dec   _delay8_i_65536_1        ; i--              4   n vòng\n        sjmp  00101$                   ;                  3   n vòng\n00103$:\n        ret                            ;                  5   một lần\n; lần kiểm tra cuối (i = 0): mov a + jz = 6 clock, một lần\n; bên gọi: mov dpl,#n (3) + lcall _delay8 (4)")),
        CODE("text", L("The formula", "Công thức"), L(
          "a = 3 + 3 + 4 + 3                       = 13 clocks per pass\nb = 3 + 4 (call) + 4 (i = n) + 6 (last test) + 5 (ret) = 22 clocks\nT(n) = 13·n + 22 clocks\nn = 200:  2622 clocks = 109.25 µs at 24 MHz  (163.9 µs at 16 MHz)",
          "a = 3 + 3 + 4 + 3                       = 13 clock mỗi vòng\nb = 3 + 4 (gọi) + 4 (i = n) + 6 (kiểm tra cuối) + 5 (ret) = 22 clock\nT(n) = 13·n + 22 clock\nn = 200:  2622 clock = 109.25 µs ở 24 MHz  (163.9 µs ở 16 MHz)")),
        P("<code>volatile</code> is what keeps the loop in the program: without it SDCC may delete an empty loop (03.5). It also makes the loop slow, because <code>i</code> lives in RAM: 13 clocks per pass, where a register loop needs 4. A different SDCC version or optimisation option changes the listing, and the time changes with it. That is why the course delay is written in assembly.",
          "Chính <code>volatile</code> giữ vòng lặp lại trong chương trình: không có nó, SDCC có thể xóa vòng lặp rỗng (03.5). Nó cũng làm vòng lặp chậm, vì <code>i</code> nằm trong RAM: 13 clock mỗi vòng, trong khi vòng lặp trên register chỉ cần 4. Đổi phiên bản SDCC hay tùy chọn tối ưu thì listing đổi, và thời gian đổi theo. Vì vậy delay của khóa học được viết bằng assembly."),
        H("Delay functions with a known time", "Hàm delay có thời gian biết trước"),
        P("<code>DJNZ Rn</code> costs 4 clocks and needs no RAM. Two nested DJNZ loops, padded with NOPs, give any number of clocks. Choose the cost of one pass first, then the counts:",
          "<code>DJNZ Rn</code> tốn 4 clock và không cần RAM. Hai vòng DJNZ lồng nhau, chèn thêm NOP, cho ra bất kỳ số clock nào. Chọn chi phí một vòng trước, rồi tới số lần lặp:"),
        CODE("text", L("Design of the two loops", "Thiết kế hai vòng lặp"), L(
          "delay_us, one pass = 1 µs:\n  mov r6,#K (2) + nop + nop (2) + K × djnz r6 (4) + djnz r7 (4) = 8 + 4K clocks\n  8 + 4K = FSYS in MHz   ->  K = 4 at 24 MHz,  K = 2 at 16 MHz\n\ndelay_ms, one block = 1000 clocks:\n  mov r5,#248 (2) + nop + nop (2) + 248 × djnz r5 (4) + djnz r6 (4) = 1000 clocks\n  blocks per ms: M = FSYS in MHz   ->  M = 24 at 24 MHz,  M = 16 at 16 MHz",
          "delay_us, một vòng = 1 µs:\n  mov r6,#K (2) + nop + nop (2) + K × djnz r6 (4) + djnz r7 (4) = 8 + 4K clock\n  8 + 4K = FSYS tính theo MHz   ->  K = 4 ở 24 MHz,  K = 2 ở 16 MHz\n\ndelay_ms, một khối = 1000 clock:\n  mov r5,#248 (2) + nop + nop (2) + 248 × djnz r5 (4) + djnz r6 (4) = 1000 clock\n  số khối mỗi ms: M = FSYS tính theo MHz   ->  M = 24 ở 24 MHz,  M = 16 ở 16 MHz"))
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE delay_us(n)                  // n = 0..255\n  REPEAT n times                        // one pass = FSYS_MHz clocks = 1 µs\n    REPEAT K times: nothing             // K × DJNZ\nEND\n\nPROCEDURE delay_ms(n)                  // n = 0..65535\n  WHILE n != 0\n    REPEAT M times                      // M = FSYS_MHz\n      REPEAT 248 times: nothing         // one block = 1000 clocks\n    n = n - 1                           // 16 bit: adds 21 clocks per ms\nEND",
          "PROCEDURE delay_us(n)                  // n = 0..255\n  LẶP n lần                             // một vòng = FSYS_MHz clock = 1 µs\n    LẶP K lần: không làm gì             // K × DJNZ\nEND\n\nPROCEDURE delay_ms(n)                  // n = 0..65535\n  WHILE n != 0\n    LẶP M lần                           // M = FSYS_MHz\n      LẶP 248 lần: không làm gì         // một khối = 1000 clock\n    n = n - 1                           // 16 bit: thêm 21 clock mỗi ms\nEND")),
        P("Here the instructions themselves are the subject, so the code is shown in full. It is C with inline assembly; each asm line carries its clock count from Table 6.13-2.", "Ở đây chính các lệnh là trọng tâm, nên code được trình bày đầy đủ. Đó là C với inline assembly; mỗi dòng asm ghi kèm số clock theo Table 6.13-2."),
        CODE("c", L("C · SDCC: delay.c", "C · SDCC: delay.c"), L(
          "/* delay.c: busy-wait delays whose time is computed from TRM Table 6.13-2 */\n#include <stdint.h>\n\n#ifndef FSYS_HZ\n#error \"define FSYS_HZ (16000000 or 24000000)\"\n#endif\n#if FSYS_HZ == 24000000\n#define US_K  4                 /* 8 + 4*4 = 24 clocks per us          */\n#define MS_M  24                /* 24 blocks of 1000 clocks per ms     */\n#elif FSYS_HZ == 16000000\n#define US_K  2                 /* 8 + 4*2 = 16 clocks per us          */\n#define MS_M  16\n#else\n#error \"delay.c supports FSYS = 16 or 24 MHz only\"\n#endif\n\n/* delay_us(n), n = 0..255: (8 + 4*US_K)*n + 19 clocks, call included */\nvoid delay_us(uint8_t n) __naked\n{\n    n;                          /* n arrives in DPL                    */\n    __asm\n        mov   a,dpl             ; 3\n        jz    00009$            ; 3   n = 0: return at once\n        mov   r7,a              ; 1\n00001$: mov   r6,#US_K          ; 2   one pass = 1 us\n        nop                     ; 1\n        nop                     ; 1\n00002$: djnz  r6,00002$         ; 4 x US_K\n        djnz  r7,00001$         ; 4\n00009$: ret                     ; 5\n    __endasm;\n}\n\n/* delay_ms(n), n = 0..65535: about (1000*MS_M + 21)*n + 24 clocks */\nvoid delay_ms(uint16_t n) __naked\n{\n    n;                          /* n arrives in DPH:DPL                */\n    __asm\n        mov   a,dpl             ; 3\n        orl   a,dph             ; 3\n        jz    00019$            ; 3\n00011$: mov   r6,#MS_M          ; 2\n00012$: mov   r5,#248           ; 2   one block = 1000 clocks\n        nop                     ; 1\n        nop                     ; 1\n00013$: djnz  r5,00013$         ; 4 x 248\n        djnz  r6,00012$         ; 4\n        mov   a,dpl             ; 3   n = n - 1, 16 bit\n        jnz   00014$            ; 3\n        dec   dph               ; 4   only when DPL was 0\n00014$: dec   dpl               ; 4\n        mov   a,dpl             ; 3\n        orl   a,dph             ; 3\n        jnz   00011$            ; 3\n00019$: ret                     ; 5\n    __endasm;\n}",
          "/* delay.c: busy-wait delay có thời gian tính từ TRM Table 6.13-2 */\n#include <stdint.h>\n\n#ifndef FSYS_HZ\n#error \"define FSYS_HZ (16000000 or 24000000)\"\n#endif\n#if FSYS_HZ == 24000000\n#define US_K  4                 /* 8 + 4*4 = 24 clock mỗi us           */\n#define MS_M  24                /* 24 khối 1000 clock mỗi ms           */\n#elif FSYS_HZ == 16000000\n#define US_K  2                 /* 8 + 4*2 = 16 clock mỗi us           */\n#define MS_M  16\n#else\n#error \"delay.c supports FSYS = 16 or 24 MHz only\"\n#endif\n\n/* delay_us(n), n = 0..255: (8 + 4*US_K)*n + 19 clock, tính cả lời gọi */\nvoid delay_us(uint8_t n) __naked\n{\n    n;                          /* n nằm trong DPL                     */\n    __asm\n        mov   a,dpl             ; 3\n        jz    00009$            ; 3   n = 0: trở về ngay\n        mov   r7,a              ; 1\n00001$: mov   r6,#US_K          ; 2   một vòng = 1 us\n        nop                     ; 1\n        nop                     ; 1\n00002$: djnz  r6,00002$         ; 4 x US_K\n        djnz  r7,00001$         ; 4\n00009$: ret                     ; 5\n    __endasm;\n}\n\n/* delay_ms(n), n = 0..65535: khoảng (1000*MS_M + 21)*n + 24 clock */\nvoid delay_ms(uint16_t n) __naked\n{\n    n;                          /* n nằm trong DPH:DPL                 */\n    __asm\n        mov   a,dpl             ; 3\n        orl   a,dph             ; 3\n        jz    00019$            ; 3\n00011$: mov   r6,#MS_M          ; 2\n00012$: mov   r5,#248           ; 2   một khối = 1000 clock\n        nop                     ; 1\n        nop                     ; 1\n00013$: djnz  r5,00013$         ; 4 x 248\n        djnz  r6,00012$         ; 4\n        mov   a,dpl             ; 3   n = n - 1, 16 bit\n        jnz   00014$            ; 3\n        dec   dph               ; 4   chỉ khi DPL bằng 0\n00014$: dec   dpl               ; 4\n        mov   a,dpl             ; 3\n        orl   a,dph             ; 3\n        jnz   00011$            ; 3\n00019$: ret                     ; 5\n    __endasm;\n}")),
        CODE("text", L("Your result: the time of each function", "Kết quả của bạn: thời gian của từng hàm"), L(
          "delay_us(n) = (8 + 4K)·n + 19 clocks      (n = 0: 18 clocks)\n  24 MHz: 24n + 19  ->  delay_us(100) = 2419 clocks = 100.79 µs\n  16 MHz: 16n + 19  ->  delay_us(100) = 1619 clocks = 101.19 µs\n\ndelay_ms(n) = 24 + (1000·M + 21)·n + 4·floor(n / 256) clocks\n  24 MHz: delay_ms(250) = 6 005 274 clocks = 250.22 ms   (+879 ppm)\n  16 MHz: delay_ms(250) = 4 005 274 clocks = 250.33 ms   (+1318 ppm)\n\n'call' = mov dpl,#n (3) [+ mov dph,#n (3)] + lcall (4), with a constant argument",
          "delay_us(n) = (8 + 4K)·n + 19 clock      (n = 0: 18 clock)\n  24 MHz: 24n + 19  ->  delay_us(100) = 2419 clock = 100.79 µs\n  16 MHz: 16n + 19  ->  delay_us(100) = 1619 clock = 101.19 µs\n\ndelay_ms(n) = 24 + (1000·M + 21)·n + 4·floor(n / 256) clock\n  24 MHz: delay_ms(250) = 6 005 274 clock = 250.22 ms   (+879 ppm)\n  16 MHz: delay_ms(250) = 4 005 274 clock = 250.33 ms   (+1318 ppm)\n\n'lời gọi' = mov dpl,#n (3) [+ mov dph,#n (3)] + lcall (4), với đối số là hằng số")),
        P("Do not trust these lines: derive them yourself from your own <code>.lst</code>, which is the real exercise of this lesson. Three rules keep the functions correct. SDCC lets a called function use R0–R7, A and DPTR freely unless the project is built with <code>--callee-saves</code>; check that it is not. The <code>jz</code> guard matters: DJNZ with a count of 0 runs 256 times. And <code>__naked</code> means the function's own <code>ret</code> is the only exit.",
          "Đừng tin các dòng trên: hãy tự suy ra từ file <code>.lst</code> của bạn, đó mới là bài tập thật của lesson này. Ba quy tắc giữ cho hàm đúng. SDCC cho hàm được gọi dùng tự do R0–R7, A và DPTR, trừ khi project build với <code>--callee-saves</code>; hãy kiểm tra là không có. Lệnh <code>jz</code> bảo vệ là cần thiết: DJNZ với số đếm 0 chạy 256 lần. Và <code>__naked</code> nghĩa là lệnh <code>ret</code> của chính hàm là lối ra duy nhất."),
        NOTE("info", L("From now on", "Từ giờ trở đi"), L("<code>delay.c</code> joins the course library next to <code>trace.c</code>. Lessons from Ch 06 to Ch 16 that say WAIT use <code>delay_us()</code> or <code>delay_ms()</code>. 06.3 rebuilds it with FSYS_HZ = 24000000. 16.3 replaces the ms waits by tick checks; <code>delay_us()</code> stays for short waits inside a protocol.",
          "<code>delay.c</code> vào thư viện của khóa học, cạnh <code>trace.c</code>. Các lesson từ Ch 06 tới Ch 16 ghi WAIT đều dùng <code>delay_us()</code> hoặc <code>delay_ms()</code>. 06.3 build lại nó với FSYS_HZ = 24000000. 16.3 thay các lần chờ ms bằng phép kiểm tra tick; <code>delay_us()</code> được giữ cho các lần chờ ngắn trong protocol."))
      ],
      elec: [P("No new wiring: the P0.0 marker of 04.5 only.", "Không đấu nối mới: chỉ dùng chân đánh dấu P0.0 của 04.5.")],
      meas: [
        TASK({
          title: L("Calibrate the marker and check M40", "Hiệu chỉnh chân đánh dấu và kiểm tra M40"), tools: ["osc"],
          setup: L("FSYS = 16 MHz (reset default). CH1 on P0.0, ×10 probe with ground spring, 200 ns/div, trigger on the falling edge. Each fragment below runs in a loop with <code>delay_ms(1)</code> between repeats.", "FSYS = 16 MHz (mặc định sau reset). CH1 trên P0.0, probe ×10 với lò xo mass, 200 ns/div, trigger cạnh xuống. Mỗi đoạn dưới đây chạy trong vòng lặp, giữa các lần lặp có <code>delay_ms(1)</code>."),
          steps: [
            L("A: <code>clr _P0_0</code> then <code>setb _P0_0</code>. The LOW pulse is the SETB alone: expect 4 clocks = 250 ns.", "A: <code>clr _P0_0</code> rồi <code>setb _P0_0</code>. Xung LOW chính là riêng lệnh SETB: dự kiến 4 clock = 250 ns."),
            L("B: insert 10 <code>nop</code>. Expect 14 clocks = 875 ns.", "B: chèn 10 lệnh <code>nop</code>. Dự kiến 14 clock = 875 ns."),
            L("C: insert <code>mov a,#0</code> and <code>jz 00001$</code> with the label directly after it (the jump is taken). D: the same with <code>mov a,#1</code> (it falls through). Both expect 2 + 3 + 4 = 9 clocks = 562.5 ns.", "C: chèn <code>mov a,#0</code> và <code>jz 00001$</code> với nhãn ngay sau đó (lệnh nhảy được thực hiện). D: giống vậy với <code>mov a,#1</code> (không nhảy). Cả hai dự kiến 2 + 3 + 4 = 9 clock = 562.5 ns.")
          ],
          expect: L("A and B differ by exactly 10 clocks; their ratio to the prediction is the HIRC error of Ch 06. If C and D differ, the taken path costs extra: record how many clocks and update M40. Repeat C and D at 24 MHz in 06.3 to check for flash wait states.", "A và B chênh nhau đúng 10 clock; tỉ số so với dự đoán là sai số HIRC của Ch 06. Nếu C và D khác nhau, nhánh nhảy tốn thêm clock: ghi lại bao nhiêu clock và cập nhật M40. Lặp lại C và D ở 24 MHz trong 06.3 để kiểm tra wait state của flash."),
          record: L("Widths of A–D in ns and in clocks (width × FSYS).", "Độ rộng của A–D theo ns và theo clock (độ rộng × FSYS).")
        }),
        TASK({
          title: L("Predict, then measure, a C loop", "Dự đoán rồi đo một vòng lặp C"), tools: ["osc", "la"],
          setup: L("<code>delay8()</code> of the theory, called between <code>MARK_LO()</code> and <code>MARK_HI()</code> with n = 1, 10 and 200.", "<code>delay8()</code> ở phần lý thuyết, gọi giữa <code>MARK_LO()</code> và <code>MARK_HI()</code> với n = 1, 10 và 200."),
          steps: [
            L("Build. Open <code>delay8</code> and the call site in the <code>.lst</code> file; write the clock count next to every instruction.", "Build. Mở <code>delay8</code> và chỗ gọi hàm trong file <code>.lst</code>; ghi số clock cạnh từng lệnh."),
            L("Derive a and b from your listing and predict the LOW width for each n, including the 4 clocks of SETB.", "Suy ra a và b từ listing của bạn và dự đoán độ rộng LOW cho từng n, tính cả 4 clock của SETB."),
            L("Measure each width (scope for n = 1 and 10, logic analyzer for n = 200).", "Đo từng độ rộng (oscilloscope cho n = 1 và 10, logic analyzer cho n = 200).")
          ],
          expect: L("With the typical listing: 13n + 26 clocks, so 2.44 µs, 9.75 µs and 164.1 µs at 16 MHz. The measured/predicted ratio is the same for all three n. A ratio that changes with n means a wrong a; a constant offset means a wrong b.", "Với listing điển hình: 13n + 26 clock, tức 2.44 µs, 9.75 µs và 164.1 µs ở 16 MHz. Tỉ số đo/dự đoán giống nhau với cả ba giá trị n. Tỉ số thay đổi theo n nghĩa là a sai; lệch một hằng số nghĩa là b sai."),
          record: L("Your annotated listing, a, b, predicted and measured widths.", "Listing có ghi chú của bạn, a, b, độ rộng dự đoán và đo được.")
        }),
        TASK({
          title: L("delay_us and delay_ms against their formulas", "delay_us và delay_ms so với công thức"), tools: ["osc", "la"],
          setup: L("<code>delay.c</code> built with FSYS_HZ = 16000000. Calls between the marker edges: <code>delay_us(1)</code>, <code>(10)</code>, <code>(100)</code>, <code>(255)</code>; <code>delay_ms(1)</code>, <code>(10)</code>, <code>(250)</code>, <code>(1000)</code>.", "<code>delay.c</code> build với FSYS_HZ = 16000000. Các lời gọi giữa hai cạnh của chân đánh dấu: <code>delay_us(1)</code>, <code>(10)</code>, <code>(100)</code>, <code>(255)</code>; <code>delay_ms(1)</code>, <code>(10)</code>, <code>(250)</code>, <code>(1000)</code>."),
          steps: [
            L("Check in the <code>.lst</code> that US_K and MS_M were replaced by 2 and 16.", "Kiểm tra trong <code>.lst</code> rằng US_K và MS_M đã được thay bằng 2 và 16."),
            L("Predict every width from your formulas, plus 4 clocks for SETB.", "Dự đoán mọi độ rộng từ công thức của bạn, cộng 4 clock cho SETB."),
            L("Measure and compute the ratio measured/predicted.", "Đo và tính tỉ số đo/dự đoán.")
          ],
          expect: L("delay_us(1) = 39 clocks = 2.44 µs, not 1 µs: the overhead dominates short delays. delay_us(100) ≈ 101.4 µs, delay_ms(250) ≈ 250.33 ms. All ratios are equal to the HIRC error within a clock or two.", "delay_us(1) = 39 clock = 2.44 µs, không phải 1 µs: phần cố định chiếm phần lớn ở delay ngắn. delay_us(100) ≈ 101.4 µs, delay_ms(250) ≈ 250.33 ms. Mọi tỉ số đều bằng sai số HIRC, lệch không quá một hai clock."),
          record: L("Predicted and measured widths; the common ratio; the residual error of delay_ms in ppm.", "Độ rộng dự đoán và đo được; tỉ số chung; sai số còn lại của delay_ms theo ppm.")
        })
      ],
      fail: [
        UL([
          L("<strong>Counting the C source instead of the listing.</strong> One C line can be one instruction or twenty. Only the listing tells.", "<strong>Đếm theo source C thay vì listing.</strong> Một dòng C có thể là một lệnh hoặc hai mươi lệnh. Chỉ listing mới cho biết."),
          L("<strong>Forgetting the overhead.</strong> <code>delay_us(1)</code> lasts 43 clocks at 24 MHz (1.79 µs). Below about 10 µs, write the time in clocks, not in µs.", "<strong>Quên phần cố định.</strong> <code>delay_us(1)</code> kéo dài 43 clock ở 24 MHz (1.79 µs). Dưới khoảng 10 µs, hãy tính thời gian theo clock, không theo µs."),
          L("<strong>FSYS_HZ does not match the real clock.</strong> Built for 24 MHz but running at 16 MHz, every delay is 1.5 times longer.", "<strong>FSYS_HZ không khớp clock thật.</strong> Build cho 24 MHz mà chạy ở 16 MHz thì mọi delay dài gấp 1.5 lần."),
          L("<strong>Treating a busy-wait as exact.</strong> From Ch 12 every interrupt adds its ISR time to the delay. A busy-wait gives a minimum, not an exact time.", "<strong>Coi busy-wait là chính xác.</strong> Từ Ch 12, mỗi interrupt cộng thời gian ISR của nó vào delay. Busy-wait cho thời gian tối thiểu, không phải thời gian chính xác.")
        ])
      ],
      ts: [
        [L("Measured/predicted ratio changes with n", "Tỉ số đo/dự đoán thay đổi theo n"), L("Clock count of each body instruction", "Số clock của từng lệnh trong thân vòng lặp"), L("Wrong a: miscounted body, or a different SDCC output", "a sai: đếm sai thân vòng lặp, hoặc SDCC sinh code khác")],
        [L("Constant offset of a few clocks", "Lệch một hằng số vài clock"), L("Marker calibration (Task 1); call and return", "Hiệu chỉnh chân đánh dấu (Bài đo 1); lời gọi và lệnh trở về"), L("Wrong b, or the SETB not included", "b sai, hoặc chưa tính lệnh SETB")],
        [L("All delays 1.5× too long or too short", "Mọi delay dài hoặc ngắn gấp 1.5 lần"), L("FSYS_HZ against CLO (06.1)", "FSYS_HZ so với CLO (06.1)"), L("Wrong FSYS_HZ", "FSYS_HZ sai")],
        [L("delay_us(0) lasts 256 µs", "delay_us(0) kéo dài 256 µs"), L("The jz guard", "Lệnh jz bảo vệ"), L("Guard removed: DJNZ starts at 0", "Bỏ mất lệnh bảo vệ: DJNZ bắt đầu từ 0")]
      ],
      refl: [
        L("Why does the C delay of 03.5 change after an SDCC update, while the assembly delay does not?", "Vì sao delay C của 03.5 thay đổi sau khi cập nhật SDCC, còn delay assembly thì không?"),
        L("delay_ms has a residual error of about +880 ppm at 24 MHz. Compare it with the HIRC tolerance: is it worth removing?", "delay_ms có sai số còn lại khoảng +880 ppm ở 24 MHz. So sánh với dung sai HIRC: có đáng để loại bỏ không?"),
        L("Where in a firmware is a busy-wait acceptable, and where is it not?", "Ở đâu trong firmware thì busy-wait chấp nhận được, và ở đâu thì không?")
      ],
      exer: [
        { lvl: "b", v: L("From Table 6.13-2, compute the clocks and the time at 24 and 16 MHz of <code>mov r7,#10</code> followed by <code>00001$: djnz r7,00001$</code>.", "Từ Table 6.13-2, tính số clock và thời gian ở 24 và 16 MHz của <code>mov r7,#10</code> tiếp theo là <code>00001$: djnz r7,00001$</code>.") },
        { lvl: "c", v: L("Count the <code>delay()</code> of 03.5 in your listing, compute the DELAY_N that gives 250 ms, and compare it with the value you calibrated there.", "Đếm <code>delay()</code> của 03.5 trong listing của bạn, tính DELAY_N cho 250 ms, và so sánh với giá trị bạn đã hiệu chỉnh ở đó.") },
        { lvl: "x", v: L("Remove the 21-clock overhead per ms of <code>delay_ms()</code> so that one ms costs exactly FSYS/1000 clocks. Show the new listing, the formula and the measured error.", "Loại bỏ 21 clock cố định mỗi ms của <code>delay_ms()</code> để mỗi ms tốn đúng FSYS/1000 clock. Trình bày listing mới, công thức và sai số đo được.") }
      ]
    }
  ]);
})(window.LK);
