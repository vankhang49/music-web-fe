# Nguồn nhạc YouTube + Jamendo — Thiết kế

Ngày: 2026-12-24 · Trạng thái: chờ duyệt · Repo: FE `d:\music-web-fe`, BE `D:\music-web-be`

## 1. Mục đích và lý do

Firebase Storage đã khoá dự án vì dự án dùng gói Spark. Mọi link nhạc và ảnh trả về lỗi 402, nên app không phát được bài nào. Chủ dự án muốn deploy web nghe nhạc **không thương mại, để giải trí**, có nhiều bài, gồm cả V-pop.

Hướng giải quyết: không tự lưu file nữa. Bài hát lấy từ hai nguồn có API hợp lệ:

- **YouTube**: dùng trình phát nhúng chính thức, cho V-pop và nhạc nổi tiếng.
- **Jamendo**: nhạc Creative Commons, nghe trọn bài qua link MP3.

Ảnh cũng lấy từ API. Chức năng tải file lên bị bỏ hẳn.

## 2. Mục tiêu, không làm, phản mục tiêu

**Mục tiêu**
- Admin và trợ lý thêm bài YouTube bằng cách dán link. Thông tin bài (tên, thời lượng, ảnh, kênh) tự điền từ API.
- Admin và trợ lý tìm bài trên Jamendo ngay trong trang quản trị và nhập nhiều bài một lần. Nghệ sĩ và album được tạo tự động, không bị trùng.
- Người nghe phát được cả hai nguồn bằng cùng một bộ nút (phát/dừng, tua, âm lượng, bài trước/sau, lặp, trộn). Chuyển trang vẫn nghe liên tục.
- Lượt nghe, bảng xếp hạng, playlist, yêu thích và bình luận hoạt động như cũ với cả hai nguồn.
- Bỏ Firebase Storage khỏi FE. Firebase Auth (đăng nhập Google/Facebook) vẫn giữ.

**Không làm**
- Không tải file nhạc hoặc ảnh lên bất kỳ dịch vụ lưu trữ nào (R2, Cloudinary…). Có thể thêm sau.
- Không có ô tìm kiếm YouTube trong trang quản trị, vì tốn hạn mức (100 đơn vị mỗi lần tìm).
- Không tự lấy lời bài hát. Lời vẫn nhập tay.
- Không phát YouTube ở chế độ chỉ có tiếng hoặc chạy nền.

**Phản mục tiêu** (làm vậy là thất bại, dù chạy được)
- Ẩn hoặc thu khung YouTube xuống dưới 200×200, hoặc tách lấy riêng tiếng. Làm vậy là vi phạm điều khoản của YouTube.
- Dùng API không chính thức (Zing MP3, NhacCuaTui…) hoặc tải lại file từ YouTube.
- Để lộ khoá YouTube API ra trình duyệt.
- Nút phát hiển thị "đang phát" trong khi thực tế không phát được. Đây chính là lỗi "Uncaught NotSupportedError" hiện tại.

## 3. Ràng buộc

- **Khung YouTube:** luôn hiển thị, tối thiểu 200×200 px khi đang phát. Không phủ lớp nào lên khung, không sửa giao diện bên trong khung. Theo YouTube API Services, Required Minimum Functionality.
- **Jamendo:**
  - Miễn phí khi không dùng vào mục đích thương mại.
  - Phải ghi tên tác giả và hiện giấy phép của từng bài (trường `license_ccurl`).
  - Mọi lời gọi API cần `client_id`.
- **Bí mật nằm trong biến môi trường của BE:**
  - `YOUTUBE_API_KEY`: khoá YouTube Data API v3.
  - `JAMENDO_CLIENT_ID`.
  - Không commit, không in ra log.
- **Hạn mức YouTube Data API:** 10.000 đơn vị/ngày. Mỗi bài tốn khoảng 2 đơn vị: `videos.list` và `channels.list`, mỗi lệnh 1 đơn vị.
- **Thư viện:**
  - BE không thêm thư viện mới. Gọi HTTP bằng `RestClient` của Spring Boot 3.3, đã có trong spring-web.
  - FE không thêm gói npm. YouTube IFrame API được nạp bằng thẻ `<script src="https://www.youtube.com/iframe_api">` lúc chạy.
- **Quy tắc chung của dự án:**
  - Không đưa lời bài hát vào code, dữ liệu test hay ảnh chụp.
  - Giao diện viết tiếng Việt.
  - Giữ bộ `src/ui` "Thẻ mềm".
- **Quyền:** chỉ `ROLE_ADMIN` và `ROLE_ASSISTANT` được nhập và sửa bài, giống quyền quản lý nội dung hiện tại.

## 4. Các phương án đã cân nhắc

| Quyết định | Các lựa chọn | Đã chọn | Lý do |
|---|---|---|---|
| Nguồn nhạc | Firebase Blaze; Cloudflare R2; Audius; Jamendo; YouTube; Zing MP3 "lậu" | **YouTube + Jamendo** | Không thương mại. Jamendo hợp lệ nhưng không có V-pop. YouTube có V-pop chính thức. Zing lậu vi phạm bản quyền và hay hỏng. Blaze/R2 vẫn cần tự có file. |
| Ai gọi API ngoài | BE làm trung gian; FE gọi thẳng | **BE làm trung gian** | Giấu khoá, kiểm soát hạn mức, chỉ admin/trợ lý nhập được, dữ liệu chuẩn hoá một chỗ. |
| Vị trí khung YouTube | Cửa sổ nổi ở góc; chỉ phát trong "Đang phát"; thanh phát cao lên | **Cửa sổ nổi ở góc** | Nghe liên tục khi chuyển trang mà không chiếm chỗ cố định. |
| Dữ liệu cũ (38 bài, file trên Firebase) | Gắn lại nguồn; xoá hết; gắn lại có gợi ý | **Xoá hết, nhập lại** | Chủ dự án đánh giá dữ liệu cũ "khá rác". |
| Ảnh | Chỉ dán link; R2 cho ảnh; Cloudinary; lấy từ API | **Lấy từ API, bỏ tải ảnh lên** | YouTube và Jamendo có sẵn ảnh. Những chỗ còn thiếu được thay bằng ảnh ghép hoặc chữ cái đầu. |

## 5. Thiết kế

### 5.1 Dữ liệu (BE, `ddl-auto=update` tự thêm cột)

Thêm enum `MusicSource { YOUTUBE, JAMENDO }`.

- **`Song`**
  - Thêm `source` (enum, lưu dạng chuỗi, bắt buộc với bài mới).
  - Thêm `externalId` (varchar 64): mã video YouTube hoặc mã bài Jamendo.
  - Thêm `licenseUrl` (varchar 255, chỉ có với Jamendo).
  - Ràng buộc unique `(source, external_id)`.
  - `songUrl`:
    - Jamendo: lưu link MP3 trong trường `audio` mà API trả về.
    - YouTube: để `null`. FE dựng trình phát từ `externalId`.
  - `duration` và `coverImageUrl` lấy từ API.
- **`Artist`**
  - Thêm `source` (nullable; nghệ sĩ tạo tay thì để null).
  - Thêm `externalId`: mã nghệ sĩ Jamendo hoặc `channelId` YouTube.
  - Unique `(source, external_id)` khi có giá trị.
  - `avatar` lấy từ API.
- **`Album`**
  - Thêm `source` và `externalId`: mã album Jamendo, hoặc null với album tạo tay.
  - `coverImageUrl`: lấy từ Jamendo. Với album tạo tay, admin chọn ảnh bìa từ một bài trong album, hoặc dán link.
- **`Playlist.coverImageUrl`:** không bắt buộc nữa. FE tự ghép ảnh (xem 5.6).
- **DTO trả về cho FE:** thêm `source`, `externalId`, `licenseUrl` vào mọi DTO bài hát mà FE dùng. Cụ thể là `Song`, `SongOfArtistDTO`, `SongOfAlbumDTO`, top-100, top-3, gợi ý, mới phát hành, tìm kiếm, playlist.

### 5.2 Xoá dữ liệu cũ

Thêm file `scripts/reset-content.sql` vào repo BE. Chủ dự án tự chạy một lần sau khi BE mới đã thêm cột. Script không chạy tự động.

1. Hướng dẫn sao lưu trước: `mysqldump music-web > backup-truoc-reset.sql`.
2. Xoá theo thứ tự khoá ngoại:
   - các bảng cảm xúc bình luận (`comment_like`, `comment_heart`, `comment_haha`, `comment_wow`, `comment_dislike`, `comment_emotion`), rồi `comments`;
   - `user_notification`, `notification`;
   - `favorites`, `favorite_albums`, `favorite_artists`, `favorite_playlists`;
   - `song_listens`, `user_listens`;
   - `playlist_song`, `playlists`;
   - `song_genre`, `artist_song`, `songs`;
   - `artist_album`, `album_genre`, `albums`;
   - `artist_genre`, `artists`.
3. Giữ lại: `app_users`, `app_roles`, `user_role`, `genres`, `vip_packages`, `payments`, `refresh_tokens`.
4. Đặt `app_users.avatar = NULL` ở những dòng chứa `firebasestorage.googleapis.com`.
5. Chạy trong một transaction. Cuối script in số dòng còn lại của mỗi bảng.

### 5.3 API của BE (chỉ ADMIN và ASSISTANT)

Đặt dưới `/api/auth/import/**`. Thêm `hasAnyRole(ADMIN, ASSISTANT)` vào `SecurityConfiguration`, giống các API nội dung khác.

| API | Đầu vào | Đầu ra / Hành vi |
|---|---|---|
| `POST /api/auth/import/youtube/preview` | `{ url }`: link `youtube.com/watch?v=`, `youtu.be/`, `/shorts/`, `/embed/`, hoặc mã 11 ký tự | Gọi `videos.list` (`part=snippet,contentDetails,status`) và `channels.list` (`part=snippet`). Trả `{ videoId, title, durationSec, thumbnailUrl, channelId, channelTitle, channelAvatarUrl, alreadyImportedSongId }`. Trả **422** kèm lý do khi: link sai, video không tồn tại hoặc riêng tư, `status.embeddable=false`, hoặc bị chặn ở VN (`contentDetails.regionRestriction`). |
| `POST/PUT` API tạo/sửa bài hiện có | Thêm trường `source`, `externalId` | Với YOUTUBE, BE **gọi lại** `videos.list` để tự điền `duration` và `coverImageUrl`, không tin giá trị client gửi. Tạo hoặc gắn nghệ sĩ có `externalId = channelId` nếu admin chọn "dùng kênh làm nghệ sĩ". Trùng `(source, externalId)` thì trả **409**. |
| `GET /api/auth/import/jamendo/search?q=&page=` | Từ khoá, trang (20 bài mỗi trang) | Gọi `GET /v3.0/tracks` của Jamendo (`search`, `limit=20`, `offset`, `include=licenses`, `audioformat=mp32`). Trả danh sách `{ jamendoId, title, artistName, artistId, albumName, albumId, durationSec, imageUrl, audioUrl, licenseUrl, alreadyImported }`. |
| `POST /api/auth/import/jamendo` | `{ trackIds: string[], genreIds: number[] }` | Với mỗi bài: lấy lại thông tin từ Jamendo; tạo hoặc tìm nghệ sĩ theo mã Jamendo (avatar từ `/v3.0/artists`); tạo hoặc tìm album theo mã Jamendo (bìa từ API); tạo bài và gán thể loại. Bỏ qua bài đã có. Trả `{ created, skipped, failed: [{trackId, reason}] }`. |

Thiếu `YOUTUBE_API_KEY` hoặc `JAMENDO_CLIENT_ID` thì API tương ứng trả **503** "Chưa cấu hình …". Timeout gọi API ngoài là 5 giây. API ngoài lỗi thì trả **502** kèm thông báo tiếng Việt, không lộ khoá.

### 5.4 Bộ phát ở FE

**Hiện trạng:**
- `PlayMusicContext` giữ `audioRef` (một thẻ `<audio>` trong `AudioEngine`).
- `useAudioTime` đọc thời gian từ thẻ đó.
- `MiniPlayer` và `NowPlaying` đọc qua `useAudioTime`, điều khiển qua `toggleIsPlayingSong`.
- `PlayMusicFooter` đếm thời gian phát để gọi `updateListens`.

**Thiết kế mới:** một "bộ phát chung" gồm hai bộ chuyển (adapter) có cùng giao diện:

```
play(): Promise<void>   pause()   seek(giây)   setVolume(0..1)
currentTime   duration   paused
sự kiện: timeupdate, loadedmetadata, ended, play, pause, error
```

- **`AudioAdapter`:** bọc thẻ `<audio>` hiện có. Dùng cho bài Jamendo, hoặc bài có `songUrl` mà không có `source`.
- **`YouTubeAdapter`:**
  - Bọc `YT.Player`. Đổi bài bằng `loadVideoById`.
  - Thời gian được đọc định kỳ khoảng 250 ms bằng `getCurrentTime`/`getDuration` rồi phát thành sự kiện `timeupdate`.
  - `onStateChange` ánh xạ sang `play`, `pause`, `ended`.
  - `onError` (mã 2, 5, 100, 101, 150) ánh xạ sang `error`.
- **`PlayMusicContext`:**
  - Chọn adapter theo `song.source` của bài hiện tại.
  - Cung cấp `player`, tức adapter đang dùng, thay cho `audioRef`.
  - `toggleIsPlayingSong(true)` gọi `player.play()` và **bắt lỗi**. Khi lỗi (trừ AbortError): đặt `isPlayingSong=false` và hiện toast "Không phát được bài này".
  - `isPlayingSong` đồng bộ theo sự kiện `play`/`pause` thực tế của adapter.
- **`useAudioTime`, `MiniPlayer`, `NowPlaying`, `PlayMusicFooter`:** chuyển sang dùng `player`. Giao diện của chúng không đổi.
- **Lỗi khi đang phát** (bài bị gỡ, chặn nhúng): hiện toast, dừng phát, **không tự nhảy bài**, để tránh nhảy liên tục khi nhiều bài cùng lỗi.

**Khung YouTube nổi** (`YouTubeFrame`, luôn được gắn, ở cạnh `AudioEngine`):
- Chỉ hiện khi bài hiện tại là YOUTUBE.
- Vị trí mặc định: `position: fixed`, góc phải dưới, ngay trên thanh phát. Kích thước 224×224 trên máy tính, 200×200 trên điện thoại. Bo góc như thẻ, có bóng đổ.
- **Không di chuyển iframe trong cây DOM**, vì di chuyển sẽ làm iframe tải lại.
  - `NowPlaying` và thẻ phát ở trang chủ (`MiniPlayer variant="card"`) gắn một chỗ trống `<VideoSlot/>` vào vị trí ảnh bìa.
  - Khi có slot đang hiển thị, khung đo vị trí slot (dùng `ResizeObserver` và lắng nghe cuộn/đổi kích thước) rồi đặt chính nó phủ đúng lên slot.
  - Khi không có slot nào, khung về góc.
- Khung không có nút đóng. Muốn tắt thì dừng phát hoặc chuyển sang bài Jamendo; khung chỉ ẩn khi bài hiện tại không phải YouTube.
- **Thứ tự lớp** (quyết định của người viết):
  - Bình thường: khung nằm trên nội dung, dưới Modal và toast.
  - Khi `VideoSlot` nằm trong một Modal đang mở (trường hợp `NowPlaying`): khung được nâng lên ngay trên lớp Modal đó, vẫn dưới toast.
  - Khi đang có Modal khác không chứa slot (ví dụ menu bài hát, hộp thoại đăng nhập): khung vẫn ở dưới Modal đó.
- **Hình dạng slot trong `NowPlaying`** (quyết định của người viết):
  - `VideoSlot` là một **hình chữ nhật bên trong** ảnh bìa `CutFrame`, tránh hai góc chứa nút "Thu nhỏ" (trái trên) và nút phát (phải dưới). Không có nút nào đè lên khung video, đúng quy định của YouTube.
  - Các nút góc vẫn nằm ngoài khung.
  - Slot giữ tỉ lệ 16:9 hoặc vuông tuỳ chỗ, tối thiểu 200×200.
  - Ảnh bìa vẫn hiện quanh khung làm nền.
- **Bàn phím và bẫy focus của Modal:** khung YouTube dùng `controls=0`, nên người dùng điều khiển bằng các nút của app (phát, tua, âm lượng), vốn đã nằm trong Modal. Khung có `tabIndex=-1`, nên không cần đưa vào bẫy focus.

**Nạp YouTube IFrame API:** chỉ nạp khi lần đầu cần phát một bài YouTube. Dùng một promise duy nhất để không chèn script hai lần.

**Ghi nguồn:** `NowPlaying` hiện dòng nhỏ dưới tên bài.
- Bài Jamendo: "Nguồn: Jamendo · Giấy phép", có link tới `licenseUrl`.
- Bài YouTube: "Xem trên YouTube", có link tới video.

### 5.5 Trang quản trị

- **Thêm/sửa bài** (`SongCreate`): bỏ ô tải mp3 và ảnh. Thêm phần "Nguồn":
  - Tab **YouTube:** ô dán link và nút "Xem trước".
    - Hiện thumbnail, tên, thời lượng, kênh.
    - Tên bài được điền sẵn và sửa được.
    - Thời lượng và ảnh chỉ đọc, lấy từ API.
    - Có nút "Dùng kênh làm nghệ sĩ". Vẫn chọn hoặc thêm được nhiều nghệ sĩ.
    - Thể loại, album, lời bài hát nhập như cũ.
  - Tab **Jamendo:** chỉ để xem, vì bài Jamendo được thêm qua trang nhập.
  - Khi sửa bài: không đổi được nguồn, chỉ sửa tên, nghệ sĩ, thể loại, album, lời.
- **Trang mới "Nhập từ Jamendo"** (`/dashboard/import-jamendo`, có mục trong menu quản trị):
  - Ô tìm kiếm.
  - Bảng kết quả gồm: checkbox, ảnh, tên, nghệ sĩ, album, thời lượng, giấy phép, nhãn "Đã có", và nút nghe thử.
  - **Nút nghe thử** (quyết định của người viết):
    - Dùng **một thẻ `<audio>` riêng của trang nhập**, không đi qua bộ phát chung. Bài nghe thử chưa có trong DB (không có `songId`), nên không được đưa vào hàng đợi, thanh phát, yêu thích hay lượt nghe.
    - Khi bắt đầu nghe thử, nếu bộ phát chung đang phát thì tạm dừng nó.
    - Rời trang thì dừng nghe thử.
  - Có phân trang.
  - Chọn thể loại để gán, bấm "Nhập", rồi xem kết quả: số bài đã tạo, bỏ qua, lỗi.
- **Nghệ sĩ** (`ArtistCreate`) và **Album** (`AlbumCreate`): bỏ ô tải ảnh, thay bằng ô "Link ảnh" (không bắt buộc).
  - Nghệ sĩ: nếu tạo từ API thì ảnh đã có sẵn.
  - Album: thêm lựa chọn "Lấy ảnh bìa từ bài trong album".
    - Chỉ hiện khi **sửa** album đã có bài (quyết định của người viết).
    - Khi tạo mới, album chưa có bài nên chỉ có ô "Link ảnh".
    - Album chưa có ảnh thì FE dùng ảnh bìa của bài đầu tiên trong album, giống quy tắc playlist ở 5.6.
- **Ràng buộc dữ liệu cũ:**
  - Hiện `Song.songUrl`, `Artist.avatar` và `Album.coverImageUrl` đang có `@NotBlank`. Phải nới ra để cho phép trống.
  - `ddl-auto=update` không tự bỏ NOT NULL ở cột đã có. Script `reset-content.sql` (5.2) sẽ kèm các lệnh `ALTER TABLE … MODIFY … NULL` cần thiết.
- **Những chỗ còn đọc `audioRef`** cũng phải chuyển sang `player`: `LyricsPlay`, `SongCard`, `AlbumCard`, `Album`, `PlayQueue`, ngoài các component đã kể ở 5.4.
- **Danh sách bài:** thêm cột hoặc nhãn "Nguồn" (YouTube/Jamendo) và bộ lọc theo nguồn.
- **Xoá code:** `src/firebase/UploadImage.js`, `src/firebase/UploadMp3.js`, và phần `getStorage` trong `firebaseConfig.js`. Giữ Firebase Auth.

### 5.6 Ảnh thay thế khi không có

- **Bìa playlist không có `coverImageUrl`:** ghép 2×2 từ ảnh bìa 4 bài đầu. Ít hơn 4 bài thì dùng ảnh của bài đầu. Không có bài thì hiện ô nền có biểu tượng nốt nhạc, như `CoverImage` hiện tại.
- **Ảnh đại diện người dùng không có `avatar`:**
  - Hiện chữ cái đầu của họ tên trên nền `--acc`, chữ màu `--on-acc`.
  - Người đăng nhập Google/Facebook vẫn dùng ảnh mà luồng đăng nhập OAuth hiện tại đã lưu.
  - Bỏ mọi chỗ cho người dùng tải ảnh đại diện lên, nếu có.
- **Bài, album, nghệ sĩ có link ảnh hỏng:** `CoverImage` hiện ô thay thế khi ảnh lỗi, như hiện nay.

### 5.7 Kiểm thử

- **BE (JUnit + Mockito / `MockRestServiceServer`, không cần DB):**
  - Tách mã video từ mọi dạng link.
  - Đọc thời lượng ISO-8601 (`PT3M33S` → 213).
  - Các trường hợp 422 của preview: không nhúng được, riêng tư, bị chặn vùng.
  - Nhập Jamendo không tạo trùng nghệ sĩ, album, bài.
  - 409 khi trùng.
  - 503 khi thiếu khoá.
  - Phân quyền: người nghe gọi API nhập thì bị 403.
- **FE unit:**
  - `PlayMusicContext`: play bị từ chối thì đặt trạng thái dừng và hiện toast. Test này đã được viết dở trong `src/core/contexts/__tests__/PlayMusicContext.test.js` và sẽ được dùng lại.
  - `YouTubeAdapter` với `window.YT` giả: ánh xạ trạng thái, lỗi, kết thúc bài.
  - Chọn adapter theo `source`.
  - Ảnh ghép playlist.
- **FE E2E (Playwright):**
  - Không gọi mạng ra YouTube hay Jamendo. Chặn `**/iframe_api` và cung cấp một `YT` giả.
  - Kịch bản:
    - phát bài YouTube làm khung nổi hiện ≥200×200 ở góc;
    - mở "Đang phát" thì khung phủ đúng chỗ ảnh bìa;
    - chuyển trang vẫn đang phát;
    - chuyển sang bài Jamendo thì khung ẩn;
    - lỗi phát thì hiện toast và nút về trạng thái dừng;
    - trang nhập Jamendo: tìm, chọn, nhập, thấy kết quả.
  - Dữ liệu test dùng tên giả, không có lời bài hát.

## 6. Thứ tự triển khai đề xuất

0. BE: tạo worktree và nhánh `feat/music-sources` gộp `fix/fe-contract` với `fix/user-account` (xem mục 8). Test BE phải qua hết.
1. BE: thêm cột, enum, DTO.
2. BE: API YouTube preview và lưu bài YouTube.
3. BE: API Jamendo search và import.
4. BE: script `reset-content.sql`.
5. FE: bộ phát chung (AudioAdapter, sửa lỗi play bị từ chối).
6. FE: YouTubeAdapter và khung nổi cùng VideoSlot.
7. FE: trang quản trị (SongCreate, Nhập từ Jamendo, Nghệ sĩ/Album bỏ tải ảnh).
8. FE: ảnh thay thế (playlist, avatar), ghi nguồn, bỏ Firebase Storage.

## 7. Để người làm tự quyết

- Bố cục chi tiết của trang nhập Jamendo và tab nguồn, miễn theo bộ `src/ui`.
- Câu chữ thông báo lỗi cụ thể (tiếng Việt).
- Chu kỳ đọc thời gian YouTube (khoảng 250 ms là gợi ý).
- Tên lớp, tên file mới trong BE, theo quy ước package hiện có.

## 8. Rủi ro đã biết

- Nhiều MV của hãng đĩa chặn nhúng (lỗi 101/150). Bước preview sẽ chặn trước nhờ `status.embeddable`, nhưng một số video vẫn có thể bị chặn lúc phát.
- Trên điện thoại, bài YouTube dừng khi tắt màn hình. Bài Jamendo thì không.
- Link MP3 của Jamendo chứa `client_id`. Mã này vốn công khai theo thiết kế của Jamendo, không phải bí mật.
- Video hoặc bài bị gỡ ở nguồn thì bài trong DB thành bài hỏng. Lúc phát đã có toast. Danh sách bài trong trang quản trị có thể thêm nút "Kiểm tra lại nguồn" ở bước sau.
- **Nền của phần BE** (chủ dự án đã chọn):
  - Tạo nhánh BE mới `feat/music-sources` từ `fix/fe-contract`, rồi merge `fix/user-account` vào. Người làm tự xử lý xung đột và chạy lại toàn bộ test BE (`--tests`, không chạy contextLoads).
  - Làm trong một **worktree riêng**, ví dụ `D:\music-web-be-music-sources`, để không đụng các file chủ dự án đang sửa dở ở `D:\music-web-be`: `WebSocketBrokerConfig.java`, `WebSocketConfig.java`, `application.properties`.
  - `main` giữ nguyên.
  - Đây là bước 0 của thứ tự triển khai ở mục 6.
- **Nền của phần FE:** nhánh `feat/music-sources`, tạo từ `feat/password-reset`.
