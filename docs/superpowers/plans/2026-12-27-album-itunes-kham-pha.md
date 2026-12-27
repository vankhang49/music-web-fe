# Album tự gom qua iTunes và khám phá nhạc — Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Mục tiêu:** Tự gom các bài đã nhập vào album thật lấy từ iTunes, có ngày phát hành thật. Gợi ý trộn ca sĩ và ưu tiên nhạc Việt. "Mới phát hành" sắp theo ngày và các tab quốc gia lọc đúng.

**Kiến trúc:**
- BE thêm cột cho Song và Album.
- `ITunesClient` gọi iTunes bằng `RestClient`.
- `ITunesMatcher` là phần so khớp thuần logic.
- `AlbumEnrichmentJob` chạy nền, tách riêng khỏi đồng bộ YouTube.
- Các API gợi ý và mới phát hành được viết lại.
- FE nối lại các khối ở trang chủ, thêm tab "Nhật Bản", và hiện thông tin album.

**Tech stack:** Spring Boot 3.3.2 (Hibernate 6.5), MySQL, JUnit5/Mockito/MockMvc/MockRestServiceServer; React 18 CRA, Jest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-album-itunes-kham-pha-design.md` (FE repo). Implementer đọc các mục được trỏ tới.

## Ràng buộc chung

- **Nơi làm việc:**
  - BE ở worktree `D:\music-web-be-music-sources`, nhánh `feat/auto-sources`.
  - FE ở `D:\music-web-fe`, nhánh `feat/auto-sources`.
  - Không đụng `D:\music-web-be` và `D:\music-web-be-user-fix`.
- **Phụ thuộc và bí mật:**
  - Không thêm thư viện hay package nào.
  - Không in khoá hay secret.
  - Không có lời bài hát trong code và dữ liệu test.
- **Git:**
  - Không commit `.env` hay `.idea/workspace.xml`.
  - `git add` theo đường dẫn cụ thể, không dùng stash.
  - Trailer commit: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Chạy test BE.** Chỉ chạy lệnh sau, không chạy `contextLoads`, không khởi động app:

  ```
  JAVA_HOME=C:/Users/DELL/.jdks/corretto-17.0.14 ./gradlew test --tests 'com.project.musicwebbe.config.*' --tests 'com.project.musicwebbe.controller.*' --tests 'com.project.musicwebbe.service.*' --tests 'com.project.musicwebbe.entities.*' --tests 'com.project.musicwebbe.util.*' --tests 'com.project.musicwebbe.dto.*'
  ```

  Mốc hiện tại là 481 test pass.
- **Chạy test FE:**
  - `CI=true npx react-scripts test --watchAll=false` (mốc 397)
  - `npx playwright test` (mốc 200 passed / 76 skipped)
  - `npm run build`
- **Dữ liệu:**
  - Cột mới phải cho phép NULL.
  - Bản ghi Album mới phải có `title`, vì cột cũ là NOT NULL.
  - Chạy với `ddl-auto=update`.
- **Cấu hình:**
  - Thuộc tính mới đặt trong `application.properties`, đồng thời là giá trị mặc định của lớp `@ConfigurationProperties` tương ứng. Hai bên phải giống nhau.
  - Ký tự không phải ASCII viết dạng `\uXXXX`.
  - Không thêm `@EnableConfigurationProperties`, vì `FeedProperties` dùng `@Component`.
- **Nội dung hiển thị** viết bằng tiếng Việt.

## Trọng tâm khi review

1. **iTunes trả `Content-Type: text/javascript`**, không phải `application/json`. Client phải đọc phản hồi dưới dạng chuỗi rồi parse bằng Jackson. Có test cho tình huống này ở Task 3.
2. **Từ khoá tìm kiếm** có dấu tiếng Việt, dấu `&` hoặc `'` phải được mã hoá đúng trong URL, không làm vỡ query. Test ở Task 3.
3. **Bài `available = false`** không được xuất hiện trong gợi ý, mới phát hành hay album gợi ý. Test ở Task 7.
4. **Album admin đã xoá** không bị tạo lại cho bài đã tra. Tác vụ chỉ tra bài có `itunes_checked_at` IS NULL, hoặc bài không khớp đã quá 30 ngày. Test ở Task 5.
5. **Bản "(Live …)" hoặc "(Remix)"** không được chiếm chỗ của bản gốc trong album, và không nhận album của bản gốc. Test ở Task 4 và Task 5.

---

### Task 1: Dữ liệu và DTO (BE)

**Files:**
- Sửa:
  - `entities/Song.java`, `entities/Album.java`, `entities/MusicSource.java`
  - `repository/SongRepository.java`, `repository/AlbumRepository.java` (thêm cột mới vào **cả hai native query** liệt kê cột: `findAllByTitleAndArtist` và `searchAllByTitleAndArtistName`)
  - `dto/songDTO/SongDTO.java`, `dto/albumDTO/AlbumDTO.java`
  - lớp chuyển đổi entity sang DTO (lớp có `convertToSongDTO`)
  - controller PUT của bài và của album, để giữ nguyên các trường mới khi admin sửa
- Tạo: `entities/AlbumType.java` (`ALBUM, EP, SINGLE`)
- Test: test entity/DTO hiện có và test endpoint tìm kiếm hiện có.

**Interfaces — Produces:**
- `MusicSource.ITUNES`.
- Các trường mới của `Song`:
  - `LocalDate releaseDate` (cột `release_date`)
  - `Integer trackNumber` (`track_number`)
  - `LocalDateTime itunesCheckedAt` (`itunes_checked_at`)
  - `String itunesTrackId` (`itunes_track_id`, length 32)
- Các trường mới của `Album`:
  - `LocalDate releaseDate` (`release_date`)
  - `AlbumType albumType` (`album_type`, `EnumType.STRING`, `columnDefinition="varchar(10)"`)
- DTO:
  - `SongDTO` thêm `releaseDate`, `trackNumber`.
  - `AlbumDTO` thêm `releaseDate`, `albumType`.
- Repository:
  - `AlbumRepository.findBySourceAndExternalId(MusicSource, String): Optional<Album>`.
  - Ràng buộc duy nhất trên Album theo (`source`, `external_id`), tên `uk_album_source_external`.

- [ ] Bước 1: Viết test.
  - Gọi endpoint tìm kiếm bài và tìm kiếm album (native query) không lỗi và trả được trường mới.
  - `convertToSongDTO` chép `releaseDate` và `trackNumber`; `convertToAlbumDTO` chép `releaseDate` và `albumType`.
  - PUT bài và PUT album không xoá `releaseDate`, `trackNumber`, `itunesTrackId`, `albumType`.
- [ ] Bước 2: Chạy test, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(album): thêm ngày phát hành, số thứ tự, loại album và nguồn ITUNES`.

### Task 2: Ngày đăng video YouTube (BE)

Spec mục 6.2 và 6.4.

**Files:**
- Sửa: `service/external/YouTubeVideo.java`, `service/external/YouTubeClient.java`, `service/feed/FeedSyncService.java`.
- Test: `YouTubeClientFeedTest`, `FeedSyncServiceTest`.

**Interfaces:**
- Consumes: `Song.releaseDate` và `Song.itunesTrackId` (Task 1).
- Produces:
  - `YouTubeVideo` có thêm thành phần cuối `LocalDate publishedDate`. Giá trị lấy từ `snippet.publishedAt`, đổi sang ngày theo `Asia/Ho_Chi_Minh`; null nếu không có.
  - `SongRepository.findByReleaseDateIsNullAndSource(MusicSource, Pageable): List<Song>`.

- [ ] Bước 1: Viết test.
  - `fetchVideos` đọc `snippet.publishedAt = "2026-12-26T18:30:00Z"` ra `publishedDate = 2026-12-27`.
  - Bài mới nhập có `releaseDate` bằng `publishedDate`.
  - Bước bù chạy trong mỗi lượt `runAll`, tối đa 500 bài, gọi `fetchVideos` theo lô. Bước này chỉ ghi `releaseDate` cho bài có `releaseDate` null và `itunesTrackId` null. Khi gặp hết quota thì dừng lặng lẽ.
  - Bước làm mới (`applyRefresh`) **không** đổi `coverImageUrl` khi `itunesTrackId != null`. Khi `itunesTrackId == null` thì vẫn đổi như cũ.
- [ ] Bước 2: Chạy test, xác nhận FAIL.
- [ ] Bước 3: Viết code. Mọi chỗ khởi tạo `YouTubeVideo` trong test cũ phải cập nhật thêm tham số mới.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(feed): lưu ngày đăng video làm ngày phát hành, giữ ảnh bìa iTunes khi làm mới`.

### Task 3: ITunesClient (BE)

Spec mục 6.3, phần "Gọi iTunes".

**Files:**
- Tạo:
  - `service/external/ITunesClient.java`
  - `service/external/ITunesTrack.java`
  - `service/external/ITunesUnavailableException.java`
- Test: `service/external/ITunesClientTest.java`.

**Interfaces — Produces:**
- `ITunesClient(RestClient.Builder builder, @Value("${app.albums.itunes-base-url:https://itunes.apple.com}") String baseUrl)`.
- `List<ITunesTrack> searchSongs(String term, String country)`. Gọi `GET /search?term={term}&entity=song&limit=10&country={country}` bằng biến URI template, để RestClient tự mã hoá.
- `record ITunesTrack(String trackId, String collectionId, String trackName, String artistName, String collectionName, String collectionArtistName, int trackCount, int trackNumber, LocalDate releaseDate, String artworkUrl600)`:
  - `releaseDate` lấy từ phần ngày của chuỗi ISO;
  - `artworkUrl600` là `artworkUrl100` đã đổi `100x100bb` thành `600x600bb`.
- `ITunesUnavailableException extends RuntimeException`. Ném ra khi gặp HTTP 403, 429, 5xx hoặc lỗi mạng. Message không chứa URL.
- Kết quả không phải `kind = "song"` bị bỏ qua. Body rỗng hoặc `resultCount = 0` trả về danh sách rỗng.

- [ ] Bước 1: Viết test, dùng `MockRestServiceServer`.
  - Phản hồi có header `Content-Type: text/javascript; charset=utf-8` vẫn parse được.
  - `term = "Vũ. & Binz bình yên"` được gửi đúng sau khi mã hoá. Kiểm bằng `requestTo` với URI đã mã hoá.
  - `artworkUrl600` đã được đổi kích thước.
  - `releaseDate = "2024-08-29T12:00:00Z"` cho ra `2024-08-29`.
  - HTTP 403, 429 và 503 đều ném `ITunesUnavailableException`.
  - `resultCount = 0` trả về danh sách rỗng.
  - Mỗi test gọi `server.verify()`.
- [ ] Bước 2: Chạy test, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(album): client tra cứu iTunes`.

### Task 4: ITunesMatcher — so khớp và chọn kết quả (BE, logic thuần)

Spec mục 6.3, phần "Khớp" và "Chọn kết quả".

**Files:**
- Tạo: `service/album/itunes/ITunesMatcher.java`.
- Test: `service/album/itunes/ITunesMatcherTest.java`.

**Interfaces:**
- Consumes:
  - `ITunesTrack` (Task 3).
  - `NameNormalizer.normalize` (đã có).
- Produces:
  - `Optional<ITunesTrack> pick(List<ITunesTrack> results, String songTitle, List<String> songArtistNames)`.
  - `static AlbumType albumType(String collectionName, int trackCount)`:
    - đuôi ` - Single` → `SINGLE`;
    - đuôi ` - EP` → `EP`;
    - còn lại → `ALBUM`.
  - `static String albumTitle(String collectionName)`: bỏ đuôi ` - Single` / ` - EP`.
  - `static boolean isCompilation(ITunesTrack t, List<String> songArtistNames)`.

**Thuật toán** (theo spec):
- **Khoá ca sĩ** = `normalize` rồi bỏ khoảng trắng và dấu chấm. `artistName` được tách theo `&`, `,`, ` x `, `feat.`, `ft.`. Chỉ cần một tên khớp một tên ca sĩ của bài.
- **Khoá tên bài** = `normalize` sau khi bỏ `(...)`, `[...]` và đuôi `feat./ft. …`. Hai khoá phải bằng nhau.
- **Dấu phiên bản** là các từ `remix, live, sped up, slowed, acoustic, instrumental, piano, version, ver., cover, karaoke, demo, mashup`, nằm trong ngoặc hoặc sau ` - `. Tập dấu phiên bản của hai bên phải bằng nhau.
- **Thứ hạng** khi có nhiều kết quả khớp:
  - album thường (không đuôi và `trackCount ≥ 4`) > EP > Single > tuyển tập;
  - cùng hạng thì lấy `releaseDate` sớm hơn.

- [ ] Bước 1: Viết test tham số. Mỗi hàng gồm kết quả iTunes (chỉ các trường cần), `songTitle`, `artists` và kỳ vọng:
  - `Bình Yên` / `[Vũ.]`: kết quả `Vũ. & Binz` | `Bình Yên` | `Bảo Tàng Của Nuối Tiếc` (10) và `Bình Yên - Single` (1) → chọn album.
  - `Easy On Me` / `[Adele]` với `30` (12) và `Lloyiso` | `Easy On Me (Lloyiso's Version)` → chọn `30`.
  - `Supernatural` / `[NewJeans]`, cả hai kết quả đều `Supernatural - Single`, một bản `(Instrumental)` → chọn bản không instrumental; `albumType = SINGLE`.
  - `Exit Sign ft. marzuz` / `[HIEUTHUHAI]` khớp `HIEUTHUHAI & marzuz` | `Exit Sign`.
  - `Mùa Mưa Ấy (Live at "Bảo Tàng Của Nuối Tiếc" Concert Tour 2024)` / `[Vũ]` **không** khớp bản gốc `Mùa Mưa Ấy`.
  - `Easy On Me` / `[JustinBieber]` không khớp; `Love Yourself` / `[JustinBieber]` khớp `Justin Bieber`.
  - Kết quả có `collectionArtistName = "Various Artists"` thua Single của chính ca sĩ.
  - Ca sĩ không khớp → `Optional.empty()`.
- [ ] Bước 2: Chạy test, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(album): so khớp bài với kết quả iTunes`.

### Task 5: AlbumEnrichmentJob — gom album (BE)

Spec mục 6.3 và mục 7.

**Files:**
- Tạo:
  - `service/album/itunes/AlbumEnrichmentService.java` (xử lý một bài)
  - `service/album/itunes/AlbumEnrichmentJob.java` (lịch chạy, tạm dừng khi bị chặn)
  - `service/album/itunes/AlbumProperties.java` (`@Component @ConfigurationProperties("app.albums")`)
- Sửa:
  - `application.properties`: thêm `app.albums.enabled=true`, `app.albums.delay-ms=3500`, `app.albums.backoff-minutes=10`, `app.albums.retry-unmatched-days=30`, `app.albums.itunes-base-url=https://itunes.apple.com`.
  - `SongRepository`: thêm truy vấn chọn bài cần tra.
- Test: `AlbumEnrichmentServiceTest`, `AlbumEnrichmentJobTest`.

**Interfaces:**
- Consumes: Task 1, Task 3, Task 4.
- Produces:
  - `SongRepository.findEnrichmentCandidates(LocalDateTime retryBefore, Pageable): List<Song>`. Lấy bài `available` (null coi như true) mà `itunesCheckedAt IS NULL`, hoặc `itunesTrackId IS NULL AND itunesCheckedAt < retryBefore`. Bài chưa tra xếp trước, sau đó theo `songId` giảm dần.
  - `boolean AlbumEnrichmentService.enrich(Song song)`: trả true khi khớp, false khi không khớp. Ném `ITunesUnavailableException` (không bắt) để job tạm dừng; khi đó **không** ghi `itunesCheckedAt`.
  - `AlbumEnrichmentJob.tick()`:
    - chạy theo `@Scheduled(fixedDelayString = "${app.albums.delay-ms:3500}")`;
    - mỗi lần xử lý **một lượt gọi** iTunes;
    - khi một bài cần lượt gọi thứ hai, lượt đó chạy ở tick sau;
    - không chạy chồng nhau;
    - khi đang tạm dừng thì bỏ qua;
    - khi `enabled = false` thì không làm gì.

**Quy tắc** (theo spec 6.3):
- Quốc gia tra theo thể loại: VPOP→VN, KPOP→KR, JPOP→JP, US-UK→US, còn lại→US. Không khớp thì thử lại một lần với US; nếu quốc gia đầu đã là US thì thử VN.
- `term` = tên ca sĩ đầu tiên của bài + " " + tên bài.
- Tìm hoặc tạo Album theo (`ITUNES`, `collectionId`). Album mới có:
  - `title = albumTitle(...)`;
  - `albumType`;
  - `coverImageUrl = artworkUrl600`;
  - `releaseDate`;
  - `dateCreate = now`;
  - ca sĩ là ca sĩ của bài đã khớp, thể loại là thể loại của bài.
- Gán bài vào album **chỉ khi** album chưa có bài nào khác cùng `trackNumber`. Dù có gán vào album hay không, bài vẫn nhận `trackNumber`, `releaseDate`, `itunesTrackId`, `coverImageUrl = artworkUrl600` và `itunesCheckedAt = now`.
- Không khớp → chỉ ghi `itunesCheckedAt = now`.
- Album đã có thì không sửa gì.
- Ghi theo kiểu đọc lại rồi ghi trong transaction, như `FeedSyncService.persistSync`, để không đè lên chỉnh sửa của admin.

- [ ] Bước 1: Viết test.
  - Bài VPOP tra với `country = VN`; không khớp thì tra lần hai với US ở tick sau.
  - Khớp sẽ tạo album đủ trường và gán bài.
  - Bài thứ hai cùng `collectionId`, khác `trackNumber` được gán vào **cùng** album.
  - Bản live cùng `trackNumber`, khi album đã có bản gốc, không được gán album nhưng vẫn nhận ảnh bìa và ngày.
  - `ITunesUnavailableException` làm job tạm dừng 10 phút và bài vẫn có `itunesCheckedAt` null.
  - Bài có `itunesCheckedAt` gần đây không được chọn.
  - `enabled = false` thì không gọi client.
  - Giá trị mặc định của `AlbumProperties` khớp với `application.properties`.
- [ ] Bước 2: Chạy test, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(album): tác vụ nền gom album từ iTunes`.

### Task 6: Xoá bài kéo theo album mồ côi (BE)

Spec mục 6.5.

**Files:**
- Sửa: `SongService.deleteSongCompletely`, nằm cạnh phần xoá nghệ sĩ mồ côi đã có.
- Test: `SongDeleteEndpointTest`.

- [ ] Bước 1: Viết test.
  - Album `ITUNES` không còn bài và không có lượt yêu thích bị xoá, kèm `artist_album` và `album_genre`.
  - Album còn bài khác được giữ.
  - Album có `source` null hoặc `JAMENDO` được giữ.
  - Album có lượt yêu thích được giữ.
- [ ] Bước 2: Chạy test, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(songs): xoá bài thì xoá luôn album iTunes không còn bài`.

### Task 7: API khám phá (BE)

Spec mục 6.6, 6.7, 6.8 và 6.9.

**Files:**
- Tạo:
  - `service/discovery/DiscoveryService.java`
  - `service/discovery/DiscoveryProperties.java` (`@Component @ConfigurationProperties("app.discovery")`)
  - `service/discovery/NationalGenres.java`
- Sửa:
  - `controller/publicController/SongRestController.java` (`suggestedSongs`, `new-songs-release`)
  - `controller/publicController/AlbumRestController.java` (`suggestedAlbums`, `new-albums-release`, `/{albumId}`)
  - `SongRepository`, `AlbumRepository`
  - `application.properties`: thêm `app.discovery.suggest-total=9`, `app.discovery.suggest-vn=5`, `app.discovery.vn-genre=VPOP`, `app.discovery.albums-total=6`, `app.discovery.albums-vn=3`, `app.discovery.album-min-songs=2`
- Test: `DiscoveryServiceTest`, cùng test endpoint của các controller trên.

**Interfaces — Produces:**
- `List<Song> DiscoveryService.suggestedSongs()`:
  - tổng 9 bài, gồm 5 bài thuộc `vn-genre` và 4 bài không thuộc;
  - mỗi ca sĩ một bài, chỉ lấy bài available;
  - nhóm nào thiếu thì bù từ nhóm kia;
  - thứ tự ngẫu nhiên.
- `List<Album> DiscoveryService.suggestedAlbums()`:
  - 3 album VPOP và 3 album khác;
  - xếp theo hạng ALBUM > EP > SINGLE > null, trong mỗi hạng chọn ngẫu nhiên;
  - mỗi ca sĩ một album;
  - ưu tiên album có `≥ album-min-songs` bài available, thiếu thì bù bằng album ít bài hơn.
- `static Set<String> NationalGenres.of(String national)`:
  - `""` → tập rỗng, nghĩa là không lọc;
  - `Việt Nam` → {Việt Nam, VPOP};
  - `Hàn Quốc` → {Hàn Quốc, KPOP};
  - `Âu Mỹ` → {Âu Mỹ, US-UK};
  - `Nhật Bản` → {JPOP};
  - giá trị khác → {chính giá trị đó}.
- `new-songs-release`:
  - tối đa 100 bài available, lọc theo `NationalGenres`;
  - sắp `releaseDate` giảm dần, bài null đứng sau, rồi tới `dateCreate` giảm dần.
- `new-albums-release`: lọc theo quốc gia, sắp `releaseDate` giảm dần (null đứng sau), tối đa 100 album.
- `GET /api/public/albums/{albumId}`: `songs` sắp theo `trackNumber` tăng dần (null đứng sau), chỉ gồm bài available.
- Kiểu trả về của các endpoint giữ nguyên: `suggestedSongs` và `suggestedAlbums` vẫn là `Page<…>`, các endpoint còn lại vẫn là `List`.

- [ ] Bước 1: Viết test.
  - Gợi ý bài khi có đủ dữ liệu: có 5 bài VPOP đứng trước 4 bài khác, không trùng ca sĩ.
  - Khi chỉ có 2 bài VPOP: trả về 2 bài VPOP và 7 bài khác.
  - Bài `available = false` không bao giờ xuất hiện. Kiểm cho cả gợi ý bài, mới phát hành và trang album.
  - Gợi ý album: album 1 bài chỉ xuất hiện khi không đủ album từ 2 bài trở lên.
  - `NationalGenres.of("Nhật Bản")` trả về `{JPOP}`; tab `Việt Nam` gồm cả bài VPOP.
  - `new-songs-release` sắp theo `releaseDate`, bài không có ngày đứng sau.
  - Trang album sắp theo `trackNumber`.
  - Giá trị mặc định của `DiscoveryProperties` khớp với properties.
- [ ] Bước 2: Chạy test, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(discovery): gợi ý ưu tiên nhạc Việt, mới phát hành theo ngày, lọc quốc gia đúng thể loại`.

### Task 8: FE — trang chủ, Mới phát hành, trang album

Spec mục 6.8, 6.8b và 6.9.

**Files:**
- Sửa:
  - `src/pages/Home/HomePage.jsx`
  - `src/pages/NewRelease/NewRelease.jsx`
  - `src/pages/Album/Album.jsx`
  - thẻ bài ở trang Mới phát hành (component đang dùng trong `NewRelease.jsx`)
  - test Jest và e2e liên quan, cùng fixtures `apiMock`
- Test: `__tests__` của các trang trên và `e2e/*.spec.js` liên quan.

**Interfaces:**
- Consumes:
  - `SongDTO.releaseDate` (chuỗi `YYYY-MM-DD`), `SongDTO.trackNumber`.
  - `AlbumDTO.releaseDate`, `AlbumDTO.albumType` (`ALBUM | EP | SINGLE | null`).
  - `songService.getNewSongsRelease("")`, `albumService.getAllNewAlbumsRelease("")` (đã có).

**Nội dung:**
- `HomePage`:
  - "Mới phát hành" lấy 9 bài đầu từ `getNewSongsRelease("")`.
  - "Nhạc hot gây bão" lấy 6 album đầu từ `getAllNewAlbumsRelease("")`.
  - "Gợi ý dành cho bạn" và "Có thể bạn muốn nghe" giữ nguồn như cũ.
  - Khối nào rỗng thì ẩn.
- `NewRelease`:
  - `NATIONALS` thêm `["Nhật Bản", "Nhật Bản"]`, đặt sau "Hàn Quốc".
  - Thẻ bài hiện năm phát hành (4 chữ số đầu của `releaseDate`) cạnh tên ca sĩ, dạng `Adele · 2021`. Không có ngày thì không hiện.
- `Album`:
  - Phần đầu trang hiện nhãn loại (`ALBUM`→"Album", `EP`→"EP", `SINGLE`→"Single"), năm phát hành và ca sĩ.
  - Danh sách bài giữ đúng thứ tự BE trả về.

- [ ] Bước 1: Viết test.
  - Jest:
    - Trang chủ gọi `getNewSongsRelease` cho khối "Mới phát hành" và gọi `getAllNewAlbumsRelease` cho khối "Nhạc hot gây bão".
    - Trang Mới phát hành có tab "Nhật Bản"; bấm tab thì gọi API với `"Nhật Bản"`; thẻ bài hiện `· 2021`.
    - Trang album hiện "Album · 2021" khi DTO có `albumType: "ALBUM"` và `releaseDate: "2021-11-19"`.
  - e2e: cập nhật mock cho khớp, thêm một kịch bản cho tab Nhật Bản.
- [ ] Bước 2: Chạy test, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy Jest, Playwright và `npm run build`, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(discovery): trang chủ, Mới phát hành và trang album dùng dữ liệu mới`.

### Task 9: Kiểm chứng thật (người điều phối làm, không giao subagent)

- Khởi động BE ở cổng 8081 với DB local và biến môi trường của người dùng. Để tác vụ iTunes chạy khoảng 10–15 phút, tức khoảng 200 bài.
- Truy vấn kết quả:
  - tỉ lệ khớp;
  - số album, và số album có từ 2 bài trở lên;
  - soi khoảng 30 album: tên, ảnh, bài, thứ tự, ca sĩ.
- Kiểm tra trên FE bằng Playwright headless Edge:
  - trang chủ có gợi ý trộn ca sĩ, 5 bài VPOP đứng đầu;
  - mục album có ảnh;
  - tab Việt Nam và Nhật Bản có bài;
  - mở một album thấy thứ tự đúng và phát được.
- Ghi kết quả vào ledger. Nếu thấy khớp nhầm thì mở vòng sửa cho Task 4.
