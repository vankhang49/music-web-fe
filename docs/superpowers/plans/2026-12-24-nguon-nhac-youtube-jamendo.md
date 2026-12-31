# Nguồn nhạc YouTube + Jamendo — Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay Firebase Storage bằng hai nguồn nhạc lấy qua API: YouTube (khung nhúng chính thức) và Jamendo (MP3 giấy phép CC). BE làm trung gian gọi API. Ảnh lấy từ API. Bỏ hẳn chức năng tải file lên.

**Architecture:**
- BE (Spring Boot 3.3) thêm `source`/`externalId`/`licenseUrl` cho bài, nghệ sĩ, album. Hai client `RestClient` gọi YouTube Data API v3 và Jamendo v3. Có API xem trước/nhập bài dưới `/api/auth/import/**`.
- FE (React 18) thay `audioRef` bằng một bộ phát chung gồm hai adapter (`<audio>` và `YT.Player`). Khung YouTube nổi ở góc, phủ lên `VideoSlot` khi có.
- Trang quản trị: dán link YouTube và nhập từ Jamendo.

**Tech Stack:**
- BE: Java 17 (`C:/Users/DELL/.jdks/corretto-17.0.14`), Spring Boot 3.3, Gradle, JUnit 5 + Mockito + `MockRestServiceServer`.
- FE: React 18 CRA, Tailwind, bộ `src/ui`, Jest + Testing Library, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-24-nguon-nhac-youtube-jamendo-design.md`. Đọc cả spec, đặc biệt mục 3 và 5.

## Global Constraints

- **Repo và nhánh:**
  - BE làm trong worktree `D:\music-web-be-music-sources`, nhánh `feat/music-sources`.
  - FE làm trong `d:\music-web-fe`, nhánh `feat/music-sources`.
  - Không push, không merge vào `main`.
- **File không được đụng:**
  - Trong `D:\music-web-be`: `WebSocketBrokerConfig.java`, `WebSocketConfig.java`, `application.properties` đang có thay đổi chưa commit của chủ dự án. Không sửa, không stage, không stash, không reset chúng.
  - FE: không stage hoặc commit `.env` và `.idea/workspace.xml`. Luôn `git add` theo đường dẫn cụ thể.
- **Không thêm thư viện:**
  - BE không thêm dependency. Gọi HTTP bằng `org.springframework.web.client.RestClient`.
  - FE không thêm gói npm. YouTube IFrame API nạp bằng thẻ script `https://www.youtube.com/iframe_api`.
- **Bí mật chỉ qua biến môi trường:**
  - `YOUTUBE_API_KEY`, `JAMENDO_CLIENT_ID` → `app.youtube.api-key=${YOUTUBE_API_KEY:}`, `app.jamendo.client-id=${JAMENDO_CLIENT_ID:}`.
  - Không log, không trả khoá trong response lỗi.
- **Mã lỗi của BE:**
  - Thiếu khoá → **503** `{"message":"Chưa cấu hình YouTube API"}` hoặc `{"message":"Chưa cấu hình Jamendo"}`.
  - Video không hợp lệ → **422** `{"message": "..."}`.
  - Trùng bài → **409**.
  - API ngoài lỗi hoặc quá 5 giây → **502** `{"message":"Không gọi được YouTube/Jamendo, thử lại sau"}`.
- **Quyền:** `/api/auth/import/**` chỉ `hasAnyRole(ADMIN, ASSISTANT)`.
- **Quy định của YouTube:**
  - Khung YouTube hiển thị tối thiểu **200×200**: kích thước khung nổi 224×224 trên máy tính, 200×200 khi màn hình hẹp hơn 768px.
  - Không phủ lớp nào lên khung.
  - Tham số player: `controls=0`, `playsinline=1`, `rel=0`. Iframe có `tabIndex=-1`.
- **Câu chữ cố định:**
  - Toast lỗi phát: `"Không phát được bài này"`.
  - Ghi nguồn Jamendo: `"Nguồn: Jamendo · Giấy phép"`.
  - Ghi nguồn YouTube: `"Xem trên YouTube"`.
  - Mục menu và tiêu đề trang: `"Nhập từ Jamendo"`, route `/dashboard/import-jamendo`.
- **Test:**
  - BE chạy bằng `JAVA_HOME=C:/Users/DELL/.jdks/corretto-17.0.14 ./gradlew test --tests '<lớp>'`. Không chạy `MusicWebBeApplicationTests` (contextLoads), không khởi động app với DB.
  - FE unit: `CI=true npx react-scripts test --watchAll=false <đường dẫn>`. FE E2E: `npx playwright test <file>`.
  - E2E không được gọi mạng thật tới YouTube hay Jamendo.
- **Dữ liệu test:** không có lời bài hát trong code, dữ liệu test hay ảnh chụp. Dùng tên giả như "Bài thử 1".
- **Ngôn ngữ:** giao diện tiếng Việt. Commit message tiếng Việt kiểu `feat(...)`/`fix(...)`, kết thúc bằng dòng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Link YouTube có tham số thừa** (`&t=42s`, `&list=...`, `youtu.be/ID?si=...`, `m.youtube.com`, `/shorts/ID`) vẫn lấy đúng mã 11 ký tự. Link không phải YouTube thì trả 422. → test ở Task 2.
2. **Video đang livestream hoặc sắp phát** (`liveBroadcastContent != "none"`, thời lượng `P0D`) bị từ chối 422, không lưu bài thời lượng 0. → test ở Task 2.
3. **Chuyển nhanh giữa bài YouTube và bài Jamendo:** chỉ một nguồn phát tại một thời điểm. Khi bài hiện tại là YouTube thì `<audio>` phải dừng, và ngược lại. → test ở Task 7.
4. **Nhập Jamendo nhiều bài cùng nghệ sĩ/album trong một lần** chỉ tạo một nghệ sĩ và một album. Nhập lại lần hai thì mọi bài thành `skipped`. → test ở Task 4.
5. **Bài không có `source`** (dữ liệu tạo tay, `songUrl` rỗng): bấm phát thì hiện toast "Không phát được bài này", nút về trạng thái dừng, không có lỗi "Uncaught". → test ở Task 6.

---

## Phần BE (worktree `D:\music-web-be-music-sources`)

Package gốc: `com.project.musicwebbe` (viết tắt `…` dưới đây).

### Task 0: Worktree và nhánh BE gộp

**Files:** không có file mới. Chỉ thao tác git.

- [ ] **Step 1:** Trong `D:\music-web-be`, chạy `git worktree add -b feat/music-sources D:/music-web-be-music-sources fix/fe-contract`. Không đụng working tree của `D:\music-web-be`.
- [ ] **Step 2:** Trong worktree mới, chạy `git merge --no-ff fix/user-account`. Khi xử lý xung đột, giữ đủ hành vi của cả hai nhánh:
  - `SecurityConfiguration`: giữ mọi rule của `fix/fe-contract`, cộng thêm `permitAll` cho `/api/public/password-reset/**` của `fix/user-account` nếu có xung đột.
  - `application.properties`: giữ mọi dòng cấu hình mail, `RESET_CODE_SECRET`, `FORWARD_HEADERS_STRATEGY`.
  - `UserService` và các file khác: lấy phần sửa của nhánh tương ứng.
  - Commit merge với message `merge: gộp fix/fe-contract và fix/user-account cho nguồn nhạc mới`.
- [ ] **Step 3:** Chạy toàn bộ test trừ contextLoads:
  `JAVA_HOME=C:/Users/DELL/.jdks/corretto-17.0.14 ./gradlew test --tests 'com.project.musicwebbe.config.*' --tests 'com.project.musicwebbe.controller.*' --tests 'com.project.musicwebbe.service.*' --tests 'com.project.musicwebbe.entities.*' --tests 'com.project.musicwebbe.util.*'`
  Expected: BUILD SUCCESSFUL. Số test bằng tổng hai nhánh (khoảng 80). Ghi lại con số trong báo cáo.
- [ ] **Step 4:** Nếu test hỏng do xung đột gộp thì sửa, rồi commit `fix: sửa xung đột sau khi gộp nhánh`.

### Task 1: Mô hình dữ liệu và DTO

**Files:**
- Create: `…/entities/MusicSource.java`
- Modify: `…/entities/Song.java`, `…/entities/Artist.java`, `…/entities/Album.java`
- Modify: `…/dto/songDTO/SongDTO.java`, `…/dto/artistDTO/SongOfArtistDTO.java`, `…/dto/albumDTO/SongOfAlbumDTO.java`, `…/dto/playlistDTO/SongOfPlaylistDTO.java`, `…/dto/commentDTO/SongOfCommentDTO.java`, `…/util/ConvertEntityToDTO.java`, cùng mọi chỗ khác đang copy `songUrl` (tìm bằng grep `songUrl` trong `src/main/java`).
- Modify: `…/repository/SongRepository.java`, `ArtistRepository.java`, `AlbumRepository.java`
- Test: `src/test/java/…/entities/MusicSourceModelTest.java`, `src/test/java/…/util/SongSourceMappingTest.java`

**Interfaces:**
- Produces:
  - `enum MusicSource { YOUTUBE, JAMENDO }`.
  - `Song`: thêm `@Enumerated(EnumType.STRING) MusicSource source`, `String externalId` (length 64), `String licenseUrl` (length 255). Thêm unique constraint `uk_song_source_external` trên `(source, external_id)`.
  - `Artist` và `Album`: thêm `source`, `externalId`, và unique constraint tương tự (`uk_artist_source_external`, `uk_album_source_external`).
  - Bỏ `@NotBlank` khỏi `Song.songUrl`, `Song.coverImageUrl`, `Artist.avatar`, `Album.coverImageUrl`.
  - Mọi DTO bài hát có thêm `source` (String, tên enum, hoặc null), `externalId`, `licenseUrl`.
  - Repository: `Optional<Song> findBySourceAndExternalId(MusicSource, String)`, cùng chữ ký cho `ArtistRepository` và `AlbumRepository`.

- [ ] **Step 1: Viết test hỏng.**
  - `MusicSourceModelTest`: dùng `jakarta.validation.Validator`, kiểm tra `Song` có title, `songUrl=null`, `coverImageUrl=null` thì `validator.validate(song)` rỗng. Tương tự với `Artist(avatar=null)` và `Album(coverImageUrl=null)`.
  - `SongSourceMappingTest`: `convertToSongDTO(song)` với `source=YOUTUBE`, `externalId="knW7-x7Y7RE"`, `licenseUrl=null`. Assert DTO có `source == "YOUTUBE"`, `externalId == "knW7-x7Y7RE"`. Làm tương tự cho đường dựng `SongOfArtistDTO` và `SongOfAlbumDTO` trong `convertToArtistDTO`/`convertToAlbumDTO`.
- [ ] **Step 2:** Chạy `./gradlew test --tests '*MusicSourceModelTest' --tests '*SongSourceMappingTest'`. Expected: FAIL (biên dịch lỗi vì chưa có `MusicSource`).
- [ ] **Step 3:** Cài đặt theo Interfaces.
- [ ] **Step 4:** Chạy lại 2 test ở trên và các test `util.*`, `controller.*`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(model): thêm nguồn bài hát (YouTube/Jamendo) cho bài, nghệ sĩ, album`.

### Task 2: Client YouTube và API xem trước

**Files:**
- Create: `…/util/YouTubeUrls.java`, `…/util/IsoDuration.java`
- Create: `…/config/ExternalApiConfig.java` (bean `RestClient externalRestClient`, timeout kết nối và đọc đều 5 giây; `@ConfigurationProperties` hoặc `@Value` cho `app.youtube.api-key`, `app.jamendo.client-id`)
- Create: `…/exception/ExternalApiException.java` và một `@RestControllerAdvice` trả `{"message"}` theo `ExternalApiException.status`
- Create: `…/service/external/YouTubeClient.java`, `…/service/external/YouTubeVideo.java` (record)
- Create: `…/dto/importDTO/YouTubePreviewRequest.java` (`String url`), `…/dto/importDTO/YouTubePreviewDTO.java`
- Create: `…/service/importer/MusicImportService.java`, `…/controller/auth/ImportRestController.java`
- Modify: `src/main/resources/application.properties` **của worktree**: thêm hai dòng `app.youtube.api-key=${YOUTUBE_API_KEY:}` và `app.jamendo.client-id=${JAMENDO_CLIENT_ID:}`.
- Test: `src/test/java/…/util/YouTubeUrlsTest.java`, `…/util/IsoDurationTest.java`, `…/service/YouTubeClientTest.java`, `…/service/MusicImportServiceYouTubeTest.java`

**Interfaces:**
- Produces:
  - `static Optional<String> YouTubeUrls.extractVideoId(String input)`.
  - `static int IsoDuration.toSeconds(String iso)`.
  - `record YouTubeVideo(String videoId, String title, int durationSec, String thumbnailUrl, String channelId, String channelTitle, boolean embeddable, String privacyStatus, boolean blockedInVietnam, boolean live)`.
  - `YouTubeClient`:
    - `YouTubeVideo fetchVideo(String videoId)`. Ném `ExternalApiException(404→422 "Không tìm thấy video")` khi `items` rỗng.
    - `String fetchChannelAvatar(String channelId)`.
  - `ExternalApiException(HttpStatus status, String message)`.
  - `YouTubePreviewDTO { videoId, title, durationSec, thumbnailUrl, channelId, channelTitle, channelAvatarUrl, Long alreadyImportedSongId }`.
  - `MusicImportService.previewYouTube(String url) → YouTubePreviewDTO`.
  - `POST /api/auth/import/youtube/preview` nhận `YouTubePreviewRequest`.
- Chi tiết gọi API:
  - `GET https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,status&id={id}&key={key}`.
  - `GET https://www.googleapis.com/youtube/v3/channels?part=snippet&id={channelId}&key={key}`.
  - `thumbnailUrl`: ưu tiên `maxres`, rồi `high`, rồi `medium`, rồi `default`.
  - `blockedInVietnam`: true khi `contentDetails.regionRestriction.blocked` chứa `"VN"`, hoặc khi `allowed` tồn tại mà không chứa `"VN"`.
  - `live`: true khi `snippet.liveBroadcastContent != "none"`.

- [ ] **Step 1: Viết test hỏng.**
  - `YouTubeUrlsTest` (bảng giá trị). Các input sau phải ra `"knW7-x7Y7RE"`:
    - `https://www.youtube.com/watch?v=knW7-x7Y7RE`
    - `https://www.youtube.com/watch?v=knW7-x7Y7RE&t=42s&list=PL1`
    - `https://youtu.be/knW7-x7Y7RE?si=abc`
    - `https://m.youtube.com/watch?v=knW7-x7Y7RE`
    - `https://www.youtube.com/shorts/knW7-x7Y7RE`
    - `https://www.youtube.com/embed/knW7-x7Y7RE`
    - `knW7-x7Y7RE`
  - Các input sau phải ra `Optional.empty()`: `https://vimeo.com/123`, `https://www.youtube.com/watch?v=short`, `""`, `null`.
  - `IsoDurationTest`: `PT3M33S`→213, `PT1H2M3S`→3723, `PT45S`→45, `PT4M`→240, `P0D`→0.
  - `YouTubeClientTest`: `MockRestServiceServer` trả JSON mẫu (tự soạn trong test, tên bài giả). Assert:
    - các trường của `YouTubeVideo`;
    - `blockedInVietnam` đúng với cả `blocked:["VN"]` và `allowed:["US"]`;
    - request có tham số `key`.
  - `MusicImportServiceYouTubeTest` (Mockito mock `YouTubeClient`, `SongRepository`):
    - link sai → `ExternalApiException` 422;
    - `embeddable=false` → 422 `"Video không cho phép nhúng"`;
    - `privacyStatus="private"` → 422;
    - `blockedInVietnam` → 422 `"Video bị chặn ở Việt Nam"`;
    - `live=true` hoặc `durationSec==0` → 422 `"Không hỗ trợ video phát trực tiếp"`;
    - khoá rỗng → 503 `"Chưa cấu hình YouTube API"`;
    - đã có bài cùng `(YOUTUBE, id)` → `alreadyImportedSongId` = id bài đó;
    - `RestClientException` từ client → 502.
- [ ] **Step 2:** Chạy 4 test ở trên. Expected: FAIL (chưa có lớp).
- [ ] **Step 3:** Cài đặt theo Interfaces.
- [ ] **Step 4:** Chạy lại 4 test ở trên. Expected: PASS.
- [ ] **Step 5:** Commit `feat(import): xem trước video YouTube qua YouTube Data API`.

### Task 3: Lưu bài YouTube qua API tạo/sửa bài

**Files:**
- Modify: `…/controller/auth/SongAuthRestController.java` (`createSong`, `updateSong`), `…/service/importer/MusicImportService.java`
- Test: `src/test/java/…/service/MusicImportServiceSaveYouTubeTest.java`

**Interfaces:**
- Consumes: `YouTubeClient`, `MusicImportService` (Task 2), `SongRepository.findBySourceAndExternalId` và `ArtistRepository.findBySourceAndExternalId` (Task 1).
- Produces:
  - `Song MusicImportService.applyYouTubeMetadata(Song song, boolean channelAsArtist)`.
    - Gọi lại `fetchVideo` và áp các kiểm tra 422 của Task 2.
    - Ghi đè `duration`, `coverImageUrl`; đặt `songUrl=null`.
    - Nếu `channelAsArtist` thì tìm hoặc tạo `Artist(source=YOUTUBE, externalId=channelId, artistName=channelTitle, avatar=fetchChannelAvatar)` rồi thêm vào `song.artists` nếu chưa có.
  - `POST /api/auth/songs?channelAsArtist=true|false` (mặc định false):
    - khi `song.source == YOUTUBE`: gọi `applyYouTubeMetadata`;
    - trùng `(source, externalId)` với bài khác → 409 `{"message":"Bài này đã có trong hệ thống"}`.
  - `PUT /api/auth/songs/{id}`: không cho đổi `source`/`externalId` (giữ giá trị trong DB, bỏ qua giá trị gửi lên). Các trường khác giữ hành vi hiện tại.
  - Bài có `source == JAMENDO` gửi qua `POST /api/auth/songs` → 422 `"Bài Jamendo phải nhập qua trang Nhập từ Jamendo"`.

- [ ] **Step 1: Viết test hỏng.** `MusicImportServiceSaveYouTubeTest`:
  - client trả `durationSec=213`, client gửi `duration=999` → song lưu có `duration==213`, `coverImageUrl` là thumbnail, `songUrl==null`;
  - `channelAsArtist=true` với nghệ sĩ chưa có → `artistRepository.save` được gọi một lần với `externalId == channelId`;
  - nghệ sĩ đã có → không gọi save mà gắn nghệ sĩ có sẵn;
  - trùng → `ExternalApiException` 409.
- [ ] **Step 2:** Chạy test. Expected: FAIL.
- [ ] **Step 3:** Cài đặt.
- [ ] **Step 4:** Chạy test vừa viết và `--tests 'com.project.musicwebbe.controller.*'`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(import): lưu bài YouTube, tự lấy thời lượng và ảnh, tạo nghệ sĩ từ kênh`.

### Task 4: Jamendo — tìm và nhập

**Files:**
- Create: `…/service/external/JamendoClient.java`, `…/service/external/JamendoTrack.java` (record), `…/service/external/JamendoArtist.java` (record)
- Create: `…/dto/importDTO/JamendoTrackDTO.java`, `JamendoImportRequest.java`, `ImportResultDTO.java`
- Modify: `…/service/importer/MusicImportService.java`, `…/controller/auth/ImportRestController.java`
- Test: `src/test/java/…/service/JamendoClientTest.java`, `…/service/MusicImportServiceJamendoTest.java`

**Interfaces:**
- Produces:
  - `record JamendoTrack(String id, String name, int duration, String artistId, String artistName, String albumId, String albumName, String albumImage, String image, String audio, String licenseUrl)`.
  - `record JamendoArtist(String id, String name, String image)`.
  - `JamendoClient`:
    - `List<JamendoTrack> search(String q, int offset)`: gọi `GET https://api.jamendo.com/v3.0/tracks/?client_id=…&format=json&limit=20&offset={offset}&search={q}&audioformat=mp32&include=licenses`.
    - `List<JamendoTrack> fetchTracks(List<String> ids)`: dùng tham số `id=` lặp lại, tối đa 50 mã mỗi lần.
    - `JamendoArtist fetchArtist(String id)`: gọi `/v3.0/artists/?id=`.
    - `licenseUrl` lấy từ `license_ccurl`.
  - `JamendoTrackDTO { jamendoId, title, artistName, artistId, albumName, albumId, durationSec, imageUrl, audioUrl, licenseUrl, boolean alreadyImported }`.
  - `JamendoImportRequest { List<String> trackIds; List<Long> genreIds }`. `trackIds` từ 1 đến 50 phần tử, nếu sai thì trả 400.
  - `ImportResultDTO { int created; int skipped; List<Failure> failed }`, trong đó `Failure { String trackId; String reason }`.
  - `GET /api/auth/import/jamendo/search?q=&page=0` → `List<JamendoTrackDTO>`, với `offset = page*20`.
  - `POST /api/auth/import/jamendo` (`@Transactional`) → `ImportResultDTO`.
    - Mỗi bài: `Song(source=JAMENDO, externalId=id, songUrl=audio, coverImageUrl=image (nếu rỗng thì albumImage), duration, licenseUrl, title=name, dateCreate=now, genres=genreIds)`.
    - Nghệ sĩ: tìm hoặc tạo theo `(JAMENDO, artistId)`, `avatar` lấy từ `fetchArtist`. Mỗi nghệ sĩ chỉ gọi `fetchArtist` một lần trong một request.
    - Album: tìm hoặc tạo theo `(JAMENDO, albumId)`, `coverImageUrl=albumImage`, và gắn nghệ sĩ. Bỏ qua khi `albumId` rỗng.
    - Thiếu `client_id` → 503 `"Chưa cấu hình Jamendo"`.

- [ ] **Step 1: Viết test hỏng.**
  - `JamendoClientTest` (`MockRestServiceServer`, JSON tự soạn): đọc đúng các trường. Kiểm tra `search` gửi `limit=20`, `offset=40` khi page 2, và có `client_id`.
  - `MusicImportServiceJamendoTest` (mock client và repo):
    - 3 bài cùng `artistId="a1"` và `albumId="b1"` → `artistRepository.save` 1 lần, `albumRepository.save` 1 lần, `fetchArtist` 1 lần, `created==3`;
    - nhập lại cùng 3 mã khi repo đã trả bài có sẵn → `created==0`, `skipped==3`;
    - một mã không có trong kết quả `fetchTracks` → nằm trong `failed` với reason `"Không tìm thấy bài trên Jamendo"`;
    - `search` đánh dấu `alreadyImported=true` cho mã đã có trong DB.
- [ ] **Step 2:** Chạy test. Expected: FAIL.
- [ ] **Step 3:** Cài đặt.
- [ ] **Step 4:** Chạy test. Expected: PASS.
- [ ] **Step 5:** Commit `feat(import): tìm và nhập nhạc từ Jamendo, không tạo trùng nghệ sĩ/album`.

### Task 5: Phân quyền API nhập và script xoá dữ liệu cũ

**Files:**
- Modify: `…/config/SecurityConfiguration.java`: thêm `"/api/auth/import", "/api/auth/import/**"` vào nhóm `hasAnyRole(ADMIN, ASSISTANT)`.
- Modify: `src/test/java/…/config/SecurityConfigurationTest.java`
- Create: `scripts/reset-content.sql`

**Interfaces:** không có interface mới.

- [ ] **Step 1: Viết test hỏng.** Thêm vào `SecurityConfigurationTest` (theo đúng kiểu `EchoController` sẵn có):
  - `listenerCannotUseImport`: ROLE_LISTENER gọi `POST /api/auth/import/youtube/preview` → 403.
  - `assistantCanUseImport`: ROLE_ASSISTANT → 200.
  - `anonymousCannotUseImport`: không đăng nhập → 401.
- [ ] **Step 2:** Chạy `--tests '*SecurityConfigurationTest'`. Expected: FAIL (listener nhận 200 vì rơi vào `authenticated()`).
- [ ] **Step 3:** Thêm rule.
- [ ] **Step 4:** Chạy lại. Expected: PASS.
- [ ] **Step 5: Viết `scripts/reset-content.sql`** đúng theo spec mục 5.2:
  - Đầu file có comment hướng dẫn chạy `mysqldump music-web > backup-truoc-reset.sql` trước.
  - Chạy trong `START TRANSACTION … COMMIT`.
  - Câu `DELETE` theo đúng thứ tự spec.
  - `UPDATE app_users SET avatar = NULL WHERE avatar LIKE '%firebasestorage.googleapis.com%'`.
  - `ALTER TABLE songs MODIFY song_url VARCHAR(255) NULL, MODIFY cover_image_url VARCHAR(255) NULL; ALTER TABLE artists MODIFY avatar VARCHAR(255) NULL; ALTER TABLE albums MODIFY cover_image_url VARCHAR(255) NULL;`. Trước khi viết, kiểm tra tên cột thật bằng `@Column` trong entity.
  - Cuối file là `SELECT` đếm số dòng của mỗi bảng đã xoá và các bảng được giữ.
  - Không tự chạy script này lên DB.
- [ ] **Step 6:** Commit `feat(security): chỉ admin/trợ lý dùng API nhập; script xoá dữ liệu nội dung cũ`.

---

## Phần FE (`d:\music-web-fe`, nhánh `feat/music-sources`)

### Task 6: Bộ phát chung — AudioAdapter và bắt lỗi phát

**Files:**
- Create: `src/core/player/adapters.js`
- Modify: `src/core/contexts/PlayMusicContext.js`, `src/ui/music/AudioEngine.jsx` (gồm `useAudioTime`), `src/ui/music/usePlayerControls.js`, `src/components/Footer/PlayMusicFooter.jsx`
- Test: `src/core/contexts/__tests__/PlayMusicContext.test.js` (file đang có sẵn nhưng chưa được git theo dõi; sửa nó cho khớp interface mới), `src/core/player/__tests__/adapters.test.js`

**Interfaces:**
- Produces:
  - **Adapter interface (dùng cho mọi nguồn):** `{ kind: "audio"|"youtube", play(): Promise<void>, pause(): void, seek(sec: number): void, setVolume(v: number): void, getCurrentTime(): number, getDuration(): number, isPaused(): boolean, on(event: "timeupdate"|"loadedmetadata"|"ended"|"play"|"pause"|"error", fn): () => void }`.
  - `createAudioAdapter(audioEl: HTMLAudioElement) → Adapter` trong `adapters.js`.
  - `sourceKindOf(song) → "youtube" | "audio"`: trả `"youtube"` khi `song?.source === "YOUTUBE"`, còn lại trả `"audio"`.
  - `PlayMusicContext` cung cấp thêm:
    - `player`: adapter của bài hiện tại, hoặc `null`;
    - `registerAdapter(kind, adapter | null)`.
  - Bỏ `audioRef` khỏi giá trị context; chỉ `AudioEngine` còn giữ ref nội bộ.
  - `toggleIsPlayingSong(state)`:
    - `true` → `player.play()`, bắt rejection. Trừ `AbortError`: đặt `isPlayingSong=false` và gọi `toast.error("Không phát được bài này", { toastId: "play-error" })`.
    - `false` → `player.pause()`.
    - Khi `player` là null hoặc bài không có nguồn phát được (`audio` mà `songUrl` rỗng): xử lý như lỗi phát.
  - `isPlayingSong` đồng bộ theo sự kiện `play`/`pause` của adapter đang hoạt động. Sự kiện `error` của adapter cũng xử lý như lỗi phát.
  - `useAudioTime()` giữ nguyên chữ ký trả về `{ current, duration, seek(ratio) }` nhưng đọc từ `player`.
  - `usePlayerControls`: dùng `player.seek(0)` thay cho `audioRef.current.currentTime = 0`.
  - `PlayMusicFooter`: đọc thời lượng qua `player.getDuration()`.

- [ ] **Step 1: Viết test hỏng.**
  - `adapters.test.js`: với một `HTMLAudioElement` giả (jsdom, stub `play`/`pause`):
    - `on("ended", fn)` gọi `fn` khi dispatch `ended`, và hàm unsubscribe gỡ được listener;
    - `seek(30)` đặt `currentTime=30`;
    - `setVolume(0.5)`;
    - `sourceKindOf({source:"YOUTUBE"})==="youtube"`, `sourceKindOf({songUrl:"x"})==="audio"`.
  - `PlayMusicContext.test.js`: sửa 3 test hiện có để đăng ký adapter giả bằng `registerAdapter("audio", fake)` thay cho `audioRef`. Thêm hai test:
    - Review Focus 5: bài `{songId:1, songUrl:""}` không có `source` → `toggleIsPlayingSong(true)` để `isPlayingSong===false` và `toast.error` được gọi 1 lần;
    - adapter phát sự kiện `error` khi đang phát → `isPlayingSong===false` và có toast.
- [ ] **Step 2:** Chạy `CI=true npx react-scripts test --watchAll=false src/core`. Expected: FAIL.
- [ ] **Step 3:** Cài đặt. `AudioEngine` tạo adapter từ thẻ `<audio>` của nó và `registerAdapter("audio", …)` khi mount.
- [ ] **Step 4:** Chạy `grep -rn "audioRef" src --include=*.js --include=*.jsx | grep -v __tests__`. Expected: chỉ còn kết quả trong `src/ui/music/AudioEngine.jsx`. Sau đó chạy toàn bộ unit FE, rồi `npx playwright test smoke design`.
  - Expected: unit PASS. E2E giữ nguyên số test qua như trước (159 qua / 43 bỏ qua), vì giao diện không đổi.
  - Nếu có test E2E đang phát một bài giả có `songUrl` rỗng và kỳ vọng trạng thái "đang phát", thì cho dữ liệu giả `songUrl:"/fake.mp3"` và stub `HTMLMediaElement.prototype.play` trong fixture. Không nới assertion.
- [ ] **Step 5:** Commit `refactor(player): bộ phát chung theo adapter, bắt lỗi phát và báo "Không phát được bài này"`.

### Task 7: YouTubeAdapter, khung nổi và VideoSlot

**Files:**
- Create: `src/core/player/loadYouTubeApi.js`, `src/core/player/youtubeAdapter.js`
- Create: `src/ui/music/YouTubeFrame.jsx`, `src/ui/music/VideoSlot.jsx`
- Modify: `src/ui/music/AudioEngine.jsx` (mount `<YouTubeFrame/>` cạnh `<audio>`), `src/ui/music/NowPlaying.jsx`, `src/ui/music/MiniPlayer.jsx` (variant `card`), `src/ui/index.js` (export), `e2e/fixtures.js`
- Test: `src/core/player/__tests__/youtubeAdapter.test.js`, `src/ui/__tests__/videoSlot.test.jsx`, `e2e/youtube.spec.js`

**Interfaces:**
- Consumes: interface adapter, `registerAdapter`, `sourceKindOf` (Task 6).
- Produces:
  - `loadYouTubeApi(): Promise<typeof window.YT>`. Chỉ chèn script một lần. Resolve khi `window.onYouTubeIframeAPIReady` được gọi, hoặc ngay lập tức nếu `window.YT?.Player` đã có.
  - `createYouTubeAdapter(ytPlayer, { pollMs = 250 }) → Adapter`, với `kind: "youtube"`.
    - Ánh xạ `onStateChange`: `1→play`, `2→pause`, `0→ended`.
    - Ánh xạ `onError` (`2,5,100,101,150`) → `error`.
    - `play()` resolve khi nhận trạng thái PLAYING. Reject với `{name:"NotAllowedError"}` sau 4 giây nếu không phát được.
  - `load(videoId)` là thành viên riêng của adapter YouTube, gọi `loadVideoById` hoặc `cueVideoById` tuỳ có đang phát hay không.
  - `<VideoSlot className?>`: đăng ký phần tử của nó vào một store cấp module (`useVideoSlotTarget()` trả phần tử slot đang hiển thị gần nhất, hoặc null). Khi bài hiện tại không phải YouTube, slot hiện ảnh bìa như cũ.
  - `<YouTubeFrame/>`:
    - Luôn được mount, nhưng chỉ hiển thị khi `sourceKindOf(currentSong)==="youtube"`.
    - Khi không có slot: `position:fixed`, `right:16px`, `bottom` = chiều cao thanh phát + 16px, kích thước 224 (hoặc 200 khi màn hình < 768px).
    - Khi có slot: đo `getBoundingClientRect()` của slot (dùng `ResizeObserver` cùng sự kiện `scroll`/`resize`) và đặt khung phủ đúng vị trí đó. `z-index` cao hơn Modal của slot, thấp hơn toast.
    - `data-testid="youtube-frame"`. Iframe có `tabIndex=-1`.
  - Khi bài hiện tại là YouTube, `PlayMusicContext` gọi `pause()` trên adapter audio, và ngược lại (Review Focus 3).
  - `NowPlaying`: thay ảnh bìa bằng `<VideoSlot>` đặt ở hình chữ nhật bên trong `CutFrame`, tránh các góc có nút "Thu nhỏ" và nút phát, tối thiểu 200×200. `MiniPlayer variant="card"`: ảnh bìa vuông thành `<VideoSlot>`.
  - `e2e/fixtures.js`: route `**/iframe_api` trả một script dựng `window.YT` giả. `YT.Player` tạo một `<div data-fake-yt>`, có các hàm `playVideo`/`pauseVideo`/`loadVideoById`/`seekTo`/`getCurrentTime`/`getDuration`, và gọi `onStateChange` đồng bộ. Không gọi mạng ra ngoài.

- [ ] **Step 1: Viết test hỏng.**
  - `youtubeAdapter.test.js` (YT player giả):
    - trạng thái 1 → sự kiện `play`;
    - 0 → `ended`;
    - `onError(150)` → `error`;
    - `play()` reject sau 4 giây (dùng `jest.useFakeTimers`) khi không có trạng thái 1;
    - `seek(30)` gọi `seekTo(30, true)`.
  - `videoSlot.test.jsx`: mount một `VideoSlot` thì `useVideoSlotTarget()` trả đúng phần tử đó; unmount thì trả null.
  - `e2e/youtube.spec.js` (desktop và mobile, `apiMock` trả 2 bài `{source:"YOUTUBE", externalId:"AAAAAAAAAAA"}` và 1 bài `{source:"JAMENDO", songUrl:"/fake.mp3"}`):
    - phát bài YouTube → `youtube-frame` hiện, kích thước ≥200×200, nằm trong 1/4 dưới phải của màn hình;
    - mở "Đang phát" → bounding box của khung trùng với `VideoSlot` (lệch ≤2px) và không chồng lên nút "Thu nhỏ" hay nút phát;
    - điều hướng sang `/m-chart` → khung vẫn hiện và trạng thái vẫn đang phát;
    - chuyển sang bài Jamendo → khung ẩn, và khung giả nhận `pauseVideo`;
    - giả lập `onError(150)` → toast "Không phát được bài này" và nút về "Phát".
- [ ] **Step 2:** Chạy unit và `npx playwright test youtube`. Expected: FAIL.
- [ ] **Step 3:** Cài đặt.
- [ ] **Step 4:** Chạy unit, `npx playwright test`, và `VISUAL=1 npx playwright test visual`. Expected: tất cả PASS. Nếu ảnh trang chủ đổi do `VideoSlot` ở thẻ phát thì chỉ cập nhật ảnh gốc khi bài hiện tại không phải YouTube; nếu ảnh khác đi thì báo lý do trong báo cáo.
- [ ] **Step 5:** Commit `feat(player): phát YouTube bằng khung nhúng nổi, phủ vào ảnh bìa khi mở Đang phát`.

### Task 8: Dịch vụ nhập và form bài hát dùng link YouTube

**Files:**
- Create: `src/core/services/ImportService.js`
- Modify: `src/pages/Dashboard/Song/SongCreate.jsx`, `src/pages/Dashboard/Song/SongList.jsx`, `src/core/services/SongService.js` (thêm `channelAsArtist` cho create)
- Delete: `src/firebase/UploadMp3.js`
- Test: `src/core/services/__tests__/ImportService.test.js`, `e2e/dashboard-songs.spec.js`

**Interfaces:**
- Produces:
  - `ImportService.previewYouTube(url: string) → Promise<YouTubePreviewDTO>`.
  - `ImportService.searchJamendo(q: string, page: number) → Promise<JamendoTrackDTO[]>`.
  - `ImportService.importJamendo(trackIds: string[], genreIds: number[]) → Promise<ImportResultDTO>`.
  - Tất cả gọi qua `axiosClient` (có Bearer). Lỗi ném `{ status, message }`, trong đó `message` lấy từ `data.message` của BE.
  - `songService.createSong(song, { channelAsArtist })`.
- **Tab "YouTube" của `SongCreate`:**
  - Ô `Link YouTube` và nút `Xem trước`. Hiện thumbnail, tên, `mm:ss`, kênh.
  - Tên điền sẵn và sửa được. Thời lượng và ảnh chỉ đọc.
  - Checkbox `Dùng kênh làm nghệ sĩ`.
  - Lỗi 422/503/502 hiện trong `role="alert"`.
  - `alreadyImportedSongId` khác null → báo "Bài này đã có" kèm link sửa.
  - Khi sửa bài đã có: hiện nguồn ở chế độ chỉ đọc, ẩn ô link.
- **Tab "Jamendo":** chỉ hiện chữ "Bài Jamendo được thêm ở trang Nhập từ Jamendo" kèm link.
- **`SongList`:** thêm cột "Nguồn" (nhãn `YouTube`/`Jamendo`/`—`) và bộ lọc `Select` lọc ngay trên FE theo nguồn.

- [ ] **Step 1: Viết test hỏng.**
  - `ImportService.test.js` (mock `axiosClient`): đúng URL và body cho cả 3 hàm. Lỗi 422 `{message:"Video bị chặn ở Việt Nam"}` → ném `{status:422, message:"Video bị chặn ở Việt Nam"}`.
  - `e2e/dashboard-songs.spec.js` (đăng nhập admin giả, `page.route` cho `/api/auth/import/youtube/preview` và `POST /api/auth/songs`):
    - dán `https://youtu.be/AAAAAAAAAAA` → Xem trước → thấy tên giả "Bài thử YouTube" và "3:33";
    - bấm Lưu → body POST có `source:"YOUTUBE"`, `externalId:"AAAAAAAAAAA"`, và URL có `channelAsArtist=true` khi đã tick;
    - preview trả 422 → thấy alert với đúng message;
    - danh sách bài hiện nhãn "YouTube".
- [ ] **Step 2:** Chạy test. Expected: FAIL.
- [ ] **Step 3:** Cài đặt. Xoá `UploadMp3.js` và mọi import của nó.
- [ ] **Step 4:** Chạy unit và E2E. Expected: PASS.
- [ ] **Step 5:** Commit `feat(dashboard): thêm bài bằng link YouTube, cột nguồn trong danh sách bài`.

### Task 9: Trang "Nhập từ Jamendo"

**Files:**
- Create: `src/pages/Dashboard/Import/JamendoImport.jsx`
- Modify: `src/routes/index.js` (route `/dashboard/import-jamendo` trong nhóm admin routes), `src/data/index.js` (thêm item `{ id: 'import-jamendo', label: 'Nhập từ Jamendo', link: '/dashboard/import-jamendo', icon: <… size={22}/>, iconPosition: 'left' }` vào `navigationDashboardItems1`, ngay sau `songs`)
- Test: `e2e/jamendo-import.spec.js`

**Interfaces:**
- Consumes: `ImportService.searchJamendo`, `ImportService.importJamendo` (Task 8), `PlayMusicContext.toggleIsPlayingSong` (Task 6).
- **Hành vi:**
  - Ô tìm kiếm (Enter hoặc nút "Tìm").
  - `Table` gồm: checkbox, ảnh 40px, tên, nghệ sĩ, album, `mm:ss`, link "Giấy phép", nhãn "Đã có" (checkbox bị tắt khi `alreadyImported`), nút nghe thử.
  - `Pagination` có "Trang trước"/"Trang sau". Hết trang khi kết quả ít hơn 20 bài.
  - Chọn thể loại bằng nhiều checkbox lấy từ `GenreService`. Nút `Nhập (n)` bị tắt khi n = 0.
  - Kết quả hiện ở `role="status"`: "Đã thêm X · Bỏ qua Y · Lỗi Z", kèm danh sách lỗi.
- **Nghe thử:**
  - Dùng một thẻ `<audio>` riêng trong trang, không gọi `addSongList`.
  - Bắt đầu nghe thử thì gọi `toggleIsPlayingSong(false)` nếu bộ phát chung đang phát.
  - Rời trang (unmount) thì pause.

- [ ] **Step 1: Viết test hỏng.** `e2e/jamendo-import.spec.js` (admin giả; `page.route` cho search trả 2 bài giả, trong đó 1 bài `alreadyImported`; route cho import trả `{created:1, skipped:0, failed:[]}`):
  - menu quản trị có "Nhập từ Jamendo" và điều hướng được;
  - tìm "thu" → thấy 2 dòng, dòng "Đã có" có checkbox bị tắt;
  - chọn 1 bài cùng 1 thể loại → `Nhập (1)` → body là `{trackIds:["j1"], genreIds:[1]}` → thấy "Đã thêm 1 · Bỏ qua 0 · Lỗi 0";
  - bấm nghe thử → hàng đợi của bộ phát chung không đổi (thanh phát không hiện bài nghe thử).
- [ ] **Step 2:** Chạy test. Expected: FAIL.
- [ ] **Step 3:** Cài đặt.
- [ ] **Step 4:** Chạy E2E và unit `src/ui/__tests__/dashboard.test.jsx` (menu). Expected: PASS.
- [ ] **Step 5:** Commit `feat(dashboard): trang Nhập từ Jamendo có tìm kiếm, nghe thử và nhập nhiều bài`.

### Task 10: Nghệ sĩ/Album không còn tải ảnh lên, bỏ Firebase Storage

**Files:**
- Modify: `src/pages/Dashboard/Artist/ArtistCreate.jsx`, `src/pages/Dashboard/Album/AlbumCreate.jsx`, `src/firebase/firebaseConfig.js` (bỏ `getStorage`, `storage`, `ref`, `getDownloadURL` khỏi import và export)
- Delete: `src/firebase/UploadImage.js`
- Test: `e2e/dashboard-media.spec.js`

**Interfaces:**
- **Nghệ sĩ:** ô `Link ảnh` (input url, không bắt buộc) thay ô tải ảnh. Có ảnh xem trước bằng `Avatar`.
- **Album:**
  - ô `Link ảnh` (không bắt buộc);
  - khi **sửa** album có bài: thêm `Select` "Lấy ảnh bìa từ bài trong album", liệt kê tên các bài; chọn một bài thì điền `coverImageUrl` của bài đó vào ô link;
  - khi tạo mới: không có `Select` này.
- Sau task này, `grep -r "firebase/storage\|UploadImage\|UploadMp3" src` không còn kết quả.

- [ ] **Step 1: Viết test hỏng.** `e2e/dashboard-media.spec.js` (admin giả, route mock):
  - trang tạo nghệ sĩ không có `input[type=file]`, có ô "Link ảnh";
  - lưu gửi `avatar` đúng link đã nhập;
  - trang sửa album có 2 bài giả → chọn "Bài thử 2" → ô link bằng ảnh bìa của bài đó;
  - trang tạo album không có select đó.
- [ ] **Step 2:** Chạy test. Expected: FAIL.
- [ ] **Step 3:** Cài đặt và xoá code.
- [ ] **Step 4:** Chạy unit, toàn bộ E2E, và `npm run build`. Expected: PASS và build thành công. Cảnh báo eslint cũ được phép.
- [ ] **Step 5:** Commit `refactor(dashboard): nghệ sĩ/album dùng link ảnh, bỏ Firebase Storage`.

### Task 11: Ảnh thay thế và ghi nguồn

**Files:**
- Create: `src/utils/initials.js`, `src/ui/music/PlaylistCover.jsx`
- Modify: `src/ui/primitives/Misc.jsx` (`Avatar` thêm prop `name`), `src/ui/index.js`, các nơi hiện ảnh đại diện người dùng (`src/layouts/LayoutHome.jsx`, `src/layouts/LayoutDashboard.jsx` bỏ `DEFAULT_AVATAR` icons8, `src/components/CommentBox/CommentParts.jsx`), các nơi hiện bìa playlist (tìm bằng grep `playlist` cộng `coverImageUrl`/`MediaCard` trong `src/pages/Library`, `src/pages/Album`, `src/pages/Favorite`, `src/pages/Dashboard/PlayList`, `src/components/AlbumAndPlayListCard`), album không có ảnh (`AlbumCard`, `src/pages/Album/Album.jsx`), và `src/ui/music/NowPlaying.jsx` (dòng ghi nguồn)
- Test: `src/utils/__tests__/initials.test.js`, `src/ui/__tests__/playlistCover.test.jsx`, bổ sung `src/ui/__tests__/primitives.test.jsx`, `src/ui/__tests__/player.test.jsx`

**Interfaces:**
- Produces:
  - `initialsOf(name: string) → string`: tối đa 2 ký tự viết hoa, lấy chữ đầu của từ đầu và từ cuối. Ví dụ `"Nguyễn Văn An"→"NA"`, `"admin"→"A"`. Chuỗi rỗng hoặc null → `"?"`.
  - `<Avatar src name size>`: khi không có `src` hoặc ảnh lỗi thì hiện `initialsOf(name)` trên nền `bg-acc`, chữ `text-on-acc`, `aria-label` bằng `name`.
  - `<PlaylistCover playlist className>`:
    - có `coverImageUrl` → `CoverImage`;
    - có ≥4 bài → lưới 2×2 ảnh bìa 4 bài đầu;
    - có 1–3 bài → ảnh bài đầu;
    - 0 bài → ô thay thế của `CoverImage`.
  - Album không có `coverImageUrl` thì dùng ảnh bìa bài đầu tiên của album, nếu dữ liệu có danh sách bài.
  - Dòng ghi nguồn trong `NowPlaying`, dưới tên nghệ sĩ:
    - Jamendo: `"Nguồn: Jamendo · Giấy phép"`, chữ "Giấy phép" là link `licenseUrl`, mở tab mới với `rel="noopener noreferrer"`;
    - YouTube: link `"Xem trên YouTube"` trỏ tới `https://www.youtube.com/watch?v={externalId}`.

- [ ] **Step 1: Viết test hỏng.**
  - `initials.test.js`: các ví dụ trong Interfaces.
  - `primitives.test.jsx`: `Avatar` không có `src`, `name="Nguyễn Văn An"` → hiện "NA" và `aria-label` đúng.
  - `playlistCover.test.jsx`: 4 trường hợp, đếm số `img` (1, 4, 1, 0 kèm `cover-fallback`).
  - `player.test.jsx`: `NowPlaying` với bài Jamendo có link "Giấy phép" trỏ đúng `licenseUrl`; với bài YouTube có link "Xem trên YouTube" đúng href.
- [ ] **Step 2:** Chạy test. Expected: FAIL.
- [ ] **Step 3:** Cài đặt.
- [ ] **Step 4:** Chạy toàn bộ unit, E2E, và `VISUAL=1 npx playwright test visual`. Nếu ảnh gốc đổi thì chỉ cập nhật khi khác biệt là do avatar chữ cái hoặc bìa ghép, và ghi lý do trong báo cáo.
- [ ] **Step 5:** Commit `feat(ui): ảnh đại diện chữ cái đầu, bìa playlist ghép, ghi nguồn Jamendo/YouTube`.
