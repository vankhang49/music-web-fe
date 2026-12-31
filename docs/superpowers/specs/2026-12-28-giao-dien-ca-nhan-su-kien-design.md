# Giao diện cá nhân và gói giao diện sự kiện — thiết kế

Ngày: 2026-12-28. Repo FE `D:/music-web-fe`, BE worktree `D:/music-web-be-music-sources`, nhánh `feat/auto-sources`.

## Vì sao

Hiện giao diện chỉ lưu trên trình duyệt (`appTheme`, `appMode` trong localStorage), nên đổi máy là mất. Người dùng cũng chưa có chỗ nào để đổi ảnh đại diện hay ảnh nền.

Mục tiêu có hai phần:

- Người dùng tự trang trí trang nghe nhạc của mình, và lựa chọn đó đi theo tài khoản.
- Admin tạo được không khí theo dịp: Tết, Giáng sinh, ngày ra mắt album. Gói sự kiện tự áp dụng cho mọi người, có thông báo kèm theo, và luôn tắt được.

## Mục tiêu

1. **Giao diện cá nhân lưu theo tài khoản.** Gồm ảnh đại diện, ảnh nền, bộ màu (`THEMES`) và chế độ sáng/tối.
2. **Ảnh có hai cách cung cấp.** Tải lên (qua BE, lưu ở Cloudinary) hoặc dán link https.
3. **Gói sự kiện do admin quản lý.**
   - Gói có khoảng ngày, và tự áp dụng trong khoảng đó.
   - Gói gồm ảnh nền, khung ảnh đại diện và một bài hát sự kiện.
   - Người dùng được báo bằng popup và một thông báo ở chuông.
4. **Bài hát sự kiện tự vào danh sách phát.**
   - Bài được chèn ngay sau bài đang phát, không cắt ngang bài đó.
   - Bài phát từ lần tương tác đầu tiên của người dùng, mỗi người mỗi ngày một lần.
5. **Tắt được giao diện sự kiện**, theo hai mức: tắt riêng một gói, hoặc tắt mọi gói cho cả tài khoản.

## Không làm

- Gói sự kiện không đổi ảnh đại diện, không đổi bộ màu hay chế độ sáng/tối, không đổi ảnh bìa.
- Không có trình chỉnh màu tự do. Bộ màu vẫn là các `THEMES` sẵn có.
- Không có khung ảnh đại diện cá nhân. Khung chỉ đến từ sự kiện.
- Không xử lý ảnh trên BE (cắt, nén). Ảnh được lưu như khi tải lên.

## Những điều không được xảy ra

- Sự kiện ghi đè lựa chọn cá nhân. Tắt sự kiện hay hết hạn sự kiện thì giao diện phải trở về đúng như trước.
- Bài sự kiện cắt ngang bài đang nghe, hoặc phát nhiều lần trong một ngày.
- Lộ khoá Cloudinary ra FE, log hay commit.
- Ảnh của người này ghi đè hoặc xoá ảnh của người khác.
- Chữ trên ảnh nền khó đọc.

## Ràng buộc

- Khoá Cloudinary chỉ lấy từ biến môi trường `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Không commit, không in ra. Thiếu khoá thì API tải ảnh trả 503 kèm câu báo rõ ràng, còn phần dán link vẫn dùng được.
- Không thêm thư viện. BE gọi REST API của Cloudinary bằng HTTP client sẵn có, ký yêu cầu bằng SHA-1 theo tài liệu của Cloudinary. *(Quyết định của tôi: SDK Java của Cloudinary là một dependency mới.)*
- Ảnh tải lên phải thoả các điều sau:
  - Chỉ nhận JPG, PNG, WebP. Kiểm cả magic bytes, không chỉ đuôi file.
  - Ảnh đại diện tối đa 2 MB, ảnh nền tối đa 5 MB, ảnh của gói sự kiện tối đa 5 MB.
  - Thư mục theo chủ sở hữu: `music-web/users/{userId}/avatar|background` và `music-web/events/{eventId}`.
  - Đổi ảnh thì xoá ảnh cũ trên Cloudinary. Lỗi xoá chỉ ghi log, không làm hỏng lần lưu.
- Link dán vào chỉ nhận `https://`, tối đa 500 ký tự. Link dán thì không bị xoá trên Cloudinary.
- Mọi API ghi chỉ sửa dữ liệu của chính người gọi. API quản lý gói chỉ dành cho `ROLE_ADMIN`.

## Các cách đã cân nhắc

1. **Bảng riêng (đã chọn).**
   - `user_appearance` lưu giao diện của từng người, `event_themes` lưu các gói, và một bảng trạng thái theo người × gói.
   - FE có một bộ quản lý giao diện, quyết định theo thứ tự ưu tiên.
   - Ưu: dữ liệu rõ ràng, kiểm tra đầu vào dễ, dọn ảnh cũ dễ, trang admin đơn giản.
   - Nhược: nhiều bảng và API hơn.
2. **Một cột JSON trên `app_user`.**
   - Ít code BE hơn.
   - Nhưng khó kiểm tra đầu vào, khó dọn ảnh, khó thống kê ai đã tắt gói nào.

Người dùng chọn cách 1.

## Thiết kế

### Dữ liệu (BE)

**`user_appearance`** — mỗi người dùng một dòng, tạo khi lưu lần đầu.

| Cột | Ghi chú |
|---|---|
| `user_id` | PK, FK tới người dùng |
| `background_url` | null = không có ảnh nền |
| `background_public_id` | null nếu là link dán; dùng để xoá trên Cloudinary |
| `theme` | một trong `THEMES`; giá trị lạ thì coi là `default` |
| `mode` | `light`, `dark` hoặc null (theo hệ thống) |
| `events_enabled` | boolean, mặc định true |
| `updated_at` | |

Ảnh đại diện vẫn nằm ở `app_user.avatar` sẵn có, vì cột này đã được dùng khắp nơi (bình luận, menu). Thêm một cột mới `app_user.avatar_public_id` để biết ảnh nào cần xoá.

**`event_themes`** — các gói sự kiện.

| Cột | Ghi chú |
|---|---|
| `event_id` | |
| `name` | tối đa 100 ký tự |
| `message` | lời chào trong popup, tối đa 300 ký tự |
| `start_date`, `end_date` | `LocalDate`, tính cả hai đầu, theo giờ Việt Nam |
| `background_url`, `background_public_id` | bắt buộc có ảnh nền |
| `frame_url`, `frame_public_id` | khung ảnh đại diện (PNG nền trong suốt); không bắt buộc |
| `song_id` | bài hát sự kiện, FK tới `songs`, không bắt buộc |
| `enabled` | admin tạm tắt một gói mà không xoá |
| `notified_at` | thời điểm đã gửi thông báo chuông; null = chưa gửi |
| `created_at` | |

Hai gói đang bật không được trùng ngày. BE từ chối khi lưu (409) kèm tên gói bị trùng. *(Quyết định của tôi: mỗi ngày tối đa một gói, nên không phải xử lý chuyện gói nào thắng.)*

**`user_event_state`** — mỗi người dùng × mỗi gói một dòng, tạo khi cần.

| Cột | Ghi chú |
|---|---|
| `user_id`, `event_id` | khoá chính kép |
| `disabled` | người dùng tắt riêng gói này |
| `last_popup_date` | ngày gần nhất đã hiện popup |
| `last_song_date` | ngày gần nhất đã chèn bài sự kiện |

### API (BE)

Công khai:

- `GET /api/public/events/active` trả gói đang áp dụng hôm nay hoặc 204. Nội dung gồm `eventId`, `name`, `message`, `backgroundUrl`, `frameUrl` và `song`. `song` là `SongDTO` rút gọn, đủ để phát. Bài không còn phát được thì `song` là null.

Người dùng đã đăng nhập (`ROLE_LISTENER`, `ROLE_ASSISTANT`, `ROLE_ADMIN`):

- `GET /api/auth/me/appearance` trả `{avatarUrl, backgroundUrl, theme, mode, eventsEnabled, event}`.
  - `event` là gói đang áp dụng, kèm `disabled`, `popupDue` và `songDue` của người này. Nếu không có gói thì `event` là null.
  - `popupDue` / `songDue` = hôm nay chưa hiện popup / chưa chèn bài.
- `PUT /api/auth/me/appearance` với body `{theme, mode, eventsEnabled}`.
- `POST /api/auth/me/avatar` (multipart `file`) hoặc `PUT /api/auth/me/avatar` với body `{url}`. Cả hai trả `{avatarUrl}`.
- `DELETE /api/auth/me/avatar` gỡ ảnh đại diện.
- `POST`, `PUT`, `DELETE /api/auth/me/background`: giống ảnh đại diện.
- `PUT /api/auth/me/events/{eventId}` với body `{disabled}`: bật hoặc tắt riêng một gói.
- `POST /api/auth/me/events/{eventId}/seen` với body `{popup?: true, song?: true}`: ghi ngày hôm nay.

Admin:

- `GET /api/auth/admin/events`, `POST`, `PUT /{id}`, `DELETE /{id}`.
- `POST /api/auth/admin/events/{id}/background` và `/frame`: tải ảnh lên (multipart) hoặc dán link.
- Xoá một gói thì xoá luôn ảnh của gói trên Cloudinary và các dòng `user_event_state` của gói.

Mã lỗi:

- 400: dữ liệu sai, gồm loại file, kích thước, link không phải https, ngày bắt đầu sau ngày kết thúc. Kèm câu tiếng Việt cho người dùng.
- 409: gói trùng ngày.
- 503: chưa cấu hình Cloudinary.

Giới hạn multipart của Spring đặt 6 MB. Kiểm theo từng loại ảnh trong service.

### Thông báo chuông

Gửi qua `NotificationService.sendNotificationToAllUsers`, mỗi gói đúng một lần. Thời điểm gửi:

- khi admin lưu một gói đang bật mà hôm nay nằm trong khoảng ngày của nó;
- hoặc khi job hằng ngày (00:05 giờ Việt Nam) thấy gói bắt đầu hôm nay.

Gửi xong thì ghi `notified_at`, để không gửi lại.

### FE: bộ quản lý giao diện

Một `AppearanceProvider` bọc ngoài `ThemeProvider` hiện có. Nó quyết định giao diện như sau.

**Bộ màu và chế độ:**

- Đã đăng nhập: lấy từ tài khoản. Đổi thì lưu lên BE và đồng thời ghi localStorage, để lần tải sau không bị nháy.
- Khách: như hiện nay, chỉ dùng localStorage.
- Lần đầu đăng nhập mà tài khoản chưa có `user_appearance`: lấy lựa chọn đang có trong localStorage, lưu lên tài khoản. *(Quyết định của tôi: người dùng không mất lựa chọn họ đã làm trước khi có tính năng này.)*

**Ảnh nền:** lấy theo thứ tự ưu tiên sau.

1. Ảnh nền sự kiện, nếu có gói đang áp dụng, tài khoản không tắt sự kiện và gói không bị tắt riêng.
2. Ảnh nền cá nhân.
3. Không có ảnh nền.

Ảnh nền phủ toàn khung app (cố định, `object-cover`). Trên ảnh có một lớp phủ màu nền, mờ khoảng 70% ở chế độ sáng và 75% ở chế độ tối, để chữ và thẻ vẫn dễ đọc.

**Khung ảnh đại diện:** chỉ hiện khi sự kiện đang được áp dụng, theo đúng điều kiện ở mục ảnh nền.

- Khung là ảnh PNG đặt chồng lên ảnh đại diện tròn của chính người dùng, ở thanh bên và menu tài khoản.
- Ảnh đại diện ở bình luận của người khác không có khung. *(Quyết định của tôi.)*

**Khách:**

- Vẫn thấy ảnh nền sự kiện và popup.
- Trạng thái tắt gói, ngày đã xem popup và ngày đã phát bài được lưu trong localStorage, theo `eventId`.
- Khách không có ảnh đại diện nên không có khung.

### FE: popup và bài hát sự kiện

**Popup:**

- Hiện ở giữa màn hình, mỗi ngày một lần cho mỗi gói (`popupDue`).
- Nội dung gồm tên gói, `message`, ảnh nền thu nhỏ và hai nút "Tuyệt" và "Tắt giao diện sự kiện".
  - Nút "Tắt giao diện sự kiện" tắt riêng gói này (`disabled=true`).
- Popup không hiện nếu tài khoản tắt sự kiện hoặc gói đã bị tắt.
- Đóng popup thì gọi `seen {popup:true}`.

**Bài hát sự kiện:**

- Điều kiện:
  - gói có `song`;
  - sự kiện đang được áp dụng cho người này;
  - `songDue` là true.
- Popup đang mở thì chưa có gì được kích hoạt. Bấm "Tắt giao diện sự kiện" thì không bao giờ phát bài. Bấm "Tuyệt" hoặc đóng popup thì tính là lần tương tác đầu tiên. *(Quyết định của tôi.)*
- Bài người dùng tự chọn luôn được ưu tiên. *(Quyết định của tôi.)* Ở lần tương tác đầu tiên trong phiên (click hoặc phím bất kỳ):
  - Nếu chính lần tương tác đó bắt đầu phát một bài hay một danh sách (bấm nghe bài, album, playlist): bài người dùng chọn phát trước, bài sự kiện được chèn ngay sau.
    - Cách làm: chờ một nhịp sau sự kiện click rồi mới xem danh sách phát, để không bị `addSongList` của chính cú bấm đó ghi đè.
  - Đang có danh sách phát mà người dùng không chọn bài mới: chèn bài sự kiện ngay sau bài hiện tại.
    - Nếu bài đó đã nằm ngay sau rồi thì không chèn nữa.
    - Không đổi bài đang phát.
  - Danh sách trống và người dùng không chọn bài nào: đặt danh sách là `[bài sự kiện]` và bắt đầu phát. Lần tương tác này đã cho phép trình duyệt phát âm thanh.
- Lần sau người dùng thay cả danh sách (nghe album khác) thì bài sự kiện không được chèn lại trong ngày. Vì đã gọi `seen`, mỗi ngày chỉ có một lần chèn.
- Chèn xong thì gọi `seen {song:true}` và hiện một toast nhẹ: "Đã thêm bài của sự kiện vào danh sách phát".
- Bài có nguồn YouTube hay audio thì phát theo đúng đường phát hiện có.
- `PlayMusicContext` cần thêm một hàm `insertNext(song)` cho việc chèn.

### FE: nơi chỉnh

**Trang "Giao diện của tôi"** (`/me/appearance`), mở từ menu tài khoản. Trang gồm:

- ảnh đại diện: tải lên, dán link hoặc gỡ, có xem trước;
- ảnh nền: tương tự;
- bộ màu: dùng lại `ThemePicker`;
- chế độ sáng/tối;
- công tắc "Hiện giao diện sự kiện" (cả tài khoản);
- danh sách các gói người này đã tắt, kèm nút bật lại.

Khách mở trang này thì được chuyển sang đăng nhập. Modal chọn bộ màu hiện có vẫn giữ.

**Dashboard admin "Sự kiện"** (`/dashboard/events`):

- Danh sách gói gồm tên, khoảng ngày, trạng thái "Đang áp dụng / Sắp tới / Đã qua / Tạm tắt", nút sửa và nút xoá.
- Form gói gồm tên, lời chào, ngày bắt đầu và kết thúc, ảnh nền, khung (tải lên hoặc dán link), chọn bài hát từ DB (ô tìm bài sẵn có) và công tắc bật/tắt.
- Có xem trước khung trên một ảnh đại diện mẫu.

## Phần để người làm tự quyết

- Bố cục và kiểu dáng của trang "Giao diện của tôi", của form gói sự kiện và của popup. Theo bộ UI "Thẻ mềm" hiện có.
- Cách ký yêu cầu Cloudinary và cách đặt tên `public_id`, miễn là nằm trong đúng thư mục ở trên.
- Đặt tên class, hook và endpoint con, miễn là giữ được các hành vi ở trên.

## Kiểm tra trước khi xong

- Có test cho: ưu tiên sự kiện > cá nhân > mặc định; tắt gói; tắt mọi sự kiện; hết hạn gói.
- Bài sự kiện: không chèn hai lần trong một ngày; không cắt bài đang phát; danh sách trống thì phát sau tương tác đầu tiên.
- Kiểm tra ảnh tải lên: sai loại file, quá cỡ, link http, magic bytes giả. Không ai sửa được ảnh của người khác.
- Gói trùng ngày bị từ chối. Thông báo chuông chỉ gửi một lần.
- Chạy thật với tài khoản Cloudinary của người dùng: tải ảnh lên, đổi ảnh (ảnh cũ bị xoá), dán link.
