# Nguồn nhạc tự động từ YouTube — Thiết kế

Ngày: 2026-12-26 · Nhánh: `feat/auto-sources` (FE `D:\music-web-fe`, BE `D:\music-web-be-music-sources`), tách từ `feat/music-sources` (chưa merge).

## 1. Ý định và lý do

Thêm từng bài thủ công quá mất thời gian: muốn có bài thì phải tạo nghệ sĩ, thể loại, ảnh, album trước. Người dùng muốn **app tự vận hành là chính**:
- App tự lấy danh sách bài từ YouTube qua API và chỉ lưu thông tin bài vào DB.
- Khi người dùng nghe trong app thì app ghi lượt nghe. Bảng xếp hạng của app tính từ lượt nghe đó, phần này **đã có sẵn** (bảng `user_listens` và trang BXH).

Trong lúc bàn thiết kế, tôi đã thử gọi API thật và thấy chất lượng của từng loại nguồn như sau:
- **`videos?chart=mostPopular&regionCode=VN&videoCategoryId=10`** chỉ trả 30 video và lẫn rất nhiều rác: mashup, remix TikTok, video câu view, nhạc thiếu nhi, đoạn cắt từ gameshow. **Không dùng.**
- **Playlist của kênh "YouTube Music Global Charts"** ("Top 100 Music Videos <Quốc gia>", 100 video mỗi playlist) sạch hơn nhiều, dù vẫn lẫn một ít bolero liên khúc, "MASHUP 500K" và bản live.
- **Kênh chính thức của ca sĩ** cho dữ liệu sạch nhất, nhưng sẽ bỏ lỡ nghệ sĩ mới.

Cách người dùng chọn là **kết hợp playlist bảng xếp hạng và kênh ca sĩ, cộng thêm bộ lọc chung**.

## 2. Mục tiêu, không làm, phải tránh

**Mục tiêu**
- Mỗi ngày BE tự cập nhật bài mới từ các nguồn đang bật, không cần ai thao tác.
- Mỗi bài được tạo đủ thông tin mà không cần nhập tay: tên bài, nghệ sĩ, thể loại, ảnh, thời lượng.
- Có trang Dashboard "Nguồn tự động" để xem trạng thái, bật/tắt, thêm/xoá nguồn và bấm "Cập nhật ngay".
- Có sẵn danh sách nguồn ban đầu (VPOP, KPOP, JPOP, US-UK) do người xây dựng lập bằng cách tra YouTube.

**Không làm**
- Không xoá bài đã rớt khỏi bảng xếp hạng. Thư viện chỉ lớn dần.
- Không tự động hoá Jamendo. Trang nhập Jamendo và thêm tay từng bài YouTube vẫn giữ nguyên.
- Không lưu lời bài hát.
- Không tạo album cho bài tự động (`album = null`).
- Không chạy nhiều instance BE: khoá đồng bộ chỉ cần trong một tiến trình.
- Không lọc khỏi danh sách hiển thị những bài có video đã bị gỡ. Chỉ đánh dấu (xem 5.7).

**Phải tránh**
- Thư viện đầy video không phải bài hát. Bộ lọc là phần cốt lõi, không được coi là phần phụ.
- Vượt quota YouTube Data API (10.000 đơn vị/ngày). **Không dùng `search.list`** (100 đơn vị mỗi lần) trong đồng bộ định kỳ.
- Vi phạm điều khoản YouTube: chỉ phát qua khung nhúng chính thức như hiện tại, không tải video về.
- Một nguồn lỗi làm hỏng cả lượt đồng bộ.

## 3. Ràng buộc

- Stack hiện có: Spring Boot 3.3 + Hibernate 6 + MySQL (`ddl-auto=update`, không có migration), React 18 CRA + bộ `src/ui`. **Không thêm thư viện mới.**
- Dùng `YOUTUBE_API_KEY` từ biến môi trường như hiện tại. Thiếu key thì bỏ qua đồng bộ, ghi log cảnh báo và không làm hỏng lúc khởi động.
- Tái dùng những gì đã có: `YouTubeClient`, `MusicSource.YOUTUBE`, ràng buộc duy nhất `(source, external_id)` trên `songs` và `artists`, `MusicImportService` (cách tìm/tạo nghệ sĩ theo kênh và lấy avatar kênh).
- Quyền: chỉ `ROLE_ADMIN` và `ROLE_ASSISTANT` được dùng các endpoint quản lý, giống các trang quản lý nội dung khác.
- **Điều khoản dữ liệu YouTube API:** dữ liệu API không phải mã định danh (tên, ảnh, thời lượng) không được giữ quá 30 ngày nếu không làm mới. Vì vậy cần bước làm mới (5.7).
- Múi giờ lịch chạy: `Asia/Ho_Chi_Minh`.

## 4. Các cách đã cân nhắc

| Cách | Ưu | Nhược | Kết quả |
|---|---|---|---|
| A. Chỉ playlist bảng xếp hạng | Không cần bảo trì, bài hot tự vào | Tên bài và nghệ sĩ lộn xộn hơn; kênh của hãng thành "nghệ sĩ" | — |
| B. Chỉ kênh ca sĩ do người xây dựng lập | Dữ liệu sạch, đúng nghệ sĩ | Bỏ lỡ ca sĩ mới; danh sách phải tự cập nhật | — |
| **C. Kết hợp A + B, thêm bộ lọc chung** | Bảng xếp hạng để phát hiện bài mới, kênh để bảo đảm chất lượng | Phần mã nhiều hơn một chút | **Người dùng chọn** |
| D. Danh sách thịnh hành `mostPopular` | Không cần cài đặt | Chỉ 30 video, rất nhiều rác (đã kiểm chứng) | Loại |

## 5. Thiết kế

### 5.1 Dữ liệu (BE)

Thêm entity mới **`FeedSource`**, bảng `feed_sources`:

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `feedSourceId` | Long, PK | |
| `type` | enum `PLAYLIST` \| `CHANNEL` | |
| `youtubeId` | varchar(64) | playlistId hoặc channelId (`UC…`) |
| `uploadsPlaylistId` | varchar(64), null | Chỉ dùng cho CHANNEL; lấy một lần qua `channels.list part=contentDetails` |
| `title` | varchar | Tên playlist hoặc kênh, lấy từ API |
| `genre` | ManyToOne `Genre` | VPOP / KPOP / JPOP / US-UK hoặc thể loại khác do admin chọn |
| `enabled` | boolean, mặc định true | |
| `initialized` | boolean | CHANNEL: đã lấy xong lô đầu (20 video) chưa |
| `lastSyncAt` | LocalDateTime, null | |
| `lastAddedCount` | int | Số bài thêm ở lần chạy gần nhất |
| `lastError` | varchar(500), null | Thông báo lỗi tiếng Việt của lần gần nhất; chạy thành công thì đặt lại null |
| `createdAt` | LocalDateTime | |

- Ràng buộc duy nhất: `(type, youtube_id)`.
- Bảng `songs` thêm hai cột:
  - `metadata_refreshed_at` (LocalDateTime, null);
  - `available` (boolean, mặc định true; dữ liệu cũ đọc null là true).

### 5.2 Gọi YouTube (mở rộng `YouTubeClient`)

Chỉ dùng các API rẻ (1 đơn vị mỗi lần gọi):
- `playlistItems.list part=contentDetails maxResults=50` (phân trang bằng `pageToken`) để lấy danh sách videoId.
- `videos.list part=snippet,contentDetails,status id=<tối đa 50 id>` để lấy chi tiết theo lô. Đây là bản lô của `fetchVideo` hiện có, dùng chung cách đọc trường.
- `channels.list part=snippet,contentDetails`:
  - theo `id=` hoặc `forHandle=@handle` để đọc link kênh;
  - lấy `relatedPlaylists.uploads` và avatar.
- `playlists.list part=snippet id=` để lấy tên playlist khi admin thêm nguồn.

Lỗi `quotaExceeded`/`dailyLimitExceeded` (403): dừng **cả lượt** đồng bộ, ghi `lastError` = "Hết hạn mức YouTube hôm nay" cho nguồn đang chạy, các nguồn chưa chạy giữ nguyên.

### 5.3 Đồng bộ một nguồn

- **PLAYLIST (bảng xếp hạng):**
  1. Đọc hết playlist, tối đa 200 mục.
  2. Bỏ các videoId đã có trong `songs` (source YOUTUBE).
  3. Lấy chi tiết theo lô, cho qua bộ lọc (5.4), rồi tạo bài (5.5).
- **CHANNEL:**
  - Đọc playlist uploads, mới nhất trước.
  - Lần đầu (`initialized=false`): xét 20 mục mới nhất, xong thì đặt `initialized=true`.
  - Các lần sau: đọc từng trang 50 mục và dừng khi gặp mục có `publishedAt` cũ hơn `lastSyncAt`. Tối đa 2 trang mỗi lượt.
  - Phần còn lại giống PLAYLIST.
- Mỗi bài lưu trong transaction riêng. Lỗi trùng do ràng buộc duy nhất thì bỏ qua bài đó.
- Một nguồn lỗi chỉ ghi `lastError` cho nguồn đó, các nguồn khác vẫn chạy.
- Kết quả mỗi nguồn: cập nhật `lastSyncAt`, `lastAddedCount`, `lastError`.

### 5.4 Bộ lọc (thuần, có test riêng)

Một video được nhận khi thoả **tất cả** điều kiện sau:
- `embeddable = true`, `privacyStatus = public`, không bị chặn ở VN, không phải livestream/premiere (`liveBroadcastContent` khác `none`).
- `90 ≤ duration ≤ 480` giây.
- Tiêu đề, không phân biệt hoa thường và có so khớp cả khi đã bỏ dấu tiếng Việt, **không** chứa:
  `mashup`, `remix`, `liên khúc`, `lk ` (từ đứng riêng), `nonstop`, `teaser`, `trailer`, `behind the scenes`, `making of`, `the making`, `reaction`, `#shorts`, `full album`, `1 hour`, `1 giờ`, `karaoke`, `beat`, `instrumental`, `mv making`, `m/v making`, `mv behind`, `dance practice`, `recap`, `vlog` (bổ sung khi tra nguồn thật).
  - Mọi từ khoá đều so theo **từ hoặc cụm từ nguyên vẹn**, không so chuỗi con. Ví dụ bài "Making My Way" của Sơn Tùng M-TP vẫn được nhận. *(Tôi quyết định)*
  - Không loại theo chữ `playlist` hay `making` đứng riêng, vì dễ loại nhầm bài thật. *(Tôi quyết định)*
  - "BTS" là tên nhóm nhạc nên **không** được nằm trong danh sách loại.
- Danh sách từ khoá để trong cấu hình (`app.feed.exclude-keywords`), có giá trị mặc định như trên.
- Loại tiêu đề câu view, xét trên tên bài đã làm sạch (mục 5.5): dài hơn `app.feed.max-title-length` ký tự (mặc định 80), hoặc có từ 4 vế mô tả (mỗi vế từ 2 từ) nối bằng dấu gạch mà không vế nào là ca sĩ đã biết.

### 5.5 Tạo bài tự động

- **Nghệ sĩ:**
  1. Nguồn CHANNEL: nghệ sĩ chính là kênh đó, tìm hoặc tạo theo `(YOUTUBE, channelId)`. Tên kênh được làm sạch: bỏ đuôi ` Official`, `VEVO`, ` - Topic`, `Official Channel`. Avatar lấy từ kênh. Ngoại lệ: nếu kênh thuộc danh sách kênh của hãng (bước 2) thì xử lý như video trong playlist, không lấy kênh làm ca sĩ.
  2. Nguồn PLAYLIST:
     - nếu kênh sở hữu video đã là một nghệ sĩ trong DB thì dùng nghệ sĩ đó;
     - **chỉ tách tên ca sĩ từ tiêu đề** khi một trong hai điều kiện sau đúng *(tôi quyết định, vì tiêu đề V-pop hay có dạng `TÊN BÀI - CA SĨ`, tách bừa sẽ lưu tên bài thành nghệ sĩ)*:
       - kênh thuộc danh sách kênh của hãng;
       - một vế tách được khớp với tên một nghệ sĩ đã có trong DB.

       Tách theo **luật khớp nghệ sĩ đã biết** trước: vế nào khớp nghệ sĩ có sẵn thì vế đó là ca sĩ, vế còn lại là tên bài. Chỉ với kênh của hãng mới dùng mẫu `ARTIST - TITLE` khi không vế nào khớp;
     - nếu kênh thuộc **danh sách kênh của hãng** (cấu hình `app.feed.label-channels`, mặc định gồm HYBE LABELS, SMTOWN, JYP Entertainment, YG ENTERTAINMENT, 1theK (원더케이), Stone Music Entertainment, Warner Music, Universal Music, Sony Music…; người xây dựng hoàn thiện danh sách khi tra nguồn; Vie Channel - MUSIC bị loại vì tiêu đề dạng "TÊN BÀI - CA SĨ" làm đảo tên) **hoặc** tiêu đề có dạng tách được tên ca sĩ, thì tách tên ca sĩ từ tiêu đề rồi tìm hoặc tạo nghệ sĩ theo **tên**, không phân biệt hoa thường. Nghệ sĩ này có `source = YOUTUBE`, `externalId = null`, ảnh để trống;
     - các trường hợp còn lại: dùng kênh làm nghệ sĩ như ở bước 1.
  4. **Gộp nghệ sĩ trùng người** *(tôi quyết định)*: trước khi tạo nghệ sĩ mới theo kênh, tìm theo **tên đã làm sạch**, không phân biệt hoa thường và có bỏ dấu.
     - Nếu tìm thấy một nghệ sĩ chưa gắn kênh (`externalId = null`), gắn `source = YOUTUBE`, `externalId = channelId` và avatar vào bản ghi đó thay vì tạo mới.
     - Nghệ sĩ đã gắn một kênh khác thì không gộp.
     - Ví dụ: "Sơn Tùng M-TP" tạo từ playlist sẽ được gắn vào kênh "Sơn Tùng M-TP Official".
  3. Cách tách tên ca sĩ từ tiêu đề: thử lần lượt các mẫu sau và lấy mẫu đầu tiên khớp:
     - `ARTIST - TITLE`;
     - `ARTIST 'TITLE'` hoặc `ARTIST "TITLE"`;
     - `ARTIST | TITLE | …`;
     - `[MV] ARTIST _ TITLE` hoặc `[MV] ARTIST - TITLE`;
     - `ARTIST (…) 'TITLE'`.

     Phần `ft.`/`feat.`/`x` phía sau tên ca sĩ chính không tạo thêm nghệ sĩ, chỉ để lại trong tên bài. Không tách được thì dùng kênh.
- **Tên bài:** làm sạch tiêu đề:
  - bỏ phần tên ca sĩ đã tách;
  - bỏ các đoạn trong `()`, `[]` hoặc sau `|` có chứa: official, mv, m/v, music video, visualizer, lyric video, lyrics, audio, performance, 4k, prod., album, track no;
  - bỏ dấu nháy bao quanh và khoảng trắng thừa.

  Nếu làm sạch xong mà rỗng thì giữ tiêu đề gốc. Hàm này thuần và có bộ test dùng đúng các tiêu đề thật đã thấy ở mục 1.
- **Thể loại** là thể loại của nguồn. **Ảnh** là thumbnail của video (lấy ảnh lớn nhất có). **Thời lượng** lấy từ API.
- **Chống trùng phiên bản** *(tôi quyết định)*: nếu đã có bài cùng nghệ sĩ chính và cùng **tên đã chuẩn hoá** (bỏ dấu, chữ thường, bỏ khoảng trắng thừa) thì bỏ qua video mới. Bài nhập trước được giữ, để lượt nghe không bị chia ra giữa bản MV, lyric, audio và performance.
- Các trường còn lại: `album = null`, `lyrics = null`, `songUrl = null`, `source = YOUTUBE`, `externalId = videoId`, `dateCreate = now`, `metadataRefreshedAt = now`.
- Seed sẵn bốn thể loại `VPOP`, `KPOP`, `JPOP`, `US-UK` nếu chưa có, so tên không phân biệt hoa thường.

### 5.6 Lịch chạy

- Bật `@EnableScheduling`. Lịch chạy là `@Scheduled(cron = "${app.feed.cron}", zone = "Asia/Ho_Chi_Minh")`, trong đó `app.feed.cron=${FEED_CRON:0 */5 * * * *}`.
  - **Hiện tại mặc định chạy mỗi 5 phút**, theo yêu cầu của người dùng khi đang tự test.
  - Khi dùng thật thì đặt `FEED_CRON="0 0 3 * * *"` để chạy mỗi ngày lúc 3 giờ.
- **Chạy khi khởi động:** sau `ApplicationReadyEvent`, chạy bất đồng bộ một lượt. Có cấu hình `app.feed.run-on-startup=${FEED_RUN_ON_STARTUP:true}`; mặc định là luôn chạy, không cần điều kiện 24 giờ.
- **Làm mới dữ liệu (5.7) chỉ chạy tối đa một lần mỗi 24 giờ**, kể cả khi lịch chạy dày hơn. Mốc thời gian lưu trong bộ nhớ, khởi động lại thì chạy lại.
- **Quota khi chạy mỗi 5 phút:** mỗi lượt tốn khoảng 1 đơn vị cho mỗi kênh, 2 đơn vị cho mỗi playlist, cộng thêm chi tiết cho video mới. Với khoảng 80 kênh thì mỗi lượt cần khoảng 100 đơn vị, tức khoảng 29.000 đơn vị/ngày, **vượt hạn mức 10.000**.
  - Khi hết hạn mức, lượt chạy dừng và ghi lỗi "Hết hạn mức YouTube hôm nay" (5.2), các lượt sau cũng dừng ngay cho tới khi hạn mức được đặt lại (0 giờ giờ Thái Bình Dương).
  - App vẫn phát nhạc bình thường. Nhưng vì dùng chung key, việc **xem trước hoặc thêm tay bài YouTube trong Dashboard cũng lỗi** cho tới khi hạn mức được đặt lại. Đây là chi phí chấp nhận được khi đang test.
  - Mỗi lần nhận `quotaExceeded`, service ghi nhớ trong bộ nhớ và bỏ qua các lượt tiếp theo trong 1 giờ, để không tốn công gọi API vô ích.
- **Khoá:** chỉ một lượt chạy tại một thời điểm (`AtomicBoolean` trong service). Bấm "Cập nhật ngay" khi đang chạy thì trả 409 "Đang cập nhật, thử lại sau".
- Thứ tự trong một lượt: các nguồn đang bật, PLAYLIST trước rồi CHANNEL, sau đó làm mới dữ liệu (5.7).
- Ước tính quota mỗi ngày:
  - 4 playlist × 2 trang = 8 đơn vị;
  - khoảng 80 kênh × 1–2 = khoảng 160 đơn vị;
  - chi tiết video theo lô cộng phần làm mới: dưới 100 đơn vị.

  Tổng **dưới 300 đơn vị/ngày**.

### 5.7 Làm mới dữ liệu (điều khoản 30 ngày)

- Mỗi lượt lấy tối đa 500 bài YOUTUBE có `metadataRefreshedAt` null hoặc cũ hơn 25 ngày, gọi `videos.list` theo lô 50.
- Video còn hợp lệ: cập nhật tên (chỉ khi bài do đồng bộ tự tạo, xem bên dưới), ảnh, thời lượng; đặt `metadataRefreshedAt = now`, `available = true`.
- Video không còn, chuyển sang riêng tư, hoặc không cho nhúng: đặt `available = false`. Không xoá bài vì còn lượt nghe, yêu thích, playlist.
- Để không ghi đè tên bài admin đã sửa tay: bảng `songs` thêm cột `auto_imported` (boolean). Đồng bộ đặt cột này là `true`, và **admin sửa bài qua API sửa bài thì đặt lại `false`**. Chỉ bài `auto_imported = true` mới được cập nhật tên.
- FE hiện chưa lọc bài `available = false` (xem "Không làm"). API trả trường này để dùng sau.

### 5.7b Bài bị admin xoá không quay lại *(tôi quyết định)*

- Thêm bảng `blocked_videos` gồm `video_id` (PK, varchar 64) và `blocked_at`.
- Khi xoá một bài có `source = YOUTUBE`, ghi `externalId` của bài vào bảng này.
- Đồng bộ bỏ qua các videoId có trong bảng.
- Thêm tay từng bài YouTube thì **không** bị chặn. Nếu admin thêm lại một video đã chặn, video đó được bỏ khỏi bảng.

### 5.8 API quản lý (BE)

Prefix `/api/auth/feed-sources`, quyền ADMIN và ASSISTANT:

| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/` | Danh sách nguồn (tất cả trường ở 5.1, kèm `genreName`) |
| POST | `/` | Body `{ url, genreId }`. Đọc URL ra loại và id (xem dưới), gọi API lấy tên/uploads, lưu. Trùng thì 409 "Nguồn này đã có". URL không hợp lệ thì 400 "Link không phải kênh hoặc playlist YouTube" |
| PATCH | `/{id}` | Body `{ enabled?, genreId? }` |
| DELETE | `/{id}` | Xoá nguồn. **Không xoá bài đã nhập** |
| POST | `/sync` | Chạy một lượt đồng bộ bất đồng bộ, trả 202. Đang chạy thì trả 409 |
| GET | `/sync/status` | `{ running, lastRunAt, lastRunAdded }` để FE hỏi định kỳ khi đang chạy |

Cách đọc URL:
- có `list=PL…`/`OL…`/`RD…` thì là PLAYLIST. Playlist mix `RD…` thì từ chối với lỗi 400;
- `/channel/UC…` thì là CHANNEL;
- `/@handle` thì là CHANNEL (dùng `forHandle`);
- link `youtu.be` hoặc `watch?v=` không có `list=` thì là lỗi 400.

Lỗi dùng chung kiểu `{ "message": "…" }` như các endpoint nhập nhạc hiện có.

### 5.9 Nguồn ban đầu (seed)

- File `src/main/resources/feed-sources-seed.json`: danh sách `{ type, youtubeId, genre, title }`. **Chỉ nạp khi bảng `feed_sources` đang rỗng**, lúc khởi động.
- Nội dung do người xây dựng lập **một lần lúc làm**, bằng cách tra YouTube (được dùng `search.list` ở bước này vì chỉ chạy một lần). Phải kiểm channelId thật và kênh là kênh chính thức:
  - **PLAYLIST:**
    - Top 100 Music Videos Vietnam `PL4fGSI1pDJn4FPCRZtojwqQro5GPY6cuV`, gán VPOP;
    - Top 100 Music Videos South Korea `PL4fGSI1pDJn5S09aId3dUGp40ygUqmPGc`, gán KPOP;
    - Top 100 Music Videos Japan `PL4fGSI1pDJn5FhDrWnRp2NLzJCoPliNgT`, gán JPOP;
    - playlist "Top 100 Music Videos United States" của cùng kênh "YouTube Music Global Charts", gán US-UK. Cần tra id; nếu không có bản Music Videos thì dùng `PL4fGSI1pDJn6O1LS0XSdF3RyO0Rq_LDeI` (Top 100 Songs United States).
  - **CHANNEL:** khoảng 15–20 kênh chính thức cho mỗi thể loại, gồm những kênh người dùng đã nêu: Sơn Tùng M-TP Official, Negav, Quốc Thiên Official, Justin Bieber, Camila Cabello (người dùng gõ "Carmila Libero", tôi hiểu là Camila Cabello). Phần còn lại là các ca sĩ đang hot, người xây dựng chọn dựa trên chính các playlist bảng xếp hạng ở trên.

### 5.10 FE — trang "Nguồn tự động"

- Route `/dashboard/feed-sources`. Thêm mục vào thanh trái của Dashboard, cùng nhóm với "Nhập từ Jamendo". Chỉ hiện cho ADMIN và ASSISTANT, giống các trang nội dung khác.
- Dùng bộ `src/ui` và `DashboardParts` theo đúng phong cách các trang Dashboard hiện có.
- Nội dung trang:
  - bảng các cột Nguồn (tên + link mở YouTube), Loại, Thể loại, Lần cập nhật (thời gian, "+N bài", lỗi màu đỏ nếu có) và công tắc Bật;
  - nút xoá có hộp xác nhận "Xoá nguồn này? Bài đã nhập vẫn giữ lại.";
  - nút **"+ Thêm nguồn"** mở hộp thoại gồm ô link và chọn thể loại, hiện lỗi của BE nếu có;
  - nút **"Cập nhật ngay"**. Đang chạy thì nút bị vô hiệu kèm chữ "Đang cập nhật…"; FE hỏi `/sync/status` mỗi 3 giây cho tới khi xong, xong thì tải lại bảng và toast "Đã thêm N bài mới".
- Nếu BE chưa có `YOUTUBE_API_KEY`, trang hiện thông báo lấy từ lỗi 503 hiện có.

```
Nguồn tự động                          [+ Thêm nguồn]  [Cập nhật ngay]
┌──────────────────────────────┬────────┬───────┬────────────────┬─────┐
│ Nguồn                        │ Loại   │ T.loại│ Lần cập nhật   │ Bật │
├──────────────────────────────┼────────┼───────┼────────────────┼─────┤
│ Top 100 MV Vietnam           │Playlist│ VPOP  │ 26/12 03:00 +12│  ●  │
│ Sơn Tùng M-TP Official       │ Kênh   │ VPOP  │ 26/12 03:00 +0 │  ●  │
│ HYBE LABELS                  │ Kênh   │ KPOP  │ Hết hạn mức…   │  ○  │
└──────────────────────────────┴────────┴───────┴────────────────┴─────┘
```

## 6. Kiểm thử

- **BE (JUnit5/Mockito, theo kiểu test hiện có):**
  - bộ lọc (5.4) và hàm làm sạch tên / tách nghệ sĩ (5.5), dùng các tiêu đề thật ở mục 1;
  - service đồng bộ với `YouTubeClient` giả: nguồn lỗi không chặn nguồn khác, hết quota thì dừng lượt, kênh lần đầu lấy 20 video, lần sau dừng ở `lastSyncAt`, không tạo trùng;
  - khoá chạy đồng thời;
  - controller: quyền truy cập, các mã lỗi 400/409/202, đọc URL;
  - làm mới dữ liệu (5.7).
  - Chỉ chạy bằng lệnh test có bộ lọc `--tests` như các task trước.
- **FE:** Jest cho trang (bảng, thêm, bật/tắt, xoá, cập nhật ngay và hỏi trạng thái) và e2e Playwright có mock API.
- **Kiểm chứng thật** (sau khi xong code, trên DB local): bấm "Cập nhật ngay" và xem số bài thêm, xem mẫu tên bài và nghệ sĩ, phát thử vài bài.

## 7. Phần để người xây dựng quyết định

- Tên class, package (gợi ý `service/feed`) và cách chia file.
- Danh sách kênh cụ thể trong seed và danh sách kênh của hãng, theo các tiêu chí ở 5.5 và 5.9.
- Chi tiết regex làm sạch tên và tách nghệ sĩ, miễn là bộ test tiêu đề thật đạt.
- Cách hiển thị bảng trên mobile (theo mẫu các bảng Dashboard khác).
