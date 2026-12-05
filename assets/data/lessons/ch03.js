/*
 * Chapter 03: Toolchain, build & ICP programming (15 h)
 * Toolchain fixed by the owner: SDCC + Hung Cuong ISP Prog v6 (CH551 ICP).
 * MS51 facts: TRM Rev 1.05 / DS Rev 1.03. SDCC facts: SDCC user manual
 * (check the manual of the installed version). Programmer UI details are not
 * documented anywhere in the sources: they are marked ⚠ (gap g18).
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  var HDR = L(
    "/* ms51_min.h: only what Part I needs. Every line is cited.          */\n/* TRM Rev 1.05 Table 6.1-1 p39 and Table 6.1-2 p42 (SFR page 0)       */\n#ifndef MS51_MIN_H\n#define MS51_MIN_H\n\n__sfr  __at (0x80) P0;\n__sfr  __at (0x90) P1;\n__sfr  __at (0xB1) P0M1;    /* reset 1111_1111b */\n__sfr  __at (0xB2) P0M2;    /* reset 0000_0000b */\n__sfr  __at (0xB3) P1M1;    /* reset 1111_1111b */\n__sfr  __at (0xB4) P1M2;    /* reset 0000_0000b */\n\n__sbit __at (0x80) P0_0;    /* P0 is bit-addressable: 80H + n */\n__sbit __at (0x95) P1_5;    /* P1 is bit-addressable: 90H + n */\n\n#endif",
    "/* ms51_min.h: chỉ những gì Part I cần. Mỗi dòng đều có nguồn.        */\n/* TRM Rev 1.05 Table 6.1-1 p39 và Table 6.1-2 p42 (SFR page 0)        */\n#ifndef MS51_MIN_H\n#define MS51_MIN_H\n\n__sfr  __at (0x80) P0;\n__sfr  __at (0x90) P1;\n__sfr  __at (0xB1) P0M1;    /* reset 1111_1111b */\n__sfr  __at (0xB2) P0M2;    /* reset 0000_0000b */\n__sfr  __at (0xB3) P1M1;    /* reset 1111_1111b */\n__sfr  __at (0xB4) P1M2;    /* reset 0000_0000b */\n\n__sbit __at (0x80) P0_0;    /* P0 bit-addressable: 80H + n */\n__sbit __at (0x95) P1_5;    /* P1 bit-addressable: 90H + n */\n\n#endif");

  K.add("ch03", [
    /* ================================================================ 03.1 */
    {
      id: "l03-1", num: "03.1", h: 3,
      title: L("SDCC: from source file to HEX", "SDCC: từ file nguồn tới file HEX"),
      kw: ["SDCC", "compiler", "linker", "mcs51", "ihx", "Intel HEX", "packihx", "map file", "mem file", "build"],
      tools: [], hw: [], ext: [], per: ["mem"], pins: [],
      overview: [
        P("SDCC turns C into an Intel HEX image the programmer can write to flash. This lesson installs the toolchain, builds the smallest possible program and explains every file the build leaves behind, so that a build problem later is something you can read instead of guess.",
          "SDCC biến mã C thành image Intel HEX để mạch nạp ghi vào flash. Lesson này cài toolchain, build chương trình nhỏ nhất có thể và giải thích từng file mà quá trình build để lại, để sau này gặp lỗi build bạn đọc được nguyên nhân thay vì đoán.")
      ],
      objectives: [
        L("Install SDCC and record its exact version.", "Cài SDCC và ghi lại chính xác phiên bản."),
        L("Build a minimal program with options that match the MS51FB9AE memory sizes.", "Build chương trình tối thiểu với tùy chọn khớp kích thước bộ nhớ MS51FB9AE."),
        L("Explain the role of the .rel, .lst, .map, .mem and .ihx files.", "Giải thích vai trò của các file .rel, .lst, .map, .mem và .ihx."),
        L("Read an Intel HEX record and verify its checksum.", "Đọc một record Intel HEX và kiểm tra checksum.")
      ],
      prereq: { req: ["ch01"], note: [P("Recommended: lesson 02.2 for SFR declarations.", "Khuyến nghị: lesson 02.2 về khai báo SFR.")] },
      scope: [
        { d: "DS", s: "3.2 Selection Guide", p: "11", what: L("MS51FB9AE: 16 KB flash, 256 B RAM + 1 KB XRAM.", "MS51FB9AE: 16 KB flash, 256 B RAM + 1 KB XRAM.") },
        { d: "TRM", s: "6.1.1 Program Memory", p: "22", what: L("APROM size versus LDROM (CONFIG1 LDSIZE).", "Kích thước APROM so với LDROM (CONFIG1 LDSIZE).") },
        { d: "TRM", s: "6.1.5 Data Memory", p: "29", what: L("Internal RAM 256 B, XRAM 1 KB (MOVX).", "RAM nội 256 B, XRAM 1 KB (MOVX).") },
        { d: "SDCC", s: "SDCC user manual: MCS51 options, memory models", p: "", what: L("<code>--iram-size</code>, <code>--xram-size</code>, <code>--code-size</code>, <code>--model-small</code>.", "<code>--iram-size</code>, <code>--xram-size</code>, <code>--code-size</code>, <code>--model-small</code>.") }
      ],
      hwNote: [P("No hardware in this lesson: the build runs on the PC only.", "Lesson này không dùng phần cứng: build chỉ chạy trên PC.")],
      extNote: [P("Software: SDCC (installed on the PC, offline once installed) and a text editor. Write down <code>sdcc --version</code>; every later lesson assumes that exact version.", "Phần mềm: SDCC (cài trên PC, chạy offline sau khi cài) và một trình soạn thảo. Ghi lại kết quả <code>sdcc --version</code>; mọi lesson sau đều giả định đúng phiên bản đó.")],
      theory: [
        H("The build chain", "Chuỗi build"),
        P("<code>sdcc</code> runs three steps: compile C to 8051 assembly (<code>.asm</code>), assemble it to a relocatable object (<code>.rel</code>), and link all objects into one image (<code>.ihx</code>). With one source file a single command does all three.",
          "<code>sdcc</code> chạy ba bước: compile C sang assembly 8051 (<code>.asm</code>), assemble thành object có thể định vị lại (<code>.rel</code>), và link mọi object thành một image (<code>.ihx</code>). Với một file nguồn, một lệnh làm cả ba."),
        TBL([L("File", "File"), L("Made by", "Tạo bởi"), L("What it tells you", "Cho bạn biết gì")], [
          [".asm", L("compiler", "compiler"), L("The assembly SDCC generated from your C", "Assembly SDCC sinh ra từ mã C")],
          [".lst / .rst", L("assembler / linker", "assembler / linker"), L("Listing with machine code; .rst has final addresses", "Listing kèm mã máy; .rst có địa chỉ cuối cùng")],
          [".rel", L("assembler", "assembler"), L("Object file used by the linker", "File object cho linker")],
          [".sym", L("assembler", "assembler"), L("Symbol table of one module", "Bảng symbol của một module")],
          [".map", L("linker", "linker"), L("Where every symbol and area ended up", "Mỗi symbol và vùng nhớ nằm ở đâu")],
          [".mem", L("linker", "linker"), L("Summary of internal RAM, stack space, XRAM and code size", "Tóm tắt RAM nội, chỗ cho stack, XRAM và kích thước code")],
          [".lk", L("sdcc", "sdcc"), L("The linker command file it generated", "File lệnh linker được sinh ra")],
          [".ihx", L("linker", "linker"), L("The image in Intel HEX format", "Image ở định dạng Intel HEX")]
        ]),
        H("Telling SDCC the memory sizes", "Khai báo kích thước bộ nhớ cho SDCC"),
        P("SDCC does not know the MS51. You give it the sizes from DS §3.2 p11: 256 bytes of internal RAM, 1 KB of XRAM, and the APROM size, which is 16 KB with the factory CONFIG1 (no LDROM, TRM §6.1.4 p26). The linker then refuses an image that does not fit, instead of producing one that silently fails.",
          "SDCC không biết MS51. Bạn cung cấp kích thước từ DS §3.2 p11: 256 byte RAM nội, 1 KB XRAM, và kích thước APROM, là 16 KB với CONFIG1 mặc định xuất xưởng (không có LDROM, TRM §6.1.4 p26). Khi đó linker sẽ từ chối image không vừa, thay vì tạo ra image hỏng mà không báo."),
        CODE("text", L("Build command", "Lệnh build"), "sdcc -mmcs51 --model-small --iram-size 256 --xram-size 1024 --code-size 16384 main.c\npackihx main.ihx > main.hex"),
        P("<code>packihx</code> only repacks the records into a tidier file; the content is identical. Use the <code>.hex</code> for programming.",
          "<code>packihx</code> chỉ sắp xếp lại các record cho gọn; nội dung không đổi. Dùng file <code>.hex</code> để nạp."),
        H("Intel HEX in one line", "Intel HEX trong một dòng"),
        CODE("text", "Intel HEX", ":LLAAAATTDD…DDCC\n LL   = number of data bytes\n AAAA = load address\n TT   = record type (00 data, 01 end of file)\n CC   = two's complement of the sum of all bytes LL…DD"),
        P("The checksum makes a corrupted file easy to detect. Lesson 03.3 relies on this: if the programmer says the file is invalid, the HEX file is the first suspect, not the chip.",
          "Checksum giúp phát hiện file bị hỏng dễ dàng. Lesson 03.3 dựa vào điều này: nếu mạch nạp báo file không hợp lệ, nghi phạm đầu tiên là file HEX chứ không phải chip.")
      ],
      fw: [
        P("The smallest useful program: <code>main()</code> that never returns. On a bare-metal MCU there is nothing to return to.", "Chương trình nhỏ nhất có ích: <code>main()</code> không bao giờ return. Trên MCU bare-metal không có nơi nào để quay về."),
        CODE("c", "C · SDCC", L("/* main.c: minimal image, used to check the build only */\nvoid main(void)\n{\n    for (;;) {\n        /* nothing yet */\n    }\n}", "/* main.c: image tối thiểu, chỉ để kiểm tra build */\nvoid main(void)\n{\n    for (;;) {\n        /* chưa làm gì */\n    }\n}")),
        P("A build script keeps the options identical for every lesson. Write it once:", "Một build script giữ tùy chọn giống nhau cho mọi lesson. Viết một lần:"),
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE build(target)\n  OPTIONS = -mmcs51 --model-small --iram-size 256 --xram-size 1024 --code-size 16384\n  FOR EACH file IN target.sources EXCEPT main  DO sdcc -c OPTIONS file\n  sdcc OPTIONS main.c <other .rel files>       // main module first\n  IF linker reported an error THEN STOP\n  packihx main.ihx > target.hex\n  PRINT code size FROM main.mem\nEND",
          "PROCEDURE build(target)\n  OPTIONS = -mmcs51 --model-small --iram-size 256 --xram-size 1024 --code-size 16384\n  FOR EACH file IN target.sources EXCEPT main  DO sdcc -c OPTIONS file\n  sdcc OPTIONS main.c <các file .rel khác>      // module main đứng đầu\n  IF linker báo lỗi THEN STOP\n  packihx main.ihx > target.hex\n  PRINT kích thước code FROM main.mem\nEND"))
      ],
      elec: [],
      meas: [
        TASK({
          title: L("Inspect the build output", "Xem kết quả build"), tools: [],
          setup: L("The minimal <code>main.c</code>, built with the command above.", "File <code>main.c</code> tối thiểu, build bằng lệnh ở trên."),
          steps: [
            L("List the files produced. Match each one to the table above.", "Liệt kê các file được tạo ra. Ghép từng file với bảng ở trên."),
            L("Open <code>main.mem</code>: note the code size and the space left for the stack.", "Mở <code>main.mem</code>: ghi kích thước code và chỗ còn lại cho stack."),
            L("Open <code>main.hex</code>: decode the first record by hand and verify its checksum.", "Mở <code>main.hex</code>: giải mã bằng tay record đầu tiên và kiểm tra checksum."),
            L("Find <code>_main</code> in the <code>.map</code> file and note its address.", "Tìm <code>_main</code> trong file <code>.map</code> và ghi địa chỉ.")
          ],
          expect: L("A few dozen bytes of code (startup code plus the loop). The last HEX record is the end-of-file record <code>:00000001FF</code>.", "Vài chục byte code (startup code cộng vòng lặp). Record HEX cuối là record kết thúc file <code>:00000001FF</code>."),
          record: L("SDCC version, code size, address of <code>_main</code>.", "Phiên bản SDCC, kích thước code, địa chỉ của <code>_main</code>.")
        })
      ],
      fail: [
        UL([
          L("<strong>No size options.</strong> The build succeeds even when the program is too large or uses too much RAM; the failure shows up on hardware.", "<strong>Không có tùy chọn kích thước.</strong> Build vẫn thành công dù chương trình quá lớn hoặc dùng quá nhiều RAM; lỗi chỉ lộ ra trên phần cứng."),
          L("<strong>Different options per file.</strong> Mixing memory models between modules gives link errors or wrong code.", "<strong>Tùy chọn khác nhau giữa các file.</strong> Trộn memory model giữa các module gây lỗi link hoặc code sai."),
          L("<strong><code>main()</code> returns.</strong> Execution falls into whatever comes next in flash.", "<strong><code>main()</code> return.</strong> Chương trình chạy tiếp vào bất cứ thứ gì nằm sau đó trong flash.")
        ])
      ],
      ts: [
        [L("<code>sdcc</code> not found", "Không tìm thấy <code>sdcc</code>"), L("PATH, open a new terminal", "PATH, mở terminal mới"), L("Install directory not on PATH", "Thư mục cài đặt chưa có trong PATH")],
        [L("Linker error about code or RAM size", "Lỗi linker về kích thước code hoặc RAM"), L("<code>.mem</code> and <code>.map</code>", "<code>.mem</code> và <code>.map</code>"), L("Program or variables do not fit", "Chương trình hoặc biến không vừa")],
        [L("Programmer rejects the HEX file", "Mạch nạp từ chối file HEX"), L("Checksum of a few records; file ends with <code>:00000001FF</code>", "Checksum của vài record; file kết thúc bằng <code>:00000001FF</code>"), L("Truncated or edited file", "File bị cắt hoặc bị sửa")]
      ],
      refl: [
        L("Why give the linker sizes it could ignore? What failure does it prevent?", "Vì sao phải khai báo kích thước cho linker? Nó ngăn được lỗi gì?"),
        L("Your empty program is not empty in flash. What is in those bytes?", "Chương trình rỗng của bạn không rỗng trong flash. Các byte đó chứa gì?"),
        L("Why is recording the exact SDCC version part of a reproducible build?", "Vì sao ghi chính xác phiên bản SDCC là một phần của build lặp lại được?")
      ],
      exer: [
        { lvl: "b", v: L("Write the build script for your PC (batch or shell) from the pseudo-code.", "Viết build script cho PC của bạn (batch hoặc shell) từ pseudo-code.") },
        { lvl: "c", v: L("Add a global <code>unsigned char</code> array of 200 bytes. Rebuild and explain what changed in <code>main.mem</code>. Then try 300 bytes.", "Thêm một mảng <code>unsigned char</code> toàn cục 200 byte. Build lại và giải thích <code>main.mem</code> thay đổi gì. Sau đó thử 300 byte.") },
        { lvl: "x", v: L("Write a small checker (pseudo-code first) that verifies every record checksum of a HEX file and reports the address range used.", "Viết một công cụ kiểm tra nhỏ (pseudo-code trước) để kiểm tra checksum mọi record của file HEX và báo dải địa chỉ đã dùng.") }
      ]
    },

    /* ================================================================ 03.2 */
    {
      id: "l03-2", num: "03.2", h: 3,
      title: L("Your own SFR header and what runs before main()", "Header SFR riêng và những gì chạy trước main()"),
      kw: ["SFR header", "__sfr", "__sbit", "__at", "startup code", "crt0", "memory model", "data", "idata", "xdata", "code", "stack"],
      tools: [], hw: [], ext: [], per: ["mem", "sfr"], pins: [],
      overview: [
        P("SDCC does not ship an MS51 header in its standard library, and the course does not borrow one: you write a minimal header yourself, every line cited from the TRM. The lesson also opens the black box before <code>main()</code>: the startup code that sets the stack and initialises variables.",
          "SDCC không kèm header MS51 trong thư viện chuẩn, và khóa học không mượn header của ai: bạn tự viết một header tối thiểu, mỗi dòng đều có nguồn từ TRM. Lesson cũng mở hộp đen trước <code>main()</code>: startup code đặt stack và khởi tạo biến.")
      ],
      objectives: [
        L("Declare SFRs and SFR bits with <code>__sfr</code>, <code>__sbit</code> and <code>__at</code>.", "Khai báo SFR và bit SFR bằng <code>__sfr</code>, <code>__sbit</code> và <code>__at</code>."),
        L("Choose a storage class (<code>__data</code>, <code>__idata</code>, <code>__xdata</code>, <code>__code</code>) for a variable and justify it.", "Chọn storage class (<code>__data</code>, <code>__idata</code>, <code>__xdata</code>, <code>__code</code>) cho một biến và giải thích."),
        L("Describe the startup sequence from reset to <code>main()</code>.", "Mô tả trình tự startup từ reset tới <code>main()</code>."),
        L("Find the stack in the <code>.map</code>/<code>.mem</code> files.", "Tìm stack trong file <code>.map</code>/<code>.mem</code>.")
      ],
      prereq: { req: ["l03-1", "l02-2"], note: [] },
      scope: [
        { d: "TRM", s: "6.1.6.4 SFR Memory Map, Table 6.1-1", p: "39", what: L("Addresses and pages of P0, P1, P0M1/P0M2, P1M1/P1M2.", "Địa chỉ và page của P0, P1, P0M1/P0M2, P1M1/P1M2.") },
        { d: "TRM", s: "Table 6.1-2 SFR Definitions and Reset Values", p: "40–44", what: L("Reset values used in the header comments.", "Reset value dùng trong comment của header.") },
        { d: "TRM", s: "6.1.5 Data Memory", p: "29–30", what: L("Lower/upper 128 B, register banks, bit area 20H–2FH, stack.", "128 B dưới/trên, register bank, vùng bit 20H–2FH, stack.") },
        { d: "SDCC", s: "SDCC user manual: storage classes, startup code", p: "", what: L("<code>__sfr</code>, <code>__sbit</code>, <code>__at</code>, external startup hook (name depends on the version).", "<code>__sfr</code>, <code>__sbit</code>, <code>__at</code>, hook external startup (tên tùy phiên bản).") }
      ],
      hwNote: [], extNote: [],
      theory: [
        H("Declaring SFRs", "Khai báo SFR"),
        P("<code>__sfr __at (addr) NAME;</code> tells SDCC that <code>NAME</code> is the SFR at a direct address; reads and writes become <code>MOV</code> instructions on that address. <code>__sbit __at (bitaddr) NAME;</code> does the same for one bit of a bit-addressable SFR. The SFR page is not part of the declaration: an access goes to whatever page SFRS selects at that moment (lesson 02.2).",
          "<code>__sfr __at (addr) NAME;</code> báo cho SDCC rằng <code>NAME</code> là SFR tại một địa chỉ direct; đọc và ghi trở thành lệnh <code>MOV</code> trên địa chỉ đó. <code>__sbit __at (bitaddr) NAME;</code> làm tương tự cho một bit của SFR bit-addressable. SFR page không nằm trong khai báo: truy cập đi vào page mà SFRS đang chọn lúc đó (lesson 02.2)."),
        CODE("c", "C · SDCC", HDR),
        H("Where variables go", "Biến được đặt ở đâu"),
        TBL([L("Storage class", "Storage class"), L("Memory", "Vùng nhớ"), L("Size on MS51FB9AE", "Kích thước trên MS51FB9AE"), L("Access", "Truy cập")], [
          ["__data", L("Lower 128 B of internal RAM", "128 B dưới của RAM nội"), "128 B", L("direct, fastest", "direct, nhanh nhất")],
          ["__idata", L("All 256 B of internal RAM", "Toàn bộ 256 B RAM nội"), "256 B", L("indirect (@R0/@R1)", "indirect (@R0/@R1)")],
          ["__xdata", "XRAM", "1 KB", "MOVX"],
          ["__code", L("Flash (read-only)", "Flash (chỉ đọc)"), L("APROM", "APROM"), "MOVC"]
        ]),
        P("With <code>--model-small</code>, variables without a storage class go to <code>__data</code>. The 8051 stack also lives in internal RAM, after the variables: every byte of <code>__data</code> you use is a byte the stack cannot have. Ch 05 measures this properly; here you only learn where to look.",
          "Với <code>--model-small</code>, biến không ghi storage class được đặt vào <code>__data</code>. Stack của 8051 cũng nằm trong RAM nội, sau các biến: mỗi byte <code>__data</code> bạn dùng là một byte stack không còn. Ch 05 sẽ đo kỹ; ở đây bạn chỉ học chỗ cần xem."),
        H("From reset to main()", "Từ reset tới main()"),
        P("After reset the CPU starts at address 0000H, where SDCC places a jump to its startup code. The startup code sets the stack pointer, offers the program a hook to run code before RAM initialisation (the external startup function; check the exact name for your SDCC version in its manual), clears or initialises global variables, and finally calls <code>main()</code>.",
          "Sau reset CPU bắt đầu ở địa chỉ 0000H, nơi SDCC đặt lệnh nhảy tới startup code. Startup code đặt stack pointer, cho chương trình một hook để chạy code trước khi khởi tạo RAM (hàm external startup; tra tên chính xác theo phiên bản SDCC trong manual), xóa hoặc khởi tạo biến toàn cục, rồi gọi <code>main()</code>."),
        CODE("pseudo", "Pseudo-code", L(
          "ON RESET                                   // PC = 0000H\n  JUMP startup\nstartup:\n  SP = <end of used internal RAM>           // see .map\n  IF external_startup() returns non-zero THEN skip variable init\n  clear zero-initialised globals            // __data, __idata, __xdata\n  copy initial values from flash to RAM     // globals with initialisers\n  CALL main\n  // main must never return\n",
          "ON RESET                                   // PC = 0000H\n  JUMP startup\nstartup:\n  SP = <cuối vùng RAM nội đã dùng>          // xem .map\n  IF external_startup() trả về khác 0 THEN bỏ qua khởi tạo biến\n  xóa các biến toàn cục khởi tạo bằng 0     // __data, __idata, __xdata\n  chép giá trị ban đầu từ flash vào RAM     // biến toàn cục có giá trị khởi tạo\n  CALL main\n  // main không bao giờ được return\n"))
      ],
      fw: [
        P("Why write the header yourself? Because every line becomes a fact you have checked, and the comment tells the next reader where. The header grows chapter by chapter; Part I needs only port registers on page 0, so no SFR page switch and no Timed Access yet.",
          "Vì sao tự viết header? Vì mỗi dòng trở thành một thông tin bạn đã kiểm chứng, và comment cho người đọc sau biết kiểm ở đâu. Header lớn dần theo từng chương; Part I chỉ cần register port ở page 0, nên chưa cần đổi SFR page và chưa cần Timed Access."),
        NOTE("warn", L("Do not declare bits in non-bit-addressable SFRs", "Không khai báo bit trong SFR không bit-addressable"), L("P1M1 (B3H) is not bit-addressable. Change its bits with byte operations: <code>P1M1 &amp;= (unsigned char)~0x20;</code>", "P1M1 (B3H) không bit-addressable. Thay đổi bit của nó bằng phép toán byte: <code>P1M1 &amp;= (unsigned char)~0x20;</code>"))
      ],
      elec: [],
      meas: [
        TASK({
          title: L("Follow the startup code", "Lần theo startup code"), tools: [],
          setup: L("The minimal program from 03.1, built with the header included.", "Chương trình tối thiểu từ 03.1, build có include header."),
          steps: [
            L("In the <code>.rst</code> or <code>.lst</code> files, find the instruction at address 0000H and follow it.", "Trong file <code>.rst</code> hoặc <code>.lst</code>, tìm lệnh ở địa chỉ 0000H và lần theo nó."),
            L("Find where SP is loaded and with which value. Compare with the <code>.map</code> file.", "Tìm chỗ SP được nạp và với giá trị nào. So sánh với file <code>.map</code>."),
            L("Add <code>unsigned char counter = 5;</code> as a global. Find the code that copies the 5 into RAM.", "Thêm biến toàn cục <code>unsigned char counter = 5;</code>. Tìm đoạn code chép số 5 vào RAM.")
          ],
          expect: L("A jump at 0000H to the startup code, an SP load, an initialisation loop, then a call to <code>_main</code>.", "Một lệnh nhảy ở 0000H tới startup code, một lệnh nạp SP, một vòng lặp khởi tạo, rồi lệnh gọi <code>_main</code>."),
          record: L("Initial SP value; size of the startup code in bytes.", "Giá trị SP ban đầu; kích thước startup code tính bằng byte.")
        })
      ],
      fail: [
        UL([
          L("<strong>Wrong address in the header.</strong> The code compiles, the write goes to another register, nothing visible happens.", "<strong>Sai địa chỉ trong header.</strong> Code vẫn compile, lệnh ghi vào register khác, không thấy gì xảy ra."),
          L("<strong>Large local arrays.</strong> In the small model, locals use internal RAM too; the stack collides with variables.", "<strong>Mảng local lớn.</strong> Ở small model, biến local cũng dùng RAM nội; stack đè lên biến."),
          L("<strong>Long work before RAM initialisation.</strong> Code in the external startup hook that relies on globals sees uninitialised values.", "<strong>Làm việc dài trước khi khởi tạo RAM.</strong> Code trong hook external startup dựa vào biến toàn cục sẽ thấy giá trị chưa khởi tạo.")
        ])
      ],
      ts: [
        [L("A global keeps a random value", "Biến toàn cục giữ giá trị ngẫu nhiên"), L("External startup hook return value", "Giá trị trả về của hook external startup"), L("Initialisation skipped", "Bỏ qua khởi tạo")],
        [L("Program resets or misbehaves after adding variables", "Chương trình reset hoặc chạy sai sau khi thêm biến"), L("<code>.mem</code>: stack space", "<code>.mem</code>: chỗ cho stack"), L("Stack overflow into variables", "Stack tràn vào vùng biến")],
        [L("Register write does nothing", "Ghi register không có tác dụng"), L("Header address against two TRM tables", "Địa chỉ trong header so với hai bảng TRM"), L("Wrong address or page", "Sai địa chỉ hoặc page")]
      ],
      refl: [
        L("Which variables of a real project would you put in <code>__xdata</code>, and what do you pay for it?", "Biến nào trong một dự án thật bạn sẽ đặt ở <code>__xdata</code>, và phải trả giá gì?"),
        L("Why does SDCC need to know the internal RAM size to place the stack?", "Vì sao SDCC cần biết kích thước RAM nội để đặt stack?"),
        L("What is the risk of a header copied from another 8051 family?", "Rủi ro của một header chép từ họ 8051 khác là gì?")
      ],
      exer: [
        { lvl: "b", v: L("Write <code>ms51_min.h</code> from the TRM tables yourself, then compare with the listing above.", "Tự viết <code>ms51_min.h</code> từ các bảng TRM, rồi so sánh với listing ở trên.") },
        { lvl: "c", v: L("Place one variable in each storage class, build, and find each one in the <code>.map</code> file.", "Đặt mỗi storage class một biến, build, và tìm từng biến trong file <code>.map</code>.") },
        { lvl: "x", v: L("Add P3, P3M1 and P3M2 to the header, cross-checking the address of P3M1 in Table 6.1-1 and on p208 (see the inconsistency in lesson 02.2).", "Thêm P3, P3M1 và P3M2 vào header, đối chiếu địa chỉ P3M1 ở Table 6.1-1 và ở p208 (xem mâu thuẫn trong lesson 02.2).") }
      ]
    },

    /* ================================================================ 03.3 */
    {
      id: "l03-3", num: "03.3", h: 3,
      title: L("Programming through ICP", "Nạp chương trình qua ICP"),
      kw: ["ICP", "In-Circuit-Programming", "ICPDA", "ICPCK", "nRESET", "CH551", "Hung Cuong ISP Prog", "program", "verify"],
      tools: ["prog", "la"], hw: ["icp", "c29", "ch551", "sw3"], ext: ["prog", "la"], per: ["iap"], pins: ["P1.6", "P0.2", "P2.0"],
      overview: [
        P("ICP writes the flash through three pins while the MCU stays on the board. On this KIT the CH551 is the ICP programmer and Hung Cuong ISP Prog v6 drives it from the PC. This lesson explains the three ICP signals, sets up the jumpers, programs the minimal image, and watches the programming signals with the logic analyzer.",
          "ICP ghi flash qua ba chân trong khi MCU vẫn nằm trên board. Trên KIT này, CH551 là mạch nạp ICP và Hung Cuong ISP Prog v6 điều khiển nó từ PC. Lesson này giải thích ba tín hiệu ICP, chuẩn bị jumper, nạp image tối thiểu và quan sát tín hiệu nạp bằng logic analyzer."),
        FIG("c29", null, L("The ICP path goes through three C29 jumpers: RST, ICPDA and ICPCK.", "Đường ICP đi qua ba jumper C29: RST, ICPDA và ICPCK."))
      ],
      objectives: [
        L("Name the three ICP signals, their MS51 pins and their direction.", "Gọi tên ba tín hiệu ICP, chân MS51 tương ứng và chiều tín hiệu."),
        L("Prepare the KIT for ICP: jumpers, nothing else on the ICP pins.", "Chuẩn bị KIT cho ICP: jumper, không có gì khác trên chân ICP."),
        L("Program, verify and run an image with Hung Cuong ISP Prog v6.", "Nạp, verify và chạy image bằng Hung Cuong ISP Prog v6."),
        L("Capture the ICP activity and describe what you can and cannot conclude from it.", "Capture hoạt động ICP và nêu những gì kết luận được và không kết luận được.")
      ],
      prereq: { req: ["l03-1", "l01-3"], note: [] },
      scope: [
        { d: "TRM", s: "6.3.2 In-Circuit-Programming (ICP)", p: "198–199", what: L("nRESET enters/exits ICP mode, ICPDA data in/out, ICPCK clock in; keep these plus VDD and GND reachable.", "nRESET vào/ra ICP mode, ICPDA data vào/ra, ICPCK clock vào; giữ ba chân này cùng VDD và GND tiếp cận được.") },
        { d: "TRM", s: "6.3.3 On-Chip-Debugger (OCD)", p: "199", what: L("OCD shares the ICP pins; not used in this course.", "OCD dùng chung chân ICP; khóa học không dùng.") },
        { d: "DS", s: "4.2 Pin Description", p: "16–17", what: L("P0.2 = ICPCK/OCDCK, P1.6 = ICPDA/OCDDA, P2.0 = nRESET.", "P0.2 = ICPCK/OCDCK, P1.6 = ICPDA/OCDDA, P2.0 = nRESET.") },
        { d: "DS", s: "7.2 Peripheral Application Scheme", p: "33", what: L("Recommended 100 k pull-ups on ICE_DAT/ICE_CLK, 10 k + 10 µF on nRESET, optional 100 Ω series resistors.", "Khuyến nghị pull-up 100 k trên ICE_DAT/ICE_CLK, 10 k + 10 µF trên nRESET, điện trở nối tiếp 100 Ω tùy chọn.") }
      ],
      hwNote: [P("C29 jumpers RST, ICPDA, ICPCK, VDD and GND fitted. No wires, probes with low impedance or loads on P1.6 and P0.2 during programming; the logic analyzer inputs are high impedance and are acceptable once their voltage range is checked.", "Cắm jumper C29 RST, ICPDA, ICPCK, VDD và GND. Không có dây, probe trở kháng thấp hay tải trên P1.6 và P0.2 khi nạp; input logic analyzer có trở kháng cao nên chấp nhận được sau khi kiểm tra dải điện áp.")],
      extNote: [
        NOTE("warn", L("Logic analyzer input range ⚠", "Dải điện áp input của logic analyzer ⚠"), L("The KIT runs at up to 5.0 V. Check in your logic analyzer's documentation that its inputs accept 5 V before probing (gap <a href=\"#/analysis/gaps/g19\">g19</a>).", "KIT chạy tới 5.0 V. Kiểm tra tài liệu logic analyzer xem input có chịu được 5 V không trước khi đo (gap <a href=\"#/analysis/gaps/g19\">g19</a>)."))
      ],
      theory: [
        H("Three wires and a reset", "Ba dây và một tín hiệu reset"),
        TBL([L("Signal", "Tín hiệu"), L("MS51 pin", "Chân MS51"), L("Direction (MS51 view)", "Chiều (nhìn từ MS51)"), L("Role (TRM §6.3.2 p198–199)", "Vai trò (TRM §6.3.2 p198–199)")], [
          ["nRESET", "P2.0 (pin 4)", L("input", "input"), L("Enter and exit ICP mode", "Vào và ra ICP mode")],
          ["ICPDA", "P1.6 (pin 8)", L("input/output", "input/output"), L("Data shifted in and out", "Dữ liệu dịch vào và ra")],
          ["ICPCK", "P0.2 (pin 18)", L("input", "input"), L("Clock that synchronises the data", "Clock đồng bộ dữ liệu")]
        ]),
        P("The TRM does not publish the ICP protocol; Nuvoton provides programmers that implement it. That limits what a capture can show: you can see when the programmer holds reset, how long programming takes and where the clock bursts are, but you cannot decode commands. Say so in your notes.",
          "TRM không công bố giao thức ICP; Nuvoton cung cấp mạch nạp đã cài đặt giao thức này. Điều đó giới hạn những gì một lần capture thể hiện được: bạn thấy được khi nào mạch nạp giữ reset, việc nạp mất bao lâu và các cụm clock nằm ở đâu, nhưng không giải mã được lệnh. Hãy ghi rõ điều đó trong ghi chép."),
        H("Why the KIT differs from the application note", "Vì sao KIT khác application note"),
        P("DS §7.2 p33 recommends 10 k + 10 µF on nRESET. The KIT has R5 10K and C8 1 µF, plus SW3. The TRM OCD section (p199) asks for no capacitor on nRESET for OCD use. The course uses ICP only, not OCD, so this matters only if you later try a debugger.",
          "DS §7.2 p33 khuyến nghị 10 k + 10 µF trên nRESET. KIT có R5 10K và C8 1 µF, cùng SW3. Phần OCD trong TRM (p199) yêu cầu không có tụ trên nRESET khi dùng OCD. Khóa học chỉ dùng ICP, không dùng OCD, nên điều này chỉ quan trọng nếu sau này bạn thử debugger."),
        H("Programming checklist", "Danh sách kiểm tra khi nạp"),
        OL([
          L("Board state: C29 ICP jumpers fitted, nothing on P1.6/P0.2, session record updated.", "Trạng thái board: cắm jumper ICP trên C29, không có gì trên P1.6/P0.2, đã cập nhật bản ghi phiên làm việc."),
          L("Connect USB; check that the PC sees the CH551 programmer in Hung Cuong ISP Prog v6 ⚠.", "Cắm USB; kiểm tra PC thấy mạch nạp CH551 trong Hung Cuong ISP Prog v6 ⚠."),
          L("Select the target MS51FB9AE ⚠ (exact menu name to be confirmed, gap g18).", "Chọn chip đích MS51FB9AE ⚠ (tên menu chính xác cần xác nhận, gap g18)."),
          L("Load the <code>.hex</code> file. Check the reported size against <code>main.mem</code>.", "Nạp file <code>.hex</code>. So kích thước phần mềm báo với <code>main.mem</code>."),
          L("Check the CONFIG values the software will write: factory default FFh for every byte (lesson 03.4).", "Kiểm tra giá trị CONFIG phần mềm sẽ ghi: mặc định FFh cho mọi byte (lesson 03.4)."),
          L("Erase, program, verify. Read the result message.", "Erase, program, verify. Đọc thông báo kết quả."),
          L("Release reset / run, and check the expected behaviour.", "Nhả reset / chạy, và kiểm tra hành vi mong đợi.")
        ]),
        NOTE("warn", L("To be confirmed by the KIT owner (gap g18)", "Cần chủ KIT xác nhận (gap g18)"), L("No source used by this course documents the Hung Cuong ISP Prog v6 user interface: target selection, CONFIG editor, erase options and whether it releases reset after programming. Steps 2, 3 and 7 use neutral wording until this is confirmed.", "Không nguồn nào khóa học dùng có tài liệu về giao diện Hung Cuong ISP Prog v6: chọn chip, trình sửa CONFIG, tùy chọn erase và việc có nhả reset sau khi nạp hay không. Bước 2, 3 và 7 dùng cách diễn đạt trung tính cho tới khi được xác nhận."))
      ],
      fw: [
        P("The firmware side of ICP is a discipline, not code: never put a function on the ICP pins that would load them, and keep nRESET as a reset pin. The pin rules from lesson 01.2 exist for this reason.",
          "Phần firmware của ICP là kỷ luật, không phải code: không bao giờ đặt chức năng gây tải lên chân ICP, và giữ nRESET là chân reset. Các quy tắc chân trong lesson 01.2 tồn tại vì lý do này."),
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE program_kit(hex)\n  CHECK c29: RST, ICPDA, ICPCK, VDD, GND = FITTED\n  CHECK nothing connected to P1.6, P0.2 except high-impedance probes\n  CHECK hex: checksums ok, size <= APROM size\n  CHECK config: CONFIG0..CONFIG4 = FFh unless the lesson says otherwise\n  erase; program; verify\n  IF verify fails THEN STOP and read the troubleshooting table\n  run; observe the expected behaviour\n  RECORD date, hex name, size, config, result\nEND",
          "PROCEDURE program_kit(hex)\n  CHECK c29: RST, ICPDA, ICPCK, VDD, GND = FITTED\n  CHECK không có gì nối vào P1.6, P0.2 ngoài probe trở kháng cao\n  CHECK hex: checksum đúng, kích thước <= APROM\n  CHECK config: CONFIG0..CONFIG4 = FFh trừ khi lesson ghi khác\n  erase; program; verify\n  IF verify lỗi THEN STOP và đọc bảng troubleshooting\n  run; quan sát hành vi mong đợi\n  RECORD ngày, tên hex, kích thước, config, kết quả\nEND"))
      ],
      elec: [
        P("ICP signals are 0 … VDD logic. Any extra load on ICPDA or ICPCK (an LED, a low resistor, a long wire) slows the edges or shifts the levels the programmer expects; DS §7.2 even suggests 100 Ω series resistors against noise. That is why the course keeps P1.6 and P0.2 free in normal lessons.",
          "Tín hiệu ICP là logic 0 … VDD. Bất kỳ tải thêm nào trên ICPDA hay ICPCK (một LED, một điện trở nhỏ, một dây dài) đều làm chậm cạnh hoặc lệch mức mà mạch nạp mong đợi; DS §7.2 còn gợi ý điện trở nối tiếp 100 Ω để chống nhiễu. Vì vậy khóa học giữ P1.6 và P0.2 trống trong các lesson thường.")
      ],
      meas: [
        TASK({
          title: L("Watch a programming cycle", "Quan sát một chu kỳ nạp"), tools: ["la"],
          setup: L("Logic analyzer (input range checked) ground on C5 GND1; CH0 on P2.0 (C5), CH1 on P1.6 (C5), CH2 on P0.2 (C6). Sample rate 24 MS/s, capture 10 s, trigger on the falling edge of CH0.",
            "Logic analyzer (đã kiểm tra dải input) mass ở GND1 của C5; CH0 trên P2.0 (C5), CH1 trên P1.6 (C5), CH2 trên P0.2 (C6). Sample rate 24 MS/s, capture 10 s, trigger cạnh xuống của CH0."),
          steps: [
            L("Start the capture, then program the minimal image.", "Bắt đầu capture, rồi nạp image tối thiểu."),
            L("Measure how long nRESET stays low and the total programming time.", "Đo thời gian nRESET ở mức thấp và tổng thời gian nạp."),
            L("Zoom into a clock burst on ICPCK and read its frequency.", "Phóng to một cụm clock trên ICPCK và đọc tần số."),
            L("Program again with the C29 ICPCK jumper removed. Read the software's error message. Refit the jumper.", "Nạp lại khi tháo jumper ICPCK trên C29. Đọc thông báo lỗi của phần mềm. Cắm lại jumper.")
          ],
          expect: L("nRESET low for the whole programming cycle, bursts of clock on ICPCK and data on ICPDA. No timing values are published for the protocol: everything you measure is a first record for this KIT. Without ICPCK, the programmer reports a failure.",
            "nRESET ở mức thấp suốt chu kỳ nạp, có các cụm clock trên ICPCK và dữ liệu trên ICPDA. Giao thức không có thông số timing công bố: mọi giá trị bạn đo là bản ghi đầu tiên cho KIT này. Khi thiếu ICPCK, mạch nạp báo lỗi."),
          record: L("Programming time, ICPCK burst frequency, the exact error message without ICPCK.", "Thời gian nạp, tần số cụm clock ICPCK, thông báo lỗi chính xác khi thiếu ICPCK.")
        })
      ],
      fail: [
        UL([
          L("<strong>An experiment left wired to P1.6 or P0.2.</strong> Programming fails or verifies wrongly.", "<strong>Dây thí nghiệm còn nối vào P1.6 hoặc P0.2.</strong> Nạp lỗi hoặc verify sai."),
          L("<strong>A missing C29 cap.</strong> Same symptom as above; the session record finds it in seconds.", "<strong>Thiếu cap trên C29.</strong> Cùng triệu chứng như trên; bản ghi phiên làm việc tìm ra trong vài giây."),
          L("<strong>Programming an old HEX file.</strong> The build succeeded but the programmer still points at last week's file. Check the file name and time stamp.", "<strong>Nạp file HEX cũ.</strong> Build thành công nhưng phần mềm nạp vẫn trỏ tới file tuần trước. Kiểm tra tên file và thời gian.")
        ])
      ],
      ts: [
        [L("Programmer not found", "Không tìm thấy mạch nạp"), L("USB cable (data, not charge-only), driver, LED1", "Cáp USB (có dữ liệu, không phải cáp sạc), driver, LED1"), L("Cable or driver", "Cáp hoặc driver")],
        [L("Cannot connect to the target", "Không kết nối được chip đích"), L("C29 RST/ICPDA/ICPCK jumpers, wires on ICP pins, VDD1", "Jumper RST/ICPDA/ICPCK trên C29, dây trên chân ICP, VDD1"), L("Jumper open, load on a pin, MS51 unpowered", "Jumper hở, tải trên chân, MS51 mất nguồn")],
        [L("Verify fails", "Verify lỗi"), L("Repeat once; check LOCK in CONFIG0", "Lặp lại một lần; kiểm tra LOCK trong CONFIG0"), L("Noise, or a locked chip (lesson 03.4)", "Nhiễu, hoặc chip bị khóa (lesson 03.4)")],
        [L("Programming ok, program does not run", "Nạp được nhưng chương trình không chạy"), L("Reset released? CONFIG values?", "Đã nhả reset chưa? Giá trị CONFIG?"), L("Still held in reset, or CONFIG changed boot/WDT", "Vẫn bị giữ reset, hoặc CONFIG thay đổi boot/WDT")]
      ],
      refl: [
        L("Your capture shows the programming time. What else would change that time: image size, CONFIG, PC load?", "Capture cho thấy thời gian nạp. Còn gì làm thời gian đó thay đổi: kích thước image, CONFIG, tải của PC?"),
        L("Why is it acceptable to probe ICP pins with a logic analyzer but not to connect an LED there?", "Vì sao đặt logic analyzer lên chân ICP thì chấp nhận được nhưng nối LED vào đó thì không?"),
        L("What would you need to be able to decode the ICP protocol, and why does the course not need it?", "Bạn cần gì để giải mã được giao thức ICP, và vì sao khóa học không cần?")
      ],
      exer: [
        { lvl: "b", v: L("Write the programming checklist on a card and use it for every programming cycle this week.", "Viết danh sách kiểm tra khi nạp lên một tấm thẻ và dùng nó cho mọi lần nạp trong tuần.") },
        { lvl: "c", v: L("Program, then read back the flash with the software (if it offers read-back ⚠) and compare with the HEX file.", "Nạp, rồi đọc lại flash bằng phần mềm (nếu có chức năng đọc ⚠) và so sánh với file HEX.") },
        { lvl: "x", v: L("Remove one ICP jumper at a time and record the exact error message for each. Build a symptom table for your KIT.", "Lần lượt tháo từng jumper ICP và ghi lại thông báo lỗi chính xác cho mỗi trường hợp. Lập bảng triệu chứng cho KIT của bạn.") }
      ]
    },

    /* ================================================================ 03.4 */
    {
      id: "l03-4", num: "03.4", h: 3,
      title: L("CONFIG bytes: the settings that can lock you out", "CONFIG bytes: những thiết lập có thể khóa chip"),
      kw: ["CONFIG0", "CONFIG1", "CONFIG2", "CONFIG4", "CBS", "LOCK", "RPD", "OCDEN", "LDSIZE", "CBODEN", "CBOV", "WDTEN", "APROM", "LDROM"],
      tools: ["prog", "osc"], hw: ["icp", "sw3", "c5"], ext: ["prog", "osc"], per: ["iap", "rst", "wdt"], pins: ["P2.0"],
      overview: [
        P("CONFIG bytes are written by the programmer, not by your program, and they take effect at reset. Some of them decide whether the chip boots, resets on its own, or can still be read and reprogrammed. This lesson goes through every CONFIG bit of the MS51FB9AE, sorts them by risk, and fixes the course default: all CONFIG bytes at their factory value FFh.",
          "CONFIG bytes do mạch nạp ghi, không phải chương trình của bạn, và có hiệu lực khi reset. Một số bit quyết định chip có boot được không, có tự reset không, hay còn đọc và nạp lại được không. Lesson này đi qua từng bit CONFIG của MS51FB9AE, xếp theo mức rủi ro, và chốt mặc định của khóa học: mọi CONFIG byte giữ giá trị xuất xưởng FFh.")
      ],
      objectives: [
        L("Explain each CONFIG bit and when it is loaded.", "Giải thích từng bit CONFIG và thời điểm được nạp."),
        L("Identify the settings that can make the chip unreadable, unbootable or self-resetting.", "Xác định các thiết lập có thể làm chip không đọc được, không boot được hoặc tự reset."),
        L("Check the CONFIG values before every programming cycle.", "Kiểm tra giá trị CONFIG trước mỗi lần nạp."),
        L("Recover from a locked chip with a whole-chip erase.", "Khôi phục chip bị khóa bằng whole-chip erase.")
      ],
      prereq: { req: ["l03-3", "l02-2"], note: [] },
      scope: [
        { d: "TRM", s: "6.1.4 Config Bytes: CONFIG0", p: "24–25", what: L("CBS, OCDPWM, OCDEN, RPD, LOCK; factory default 1111 1111b; reload rules (Figure 6.1-3).", "CBS, OCDPWM, OCDEN, RPD, LOCK; mặc định 1111 1111b; quy tắc nạp lại (Figure 6.1-3).") },
        { d: "TRM", s: "CONFIG1", p: "26", what: L("LDSIZE[2:0]: LDROM 0 … 4 KB, APROM 16 … 12 KB.", "LDSIZE[2:0]: LDROM 0 … 4 KB, APROM 16 … 12 KB.") },
        { d: "TRM", s: "CONFIG2", p: "27", what: L("CBODEN, CBOV, BOIAP, CBORST; loaded on power-on reset (Figure 6.1-4).", "CBODEN, CBOV, BOIAP, CBORST; nạp khi power-on reset (Figure 6.1-4).") },
        { d: "TRM", s: "CONFIG4", p: "28", what: L("WDTEN[3:0]: 1111 = WDT disabled.", "WDTEN[3:0]: 1111 = WDT tắt.") },
        { d: "DS", s: "8.4.1 Reset and Power Control, Table 8.4-1", p: "45", what: L("V<sub>BOD</sub> levels (for the CBOV risk at 4.4 V).", "Các mức V<sub>BOD</sub> (cho rủi ro CBOV ở 4.4 V).") }
      ],
      hwNote: [], extNote: [],
      theory: [
        H("What CONFIG bytes are", "CONFIG bytes là gì"),
        P("The MS51 keeps hardware options in flash bytes called CONFIG. They are reprogrammed with a parallel writer, ICP or IAP, and some bits are copied into SFRs after reset so that software can see or override them (TRM §6.1.4 p24). Bits marked \"−\" must always stay unprogrammed (1). An erased CONFIG byte reads 1111 1111b, the factory default for all of them.",
          "MS51 giữ các tùy chọn phần cứng trong các byte flash gọi là CONFIG. Chúng được nạp lại bằng parallel writer, ICP hoặc IAP, và một số bit được chép vào SFR sau reset để phần mềm thấy hoặc ghi đè (TRM §6.1.4 p24). Các bit đánh dấu \"−\" phải luôn giữ chưa nạp (1). CONFIG byte đã xóa đọc là 1111 1111b, cũng là giá trị xuất xưởng của tất cả."),
        TBL([L("Byte / bit", "Byte / bit"), L("Factory (1)", "Xuất xưởng (1)"), L("Programmed (0)", "Đã nạp (0)"), L("Risk on this KIT", "Rủi ro trên KIT này")], [
          ["CONFIG0.7 CBS", L("boot from APROM", "boot từ APROM"), L("boot from LDROM (after resets except software reset)", "boot từ LDROM (sau mọi reset trừ software reset)"), L("<strong>High</strong> with no LDROM code: nothing useful runs", "<strong>Cao</strong> khi không có code LDROM: không có gì hữu ích chạy")],
          ["CONFIG0.5 OCDPWM", L("PWM pins tri-state at OCD halt", "Chân PWM tri-state khi OCD halt"), L("PWM continues", "PWM tiếp tục"), L("none (no OCD)", "không (không dùng OCD)")],
          ["CONFIG0.4 OCDEN", L("OCD disabled", "OCD tắt"), L("OCD enabled", "OCD bật"), L("low; not used in this course", "thấp; khóa học không dùng")],
          ["CONFIG0.2 RPD", L("P2.0 is nRESET", "P2.0 là nRESET"), L("P2.0 is an input-only pin", "P2.0 là chân input-only"), L("<strong>High</strong>: ICP uses nRESET; SW3 stops resetting", "<strong>Cao</strong>: ICP dùng nRESET; SW3 không còn reset")],
          ["CONFIG0.1 LOCK", L("unlocked", "không khóa"), L("locked: read-out gives FFH, programming invalid", "khóa: đọc ra FFH, không nạp được"), L("<strong>High</strong>: only a whole-chip erase unlocks it", "<strong>Cao</strong>: chỉ whole-chip erase mới mở khóa")],
          ["CONFIG1 LDSIZE[2:0]", L("111: no LDROM, APROM 16 KB", "111: không có LDROM, APROM 16 KB"), L("110 … 0xx: LDROM 1 … 4 KB", "110 … 0xx: LDROM 1 … 4 KB"), L("medium: APROM shrinks; check <code>--code-size</code>", "trung bình: APROM nhỏ lại; kiểm tra <code>--code-size</code>")],
          ["CONFIG2.7 CBODEN", L("BOD on", "BOD bật"), L("BOD off", "BOD tắt"), L("low", "thấp")],
          ["CONFIG2 CBOV", L("11: V<sub>BOD</sub> 2.2 V", "11: V<sub>BOD</sub> 2.2 V"), L("10: 2.7 V, 01: 3.7 V, 00: 4.4 V", "10: 2.7 V, 01: 3.7 V, 00: 4.4 V"), L("<strong>Medium</strong> at 00: see below", "<strong>Trung bình</strong> ở 00: xem bên dưới")],
          ["CONFIG2.3 BOIAP", L("IAP inhibited below V<sub>BOD</sub>", "Cấm IAP khi dưới V<sub>BOD</sub>"), L("IAP always allowed", "Luôn cho phép IAP"), L("low (Ch 25)", "thấp (Ch 25)")],
          ["CONFIG2.2 CBORST", L("brown-out reset enabled", "Bật brown-out reset"), L("disabled", "Tắt"), L("low", "thấp")],
          ["CONFIG4 WDTEN[3:0]", L("1111: WDT disabled", "1111: WDT tắt"), L("0101: WDT reset, stops in Idle/PD; others: keeps running", "0101: WDT reset, dừng ở Idle/PD; giá trị khác: luôn chạy"), L("<strong>High</strong>: the program resets itself unless it clears the WDT", "<strong>Cao</strong>: chương trình tự reset nếu không xóa WDT")]
        ]),
        P("Sources: TRM §6.1.4 p25–28. CONFIG0 is reloaded after every reset except a software reset (Figure 6.1-3 p25); CONFIG2 after a power-on reset (Figure 6.1-4 p27). The CBOV bit range is printed inconsistently (see lesson 02.2); the four values above are the ones the description lists.",
          "Nguồn: TRM §6.1.4 p25–28. CONFIG0 được nạp lại sau mọi reset trừ software reset (Figure 6.1-3 p25); CONFIG2 sau power-on reset (Figure 6.1-4 p27). Dải bit của CBOV in không nhất quán (xem lesson 02.2); bốn giá trị ở trên là các giá trị phần mô tả liệt kê."),
        H("Why CBOV = 4.4 V is risky on this KIT", "Vì sao CBOV = 4.4 V nguy hiểm trên KIT này"),
        P("DS Table 8.4-1 p45 gives V<sub>BOD</sub> 4.25 … 4.55 V for the 4.4 V setting. The KIT supply is 4.7 … 5.0 V. A USB port at the low end with a cable drop leaves less than 0.2 V of margin against the maximum trip point: brown-out resets could appear and disappear with the cable you use.",
          "DS Table 8.4-1 p45 ghi V<sub>BOD</sub> 4.25 … 4.55 V cho thiết lập 4.4 V. Nguồn KIT là 4.7 … 5.0 V. Cổng USB ở mức thấp cộng độ sụt trên cáp còn dự trữ dưới 0.2 V so với ngưỡng lớn nhất: brown-out reset có thể lúc có lúc không tùy cáp bạn dùng."),
        H("LOCK and whole-chip erase", "LOCK và whole-chip erase"),
        P("With LOCK = 0 the flash reads back as FFH through ICP and programming is invalid. CONFIG bytes stay readable, but they cannot be erased or programmed individually. The only way back is a whole-chip erase, which erases the flash and the CONFIG bits (TRM p25). Locking does not change IAP.",
          "Khi LOCK = 0, flash đọc qua ICP ra FFH và không nạp được. CONFIG bytes vẫn đọc được nhưng không xóa hay nạp riêng được. Cách duy nhất là whole-chip erase, xóa cả flash lẫn các bit CONFIG (TRM p25). Khóa chip không ảnh hưởng IAP."),
        NOTE("bad", L("Course default", "Mặc định của khóa học"), L("CONFIG0 = CONFIG1 = CONFIG2 = CONFIG4 = FFh in every lesson, unless a lesson explicitly says otherwise and explains how to return. RPD is never programmed in this course.", "CONFIG0 = CONFIG1 = CONFIG2 = CONFIG4 = FFh trong mọi lesson, trừ khi lesson ghi rõ khác và giải thích cách quay lại. Khóa học không bao giờ nạp bit RPD."))
      ],
      fw: [
        P("Firmware cannot fix a wrong CONFIG, but it can detect one. Ch 08 reads the CONFIG-loaded SFR bits at boot and prints them; here you only write the check.", "Firmware không sửa được CONFIG sai, nhưng phát hiện được. Ch 08 đọc các bit SFR được nạp từ CONFIG khi khởi động và in ra; ở đây bạn chỉ viết phần kiểm tra."),
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE review_config(c0, c1, c2, c4)       // before every programming cycle\n  IF (c0 AND 0x02) == 0 THEN WARN \"LOCK: chip will be unreadable\"\n  IF (c0 AND 0x04) == 0 THEN STOP \"RPD: nRESET lost, never in this course\"\n  IF (c0 AND 0x80) == 0 AND (c1 AND 0x07) == 0x07 THEN STOP \"CBS=LDROM but no LDROM\"\n  IF (c4 AND 0xF0) != 0xF0 THEN WARN \"WDT enabled: firmware must clear it\"\n  IF ((c2 >> 4) AND 0x03) == 0 THEN WARN \"BOD 4.4 V: little margin at VDD 4.7 V\"\n  IF any reserved bit == 0 THEN STOP \"reserved bits must stay 1\"\nEND",
          "PROCEDURE review_config(c0, c1, c2, c4)       // trước mỗi lần nạp\n  IF (c0 AND 0x02) == 0 THEN WARN \"LOCK: chip sẽ không đọc được\"\n  IF (c0 AND 0x04) == 0 THEN STOP \"RPD: mất nRESET, khóa học không bao giờ dùng\"\n  IF (c0 AND 0x80) == 0 AND (c1 AND 0x07) == 0x07 THEN STOP \"CBS=LDROM nhưng không có LDROM\"\n  IF (c4 AND 0xF0) != 0xF0 THEN WARN \"WDT bật: firmware phải xóa WDT\"\n  IF ((c2 >> 4) AND 0x03) == 0 THEN WARN \"BOD 4.4 V: ít dự trữ ở VDD 4.7 V\"\n  IF có bit dự trữ == 0 THEN STOP \"bit dự trữ phải giữ 1\"\nEND"))
      ],
      elec: [
        P("RPD shows how a CONFIG bit changes the electrical role of a pin: with RPD = 1, P2.0 is the reset input with a Schmitt threshold (V<sub>ILR</sub> ≤ 0.3 × VDD, V<sub>IHR</sub> ≥ 0.7 × VDD, DS Table 8.2-7 p39) and an internal pull-up of 45 … 65 kΩ, in parallel with R5 10K on the KIT. The RC of R5 and C8 (10 kΩ × 1 µF = 10 ms) sets how slowly P2.0 rises after SW3 is released.",
          "RPD cho thấy một bit CONFIG thay đổi vai trò điện của một chân: khi RPD = 1, P2.0 là input reset có ngưỡng Schmitt (V<sub>ILR</sub> ≤ 0.3 × VDD, V<sub>IHR</sub> ≥ 0.7 × VDD, DS Table 8.2-7 p39) và pull-up nội 45 … 65 kΩ, song song với R5 10K trên KIT. Mạch RC gồm R5 và C8 (10 kΩ × 1 µF = 10 ms) quyết định P2.0 tăng chậm thế nào sau khi nhả SW3.")
      ],
      meas: [
        TASK({
          title: L("Read the CONFIG bytes of your chip", "Đọc CONFIG bytes của chip"), tools: ["prog"],
          setup: L("KIT ready for ICP (lesson 03.3).", "KIT sẵn sàng cho ICP (lesson 03.3)."),
          steps: [
            L("Read CONFIG0 … CONFIG4 with Hung Cuong ISP Prog v6 ⚠ without programming anything.", "Đọc CONFIG0 … CONFIG4 bằng Hung Cuong ISP Prog v6 ⚠ mà không nạp gì."),
            L("Decode every bit with the table above.", "Giải mã từng bit theo bảng ở trên."),
            L("Run <code>review_config()</code> by hand on the values.", "Chạy <code>review_config()</code> bằng tay trên các giá trị đó.")
          ],
          expect: L("FFh for every byte if the chip still has its factory configuration. Any other value must be explained before the first lesson program is written.", "FFh cho mọi byte nếu chip còn cấu hình xuất xưởng. Bất kỳ giá trị nào khác phải được giải thích trước khi nạp chương trình lesson đầu tiên."),
          record: L("The five values, the date, and whether the software can show CONFIG3 (the TRM lists no CONFIG3 for this part).", "Năm giá trị, ngày đọc, và phần mềm có hiển thị CONFIG3 không (TRM không liệt kê CONFIG3 cho chip này).")
        }),
        TASK({
          title: L("See the nRESET RC", "Quan sát mạch RC trên nRESET"), tools: ["osc"],
          setup: L("Oscilloscope CH1 on P2.0 (C5), ground on C5 GND1, DC, 1 V/div, 5 ms/div, Single trigger on the rising edge at 2.5 V.", "Oscilloscope CH1 trên P2.0 (C5), mass ở GND1 của C5, DC, 1 V/div, 5 ms/div, trigger Single cạnh lên ở 2.5 V."),
          steps: [
            L("Press and release SW3.", "Nhấn rồi nhả SW3."),
            L("Measure the time from release until P2.0 crosses 0.7 × VDD.", "Đo thời gian từ lúc nhả tới khi P2.0 vượt 0.7 × VDD.")
          ],
          expect: L("An exponential rise. With τ ≈ 10 ms (R5 × C8; the internal pull-up in parallel shortens it slightly), 0.7 × VDD is reached after about 1.2 τ ≈ 12 ms.", "Một đường tăng dạng hàm mũ. Với τ ≈ 10 ms (R5 × C8; pull-up nội song song làm ngắn đi một chút), 0.7 × VDD đạt được sau khoảng 1.2 τ ≈ 12 ms."),
          record: L("Measured time to 0.7 × VDD and the VDD used.", "Thời gian đo được tới 0.7 × VDD và VDD lúc đo.")
        })
      ],
      fail: [
        UL([
          L("<strong>CONFIG edited \"just to try\".</strong> One cleared bit (RPD, LOCK, CBS) can end a session. Review before programming, every time.", "<strong>Sửa CONFIG \"để thử\".</strong> Một bit bị xóa (RPD, LOCK, CBS) có thể kết thúc buổi học. Kiểm tra trước khi nạp, lần nào cũng vậy."),
          L("<strong>WDT enabled by a previous user.</strong> The program restarts every few hundred ms; it looks like a firmware bug.", "<strong>WDT bị bật bởi người dùng trước.</strong> Chương trình khởi động lại sau mỗi vài trăm ms; trông như lỗi firmware."),
          L("<strong>LDROM size set, code size not updated.</strong> The image overlaps the LDROM area.", "<strong>Đặt kích thước LDROM nhưng không cập nhật kích thước code.</strong> Image đè lên vùng LDROM.")
        ])
      ],
      ts: [
        [L("Program restarts periodically", "Chương trình khởi động lại theo chu kỳ"), L("CONFIG4 WDTEN", "CONFIG4 WDTEN"), L("WDT enabled", "WDT đang bật")],
        [L("Read-back is all FFH", "Đọc lại toàn FFH"), L("CONFIG0 LOCK", "CONFIG0 LOCK"), L("Chip locked: whole-chip erase", "Chip bị khóa: whole-chip erase")],
        [L("Nothing runs after programming", "Không có gì chạy sau khi nạp"), L("CONFIG0 CBS, CONFIG1 LDSIZE", "CONFIG0 CBS, CONFIG1 LDSIZE"), L("Booting from an empty LDROM", "Boot từ LDROM trống")],
        [L("SW3 no longer resets", "SW3 không còn reset"), L("CONFIG0 RPD", "CONFIG0 RPD"), L("RPD = 0: P2.0 is a GPIO input", "RPD = 0: P2.0 là GPIO input")]
      ],
      refl: [
        L("Which CONFIG bit would you program in a product, and which never during development?", "Bit CONFIG nào bạn sẽ nạp trong sản phẩm, và bit nào không bao giờ nạp khi đang phát triển?"),
        L("Why are CONFIG bytes copied into SFRs after reset instead of being read directly by the hardware every time?", "Vì sao CONFIG bytes được chép vào SFR sau reset thay vì phần cứng đọc trực tiếp mỗi lần?"),
        L("Your measured nRESET rise time differs from 12 ms. Which component values or assumptions explain the difference?", "Thời gian tăng nRESET bạn đo khác 12 ms. Giá trị linh kiện hay giả định nào giải thích chênh lệch?")
      ],
      exer: [
        { lvl: "b", v: L("Write <code>review_config()</code> as a checklist card next to the programming checklist.", "Viết <code>review_config()</code> thành thẻ kiểm tra cạnh danh sách kiểm tra khi nạp.") },
        { lvl: "c", v: L("For LDSIZE = 110, compute the new APROM size and the matching <code>--code-size</code>.", "Với LDSIZE = 110, tính kích thước APROM mới và giá trị <code>--code-size</code> tương ứng.") },
        { lvl: "x", v: L("Explain, with TRM citations, the sequence of events if WDTEN = 0000 and the program never clears the WDT. Do not program it; Ch 22 does this safely.", "Giải thích, có trích dẫn TRM, chuỗi sự kiện khi WDTEN = 0000 và chương trình không bao giờ xóa WDT. Không nạp thử; Ch 22 sẽ làm điều này an toàn.") }
      ]
    },

    /* ================================================================ 03.5 */
    {
      id: "l03-5", num: "03.5", h: 3,
      title: L("First observable pin change: LED3", "Thay đổi pin đầu tiên quan sát được: LED3"),
      kw: ["LED3", "P1.5", "push-pull", "quasi-bidirectional", "input-only", "P1M1", "P1M2", "blink", "delay loop", "latch"],
      tools: ["la", "osc"], hw: ["led3", "mcu", "c5"], ext: ["la", "osc"], per: ["gpio"], pins: ["P1.5"],
      overview: [
        P("The first program that does something you can see: LED3 on P1.5 blinks. The point is not the blink, it is the evidence. You configure the pin mode from the register description, confirm the P1M1 page question from lesson 02.2 on hardware, measure the blink period, and compare push-pull with quasi-bidirectional mode on the oscilloscope.",
          "Chương trình đầu tiên làm điều bạn nhìn thấy được: LED3 trên P1.5 nhấp nháy. Mục đích không phải là nhấp nháy mà là bằng chứng. Bạn cấu hình mode chân từ mô tả register, xác nhận trên phần cứng câu hỏi về page của P1M1 trong lesson 02.2, đo chu kỳ nhấp nháy, và so sánh mode push-pull với quasi-bidirectional trên oscilloscope."),
        FIG("led3", null, L("LED3 circuit and probe points.", "Mạch LED3 và các điểm đặt probe."))
      ],
      objectives: [
        L("Configure P1.5 as push-pull with P1M1/P1M2 and drive LED3.", "Cấu hình P1.5 là push-pull bằng P1M1/P1M2 và lái LED3."),
        L("Explain why the pin does nothing after reset.", "Giải thích vì sao chân không làm gì sau reset."),
        L("Measure the blink period with the logic analyzer and calibrate a delay loop.", "Đo chu kỳ nhấp nháy bằng logic analyzer và hiệu chỉnh vòng lặp delay."),
        L("Compare V<sub>OH</sub> in push-pull and quasi-bidirectional mode under the LED load.", "So sánh V<sub>OH</sub> ở mode push-pull và quasi-bidirectional khi có tải LED.")
      ],
      prereq: { req: ["l03-2", "l03-3", "l03-4", "l02-3"], note: [P("Ch 04 is recommended before the measurement part; the basic logic analyzer settings are given here.", "Nên học Ch 04 trước phần đo; thiết lập cơ bản của logic analyzer được ghi ở đây.")] },
      scope: [
        { d: "TRM", s: "6.4.1 GPIO Mode, Table 6.4-1", p: "201", what: L("PxM1/PxM2 mode table; input-only after any reset; write = latch, read = pin.", "Bảng mode PxM1/PxM2; input-only sau mọi reset; ghi = latch, đọc = pin.") },
        { d: "TRM", s: "6.4.1 Quasi-bidirectional / Push-pull structures", p: "201–202", what: L("Very weak pull-up, strong pull-up for 2 CPU clocks on 0 → 1, continuous strong pull-up in push-pull.", "Pull-up rất yếu, pull-up mạnh trong 2 CPU clock khi 0 → 1, pull-up mạnh liên tục ở push-pull.") },
        { d: "TRM", s: "Table 6.1-1 / Table 6.1-2", p: "39, 42", what: L("P1 = 90H, P1M1 = B3H, P1M2 = B4H, page 0.", "P1 = 90H, P1M1 = B3H, P1M2 = B4H, page 0.") },
        { d: "DS", s: "8.2.3.2 I/O Output Characteristics, Table 8.2-6", p: "38", what: L("Source current in quasi (µA range) and push-pull (mA range) mode.", "Dòng source ở mode quasi (mức µA) và push-pull (mức mA).") },
        { d: "DS", s: "2 Features (HIRC 16 MHz default)", p: "8", what: L("FSYS after reset: 16 MHz HIRC.", "FSYS sau reset: HIRC 16 MHz.") }
      ],
      hwNote: [
        P("LED3 via R4 330R on P1.5 (header C5). Logic analyzer and oscilloscope on P1.5 at header C5.", "LED3 qua R4 330R trên P1.5 (header C5). Logic analyzer và oscilloscope trên P1.5 ở header C5."),
        NOTE("", L("Clock note", "Lưu ý về clock"), L("The manifest lists a 24 MHz system clock, but after reset the MS51 runs from the 16 MHz HIRC (DS §2 p8). Part I programs do not switch the clock, so every timing in this lesson is at 16 MHz. Ch 06 selects 24 MHz.", "Manifest ghi system clock 24 MHz, nhưng sau reset MS51 chạy bằng HIRC 16 MHz (DS §2 p8). Chương trình Part I không đổi clock, nên mọi timing trong lesson này là ở 16 MHz. Ch 06 sẽ chọn 24 MHz."))
      ],
      extNote: [P("Check the logic analyzer input range before probing (gap <a href=\"#/analysis/gaps/g19\">g19</a>).", "Kiểm tra dải input của logic analyzer trước khi đo (gap <a href=\"#/analysis/gaps/g19\">g19</a>).")],
      theory: [
        H("Why the LED is dark after reset", "Vì sao LED tắt sau reset"),
        P("After any reset every I/O pin is input-only: P1M1 = 1111_1111b, P1M2 = 0000_0000b (TRM Table 6.1-2 p42, §6.4.1 p201). An input-only pin drives nothing, so LED3 stays dark whatever is written to the P1 latch. Firmware must choose a mode first.",
          "Sau mọi reset, mọi chân I/O đều là input-only: P1M1 = 1111_1111b, P1M2 = 0000_0000b (TRM Table 6.1-2 p42, §6.4.1 p201). Chân input-only không lái gì cả, nên LED3 tắt dù ghi gì vào latch P1. Firmware phải chọn mode trước."),
        H("Latch first, then mode", "Latch trước, mode sau"),
        P("A write to P1 sets the output latch; a read returns the pin level (TRM §6.4.1 p201). If the latch holds 1 when the mode changes to push-pull, the pin drives HIGH immediately. Writing the latch first (LED off) and then switching the mode gives a clean, predictable start.",
          "Ghi vào P1 là đặt output latch; đọc P1 trả về mức trên chân (TRM §6.4.1 p201). Nếu latch đang là 1 khi chuyển mode sang push-pull, chân sẽ xuất HIGH ngay. Ghi latch trước (LED tắt) rồi mới đổi mode cho một khởi đầu sạch và dự đoán được."),
        H("Push-pull versus quasi-bidirectional", "Push-pull so với quasi-bidirectional"),
        P("In push-pull mode a strong transistor pulls the pin HIGH continuously: milliamps of source current (DS Table 8.2-6 p38). In quasi-bidirectional mode only a very weak pull-up holds the pin HIGH, after a strong pull-up of two CPU clocks on each 0 → 1 change (TRM p201). The weak pull-up is rated in microamps; it cannot light an LED through 330 Ω.",
          "Ở mode push-pull, một transistor mạnh kéo chân lên HIGH liên tục: dòng source cỡ milliamp (DS Table 8.2-6 p38). Ở mode quasi-bidirectional, chỉ có pull-up rất yếu giữ chân ở HIGH, sau một xung pull-up mạnh dài hai CPU clock ở mỗi lần đổi 0 → 1 (TRM p201). Pull-up yếu chỉ ở mức microamp; không đủ làm sáng LED qua 330 Ω.")
      ],
      fw: [
        P("The algorithm first, in pseudo-code:", "Giải thuật trước, bằng pseudo-code:"),
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  P1.5 latch = 0                    // LED off before the pin can drive\n  P1M1.5 = 0; P1M2.5 = 1            // push-pull (Table 6.4-1)\n  REPEAT forever\n    toggle P1.5 latch\n    WAIT about 250 ms               // busy loop, calibrated by measurement\nEND",
          "ENTRY main\n  P1.5 latch = 0                    // LED tắt trước khi chân lái được\n  P1M1.5 = 0; P1M2.5 = 1            // push-pull (Table 6.4-1)\n  REPEAT mãi mãi\n    đảo latch P1.5\n    WAIT khoảng 250 ms              // vòng lặp bận, hiệu chỉnh bằng phép đo\nEND")),
        P("Here the exact register code is the subject, so it is shown in C:", "Ở đây chính code mức register là trọng tâm, nên được viết bằng C:"),
        CODE("c", "C · SDCC", L(
          "#include <stdint.h>\n#include \"ms51_min.h\"\n\n#define DELAY_N  1000u   /* placeholder: calibrate in Task 1 */\n\nstatic void delay(uint16_t n)\n{\n    volatile uint16_t i, j;          /* volatile: the loop must not be removed */\n    for (i = 0; i < n; i++)\n        for (j = 0; j < 100u; j++) { }\n}\n\nvoid main(void)\n{\n    P1_5 = 0;                        /* latch first: LED off           */\n    P1M1 &= (uint8_t)~0x20;          /* P1M1.5 = 0                     */\n    P1M2 |= (uint8_t) 0x20;          /* P1M2.5 = 1 -> push-pull         */\n    for (;;) {\n        P1_5 = !P1_5;\n        delay(DELAY_N);\n    }\n}",
          "#include <stdint.h>\n#include \"ms51_min.h\"\n\n#define DELAY_N  1000u   /* giá trị tạm: hiệu chỉnh ở Bài đo 1 */\n\nstatic void delay(uint16_t n)\n{\n    volatile uint16_t i, j;          /* volatile: không cho bỏ vòng lặp */\n    for (i = 0; i < n; i++)\n        for (j = 0; j < 100u; j++) { }\n}\n\nvoid main(void)\n{\n    P1_5 = 0;                        /* latch trước: LED tắt            */\n    P1M1 &= (uint8_t)~0x20;          /* P1M1.5 = 0                      */\n    P1M2 |= (uint8_t) 0x20;          /* P1M2.5 = 1 -> push-pull          */\n    for (;;) {\n        P1_5 = !P1_5;\n        delay(DELAY_N);\n    }\n}")),
        P("The delay depends on the compiler output and FSYS, so here its value is found by measurement. 05.4 computes the same time from the assembly listing and replaces this loop with <code>delay_us()</code>/<code>delay_ms()</code>; 16.3 replaces the long waits with the system tick.", "Thời gian delay phụ thuộc mã compiler sinh ra và FSYS, nên ở đây giá trị của nó được tìm bằng phép đo. 05.4 tính chính thời gian đó từ listing assembly và thay vòng lặp này bằng <code>delay_us()</code>/<code>delay_ms()</code>; 16.3 thay các lần chờ dài bằng system tick.")
      ],
      elec: [
        P("With the LED on, the pin sources (V<sub>OH</sub> − V<sub>F</sub>) / 330 Ω. Lesson 02.3 estimated 6 … 9.7 mA depending on the LED, close to the 10 mA absolute-maximum source rating (DS p52). Measuring V<sub>OH</sub> under load tells you where your KIT really is; measuring the voltage across R4 gives the current directly.",
          "Khi LED sáng, chân source dòng (V<sub>OH</sub> − V<sub>F</sub>) / 330 Ω. Lesson 02.3 ước lượng 6 … 9.7 mA tùy LED, sát giới hạn absolute maximum 10 mA source (DS p52). Đo V<sub>OH</sub> khi có tải cho biết KIT của bạn thực sự ở đâu; đo điện áp trên R4 cho ra dòng trực tiếp."),
        FIG("commonGround", null, L("Both probe grounds go to GND. Measure across R4 as CH1 − CH2.", "Cả hai mass probe đều ở GND. Đo trên R4 bằng CH1 − CH2."))
      ],
      meas: [
        TASK({
          title: L("Blink period and delay calibration", "Chu kỳ nhấp nháy và hiệu chỉnh delay"), tools: ["la"],
          setup: L("Logic analyzer CH0 on P1.5 (C5), ground on C5 GND1. 1 MS/s is plenty for this signal; capture 5 s.", "Logic analyzer CH0 trên P1.5 (C5), mass ở GND1 của C5. 1 MS/s là đủ cho tín hiệu này; capture 5 s."),
          steps: [
            L("Program the blink with DELAY_N = 1000. Measure the HIGH time.", "Nạp chương trình nhấp nháy với DELAY_N = 1000. Đo thời gian HIGH."),
            L("Compute DELAY_N for 250 ms, rebuild, program, measure again.", "Tính DELAY_N cho 250 ms, build lại, nạp, đo lại."),
            L("Measure 20 periods and compute the mean and the spread.", "Đo 20 chu kỳ, tính trung bình và độ phân tán.")
          ],
          expect: L("HIGH and LOW times equal within the loop overhead, and the period scales linearly with DELAY_N. The absolute accuracy is limited by HIRC (±2% at the KIT supply, lesson 02.1).", "Thời gian HIGH và LOW bằng nhau trong phạm vi overhead của vòng lặp, và chu kỳ tỉ lệ tuyến tính với DELAY_N. Độ chính xác tuyệt đối bị giới hạn bởi HIRC (±2% ở nguồn KIT, lesson 02.1)."),
          record: L("DELAY_N, <code>&lt;measured&gt;</code> HIGH time, period mean and spread, SDCC version.", "DELAY_N, thời gian HIGH <code>&lt;đo được&gt;</code>, trung bình và độ phân tán của chu kỳ, phiên bản SDCC.")
        }),
        TASK({
          title: L("V<sub>OH</sub> and LED current", "V<sub>OH</sub> và dòng LED"), tools: ["osc"],
          setup: L("Oscilloscope CH1 on P1.5 (C5); CH2 on the R4/LED3 pad only if it can be reached without shorting anything ⚠; both grounds on GND1. DC, 1 V/div.", "Oscilloscope CH1 trên P1.5 (C5); CH2 trên pad R4/LED3 chỉ khi chạm được mà không chập gì ⚠; cả hai mass ở GND1. DC, 1 V/div."),
          steps: [
            L("Read V<sub>OH</sub> (CH1, HIGH level) and VDD (lesson 01.1 setup).", "Đọc V<sub>OH</sub> (CH1, mức HIGH) và VDD (thiết lập lesson 01.1)."),
            L("If CH2 is available, read V<sub>F</sub> and compute I = (CH1 − CH2) / 330 Ω.", "Nếu đo được CH2, đọc V<sub>F</sub> và tính I = (CH1 − CH2) / 330 Ω."),
            L("Without CH2, estimate the current from VDD − V<sub>OH</sub> and the DS p38 source-current row; state that this is an estimate.", "Nếu không có CH2, ước lượng dòng từ VDD − V<sub>OH</sub> và dòng source ở DS p38; ghi rõ đây là ước lượng.")
          ],
          expect: L("V<sub>OH</sub> some hundred mV below VDD; current in the 6 … 9.7 mA range of lesson 02.3.", "V<sub>OH</sub> thấp hơn VDD vài trăm mV; dòng nằm trong khoảng 6 … 9.7 mA của lesson 02.3."),
          record: L("VDD, V<sub>OH</sub>, V<sub>F</sub> (if measured), current and how it was obtained.", "VDD, V<sub>OH</sub>, V<sub>F</sub> (nếu đo được), dòng và cách tính ra.")
        }),
        TASK({
          title: L("Quasi-bidirectional mode under the LED load", "Mode quasi-bidirectional khi có tải LED"), tools: ["osc"],
          setup: L("Change the mode lines to P1M1.5 = 0, P1M2.5 = 0. Same probe as Task 2, 1 V/div, then 100 ns/div on a rising edge.", "Đổi các dòng mode thành P1M1.5 = 0, P1M2.5 = 0. Cùng probe như Bài đo 2, 1 V/div, rồi 100 ns/div trên một cạnh lên."),
          steps: [
            L("Observe LED3 brightness and the HIGH level on CH1.", "Quan sát độ sáng LED3 và mức HIGH trên CH1."),
            L("Zoom into a 0 → 1 edge: look for the short strong pull-up pulse.", "Phóng to một cạnh 0 → 1: tìm xung pull-up mạnh ngắn.")
          ],
          expect: L("LED3 dark or barely visible; the HIGH level far below VDD because the µA-range weak pull-up cannot drive the LED. A short pulse of about two CPU clocks (2 / 16 MHz = 125 ns) at each rising edge, then the level drops.", "LED3 tắt hoặc sáng rất mờ; mức HIGH thấp hơn VDD nhiều vì pull-up yếu mức µA không lái nổi LED. Ở mỗi cạnh lên có một xung ngắn khoảng hai CPU clock (2 / 16 MHz = 125 ns), sau đó mức điện áp tụt xuống."),
          record: L("HIGH level in quasi mode; pulse width if visible.", "Mức HIGH ở mode quasi; độ rộng xung nếu thấy.")
        })
      ],
      fail: [
        UL([
          L("<strong>Mode never set.</strong> The LED stays dark; P1 reads back the pin, which LED3 and R4 hold LOW.", "<strong>Không bao giờ đặt mode.</strong> LED tắt mãi; đọc P1 trả về mức chân, mà LED3 và R4 giữ ở LOW."),
          L("<strong>Delay removed by the compiler.</strong> Without <code>volatile</code> an empty loop may be optimised away: the LED looks permanently half-bright, and the logic analyzer shows a fast square wave.", "<strong>Compiler bỏ mất delay.</strong> Không có <code>volatile</code>, vòng lặp rỗng có thể bị tối ưu mất: LED trông sáng mờ liên tục, và logic analyzer thấy sóng vuông rất nhanh."),
          L("<strong>Wrong P1M1 address or page.</strong> Same as \"mode never set\". This is the hardware test of the p208 inconsistency from lesson 02.2: if the LED blinks with B3H written on page 0, the SFR map was right.", "<strong>Sai địa chỉ hoặc page của P1M1.</strong> Giống \"không bao giờ đặt mode\". Đây là phép thử phần cứng cho mâu thuẫn ở p208 trong lesson 02.2: nếu LED nhấp nháy khi ghi B3H ở page 0 thì SFR map đúng.")
        ])
      ],
      ts: [
        [L("LED never lights", "LED không bao giờ sáng"), L("P1M1/P1M2 values; header addresses; programming result", "Giá trị P1M1/P1M2; địa chỉ trong header; kết quả nạp"), L("Pin still input-only, or the program is not running", "Chân vẫn là input-only, hoặc chương trình không chạy")],
        [L("LED dim", "LED sáng mờ"), L("Mode bits; blink period on the logic analyzer", "Các bit mode; chu kỳ nhấp nháy trên logic analyzer"), L("Quasi mode, or a delay so short the LED averages", "Mode quasi, hoặc delay quá ngắn nên mắt thấy trung bình")],
        [L("Period differs between builds", "Chu kỳ khác nhau giữa các lần build"), L("Compiler version and options", "Phiên bản và tùy chọn compiler"), L("Busy loops depend on generated code", "Vòng lặp bận phụ thuộc mã được sinh ra")],
        [L("Program restarts every few hundred ms", "Chương trình khởi động lại sau mỗi vài trăm ms"), L("CONFIG4 (lesson 03.4)", "CONFIG4 (lesson 03.4)"), L("WDT enabled", "WDT đang bật")]
      ],
      refl: [
        L("Which measurement proves that P1M1 is on page 0, and which would have proved the opposite?", "Phép đo nào chứng minh P1M1 ở page 0, và phép đo nào sẽ chứng minh điều ngược lại?"),
        L("Your blink period has a spread. Is it from HIRC, from the measurement, or from the code?", "Chu kỳ nhấp nháy của bạn có độ phân tán. Nó đến từ HIRC, từ phép đo hay từ code?"),
        L("Why is quasi-bidirectional mode the wrong choice for LED3 but a reasonable one for a button input with a pull-up?", "Vì sao mode quasi-bidirectional là lựa chọn sai cho LED3 nhưng hợp lý cho input nút nhấn có pull-up?")
      ],
      exer: [
        { lvl: "b", v: L("Blink with 100 ms ON and 900 ms OFF.", "Nhấp nháy với 100 ms sáng và 900 ms tắt.") },
        { lvl: "c", v: L("Write a blink pattern table (on/off durations) and play it in a loop; verify every step on the logic analyzer.", "Viết một bảng mẫu nhấp nháy (thời gian sáng/tắt) và chạy lặp lại; kiểm tra từng bước trên logic analyzer.") },
        { lvl: "c", v: L("Swap the order of the latch write and the mode write. Capture the first edge after reset with the oscilloscope in Single mode and explain the difference.", "Đổi thứ tự ghi latch và ghi mode. Capture cạnh đầu tiên sau reset bằng oscilloscope ở chế độ Single và giải thích sự khác biệt.") },
        { lvl: "x", v: L("Measure DELAY_N against period for five values and fit a line. What does the intercept tell you about the loop overhead?", "Đo chu kỳ theo DELAY_N với năm giá trị và vẽ đường thẳng xấp xỉ. Hệ số chặn cho biết gì về overhead của vòng lặp?") }
      ]
    }
  ]);
})(window.LK);
