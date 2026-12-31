# Giao diện cá nhân và gói sự kiện — kế hoạch

> **Cho agent thực thi:** BẮT BUỘC dùng superpowers:subagent-driven-development, hoặc superpowers:executing-plans. Các bước dùng checkbox (`- [ ]`).

**Mục tiêu:**
- Giao diện (ảnh đại diện, ảnh nền, bộ màu, chế độ sáng/tối) lưu theo tài khoản, ảnh lưu trên Cloudinary.
- Admin tạo gói sự kiện tự áp dụng theo ngày, gồm nền, khung ảnh đại diện và bài hát. Có popup và thông báo; người dùng tắt được.

**Kiến trúc:**
- BE (Spring Boot) thêm 3 bảng: `user_appearance`, `event_themes`, `user_event_state`.
- BE có một client REST tự ký để gọi Cloudinary, không dùng SDK.
- FE thêm `AppearanceProvider`, quyết định theo thứ tự: sự kiện > cá nhân > mặc định. Popup và bài hát sự kiện là hai phần riêng. Admin có trang dashboard để quản lý gói.

**Công nghệ:** Spring Boot 3.3, JPA/MySQL, RestClient · React 18 CRA, Tailwind, bộ `src/ui`, Jest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-28-giao-dien-ca-nhan-su-kien-design.md`. Plan này chỉ là luận giải cho spec, nên mọi điểm chưa rõ đều theo spec.

## Ràng buộc chung

- **Repo:** BE ở `D:/music-web-be-music-sources`, FE ở `D:/music-web-fe`, cả hai trên nhánh `feat/auto-sources`.
- **Không thêm thư viện.** Gọi Cloudinary bằng bean `RestClient` sẵn có (`externalRestClient`) và tự ký bằng SHA-1.
- **Khoá Cloudinary** chỉ lấy từ biến môi trường `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Không commit, không log, không in. Thiếu khoá thì API tải ảnh trả 503 với câu `Chưa cấu hình nơi lưu ảnh, hãy dán link ảnh`.
- **Kiểm ảnh:**
  - Chỉ nhận JPG, PNG, WebP, xác định bằng magic bytes.
  - Ảnh đại diện tối đa 2 MB; ảnh nền, nền sự kiện và khung sự kiện tối đa 5 MB.
  - Multipart của Spring tối đa 6 MB.
- **Thư mục trên Cloudinary:** `music-web/users/{userId}/avatar`, `music-web/users/{userId}/background`, `music-web/events/{eventId}`.
- **Đổi ảnh thì xoá ảnh cũ.** Chỉ xoá khi ảnh cũ có `public_id`, vì link người dùng dán vào không bao giờ bị xoá. Xoá lỗi thì chỉ ghi log.
- **Link dán:** phải bắt đầu bằng `https://`, dài tối đa 500 ký tự.
- **Ngày:** dùng múi giờ `Asia/Ho_Chi_Minh`, tính cả ngày đầu lẫn ngày cuối.
- **Quyền:** API `/api/auth/me/**` chỉ sửa dữ liệu của người đang gọi, lấy từ `GetCurrentUser.fromSecurityContext()`. API `/api/auth/admin/events/**` chỉ dành cho `ROLE_ADMIN`.
- **Giá trị cho phép:** `theme` thuộc `default`, `theme_1`, `theme_2`, `theme_3`, `theme_4`; giá trị lạ thì lưu là `default`. `mode` thuộc `light`, `dark` hoặc `null`.
- **FE:**
  - Không stage `.env` hay `.idea/workspace.xml`. `git add` theo đường dẫn cụ thể, không dùng stash.
  - Playwright chạy với `E2E_PORT=3100`.
- **BE:**
  - Chỉ chạy test bằng `--tests`. Không bao giờ chạy `contextLoads`.
  - Không mở `application.properties` của repo `D:/music-web-be`.
  - Không mở các file trong `firebase-key`.

## Điểm cần soi khi review

1. **Ngày cuối của gói, giờ Việt Nam:** gói vẫn áp dụng tới hết 23:59 ngày `end_date`. Sang ngày hôm sau thì giao diện tự trở về giao diện cá nhân. Test ở Task 3 và Task 4.
2. **Bài sự kiện bị xoá hoặc không phát được:** `song` là null, FE không chèn gì và không lỗi. Test ở Task 3 và Task 6.
3. **Đổi ảnh qua lại giữa hai cách:** ảnh tải lên rồi đổi sang link thì ảnh cũ bị xoá. Link rồi đổi sang ảnh tải lên thì không xoá gì. Test ở Task 2.
4. **Đang có sự kiện mà người dùng đổi bộ màu:** bộ màu cá nhân vẫn được lưu. Tắt sự kiện thì nền trở về đúng ảnh nền cá nhân. Test ở Task 4.
5. **Tải lại trang hoặc mở tab thứ hai trong cùng ngày:** không hiện popup lần hai và không chèn bài lần hai, vì ngày đã xem được lưu trên server. Test ở Task 6.

---

### Task 1: BE — client Cloudinary và luật kiểm ảnh

**Files:**
- Tạo `service/external/CloudinaryClient.java`, `service/external/CloudinaryProperties.java` (`@ConfigurationProperties("app.cloudinary")`: `cloudName`, `apiKey`, `apiSecret`).
- Tạo `service/image/ImageKind.java`, `service/image/ImageRules.java`, `service/image/UploadedImage.java`.
- Sửa `application.properties` của worktree. Thêm:
  - `app.cloudinary.cloud-name=${CLOUDINARY_CLOUD_NAME:}`, tương tự cho `api-key` và `api-secret`;
  - `spring.servlet.multipart.max-file-size=6MB`;
  - `spring.servlet.multipart.max-request-size=6MB`.
- Test: `CloudinaryClientTest` (dùng `MockRestServiceServer` hoặc RestClient giả, theo kiểu của `ITunesClientTest`), `ImageRulesTest`.

**Interfaces — Produces:**
- `record UploadedImage(String url, String publicId)`
- `enum ImageKind { AVATAR(2 MB), BACKGROUND(5 MB), EVENT(5 MB) }`, có `long maxBytes()`.
- `ImageRules.validate(byte[] data, ImageKind kind)`: lỗi thì ném `ExternalApiException(400, ...)`.
- `ImageRules.link(String url) -> String`: trả url đã trim. Lỗi thì ném 400.
- `CloudinaryClient.isConfigured()`
- `CloudinaryClient.upload(byte[] data, String folder) -> UploadedImage`: chưa cấu hình thì ném `ExternalApiException(503, ...)`.
- `CloudinaryClient.delete(String publicId)`: bỏ qua nếu null, không bao giờ ném lỗi.

- [ ] **Bước 1: Viết test trước.**
  - Magic bytes:
    - JPG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF....WEBP` → hợp lệ;
    - GIF và text đổi đuôi → 400 `Chỉ nhận ảnh JPG, PNG hoặc WebP`;
    - AVATAR 2 MB + 1 byte → 400 `Ảnh quá lớn (tối đa 2 MB)`;
    - BACKGROUND 5 MB + 1 byte → 400 `Ảnh quá lớn (tối đa 5 MB)`.
  - `link`:
    - `http://x` → 400 `Link ảnh phải bắt đầu bằng https:// và dài tối đa 500 ký tự`;
    - 501 ký tự → cũng câu đó;
    - `" https://a/b.png "` → `"https://a/b.png"`.
  - `upload`:
    - gửi POST tới `https://api.cloudinary.com/v1_1/{cloud}/image/upload` với `api_key`, `timestamp`, `folder`, `signature`;
    - `signature = sha1hex("folder=<f>&timestamp=<t>" + secret)`;
    - đọc `secure_url` và `public_id` trong phản hồi.
  - `delete`:
    - gửi POST tới `/image/destroy` với `signature = sha1hex("public_id=<id>&timestamp=<t>" + secret)`;
    - phản hồi 500 thì không ném lỗi.
  - Chưa cấu hình → `upload` ném 503 với đúng câu trong Ràng buộc chung. Không có log hay message nào chứa `apiSecret`.
- [ ] **Bước 2:** Chạy `--tests '*CloudinaryClientTest' --tests '*ImageRulesTest'` → FAIL (biên dịch lỗi).
- [ ] **Bước 3:** Viết code. Cho `timestamp` lấy từ `Clock` tiêm vào, để test cố định được.
- [ ] **Bước 4:** Chạy lại → PASS.
- [ ] **Bước 5:** Commit `feat(image): client Cloudinary tự ký và luật kiểm ảnh`.

### Task 2: BE — giao diện của tôi

**Files:**
- Tạo `entities/UserAppearance.java`, bảng `user_appearance`, cột như spec.
- Sửa `entities/permission/AppUser.java`: thêm `avatarPublicId` (`avatar_public_id`).
- Tạo `repository/UserAppearanceRepository.java`.
- Tạo `service/appearance/AppearanceService.java`, `dto/appearance/AppearanceDTO.java`, `dto/appearance/AppearanceRequest.java`.
- Tạo `controller/auth/MeAppearanceRestController.java` (`/api/auth/me`).
- Sửa `config/SecurityConfiguration.java`: `/api/auth/me/**` cần `authenticated()`.
- Test: `AppearanceServiceTest` (Mockito) và `MeAppearanceEndpointTest` (theo kiểu `CatalogSearchEndpointTest`/`SecurityConfigurationTest`).

**Interfaces — Produces:**
- `AppearanceDTO(String avatarUrl, String backgroundUrl, String theme, String mode, boolean eventsEnabled, boolean saved, ActiveEventDTO event)`.
  - `saved=false` nghĩa là chưa có dòng `user_appearance`; FE dùng cờ này để chép lựa chọn trong localStorage lên tài khoản.
  - `event` luôn null ở task này. Task 3 điền vào.
- `AppearanceRequest(String theme, String mode, Boolean eventsEnabled)`: trường null thì giữ nguyên.
- Endpoint:
  - `GET /api/auth/me/appearance` và `PUT /api/auth/me/appearance`;
  - `POST /api/auth/me/{avatar|background}` (multipart `file`), trả `{"url": ...}`;
  - `PUT /api/auth/me/{avatar|background}` với body `{"url": ...}`, trả `{"url": ...}`;
  - `DELETE /api/auth/me/{avatar|background}`, trả 204.
- `AppearanceService.view(AppUser) -> AppearanceDTO`. Task 3 sẽ bọc thêm phần sự kiện.

- [ ] **Bước 1: Viết test trước.**
  - Tải ảnh đại diện mới: lưu `avatar` và `avatarPublicId`, rồi `delete` public id cũ.
  - Ảnh cũ là link dán (publicId null): không gọi `delete`.
  - Từ ảnh tải lên đổi sang link: `delete` public id cũ, `avatarPublicId` thành null.
  - `DELETE`: xoá trên Cloudinary nếu có public id, rồi đặt null.
  - Ảnh nền làm y hệt, với thư mục `music-web/users/{id}/background`.
  - `PUT appearance`:
    - `theme:"xyz"` → lưu `default`;
    - `mode:"blue"` → 400;
    - trường null thì không đổi giá trị đang có.
  - Endpoint:
    - không đăng nhập → 401;
    - `userId` gửi trong body bị bỏ qua, luôn dùng người đang đăng nhập;
    - file 3 MB cho avatar → 400 với câu trong `ImageRules`.
- [ ] **Bước 2:** Chạy `--tests '*AppearanceServiceTest' --tests '*MeAppearanceEndpointTest' --tests '*SecurityConfigurationTest'` → FAIL.
- [ ] **Bước 3:** Viết code. Lỗi trả về theo cách `ExternalApiException` đang làm, body có `message`.
- [ ] **Bước 4:** Chạy lại → PASS.
- [ ] **Bước 5:** Commit `feat(appearance): giao diện theo tài khoản, ảnh đại diện và ảnh nền`.

### Task 3: BE — gói sự kiện

**Files:**
- Tạo `entities/EventTheme.java` (`event_themes`), `entities/UserEventState.java` (`user_event_state`, khoá kép `@EmbeddedId UserEventStateId`).
- Tạo các repository tương ứng.
- Tạo `service/event/EventThemeService.java`, `service/event/EventThemeJob.java`, `service/event/EventDates.java` (`today()` theo `Asia/Ho_Chi_Minh`).
- Tạo `dto/event/ActiveEventDTO.java`, `dto/event/EventThemeRequest.java`, `dto/event/EventThemeAdminDTO.java`.
- Tạo `controller/auth/EventThemeAdminRestController.java` (`/api/auth/admin/events`) và `controller/publicController/EventThemePublicRestController.java` (`/api/public/events`).
- Sửa `MeAppearanceRestController`: thêm `PUT /api/auth/me/events/{eventId}` và `POST /api/auth/me/events/{eventId}/seen`.
- Sửa `AppearanceService.view`: điền `event`.
- Sửa `SecurityConfiguration`: `/api/auth/admin/events/**` dùng `hasRole(ADMIN)`.
- Test: `EventThemeServiceTest`, `EventThemeEndpointTest`. Thêm các JPQL mới vào `FeedRepositoryQueriesTest.declaredQueriesAreValid`.

**Interfaces:**
- Consumes: `CloudinaryClient`, `ImageRules`, `ImageKind.EVENT` (Task 1); `AppearanceService.view` (Task 2); `INotificationService.sendNotificationToAllUsers(Notification)`; `ConvertEntityToDTO.convertToSongDTO`.
- Produces:
  - `ActiveEventDTO(Long eventId, String name, String message, String backgroundUrl, String frameUrl, SongDTO song, Boolean disabled, Boolean popupDue, Boolean songDue)`.
    - Bản công khai có ba trường cuối là null.
    - `song` là null khi bài không còn hoặc không phát được. Dùng cùng luật "phát được" với `DiscoveryService`; nếu luật đó đang là hàm riêng thì tách ra dùng chung.
  - `GET /api/public/events/active`: trả 200 kèm `ActiveEventDTO`, hoặc 204.
  - `PUT /api/auth/me/events/{id}` với body `{"disabled": bool}`.
  - `POST /api/auth/me/events/{id}/seen` với body `{"popup": bool?, "song": bool?}`, trả 204.
  - Admin:
    - `GET /api/auth/admin/events` trả `EventThemeAdminDTO[]`, sắp theo `startDate` giảm dần;
    - `POST` và `PUT /{id}` nhận `EventThemeRequest(name, message, startDate, endDate, backgroundUrl?, frameUrl?, songId?, enabled)`;
    - `DELETE /{id}` trả 204;
    - `POST /{id}/{background|frame}` (multipart) và `PUT /{id}/{background|frame}` với body `{"url"}`.
  - `EventThemeService.activeOn(LocalDate) -> Optional<EventTheme>`: gói phải đang bật, có `start <= day <= end`, và có `backgroundUrl`.

- [ ] **Bước 1: Viết test trước.**
  - `activeOn`:
    - đúng ngày `endDate` → có gói;
    - `endDate + 1` → rỗng;
    - gói tắt → rỗng;
    - chưa có ảnh nền → rỗng.
  - Kiểm dữ liệu khi lưu:
    - `startDate > endDate` → 400 `Ngày bắt đầu phải trước hoặc trùng ngày kết thúc`;
    - `name` rỗng hoặc dài hơn 100 ký tự → 400;
    - `message` dài hơn 300 ký tự → 400.
  - Trùng ngày với một gói khác đang bật → 409 `Trùng ngày với gói "<tên>"`. Khi sửa thì bỏ qua chính gói đang sửa. Gói đang tắt thì không bị tính là trùng.
  - Thông báo chuông:
    - lưu gói đang bật, có ảnh nền, hôm nay nằm trong khoảng ngày, `notifiedAt` null → gọi `sendNotificationToAllUsers` một lần, rồi đặt `notifiedAt`;
    - lưu lại lần nữa → không gửi;
    - `EventThemeJob.run()` (cron `0 5 0 * * *`, zone `Asia/Ho_Chi_Minh`) gửi cho gói bắt đầu hôm nay mà chưa gửi.
  - Nội dung thông báo: `title` = tên gói, `content` = message, `urlImage` = ảnh nền, `path` = `/`.
  - `view` của một người dùng:
    - chưa có state → `disabled=false`, `popupDue=true`, `songDue=true`;
    - sau `seen {popup:true}` → `popupDue=false`, `songDue` vẫn true;
    - `disabled=true` thì vẫn trả gói, kèm `disabled=true`.
  - Bài sự kiện bị xoá hoặc không phát được → `song` null.
  - Xoá gói → `delete` cả hai public id và xoá mọi `user_event_state` của gói.
  - Endpoint:
    - người dùng không phải admin gọi `/api/auth/admin/events` → 403;
    - khách gọi `/api/public/events/active` → 200 hoặc 204.
- [ ] **Bước 2:** Chạy `--tests '*EventTheme*' --tests '*AppearanceServiceTest' --tests '*FeedRepositoryQueriesTest' --tests '*SecurityConfigurationTest'` → FAIL.
- [ ] **Bước 3:** Viết code.
- [ ] **Bước 4:** Chạy lại → PASS.
- [ ] **Bước 5:** Commit `feat(event): gói giao diện sự kiện, thông báo một lần, trạng thái theo người dùng`.

### Task 4: FE — service và `AppearanceProvider`

**Files:**
- Tạo `src/core/services/AppearanceService.js`, `src/core/appearance/resolve.js`, `src/core/appearance/guestEventState.js`, `src/core/contexts/AppearanceContext.js`.
- Tạo `src/ui/shell/AppBackground.jsx`.
- Sửa `src/ui/primitives/Misc.jsx`: `Avatar` nhận thêm prop `frameUrl`.
- Sửa `src/App.js`: bọc `AppearanceProvider` bên trong `ThemeProvider` và `AuthProvider`.
- Sửa `LayoutHome.jsx` và `LayoutDashboard.jsx`: render `AppBackground`.
- Sửa `AppShell` (`Rail`) và `DashboardShell`: avatar nhận `frameUrl`.
- Test: `src/core/appearance/__tests__/resolve.test.js`, `src/core/contexts/__tests__/AppearanceContext.test.jsx`, `src/ui/__tests__/primitives.test.jsx` (thêm ca).

**Interfaces — Produces:**
- `AppearanceService` (dùng `axiosClient` cho `/api/auth`, `axios` + `BASE_URL` cho public). Các hàm lỗi đều ném ra để giao diện báo lỗi:
  - `getMyAppearance()`, `saveMyAppearance({theme, mode, eventsEnabled})`;
  - `uploadImage(kind, file)`, `setImageLink(kind, url)`, `removeImage(kind)`, với `kind` là `"avatar"` hoặc `"background"`;
  - `setEventDisabled(eventId, disabled)`, `markEventSeen(eventId, {popup, song})`.
- `getActiveEvent()`: lỗi hoặc 204 thì trả `null`.
- `resolveAppearance({personalBackground, event, eventsEnabled}) -> {backgroundUrl, frameUrl, eventActive}`.
  - `eventActive = Boolean(event) && eventsEnabled && !event.disabled`.
- `guestEventState`:
  - `get(eventId) -> {disabled, popupDate, songDate}`;
  - `set(eventId, patch)`;
  - lưu trong localStorage với key `eventState:<eventId>`.
- `useAppearance()` trả các trường sau:
  - `status`: `"loading"` hoặc `"ready"`.
  - `appearance`: dữ liệu `AppearanceDTO`, hoặc null với khách.
  - `event`
  - `eventActive`, `backgroundUrl`, `frameUrl`
  - `popupDue`, `songDue`: với khách thì so ngày trong `guestEventState` với hôm nay theo giờ máy.
  - `saveSettings(partial)`, `setEventDisabled(disabled)`, `markSeen({popup, song})`
  - `refresh()`
  - `setAvatarUrl(url)`: dùng sau khi đổi ảnh. Hàm này cũng cập nhật `user.avatar` trong `AuthContext` nếu có cách cập nhật, nếu không thì gọi `refresh` của auth.

- [ ] **Bước 1: Viết test trước.**
  - Thứ tự ưu tiên của `resolve`:
    - có sự kiện và chưa tắt → nền và khung lấy theo sự kiện;
    - `eventsEnabled=false` → nền cá nhân, không có khung;
    - `event.disabled` → nền cá nhân;
    - không có sự kiện và không có nền cá nhân → `backgroundUrl` null.
  - Đăng nhập lần đầu, `saved=false`: gọi `saveMyAppearance` với `theme`/`mode` đang có trong `ThemeProvider`.
  - `saved=true` và tài khoản có `theme:"theme_2"`: `ThemeProvider` chuyển sang `theme_2`.
  - Đổi bộ màu khi sự kiện đang áp dụng → `saveMyAppearance` được gọi với theme mới. Sau đó tắt sự kiện thì `backgroundUrl` về nền cá nhân.
  - Khách: không gọi API `/me`; `setEventDisabled(true)` ghi vào localStorage; `eventActive=false`.
  - Ngày cuối, giả lập đồng hồ: chuyển sang ngày hôm sau rồi gọi `refresh()` → API không trả gói → `eventActive=false`.
  - `Avatar` có `frameUrl` → render thêm `img[data-avatar-frame]` với `aria-hidden`, nằm chồng lên avatar.
  - `AppBackground` có url → render ảnh phủ kín, kèm lớp `data-bg-overlay`.
- [ ] **Bước 2:** Chạy Jest các file trên → FAIL.
- [ ] **Bước 3:** Viết code.
  - Lớp phủ dùng màu `var(--bg)`, độ mờ 70% ở chế độ sáng và 75% ở chế độ tối.
  - `AppBackground` đặt `fixed inset-0 -z-10` và có `pointer-events-none`.
  - Lưu theme/mode lên tài khoản sau khi người dùng ngừng đổi 500 ms, và chỉ khi đã đăng nhập và đã đồng bộ xong lần đầu.
- [ ] **Bước 4:** Chạy Jest toàn bộ và build → PASS.
- [ ] **Bước 5:** Commit `feat(appearance): bộ quản lý giao diện, nền và khung ảnh đại diện`.

### Task 5: FE — trang "Giao diện của tôi"

**Files:**
- Tạo `src/pages/Appearance/MyAppearance.jsx` và `src/components/Appearance/ImageField.jsx` (tải lên / dán link / gỡ, có xem trước).
- Sửa `src/routes/index.js`: thêm `/me/appearance` với `private: true`.
- Sửa `src/components/Modal/ModalUserAccess.jsx`: thêm mục "Giao diện của tôi", bấm vào thì điều hướng tới trang và đóng modal.
- Test: `src/pages/Appearance/__tests__/MyAppearance.test.jsx`, `e2e/appearance.spec.js` (dùng apiMock).

**Interfaces — Consumes:** `useAppearance()`, `AppearanceService` (Task 4), `ThemePicker`, `ModeToggle`.

- [ ] **Bước 1: Viết test trước.**
  - Chọn file PNG cho ảnh đại diện → gọi `uploadImage("avatar", file)`, ảnh xem trước đổi sang url trả về.
  - Chọn file lớn hơn 2 MB → báo `Ảnh quá lớn (tối đa 2 MB)` ngay trên FE, không gọi API.
  - Ảnh nền thì giới hạn là 5 MB.
  - Dán `http://...` → báo lỗi và không gọi API.
  - Dán `https://...` → gọi `setImageLink`.
  - Lỗi 503 → hiện `message` của server, đó là câu về Cloudinary.
  - Gỡ ảnh → gọi `removeImage`.
  - Công tắc "Hiện giao diện sự kiện" → gọi `saveSettings({eventsEnabled:false})`.
  - Gói hiện tại đang bị tắt → có nút "Bật lại" → gọi `setEventDisabled(false)`.
  - Khách mở `/me/appearance` → chuyển sang `/login`. Đây là hành vi của `PrivateRoute`.
  - e2e: mở menu tài khoản → bấm "Giao diện của tôi" → thấy trang → đổi bộ màu → mock nhận `PUT /me/appearance`.
- [ ] **Bước 2:** Chạy Jest → FAIL.
- [ ] **Bước 3:** Viết code. Bố cục theo bộ UI "Thẻ mềm". Ô chọn file nhận `accept="image/jpeg,image/png,image/webp"`.
- [ ] **Bước 4:** Chạy Jest, Playwright và build → PASS.
- [ ] **Bước 5:** Commit `feat(appearance): trang Giao diện của tôi`.

### Task 6: FE — popup sự kiện và bài hát sự kiện

**Files:**
- Tạo `src/components/Event/EventPopup.jsx` và `src/core/appearance/useEventSong.js`.
- Sửa `src/core/contexts/PlayMusicContext.js`: thêm `insertNext(song)`.
- Sửa `LayoutHome.jsx`: render `EventPopup` và gọi `useEventSong`.
- Test: `src/components/Event/__tests__/EventPopup.test.jsx`, `src/core/appearance/__tests__/useEventSong.test.jsx`, thêm ca cho `insertNext` trong test của PlayMusicContext, và `e2e/event-theme.spec.js`.

**Interfaces:**
- Consumes: `useAppearance()` với các trường `event`, `eventActive`, `popupDue`, `songDue`, `setEventDisabled`, `markSeen` (Task 4); `usePlayMusic()`.
- Produces: `insertNext(song) -> "inserted" | "started" | "skipped"`.
  - Danh sách trống → đặt `[song]`, chuyển tới chỉ số 0 và bật phát. Trả `"started"`.
  - Bài ngay sau bài hiện tại đã cùng `songId` → không làm gì, trả `"skipped"`.
  - Các trường hợp còn lại → chèn vào chỉ số `songIndexList + 1`, không đổi bài đang phát. Trả `"inserted"`.

- [ ] **Bước 1: Viết test trước.**
  - Popup:
    - hiện khi `eventActive && popupDue`;
    - có tên gói và message;
    - bấm "Tuyệt" → `markSeen({popup:true})`;
    - bấm "Tắt giao diện sự kiện" → `setEventDisabled(true)` và `markSeen({popup:true})`;
    - `eventActive=false` → không hiện.
  - `useEventSong`:
    - popup đang mở → click không chèn bài;
    - bấm "Tắt giao diện sự kiện" → không bao giờ chèn;
    - bấm "Tuyệt" → tính là tương tác đầu tiên; danh sách trống thì phát `"started"`.
  - Click đầu tiên là cú bấm nghe một album (trong cùng nhịp click, `addSongList([a, b])` rồi `changeSongIndex(0)`) → sau đó danh sách là `[a, sự kiện, b]`, `a` được phát.
  - Đang có danh sách và click không chọn bài → chèn sau bài hiện tại.
  - Sau khi chèn: gọi `markSeen({song:true})` một lần và toast `Đã thêm bài của sự kiện vào danh sách phát`. Click lần hai không làm gì.
  - Không chèn bài khi `songDue=false`, `event.song` null hoặc `eventActive=false`.
  - e2e (apiMock trả gói có bài):
    - vào trang chủ thì popup hiện; bấm "Tuyệt"; bấm vào vùng trống → thanh phát hiện tên bài sự kiện;
    - tải lại trang, mock trả `popupDue:false` và `songDue:false` → không còn popup.
- [ ] **Bước 2:** Chạy Jest → FAIL.
- [ ] **Bước 3:** Viết code.
  - Lắng nghe `pointerdown` và `keydown` ở pha capture trên `document`.
  - Xử lý trong `setTimeout(0)`, rồi đọc danh sách phát mới nhất qua ref, để không bị `addSongList` của chính cú click ghi đè.
- [ ] **Bước 4:** Chạy Jest, Playwright và build → PASS.
- [ ] **Bước 5:** Commit `feat(event): popup sự kiện và bài hát sự kiện vào danh sách phát`.

### Task 7: FE — dashboard quản lý gói sự kiện

**Files:**
- Tạo `src/core/services/EventAdminService.js`.
- Tạo `src/pages/Dashboard/Event/EventList.jsx` và `src/pages/Dashboard/Event/EventForm.jsx`. Form này dùng cho cả tạo và sửa.
- Sửa `src/routes/index.js`: thêm `/dashboard/events`, `/dashboard/event-create`, `/dashboard/event-update/:id`, đều `private`.
- Sửa menu của `LayoutDashboard`: thêm mục "Sự kiện", chỉ admin mới thấy, theo cách mục "Bài đã chặn" đang làm.
- Test: `src/pages/Dashboard/Event/__tests__/EventList.test.jsx`, `EventForm.test.jsx`.

**Interfaces — Consumes:** các API admin của Task 3; `ImageField` (Task 5); ô tìm bài DB mà form album đang dùng.

- [ ] **Bước 1: Viết test trước.**
  - Danh sách hiện nhãn trạng thái theo ngày hôm nay: "Đang áp dụng", "Sắp tới", "Đã qua"; gói có `enabled:false` hiện "Tạm tắt".
  - Tạo gói:
    - lưu xong thì chuyển sang trang sửa;
    - ở trang sửa mới tải được ảnh nền và khung, vì ảnh cần `eventId`.
  - Form:
    - ngày bắt đầu sau ngày kết thúc → báo lỗi, không gọi API;
    - server trả 409 → hiện `message` của server;
    - chọn bài → `songId` được gửi đi;
    - xem trước khung trên một avatar mẫu khi có `frameUrl`.
  - Xoá gói: hỏi xác nhận trước, đồng ý thì gọi `DELETE`, rồi gói biến khỏi danh sách.
- [ ] **Bước 2:** Chạy Jest → FAIL.
- [ ] **Bước 3:** Viết code.
- [ ] **Bước 4:** Chạy Jest, Playwright và build → PASS.
- [ ] **Bước 5:** Commit `feat(dashboard): quản lý gói giao diện sự kiện`.
