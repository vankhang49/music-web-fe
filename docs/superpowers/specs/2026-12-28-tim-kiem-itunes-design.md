# Tìm bài ngoài hệ thống qua iTunes, lấy bản phát từ YouTube khi bấm nghe

Ngày: 2026-12-28. Nhánh: tiếp trên `feat/auto-sources` (FE `D:\music-web-fe`, BE worktree `D:\music-web-be-music-sources`), vì tính năng dùng lại `ITunesClient`, `ITunesMatcher` và tác vụ gom album chưa merge.

## 1. Mục đích

Hiện ô tìm kiếm ở trang chính và trang quản lý bài hát trong Dashboard chỉ tìm trong DB. Người dùng tìm bài chưa có thì không thấy gì và rời đi.

Người dùng muốn: khi tìm, ngoài kết quả trong DB còn thấy bài từ kho nhạc bên ngoài; bấm nghe bài nào thì hệ thống tìm bản phát trên YouTube, lưu bài vào DB rồi phát. Kho nhạc vì vậy lớn lên theo đúng thứ người dùng tìm, tăng tương tác.

## 2. Mục tiêu, ngoài phạm vi, điều không được xảy ra

**Mục tiêu**
- Tìm trên kho iTunes (miễn phí), hiện tối đa 10 bài chưa có trong DB, dưới kết quả DB.
- Người đã đăng nhập bấm nghe một bài iTunes: BE tìm video YouTube phù hợp, lưu bài (kèm ca sĩ, thể loại, album, ảnh bìa, ngày phát hành), rồi FE phát ngay.
- Khách vẫn thấy kết quả iTunes; bấm nghe thì được nhắc đăng nhập.
- Dashboard: tìm trong danh sách bài, có thêm mục kho nhạc với nút "Thêm vào hệ thống" (không phát).

**Ngoài phạm vi**
- Tìm album hay ca sĩ trên iTunes (chỉ tìm bài).
- Nghe thử đoạn 30 giây của iTunes.
- Tìm trực tiếp trên YouTube (đã cân nhắc, loại vì hạn mức, xem mục 4).

**Không được xảy ra**
- Lưu nhầm bản live, cover, reaction, karaoke thay cho bản gốc.
- Một người bấm liên tục làm cạn hạn mức YouTube của cả hệ thống, hoặc làm đồng bộ nguồn tự động ngừng.
- Tạo bài trùng (cùng video hoặc cùng bài iTunes).
- Gõ từng ký tự mà mỗi ký tự là một lượt gọi iTunes.

## 3. Ràng buộc

- YouTube Data API: `search.list` tốn 100 đơn vị, `videos.list` 1 đơn vị; hạn mức 10.000/ngày, dùng chung với đồng bộ nguồn tự động.
- iTunes Search API: không cần khoá, khoảng 20 lượt/phút; tác vụ gom album đang gọi 1 lượt mỗi 3,5 giây (khoảng 17/phút). Hai bên dùng chung giới hạn này.
- Không thêm thư viện mới. Khoá API chỉ lấy từ biến môi trường.
- Không dùng API không chính thức của Zing MP3.

## 4. Các cách đã cân nhắc

- **A. Tìm thẳng trên YouTube.** Kết quả giống YouTube, có cả bài chỉ đăng trên YouTube. Loại vì mỗi lượt tìm 100 đơn vị, cả hệ thống chỉ khoảng 100 lượt tìm/ngày.
- **B. Tìm trên iTunes, chỉ tìm YouTube khi bấm nghe (đã chọn).** Tìm miễn phí, có sẵn tên chuẩn, ca sĩ, album, ảnh bìa, năm. Hạn mức chỉ tốn cho bài thật sự được nghe, và chỉ một lần cho mỗi bài. Đổi lại: không có bài không phát hành chính thức; lần nghe đầu chờ khoảng 1 giây.

Người dùng chọn B, và chọn bắt đăng nhập khi bấm nghe bài mới.

## 5. Luồng người dùng

**Trang chính (ModalSearch)**
```
Kết quả trong hệ thống
  ▶ Bình Yên — Vũ., Binz
Thêm từ kho nhạc
  ▶ Lạ Lùng — Vũ.          Lạ Lùng · 2018
  ▶ Đông Kiếm Em — Vũ.     … · 2015
```
- Mục "Thêm từ kho nhạc" gọi sau khi người dùng ngừng gõ 600 ms và từ khoá có ít nhất 2 ký tự. Trong lúc chờ hiện skeleton nhỏ.
- Bấm một dòng:
  - chưa đăng nhập → thông báo "Đăng nhập để nghe bài này" và mở trang đăng nhập;
  - đã đăng nhập → dòng hiện trạng thái đang tải → phát bài khi BE trả về; lỗi thì toast theo mục 6.4.
- Đi kèm sửa một lỗi có sẵn: kết quả loại `song` trong ModalSearch đang dẫn tới `/albums/{songId}`. Bấm bài trong DB phải phát bài đó.

**Dashboard, trang danh sách bài hát**
- Ô tìm vẫn lọc bài trong DB như cũ. Bên dưới bảng có mục "Thêm từ kho nhạc" với cùng dữ liệu, mỗi dòng có nút "Thêm vào hệ thống". Bấm xong dòng đổi thành "Đã thêm" và bảng tải lại.

## 6. Thiết kế BE

### 6.1 Tìm trong kho iTunes
- `GET /api/public/search/catalog?keyword=` → `List<CatalogTrackDTO>`.
- `CatalogTrackDTO`: `itunesTrackId`, `title`, `artistName`, `albumTitle` (đã bỏ đuôi " - Single"/" - EP"), `albumType`, `artworkUrl` (600x600), `releaseYear`, `durationSec`, `genreName` (đã ánh xạ, mục 6.3).
- Gọi iTunes `country=VN`, `limit=10`. Bỏ các bài đã có trong DB: trùng `itunesTrackId`, hoặc cùng khoá tên bài và một khoá ca sĩ theo quy tắc của `ITunesMatcher`.
- Cache theo từ khoá đã chuẩn hoá trong 10 phút (bộ nhớ, tối đa 500 mục).
- Từ khoá dưới 2 ký tự trả danh sách rỗng, không gọi iTunes.
- iTunes lỗi hoặc đang bị chặn → trả danh sách rỗng (FE ẩn mục), không lỗi cả trang tìm.

### 6.2 Chia giới hạn iTunes
- Một bộ đếm dùng chung trong `ITunesClient`: tối đa 18 lượt/phút cho cả hệ thống.
- Lượt tìm của người dùng được ưu tiên: tác vụ gom album chỉ gọi khi còn chỗ trong phút hiện tại và không có lượt tìm nào trong 10 giây gần nhất; nếu không thì bỏ qua tick đó.
- Lượt tìm của người dùng không có chỗ → trả danh sách rỗng ngay (không chờ).

### 6.3 Bấm nghe bài iTunes
`POST /api/auth/catalog/tracks/{itunesTrackId}` (cần đăng nhập; vai trò nào cũng được) → `SongDTO` của bài đã lưu.

1. Có bài trong DB với `itunesTrackId` này → trả luôn.
2. Gọi iTunes `lookup?id=` để lấy dữ liệu bài, không tin dữ liệu từ client. Không có → 404.
3. Bài nằm trong danh sách "không tìm được bản phát" còn hạn (mục 6.5) → 404 với thông báo tương ứng.
4. Đã đủ số bài mới trong ngày (mục 6.6) hoặc YouTube đang tạm dừng vì hết hạn mức → 429 kèm thông báo.
5. YouTube `search.list`: `q = "<ca sĩ> <tên bài>"`, `type=video`, `videoEmbeddable=true`, `regionCode=VN`, `maxResults=8`. Rồi `videos.list` cho các id (1 đơn vị).
6. Chọn video, loại những video:
   - không nhúng được, không công khai, bị chặn ở VN, đang phát trực tiếp, nằm trong `blocked_videos`;
   - độ dài lệch quá 15 giây so với `trackTimeMillis`;
   - khoá tên bài (theo `ITunesMatcher`) không nằm trong tên video;
   - có dấu phiên bản mà bản iTunes không có (live, cover, remix, karaoke, sped up…, cùng danh sách của `ITunesMatcher`).

   Trong các video còn lại, ưu tiên: kênh "… - Topic" > kênh có tên trùng khoá ca sĩ hoặc có chữ "official"/"VEVO" > còn lại; cùng hạng thì độ dài lệch ít hơn.
7. Không còn video nào → ghi vào danh sách "không tìm được bản phát", trả 404.
8. `externalId` video đã có trong DB → gắn dữ liệu iTunes cho bài đó nếu nó chưa có, rồi trả bài đó.
9. Lưu bài mới:
   - `source = YOUTUBE`, `externalId` = id video, `title` = tên bài iTunes, độ dài và ảnh bìa từ iTunes, `releaseDate` từ iTunes, `autoImported = true`.
   - Ca sĩ: tách `artistName` của iTunes theo `&`, `,`, ` x `, `feat.`; mỗi tên tìm ca sĩ có sẵn theo tên chuẩn hoá, không có thì tạo mới (nguồn YOUTUBE, avatar rỗng).
   - Thể loại:
     - `K-Pop` → KPOP;
     - `J-Pop`, `Anime` → JPOP;
     - còn lại: ca sĩ đầu tiên đã có thể loại trong DB thì dùng thể loại đó;
     - nếu không: tên bài hoặc tên ca sĩ có chữ tiếng Việt có dấu → VPOP, còn lại US-UK.
   - Album và các trường iTunes: dùng lại logic gán album của `AlbumEnrichmentService` với chính track này, để tác vụ gom album không tra lại bài.
10. Hai người bấm cùng bài cùng lúc: nếu vi phạm ràng buộc duy nhất thì đọc lại và trả bài đã có.

Mất 100 đơn vị cho bước 5. Lời gọi YouTube và iTunes nằm ngoài transaction; bước 8–9 nằm trong transaction.

### 6.4 Thông báo lỗi cho FE
- 401 → "Đăng nhập để nghe bài này".
- 404 → "Chưa tìm được bản phát cho bài này".
- 429 → "Hôm nay đã hết lượt thêm bài mới, thử lại ngày mai".
- Lỗi khác → "Không phát được bài này, thử lại sau".

### 6.5 Danh sách "không tìm được bản phát"
- Bảng mới `catalog_misses(itunes_track_id PK, checked_at)`. Bài trong bảng còn trong 30 ngày thì không tìm YouTube lại. Kết quả tìm ở 6.1 vẫn hiện bài đó (người dùng bấm sẽ nhận 404 ngay, không tốn hạn mức).

### 6.6 Giới hạn mỗi ngày
- Đếm **lượt tìm YouTube** (bước 5), không đếm bài tạo được, vì lượt tìm thất bại cũng tốn 100 đơn vị. *Quyết định của tôi:* nếu chỉ đếm bài tạo được thì một người bấm liên tục các bài không có bản phát vẫn làm cạn hạn mức.
- `app.catalog.daily-new-songs=50`: tối đa 50 lượt tìm YouTube mỗi ngày cho cả hệ thống, tính từ 00:00 giờ Việt Nam.
- Mỗi người tối đa `app.catalog.per-user-daily=10` lượt/ngày.
- Lượt rơi vào bước 1, 3, 8 không tốn lượt tìm nên không tính.
- Admin (ADMIN/ASSISTANT), theo quyết định của người dùng:
  - không bị giới hạn 10 lượt mỗi người;
  - lượt của admin vẫn tính vào tổng 50;
  - 20 lượt được để dành cho admin (`app.catalog.admin-reserved=20`). Người nghe bị chặn khi tổng lượt trong ngày đạt 30; admin bị chặn khi tổng đạt 50.
- Bộ đếm lưu trong DB (bảng mới ghi từng lượt: người, thời điểm, `itunesTrackId`, kết quả), để sống qua khởi động lại.

### 6.6b Bài admin đã xoá bị chặn hẳn (quyết định của người dùng)
- Khi admin xoá một bài có `itunesTrackId`, ghi id đó vào bảng mới `blocked_catalog_tracks(itunes_track_id PK, title, artist_name, blocked_at)`, ngoài việc chặn video như hiện nay.
- Bài trong bảng này không hiện ở kết quả 6.1. Gọi 6.3 với id đó trả 404, không tốn lượt tìm.
- Dashboard có danh sách "Bài đã chặn" (tên, ca sĩ, ngày chặn) với nút "Bỏ chặn": `GET /api/auth/catalog/blocked`, `DELETE /api/auth/catalog/blocked/{itunesTrackId}` (chỉ ADMIN/ASSISTANT). Bỏ chặn chỉ xoá dòng chặn của bài iTunes, không bỏ chặn video cũ.

### 6.7 Cấu hình
`app.catalog.enabled=true`, `app.catalog.daily-new-songs=50`, `app.catalog.per-user-daily=10`, `app.catalog.admin-reserved=20`, `app.catalog.duration-tolerance-sec=15`, `app.catalog.cache-minutes=10`, `app.catalog.miss-retry-days=30`, `app.itunes.max-per-minute=18`.

## 7. Thiết kế FE

- `SearchService.searchCatalog(keyword)` và `CatalogService.addTrack(itunesTrackId)`.
- ModalSearch: thêm mục "Thêm từ kho nhạc", sửa link bài trong DB, xử lý đăng nhập và thông báo như mục 5 và 6.4. Phát bằng cơ chế phát nhạc đang có (`usePlayMusic`) với `SongDTO` trả về.
- Dashboard SongList: thêm mục kho nhạc dưới bảng với nút "Thêm vào hệ thống".
- Dashboard: trang hoặc tab "Bài đã chặn" với nút "Bỏ chặn" (mục 6.6b).
- Test Jest cho hai màn hình; e2e dùng apiMock cho: khách bấm (nhắc đăng nhập), người đăng nhập bấm (phát), 404, 429.

## 8. Phần để người làm tự quyết
- Cấu trúc lớp (ví dụ `CatalogService`, `YouTubeVideoPicker`), tên test, vị trí cache.
- Cách đếm số bài mới mỗi ngày, miễn đúng mục 6.6 và sống qua khởi động lại.
