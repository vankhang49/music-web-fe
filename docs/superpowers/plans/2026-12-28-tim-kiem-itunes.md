# Tìm bài qua iTunes, phát qua YouTube — Kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ô tìm kiếm (trang chính và Dashboard) hiện thêm bài từ kho iTunes chưa có trong DB; người đăng nhập bấm nghe thì BE tìm video YouTube phù hợp, lưu bài rồi phát.

**Architecture:** BE thêm một tầng "catalog". Tìm dùng `ITunesClient` (miễn phí, có cache, có bộ chia lượt dùng chung với tác vụ gom album). Thêm bài dùng iTunes `lookup` → YouTube `search.list` + `videos.list` → bộ chọn video thuần logic → lưu bài, rồi dùng lại logic gán album của `AlbumEnrichmentService`. Hạn mức theo ngày được đếm trong DB. FE thêm một mục vào ModalSearch và SongList, cùng trang "Bài đã chặn".

**Tech Stack:** Spring Boot 3.3 / Hibernate 6.5 / MySQL (BE, Gradle, JUnit5/Mockito/MockMvc/MockRestServiceServer); React 18 CRA, Tailwind, `src/ui`, Jest, Playwright (FE).

**Spec:** `docs/superpowers/specs/2026-12-28-tim-kiem-itunes-design.md`

## Ràng buộc chung

- **Repo BE:** worktree `D:\music-web-be-music-sources`, nhánh `feat/auto-sources`, HEAD `5d4a463`. Đường dẫn BE trong kế hoạch tính từ `src/main/java/com/project/musicwebbe/`.
- **Không đụng** `D:\music-web-be` và `D:\music-web-be-user-fix`.
- **Repo FE:** `D:\music-web-fe`, nhánh `feat/auto-sources`. Không bao giờ stage hay commit `.env` và `.idea/workspace.xml`; `git add` phải ghi đường dẫn cụ thể.
- **Test BE** chỉ chạy bằng lệnh lọc dưới đây, không chạy `MusicWebBeApplicationTests`:
  `JAVA_HOME=C:/Users/DELL/.jdks/corretto-17.0.14 ./gradlew test --tests 'com.project.musicwebbe.config.*' --tests 'com.project.musicwebbe.controller.*' --tests 'com.project.musicwebbe.service.*' --tests 'com.project.musicwebbe.entities.*' --tests 'com.project.musicwebbe.util.*' --tests 'com.project.musicwebbe.dto.*'`
- **Test FE:**
  - `CI=true npx react-scripts test --watchAll=false`
  - `npx playwright test`
  - `npm run build`
- **Không thêm thư viện mới.**
- Khoá API chỉ lấy từ biến môi trường. Không in khoá, URL có khoá hay từ khoá tìm vào log hoặc message lỗi.
- Không đưa lời bài hát vào code, test hay fixture.
- Cột mới đều cho phép NULL. Bảng mới tạo qua `ddl-auto=update`.
- **Thông báo FE** (chép đúng nguyên văn):
  - 401: "Đăng nhập để nghe bài này"
  - 404: "Chưa tìm được bản phát cho bài này"
  - 429: "Hôm nay đã hết lượt thêm bài mới, thử lại ngày mai"
  - lỗi khác: "Không phát được bài này, thử lại sau"
- **Cấu hình:**
  - `app.catalog.enabled=true`
  - `app.catalog.daily-new-songs=50`
  - `app.catalog.per-user-daily=10`
  - `app.catalog.admin-reserved=20`
  - `app.catalog.duration-tolerance-sec=15`
  - `app.catalog.cache-minutes=10`
  - `app.catalog.miss-retry-days=30`
  - `app.itunes.max-per-minute=18`
- **Múi giờ** tính "ngày": `Asia/Ho_Chi_Minh`.
- **Commit:** message tiếng Việt, cuối message có dòng `Co-Authored-By: <model đã viết code> <noreply@anthropic.com>`.

## Trọng tâm khi review

1. **Hai người cùng bấm một bài iTunes.** Chỉ được có một bài, không lỗi 500. Task 5 có test giả lập vi phạm ràng buộc duy nhất khi lưu: phải đọc lại và trả về bài đã có.
2. **Video nhạc chính thức dài hơn bản audio** (phần intro hoặc outro) hoặc nằm trên kênh khác tên ca sĩ. Độ lệch ±15 giây sẽ loại video này. Đó là đánh đổi đã chấp nhận: kênh Topic thường có bản audio đúng độ dài. Task 2 có test chứng minh kênh Topic thắng.
3. **Từ khoá có ký tự đặc biệt hoặc tiếng Việt có dấu** (`&`, `'`, `+`, `#`). Mã hoá đúng như ITunesClient hiện tại. Task 2 có test cho `search.list`.
4. **Người đăng nhập hết phiên giữa chừng.** Trả 401, FE nhắc đăng nhập. Task 6 có test.
5. **iTunes bị chặn (403/429) lúc tìm.** Trang tìm vẫn hiện kết quả DB, mục kho nhạc bị ẩn. Task 4 và Task 6 có test.

---

### Task 1: ITunes: thêm `lookup`, độ dài, thể loại và bộ chia lượt (BE)

Spec mục 6.1, 6.2 và 6.3 bước 2.

**Files:**
- Sửa:
  - `service/external/ITunesTrack.java`
  - `service/external/ITunesClient.java`
  - `service/album/itunes/AlbumEnrichmentJob.java`
  - `application.properties`
- Tạo: `service/external/ITunesRateLimiter.java`
- Test: `ITunesClientTest`, `ITunesRateLimiterTest`, `AlbumEnrichmentJobTest`

**Interfaces — Produces:**
- `ITunesTrack` thêm hai thành phần cuối:
  - `int durationMs`, lấy từ `trackTimeMillis`, mặc định 0;
  - `String primaryGenreName`.
  Mọi chỗ khởi tạo cũ phải cập nhật.
- `ITunesClient.searchSongs(String term, String country, ITunesRateLimiter.Caller caller)`. Overload cũ không có `caller` gọi với `BACKGROUND`.
- `Optional<ITunesTrack> ITunesClient.lookup(String trackId, String country)`. Gọi `GET /lookup?id={id}&country={country}&entity=song`, dùng cùng cách bắt lỗi. Lượt gọi này có caller `USER`.
- `ITunesRateLimiter` (`@Component`, nhận `Clock`):
  - `enum Caller { USER, BACKGROUND }`;
  - `boolean tryAcquire(Caller caller)`;
  - cửa sổ trượt 60 giây, tối đa `app.itunes.max-per-minute=18`;
  - `BACKGROUND` chỉ được lượt khi còn chỗ **và** không có lượt `USER` nào trong 10 giây gần nhất.
- `ITunesClient` gọi `tryAcquire` trước mỗi request. Không có lượt thì ném `ITunesBusyException extends ITunesUnavailableException`, message "iTunes đang bận".
- `AlbumEnrichmentJob.tick`: gặp `ITunesBusyException` thì bỏ qua tick đó. **Không** tạm dừng 10 phút và không đổi `pending`.

- [ ] **Bước 1: Viết test.**
  - Limiter:
    - lượt thứ 19 trong 60 giây trả false;
    - sau 60 giây lại trả true;
    - `BACKGROUND` trả false trong 10 giây sau một lượt `USER`, kể cả khi còn chỗ.
  - Client:
    - `lookup("1440833098","VN")` gọi đúng URI và đọc ra `durationMs = 271080`, `primaryGenreName = "K-Pop"`;
    - `resultCount = 0` trả về `Optional.empty()`;
    - limiter từ chối thì ném `ITunesBusyException` và không có request nào được gửi.
  - Job: `ITunesBusyException` không đổi `pausedUntil` và không đổi `pending`.
- [ ] **Bước 2:** Chạy bộ lọc BE, xác nhận các test trên FAIL.
- [ ] **Bước 3:** Viết code.
- [ ] **Bước 4:** Chạy bộ lọc BE, toàn bộ PASS.
- [ ] **Bước 5:** Commit `feat(catalog): iTunes lookup, độ dài, thể loại và chia lượt gọi`.

### Task 2: YouTube search và bộ chọn video (BE)

Spec mục 6.3 bước 5–6.

**Files:**
- Sửa: `service/external/YouTubeClient.java`
- Tạo: `service/catalog/YouTubeVideoPicker.java`
- Test: `YouTubeClientSearchTest`, `YouTubeVideoPickerTest`

**Interfaces — Produces:**
- `List<String> YouTubeClient.searchVideoIds(String query, int max)`:
  - gọi `GET /search?part=id&type=video&videoEmbeddable=true&regionCode=VN&maxResults={max}&q={q}&key={key}` bằng biến URI template;
  - trả các `id.videoId`;
  - quota hết thì ném `YouTubeQuotaExceededException` như các hàm khác.
- `Optional<YouTubeVideo> YouTubeVideoPicker.pick(ITunesTrack track, List<YouTubeVideo> videos, Set<String> blockedVideoIds)` (`@Component`, nhận `CatalogProperties` từ Task 3; hoặc tham số `int toleranceSec`, người làm chọn một).
  - **Loại** video:
    - `!embeddable`, `privacyStatus != "public"`, `blockedInVietnam`, `live`, hoặc nằm trong `blockedVideoIds`;
    - `|durationSec − durationMs/1000| > toleranceSec`. Bỏ qua điều kiện này khi `durationMs == 0`;
    - khoá tên bài của iTunes (dùng hàm khoá tên của `ITunesMatcher`, mở thành `static` nếu cần) không phải chuỗi con của tên video đã chuẩn hoá;
    - tập đoạn phiên bản của tên video khác với của tên bài iTunes. Dùng lại logic so phiên bản của `ITunesMatcher`.
  - **Xếp hạng:**
    - 0 = `channelTitle` kết thúc bằng " - Topic";
    - 1 = khoá ca sĩ của `channelTitle` trùng một khoá ca sĩ iTunes, hoặc `channelTitle` chứa "official" hoặc "vevo" (không phân biệt hoa thường);
    - 2 = còn lại.
  - Cùng hạng thì chọn video có độ lệch độ dài nhỏ hơn.

- [ ] **Bước 1: Viết test.**
  - `searchVideoIds("Vũ. & Binz bình yên #1 A+B", 8)` gửi `q` đã mã hoá đúng (`&` → `%26`, `+` → `%2B`, `#` → `%23`).
  - Picker:
    - video "Lạ Lùng (Official MV)" 300 s và video từ kênh "Vũ. - Topic" 262 s, với bản iTunes 262 s → chọn bản Topic;
    - "Lạ Lùng (Live)" bị loại;
    - "Lạ Lùng (Cover)" bị loại;
    - video lệch 16 s bị loại;
    - video nằm trong `blockedVideoIds` bị loại;
    - không còn video nào → `Optional.empty()`.
- [ ] **Bước 2:** Chạy test, xác nhận FAIL.
- [ ] **Bước 3:** Viết code.
- [ ] **Bước 4:** Chạy bộ lọc BE, toàn bộ PASS.
- [ ] **Bước 5:** Commit `feat(catalog): tìm video YouTube và chọn bản phù hợp`.

### Task 3: Dữ liệu catalog, chặn bài đã xoá, API danh sách chặn (BE)

Spec mục 6.5, 6.6 và 6.6b.

**Files:**
- Tạo trong `entities/`:
  - `CatalogMiss` (`catalog_misses`: `itunes_track_id` PK, `checked_at`)
  - `BlockedCatalogTrack` (`blocked_catalog_tracks`: `itunes_track_id` PK, `title`, `artist_name`, `blocked_at`)
  - `CatalogLookup` (`catalog_lookups`: id tự tăng, `user_id`, `admin` boolean, `itunes_track_id`, `outcome` varchar(20) với các giá trị `ADDED`/`NO_VIDEO`/`ERROR`, `created_at`)
- Tạo các repository tương ứng, và `service/catalog/CatalogProperties.java` (`@Component @ConfigurationProperties("app.catalog")`, mặc định đúng các giá trị ở Ràng buộc chung).
- Tạo `controller/auth/CatalogAdminRestController.java`:
  - `GET /api/auth/catalog/blocked`
  - `DELETE /api/auth/catalog/blocked/{itunesTrackId}` (trả 204, hoặc 404 khi không có)
- Sửa:
  - `SongService.deleteSongCompletely`: bài có `itunesTrackId` thì lưu thêm `BlockedCatalogTrack`, lấy title và tên ca sĩ từ bài.
  - `SecurityConfiguration`: hai endpoint trên chỉ cho `hasAnyRole(ADMIN, ASSISTANT)`.
  - `application.properties`: thêm các dòng `app.catalog.*`.
- Test: `CatalogAdminEndpointTest`, `SongDeleteEndpointTest`, `CatalogPropertiesTest`, `FeedRepositoryQueriesTest`.

**Interfaces — Produces:**
- `CatalogLookupRepository`:
  - `long countByCreatedAtGreaterThanEqual(LocalDateTime since)`
  - `long countByUserIdAndAdminFalseAndCreatedAtGreaterThanEqual(Long userId, LocalDateTime since)`
- `CatalogMissRepository` và `BlockedCatalogTrackRepository`: `JpaRepository<…, String>`.

- [ ] **Bước 1: Viết test.**
  - Xoá bài có `itunesTrackId = "123"` thì lưu `BlockedCatalogTrack("123", title, "Adele")`. Bài không có `itunesTrackId` thì không lưu.
  - `GET` blocked:
    - role USER → 403;
    - ADMIN → danh sách, sắp `blockedAt` giảm dần.
  - `DELETE` blocked:
    - id có trong bảng → 204;
    - id không có → 404.
  - `CatalogProperties` bind đúng các giá trị trong `application.properties`.
  - Các truy vấn mới qua kiểm tra metamodel.
- [ ] **Bước 2:** Chạy test, xác nhận FAIL.
- [ ] **Bước 3:** Viết code.
- [ ] **Bước 4:** Chạy bộ lọc BE, toàn bộ PASS.
- [ ] **Bước 5:** Commit `feat(catalog): bảng chặn bài, ghi lượt tra, API bài đã chặn`.

### Task 4: Tìm trong kho iTunes (BE)

Spec mục 6.1.

**Files:**
- Tạo:
  - `service/catalog/CatalogSearchService.java`
  - `service/catalog/CatalogGenres.java`
  - `dto/catalog/CatalogTrackDTO.java`
- Sửa: `controller/publicController/SearchRestController.java`, thêm `GET /api/public/search/catalog?keyword=`.
- Test: `CatalogSearchServiceTest`, `CatalogSearchEndpointTest`, `CatalogGenresTest`.

**Interfaces — Produces:**
- `CatalogTrackDTO(String itunesTrackId, String title, String artistName, String albumTitle, AlbumType albumType, String artworkUrl, Integer releaseYear, Integer durationSec, String genreName)`
- `List<CatalogTrackDTO> CatalogSearchService.search(String keyword)`
  - **Không gọi iTunes, trả danh sách rỗng** khi:
    - `app.catalog.enabled = false`;
    - từ khoá đã trim có dưới 2 ký tự.
  - **Gọi iTunes:** `searchSongs(keyword, "VN", USER)`.
  - **Cache:** đặt trước bước gọi iTunes, khoá bằng `NameNormalizer.normalize(keyword)`, giữ `cache-minutes` phút, tối đa 500 mục. Khi đầy thì bỏ mục cũ nhất.
  - **Bỏ khỏi kết quả** (lọc **sau** cache, để chặn hay thêm bài có hiệu lực ngay):
    - track có id nằm trong `blocked_catalog_tracks`;
    - track có `songs.itunes_track_id` trùng;
    - bài DB có cùng khoá tên bài và một khoá ca sĩ. Lấy ứng viên bằng `SongRepository.searchAllByTitleContaining(trackName)`, so bằng khoá của `ITunesMatcher`.
  - **iTunes lỗi:** `ITunesUnavailableException` (kể cả `ITunesBusyException`) hoặc lỗi bất kỳ thì trả danh sách rỗng và log tên lớp lỗi.
- `static String CatalogGenres.of(String primaryGenreName, List<String> artistGenreNames, String title, String artistName)`, theo thứ tự:
  1. `K-Pop` → `KPOP`;
  2. `J-Pop` hoặc `Anime` → `JPOP`;
  3. `artistGenreNames` không rỗng → phần tử đầu;
  4. tên bài hoặc tên ca sĩ có ký tự tiếng Việt có dấu (ngoài ASCII và thuộc bảng chữ Latin mở rộng tiếng Việt) → `VPOP`;
  5. còn lại → `US-UK`.

- [ ] **Bước 1: Viết test.**
  - Từ khoá "a" không gọi client.
  - Hai lần gọi "Vũ Lạ Lùng" trong 10 phút chỉ gọi client 1 lần.
  - Track bị chặn không có trong kết quả.
  - Track đã có trong DB không có trong kết quả, kể cả khi bài đó được thêm **sau** lần cache đầu.
  - Client ném `ITunesBusyException` → kết quả rỗng.
  - `CatalogGenres`:
    - ("K-Pop",…) → KPOP;
    - ("Pop", [], "Lạ Lùng", "Vũ.") → VPOP;
    - ("Pop", [], "Hello", "Adele") → US-UK;
    - ("Pop", ["VPOP"], "Hello", "X") → VPOP.
  - Endpoint trả JSON đúng tên trường của DTO. `artworkUrl` là bản 600x600.
- [ ] **Bước 2:** Chạy test, xác nhận FAIL.
- [ ] **Bước 3:** Viết code.
- [ ] **Bước 4:** Chạy bộ lọc BE, toàn bộ PASS.
- [ ] **Bước 5:** Commit `feat(catalog): tìm bài trong kho iTunes`.

### Task 5: Thêm bài từ kho (BE)

Spec mục 6.3, 6.4 và 6.6.

**Files:**
- Tạo:
  - `service/catalog/CatalogImportService.java`
  - `service/catalog/CatalogException.java` (mang `HttpStatus` và message)
  - `controller/auth/CatalogRestController.java` (`POST /api/auth/catalog/tracks/{itunesTrackId}`, cho mọi người đã đăng nhập)
- Sửa: `AlbumEnrichmentService`, mở hàm public `void applyMatchedTrack(Long songId, ITunesTrack track)`. Hàm này chạy đúng phần `apply` hiện có trong transaction và đọc lại bài.
- Test: `CatalogImportServiceTest`, `CatalogImportEndpointTest`.

**Interfaces — Produces:**
- `Song CatalogImportService.addTrack(String itunesTrackId, AppUser user)`. Endpoint trả `SongDTO` qua converter đang dùng cho bài công khai.

**Thứ tự xử lý** (đúng spec 6.3):
1. Bài có `itunesTrackId` này đã có → trả bài đó.
2. Id nằm trong `blocked_catalog_tracks` → 404.
3. `lookup(id, "VN")` trả rỗng → 404.
4. Có `CatalogMiss` mới hơn `miss-retry-days` ngày → 404.
5. Kiểm tra hạn mức. Mốc tính từ 00:00 `Asia/Ho_Chi_Minh` hôm nay.
   - Người có `ROLE_ADMIN` hoặc `ROLE_ASSISTANT`: tổng lượt ≥ `daily-new-songs` → 429.
   - Người khác: tổng lượt ≥ `daily-new-songs − admin-reserved`, hoặc lượt của chính họ ≥ `per-user-daily` → 429.
   - YouTube chưa cấu hình → 503 với thông báo lỗi chung.
6. `searchVideoIds("<artistName> <trackName>", 8)`, rồi `fetchVideos(ids)`.
   - Ghi `CatalogLookup` **ngay sau** khi gọi `search.list`, kể cả khi lỗi.
   - Quota hết → `CatalogLookup(outcome=ERROR)` và 429.
7. `picker.pick(track, videos, blockedVideoIds)` (lấy từ `BlockedVideoRepository`).
   - Rỗng → lưu `CatalogMiss`, ghi `outcome=NO_VIDEO`, trả 404.
8. `externalId` của video đã có trong DB (`source = YOUTUBE`):
   - bài đó chưa có `itunesTrackId` → gọi `applyMatchedTrack`;
   - trả bài đó.
9. **Tạo bài mới** trong transaction:
   - `source = YOUTUBE`, `externalId = videoId`, `title = trackName`;
   - `duration` lấy từ iTunes (giây), nếu không có thì lấy độ dài video;
   - `coverImageUrl = artworkUrl600`, `releaseDate` từ iTunes;
   - `autoImported = true`, `available = true`, `dateCreate = now`;
   - ca sĩ: tách `artistName` theo `&`, `,`, ` x `, `feat.`, `ft.`. Mỗi tên tìm theo tên chuẩn hoá giống cách `FeedSyncService.artistByName` làm, không có thì tạo mới với avatar `""`;
   - thể loại theo `CatalogGenres.of`, tìm `Genre` theo tên;
   - lưu xong gọi `applyMatchedTrack(songId, track)`, ghi `outcome = ADDED`.
10. **Lưu bị trùng.** Gặp `DataIntegrityViolationException` khi lưu thì đọc lại theo (`YOUTUBE`, `videoId`) hoặc theo `itunesTrackId` và trả bài đó.

- **Ánh xạ lỗi:** `CatalogException` → `ResponseEntity` với `{ "message": … }` đúng 4 câu trong Ràng buộc chung. Không có phiên đăng nhập → 401 (do security chặn sẵn).
- **Transaction:** lời gọi iTunes và YouTube nằm ngoài transaction.

- [ ] **Bước 1: Viết test.** Mock client, picker và các repository.
  - Bài đã có thì không gọi YouTube.
  - Bài bị chặn → 404, không gọi lookup.
  - Bài miss trong 30 ngày → 404, không gọi YouTube.
  - USER: tổng lượt 30 → 429; lượt của chính người đó 10 → 429.
  - ADMIN: tổng lượt 30 vẫn được gọi, tổng 50 → 429.
  - Picker rỗng → lưu miss, lookup `NO_VIDEO`, trả 404.
  - Video đã có bài → trả bài đó, không tạo bài mới.
  - Tạo mới:
    - bài có đủ các trường ở bước 9;
    - hai ca sĩ "IU & SUGA" được tạo;
    - thể loại KPOP;
    - `applyMatchedTrack` được gọi;
    - lookup `ADDED`.
  - `save` ném `DataIntegrityViolationException` → trả bài đọc lại.
  - Quota YouTube hết → 429 và có ghi lookup.
  - Endpoint: không đăng nhập → 401; đăng nhập → 200 với `SongDTO`.
- [ ] **Bước 2:** Chạy test, xác nhận FAIL.
- [ ] **Bước 3:** Viết code.
- [ ] **Bước 4:** Chạy bộ lọc BE, toàn bộ PASS.
- [ ] **Bước 5:** Commit `feat(catalog): thêm bài từ kho iTunes, tìm bản phát YouTube`.

### Task 6: FE — ModalSearch

Spec mục 5 và 7.

**Files:**
- Sửa:
  - `src/core/services/SearchService.js`: thêm `searchCatalog(keyword)`, gọi `GET /api/public/search/catalog`; lỗi thì trả `[]`.
  - `src/components/Modal/ModalSearch.jsx`
- Tạo: `src/core/services/CatalogService.js`, có `addTrack(itunesTrackId)` gọi POST và trả `SongDTO`.
- Test: `src/components/Modal/__tests__/ModalSearch.test.jsx`, e2e `e2e/search-catalog.spec.js` cùng fixture apiMock.

**Nội dung:**
- **Gọi tìm kho nhạc:** dùng cùng `debouncedSearchTerm`, nhưng đổi thời gian debounce chung thành 600 ms. Chỉ gọi `searchCatalog` khi từ khoá đã trim có từ 2 ký tự trở lên.
- **Mục "Thêm từ kho nhạc":** đặt dưới kết quả DB.
  - Mỗi dòng gồm ảnh, `title`, `artistName` và dòng phụ `albumTitle · releaseYear`.
  - Trong lúc tải hiện skeleton.
  - Danh sách rỗng thì ẩn cả mục.
- **Bấm một dòng:**
  - Chưa đăng nhập (`useAuth().status` khác trạng thái đã đăng nhập; kiểm tra giá trị thực trong `AuthContext`): toast "Đăng nhập để nghe bài này", rồi chuyển tới trang đăng nhập đang dùng trong app.
  - Đã đăng nhập: dòng hiện spinner và các dòng khác bị khoá. Gọi `addTrack`. Thành công thì phát bài bằng `usePlayMusic()`, theo cách `AlbumCard` phát một danh sách (`addSongList([song])`, `changeSongIndex(0)`, bật phát), rồi đóng modal.
  - Lỗi thì toast theo mã: 401, 404, 429, khác. Dùng đúng câu trong Ràng buộc chung.
- **Sửa lỗi có sẵn:** dòng kết quả DB có `type === 'song'` không còn là link `/albums/{id}`. Bấm vào thì phát bài đó: lấy bài bằng service bài hát đang có theo `searchId`, rồi phát như trên.

- [ ] **Bước 1: Viết test.**
  - Jest:
    - gõ "a" không gọi `searchCatalog`;
    - gõ "lạ lùng" thì gọi và hiện "Thêm từ kho nhạc";
    - khách bấm thì có toast đăng nhập và `addTrack` không được gọi;
    - người đã đăng nhập bấm thì `addTrack` được gọi rồi `addSongList` được gọi với bài trả về;
    - lỗi 429 thì hiện đúng câu;
    - bấm bài DB thì phát, không điều hướng tới `/albums/…`.
  - e2e:
    - khách thấy mục kho nhạc;
    - người đã đăng nhập bấm thì thanh phát nhạc hiện tên bài.
- [ ] **Bước 2:** Chạy test, xác nhận FAIL.
- [ ] **Bước 3:** Viết code.
- [ ] **Bước 4:** Chạy Jest, Playwright và build, toàn bộ PASS.
- [ ] **Bước 5:** Commit `feat(search): tìm thêm trong kho nhạc, bấm nghe để thêm bài`.

### Task 7: FE — Dashboard

Spec mục 5, 6.6b và 7.

**Files:**
- Sửa:
  - `src/pages/Dashboard/Song/SongList.jsx`
  - `src/core/services/CatalogService.js`: thêm `getBlocked()` và `unblock(itunesTrackId)`
  - route Dashboard và menu Dashboard. Tìm nơi khai báo các trang Dashboard đang có rồi thêm "Bài đã chặn" vào cùng nhóm Bài hát.
- Tạo: `src/pages/Dashboard/Song/BlockedTracks.jsx`
- Test: `__tests__` tương ứng, cùng e2e Dashboard đang có.

**Nội dung:**
- **SongList:**
  - Khi ô tìm có từ 2 ký tự trở lên, dưới bảng hiện mục "Thêm từ kho nhạc" với cùng dữ liệu `searchCatalog`.
  - Mỗi dòng có nút "Thêm vào hệ thống". Bấm thì gọi `addTrack`.
  - Thành công: nút đổi thành "Đã thêm" và bị vô hiệu, bảng tải lại.
  - Lỗi: toast theo mã như Task 6. Riêng 404 thì dùng câu "Chưa tìm được bản phát cho bài này".
- **BlockedTracks:**
  - Bảng các cột: tên bài, ca sĩ, ngày chặn (`dd/MM/yyyy`), nút "Bỏ chặn".
  - Bấm "Bỏ chặn" thì hỏi xác nhận bằng modal xác nhận đang có trong app, rồi gọi `unblock` và bỏ dòng khỏi bảng.

- [ ] **Bước 1: Viết test.**
  - Tìm "lạ lùng" thì hiện nút "Thêm vào hệ thống".
  - Bấm nút thì nút thành "Đã thêm".
  - BlockedTracks render danh sách mock.
  - "Bỏ chặn" sau khi xác nhận thì gọi `unblock("123")` và dòng biến mất.
- [ ] **Bước 2:** Chạy test, xác nhận FAIL.
- [ ] **Bước 3:** Viết code.
- [ ] **Bước 4:** Chạy Jest, Playwright và build, toàn bộ PASS.
- [ ] **Bước 5:** Commit `feat(dashboard): thêm bài từ kho nhạc, danh sách bài đã chặn`.

### Task 8: Kiểm chứng thật (người điều phối làm, không giao subagent)

- Khởi động BE ở cổng 8081 với DB local, và FE với `REACT_APP_API_URL=http://localhost:8081`.
- **Khởi động sạch:** BE lên không lỗi, có các bảng mới.
- **Tìm và thêm bài:** tìm "Vũ Lạ Lùng" và "IU Love wins all".
  - Mục kho nhạc hiện kết quả.
  - Đăng nhập tài khoản thử rồi bấm nghe từng bài: bài được lưu với đúng ca sĩ, thể loại, album và ảnh, và phát được.
  - Video được chọn không phải bản live hay cover.
- **Hạn mức:** đếm số dòng `catalog_lookups` khớp với số lượt đã bấm.
- **Chặn bài:** xoá một bài vừa thêm ở Dashboard → bài xuất hiện ở "Bài đã chặn" → tìm lại thì không còn hiện → bỏ chặn → hiện lại.
- **Kết thúc:** ghi kết quả vào ledger rồi tắt server.
