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
