/*
 * Chapter 07: SFR pages & Timed Access (7.5 h)
 * Facts: TRM Rev 1.05 §6.1.6 (p31–34), Table 6.1-1 p39, Table 6.1-2 notes
 * p44, CHPCON p181, instruction clocks Table 6.13-2 (p355+).
 */
(function (K) {
  var L = K.L, P = K.P, H = K.H, UL = K.UL, OL = K.OL, NOTE = K.NOTE, CODE = K.CODE, TBL = K.TBL, FIG = K.FIG, TASK = K.TASK;

  K.add("ch07", [
    /* ================================================================ 07.1 */
    {
      id: "l07-1", num: "07.1", h: 2.5,
      title: L("SFR pages: the same address, two registers", "SFR page: cùng địa chỉ, hai register"),
      kw: ["SFR page", "SFRS", "SFRPAGE", "page 0", "page 1", "all pages", "P1S", "P1SR", "P0S", "P0SR", "paging"],
      tools: ["la"], hw: ["mcu", "led3", "c6"], ext: ["la"], per: ["sfr", "gpio"], pins: ["P1.5", "P0.0", "P0.1", "P0.3"],
      overview: [
        P("The 8051 has only 128 SFR addresses. The MS51 needs more, so some addresses exist twice: once on page 0 and once on page 1, selected by SFRS. A write to the right address on the wrong page changes a different register and reports no error. This lesson shows the page map, makes the mistake on purpose with LED3, and turns the evidence into a rule for the course.",
          "8051 chỉ có 128 địa chỉ SFR. MS51 cần nhiều hơn, nên một số địa chỉ tồn tại hai lần: một ở page 0 và một ở page 1, chọn bằng SFRS. Ghi đúng địa chỉ nhưng sai page sẽ thay đổi một register khác mà không báo lỗi. Lesson này cho thấy bản đồ page, cố ý mắc lỗi với LED3, và biến bằng chứng thành quy tắc của khóa học.")
      ],
      objectives: [
        L("Tell from Table 6.1-1 whether a register is on page 0, page 1 or all pages.", "Đọc Table 6.1-1 để biết register ở page 0, page 1 hay mọi page."),
        L("Switch pages and return to page 0 safely.", "Chuyển page và quay về page 0 an toàn."),
        L("Demonstrate and explain a wrong-page write.", "Minh họa và giải thích một lệnh ghi sai page."),
        L("Test on hardware whether SFRS really needs Timed Access.", "Kiểm tra trên phần cứng xem SFRS có thực sự cần Timed Access không.")
      ],
      prereq: { req: ["l05-2"], note: [P("Recommended: Ch 06 for the first use of the TA recipe.", "Khuyến nghị: Ch 06 cho lần đầu dùng công thức TA.")] },
      scope: [
        { d: "TRM", s: "6.1.6 SFR, SFR Page Selection", p: "31", what: L("All accesses target page 0 by default; SFRS switches.", "Mặc định mọi truy cập vào page 0; SFRS dùng để chuyển.") },
        { d: "TRM", s: "SFRS", p: "32", what: L("91H, all pages, TA protected, reset 0000_0000b; SFRPAGE = bit 0.", "91H, mọi page, có TA, reset 0000_0000b; SFRPAGE = bit 0.") },
        { d: "TRM", s: "Table 6.1-1 SFR Memory Map", p: "39", what: L("B1H–B4H: P0M1, P0M2, P1M1, P1M2 on page 0; P0S, P0SR, P1S, P1SR on page 1.", "B1H–B4H: P0M1, P0M2, P1M1, P1M2 ở page 0; P0S, P0SR, P1S, P1SR ở page 1.") },
        { d: "TRM", s: "6.4 GPIO, PxS / PxSR", p: "201–", what: L("What the page-1 port registers do (Ch 09).", "Chức năng của các register port ở page 1 (Ch 09).") }
      ],
      hwNote: [P("LED3 on P1.5; trace port P0.1/P0.3 and marker P0.0 from Ch 05.", "LED3 trên P1.5; cổng trace P0.1/P0.3 và chân đánh dấu P0.0 từ Ch 05.")],
      extNote: [],
      theory: [
        H("One address, two registers", "Một địa chỉ, hai register"),
        TBL([L("Address", "Địa chỉ"), L("Page 0", "Page 0"), L("Page 1", "Page 1")], [
          ["B1H", "P0M1", "P0S"],
          ["B2H", "P0M2", "P0SR"],
          ["B3H", "P1M1", "P1S"],
          ["B4H", "P1M2", "P1SR"],
          ["ACH / ADH", "P3M1 / P3M2", "P3S / P3SR"],
          ["91H, C7H, 81H …", L("SFRS, TA, SP … (all pages)", "SFRS, TA, SP … (mọi page)"), L("same register", "cùng register")]
        ]),
        P("Registers marked \"all pages\" are reached whatever SFRS says. Everything else depends on SFRS at the moment of the access (TRM Table 6.1-1 p39). The compiler knows nothing about pages: <code>P1M1 &amp;= ~0x20</code> becomes <code>ANL B3H,#…</code> on whatever page is selected.",
          "Register ghi \"all pages\" truy cập được bất kể SFRS. Mọi register khác phụ thuộc SFRS tại thời điểm truy cập (TRM Table 6.1-1 p39). Compiler không biết gì về page: <code>P1M1 &amp;= ~0x20</code> thành <code>ANL B3H,#…</code> trên page nào đang được chọn."),
        H("SFRS and Timed Access", "SFRS và Timed Access"),
        P("TRM p32 lists SFRS as \"all pages, TA protected\" and its demo code writes AAH, 55H to TA before every page switch. Some sample code from the vendor writes SFRS without TA. Rather than pick a side, lesson Task 2 tests it. The course rule does not depend on the answer: always use the TA sequence for SFRS, which is correct in both cases.",
          "TRM p32 ghi SFRS là \"all pages, TA protected\" và code mẫu ghi AAH, 55H vào TA trước mỗi lần chuyển page. Một số sample code của hãng ghi SFRS mà không dùng TA. Thay vì chọn phe, Bài đo 2 sẽ kiểm tra. Quy tắc của khóa học không phụ thuộc kết quả: luôn dùng trình tự TA cho SFRS, đúng trong cả hai trường hợp."),
        H("Course rule", "Quy tắc của khóa học"),
        UL([
          L("The program runs on page 0. Page 1 is entered only inside a small function that returns to page 0 before it exits.", "Chương trình chạy ở page 0. Chỉ vào page 1 bên trong một hàm nhỏ, và hàm đó quay về page 0 trước khi kết thúc."),
          L("Code that may run inside an interrupt (from Ch 12) saves SFRS and restores it.", "Code có thể chạy trong interrupt (từ Ch 12) phải lưu SFRS và khôi phục lại."),
          L("Every header line for a paged register states its page in the comment.", "Mỗi dòng header cho một register có page đều ghi page trong comment.")
        ])
      ],
      fw: [
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE write_page1(addr, value)\n  saved = SFRS\n  TA_WRITE(SFRS, 1)\n  SFR[addr] = value                 // reaches the page-1 register\n  TA_WRITE(SFRS, saved)             // normally back to page 0\nEND",
          "PROCEDURE write_page1(addr, value)\n  saved = SFRS\n  TA_WRITE(SFRS, 1)\n  SFR[addr] = value                 // tới register ở page 1\n  TA_WRITE(SFRS, saved)             // thường là quay về page 0\nEND")),
        CODE("c", "C · SDCC", L(
          "__sfr __at (0x91) SFRS;           /* all pages, TA, TRM p32 */\n__sfr __at (0xB3) P1S;            /* PAGE 1: same address as P1M1 */\n\nstatic void page(uint8_t p)       /* p = 0 or 1 */\n{\n    TA = 0xAA; TA = 0x55; SFRS = p;\n}\n\n/* the wrong-page experiment */\nvoid led3_wrong_page(void)\n{\n    P1_5 = 0;\n    page(1);\n    P1M1 &= (uint8_t)~0x20;      /* actually changes P1S, not P1M1 */\n    P1M2 |= (uint8_t) 0x20;      /* actually changes P1SR           */\n    page(0);\n}",
          "__sfr __at (0x91) SFRS;           /* mọi page, TA, TRM p32 */\n__sfr __at (0xB3) P1S;            /* PAGE 1: cùng địa chỉ với P1M1 */\n\nstatic void page(uint8_t p)       /* p = 0 hoặc 1 */\n{\n    TA = 0xAA; TA = 0x55; SFRS = p;\n}\n\n/* thí nghiệm ghi sai page */\nvoid led3_wrong_page(void)\n{\n    P1_5 = 0;\n    page(1);\n    P1M1 &= (uint8_t)~0x20;      /* thực ra thay đổi P1S, không phải P1M1 */\n    P1M2 |= (uint8_t) 0x20;      /* thực ra thay đổi P1SR               */\n    page(0);\n}")),
        P("Two names for one address (<code>P1M1</code>, <code>P1S</code>) are legal in SDCC; the page comment is the only thing that tells them apart.", "Hai tên cho cùng một địa chỉ (<code>P1M1</code>, <code>P1S</code>) là hợp lệ trong SDCC; chỉ comment về page mới phân biệt được chúng.")
      ],
      elec: [
        P("The wrong-page write is not harmless in general: here it sets the Schmitt-trigger and slew-rate bits of P1.5 instead of its mode. On another pin it could change the input threshold of a signal you rely on. Ch 09 explains these registers.", "Ghi sai page nói chung không vô hại: ở đây nó đặt bit Schmitt trigger và slew rate của P1.5 thay vì mode. Trên chân khác, nó có thể đổi ngưỡng input của một tín hiệu bạn đang dựa vào. Ch 09 giải thích các register này.")
      ],
      meas: [
        TASK({
          title: L("Wrong page, dark LED", "Sai page, LED tắt"), tools: ["la"],
          setup: L("Blink program of 03.5 with the mode lines replaced by <code>led3_wrong_page()</code>. After it, trace P1M1 and P1M2 (page 0) and P1S and P1SR (page 1).", "Chương trình nhấp nháy của 03.5, thay các dòng đặt mode bằng <code>led3_wrong_page()</code>. Sau đó trace P1M1 và P1M2 (page 0) và P1S và P1SR (page 1)."),
          steps: [
            L("Program and observe LED3.", "Nạp và quan sát LED3."),
            L("Read the four traced values.", "Đọc bốn giá trị đã trace."),
            L("Fix by moving the mode lines after <code>page(0)</code>; repeat.", "Sửa bằng cách chuyển các dòng đặt mode xuống sau <code>page(0)</code>; lặp lại.")
          ],
          expect: L("Wrong page: LED3 dark, P1M1 = FFH and P1M2 = 00H (reset values), bit 5 changed in P1SR. Fixed: LED3 blinks.", "Sai page: LED3 tắt, P1M1 = FFH và P1M2 = 00H (reset value), bit 5 thay đổi trong P1SR. Đã sửa: LED3 nhấp nháy."),
          record: L("Four register values in both versions.", "Bốn giá trị register ở cả hai phiên bản.")
        }),
        TASK({
          title: L("Does SFRS need TA?", "SFRS có cần TA không?"), tools: ["la"],
          setup: L("Program: write <code>SFRS = 1</code> without TA, trace SFRS; then write it with TA, trace SFRS; then return to page 0 with TA.", "Chương trình: ghi <code>SFRS = 1</code> không có TA, trace SFRS; rồi ghi có TA, trace SFRS; rồi quay về page 0 có TA."),
          steps: [L("Program, capture, read the two traced values.", "Nạp, capture, đọc hai giá trị đã trace.")],
          expect: L("TRM: 00H without TA, 01H with TA. If you read 01H in both cases, the TRM's protection claim does not hold on this chip; record it as a measured fact. The course rule stays the same.", "TRM: 00H khi không có TA, 01H khi có TA. Nếu đọc được 01H cả hai lần, khẳng định bảo vệ của TRM không đúng với chip này; ghi lại như một thông tin đã đo. Quy tắc của khóa học giữ nguyên."),
          record: L("Both values and the SDCC version.", "Cả hai giá trị và phiên bản SDCC.")
        })
      ],
      fail: [
        UL([
          L("<strong>Forgetting to return to page 0.</strong> Every later port-mode write in the program goes to the Schmitt and slew registers instead.", "<strong>Quên quay về page 0.</strong> Mọi lệnh ghi mode port sau đó trong chương trình đều đi vào register Schmitt và slew rate."),
          L("<strong>Trusting a header that does not show the page.</strong> The name looks right, the address is right, the page is wrong.", "<strong>Tin một header không ghi page.</strong> Tên trông đúng, địa chỉ đúng, nhưng page sai.")
        ])
      ],
      ts: [
        [L("Port mode write has no effect", "Ghi mode port không có tác dụng"), L("SFRS at that moment (trace it)", "SFRS tại thời điểm đó (trace ra)"), L("Running on page 1", "Đang chạy ở page 1")],
        [L("A pin behaves differently after a page-1 function", "Một chân hoạt động khác đi sau một hàm page 1"), L("Return path of the function", "Đường thoát của hàm"), L("An early <code>return</code> skipped <code>page(0)</code>", "Một lệnh <code>return</code> sớm bỏ qua <code>page(0)</code>")]
      ],
      refl: [
        L("Why does the TRM's own register description on p208 (lesson 02.2) matter so much more once you know about pages?", "Vì sao mô tả register ở p208 của TRM (lesson 02.2) quan trọng hơn hẳn khi bạn đã biết về page?"),
        L("What would you put in a code review checklist about SFR pages?", "Bạn sẽ ghi gì vào checklist code review về SFR page?")
      ],
      exer: [
        { lvl: "b", v: L("List every page-1 register at addresses you already use, from Table 6.1-1.", "Liệt kê mọi register page 1 tại các địa chỉ bạn đã dùng, từ Table 6.1-1.") },
        { lvl: "c", v: L("Write <code>sfr_read_page1(addr)</code> for a fixed set of registers and trace all page-1 port registers after reset.", "Viết <code>sfr_read_page1(addr)</code> cho một tập register cố định và trace mọi register port page 1 sau reset.") }
      ]
    },

    /* ================================================================ 07.2 */
    {
      id: "l07-2", num: "07.2", h: 2.5,
      title: L("Timed Access: a three-instruction contract", "Timed Access: hợp đồng ba lệnh"),
      kw: ["Timed Access", "TA", "AAH", "55H", "protected SFR", "write window", "clock cycles", "CHPCON", "SWRST", "software reset", "inline assembly"],
      tools: ["la"], hw: ["mcu", "c6"], ext: ["la"], per: ["sfr", "rst"], pins: ["P0.0"],
      overview: [
        P("Registers that can stop the chip (clock source, watchdog, brown-out, flash control, software reset) are write-protected by Timed Access. A protected write succeeds only in a window of a few clock cycles opened by writing AAH then 55H to TA. Miss the window and the write is discarded without any flag. This lesson measures that contract with the safest protected bit there is: the software reset.",
          "Các register có thể làm chip ngừng hoạt động (nguồn clock, watchdog, brown-out, điều khiển flash, software reset) được bảo vệ ghi bằng Timed Access. Lệnh ghi được bảo vệ chỉ thành công trong một cửa sổ vài chu kỳ clock, mở ra bằng cách ghi AAH rồi 55H vào TA. Lỡ cửa sổ thì lệnh ghi bị bỏ mà không có cờ nào báo. Lesson này đo hợp đồng đó bằng bit được bảo vệ an toàn nhất: software reset."),
        FIG("taWindow", null, L("Timed Access timing (TRM p33–34 examples).", "Timing của Timed Access (các ví dụ ở TRM p33–34)."))
      ],
      objectives: [
        L("List the TA-protected registers used in this course.", "Liệt kê các register có TA mà khóa học dùng."),
        L("Count the clocks of a TA sequence from the listing.", "Đếm số clock của một trình tự TA từ listing."),
        L("Show on the logic analyzer that a correct sequence resets the chip and a broken one does not.", "Cho thấy trên logic analyzer rằng trình tự đúng làm chip reset còn trình tự hỏng thì không."),
        L("Explain why interrupts must be blocked during the sequence.", "Giải thích vì sao phải chặn interrupt trong lúc thực hiện trình tự.")
      ],
      prereq: { req: ["l07-1"], note: [] },
      scope: [
        { d: "TRM", s: "Timed Access Protection (TA), TA register", p: "33–34", what: L("AAH then 55H within 3 clocks; window of 4 clocks; four examples.", "AAH rồi 55H trong vòng 3 clock; cửa sổ 4 clock; bốn ví dụ.") },
        { d: "TRM", s: "Table 6.1-2 note 4", p: "44", what: L("Registers marked [4] have TA-protected writing.", "Register đánh dấu [4] được bảo vệ ghi bằng TA.") },
        { d: "TRM", s: "Software Reset, CHPCON", p: "180–181", what: L("SWRST = CHPCON.7, TA protected; the instruction that sets it is the last executed.", "SWRST = CHPCON.7, có TA; lệnh đặt bit này là lệnh cuối cùng được thực thi.") },
        { d: "TRM", s: "Table 6.13-2 Instruction Set", p: "355–", what: L("MOV direct,#data 3 clocks; ORL/ANL direct,#data 4 clocks; NOP 1 clock.", "MOV direct,#data 3 clock; ORL/ANL direct,#data 4 clock; NOP 1 clock.") }
      ],
      hwNote: [P("Marker P0.0 on header C6.", "Chân đánh dấu P0.0 trên header C6.")],
      extNote: [],
      theory: [
        H("The protected registers", "Các register được bảo vệ"),
        TBL([L("Register", "Register"), L("Address", "Địa chỉ"), L("Why protected", "Vì sao được bảo vệ"), L("Chapter", "Chương")], [
          ["SFRS", "91H", L("page selection", "chọn page"), "07"],
          ["RCTRIM0 / RCTRIM1", "84H / 85H", L("HIRC frequency", "tần số HIRC"), "06"],
          ["CKSWT / CKEN", "96H / 97H", L("clock source", "nguồn clock"), "06"],
          ["CHPCON", "9FH", L("software reset, boot select, IAP enable", "software reset, chọn boot, bật IAP"), "07, 08, 25"],
          ["BODCON0 / BODCON1", "A3H / ABH", L("brown-out", "brown-out"), "23"],
          ["IAPTRG / IAPUEN", "A4H / A5H", L("flash erase and write", "xóa và ghi flash"), "25"],
          ["WDCON", "AAH", L("watchdog", "watchdog"), "22"],
          ["PDTEN / PDTCNT", "F9H / FAH", L("PWM dead time", "PWM dead time"), "20"],
          ["PORDIS", "FDH", L("power-on reset disable", "tắt power-on reset"), L("never", "không bao giờ")]
        ]),
        P("Reading is never protected: you can read these registers at any time (TRM p33).", "Việc đọc không bao giờ bị bảo vệ: bạn đọc các register này lúc nào cũng được (TRM p33)."),
        H("The contract", "Hợp đồng"),
        OL([
          L("Write AAH to TA. A counter starts.", "Ghi AAH vào TA. Một bộ đếm bắt đầu."),
          L("Write 55H to TA within 3 clocks of the first write. The window opens.", "Ghi 55H vào TA trong vòng 3 clock kể từ lệnh ghi đầu. Cửa sổ mở."),
          L("The next instruction writes the protected register. The window closes by itself after 4 clocks.", "Lệnh tiếp theo ghi register được bảo vệ. Cửa sổ tự đóng sau 4 clock.")
        ]),
        P("<code>MOV TA,#AAH</code> takes 3 clocks, so the 55H write must be the very next instruction. Example 1 on p33 shows an <code>ORL</code> (4 clocks) right after the sequence succeeding; Example 2 shows one NOP in between making the write fail; Example 3 shows that only the first instruction after the sequence is covered.",
          "<code>MOV TA,#AAH</code> tốn 3 clock, nên lệnh ghi 55H phải là lệnh ngay kế tiếp. Example 1 ở p33 cho thấy một lệnh <code>ORL</code> (4 clock) ngay sau trình tự thành công; Example 2 cho thấy chỉ một NOP chen giữa đã làm lệnh ghi thất bại; Example 3 cho thấy chỉ lệnh đầu tiên sau trình tự được bảo vệ cho phép."),
        NOTE("warn", L("Document inconsistency", "Mâu thuẫn trong tài liệu"), L("The TA register description says the window is open for 4 clock cycles; the explanation of the examples on p34 talks of a \"3-clock-cycle window\". Both readings lead to the same safe rule: the protected write is the single instruction directly after <code>MOV TA,#55H</code>.", "Mô tả register TA ghi cửa sổ mở trong 4 chu kỳ clock; phần giải thích ví dụ ở p34 lại nói \"3-clock-cycle window\". Cả hai cách hiểu đều dẫn tới cùng một quy tắc an toàn: lệnh ghi được bảo vệ là lệnh duy nhất ngay sau <code>MOV TA,#55H</code>.")),
        H("What the compiler must produce", "Compiler phải sinh ra gì"),
        CODE("text", L("Good and bad compiler output for one C line", "Mã compiler sinh ra tốt và xấu cho một dòng C"), "C:     TA = 0xAA; TA = 0x55; CHPCON |= 0x80;\n\ngood:  mov  _TA,#0xAA          ; 3 clocks\n       mov  _TA,#0x55          ; 3 clocks\n       orl  _CHPCON,#0x80      ; 4 clocks, inside the window\n\nbad:   mov  _TA,#0xAA\n       mov  _TA,#0x55\n       mov  a,_CHPCON          ; read first ...\n       orl  a,#0x80\n       mov  _CHPCON,a          ; ... write comes too late: discarded"),
        P("Which form SDCC produces depends on the expression and version. That is why every TA sequence in the course is checked in the <code>.lst</code> file once, and then kept in one function or macro that is not edited casually.",
          "SDCC sinh ra dạng nào phụ thuộc biểu thức và phiên bản. Vì vậy mọi trình tự TA trong khóa học đều được kiểm tra một lần trong file <code>.lst</code>, rồi giữ trong một hàm hoặc macro không được sửa tùy tiện."),
        H("Interrupts", "Interrupt"),
        P("An interrupt between the TA writes inserts a whole ISR into the window, which then closes. The TRM recommends <code>CLR EA</code> before and restoring EA after (p33). Part II programs enable no interrupts, but the course accessor already does it, so it stays correct from Ch 12 on.",
          "Một interrupt chen giữa các lệnh ghi TA sẽ chèn cả một ISR vào cửa sổ, và cửa sổ đóng mất. TRM khuyên <code>CLR EA</code> trước và khôi phục EA sau (p33). Chương trình Part II không bật interrupt nào, nhưng hàm truy cập của khóa học đã làm sẵn, để vẫn đúng từ Ch 12 trở đi.")
      ],
      fw: [
        CODE("c", "C · SDCC", L(
          "__sfr __at (0x9F) CHPCON;         /* all pages, TA, TRM p181 */\n\nvoid sw_reset_ok(void)\n{\n    TA = 0xAA; TA = 0x55; CHPCON |= 0x80;      /* check .lst: one ORL */\n}\n\nvoid sw_reset_broken(void)\n{\n    TA = 0xAA; TA = 0x55;\n    __asm nop __endasm;                          /* 1 clock too many */\n    CHPCON |= 0x80;\n}",
          "__sfr __at (0x9F) CHPCON;         /* mọi page, TA, TRM p181 */\n\nvoid sw_reset_ok(void)\n{\n    TA = 0xAA; TA = 0x55; CHPCON |= 0x80;      /* kiểm tra .lst: một lệnh ORL */\n}\n\nvoid sw_reset_broken(void)\n{\n    TA = 0xAA; TA = 0x55;\n    __asm nop __endasm;                          /* thừa 1 clock */\n    CHPCON |= 0x80;\n}")),
        CODE("pseudo", "Pseudo-code", L(
          "ENTRY main\n  marker: 3 short pulses              // \"I have just started\"\n  WAIT 500 ms\n  IF test == OK     THEN sw_reset_ok()       // expect: 3 pulses again\n  IF test == BROKEN THEN sw_reset_broken()   // expect: program continues\n  marker: one long pulse              // \"the reset did not happen\"\n  LOOP forever\nEND",
          "ENTRY main\n  marker: 3 xung ngắn                  // \"tôi vừa khởi động\"\n  WAIT 500 ms\n  IF test == OK     THEN sw_reset_ok()       // mong đợi: lại 3 xung\n  IF test == BROKEN THEN sw_reset_broken()   // mong đợi: chương trình chạy tiếp\n  marker: một xung dài                 // \"reset đã không xảy ra\"\n  LOOP mãi mãi\nEND"))
      ],
      elec: [],
      meas: [
        TASK({
          title: L("Correct and broken sequences", "Trình tự đúng và hỏng"), tools: ["la"],
          setup: L("CH0 on P0.0, 24 MS/s, capture 5 s.", "CH0 trên P0.0, 24 MS/s, capture 5 s."),
          steps: [
            L("Open the <code>.lst</code> file and write down the instructions and clocks between the first TA write and the CHPCON write, for both functions.", "Mở file <code>.lst</code> và ghi lại các lệnh và số clock giữa lệnh ghi TA đầu tiên và lệnh ghi CHPCON, cho cả hai hàm."),
            L("Program the OK version and capture.", "Nạp phiên bản OK và capture."),
            L("Program the BROKEN version and capture.", "Nạp phiên bản BROKEN và capture.")
          ],
          expect: L("OK: a burst of 3 pulses every ~500 ms (the chip keeps resetting itself). BROKEN: 3 pulses once, then the long pulse: the write was discarded with no error.", "OK: một chùm 3 xung mỗi ~500 ms (chip liên tục tự reset). BROKEN: 3 xung một lần, rồi xung dài: lệnh ghi bị bỏ mà không báo lỗi."),
          record: L("Listing clocks for both versions; the two captures.", "Số clock trong listing của cả hai phiên bản; hai lần capture.")
        })
      ],
      fail: [
        UL([
          L("<strong>A harmless-looking edit.</strong> Turning <code>CHPCON |= 0x80</code> into <code>CHPCON = CHPCON | bit</code> with a variable can change the generated code into read-then-write. Re-check the listing after any edit.", "<strong>Một chỉnh sửa trông vô hại.</strong> Đổi <code>CHPCON |= 0x80</code> thành <code>CHPCON = CHPCON | bit</code> với một biến có thể khiến mã sinh ra thành đọc-rồi-ghi. Kiểm tra lại listing sau mọi chỉnh sửa."),
          L("<strong>Debug code inside the sequence.</strong> A marker toggle between TA and the write breaks it.", "<strong>Code debug chen vào trình tự.</strong> Một lệnh đảo chân đánh dấu giữa TA và lệnh ghi sẽ làm hỏng nó.")
        ])
      ],
      ts: [
        [L("Protected register never changes", "Register được bảo vệ không bao giờ thay đổi"), L("<code>.lst</code>: instructions after <code>mov _TA,#0x55</code>", "<code>.lst</code>: các lệnh sau <code>mov _TA,#0x55</code>"), L("Write outside the window", "Lệnh ghi nằm ngoài cửa sổ")],
        [L("Works in one build, fails in another", "Build này chạy, build khác lỗi"), L("Compiler version/options; optimisation", "Phiên bản/tùy chọn compiler; tối ưu hóa"), L("Generated code changed", "Mã sinh ra đã thay đổi")]
      ],
      refl: [
        L("Why is a protection that fails silently still a good design?", "Vì sao một cơ chế bảo vệ thất bại mà không báo vẫn là thiết kế tốt?"),
        L("How would you prove, without a debugger, that a protected write succeeded?", "Làm sao chứng minh, không cần debugger, rằng một lệnh ghi được bảo vệ đã thành công?")
      ],
      exer: [
        { lvl: "b", v: L("For each of the four TRM examples, count the clocks and state the result.", "Với mỗi ví dụ trong bốn ví dụ của TRM, đếm số clock và nêu kết quả.") },
        { lvl: "c", v: L("Write the sequence in inline assembly and compare its listing with the C version.", "Viết trình tự bằng inline assembly và so listing với phiên bản C.") },
        { lvl: "x", v: L("Find the exact limit: insert 0, 1, 2 NOPs between <code>MOV TA,#AAH</code> and <code>MOV TA,#55H</code> and report which still reset the chip.", "Tìm giới hạn chính xác: chèn 0, 1, 2 NOP giữa <code>MOV TA,#AAH</code> và <code>MOV TA,#55H</code> và báo trường hợp nào vẫn reset chip.") }
      ]
    },

    /* ================================================================ 07.3 */
    {
      id: "l07-3", num: "07.3", h: 2.5,
      title: L("Safe accessors for paged and protected registers", "Hàm truy cập an toàn cho register có page và có bảo vệ"),
      kw: ["accessor", "TA_WRITE", "critical section", "EA", "SFRS save/restore", "read-back verification", "macro", "inline function", "hardware abstraction"],
      tools: ["la"], hw: ["mcu", "c6"], ext: ["la"], per: ["sfr", "intc"], pins: ["P0.0", "P0.1", "P0.3"],
      overview: [
        P("The last two lessons showed two silent failures: wrong page, missed window. This lesson packs the correct sequences into a few small accessors with one job each, verifies each by reading back where possible, and fixes the rule that no other code in the course writes SFRS, TA or a protected register directly.",
          "Hai lesson trước cho thấy hai lỗi không báo: sai page, lỡ cửa sổ. Lesson này đóng gói các trình tự đúng vào vài hàm truy cập nhỏ, mỗi hàm một việc, kiểm chứng từng hàm bằng cách đọc lại khi có thể, và chốt quy tắc: không có code nào khác trong khóa học được ghi trực tiếp SFRS, TA hay register được bảo vệ.")
      ],
      objectives: [
        L("Write TA and page accessors that are safe with interrupts.", "Viết hàm truy cập TA và page an toàn khi có interrupt."),
        L("Verify a protected write by reading back.", "Kiểm chứng lệnh ghi được bảo vệ bằng cách đọc lại."),
        L("Decide when read-back verification is impossible and what to do instead.", "Quyết định khi nào không thể đọc lại để kiểm chứng và thay bằng gì."),
        L("Build a small self-test that runs at boot.", "Viết một self-test nhỏ chạy lúc khởi động.")
      ],
      prereq: { req: ["l07-2"], note: [] },
      scope: [
        { d: "TRM", s: "Timed Access Protection", p: "33", what: L("<code>CLR EA</code> / restore EA around the sequence.", "<code>CLR EA</code> / khôi phục EA quanh trình tự.") },
        { d: "TRM", s: "IE register (EA = IE.7)", p: "39", what: L("IE at A8H, bit-addressable; EA is bit 7.", "IE ở A8H, bit-addressable; EA là bit 7.") },
        { d: "TRM", s: "CKSWT note", p: "169", what: L("OSC[1:0] is write-only: read-back may not match.", "OSC[1:0] chỉ ghi: đọc lại có thể không khớp.") }
      ],
      hwNote: [P("Trace port and marker from Ch 05.", "Cổng trace và chân đánh dấu từ Ch 05.")],
      extNote: [],
      theory: [
        H("Three accessors", "Ba hàm truy cập"),
        TBL([L("Accessor", "Hàm truy cập"), L("Does", "Làm gì"), L("Verify by", "Kiểm chứng bằng")], [
          ["ta_or(reg, mask) / ta_and(reg, mask)", L("one protected bit change", "thay đổi một bit được bảo vệ"), L("read back the bit, if it is readable", "đọc lại bit, nếu đọc được")],
          ["page1_write(reg, v) / page1_read(reg)", L("one access on page 1, back to page 0", "một lần truy cập ở page 1, quay về page 0"), L("read back on page 1", "đọc lại ở page 1")],
          ["critical_begin() / critical_end()", L("save EA, clear EA; restore EA", "lưu EA, xóa EA; khôi phục EA"), L("EA restored (trace IE)", "EA được khôi phục (trace IE)")]
        ]),
        P("SDCC cannot pass an SFR address as a variable and still produce a direct-address instruction, so each protected register gets its own accessor (or a macro that expands with a constant name). This is a 8051 constraint, not a style choice.",
          "SDCC không thể nhận địa chỉ SFR là biến mà vẫn sinh ra lệnh direct-address, nên mỗi register được bảo vệ có hàm truy cập riêng (hoặc một macro mở rộng với tên hằng). Đây là ràng buộc của 8051, không phải lựa chọn phong cách."),
        H("When read-back is not possible", "Khi không thể đọc lại"),
        UL([
          L("<strong>Write-only fields</strong> (OSC in CKSWT): verify the effect instead, for example the CLO frequency or the status flags.", "<strong>Trường chỉ ghi</strong> (OSC trong CKSWT): kiểm chứng tác dụng thay vào đó, ví dụ tần số CLO hoặc các cờ trạng thái."),
          L("<strong>Self-clearing bits</strong> (SWRST, IAPGO): verify the consequence: the reset flag (Ch 08), the IAP result.", "<strong>Bit tự xóa</strong> (SWRST, IAPGO): kiểm chứng hệ quả: cờ reset (Ch 08), kết quả IAP.")
        ])
      ],
      fw: [
        CODE("c", "C · SDCC", L(
          "/* ms51_access.h: the only place that writes TA or SFRS */\n__sbit __at (0xAF) EA;                     /* IE.7 */\n\n#define CRITICAL_BEGIN()  { __bit ea_ = EA; EA = 0;\n#define CRITICAL_END()    EA = ea_; }\n\n/* one macro per protected register keeps direct addressing */\n#define TA_OR(reg, m)   do { CRITICAL_BEGIN() TA = 0xAA; TA = 0x55; reg |= (m); CRITICAL_END() } while (0)\n#define TA_AND(reg, m)  do { CRITICAL_BEGIN() TA = 0xAA; TA = 0x55; reg &= (m); CRITICAL_END() } while (0)\n#define TA_SET(reg, v)  do { CRITICAL_BEGIN() TA = 0xAA; TA = 0x55; reg  = (v); CRITICAL_END() } while (0)\n\n#define PAGE1_WRITE(reg, v)  do { CRITICAL_BEGIN() TA_SET(SFRS, 1); reg = (v); TA_SET(SFRS, 0); CRITICAL_END() } while (0)",
          "/* ms51_access.h: nơi duy nhất ghi TA hoặc SFRS */\n__sbit __at (0xAF) EA;                     /* IE.7 */\n\n#define CRITICAL_BEGIN()  { __bit ea_ = EA; EA = 0;\n#define CRITICAL_END()    EA = ea_; }\n\n/* mỗi register được bảo vệ một macro để giữ direct addressing */\n#define TA_OR(reg, m)   do { CRITICAL_BEGIN() TA = 0xAA; TA = 0x55; reg |= (m); CRITICAL_END() } while (0)\n#define TA_AND(reg, m)  do { CRITICAL_BEGIN() TA = 0xAA; TA = 0x55; reg &= (m); CRITICAL_END() } while (0)\n#define TA_SET(reg, v)  do { CRITICAL_BEGIN() TA = 0xAA; TA = 0x55; reg  = (v); CRITICAL_END() } while (0)\n\n#define PAGE1_WRITE(reg, v)  do { CRITICAL_BEGIN() TA_SET(SFRS, 1); reg = (v); TA_SET(SFRS, 0); CRITICAL_END() } while (0)")),
        P("<code>m</code> and <code>v</code> must be constants so that the compiler emits a single <code>ORL/ANL/MOV direct,#data</code>. The nested <code>CRITICAL_BEGIN</code> in <code>PAGE1_WRITE</code> is intentional and harmless: the inner block saves EA = 0 and restores 0. <code>PAGE1_WRITE</code> always returns to page 0, so it must not be used inside code that runs on page 1.",
          "<code>m</code> và <code>v</code> phải là hằng số để compiler sinh ra một lệnh <code>ORL/ANL/MOV direct,#data</code> duy nhất. <code>CRITICAL_BEGIN</code> lồng nhau trong <code>PAGE1_WRITE</code> là có chủ đích và vô hại: khối bên trong lưu EA = 0 và khôi phục 0. <code>PAGE1_WRITE</code> luôn quay về page 0, nên không được dùng bên trong code đang chạy ở page 1."),
        CODE("pseudo", "Pseudo-code", L(
          "PROCEDURE boot_selftest()\n  CHECK SFRS == 0                               // we start on page 0\n  PAGE1_WRITE(P1SR, x); CHECK page1_read(P1SR) == x; restore\n  TA_OR(CKEN, HIRCEN); CHECK CKEN.HIRCEN == 1   // already 1: harmless\n  CHECK EA unchanged\n  trace result byte (bit per check)\nEND",
          "PROCEDURE boot_selftest()\n  CHECK SFRS == 0                               // bắt đầu ở page 0\n  PAGE1_WRITE(P1SR, x); CHECK page1_read(P1SR) == x; khôi phục\n  TA_OR(CKEN, HIRCEN); CHECK CKEN.HIRCEN == 1   // vốn đã là 1: vô hại\n  CHECK EA không đổi\n  trace byte kết quả (mỗi bit một phép kiểm tra)\nEND"))
      ],
      elec: [],
      meas: [
        TASK({
          title: L("Self-test and listing review", "Self-test và xem lại listing"), tools: ["la"],
          setup: L("<code>boot_selftest()</code> at the start of <code>main()</code>; trace port connected.", "<code>boot_selftest()</code> ở đầu <code>main()</code>; đã nối cổng trace."),
          steps: [
            L("In the <code>.lst</code> file, check every expansion of the TA macros: the protected write directly follows <code>mov _TA,#0x55</code>.", "Trong file <code>.lst</code>, kiểm tra mọi chỗ mở rộng macro TA: lệnh ghi được bảo vệ đứng ngay sau <code>mov _TA,#0x55</code>."),
            L("Program; read the self-test byte.", "Nạp; đọc byte self-test."),
            L("Break one macro on purpose (variable mask) and repeat.", "Cố ý làm hỏng một macro (mask là biến) rồi lặp lại.")
          ],
          expect: L("All checks pass with constant masks. With a variable mask the listing shows a read-then-write and the corresponding check fails.", "Mọi phép kiểm tra đạt khi mask là hằng. Khi mask là biến, listing cho thấy đọc-rồi-ghi và phép kiểm tra tương ứng thất bại."),
          record: L("Self-test byte for both builds; the listing lines.", "Byte self-test của cả hai bản build; các dòng listing.")
        })
      ],
      fail: [
        UL([
          L("<strong>Accessor bypassed.</strong> One direct <code>SFRS = 1</code> elsewhere breaks the page invariant for the whole program. Search for SFRS and TA in the code base before every release.", "<strong>Bỏ qua hàm truy cập.</strong> Một lệnh <code>SFRS = 1</code> trực tiếp ở nơi khác phá vỡ quy ước page cho cả chương trình. Tìm SFRS và TA trong toàn bộ code trước mỗi lần phát hành."),
          L("<strong>EA restored to 1 when it was 0.</strong> Enables interrupts the program had not set up yet. Save and restore, never force.", "<strong>Khôi phục EA thành 1 trong khi trước đó là 0.</strong> Bật interrupt mà chương trình chưa thiết lập. Lưu và khôi phục, đừng ép giá trị.")
        ])
      ],
      ts: [
        [L("Self-test fails only in some builds", "Self-test chỉ lỗi ở một số bản build"), L("Listing of the failing macro", "Listing của macro bị lỗi"), L("Non-constant argument", "Đối số không phải hằng")],
        [L("Interrupts stop working after a protected write (Ch 12+)", "Interrupt ngừng hoạt động sau một lệnh ghi được bảo vệ (Ch 12+)"), L("EA after the accessor", "EA sau hàm truy cập"), L("EA not restored", "EA không được khôi phục")]
      ],
      refl: [
        L("Which checks in <code>boot_selftest()</code> would you keep in a product, and which are only for learning?", "Phép kiểm tra nào trong <code>boot_selftest()</code> bạn sẽ giữ trong sản phẩm, và cái nào chỉ để học?"),
        L("Why is \"one place writes TA\" easier to review than \"everyone writes TA correctly\"?", "Vì sao \"chỉ một nơi ghi TA\" dễ review hơn \"ai cũng ghi TA đúng\"?")
      ],
      exer: [
        { lvl: "b", v: L("Rewrite <code>to_lirc()</code> and <code>to_hirc()</code> from 06.2 with the new macros.", "Viết lại <code>to_lirc()</code> và <code>to_hirc()</code> từ 06.2 bằng các macro mới.") },
        { lvl: "c", v: L("Add a build-time check (a script on the <code>.lst</code> file, pseudo-code first) that fails if any instruction other than the protected write follows <code>mov _TA,#0x55</code>.", "Thêm một kiểm tra lúc build (script trên file <code>.lst</code>, pseudo-code trước) báo lỗi nếu có lệnh nào khác ngoài lệnh ghi được bảo vệ đứng sau <code>mov _TA,#0x55</code>.") }
      ]
    }
  ]);
})(window.LK);
