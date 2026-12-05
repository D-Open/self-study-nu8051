# Tổng hợp mâu thuẫn trong tài liệu nguồn

File này gom mọi điểm mâu thuẫn tìm thấy trong lúc soạn lesson, để chủ KIT review ở một chỗ.
File được cập nhật sau mỗi Part.

**Nguồn**
- **MAN**: `KIT_VDKv1.0/MS51FB9AE_Hardware_Manifest.md`, ưu tiên 1.
- **DS**: Datasheet MS51FB9AE Rev 1.03.
- **TRM**: Technical Reference Manual MS51 Rev 1.05.
- **SCH**: `schematic.png`, chỉ để kiểm chứng.

Thứ tự ưu tiên: MAN > DS/TRM > SCH.

Số trang lấy theo footer in trên trang (`Page N of …`), không theo số trang của trình xem PDF.

**Cột "Khóa học theo"** ghi lựa chọn đang dùng trong lesson.

**Cột "Kiểm chứng"** ghi lesson hoặc phép đo sẽ chốt câu trả lời trên phần cứng. Nếu không có phép đo nào chốt được, cột này ghi "—".

**Trạng thái**
- **chọn**: đã chọn theo nguồn đa số hoặc nguồn ưu tiên cao hơn, không cần đo.
- **đo**: sẽ được chốt bằng phép đo trong lesson.
- **mở**: cần chủ KIT xác nhận.

---

## Part I (Ch 01–04)

| ID | Mâu thuẫn | Vị trí | Khóa học theo | Kiểm chứng | Trạng thái |
|---|---|---|---|---|---|
| M01 | Dòng P0.5 ghi "ADC_CH4: ADC input channel 5". Cột symbol ghi ADC_CH4. | DS §4.2 p16 | ADC_CH4 (theo symbol, đối chiếu chương ADC của TRM) | — | chọn |
| M02 | Mô tả register ghi "P1M1 B3H, Page 1" và "P3M1 C2H, Page 1". SFR map và bảng SFR definitions đặt P1M1 ở B3H page 0 và P3M1 ở ACH page 0. | TRM p208, so với p39 và p42 | B3H / ACH page 0 | 03.5: LED3 nhấp nháy khi ghi B3H ở page 0 | đo |
| M03 | Bản đồ bit CONFIG2 ghi bit [6:4] là `CBOV[2:0]`, phần mô tả ghi `[5:4] CBOV[1:0]` với bốn giá trị. | TRM p27 | `[5:4]`, bốn giá trị | — | chọn |
| M04 | Manifest ghi P1.6 nối Header C4. SCH vẽ C4 thuộc miền CH551. | MAN, so với SCH (gap g7) | MAN, đánh dấu ⚠ | Chủ KIT kiểm tra trên board | mở |
| M05 | Bố cục DS có thể đọc thành WKT "16-bit". TRM ghi WKT 8-bit auto-reload. | DS §2 p9, so với TRM §6.7.1 p262 (gap g10) | TRM | Ch 24 | đo |

## Part II (Ch 05–08)

| ID | Mâu thuẫn | Vị trí | Khóa học theo | Kiểm chứng | Trạng thái |
|---|---|---|---|---|---|
| M06 | Văn bản ghi XRAM "occupies the address space from 00H through FFH". Figure 6.1-5 vẽ 0000H–03FFH. 1 KB cần dải như hình. | TRM p31 | 0000H–03FFH | 05.2 (biến `__xdata` ở trên 00FFH) | đo |
| M07 | Bit chọn DPTR ghi "DPS (AUXR0.0)", trong khi register thực là AUXR1 ở A2H. | TRM p35, so với p38 | AUXR1 | — | chọn |
| M08 | Phần reset system gọi các cờ là RSTPINF (AUXR0.6), HardF (AUXR0.5), SWRF (AUXR0.7). Register thực là AUXR1 (A2H). | TRM p175–178, so với p179 và p181 | AUXR1 | 08.1 (boot report) | đo |
| M09 | Văn bản ghi "set OSC[1:0] as [1,1] to select the HIRC". Mô tả CKSWT ghi 00 = HIRC, 11 = reserved. | TRM p166, so với p169 | 00, không bao giờ ghi 11 | 06.2 | chọn |
| M10 | Mô tả register TA ghi cửa sổ mở 4 clock. Phần giải thích ví dụ nói "3-clock-cycle window". | TRM p33, so với p34 | Lệnh ghi được bảo vệ phải là lệnh ngay sau `MOV TA,#55H` (đúng với cả hai cách hiểu) | 07.2 | chọn |
| M11 | TRM ghi SFRS "TA protected" và code mẫu dùng TA. Sample code của Nuvoton (không phải nguồn của khóa học) ghi SFRS không dùng TA. | TRM p32 | Luôn dùng TA cho SFRS | 07.1 Task 2 | đo |
| M12 | Figure 6.1-4 có tiêu đề "CONFIG2 Power-On Reset Reloading". Ghi chú BODCON0 ghi các bit được nạp "after all resets". | TRM p27, so với p82 | Ghi nhận cả hai, đo | 08.3 Task 1 | đo |
| M13 | Bảng CONFIG0 lặp lại ở phần reset thiếu bit RPD. | TRM p183, so với p25 | p25 | — | chọn |
| M14 | TRM bảo nạp lại trim 24 MHz "from after UID" nhưng không cho địa chỉ. BSP dùng UID-read 38H/39H (gap g21). Đây là thiếu thông tin, không phải mâu thuẫn trực tiếp. | TRM p168 | Giả thuyết 38H/39H, chấp nhận khi CLO đo được 24 MHz ± 2% | 06.3 | mở |
| M40 | **Số clock của lệnh nhảy có điều kiện.** Table 6.13-2 cho mỗi lệnh JZ/JNZ/DJNZ/CJNE/JB… một số clock duy nhất, không nói số clock có giống nhau khi nhảy và khi không nhảy. Bảng cũng không nói gì về wait state của flash ở 24 MHz. Đây là thiếu thông tin, không phải mâu thuẫn trực tiếp (thêm khi soạn lesson 05.4, nên số thứ tự nằm sau Part IV). | TRM Table 6.13-2 p355–357 | Cùng số clock ở cả hai nhánh, không có wait state | 05.4 Bài đo 1 C/D ở 16 MHz; lặp lại ở 24 MHz trong bài tập 06.3 | đo |

## Part III (Ch 09–11)

| ID | Mâu thuẫn | Vị trí | Khóa học theo | Kiểm chứng | Trạng thái |
|---|---|---|---|---|---|
| M15 | **Địa chỉ PxS không thống nhất.** SFR map (p39) và bảng SFR (p42): P0S = B1H, P1S = B3H, P3S = ACH (page 1). Mô tả register ở §6.1 (p94): P0S = 99H, P1S = 9BH. Mô tả ở §6.4 (p212): P0S = B1H, P1S = 83H. | TRM p39, p42, p94, p212 | B1H / B3H / ACH page 1 (hai bảng tổng hợp khớp nhau, và 99H/9BH/83H ở page 1 không có trong map) | 10.1: bật Schmitt trên P0.4, đo ngưỡng thay đổi | đo |
| M16 | **Địa chỉ PxSR không thống nhất.** SFR map, bảng SFR và mô tả §6.1 (p95): P0SR = B2H, P1SR = B4H, P3SR = ADH (page 1). Mô tả §6.4 (p214): P0SR = 82H, P1SR = 84H. | TRM p39, p42, p95, p214 | B2H / B4H / ADH page 1 | 11.3: bật high slew rate, đo cạnh. Chênh lệch theo DS chỉ khoảng 1 ns, gần giới hạn của oscilloscope, nên phép đo có thể không chốt được | đo |
| M17 | Mô tả PxM1 ở §6.1 (p93) ghi "P3M1 ACH, Page 1". SFR map đặt P3M1 ở ACH **page 0**; ACH page 1 là P3S. Mô tả PxM2 ở §6.4 (p209) ghi P0M2/P1M2/P3M2 là "B2H/B4H/C3H, Page 1". Cùng loại lỗi với M02 (p208). | TRM p93, p209, so với p39 và p42 | P0M1 B1H, P0M2 B2H, P1M1 B3H, P1M2 B4H, P3M1 ACH, P3M2 ADH, tất cả page 0. Code mẫu IAP ở p198 cũng mã hóa "MOV P0M1,#0" là `75h, 0B1h` | 09.1 (mode đổi được khi ghi ở page 0) | đo |
| M18 | **Pull-up/pull-down nội.** Danh sách tính năng ghi "I/O pin internal pull-up or pull-down resistor enabled in input mode". Không có register nào trong SFR map hay §6.4 bật chúng, trừ P20UP (P2S.7) cho P2.0. | DS p10, TRM p11, so với TRM §6.4.2 p203–214 và p39 | Coi như không có pull-up/pull-down nội ở input-only mode. Chỉ có very weak pull-up của quasi mode. Đã sửa ma trận năng lực Ch 10 (trước ghi "full"). | 10.2: chân input-only để hở bị trôi; quasi giữ mức HIGH | đo |
| M19 | Ký hiệu ngưỡng input khó đọc: V<sub>IL</sub> và V<sub>IH</sub> không ghi loại input, chỉ V<sub>IL1</sub> (TTL) và V<sub>IH1</sub> (Schmitt) có ghi. Cách đọc hợp lý: V<sub>IL</sub> = Schmitt, V<sub>IH</sub> = TTL. V<sub>IL</sub> min ghi 0, V<sub>IL1</sub> min ghi V<sub>SS</sub> − 0.3. | DS Table 8.2-5 p37 | Cách đọc trên, kèm khoảng giá trị | 10.1: đo ngưỡng thật ở cả hai loại | đo |
| M20 | **Dòng source khi đặc tính hóa vượt absolute maximum.** Push-pull source ghi −18 … −20 mA (VDD = 5.5 V, V<sub>IN</sub> = 2.4 V). Absolute maximum cho phép tối đa 10 mA source mỗi chân. | DS Table 8.2-6 p38, so với Table 8.7-2 p52 | Absolute maximum là giới hạn thiết kế; số đặc tính hóa chỉ mô tả khả năng của chân | — | chọn |
| M21 | Điều kiện test của bảng AC ghi "V<sub>DD</sub> >= 5.5 V", trong khi VDD tối đa là 5.5 V. Có lẽ ý là "= 5.5 V". VDD của KIT (4.7–5.0 V) nằm giữa hàng 3.3 V và hàng 5.5 V. | DS Table 8.3-5 p44 | Dùng hàng 3.3 V làm trường hợp xấu nhất, hàng 5.5 V làm trường hợp tốt nhất | 11.3 | chọn |
| M22 | High slew rate mode chậm hơn normal mode ở một hàng: fall time 30 pF / 2.4 V là 9.5 / 13.8 ns (high) so với 8.5 / 12.5 ns (normal). | DS Table 8.3-5 p44 | Ghi nhận; không ảnh hưởng ở VDD 5 V | — | chọn |
| M23 | Công thức f<sub>max</sub> = 2 / (3·(t<sub>f</sub> + t<sub>r</sub>)) cho khoảng 60 MHz (30 pF, 5.5 V, normal mode), nhưng bảng ghi f<sub>max</sub> = 24 MHz. Có lẽ 24 MHz là giới hạn khác (FSYS), không phải kết quả của công thức. | DS Table 8.3-5 note 3, p44 | 24 MHz | — | chọn |
| M24 | Đơn vị trong bảng điện áp absolute maximum bị lệch hàng: VDD − VSS (−0.3 … 6.5) được ghi "mV", các hàng chênh lệch 50 được ghi "V". | DS Table 8.7-1 p52 | VDD − VSS: −0.3 … 6.5 V; chênh lệch: 50 mV; V<sub>IN</sub>: V<sub>SS</sub> − 0.3 … 5.5 V | — | chọn |
| M25 | Mặc định sau reset mọi chân là input-only. §6.4 cảnh báo chân input-only để hở gây dòng rò. Phần power management lại khuyên để chân hở ở quasi mode. Đây không hẳn là mâu thuẫn, nhưng mặc định của chip không phải là trạng thái được khuyến nghị cho chân để hở. | TRM p201–203, so với p173 | `pin_init()` đặt chân sạch không dùng về quasi, latch = 1 | 09.5 | chọn |
| M26 | Note 3 của bảng current characteristics ghi "I<sub>INJ(PIN)</sub> must never be exceeded", nhưng bảng không có hàng I<sub>INJ</sub> nào, tức là không cho giá trị giới hạn. | DS Table 8.7-2 note 3, p52 | Coi mọi dòng injection là bị cấm: input luôn nằm trong V<sub>SS</sub> − 0.3 … 5.5 V. Tín hiệu ngoài đi qua điện trở nối tiếp. | — | mở |

## Part IV (Ch 12–16)

| ID | Mâu thuẫn | Vị trí | Khóa học theo | Kiểm chứng | Trạng thái |
|---|---|---|---|---|---|
| M27 | **Vị trí bit T0OE/T1OE.** Văn bản Timer0/1 và trang register CKCON đặt T1OE ở CKCON.5 và T0OE ở CKCON.2. Trang register P2S đặt chúng ở P2S.3 và P2S.2. Bảng tóm tắt SFR ghi CKCON.5 và CKCON.2 là reserved. Trang CKCON còn có bit FASTWK (bit 7) mà bảng tóm tắt không có. | TRM p231, p239 (CKCON); p213 (P2S); bảng SFR bit description | P2S.2/P2S.3 | 14.3: bật lần lượt từng bit, xem P0.5 có sóng vuông không, và đọc lại CKCON | đo |
| M28 | Văn bản nói hệ thống interrupt có "30 interrupt sources", nhưng bảng vector chỉ có 18 nguồn (0003H … 008BH) cộng reset. | TRM §6.2.4 p184, so với Table 6.2-1 p184 | 18 vector theo bảng | — | chọn |
| M29 | **Tên register enable/priority không thống nhất.** Văn bản dùng "EIE0" (ví dụ ECAP (EIE0.2), EWDT (EIE0.4)) và tiêu đề bảng priority ghi "IP / EIP / EIP2". Trang register gọi chúng là EIE, EIE1, EIP, EIP1. | TRM p185, p241, p259 (EIE0); Table 6.2-2 p185 (EIP2) | EIE, EIE1, EIP, EIP1 theo trang register | — | chọn |
| M30 | **Lỗi biên tập ở register priority.** Phần mô tả bit IPH gọi bit là PADC và PBOD, hộp register ghi PADCH và PBODH. Phần mô tả EIP bỏ qua bit 1 (PPI). Một dòng của Table 6.2-3 (thứ tự ưu tiên tự nhiên) thiếu tên SPI và vector 004BH. | TRM p186 (Table 6.2-3), p220–221 (IPH, EIP) | Theo hộp register và bảng vector | — | chọn |
| M31 | **Cờ PIF ở level mode.** Văn bản ghi cờ "follows the inverse of the input signal's logic level", không nhắc tới cực tính. Điều này đúng với kênh mức thấp (PINEN). Với kênh mức cao (PIPEN), cờ đảo sẽ bằng 1 khi chân ở mức thấp, ngược với yêu cầu. | TRM PIF p230 | Cờ đi theo mức tích cực của kênh | 13.2: quan sát cờ với PINEN và với PIPEN khi EPI = 0 | đo |
| M32 | Hộp register TMOD ghi nhãn "RCTRIM1". Trang TL1 lặp lại hộp của TH0 thay vì TH1. | TRM p233 (TMOD), p237–238 (TL1/TH1) | Tên và địa chỉ theo SFR map Table 6.1-1 p39 (TMOD 89H, TL1 8BH, TH1 8DH) | — | chọn |
| M33 | **Vị trí và mô tả CAPCR.** Văn bản capture đặt CAPCR ở CAPCON2.3, trong khi trang register T2MOD đặt nó ở T2MOD.3, và CAPCON2.3 là reserved. Mô tả bit trong T2MOD còn nói bộ đếm được xóa sau khi "transferred in to RCMP2H and RCMP2L", trong khi capture lưu vào CnH:CnL. | TRM p241, so với T2MOD p244 | T2MOD.3; giá trị capture nằm trong CnH:CnL | 15.5: bật T2MOD.3, rồi bật CAPCON2.3, so sánh giá trị capture | đo |
| M34 | **Mã chọn chân input capture.** Bảng CAPCON3/4 ghi 0000 = P1.2/IC0, 0011 = P0.0/IC3, 0100 = P0.4/IC3, 0101 = P0.1/IC4. Sơ đồ khối Figure 6.5-5…7 đánh số lệch một mã cho năm chân đầu: 0001 = P1.2/IC0, 0100 = P0.0/IC3, 0101 = P0.4/IC3. | TRM p253–254 (CAPCON3/4), so với Figure 6.5-5…7 p240–242 | Theo bảng register | 15.3: chọn mã 0100, nối P0.5 → 1 kΩ → P0.4, xem capture đi theo P0.4 hay P0.0 | đo |
| M35 | **Địa chỉ register capture.** Hộp register CnH ghi E4H cho C0H (trùng với C0L). SFR map ghi C0H = E5H. Ngoài ra, CAPCON3 không ghi nhãn nhóm bit [3:0] (CAP0), và CAPCON1 không ghi nhãn hàng CAP0LS[1:0]. | TRM p249, p251–253, so với Table 6.1-1 p39 | C0L E4H, C0H E5H, C1L E6H, C1H E7H, C2L EDH, C2H EEH; CAP0 = CAPCON3[3:0] | 15.3 (gián tiếp: capture đọc đúng) | chọn |
| M36 | **Page của TL2.** Trang TL2 ghi "CCH, all pages", trang TH2 ghi "CDH, Page 0". SFR map đặt PWM4L/PWM5L ở CCH/CDH trên page 1. | TRM p246, so với Table 6.1-1 p39 | TL2 và TH2 đều chỉ ở page 0 | 15.1: ghi TL2 khi SFRS = 1 rồi đọc lại ở cả hai page | đo |
| M37 | Bảng T3PS liệt kê 000 … 100, 110, 111 và bỏ mất mã 101. Sơ đồ khối ghi prescaler 1/1 … 1/128 (tám mức). | TRM T3CON p254–255, Figure 6.5-8 p254 | 101 = 1/32 | 16.1: đo chu kỳ tràn ở T3PS = 101 | đo |
| M38 | Hộp register RH3 ghi nhãn "RL3". | TRM p256 | RH3 = C6H, page 0 (theo địa chỉ và phần mô tả) | — | chọn |
| M39 | **Nguồn baud UART.** Mục Timer0/1 (mode 2) ghi "only Timer1 can be the baud rate source for UART". Mục Timer3 ghi Timer3 cũng là nguồn baud cho cả hai UART. | TRM p232, so với p254 | Timer1 cho UART0; Timer3 được giữ làm system tick cho tới khi Ch 17 kiểm chứng | Ch 17: thử Timer3 làm nguồn baud (BRCK) | mở |
