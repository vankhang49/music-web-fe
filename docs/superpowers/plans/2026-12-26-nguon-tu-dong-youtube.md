# Nguồn nhạc tự động từ YouTube — Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Mục tiêu:** BE tự lấy bài từ các playlist bảng xếp hạng và các kênh ca sĩ trên YouTube theo lịch, lọc rác và tạo bài đầy đủ thông tin. Dashboard có trang "Nguồn tự động" để quản lý.

**Kiến trúc:**
- `YouTubeClient` có thêm các lời gọi theo lô, mỗi lần tốn 1 đơn vị quota.
- Các hàm thuần lo phần lọc và làm sạch tên (`VideoFilter`, `TitleParser`).
- `FeedSyncService` điều phối việc đồng bộ từng nguồn, giữ khoá chạy và tạm dừng khi hết quota.
- `FeedScheduler` chạy theo cron và chạy một lượt khi khởi động; `FeedSeedLoader` nạp danh sách nguồn ban đầu.
- `FeedSourceRestController` cung cấp API quản lý; FE thêm trang `/dashboard/feed-sources`.

**Công nghệ:** Spring Boot 3.3, Hibernate 6, MySQL (`ddl-auto=update`), JUnit5/Mockito/MockMvc/MockRestServiceServer; React 18 CRA, bộ `src/ui`, Jest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-26-nguon-tu-dong-youtube-design.md` (commit 29f4cdb)

## Ràng buộc chung

- Repo:
  - FE: `D:\music-web-fe`, nhánh `feat/auto-sources`.
  - BE: worktree `D:\music-web-be-music-sources`, nhánh `feat/auto-sources`.
  - **Không đụng** `D:\music-web-be` và `D:\music-web-be-user-fix`.
- FE: không bao giờ stage `.env` hay `.idea/workspace.xml`. Luôn `git add <đường dẫn cụ thể>`. Không dùng git stash.
- Không thêm thư viện mới, ở cả FE lẫn BE.
- Bí mật chỉ đọc từ biến môi trường, không in ra, không commit. Không mở file key Firebase.
- Không đưa lời bài hát vào code hay dữ liệu test.
- Lệnh test BE (chỉ dùng lệnh có bộ lọc; **không chạy** `contextLoads` hay `MusicWebBeApplicationTests`; **không khởi động app**, vì `application.properties` trỏ tới DB remote):
  `JAVA_HOME=C:/Users/DELL/.jdks/corretto-17.0.14 ./gradlew test --tests 'com.project.musicwebbe.config.*' --tests 'com.project.musicwebbe.controller.*' --tests 'com.project.musicwebbe.service.*' --tests 'com.project.musicwebbe.entities.*' --tests 'com.project.musicwebbe.util.*' --tests 'com.project.musicwebbe.dto.*'`
  Mức hiện tại: 275 test đạt. Lớp test mới phải nằm trong các package trên.
- Lệnh test FE:
  - `CI=true npx react-scripts test --watchAll=false` (hiện 377 test);
  - `npx playwright test`;
  - `npm run build`.
- Lỗi API trả dạng `{"message": "…"}` tiếng Việt, qua `ExternalApiException` / `ExternalApiExceptionHandler`.
- Quyền quản lý: `hasAnyRole(ADMIN, ASSISTANT)` trong `SecurityConfiguration`.
- Thể loại seed: `VPOP`, `KPOP`, `JPOP`, `US-UK`.
- Cấu hình:
  - `app.feed.cron=${FEED_CRON:0 */5 * * * *}`;
  - `app.feed.run-on-startup=${FEED_RUN_ON_STARTUP:true}`;
  - `app.feed.exclude-keywords` và `app.feed.label-channels` có mặc định theo spec 5.4/5.5.
- Commit message tiếng Việt kiểu `feat(feed): …`, kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Ruling của người điều phối (ngoài spec)

- **App chưa có chức năng xoá bài hát** (không có DELETE `/api/auth/songs/{id}`, FE cũng không có nút xoá), nhưng spec 5.7b dựa vào việc admin xoá bài. Vì vậy thêm Task 6: endpoint xoá có dọn dữ liệu phụ thuộc, ghi `blocked_videos`, và nút xoá ở `SongList`.
- Hệ quả nếu ruling sai: thêm một tính năng xoá mà người dùng không yêu cầu trực tiếp. Bù lại, đây là cách duy nhất để dọn bài rác lọt qua bộ lọc.

## Trọng tâm khi review

1. Tiêu đề V-pop dạng `TÊN BÀI - CA SĨ` trên kênh không phải của hãng **không được** biến tên bài thành nghệ sĩ. Test nằm ở Task 3.
2. Từ khoá loại phải so theo từ nguyên vẹn: "Making My Way" và "BTS" vẫn được nhận, "MASHUP 500K" bị loại. Test nằm ở Task 3.
3. Hết quota giữa lượt: dừng cả lượt, các nguồn đã chạy giữ kết quả, các lượt sau bỏ qua trong 1 giờ. Test nằm ở Task 4.
4. Một nguồn ném lỗi bất kỳ (kênh bị xoá, playlist rỗng) không làm hỏng các nguồn khác. Test nằm ở Task 4.
5. Bấm "Cập nhật ngay" hai lần liên tiếp thì lần thứ hai nhận 409, và không có hai lượt chạy song song. Test nằm ở Task 4 và Task 7.

---

### Task 1: Dữ liệu — FeedSource, BlockedVideo, cột mới của Song, thể loại seed (BE)

**Files:**
- Tạo:
  - `entities/FeedSource.java`
  - `entities/FeedSourceType.java` (enum `PLAYLIST`, `CHANNEL`)
  - `entities/BlockedVideo.java`
  - `repository/FeedSourceRepository.java`
  - `repository/BlockedVideoRepository.java`
- Sửa:
  - `entities/Song.java`: thêm `metadataRefreshedAt` (LocalDateTime), `available` (Boolean, `@Column(name="available")`; giá trị null coi là true), `autoImported` (Boolean).
  - `repository/SongRepository.java`, `repository/ArtistRepository.java`, `repository/GenreRepository.java`.
- Test: `src/test/java/com/project/musicwebbe/entities/FeedEntitiesTest.java` (dạng unit, giống các test entities hiện có).

(Mọi đường dẫn BE tính từ `src/main/java/com/project/musicwebbe/`.)

**Interfaces (Produces):**
- `FeedSource`: các trường đúng như spec 5.1 (Lombok `@Data @Builder @NoArgsConstructor @AllArgsConstructor`), bảng `feed_sources`, `@UniqueConstraint(columnNames={"type","youtube_id"})`, `genre` là `@ManyToOne Genre`.
- `BlockedVideo`: `videoId` (PK, String), `blockedAt` (LocalDateTime).
- `FeedSourceRepository extends JpaRepository<FeedSource, Long>`, có thêm:
  - `boolean existsByTypeAndYoutubeId(FeedSourceType, String)`;
  - `List<FeedSource> findAllByEnabledTrueOrderByTypeAscFeedSourceIdAsc()` (enum sắp theo thứ tự khai báo: PLAYLIST trước CHANNEL, nên `@Enumerated(STRING)` không đúng thứ tự này → dùng `@Query` có `CASE` hoặc sắp lại trong service; người làm tự chọn).
- `BlockedVideoRepository extends JpaRepository<BlockedVideo, String>`.
- `SongRepository`:
  - `List<String> findExternalIdsBySourceAndExternalIdIn(MusicSource, Collection<String>)` (dạng `@Query`);
  - `List<Song> findRefreshCandidates(LocalDateTime before, Pageable)`: bài có `source = YOUTUBE` và (`metadataRefreshedAt` null hoặc < before);
  - `List<Song> findByArtistIdForDedupe(Long artistId)`: trả các bài của nghệ sĩ để so tên đã chuẩn hoá.
- `ArtistRepository`: `List<Artist> findAllByExternalIdIsNull()`.
- `GenreRepository`: `Optional<Genre> findFirstByGenreNameIgnoreCase(String)`.

- [ ] Bước 1: Viết test mapping:
  - `FeedSource` mặc định `enabled == true`, `initialized == false`, `lastAddedCount == 0`;
  - getter `Song.isAvailable()` (hoặc `Boolean available`) trả true khi giá trị null. Thêm phương thức `boolean isAvailableOrDefault()`.
- [ ] Bước 2: Chạy test, xác nhận FAIL.
- [ ] Bước 3: Viết code entity và repository.
- [ ] Bước 4: Chạy lại bộ test BE có bộ lọc, toàn bộ phải PASS.
- [ ] Bước 5: Commit `feat(feed): entity nguồn tự động, video bị chặn và cột mới của bài hát`.

### Task 2: Mở rộng YouTubeClient (BE)

**Files:**
- Sửa: `service/external/YouTubeClient.java`.
- Tạo:
  - `service/external/YouTubeQuotaExceededException.java` (extends `ExternalApiException`, HTTP 503, message "Hết hạn mức YouTube hôm nay");
  - `service/external/PlaylistPage.java`, `service/external/ChannelInfo.java`, `service/external/PlaylistInfo.java`.
- Test: `src/test/java/com/project/musicwebbe/service/YouTubeClientFeedTest.java` (MockRestServiceServer, giống `YouTubeClientTest`).

**Interfaces (Produces):**
- `record PlaylistItem(String videoId, Instant publishedAt)` và `record PlaylistPage(List<PlaylistItem> items, String nextPageToken)`.
- `PlaylistPage fetchPlaylistPage(String playlistId, String pageToken)`: gọi `playlistItems?part=contentDetails&maxResults=50`. `publishedAt` lấy từ `contentDetails.videoPublishedAt`, không có thì null.
- `List<YouTubeVideo> fetchVideos(Collection<String> ids)`:
  - chia lô 50 id;
  - dùng lại hàm đọc item của `fetchVideo` (tách ra thành phương thức riêng);
  - bỏ qua id không có trong kết quả.
- `record ChannelInfo(String channelId, String title, String uploadsPlaylistId, String avatarUrl)`:
  - `ChannelInfo fetchChannelById(String channelId)`;
  - `ChannelInfo fetchChannelByHandle(String handle)` (dùng `forHandle`).

  Cả hai trả null khi không tìm thấy.
- `record PlaylistInfo(String playlistId, String title)`; `PlaylistInfo fetchPlaylist(String playlistId)`, trả null khi không tìm thấy.
- Mọi lời gọi: HTTP 403 có `error.errors[0].reason` là `quotaExceeded` hoặc `dailyLimitExceeded` thì ném `YouTubeQuotaExceededException`. Các lỗi khác giữ nguyên cách xử lý hiện tại. Không đưa key vào message hay cause.

- [ ] Bước 1: Viết test:
  - `fetchPlaylistPage` đọc 2 item và `nextPageToken`;
  - `fetchVideos` với 51 id gọi 2 request (50 + 1);
  - `fetchChannelByHandle` đọc `relatedPlaylists.uploads` và avatar;
  - 403 `quotaExceeded` ném `YouTubeQuotaExceededException`;
  - kênh không tồn tại trả null.
- [ ] Bước 2: Chạy, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(feed): YouTubeClient đọc playlist, video theo lô, kênh và phát hiện hết quota`.

### Task 3: Bộ lọc và làm sạch tên (hàm thuần, BE)

**Files:**
- Tạo:
  - `service/feed/VideoFilter.java`
  - `service/feed/TitleParser.java`
  - `service/feed/NameNormalizer.java`
- Test:
  - `src/test/java/com/project/musicwebbe/service/feed/VideoFilterTest.java`
  - `src/test/java/com/project/musicwebbe/service/feed/TitleParserTest.java`

**Interfaces (Produces):**
- `NameNormalizer.normalize(String) -> String`: bỏ dấu tiếng Việt (gồm cả đ→d), chuyển chữ thường, gộp khoảng trắng, trim.
- `VideoFilter(List<String> excludeKeywords)`; `boolean accepts(YouTubeVideo v)`. Điều kiện theo spec 5.4:
  - embeddable, public, không bị chặn ở VN, không live;
  - `90 ≤ durationSec ≤ 480`;
  - không chứa từ khoá loại, so theo **từ hoặc cụm từ nguyên vẹn** trên tiêu đề đã normalize.
- `record ParsedTitle(String artistName /*null nếu không tách*/, String songTitle)`.
- `TitleParser(List<String> labelChannels)`, gồm:
  - `ParsedTitle parse(String rawTitle, String channelTitle, Set<String> knownArtistNamesNormalized)`;
  - `String cleanChannelName(String channelTitle)`.
  - Luật tách đúng theo spec 5.5 (đã sửa sau builder check): chỉ tách khi kênh thuộc danh sách hãng (so bằng `normalize`), hoặc một vế khớp nghệ sĩ đã biết. `ft./feat./x` ở lại trong tên bài. Tên sau làm sạch mà rỗng thì giữ tiêu đề gốc.

- [ ] Bước 1: Viết test. Tiêu đề lấy nguyên văn từ dữ liệu thật trong spec mục 1 và lần chạy thử:
  - `VideoFilter`:
    - loại `"MASHUP 500K NHẠC HIT DC TÂM - NHẠC CỔ REMIX SIÊU CUỐN"`;
    - loại `"Mở Lòng Vì Ai Remix (Hot Tiktok)…"`;
    - nhận `"Making My Way"`;
    - nhận `"BTS (방탄소년단) 'Dynamite' Official MV"`;
    - loại khi thời lượng 89 hoặc 481; nhận khi 90 hoặc 480;
    - loại khi `embeddable=false` hoặc khi live.
  - `TitleParser`:
    - `parse("SON TUNG M-TP | SUPERCAR | OFFICIAL MUSIC VIDEO", "Sơn Tùng M-TP Official", Set.of("son tung m-tp"))` → artist `"SON TUNG M-TP"`, title `"SUPERCAR"`;
    - `parse("Tìm Em - Quốc Thiên ft. HNGLE | Live Concert SKYNOTE 2026", "Quốc Thiên Official", Set.of())` → artist null (kênh không phải của hãng, không vế nào khớp), title `"Tìm Em - Quốc Thiên ft. HNGLE"`;
    - `parse("ILLIT (아일릿) '체포하겠어 (You’re Under Arrest)’ Official MV", "HYBE LABELS", Set.of())` → artist `"ILLIT (아일릿)"`, title `"체포하겠어 (You’re Under Arrest)"`;
    - `parse("[MV] BESTie(베스티) _ Love Options(연애의 조건)", "1theK (원더케이)", Set.of())` → artist `"BESTie(베스티)"`, title `"Love Options(연애의 조건)"`;
    - `parse("GREY D - dự báo thời tiết hôm nay mưa | official visualizer", "ST.319 Entertainment", Set.of("grey d"))` → artist `"GREY D"`, title `"dự báo thời tiết hôm nay mưa"`;
    - `cleanChannelName("Sơn Tùng M-TP Official")` = `"Sơn Tùng M-TP"`;
    - `cleanChannelName("Justin Bieber - Topic")` = `"Justin Bieber"`;
    - `cleanChannelName("TaylorSwiftVEVO")` = `"TaylorSwift"`.
- [ ] Bước 2: Chạy, xác nhận FAIL.
- [ ] Bước 3: Viết code. Regex do người làm tự chọn, miễn các test trên đạt.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(feed): bộ lọc video và làm sạch tên bài, tách nghệ sĩ`.

### Task 4: FeedSyncService — đồng bộ, khoá, quota, làm mới (BE)

**Files:**
- Tạo:
  - `service/feed/FeedSyncService.java`
  - `service/feed/FeedProperties.java` (`@ConfigurationProperties("app.feed")`: `cron`, `runOnStartup`, `excludeKeywords`, `labelChannels`, `channelInitialCount=20`, `playlistMaxItems=200`, `refreshAfterDays=25`, `refreshBatchMax=500`)
  - `service/feed/SyncReport.java`
- Sửa: `src/main/resources/application.properties`, thêm các khoá `app.feed.*` với giá trị mặc định ở phần "Ràng buộc chung". Chỉ thêm dòng mới, không đổi dòng cũ.
- Test: `src/test/java/com/project/musicwebbe/service/feed/FeedSyncServiceTest.java` (Mockito: `YouTubeClient` và các repository đều là mock).

**Interfaces:**
- Consumes: Task 1 (entities/repos), Task 2 (client), Task 3 (filter/parser/normalizer). `MusicImportService` có sẵn cách tìm nghệ sĩ theo kênh; được tách thành hàm dùng chung hoặc gọi trực tiếp, người làm tự chọn.
- Produces:
  - `boolean isRunning()`;
  - `SyncReport runAll()`: đồng bộ mọi nguồn đang bật, PLAYLIST trước CHANNEL, rồi chạy làm mới nếu đã quá 24 giờ kể từ lần làm mới trước. Đang chạy thì ném `ExternalApiException(409, "Đang cập nhật, thử lại sau")`. Đang trong thời gian tạm dừng vì quota (1 giờ) thì trả report rỗng, không gọi API;
  - `boolean startAsync()`: chạy `runAll` trên thread riêng; trả false nếu đang chạy;
  - `LocalDateTime lastRunAt()` và `int lastRunAdded()`;
  - `record SyncReport(int added, int sourcesOk, int sourcesFailed, boolean quotaExceeded)`.
- Hành vi theo spec 5.3, 5.5, 5.6, 5.7, 5.7b:
  - bỏ qua videoId đã có trong `songs` hoặc trong `blocked_videos`;
  - chống trùng phiên bản theo (nghệ sĩ chính, tên đã normalize);
  - gộp nghệ sĩ: tìm theo tên đã normalize trong nhóm `externalId == null`, rồi gắn channelId và avatar vào bản ghi đó;
  - mỗi bài lưu trong transaction riêng (`TransactionTemplate`); lỗi `DataIntegrityViolationException` thì bỏ qua bài đó;
  - bài tạo mới có `autoImported = true`, `available = true`, `metadataRefreshedAt = now`;
  - CHANNEL: lần đầu xét 20 mục rồi đặt `initialized = true`; các lần sau dừng khi `publishedAt < lastSyncAt`, tối đa 2 trang;
  - lỗi của một nguồn ghi vào `lastError` (tối đa 500 ký tự, tiếng Việt); chạy thành công thì `lastError = null`;
  - `YouTubeQuotaExceededException`: ghi lỗi cho nguồn đang chạy, dừng lượt, bật tạm dừng 1 giờ;
  - làm mới: chỉ đổi tên khi `autoImported = true`; video biến mất hoặc không còn nhúng được thì `available = false`;
  - nguồn chưa có `uploadsPlaylistId` thì lấy qua `fetchChannelById` rồi lưu lại.
- Thiếu `YOUTUBE_API_KEY` (client ném 503 "Chưa cấu hình YouTube API"): `runAll` ghi log cảnh báo và trả report rỗng, không ghi `lastError`.

- [ ] Bước 1: Viết test:
  - `playlistSource_addsOnlyNewAcceptedVideos`;
  - `skipsBlockedVideos`;
  - `channelFirstRun_takes20_andMarksInitialized`;
  - `channelLaterRun_stopsAtLastSyncAt`;
  - `failingSource_doesNotStopOthers_andRecordsLastError`;
  - `quotaExceeded_stopsRun_andPausesOneHour`;
  - `secondRunWhileRunning_throws409` (dùng latch);
  - `sameArtistSameNormalizedTitle_isSkipped`;
  - `artistByNameWithoutChannel_getsChannelAttached`;
  - `refresh_marksUnavailable_andKeepsManualTitle`;
  - `missingApiKey_returnsEmptyReport_withoutLastError`.
- [ ] Bước 2: Chạy, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(feed): dịch vụ đồng bộ nguồn tự động, khoá chạy, quota và làm mới dữ liệu`.

### Task 5: Lịch chạy, chạy khi khởi động, nạp nguồn ban đầu (BE)

**Files:**
- Tạo:
  - `service/feed/FeedScheduler.java`
  - `service/feed/FeedSeedLoader.java`
  - `src/main/resources/feed-sources-seed.json`: giai đoạn này chỉ có 4 playlist trong spec 5.9; Task 7 bổ sung kênh.
- Sửa: lớp `@SpringBootApplication` hoặc một lớp `@Configuration`, thêm `@EnableScheduling` và `@EnableConfigurationProperties(FeedProperties.class)`.
- Test:
  - `src/test/java/com/project/musicwebbe/service/feed/FeedSeedLoaderTest.java`
  - `src/test/java/com/project/musicwebbe/service/feed/FeedSchedulerTest.java`

**Interfaces:**
- `FeedScheduler`:
  - `@Scheduled(cron = "${app.feed.cron}", zone = "Asia/Ho_Chi_Minh") void scheduled()` gọi `runAll()`, bắt và ghi log mọi exception (409 thì chỉ ghi debug);
  - `@EventListener(ApplicationReadyEvent.class) void onReady()`: nếu `runOnStartup` bật thì gọi `startAsync()`.
- `FeedSeedLoader`:
  - `@EventListener(ApplicationReadyEvent.class) @Order(0)`, chạy trước `onReady` của scheduler (scheduler dùng `@Order(1)`);
  - đảm bảo 4 thể loại seed tồn tại (`findFirstByGenreNameIgnoreCase`);
  - nếu `feedSourceRepository.count() == 0` thì đọc file JSON (mảng `{type, youtubeId, genre, title}`) và lưu.
- Định dạng JSON: `[{"type":"PLAYLIST","youtubeId":"PL4fGSI1pDJn4FPCRZtojwqQro5GPY6cuV","genre":"VPOP","title":"Top 100 Music Videos Vietnam"}, …]`.
  - Playlist US: dùng `PL4fGSI1pDJn6O1LS0XSdF3RyO0Rq_LDeI` (Top 100 Songs United States). Task 7 có thể đổi sang bản Music Videos nếu tra được.

- [ ] Bước 1: Viết test:
  - `seedLoader_insertsWhenEmpty_andCreatesGenres`;
  - `seedLoader_skipsWhenNotEmpty`;
  - `onReady_startsAsyncWhenEnabled` và `onReady_doesNothingWhenDisabled`;
  - `scheduled_swallowsExceptions`.
- [ ] Bước 2: Chạy, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(feed): lịch chạy, chạy khi khởi động và nạp nguồn ban đầu`.

### Task 6: Xoá bài hát và chặn video (BE + FE)

**Files:**
- BE:
  - sửa `controller/auth/SongAuthRestController.java` (thêm `@DeleteMapping("/{songId}")`; `updateSong` đặt `autoImported = false`);
  - sửa `service/song/ISongService.java` và `service/song/impl/SongService.java`;
  - sửa `config/SecurityConfiguration.java`: DELETE `/api/auth/songs/**` chỉ cho ADMIN và ASSISTANT. Kiểm tra quy tắc PUT/POST bài hát hiện có, làm theo đúng mẫu đó.
- BE test: `src/test/java/com/project/musicwebbe/controller/auth/SongDeleteEndpointTest.java`.
- FE:
  - sửa `src/core/services/SongService.js` (thêm `deleteSong(id)`);
  - sửa `src/pages/Dashboard/Song/SongList.jsx` (nút xoá trên mỗi dòng, hộp xác nhận "Xoá bài này? Lượt nghe, yêu thích và bình luận của bài cũng bị xoá.", xoá xong thì toast "Đã xoá bài" và tải lại danh sách).
- FE test: Jest cho `SongList` (đã có thư mục test thì đặt cạnh test cũ).

**Interfaces:**
- `void deleteSongCompletely(Long songId)` trong `SongService`, `@Transactional`:
  - xoá mọi bản ghi tham chiếu tới bài. Người làm phải tra toàn bộ entity có quan hệ tới `Song`: `Favorite`, `SongListen`, playlist-song, `Comment` cùng cảm xúc bình luận, các bảng nối `song_genre` và `song_artist`;
  - nếu bài có `source = YOUTUBE` thì lưu `BlockedVideo(externalId, now)`;
  - không tìm thấy bài thì endpoint trả 404 `{"message":"Không tìm thấy bài hát"}`.
- Thêm tay bài YouTube (POST bài hát có sẵn) với videoId nằm trong `blocked_videos` thì xoá dòng chặn đó.

- [ ] Bước 1: Viết test BE:
  - `delete_asAdmin_removesSongAndDependents_andBlocksYouTubeVideo`;
  - `delete_asListener_is403`;
  - `delete_missing_is404`;
  - `update_setsAutoImportedFalse`;
  - `createYouTube_unblocksVideo`.

  Viết test FE: bấm xoá thì mở hộp xác nhận; xác nhận thì gọi `deleteSong`, hiện toast và tải lại danh sách.
- [ ] Bước 2: Chạy, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy bộ test BE và Jest FE, toàn bộ PASS.
- [ ] Bước 5: Commit riêng từng repo: `feat(songs): xoá bài hát kèm dữ liệu liên quan, chặn video YouTube đã xoá`.

### Task 7: API quản lý nguồn (BE)

**Files:**
- Tạo:
  - `controller/auth/FeedSourceRestController.java`
  - `dto/feedDTO/FeedSourceDTO.java`, `dto/feedDTO/FeedSourceCreateRequest.java`, `dto/feedDTO/FeedSourceUpdateRequest.java`, `dto/feedDTO/SyncStatusDTO.java`
  - `service/feed/FeedSourceService.java`
  - `service/feed/YouTubeUrlParser.java`
- Sửa: `config/SecurityConfiguration.java`, thêm `/api/auth/feed-sources` và `/api/auth/feed-sources/**` vào nhóm `hasAnyRole(ADMIN, ASSISTANT)` của import.
- Test:
  - `src/test/java/com/project/musicwebbe/controller/auth/FeedSourceEndpointTest.java`
  - `src/test/java/com/project/musicwebbe/service/feed/YouTubeUrlParserTest.java`

**Interfaces:**
- Endpoint đúng như bảng ở spec 5.8.
- `FeedSourceDTO`: `{feedSourceId, type, youtubeId, title, genreId, genreName, enabled, lastSyncAt, lastAddedCount, lastError, url}`. Trong đó `url` là link YouTube:
  - playlist: `https://www.youtube.com/playlist?list=<id>`;
  - kênh: `https://www.youtube.com/channel/<id>`.
- `SyncStatusDTO`: `{running, lastRunAt, lastRunAdded}`.
- `YouTubeUrlParser.parse(String url) -> record ParsedSourceUrl(FeedSourceType type, String id, boolean isHandle)`. URL không hợp lệ thì ném `ExternalApiException(400, "Link không phải kênh hoặc playlist YouTube")`. Mix `RD…` thì bị từ chối với cùng thông báo đó.
- POST trùng nguồn thì trả 409 "Nguồn này đã có". Kênh hoặc playlist không tồn tại thì trả 400 "Không tìm thấy kênh hoặc playlist".

- [ ] Bước 1: Viết test:
  - parser nhận `https://www.youtube.com/@sontungmtp`, `https://youtube.com/channel/UCxxxxxxxxxxxxxxxxxxxxxx`, `https://www.youtube.com/playlist?list=PL4fGSI1pDJn4FPCRZtojwqQro5GPY6cuV`, `https://www.youtube.com/watch?v=abc&list=PLx`;
  - parser từ chối `https://youtu.be/abc`, `https://www.youtube.com/watch?v=abc&list=RDabc`, `https://example.com`;
  - endpoint: GET trả danh sách; POST thành công, 409 khi trùng, 400 khi link sai; PATCH bật/tắt; DELETE không xoá bài; POST `/sync` trả 202, đang chạy thì 409; GET `/sync/status`; LISTENER gọi thì 403.
- [ ] Bước 2: Chạy, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy bộ test BE, toàn bộ PASS.
- [ ] Bước 5: Commit `feat(feed): API quản lý nguồn tự động`.

### Task 8: Lập danh sách kênh ban đầu (BE, cần YouTube API thật)

**Files:**
- Sửa: `src/main/resources/feed-sources-seed.json`, `src/main/resources/application.properties` (danh sách mặc định `app.feed.label-channels`, chỉ thêm hoặc sửa dòng của chính khoá này).
- Ghi chú nguồn: `docs/feed-sources-seed.md` trong repo BE, gồm bảng tên kênh, channelId, thể loại và lý do chọn.

**Cách làm:**
- Lấy key từ biến môi trường người dùng: `powershell -NoProfile -c "[Environment]::GetEnvironmentVariable('YOUTUBE_API_KEY','User')"`. Chỉ dùng trong lệnh, **không in ra**.
- Được dùng `search.list` (100 đơn vị/lần), tổng cộng không quá 3.000 đơn vị. Ưu tiên `channels.list?forHandle=` (1 đơn vị) khi đoán được handle.
- Mục tiêu: khoảng 15–20 kênh chính thức cho mỗi thể loại VPOP, KPOP, JPOP, US-UK.
  - Bắt buộc có: Sơn Tùng M-TP Official, Negav, Quốc Thiên Official, Justin Bieber, Camila Cabello.
  - Chọn ca sĩ dựa trên nghệ sĩ xuất hiện trong 4 playlist bảng xếp hạng (đọc bằng `playlistItems`).
  - Ưu tiên kênh cá nhân chính thức có nút "Official Artist Channel"; với K-pop có thể dùng kênh của hãng (HYBE LABELS, SMTOWN, JYP Entertainment, YG ENTERTAINMENT).
  - Mọi channelId phải kiểm lại bằng `channels.list` (kênh tồn tại và tên khớp).
- Bổ sung danh sách kênh của hãng cho `app.feed.label-channels`.
- Thử tìm id playlist "Top 100 Music Videos United States" của "YouTube Music Global Charts"; tìm thấy thì thay id trong seed.

- [ ] Bước 1: Tra cứu và lập danh sách.
- [ ] Bước 2: Viết JSON, chạy lại `FeedSeedLoaderTest` và bộ test BE, toàn bộ PASS.
- [ ] Bước 3: Commit `feat(feed): danh sách kênh ca sĩ ban đầu cho VPOP, KPOP, JPOP, US-UK`.

### Task 9: Trang "Nguồn tự động" (FE)

**Files:**
- Tạo:
  - `src/core/services/FeedSourceService.js`
  - `src/pages/Dashboard/FeedSources/FeedSources.jsx`
- Sửa:
  - `src/routes/index.js` (route `/dashboard/feed-sources`, đặt cạnh route `import-jamendo` và dùng cùng cách bảo vệ quyền);
  - `src/data/index.js` (mục `{ id: 'feed-sources', label: 'Nguồn tự động', link: '/dashboard/feed-sources', icon: <IoSyncOutline size={22} /> }`, ngay sau `import-jamendo`; icon lấy từ `react-icons/io5` có sẵn).
- Test:
  - `src/pages/Dashboard/FeedSources/__tests__/FeedSources.test.jsx`;
  - e2e `e2e/feed-sources.spec.js`, dùng mock API theo fixtures `apiMock` hiện có.

**Interfaces:**
- `FeedSourceService`:
  - `list()`, `create({url, genreId})`, `update(id, {enabled?, genreId?})`, `remove(id)`;
  - `sync()` (POST `/sync`), `status()`.

  Dùng `axiosClient` hiện có với các đường dẫn `auth/feed-sources…`.
- Giao diện đúng theo spec 5.10, dùng các thành phần `src/ui` và `DashboardParts` như trang `JamendoImport.jsx`. Các chuỗi bắt buộc:
  - "Nguồn tự động", "+ Thêm nguồn", "Cập nhật ngay", "Đang cập nhật…";
  - "Xoá nguồn này? Bài đã nhập vẫn giữ lại.";
  - "Đã thêm N bài mới".

  Thể loại lấy từ `GenreService` hiện có. Khi đang chạy, hỏi `/sync/status` mỗi 3 giây và dừng hỏi khi rời trang.

- [ ] Bước 1: Viết test Jest:
  - hiện bảng từ dữ liệu `list()`;
  - thêm nguồn thành công thì tải lại danh sách; thêm lỗi 409 thì hiện "Nguồn này đã có";
  - bật/tắt gọi `update`;
  - xoá có xác nhận;
  - "Cập nhật ngay" vô hiệu nút, hỏi trạng thái cho tới khi `running=false`, rồi toast "Đã thêm N bài mới" (dùng fake timers);
  - hiện `lastError` của nguồn.

  Viết test e2e: mở trang, thấy bảng, thêm nguồn.
- [ ] Bước 2: Chạy, xác nhận FAIL.
- [ ] Bước 3: Viết code.
- [ ] Bước 4: Chạy Jest, Playwright và `npm run build`, toàn bộ PASS (chỉ còn các mục skip vốn có).
- [ ] Bước 5: Commit `feat(feed): trang Dashboard quản lý nguồn tự động`.

### Task 10: Kiểm chứng thật (người điều phối làm, không giao subagent)

- Khởi động lại BE ở cổng 8081 với DB local Docker và biến môi trường của người dùng, theo cách đã dùng trong phiên.
- Xem log lượt chạy khi khởi động: số bài thêm, nguồn lỗi.
- Truy vấn DB lấy khoảng 30 bài mới (tên bài, nghệ sĩ, thể loại) để soi chất lượng làm sạch tên.
- Phát thử vài bài trên FE.
- Ghi kết quả vào ledger. Nếu chất lượng tên kém thì mở vòng sửa cho Task 3 hoặc Task 8.
