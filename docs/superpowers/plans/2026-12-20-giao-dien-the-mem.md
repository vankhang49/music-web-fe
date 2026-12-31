# Bỏ `lvq` — bộ component riêng hướng D "Thẻ mềm" — Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gỡ hẳn thư viện `lvq`, thay bằng bộ component riêng trong `src/ui/`. Đổi toàn bộ giao diện sang hướng D "Thẻ mềm" mà vẫn giữ mọi khối nội dung và hành vi hiện có.

**Architecture:**
- Token màu là biến CSS trên `<html>`: lớp theme (`default`, `theme_1`…`theme_4`) đặt màu nhấn, lớp `dark` đặt bộ màu tối. Tailwind đọc các biến này.
- Component mới nằm ở `src/ui/` và được chuyển vào app theo thứ tự: nền tảng → trình phát + khung app → từng nhóm trang → gỡ `lvq`.
- `lvq` vẫn cài song song cho tới Task 13. Sau mỗi task, app phải build được và E2E smoke phải xanh.

**Tech Stack:** CRA (react-scripts 5), React 18, react-router v6, Tailwind 3 (`preflight:false`), sass, clsx + tailwind-merge (đã cài sẵn), Jest + Testing Library (đã có trong CRA), Playwright (`e2e/`).

**Spec:** `docs/superpowers/specs/2026-12-20-giao-dien-the-mem-design.md` (commit 973bd14). Mockup tham chiếu: `docs/design/mockups/build-d.js`, ảnh `docs/design/mockups/shots/d-*.png`, deck `docs/design/thiet-ke-huong-D.pptx`.

## Global Constraints

- Không thêm thư viện UI (MUI, Chakra, Ant, shadcn…). Chỉ được dùng các gói đã có trong `package.json`.
- Không đổi backend, không đổi hợp đồng API, không thêm route. Mỗi icon điều hướng chỉ trỏ tới route đã có (spec 5.7).
- Không viết lại `PlayMusicContext`, redux hay `core/services`, trừ chỗ buộc phải sửa khi gỡ `lvq`.
- Giữ mọi khối nội dung hiện có của từng trang, chỉ vẽ lại theo D (spec 5.3).
- Không làm giả số liệu và không làm nút không hoạt động (spec 5.5). Bỏ: biến động hạng ▲/▼/MỚI, "giữ hạng N tuần", bộ chọn tuần, "Đang thịnh hành", "lượt nghe 7 ngày", nút "Theo dõi", pill nguồn danh sách.
- Token sáng: `--bg #F4F1EC`, `--card #FFFFFF`, `--soft #EAE5DE`, `--ink #1B1A1C`, `--muted #6B655E`, `--line #E2DCD3`; `--on-acc` theo theme (`#1B1A1C` cho default/theme_2/theme_3, `#FFFFFF` cho theme_1/theme_4); `--acc-text` theo theme và chế độ (xem spec 5.1). Tất cả đạt WCAG AA.
- Token tối (`html.dark`): `--bg #17161A`, `--card #222025`, `--soft #2C2A31`, `--ink #F4F1EC`, `--muted #9C96A0`, `--line #312E36`.
- `--acc` theo theme: `default #FF2E93`, `theme_1 #3D5AFE`, `theme_2 #FF6A1A`, `theme_3 #14A86B`, `theme_4 #7B4DFF`. Màu trạng thái: tăng `#14A86B`, giảm `#E0574A`.
- Lưu trữ:
  - localStorage `appTheme` giữ tên theme như cũ.
  - localStorage `appMode` là `light` hoặc `dark`; nếu chưa có thì theo `prefers-color-scheme`.
  - localStorage `audioPlayerState` giữ đúng dạng `{random:boolean, loop:number, volume:number, previousVolume:number}`. Với `loop`, giá trị `1` nghĩa là lặp một bài.
- Font: Be Vietnam Pro, weight 300–900. Số liệu chữ to dùng weight 900, `letter-spacing:-.06em`, `line-height:.85`.
- Bo góc: thẻ 30px, khung lớn 36–44px, ảnh bìa nhỏ 14–22px, pill và nút tròn 999px.
- `CutFrame` tối đa 1–2 khung mỗi trang. Trang quản trị không dùng `CutFrame` và không dùng kính mờ.
- Độ tương phản chữ thân đạt WCAG AA trên cả nền sáng lẫn tối.
- Lệnh test đơn vị: `CI=true npx react-scripts test --watchAll=false <đường dẫn>`. Lệnh E2E: `npx playwright test` (tự chạy `npm start`).

## Review Focus

1. **Tên bài / tên nghệ sĩ tiếng Việt dài** hoặc nhiều nghệ sĩ: chỉ được một dòng, cắt bằng dấu "…", không đẩy vỡ hàng. Test nằm ở Task 6.
2. **Ảnh rỗng hoặc hỏng** (`coverImageUrl` hay `avatar` là null/404): hiện ô nền `--soft` kèm icon nốt nhạc, không hiện ảnh vỡ. Test nằm ở Task 3 (`CutFrame`) và Task 6 (`MediaCard`).
3. **Chưa đăng nhập** (không có localStorage `user`): trang công khai không văng lỗi, avatar mở modal đăng nhập. Test nằm ở Task 8.
4. **localStorage hỏng** (`appTheme` lạ, `audioPlayerState` không phải JSON): dùng giá trị mặc định, không văng lỗi. Test nằm ở Task 2 và Task 7.
5. **Màn hình hẹp 390px**: không có cuộn ngang ở trang chủ, BXH, nghệ sĩ. Test nằm ở Task 8.

---

## Cấu trúc file

```
src/ui/
  index.js                 xuất mọi thứ dưới đây
  cn.js                    cn(...classes) = twMerge(clsx(...))
  theme/tokens.css         biến CSS sáng/tối + 5 màu nhấn + font
  theme/ThemeProvider.jsx  ThemeProvider, useTheme
  theme/ThemePicker.jsx    ThemePicker, ModeToggle
  primitives/              Text.jsx (Text, Heading, Num), Button.jsx (Button, IconButton), Pill.jsx,
                           Card.jsx, Glass.jsx, Avatar.jsx, Show.jsx, Layout.jsx (Stack, Row, Grid, Container),
                           CoverImage.jsx
  CutFrame.jsx
  form/                    Input.jsx (Input, SearchInput), Field.jsx (Field, Label, FieldError)
  overlay/Modal.jsx
  data/Table.jsx, data/Pagination.jsx
  hooks/useBreakpoint.js   useMediaQuery, useBreakpoint
  hooks/useElementRect.js
  music/                   SongRow.jsx, MediaCard.jsx, ProgressBar.jsx, Slider.jsx,
                           usePlayerSettings.js, AudioEngine.jsx, MiniPlayer.jsx, NowPlaying.jsx
  shell/                   AppShell.jsx, Rail.jsx, TopBar.jsx, MobileTabBar.jsx, DashboardShell.jsx
src/ui/__tests__/          test Jest cho từng file trên
e2e/design.spec.js         E2E mới: token, sáng/tối, tràn ngang, chưa đăng nhập
```

---

### Task 1: Token, font, cấu hình Tailwind

**Files:**
- Create: `src/ui/theme/tokens.css`, `src/ui/cn.js`, `src/ui/index.js`, `e2e/design.spec.js`
- Modify: `tailwind.config.js`, `src/index.css` (import tokens), `public/index.html` (link Google Fonts Be Vietnam Pro 300–900)
- Test: `e2e/design.spec.js`, `src/ui/__tests__/cn.test.js`

**Interfaces:**
- Produces:
  - Biến CSS `--bg --card --soft --ink --muted --line --acc --on-acc` trên `html`.
  - Màu Tailwind `bg, card, soft, ink, muted, line, acc, on-acc` (giá trị `var(--x)`), `up:#14A86B`, `down:#E0574A`.
  - `fontFamily.sans = ['"Be Vietnam Pro"', 'Segoe UI', 'sans-serif']`.
  - `borderRadius.card = '30px'`, `borderRadius.frame = '36px'`.
  - `cn(...inputs): string`.

- [ ] **Step 1: Viết test lỗi.**

```js
// e2e/design.spec.js
const { test, expect } = require("./fixtures");
const ACC = { default: "#ff2e93", theme_1: "#3d5afe", theme_2: "#ff6a1a", theme_3: "#14a86b", theme_4: "#7b4dff" };
for (const [theme, hex] of Object.entries(ACC)) {
  test.describe(theme, () => {
    test.use({ appTheme: theme });
    test(`--acc của ${theme} là ${hex}`, async ({ page }) => {
      await page.goto("/");
      const v = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--acc").trim().toLowerCase());
      expect(v).toBe(hex);
    });
  });
}
test("--bg sáng là #f4f1ec", async ({ page }) => {
  await page.goto("/");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim().toLowerCase())).toBe("#f4f1ec");
});
```

Thêm vào `cn.test.js`: `expect(cn("px-2", false && "x", "px-4")).toBe("px-4")`.

- [ ] **Step 2: Chạy và xác nhận test lỗi.** Chạy `npx playwright test e2e/design.spec.js --project=desktop` → FAIL (`--acc` rỗng). Chạy `CI=true npx react-scripts test --watchAll=false src/ui` → FAIL (không tìm thấy `cn`).

- [ ] **Step 3: Viết `tokens.css` theo Global Constraints và `cn`; sửa `tailwind.config.js`.**
  - `content: ["./src/**/*.{js,jsx,ts,tsx}"]`, giữ nguyên `preflight:false` và `darkMode:'class'`.
  - Chọn theme bằng `html.default`, `html.theme_1`… vì `lvq` (và sau Task 2 là `ThemeProvider` mới) đặt lớp này lên `<html>`.
  - `tokens.css` đặt `body{background:var(--bg);color:var(--ink);font-family:"Be Vietnam Pro",…}`.

- [ ] **Step 4: Chạy lại cả hai lệnh ở Step 2** → PASS. Chạy `npx playwright test e2e/smoke.spec.js` → vẫn xanh.

- [ ] **Step 5: Commit.**

```bash
git add tailwind.config.js public/index.html src/index.css src/ui e2e/design.spec.js
git commit -m "feat(ui): token màu D, font Be Vietnam Pro, Tailwind quét toàn src"
```

---

### Task 2: ThemeProvider riêng + sáng/tối

**Files:**
- Create: `src/ui/theme/ThemeProvider.jsx`, `src/ui/theme/ThemePicker.jsx`
- Modify: `src/index.js` (bỏ `ThemeProvider` và `themeConfig` của `lvq`), `src/components/Modal/ModalSelectTheme.jsx` (dùng `ThemePicker`), `src/ui/index.js`
- Test: `src/ui/__tests__/ThemeProvider.test.jsx`, thêm vào `e2e/design.spec.js`

**Interfaces:**
- Produces:
  - `THEMES = ['default','theme_1','theme_2','theme_3','theme_4']`.
  - `<ThemeProvider>{children}</ThemeProvider>`.
  - `useTheme(): { theme: string, setTheme(name: string): void, mode: 'light'|'dark', setMode(m): void, toggleMode(): void }`.
  - `<ThemePicker onPick?: (name)=>void />`, `<ModeToggle />`.
  - `useTheme()` cũng thay cho chỗ đang import `useTheme` từ `lvq`, nên phải giữ tên trả về `theme` và `setTheme`.

- [ ] **Step 1: Viết test lỗi.** Mock `window.matchMedia` trong test.

```js
test("mặc định theme default, ghi lớp lên <html>", () => { render(<ThemeProvider><Probe/></ThemeProvider>); expect(document.documentElement.classList.contains("default")).toBe(true); });
test("setTheme('theme_2') đổi lớp, bỏ lớp cũ, lưu appTheme", ...); // classList chứa theme_2, không chứa default; localStorage.appTheme === "theme_2"
test("appTheme lạ ('xyz') → về default", ...);
test("appMode rỗng + prefers-color-scheme dark → mode dark, <html> có lớp dark", ...);
test("toggleMode lưu appMode='light' và bỏ lớp dark", ...);
```

Thêm vào `e2e/design.spec.js`: bấm `ModeToggle` (dùng `getByRole('button', {name: /chế độ tối|chế độ sáng/i})`) → `<html>` có lớp `dark`, `--bg` là `#17161a`, tải lại trang vẫn tối.

- [ ] **Step 2: Chạy test** → FAIL.

- [ ] **Step 3: Viết `ThemeProvider`.**
  - Đọc localStorage, nếu tên không thuộc `THEMES` thì dùng `default`.
  - Dùng `useLayoutEffect` để đồng bộ `classList`: chỉ gỡ các lớp trong `THEMES` và lớp `dark`, không đụng lớp khác.
  - `ModeToggle` là `IconButton` có `aria-label` "Chế độ tối" hoặc "Chế độ sáng". Tạm dùng `<button>` thường; Task 3 chuyển sang `IconButton`.
  - `ThemePicker` hiển thị 5 ô màu kèm tên tiếng Việt (Hồng, Xanh điện, Cam, Lục, Tím), mỗi ô có `aria-pressed`.

- [ ] **Step 4: Chạy test đơn vị và E2E** (`design` + `smoke`, có test theme cũ) → PASS.

- [ ] **Step 5: Commit** với message `feat(ui): ThemeProvider riêng, 5 màu nhấn, chế độ sáng/tối`.

---

### Task 3: Primitive hiển thị + CutFrame

**Files:**
- Create: `src/ui/primitives/*` (xem cấu trúc), `src/ui/CutFrame.jsx`
- Test: `src/ui/__tests__/primitives.test.jsx`, `src/ui/__tests__/CutFrame.test.jsx`

**Interfaces:**
- Produces (mọi component đều nhận `className` và `...rest`; component render ra DOM thì dùng `forwardRef`):
  - `Text({as='p', size='md'|'sm'|'xs', muted?})`, `Heading({level=2, as?})`, `Num({as='span', size: 'sm'|'md'|'lg'|'xl'})`. Cỡ `Num`: sm 22px, md 34px, lg 72px, xl 118px; weight 900, letter-spacing −.06em.
  - `Button({variant='accent'|'solid'|'outline'|'soft', size='sm'|'md'|'lg', icon?, as?, ...})`: dạng pill. `IconButton({variant='soft'|'accent', size=44, label})`: tròn, `aria-label={label}` là bắt buộc. Truyền `as={Link}` thì dùng được như `Anchor` của `lvq`.
  - `Pill({variant='outline'|'solid'|'accent'|'soft', size='sm'|'md'})`.
  - `Card({as='div', padded=true})`: nền `bg-card`, bo `rounded-card`.
  - `Glass`: luôn sáng `rgba(255,255,255,.6)`, có `backdrop-blur`, chữ `#1B1A1C` ở cả chế độ tối.
  - `Avatar({src, alt, size=40})`.
  - `Show({when, children, fallback=null})`.
  - `Stack({gap})`, `Row({gap, align, justify})`, `Grid({cols, gap})`, `Container`. Đây là lớp mỏng bọc flex/grid.
  - `CoverImage({src, alt, className})`: khi `src` rỗng hoặc `onError` thì hiện `<div data-testid="cover-fallback">` nền `bg-soft` có icon nốt nhạc.
  - `CutFrame({src, alt, corners: {tl?,tr?,bl?,br?: {w:number,h:number,r?:number=30, children}}, className, children, imgPosition?})`.

- [ ] **Step 1: Viết test lỗi.**

```js
test("Button accent dùng bg-acc và text-on-acc", ...);
test("IconButton bắt buộc label → có aria-label", ...);
test("Show when=false render fallback", ...);
test("CoverImage src rỗng → cover-fallback", ...);
test("CoverImage onError → cover-fallback", ...); // fireEvent.error(img)
test("CutFrame tạo 1 khối + 2 góc lõm cho mỗi góc được khai báo", ...); // corners {tl, br} → 2 [data-cut-block], 4 [data-cut-corner]
test("CutFrame góc lõm dùng radial-gradient màu var(--bg) với bán kính r", ...); // style.background chứa "radial-gradient" và "var(--bg)"
test("CutFrame ảnh lỗi vẫn giữ khung và các khối góc", ...);
```

- [ ] **Step 2: Chạy test** → FAIL.

- [ ] **Step 3: Viết các primitive và `CutFrame`.**
  - `CutFrame` chuyển hàm `NB(pos,w,h,r,html)` trong `docs/design/mockups/build-d.js` sang React.
  - Khối góc nằm ở vị trí tuyệt đối, nền `var(--bg)`, bo góc trong bằng `r`.
  - Mỗi khối có 2 ô vuông cạnh `r` với `radial-gradient(circle at <tâm>, transparent r-0.5px, var(--bg) r)`. Tâm theo góc: tl `100% 100%`, tr `0% 100%`, bl `100% 0%`, br `0% 0%`.
  - Ảnh dùng `CoverImage` phủ kín khung.

- [ ] **Step 4: Chạy test** → PASS.

- [ ] **Step 5: Commit** với message `feat(ui): primitive hiển thị và CutFrame`.

---

### Task 4: Form

**Files:**
- Create: `src/ui/form/Input.jsx`, `src/ui/form/Field.jsx`
- Test: `src/ui/__tests__/form.test.jsx`

**Interfaces:**
- Produces:
  - `Input = forwardRef(({icon?, invalid?, ...inputProps}, ref))`: tương thích `register()` của react-hook-form.
  - `SearchInput = forwardRef(({placeholder='Bài hát, nghệ sĩ, album…', ...}, ref))`.
  - `Field({label, htmlFor, error?: string, children})`, `Label`, `FieldError({children})`: render `role="alert"`.
  - Ô ở trạng thái focus hoặc `invalid` có viền 2px màu `--acc` (invalid dùng `#E0574A`).

- [ ] **Step 1: Viết test lỗi.**
  - `test("Input nhận ref từ react-hook-form và submit được giá trị")`: render form có `useForm`, gõ "abc", submit → handler nhận `{name:'abc'}`.
  - `test("Field error hiện role=alert với nội dung")`.
  - `test("Input invalid có aria-invalid=true")`.
- [ ] **Step 2: Chạy test** → FAIL.
- [ ] **Step 3: Viết code.** Bo 999px, cao 48px, nền `bg-card`.
- [ ] **Step 4: Chạy test** → PASS.
- [ ] **Step 5: Commit** với message `feat(ui): Input, SearchInput, Field`.

---

### Task 5: Modal, Table, Pagination, hook

**Files:**
- Create: `src/ui/overlay/Modal.jsx`, `src/ui/data/Table.jsx`, `src/ui/data/Pagination.jsx`, `src/ui/hooks/useBreakpoint.js`, `src/ui/hooks/useElementRect.js`
- Test: `src/ui/__tests__/overlay-data.test.jsx`, `src/ui/__tests__/hooks.test.js`

**Interfaces:**
- Produces:
  - `Modal({open, onClose, title?, size='md'|'lg'|'full', children, className})`.
    - Render qua `createPortal` vào `document.body`, có `role="dialog"` và `aria-modal`.
    - Esc và bấm nền gọi `onClose`. Khi mở thì `body` có `overflow:hidden`. Focus vào dialog khi mở.
  - `Table({columns: [{key, title, render?(row, i), align?}], data, rowKey, empty='Chưa có dữ liệu'})`. Xem cách gọi `Table` hiện tại trong `pages/Dashboard/*` và giữ cùng kiểu `columns`/`data` để dễ chuyển.
  - `Pagination({page /*1-based*/, totalPages, onChange})`. Hiện tối đa 5 số kèm nút trước/sau; ẩn khi `totalPages<=1`.
  - `BREAKPOINTS=[480,640,768,1024,1280,1536]`.
  - `useBreakpoint(): number`: trả 0–6, đúng quy ước `useResponsive` của `lvq` (số breakpoint mà màn hình đã vượt qua), để giữ nguyên các điều kiện kiểu `[3,4,5,6].includes(bp)`.
  - `useMediaQuery(q): boolean`.
  - `useElementRect(): {ref, rect: DOMRect|null}`: cập nhật khi resize/scroll, thay cho `useElementPosition` (`position` → `rect`).

- [ ] **Step 1: Viết test lỗi.**
  - Modal: `test("Modal Esc gọi onClose")`, `test("Modal bấm nền gọi onClose, bấm nội dung thì không")`, `test("Modal mở khóa cuộn body, đóng thì trả lại")`.
  - Table: `test("Table data rỗng hiện 'Chưa có dữ liệu'")`.
  - Pagination: `test("Pagination totalPages=1 không render")`, `test("Pagination bấm số 3 gọi onChange(3)")`.
  - Hook: `test("useBreakpoint với innerWidth 800 trả 3")`, `test("1300 trả 5")`, `test("400 trả 0")`.
- [ ] **Step 2: Chạy test** → FAIL.
- [ ] **Step 3: Viết code.**
- [ ] **Step 4: Chạy test** → PASS.
- [ ] **Step 5: Commit** với message `feat(ui): Modal, Table, Pagination, useBreakpoint, useElementRect`.

---

### Task 6: Component nhạc dùng chung

**Files:**
- Create: `src/ui/music/SongRow.jsx`, `src/ui/music/MediaCard.jsx`, `src/ui/music/ProgressBar.jsx`, `src/ui/music/Slider.jsx`
- Test: `src/ui/__tests__/music.test.jsx`

**Interfaces:**
- Consumes: `CoverImage`, `Num`, `IconButton`, `cn`.
- Produces:
  - `SongRow({song, rank?: number, active?: boolean, playing?: boolean, onPlay, onMenu?, size='md'|'lg', showListens?: boolean, maxListens?: number})`.
    - `song` có dạng API: `{songId, title, artists:[{artistName}], coverImageUrl, duration, songListens}`. Trước khi viết, đối chiếu tên trường thật trong `components/SongCard/SongCard.jsx`.
    - Có `rank` thì hiện `Num` hạng 2 chữ số (hạng 1 màu `--acc`).
    - `showListens` hiện thanh tỉ lệ `songListens/maxListens`.
    - `duration` đang tính bằng giây, hiển thị `m:ss`.
  - `MediaCard({image, title, subtitle, to?, onPlay?, badge?})`: thẻ bo 26px, ảnh trên, chữ dưới.
  - `formatDuration(seconds:number): string`. Đặt trong `SongRow.jsx` và xuất ra.
  - `ProgressBar({value /*0..1*/, onSeek?(ratio)})`: `role="slider"`, có `aria-valuenow`.
  - `Slider({value, min=0, max=1, step=0.01, onChange, label})`.

- [ ] **Step 1: Viết test lỗi.**

```js
test("formatDuration(232) === '3:52'; formatDuration(0) === '0:00'", ...);
test("SongRow tên dài 1 dòng: tiêu đề và nghệ sĩ có class truncate", ...);
test("SongRow nhiều nghệ sĩ nối bằng ', '", ...); // artists [{artistName:'A'},{artistName:'B'}] → "A, B"
test("SongRow rank=1 hiện '01'", ...);
test("SongRow showListens tính width = songListens/maxListens", ...); // 50/200 → style width 25%
test("MediaCard image null → cover-fallback", ...);
test("ProgressBar bấm vị trí 30% gọi onSeek(~0.3)", ...); // mock getBoundingClientRect
test("ProgressBar phím ArrowRight tăng 5%", ...);
```

- [ ] **Step 2: Chạy test** → FAIL.
- [ ] **Step 3: Viết code.**
- [ ] **Step 4: Chạy test** → PASS.
- [ ] **Step 5: Commit** với message `feat(ui): SongRow, MediaCard, ProgressBar, Slider`.

---

### Task 7: Trình phát (thay AudioPlayer / AudioToolbar)

**Files:**
- Create: `src/ui/music/usePlayerSettings.js`, `src/ui/music/AudioEngine.jsx`, `src/ui/music/MiniPlayer.jsx`
- Modify: `src/components/Footer/PlayMusicFooter.jsx` (bỏ mọi import từ `lvq`, giữ nguyên logic đếm lượt nghe khi phát đủ nửa bài, chuyển bài, ngẫu nhiên, lặp)
- Test: `src/ui/__tests__/player.test.jsx`

**Interfaces:**
- Consumes: `usePlayMusic()`, cụ thể `audioRef`, `isPlayingSong`, `playSongList`, `songIndexList`, `toggleIsPlayingSong`, `changeSongIndex`.
- Produces:
  - `usePlayerSettings(): {random:boolean, loop:number, volume:number, previousVolume:number, setRandom(b), setLoop(n), setVolume(v), toggleMute()}`.
    - Đọc và ghi localStorage `audioPlayerState`. JSON hỏng hoặc thiếu trường thì dùng mặc định `{random:false, loop:0, volume:1, previousVolume:1}`.
  - `<AudioEngine onEnded onTime?:(cur, dur)=>void />`.
    - Render **một** `<audio ref={audioRef} src={song?.songUrl}>`, luôn mount (không ẩn theo breakpoint).
    - Đồng bộ `audio.loop = (loop===1)` và `audio.volume = volume`.
    - Khi `src` đổi và `isPlayingSong` đang bật thì gọi `play()`.
  - `useAudioTime(): {current:number, duration:number, seek(ratio)}`: đọc từ `audioRef`.
  - `<MiniPlayer variant='bar'|'card'|'floating' onOpenNowPlaying onOpenQueue onOpenLyrics />`.
    - `bar` thay footer trên desktop; `card` dùng ở cột phải trang chủ; `floating` dùng trên mobile.
    - Gồm ảnh bìa, tên, nghệ sĩ, `ProgressBar`, các nút ngẫu nhiên / trước / phát-dừng (`IconButton` accent 64px) / sau / lặp, và `Slider` âm lượng.

- [ ] **Step 1: Viết test lỗi.**

```js
test("usePlayerSettings: audioPlayerState hỏng ('{') → mặc định", ...);
test("usePlayerSettings: setVolume(0.4) ghi {..., volume:0.4} vào audioPlayerState", ...);
test("usePlayerSettings: giữ trường từ dữ liệu cũ của lvq", ...); // seed {"random":true,"loop":1,"volume":0.5,"previousVolume":0.7} → đọc đúng
test("AudioEngine loop=1 → audio.loop true", ...);
test("MiniPlayer nút phát gọi toggleIsPlayingSong(true) khi đang dừng", ...); // bọc PlayMusicContext giả
```

- [ ] **Step 2: Chạy test** → FAIL.
- [ ] **Step 3: Viết code và sửa `PlayMusicFooter`** để dùng `AudioEngine`, `MiniPlayer variant='bar'`, `usePlayerSettings`, `useBreakpoint`.
- [ ] **Step 4: Chạy test đơn vị và `npx playwright test e2e/smoke.spec.js`** → PASS.
- [ ] **Step 5: Kiểm tra tay.** Chạy `npm start`, phát một bài, chuyển trang → nhạc không dừng. Đổi âm lượng rồi tải lại → âm lượng được giữ.
- [ ] **Step 6: Commit** với message `feat(ui): AudioEngine, MiniPlayer, giữ audioPlayerState`.

---

### Task 8: Khung app + màn Đang phát

**Files:**
- Create: `src/ui/shell/AppShell.jsx`, `Rail.jsx`, `TopBar.jsx`, `MobileTabBar.jsx`, `src/ui/music/NowPlaying.jsx`
- Modify:
  - `src/layouts/LayoutHome.jsx`: thay `Layout/Header/Sidebar/Nav/Main/Footer` bằng `AppShell`.
  - `src/components/SideBar/SidebarHomeMobile.jsx`
  - `src/components/LyricAndComment/LyricAndComment.jsx`, `src/components/LyricsPlay/LyricsPlay.jsx`, `src/components/Play-queue/PlayQueue.jsx`
  - `src/components/Modal/ModalMenuHeader.jsx`, `ModalUserAccess.jsx`, `ModalMenuSign.jsx`, `ModalMenuSigUp.jsx`, `ModalSearch.jsx`, `ModalSongMenu.js`
  - `src/components/NotificationBox/NotificationBox.jsx`, `src/components/InputSearch/InputSearchHome.jsx`
  - `src/components/CommentBox/CommentBox.jsx`, `ReplyComponent.jsx`, `src/core/contexts/PopUpContext.jsx`, `src/data/index.js` (định nghĩa mục điều hướng)
- Test: thêm vào `e2e/design.spec.js`

**Interfaces:**
- Consumes: Task 2–6 và Task 7.
- Produces:
  - `AppShell({children, aside?})`. Từ 1024px trở lên: `Rail` trái 76px, vùng chính, cột phải 350px (`aside`, từ 1280px trở lên). Dưới 1024px: `TopBar` thu gọn, `MobileTabBar`, `MiniPlayer variant='floating'`.
    - Có ảnh nền mờ phía sau khung (tùy chọn, xem spec mục 7) và khung app bo 44px.
  - Mục `Rail`, theo spec 5.7:
    - Trang chủ `/`, BXH `/m-chart`, Mới phát hành `/new-release/song`, Thư viện `/library`, Yêu thích `/favorites`.
    - Cuối rail: `ModeToggle`, nút mở `ThemePicker` (trong `ModalSelectTheme`), avatar mở `ModalUserAccess`, và lối vào `/dashboard` nếu user có `ROLE_ADMIN`.
    - Mục đang ở trang hiện tại dùng nền `bg-card`, icon màu `--acc`, có `aria-current="page"`.
  - `TopBar`: `SearchInput` (mở `ModalSearch`) và chuông (`NotificationBox`).
  - `MobileTabBar`: Trang chủ, BXH, Thư viện, Tài khoản (Tài khoản mở `ModalUserAccess`). Thanh pill nền `--ink`, mục đang chọn là nút tròn `--acc`.
  - `NowPlaying({open, onClose})`: modal `size='full'` mở từ `MiniPlayer`.
    - `CutFrame` ảnh bìa, góc tl là nút "Thu nhỏ", góc br là nút phát/dừng 96px.
    - Tên bài cỡ 58px, thời gian dạng `Num lg` "1:54 / 5:01", `ProgressBar`.
    - Tab **Lời bài hát / Tiếp theo / Bình luận / Nghệ sĩ**, lần lượt dùng lại `LyricsPlay`, `PlayQueue`, `CommentBox`, và liên kết `/artists/:artistName`.
    - `LyricsPlay` giữ cách chia đều thời lượng; dòng hiện tại màu `--acc`.

- [ ] **Step 1: Viết test E2E lỗi** trong `e2e/design.spec.js`.

```js
test("rail đánh dấu trang hiện tại", ...); // desktop: goto /m-chart → link BXH có aria-current="page"
test.describe("chưa đăng nhập", () => {
  test.use({ loggedIn: false });
  test("trang chủ không lỗi, avatar mở modal đăng nhập", ...); // pageErrors rỗng; bấm nút tài khoản → thấy role=dialog
});
test("mobile 390px không cuộn ngang", ...); // project mobile; với "/", "/m-chart", "/artists/test": scrollWidth <= innerWidth
test("NowPlaying có 4 tab", ...); // mock 1 bài vào hàng chờ bằng cách bấm phát trên trang /top-100-songs với apiMock trả 1 bài; mở NowPlaying → 4 role=tab
```

Fixture `apiMock` có sẵn trong `e2e/fixtures.js`. Với test NowPlaying, truyền một bài mẫu có `songUrl: ""` để không tải file thật.

- [ ] **Step 2: Chạy `npx playwright test e2e/design.spec.js`** → FAIL.
- [ ] **Step 3: Viết shell và NowPlaying, rồi chuyển các file trong danh sách Modify** khỏi `lvq` sang component mới.
- [ ] **Step 4: Chạy `npx playwright test`** (toàn bộ) → PASS. Chạy `grep -rn "from \"lvq\"\|from 'lvq'" src/layouts/LayoutHome.jsx src/components` → chỉ còn những file thuộc Task 9–12.
- [ ] **Step 5: Commit** với message `feat(ui): AppShell, Rail, MobileTabBar, màn Đang phát 4 tab`.

---

### Task 9: Trang chủ

**Files:**
- Modify: `src/pages/Home/HomePage.jsx` (+ `.scss` nếu có), `src/components/SongCard/SongCard.jsx`, `src/components/AlbumAndPlayListCard/AlbumCard.jsx`
- Test: thêm vào `e2e/design.spec.js`

**Interfaces:**
- Consumes: `CutFrame`, `Glass`, `Num`, `Pill`, `MediaCard`, `SongRow`, `MiniPlayer variant='card'`, `AppShell aside`.
- Produces: không có.

- [ ] **Step 1: Viết test E2E lỗi.** `test("trang chủ giữ đủ 5 khối")`: dùng `getByRole('heading')` để thấy "Nghe gần đây", "Gợi ý dành cho bạn", "Có thể bạn muốn nghe", "Mới phát hành", "Nhạc hot gây bão".
  - Chỉ kiểm tra khối nào HomePage đang render với dữ liệu rỗng. Trước khi viết, đọc điều kiện render trong `HomePage.jsx`: khối nào bị ẩn khi dữ liệu rỗng thì truyền `apiMock` trả 1 phần tử.
- [ ] **Step 2: Chạy test** → FAIL (tiêu đề hiện tại viết hoa khác, hoặc khác thẻ).
- [ ] **Step 3: Viết lại trang.**
  - Thay `Slider` (react-slick) bằng `CutFrame` của mục banner hiện tại.
    - Góc tl: `Pill accent` "#1 tuần này" + `Num lg` hạng.
    - Góc br: `IconButton accent` phát + `Num` `songListens`.
    - `Glass` hiện tên bài và nghệ sĩ.
    - Nếu banner có nhiều mục thì có nút trước/sau. Builder quyết giữ react-slick hay tự viết; nếu bỏ hẳn thì gỡ `react-slick` và `slick-carousel` ở Task 13.
  - Năm khối giữ nguyên thứ tự cũ. Tiêu đề dùng `Heading` ở dạng câu thường như trên.
  - `SongCard` và `AlbumCard` chuyển thành lớp bọc mỏng quanh `MediaCard`/`SongRow` để các trang khác dùng chung.
- [ ] **Step 4: Chạy `npx playwright test`** → PASS. So bằng mắt với `docs/design/mockups/shots/d-home.png`.
- [ ] **Step 5: Commit** với message `feat(home): trang chủ theo D, giữ 5 khối`.

---

### Task 10: Nhóm trang BXH

**Files:**
- Modify: `src/pages/MChart/MChart.jsx`, `src/components/Chart/*` (LineChart), `src/components/Top-10-week/Top10Week.jsx`, `src/pages/TopWeek/TopWeek.jsx`, `src/pages/Top100/Top100Songs.jsx`, `src/pages/NewRatings/NewRatings.jsx`
- Test: thêm vào `e2e/design.spec.js`

**Interfaces:**
- Consumes: `CutFrame`, `Num`, `SongRow` (`rank`, `showListens`, `maxListens`), `Card`, `Pill`.

- [ ] **Step 1: Viết test E2E lỗi.**
  - `test("/m-chart giữ biểu đồ và 3 khối tuần")`: có 1 `canvas`, và thấy các tiêu đề chứa "Việt Nam", "Âu Mỹ", "Hàn Quốc".
  - `test("/top-100-songs không có biến động hạng giả")`: không có text khớp `/▲|▼|MỚI/`.
- [ ] **Step 2: Chạy test** → FAIL ở test đầu nếu cấu trúc tiêu đề khác. Test thứ hai có thể PASS ngay; vẫn giữ để chặn hồi quy.
- [ ] **Step 3: Viết lại trang.**
  - Đầu trang: `Num xl` (ví dụ "TOP 100." với dấu chấm màu `--acc`), `Pill` bộ lọc quốc gia nếu trang đã có, bài #1 trong `CutFrame` (tl là `Num lg` "01" màu nhấn, br là nút phát).
  - Các hàng là `SongRow size='lg'` trong `Card` bo 28px, `showListens` với `maxListens` = lượt nghe của bài #1.
  - LineChart dùng màu từ `getComputedStyle(document.documentElement)`: đường `--acc`, lưới `--line`, chữ `--muted`. Vẽ lại khi theme đổi (phụ thuộc `useTheme()`).
- [ ] **Step 4: Chạy `npx playwright test`** → PASS. So với `d-chart.png`.
- [ ] **Step 5: Commit** với message `feat(chart): nhóm trang BXH theo D`.

---

### Task 11: Các trang người dùng còn lại

**Files:**
- Modify: `src/pages/Artist/Artist.jsx`, `src/pages/Album/Album.jsx`, `src/pages/Library/Library.jsx`, `src/pages/Favorite/FavoriteList.jsx`, `src/pages/NewRelease/NewRelease.jsx`, `src/pages/Login/LoginPage.jsx` (+ `LoginForm`), `src/pages/NotFound/*`, `src/components/CreatePlaylistModal/CreatePlaylistModal.jsx`, `src/components/user/*` nếu có dùng `lvq`
- Test: thêm vào `e2e/design.spec.js`

**Interfaces:**
- Consumes: Task 3–6.

- [ ] **Step 1: Viết test E2E lỗi.**
  - `test("/artists/:name chỉ hiện dữ liệu có thật")`: `apiMock` trả `{artistName:'A', avatar:'', biography:'b', songs:[s1,s2], albums:[a1]}` → thấy `Num` "2" (bài) và "1" (album), thấy `cover-fallback`, không có text "Quê quán" hay "Năm hoạt động".
  - `test("/login form vẫn gửi được")`: điền tên và mật khẩu, bấm đăng nhập → bắt được request POST tới endpoint đăng nhập đang dùng (xem `AuthenticationService.js`).
- [ ] **Step 2: Chạy test** → FAIL.
- [ ] **Step 3: Viết lại các trang.**
  - Artist: `CutFrame` ảnh `avatar` (tl là nút "Trang chủ", bl là `Num xl` số bài + `Pill` "Ca sĩ"; tên trong `Glass`), tiểu sử trong `Card`, danh sách "Nổi bật" bằng `SongRow rank`, "Album" bằng `MediaCard`.
  - Album có thể dùng `CutFrame` cho ảnh bìa.
  - Các trang khác dùng `Card`, `SongRow`, `MediaCard`, `Pill`, không dùng `CutFrame`.
- [ ] **Step 4: Chạy `npx playwright test`** → PASS.
- [ ] **Step 5: Commit** với message `feat(pages): nghệ sĩ, album, thư viện, yêu thích, mới phát hành, đăng nhập theo D`.

---

### Task 12: Trang quản trị

**Files:**
- Create: `src/ui/shell/DashboardShell.jsx`
- Modify: `src/layouts/LayoutDashboard.jsx`, `src/components/SideBar/SidebarDashboardMobile.jsx`, mọi file trong `src/pages/Dashboard/**`, `src/firebase/UploadImage.js`, `src/firebase/UploadMp3.js`
- Test: `e2e/smoke.spec.js` (đã có 7 trang quản trị) + thêm vào `e2e/design.spec.js`

**Interfaces:**
- Consumes: `Card`, `Table`, `Pagination`, `Field`, `Input`, `Button`, `Pill`, `Modal`, `useElementRect`.
- Produces:
  - `DashboardShell({children})`: rail gọn và vùng nội dung. Không dùng `CutFrame`, không kính mờ, không ảnh nền mờ.

- [ ] **Step 1: Viết test E2E lỗi.**
  - `test("/dashboard/song-create báo lỗi khi bỏ trống")`: bấm lưu khi chưa điền → có ít nhất một `role=alert`.
  - `test("/dashboard/songs bảng rỗng hiện 'Chưa có dữ liệu'")`.
- [ ] **Step 2: Chạy test** → FAIL.
- [ ] **Step 3: Chuyển các file.** Giữ nguyên `react-hook-form`, các rule validate, upload Firebase và gọi service.
- [ ] **Step 4: Chạy `npx playwright test`** → PASS.
- [ ] **Step 5: Commit** với message `feat(dashboard): trang quản trị dùng bộ component mới`.

---

### Task 13: Gỡ `lvq` và dọn dẹp

**Files:**
- Modify: `package.json`, `package-lock.json`, `src/assets/styles/global.scss` (xóa các khối theme cũ không còn dùng), `src/lib/index.js`
- Delete: `src/lib/lvq.config.js`
- Test: toàn bộ

- [ ] **Step 1: Chạy `grep -rnE "from ['\"]lvq['\"]" src`** → kết quả phải rỗng. Nếu còn file nào thì chuyển nốt.
- [ ] **Step 2: Gỡ gói.** Chạy `npm uninstall lvq`. Nếu Task 9 đã bỏ react-slick thì chạy thêm `npm uninstall react-slick slick-carousel`.
- [ ] **Step 3: Xóa cấu hình cũ.** Xóa `src/lib/lvq.config.js` và các export liên quan, xóa CSS theme cũ trong `global.scss` (chỉ những selector không còn được tham chiếu; kiểm tra bằng grep).
- [ ] **Step 4: Chạy `npm run build`** → "Compiled successfully" (cảnh báo eslint có từ trước được phép, không có lỗi).
- [ ] **Step 5: Chạy `CI=true npx react-scripts test --watchAll=false` và `npx playwright test`** → tất cả PASS.
- [ ] **Step 6: Tạo baseline ảnh.** Chạy `VISUAL=1 npx playwright test e2e/visual.spec.js --update-snapshots`, xem lại ảnh trong `e2e/__screenshots__/` và so với mockup D.
- [ ] **Step 7: Commit** với message `chore: gỡ lvq, dọn theme cũ, tạo baseline ảnh`.
