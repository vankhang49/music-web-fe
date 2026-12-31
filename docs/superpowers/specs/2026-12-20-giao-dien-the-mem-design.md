# Thiết kế: Bỏ `lvq`, dựng bộ component riêng theo hướng D "Thẻ mềm"

- Ngày: 2026-12-20
- Nhánh: `refactor/remove-lvq`
- Trạng thái: hướng D đã được duyệt qua mockup; tài liệu này chờ duyệt
- Mockup: `docs/design/thiet-ke-huong-D.pptx`, nguồn HTML `docs/design/mockups/build-d.js` (ảnh trong `docs/design/mockups/shots/d-*.png`)

## 1. Mục đích

Chủ dự án thấy các component của thư viện `lvq@2.1.5` xấu và không muốn phụ thuộc vào nó. Mục tiêu là gỡ hẳn `lvq`, thay bằng bộ component riêng của dự án, đồng thời đổi diện mạo toàn bộ web sang hướng D "Thẻ mềm" (đã duyệt sau khi loại bản giống Zing MP3 và hai hướng B, C bị đánh giá lỗi thời).

Ngôn ngữ thiết kế D (lấy tinh thần từ một mẫu thẻ hồ sơ chủ dự án gửi, không chép bố cục):

1. **Khung ảnh khoét góc**: khối thông tin cắn vào ảnh, có góc lõm bo tròn. Thành phần chữ ký.
2. **Một màu nhấn** trên nền kem + mực đen.
3. **Nhãn viên thuốc** (pill) cho thể loại, trạng thái, bộ lọc.
4. **Số liệu chữ to** (hạng, năm, lượt nghe).
5. **Kính mờ sáng** đè lên ảnh cho tên bài / nghệ sĩ.

## 2. Mục tiêu / Không làm / Thất bại nếu

**Mục tiêu**
- `package.json` không còn `lvq`; không file nào import `lvq`; build `npm run build` qua.
- Mọi trang người dùng và trang quản trị hiện có dùng bộ component mới, đúng ngôn ngữ D.
- Giữ nguyên hành vi: định tuyến, gọi API, phát nhạc, hàng chờ, yêu thích, bình luận, thông báo (SockJS/STOMP), đăng nhập, upload Firebase.
- 5 theme hiện có giữ tên `default`, `theme_1`…`theme_4` và khóa localStorage `appTheme`, thành 5 màu nhấn; thêm chế độ sáng/tối.
- Bộ Playwright E2E hiện có (`e2e/smoke.spec.js`) vẫn xanh sau mỗi bước.

**Không làm**
- Không đổi backend, không đổi hợp đồng API.
- Không thêm thư viện UI khác thay `lvq` (không MUI, Chakra, Ant…). Chỉ React + Tailwind + SCSS sẵn có.
- Không viết lại logic nghiệp vụ (context phát nhạc, redux, services) ngoài chỗ buộc phải sửa vì gỡ `lvq`.
- Không chuyển CRA sang Vite trong đợt này.

**Thất bại nếu** (dù chạy được)
- Trông vẫn như bản cũ hoặc như Zing MP3.
- Khung khoét lạm dụng khắp nơi (quy tắc: tối đa 1–2 khung mỗi trang; trang quản trị không dùng).
- Chữ tương phản kém trên nền kem / tối (mục tiêu WCAG AA cho chữ thân).
- Phát nhạc bị gián đoạn khi chuyển trang, hoặc mất các thiết lập trình phát đang được lưu hôm nay (`audioPlayerState`: `random`, `loop`, `volume`, `previousVolume`). Bài đang phát, hàng chờ và vị trí phát hiện không được lưu khi tải lại, và đợt này cũng không thêm.

## 3. Hiện trạng (tóm tắt khảo sát)

- CRA (react-scripts 5), React 18, react-router v6, Tailwind 3 với `preflight: false`, sass.
- `lvq` dùng trong ~48 file. Số lần import: Typography 35, Button 31, Flex 26, Group 25, Card 23, Container 22, Input 14, Grid 13, Table 12, Modal 11, Avatar 8, Form 7, Label 5, Pagination 4, useResponsive 3, Sidebar 3, RenderIf 3, Nav 3, useElementPosition 2, cn 2, ErrorMessage 2, AudioPlayer 2, Anchor 2, và 1 lần: useTheme, ThemeSwitcher, ThemeProvider, SettingThemesButton, Main, Layout, Header, Footer, AudioToolbar.
- `lvq` tự chèn CSS Tailwind biên dịch sẵn (breakpoint 480/640/768/1024/1280/1536) và font Roboto. Một số class Tailwind trong `src/pages` hiện chạy được **chỉ nhờ CSS này**, vì `tailwind.config.js` `content` không quét `src/pages`.
- `ThemeProvider` của `lvq` đặt class theme lên `<html>` và lưu `appTheme`; cấu hình ở `src/lib/lvq.config.js`, các khối theme trong `global.scss`.
- `AudioPlayer` của `lvq` lưu trạng thái ở localStorage `audioPlayerState`; dùng trong `components/Footer/PlayMusicFooter.jsx` và `layouts/LayoutHome.jsx`.
- Trang nghệ sĩ **đã có** (`/artists/:artistName`, `pages/Artist/Artist.jsx`). API trả: `artistName`, `avatar`, `biography`, `songs`, `albums`. **Không có** quê quán, năm hoạt động, lượt theo dõi, hạng BXH.
- `utils/axiosClient.js` đọc `localStorage.user.userId` trong interceptor, ném lỗi khi chưa đăng nhập (đã có từ trước, ngoài phạm vi nhưng E2E phải giả lập `user`).

## 4. Các hướng đã cân nhắc

| Hướng | Mô tả | Đánh đổi | Kết quả |
|---|---|---|---|
| Thay bằng thư viện UI khác (MUI/Chakra/shadcn) | Đổi `lvq` lấy thư viện có sẵn | Nhanh, nhưng lại phụ thuộc và khó ra chất D | Loại: chủ dự án muốn bộ riêng |
| Viết lại API giống `lvq` | Component riêng cùng tên/props với `lvq`, đổi import một lần | Ít sửa trang nhưng giữ nguyên cấu trúc xấu cũ, khó đạt diện mạo mới | Loại |
| **Bộ component D riêng + làm lại từng trang** | Dựng token + component mới, chuyển từng trang sang, gỡ `lvq` khi trang cuối xong | Tốn công hơn, nhưng đúng mục tiêu; làm được từng bước, luôn chạy được | **Chọn** |

Về diện mạo, bốn hướng đã được vẽ và so sánh: bản đầu (giống Zing, loại), B "Tạp chí" và C "Nhập vai theo ảnh bìa" (đánh giá lỗi thời, loại), **D "Thẻ mềm" (duyệt)**.

## 5. Thiết kế đã quyết

### 5.1 Token

Biến CSS trên `<html>`, Tailwind đọc qua `theme.extend.colors` (`rgb(var(--x) / <alpha-value>)` hoặc hex var).

| Token | Sáng | Tối |
|---|---|---|
| `--bg` nền trang | `#F4F1EC` | `#17161A` |
| `--card` thẻ | `#FFFFFF` | `#222025` |
| `--soft` nền phụ, nút phụ | `#EAE5DE` | `#2C2A31` |
| `--ink` chữ chính | `#1B1A1C` | `#F4F1EC` |
| `--muted` chữ phụ | `#6B655E` | `#9C96A0` |
| `--line` viền | `#E2DCD3` | `#312E36` |
| `--acc` màu nhấn | theo theme | theo theme |
| `--on-acc` chữ/biểu tượng trên nền nhấn | theo theme | theo theme |
| `--acc-text` chữ/biểu tượng màu nhấn trên nền thường | theo theme | theo theme |

Màu nhấn theo theme (giữ tên lớp cũ):

| Theme | Tên | `--acc` | `--on-acc` | `--acc-text` sáng | `--acc-text` tối |
|---|---|---|---|---|---|
| `default` | Hồng | `#FF2E93` | `#1B1A1C` | `#C70060` | `#FF4DA3` |
| `theme_1` | Xanh điện | `#3D5AFE` | `#FFFFFF` | `#2E4DFE` | `#778CFE` |
| `theme_2` | Cam | `#FF6A1A` | `#1B1A1C` | `#B33F00` | `#FF6A1A` |
| `theme_3` | Lục | `#14A86B` | `#1B1A1C` | `#0E744A` | `#14A86B` |
| `theme_4` | Tím | `#7B4DFF` | `#FFFFFF` | `#6A36FF` | `#9F7DFF` |

Độ tương phản đạt WCAG AA (kiểm tra trong `src/ui/__tests__/contrast.test.js`): `--muted` ≥4.5:1 trên `--bg`/`--soft`/`--card`; `--on-acc` ≥4.5:1 trên `--acc`; `--acc-text` ≥4.5:1 trên `--bg`/`--card`/`--soft` ở cả hai chế độ. `--acc` giữ đúng màu thương hiệu và chỉ dùng cho nền, thanh tiến trình, dấu chấm trang trí; chữ và biểu tượng trạng thái màu nhấn dùng `--acc-text`.

Chế độ sáng/tối là trục riêng: lớp `dark` trên `<html>`, lưu localStorage `appMode` (`light` | `dark`), mặc định theo `prefers-color-scheme`.

- Chữ: **Be Vietnam Pro** (300–900), thay Roboto. Số liệu to dùng weight 900, `letter-spacing:-.06em`, `line-height:.85`.
- Bo góc: thẻ 30px, khung lớn 36–44px, ảnh bìa nhỏ 14–22px, pill/nút tròn 999px.
- Màu trạng thái: tăng `#14A86B`, giảm `#E0574A`.

### 5.2 Bộ component (thay `lvq`)

Đặt ở `src/ui/` (thư mục đã nằm trong `content` của Tailwind). Mỗi component một file, xuất qua `src/ui/index.js`.

| Component mới | Thay cho `lvq` | Ghi chú |
|---|---|---|
| `Text` / `Heading` / `Num` | Typography, Label | `Num` cho số liệu chữ to |
| `Button`, `IconButton` | Button, Anchor | biến thể: `accent` (tròn/pill), `solid` (mực), `outline`, `soft`; `as={Link}` |
| `Pill` | — | `outline`, `solid`, `accent`, `soft`; cỡ `sm`/`md` |
| `Card` | Card | nền `--card`, bo 30 |
| `CutFrame` | — | khung khoét góc: props `src`, `corners={{tl,tr,bl,br}}` mỗi góc `{w,h,r,children}`; góc lõm bằng `radial-gradient` màu `--bg` (xem `NB()` trong `build-d.js`) |
| `Glass` | — | thẻ kính mờ, luôn sáng khi nằm trên ảnh |
| `Stack` / `Row` / `Grid` / `Container` | Flex, Group, Grid, Container | mỏng, chủ yếu để dễ đọc; được phép dùng class Tailwind trực tiếp thay |
| `Input`, `SearchInput`, `Field`, `FieldError` | Input, Form, ErrorMessage, Label | dùng với form hiện có |
| `Modal` | Modal | portal, đóng bằng Esc/nền, khóa cuộn, focus trap cơ bản |
| `Table`, `Pagination` | Table, Pagination | cho trang quản trị |
| `Avatar` | Avatar | |
| `Show` | RenderIf | `when` |
| `ProgressBar`, `Slider` | phần trong AudioPlayer/AudioToolbar | |
| `SongRow`, `MediaCard`, `MiniPlayer` | — | tổ hợp dùng chung nhiều trang |
| `AppShell` (rail dọc, vùng chính, cột phải), `MobileTabBar` | Layout, Header, Sidebar, Nav, Main, Footer | thay `LayoutHome`; dashboard có shell riêng gọn hơn |
| `ThemeProvider`, `useTheme`, `ThemePicker`, `ModeToggle` | ThemeProvider, useTheme, ThemeSwitcher, SettingThemesButton | |
| `useMediaQuery` / `useBreakpoint` | useResponsive | |
| `useElementRect` | useElementPosition | |
| `cn` (clsx + tailwind-merge, hoặc tự viết) | cn | |
| `AudioEngine` (thẻ `<audio>` + hook) | AudioPlayer, AudioToolbar | giữ khóa `audioPlayerState` để không mất trạng thái người dùng cũ |

### 5.3 Trang

**Nguyên tắc (chủ dự án chọn): giữ mọi khối nội dung hiện có, vẽ lại theo D.** Mockup chỉ minh họa phần đầu trang; các khối còn lại xếp tiếp bên dưới theo cùng ngôn ngữ.

- **Trang chủ**:
  - Banner trượt (react-slick) được thay bằng bài nổi bật trong `CutFrame` lớn: hạng ở góc trên trái, nút phát + lượt nghe ở góc dưới phải, tên bài trong `Glass`. Nếu banner hiện có nhiều mục, `CutFrame` có thể lật qua các mục đó (nút trước/sau); builder quyết có giữ react-slick hay tự viết.
  - Bên dưới giữ đủ các khối hiện có, theo thứ tự cũ: "Nghe gần đây", "Gợi ý dành cho bạn", "Có thể bạn muốn nghe", "Mới phát hành", "Nhạc hot gây bão". Dùng `MediaCard` / `SongRow` thay `SongCard` / `AlbumCard`.
  - Cột phải `MiniPlayer` + hàng chờ trên desktop rộng.
- **BXH `/m-chart`**:
  - Giữ biểu đồ đường (chart.js `LineChart`), vẽ lại bằng màu token: đường màu nhấn, lưới `--line`.
  - Giữ bảng chính và ba khối "Bảng xếp hạng tuần" (`Top10Week` Việt Nam / Âu Mỹ / Hàn Quốc), mỗi khối là `Card` với hàng bo tròn.
  - Phần đầu trang theo mockup: tiêu đề chữ khổng lồ, bài #1 trong `CutFrame`.
- **Các trang BXH khác** (`/m-chart-week/:national`, `/top-100-songs`, `/new-songs-ratings`): tiêu đề chữ khổng lồ, bài #1 trong `CutFrame`, các hàng là thẻ bo tròn với hạng chữ to và thanh lượt nghe (xem 5.5).
- **Đang phát** (toàn màn, mở từ trình phát): ảnh bìa trong `CutFrame` với nút dừng ở góc khoét, thời gian chữ to, tab Lời / Tiếp theo / Nghệ sĩ. Lời lấy từ `song.lyrics` như hiện nay.
- **Nghệ sĩ** (`/artists/:artistName`): ảnh `avatar` trong `CutFrame`, tên trong `Glass`, danh sách bài nổi bật, album. Chỉ hiển thị trường API đang có (xem 5.5).
- **Album, Thư viện, Yêu thích, Mới phát hành, Đăng nhập, 404**: dùng `Card`, `SongRow`, `MediaCard`, `Pill`; không bắt buộc `CutFrame` (album có thể dùng ảnh bìa trong `CutFrame`).
- **Quản trị** (`/dashboard/*`): cùng token, `Card`, `Table`, `Pill`, form mới; không dùng `CutFrame`, không kính mờ.
- **Mobile**: thanh tab dạng viên thuốc đen dưới đáy, `MiniPlayer` nổi phía trên; các màn trang chủ / nghệ sĩ / đang phát như mockup.

### 5.4 Cách chuyển đổi

Làm từng bước, mỗi bước app vẫn build và E2E xanh:

1. Token + font + `ThemeProvider` mới (đọc/ghi `appTheme` như cũ), sửa `tailwind.config.js` `content` quét cả `src/**/*.{js,jsx}`.
2. Dựng component `src/ui/` (có trang xem thử nội bộ nếu tiện).
3. Shell + trình phát (`AudioEngine`, `MiniPlayer`, màn Đang phát).
4. Từng nhóm trang người dùng, rồi trang quản trị.
5. Gỡ `lvq`, xóa `src/lib/lvq.config.js`, dọn CSS theme cũ trong `global.scss`; `grep` không còn `lvq`.

`lvq` và bộ mới cùng tồn tại trong các bước 1–4. CSS của `lvq` có thể xung đột với token mới. Builder xử lý bằng cách scope token mới hoặc chấp nhận lệch nhỏ tạm thời ở trang chưa chuyển.

### 5.5 Chỉ hiển thị dữ liệu có thật (áp dụng mọi trang)

Mockup có một số trường API không trả. Quy tắc: **không làm giả số liệu, không làm nút không hoạt động**. Phần nào không có dữ liệu thì bỏ, hoặc thay bằng dữ liệu đang có.

- **Nghệ sĩ**: không có quê quán, năm hoạt động, lượt theo dõi, hạng BXH. Hiển thị tên, ảnh, tiểu sử, số bài (`songs.length`), số album (`albums.length`) bằng chữ to.
- **BXH / trang chủ**: bỏ biến động hạng (▲/▼/MỚI), "giữ hạng N tuần", bộ chọn tuần, nhãn "Đang thịnh hành", "lượt nghe 7 ngày". Thay bằng hạng (thứ tự danh sách) và `songListens`. Thanh lượt nghe được giữ: tỉ lệ so với bài #1 trong danh sách. *(Quyết định của người viết.)*
- **Đang phát**: bỏ nút "Theo dõi" nghệ sĩ và pill nguồn danh sách. Chia sẻ chỉ giữ nếu đã có sẵn; nếu chưa thì bỏ. *(Quyết định của người viết.)*
- Pill "Tự phát" ở hàng chờ: chỉ hiện nếu ứng với chế độ có sẵn (lặp/ngẫu nhiên); không thì bỏ.

### 5.6 Lời bài hát và bình luận

- Lời bài hát giữ cách làm hiện tại của `LyricsPlay`: chia đều thời lượng cho các dòng, tô dòng hiện tại bằng màu nhấn. Không đồng bộ thật, vì cần dữ liệu backend. *(Quyết định của người viết.)*
- Bình luận: thêm tab thứ tư **"Bình luận"** ở màn Đang phát (Lời / Tiếp theo / Bình luận / Nghệ sĩ), dùng lại `CommentBox` / `ReplyComponent`. *(Quyết định của người viết.)*

### 5.7 Điều hướng (không thêm route)

Mỗi biểu tượng chỉ trỏ tới route đã có. *(Quyết định của người viết.)*

- **Rail desktop**: Trang chủ `/`, BXH `/m-chart`, Mới phát hành `/new-release/...`, Thư viện `/library`, Yêu thích `/favorites`. Bỏ "khám phá" (la bàn) và "người" vì không có route tương ứng. Cuối rail: chuyển sáng/tối, cài đặt theme (mở `ThemePicker`), avatar (mở modal tài khoản / đăng nhập như `ModalUserAccess` hiện nay). Admin có thêm lối vào `/dashboard` như hiện tại.
- **Thanh trên vùng chính**: ô tìm kiếm (mở `ModalSearch`), chuông thông báo (`NotificationBox`).
- **Mobile**: tab dưới gồm Trang chủ, BXH, Thư viện, Tài khoản. Tìm kiếm và chuông nằm ở thanh trên cùng. Các modal hiện có (tạo playlist, menu bài hát, chọn theme) giữ nguyên chức năng, chỉ đổi giao diện.

## 6. Kiểm thử

- `e2e/smoke.spec.js` (18 trang + chuyển hướng + theme) phải xanh ở mọi bước; cập nhật bộ chọn nếu đổi cấu trúc.
- Thêm kiểm tra: chuyển sáng/tối lưu được `appMode`; đổi theme đổi `--acc`; phát nhạc tiếp tục khi chuyển trang.
- `e2e/visual.spec.js`: tạo baseline mới sau khi xong từng trang (`VISUAL=1`).

## 7. Để builder quyết

- Cấu trúc file trong `src/ui/`, tên props chi tiết, có dùng `tailwind-merge` hay không.
- Hiệu ứng chuyển cảnh (nhẹ, tôn trọng `prefers-reduced-motion`).
- Ảnh nền mờ phía sau khung app (mockup dùng ảnh nổi bật làm phông mờ): làm bằng CSS `filter: blur`, tắt trên màn nhỏ nếu nặng.
- Thứ tự cụ thể các trang trong bước 4.
