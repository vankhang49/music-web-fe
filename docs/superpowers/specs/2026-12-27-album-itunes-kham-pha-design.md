# Thiết kế: Album tự gom qua iTunes và khám phá nhạc (Phần 1)

Ngày: 2026-12-27 · Nhánh: FE `feat/auto-sources` (D:\music-web-fe), BE `feat/auto-sources` (worktree D:\music-web-be-music-sources). Phần 2 (giao diện cá nhân + gói sự kiện, Cloudinary) có thiết kế riêng, làm sau.

## 1. Ý định

App giờ tự nhập ~800 bài từ YouTube (thiết kế `2026-12-26-nguon-tu-dong-youtube-design.md`) nhưng khi người dùng mở trang:

- "Gợi ý dành cho bạn" toàn một ca sĩ (Adele) vì API lấy 9 bài **nhập gần nhất**, mà đồng bộ chạy lần lượt từng nguồn.
- "Có thể bạn muốn nghe" (album) trống: nguồn tự động không tạo album, album cũ đã xoá.
- Tab "Việt Nam / Âu Mỹ / Hàn Quốc" ở "Mới phát hành" trống vì lọc theo thể loại cũ cùng tên, trong khi bài mới mang thể loại VPOP / US-UK / KPOP / JPOP.
- "Mới phát hành" sắp theo ngày **nhập vào app**, không phải ngày bài ra mắt.

Người dùng: "web nghe nhạc mà không có album thì rất kì", muốn **ưu tiên nhạc Việt** trong gợi ý, và app **tự vận hành** (không làm tay).

## 2. Mục tiêu

1. Album thật, tự động: tên album, ảnh bìa, ngày phát hành, thứ tự bài, lấy từ **iTunes Search API** (miễn phí, không cần khoá) và gom các bài đã có trên app vào album.
2. Bài có **ngày phát hành thật** (iTunes), nếu không có thì ngày đăng video YouTube.
3. "Gợi ý dành cho bạn": **5 bài Việt (VPOP) + 4 bài quốc tế**, mỗi ca sĩ tối đa 1 bài, ngẫu nhiên mỗi lần mở trang.
4. "Có thể bạn muốn nghe": album thật, ưu tiên album Việt.
5. "Mới phát hành": sắp theo ngày phát hành; các tab quốc gia lọc đúng thể loại mới; thêm tab "Nhật Bản".

## 3. Không làm (non-goals)

- Không thêm bài còn thiếu của album (bài có trên iTunes nhưng app chưa có). Album chỉ gồm bài đã có trên app.
- Không phát nhạc từ iTunes (chỉ lấy thông tin), nhạc vẫn phát qua YouTube.
- Không làm gợi ý cá nhân hoá theo lịch sử nghe.
- Không đụng giao diện cá nhân / sự kiện (Phần 2).

**Anti-goals** (dù chạy được vẫn coi là hỏng):
- Gán bài vào **sai album** hoặc sai ca sĩ (album rác còn tệ hơn không có album).
- Việc tra iTunes làm chậm hoặc làm hỏng lượt nhập bài YouTube.
- Một album hiện cùng một bài hai lần (bản MV và bản live).

## 4. Ràng buộc

- Không thêm thư viện; gọi iTunes bằng `RestClient` có sẵn (như `YouTubeClient`).
- iTunes giới hạn khoảng **20 lượt tra/phút**; bị chặn trả 403 hoặc 429.
- Không lưu lời bài hát. Không in khoá/secret (iTunes không cần khoá).
- Điều khoản iTunes Search API nhắm tới việc giới thiệu nội dung iTunes; dùng cho dự án cá nhân/học tập. Nếu chạy thương mại phải xem lại. *(ghi chú cho người dùng)*
- DB thật có cột cũ NOT NULL (đã gặp `artists.avatar`); cột mới phải cho phép NULL, và mọi cột cũ khi tạo bản ghi mới phải có giá trị (album: `title` NOT NULL).
- `ddl-auto=update`: chỉ thêm cột/bảng, không đổi kiểu cột cũ.
- Lịch đồng bộ YouTube hiện chạy mỗi 5 phút (đang test); việc tra iTunes chạy **độc lập**.

## 5. Cách tiếp cận đã cân nhắc

| Cách | Được | Mất | Kết quả |
|---|---|---|---|
| **A. Tra iTunes theo ca sĩ + tên bài, gom bài vào album** | Album thật, ảnh bìa 600×600, ngày phát hành, thứ tự bài; có nhạc Việt | Giới hạn ~20 lượt/phút; có thể khớp nhầm | **Người dùng chọn** |
| B. Tách tên album từ tiêu đề video ("Album TAM THÁI TỬ - Track No.2") | Không phụ thuộc bên ngoài | Rất ít video có, không có ảnh bìa | Loại |
| C. Admin tự tạo album | Chính xác | Làm tay, trái mục tiêu tự vận hành | Loại |
| D. Album từ kênh "… - Topic" của YouTube Music | Cùng nguồn YouTube | Đã thử: API trả playlist rỗng, uploads 404 | Loại |

Đã thử thật iTunes (country=VN): Vũ – Bình Yên → "Bảo Tàng Của Nuối Tiếc" (10 bài); HIEUTHUHAI – Exit Sign → "Ai Cũng Phải Bắt Đầu Từ Đâu Đó" (13); Adele – Easy On Me → "30"; NewJeans – Supernatural → "Supernatural - Single".

## 6. Thiết kế

### 6.1 Dữ liệu

**Song** thêm:
- `release_date` (DATE, NULL): ngày phát hành.
- `track_number` (INT, NULL): thứ tự trong album.
- `itunes_checked_at` (DATETIME, NULL): lần tra iTunes gần nhất (khớp hay không).
- `itunes_track_id` (VARCHAR(32), NULL): id bài trên iTunes khi khớp.

**Album** thêm:
- `release_date` (DATE, NULL).
- `album_type` (VARCHAR(10), NULL): `ALBUM`, `EP`, `SINGLE`.
- Dùng sẵn `source` (thêm giá trị `ITUNES` vào enum `MusicSource`) và `external_id` = `collectionId` của iTunes. Duy nhất theo (`source`, `external_id`).
- `cover_image_url` = ảnh bìa 600×600. `date_create` = thời điểm tạo trong app. `title` = `collectionName` đã bỏ đuôi ` - Single` / ` - EP`.
- Quan hệ có sẵn: `artist_album` (ca sĩ của album), `album_genre` (thể loại), `songs.album_id`.

### 6.2 Ngày phát hành từ YouTube

- Khi nhập bài mới, ghi `release_date` = ngày `snippet.publishedAt` của video (giờ Asia/Ho_Chi_Minh). Dữ liệu này đã có trong lời gọi `videos.list` hiện tại.
- Bài cũ chưa có ngày: một bước bù dữ liệu chạy **một lần mỗi lượt đồng bộ**, tối đa 500 bài, gọi `videos.list` theo lô 50 (≈ 17 đơn vị cho 806 bài). Chạy cho tới khi không còn bài thiếu.
- Khi iTunes khớp, `release_date` được thay bằng `releaseDate` của iTunes, vì đó là ngày bài ra mắt thật.

### 6.3 Tác vụ tra iTunes

Một tác vụ nền riêng (`AlbumEnrichmentJob`), không nằm trong lượt đồng bộ YouTube.

**Chọn bài cần tra:** bài `available = true` và
- chưa tra (`itunes_checked_at` IS NULL), ưu tiên bài mới nhập trước; hoặc
- tra rồi nhưng không khớp và đã quá **30 ngày** (iTunes có thể vừa có bài).

**Tốc độ:**
- Mỗi lần chạy xử lý 1 bài, cách nhau `app.albums.delay-ms` (mặc định **3500 ms**, khoảng 17 lượt/phút).
- Gặp HTTP 403, 429 hoặc lỗi mạng thì tạm dừng `app.albums.backoff-minutes` (mặc định **10**) rồi chạy tiếp. Bài đó không bị đánh dấu đã tra.
- `app.albums.enabled` (mặc định `true`) để tắt hẳn.
- Lần đầu ~806 bài, mất khoảng 50 phút.

**Gọi iTunes:**
- `GET https://itunes.apple.com/search?term=<ca sĩ chính + " " + tên bài>&entity=song&limit=10&country=<C>`.
- `C` theo thể loại của bài: VPOP→`VN`, KPOP→`KR`, JPOP→`JP`, US-UK→`US`, không rõ→`US`.
- Nếu không có kết quả khớp ở quốc gia đó, thử lại một lần với `US`. Bài Việt thử lại với `VN` nếu lần đầu không phải `VN`.

**Khớp (bắt buộc đủ cả hai):**
1. **Ca sĩ:** tên ca sĩ của bài và `artistName` của iTunes so sau khi chuẩn hoá.
   - Chuẩn hoá theo `NameNormalizer` hiện có, bỏ dấu cách và dấu chấm (để `Vũ.` khớp `Vũ`).
   - `artistName` được tách theo `&`, `,`, ` x `, `feat.`, `ft.`.
   - Chỉ cần **một** tên khớp tên một ca sĩ của bài.
2. **Tên bài:** `trackName` và tên bài trong app, sau khi chuẩn hoá và bỏ phần trong ngoặc `(...)`/`[...]` cùng đuôi `feat./ft. …`, phải **bằng nhau**.
3. **Phiên bản:** đánh dấu phiên bản là các từ remix, live, sped up, slowed, acoustic, instrumental, piano, version, ver., cover, karaoke, demo, mashup, nằm trong ngoặc hoặc sau dấu ` - `. Hai bên phải có **cùng tập dấu phiên bản**. "X (Live at …)" chỉ khớp bản live trên iTunes, không khớp bản gốc; "X" không khớp "X (Remix)". *(Tôi quyết định: chặn bản remix hoặc live nhận album của bản gốc.)*

**Chọn kết quả khi có nhiều bản khớp**, theo thứ tự:
1. Album thường (không có đuôi ` - Single`/` - EP`, `trackCount ≥ 4`).
2. EP.
3. Single.
4. Tuyển tập. Kết quả là tuyển tập khi `collectionArtistName` có giá trị (ví dụ "Various Artists") và không trùng ca sĩ nào của bài. Tuyển tập chỉ được chọn khi không có lựa chọn nào khác. Album OST của chính ca sĩ đó vẫn tính là album thường. *(Tôi quyết định.)*

Cùng loại thì lấy bản `releaseDate` sớm nhất (bản gốc, không phải bản phát hành lại).

**Khi khớp:**
- Tìm hoặc tạo Album theo (`ITUNES`, `collectionId`).
- Album mới:
  - `title` lấy như mục 6.1;
  - `album_type` theo đuôi tên (không đuôi → `ALBUM`);
  - `cover_image_url` = `artworkUrl100` đổi `100x100bb` thành `600x600bb`;
  - `release_date` lấy từ iTunes;
  - ca sĩ của album là ca sĩ của bài đã khớp;
  - thể loại của album là thể loại của bài.
- Bài:
  - `album` được gán như sau. Nếu album **đã có** một bài khác cùng `track_number`, tức một bản khác của cùng bài (MV/live), thì **không** gán `album`. Bài vẫn nhận ngày phát hành và ảnh bìa. Quy tắc này chặn việc một album hiện cùng bài hai lần.
  - `track_number` lấy từ iTunes.
  - `release_date` lấy từ iTunes.
  - `itunes_track_id` lấy từ iTunes.
  - `cover_image_url` = ảnh bìa album. Ảnh vuông đẹp hơn ảnh video.
  - `itunes_checked_at` = now.

**Khi không khớp:** chỉ ghi `itunes_checked_at` = now.

**Album đã tạo** không bị tác vụ sửa lại. Admin có thể sửa trong Dashboard như album thường.

### 6.4 Làm mới thông tin bài

Bước làm mới hiện có (mỗi 25 ngày) đang ghi đè `cover_image_url` bằng ảnh video. Đổi lại: nếu bài đã khớp iTunes (`itunes_track_id` khác NULL) thì **giữ** ảnh bìa hiện có.

### 6.5 Xoá bài

Khi xoá bài, nếu album của bài trở thành:
- không còn bài nào,
- `source = ITUNES`,
- không có lượt yêu thích album,

thì xoá album, xoá luôn `artist_album` và `album_genre` của nó. Cách làm giống phần xoá nghệ sĩ mồ côi đã có.

### 6.6 Gợi ý bài hát — `GET /api/public/songs/suggestedSongs`

- Trả **9** bài (giữ dạng `Page<SongDTO>` để FE không phải đổi).
- Chỉ lấy bài `available = true`.
- **5 bài** thể loại VPOP, sau đó **4 bài** thuộc thể loại khác.
- Trong cả 9 bài, mỗi ca sĩ chỉ được một bài.
- Thứ tự ngẫu nhiên, mỗi lần gọi khác nhau.
- Nếu một nhóm không đủ bài, lấy bù từ nhóm kia.
- Cấu hình: `app.discovery.suggest-total=9`, `app.discovery.suggest-vn=5`, `app.discovery.vn-genre=VPOP`.
- Cách lấy:
  - Mỗi nhóm lấy ngẫu nhiên khoảng 60 ứng viên (`ORDER BY RAND()`), cho phép với vài nghìn bài.
  - Lọc trùng ca sĩ trong Java.

### 6.7 Gợi ý album — `GET /api/public/albums/suggestedAlbums`

- Trả **6** album (giữ dạng `Page<AlbumDTO>`).
- **3 album** có thể loại VPOP, sau đó **3 album** khác. Thiếu nhóm nào thì bù từ nhóm kia.
- Ưu tiên `album_type = ALBUM`, sau đó EP, rồi Single.
- Trong mỗi loại, chọn ngẫu nhiên.
- Mỗi ca sĩ tối đa 1 album.
- Chỉ chọn album có **ít nhất 2 bài trên app**. Nếu không đủ 6 album như vậy thì bù bằng album có 1 bài. *(Tôi quyết định: tránh album "10 bài" mà mở ra chỉ có 1 bài.)* Cấu hình `app.discovery.album-min-songs=2`.
- Trang "Mới phát hành → Album" không áp ngưỡng này, hiện mọi album.

### 6.8 Mới phát hành

**`GET /api/public/songs/new-songs-release?national=`:**
- Sắp theo `release_date` giảm dần; bài không có ngày đứng sau, rồi tới `date_create` giảm dần.
- Lấy tối đa 100 bài, chỉ bài `available = true`.
- `national` được ánh xạ sang tập thể loại:
  - `Việt Nam` → {Việt Nam, VPOP}
  - `Hàn Quốc` → {Hàn Quốc, KPOP}
  - `Âu Mỹ` → {Âu Mỹ, US-UK}
  - `Nhật Bản` → {JPOP}
  - rỗng → mọi bài
  - giá trị khác → so `LIKE` như cũ.
- Tab "Tất cả" sắp thuần theo ngày, **không** ưu tiên nhạc Việt. *(Tôi quyết định: người dùng chỉ yêu cầu ưu tiên ở phần gợi ý.)*

**`GET /api/public/albums/new-albums-release?national=`:** cùng cách ánh xạ, sắp theo `release_date`.

**FE `NewRelease.jsx`:**
- Thêm tab `["Nhật Bản", "Nhật Bản"]`.
- Thẻ bài hiện năm phát hành nếu có. *(Tôi quyết định.)*

### 6.8b Trang chủ (`HomePage.jsx`)

Hiện trạng: khối "Mới phát hành" dùng chung dữ liệu với "Gợi ý dành cho bạn", còn khối "Nhạc hot gây bão" lặp lại đúng danh sách album gợi ý. *(Tôi quyết định.)*

- **"Mới phát hành":** lấy 9 bài đầu từ `new-songs-release` (tab Tất cả).
- **"Nhạc hot gây bão":** lấy 6 album đầu từ `new-albums-release`.
- Nút "Tất cả" của các khối trỏ đúng trang tương ứng.

### 6.9 Trang album

- Bài trong album sắp theo `track_number`; bài không có số đứng sau.
- Trang hiện ảnh bìa, năm phát hành, loại (Album / EP / Single) và ca sĩ.
- `AlbumDTO` thêm `releaseDate`, `albumType`. `SongDTO` thêm `releaseDate`, `trackNumber`.

## 7. Lỗi và tình huống biên

| Tình huống | Hành vi |
|---|---|
| iTunes chậm, sập hoặc chặn (403/429) | Tạm dừng 10 phút. Đồng bộ YouTube và các trang không bị ảnh hưởng. |
| Tên ca sĩ là tên kênh viết liền ("JustinBieber") | Bỏ dấu cách khi so, nên vẫn khớp "Justin Bieber". |
| Bài có nhiều bản (MV, live, sped up) | Chỉ bản khớp đầu tiên vào album. Các bản còn lại vẫn nhận ngày và ảnh bìa nếu khớp. |
| Hai bài khác nhau cùng tên, khác ca sĩ | Bị chặn vì bắt buộc tên ca sĩ khớp. |
| Không có kết quả | Đánh dấu đã tra, thử lại sau 30 ngày. |
| Admin sửa hoặc xoá album | Tác vụ không tạo lại album đã xoá cho bài đã tra, vì `itunes_checked_at` đã có giá trị. |
| Đổi chuẩn so khớp sau này | Đặt `itunes_checked_at = NULL` để tra lại (ghi trong tài liệu vận hành). |

## 8. Kiểm thử

- `ITunesClient`, dùng `MockRestServiceServer`:
  - URL có đúng `term` / `country`;
  - đổi kích thước artwork;
  - 403/429 ném lỗi tạm dừng.
- Bộ so khớp, viết test tham số với dữ liệu thật đã thử ở mục 5:
  - `Vũ.` khớp `Vũ. & Binz`;
  - `JustinBieber` khớp `Justin Bieber`;
  - bản live không vào album khi bản gốc đã có;
  - ưu tiên album hơn single.
- Gợi ý:
  - đủ 5 + 4;
  - không trùng ca sĩ;
  - thiếu VPOP thì lấy bù;
  - chỉ bài `available`.
- Ánh xạ tab quốc gia.
- Xoá bài kéo theo xoá album mồ côi.
- Kiểm chứng thật:
  - chạy tác vụ trên DB local, xem tỉ lệ khớp;
  - soi khoảng 30 album: tên, ảnh, bài, thứ tự;
  - mở trang chủ thấy gợi ý trộn ca sĩ và mục album có ảnh;
  - tab Việt Nam / Nhật Bản có bài.

## 9. Để lại cho người xây dựng

- Tên lớp, gói, cách chia file, theo mẫu `service/feed` và `service/external` hiện có.
- Câu truy vấn cụ thể cho phần ngẫu nhiên và sắp xếp.
- Cách lên lịch tác vụ: `@Scheduled(fixedDelay)` hoặc vòng lặp có ngủ. Yêu cầu là không chạy chồng lên nhau và tắt được bằng cấu hình.

**Lưu ý khi làm:**
- Khoảng cách 3500 ms tính cho **từng lượt gọi** iTunes, không tính cho từng bài, vì một bài có thể cần hai lượt gọi.
- Hai native query đang liệt kê cột tường minh: `SongRepository.findAllByTitleAndArtist` và `AlbumRepository.searchAllByTitleAndArtistName`. Khi thêm cột mới phải bổ sung vào cả hai, nếu không chức năng tìm kiếm sẽ lỗi.
