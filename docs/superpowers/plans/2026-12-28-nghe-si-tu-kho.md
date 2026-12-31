# Kế hoạch: nghệ sĩ — liên kết, bài từ kho, tìm kèm bài hát

> **Cho agent thực thi:** BẮT BUỘC dùng superpowers:subagent-driven-development. Các bước dùng checkbox (`- [ ]`).

**Mục tiêu:** từ một nghệ sĩ, người dùng tới được nhiều bài của họ và nghe ngay.
- Tên nghệ sĩ bấm được.
- Trang nghệ sĩ có mục bài từ kho iTunes.
- Ô tìm kiếm hiện bài của nghệ sĩ.

**Kiến trúc:**
- **BE:** thêm `CatalogSearchService.searchByArtist(name)`, dùng lại cache và bộ lọc sẵn có. Mở endpoint công khai `GET /api/public/search/catalog/artist?name=`.
- **FE:**
  - Component dùng chung `ArtistLinks`.
  - Trang `Artist` có thêm mục kho và ảnh banner dự phòng.
  - `ModalSearch` có thêm mục "Bài hát của <tên>".

**Công nghệ:**
- BE: Spring Boot 3.3, JUnit5/Mockito/MockMvc.
- FE: React 18 CRA, Tailwind, Jest/RTL, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-28-nghe-si-tu-kho-design.md`

## Ràng buộc chung

- Repo:
  - BE ở `D:/music-web-be-music-sources`, nhánh `feat/auto-sources`.
  - FE ở `D:/music-web-fe`, nhánh `feat/auto-sources`.
- Lời gọi iTunes của người dùng phải dùng `Caller.USER`.
- Dùng chung cache 10 phút và bộ lọc của `CatalogSearchService`.
- Tên dưới 2 ký tự (sau trim), hoặc khi `app.catalog.enabled=false`, thì trả `[]` và không gọi iTunes.
- Thông báo lỗi khi thêm bài dùng `src/utils/catalogErrors.js` (bốn câu sẵn có). Không hiện chữ thô từ server.
- Liên kết nghệ sĩ có dạng `/artists/${encodeURIComponent(artistName)}`. Nhiều ca sĩ thì ngăn bằng ", ". Bấm tên không phát bài.
- Không thêm thư viện. Không commit `.env` hoặc `.idea/workspace.xml`. Dùng `git add` với đường dẫn cụ thể. Không có lời bài hát trong code hay dữ liệu test.

## Điểm cần soi khi review

1. Tên nghệ sĩ có ký tự đặc biệt (`Mr. Siro`, `Tyler, The Creator`, `AC/DC`) → URL phải được encode. Bấm vào phải ra đúng trang.
2. Dòng bài hát có liên kết tên → không được lồng `<a>` trong `<button>`. Bấm tên không được phát bài.
3. Đổi nhanh giữa hai trang nghệ sĩ → kết quả kho của trang trước về muộn không được ghi đè trang sau.
4. Gõ tên nghệ sĩ rồi đổi từ khoá → mục "Bài hát của <tên>" của từ khoá cũ không được hiện.
5. Nghệ sĩ chỉ là ca sĩ khách (`X (feat. Mr. Siro)`) → bài vẫn hiện trên trang Mr. Siro. Nghệ sĩ trùng một phần tên (`Siro` so với `Mr. Siro`) → không hiện.

---

### Task 1: BE — bài từ kho theo nghệ sĩ

**Files:**
- Sửa: `service/catalog/CatalogSearchService.java`
- Sửa: `controller/publicController/SearchRestController.java`
- Test: `CatalogSearchServiceTest`, `CatalogSearchEndpointTest`

**Interfaces — Produces:**
- `List<CatalogTrackDTO> CatalogSearchService.searchByArtist(String name)`
- Endpoint `GET /api/public/search/catalog/artist?name=` trả mảng `CatalogTrackDTO`. Endpoint công khai, giống `/catalog`.

- [ ] **Bước 1: Viết test trước.**
  - `searchByArtist("a")` không gọi client và trả rỗng.
  - Khi `enabled=false` thì trả rỗng.
  - Client trả 3 track của các ca sĩ "Mr. Siro", "Mr. Siro & Ngọc", "Siro":
    - kết quả có 2 track đầu, không có "Siro";
    - client được gọi với `("Mr. Siro", "VN", Caller.USER)`.
  - Gọi `search("Mr. Siro")` rồi `searchByArtist("Mr. Siro")` trong 10 phút thì client chỉ được gọi 1 lần. Hai hàm dùng chung cache.
  - Track bị chặn, hoặc đã có trong DB, không có trong kết quả.
  - Endpoint trả 200 với JSON đúng tên trường. Không đăng nhập vẫn gọi được.
- [ ] **Bước 2:** Chạy test, xác nhận FAIL.
- [ ] **Bước 3:** Viết code.
  - Tách phần "lấy từ cache rồi lọc" của `search` thành hàm private dùng chung.
  - `searchByArtist` lọc thêm: giữ track khi `ITunesMatcher.artistKeys(track.artistName())` chứa phần tử của `artistKeys(name)`. Nếu `name` cho nhiều khoá, cần chứa ít nhất một.
- [ ] **Bước 4:** Chạy bộ lọc BE, tất cả PASS.
- [ ] **Bước 5:** Commit `feat(catalog): bài từ kho theo nghệ sĩ`.

### Task 2: FE — tên nghệ sĩ bấm được

**Files:**
- Tạo: `src/ui/music/ArtistLinks.jsx`, export trong `src/ui/index.js`
- Sửa:
  - `src/ui/music/SongRow.jsx`
  - `src/ui/music/MiniPlayer.jsx` (dòng 29 và 169)
  - `src/components/Chart/ChartParts.jsx` (dòng 42)
- Test: `src/ui/__tests__/music.test.jsx`, `player.test.jsx`, cùng test của ChartParts nếu có

**Interfaces — Produces:** `<ArtistLinks artists={[{artistId, artistName}]} className? />`
- Render các `<Link>` ngăn bằng ", ".
- Mỗi link gọi `e.stopPropagation()`.
- Danh sách rỗng thì không render gì.

- [ ] **Bước 1: Viết test trước.**
  - `ArtistLinks` với "Mr. Siro" và "Tyler, The Creator" ra 2 link có href `/artists/Mr.%20Siro` và `/artists/Tyler%2C%20The%20Creator`.
  - `SongRow`:
    - bấm tên ca sĩ không gọi `onPlay`;
    - không có `a` nào nằm trong `button`;
    - bấm tên bài vẫn gọi `onPlay`;
    - `showYear` vẫn hiện " · 2024" sau tên ca sĩ.
  - `MiniPlayer` (cả hai bản) và `ChartParts` hiện link tới trang nghệ sĩ.
- [ ] **Bước 2:** Chạy test, xác nhận FAIL.
- [ ] **Bước 3:** Viết code. Trong `SongRow`:
  - nút phát bao ảnh và tên bài;
  - dòng phụ (tên ca sĩ và năm) nằm ngoài nút, trong cùng cột chữ;
  - giao diện nhìn như cũ.
- [ ] **Bước 4:** Chạy Jest, Playwright và build, tất cả PASS. Sửa các e2e đang click vào tên ca sĩ nếu có.
- [ ] **Bước 5:** Commit `feat(ui): tên nghệ sĩ dẫn tới trang nghệ sĩ`.

### Task 3: FE — trang nghệ sĩ: mục kho và banner dự phòng

**Files:**
- Sửa: `src/core/services/SearchService.js` (thêm `searchCatalogByArtist(name)`, lỗi thì trả `[]`)
- Sửa: `src/pages/Artist/Artist.jsx`
- Có thể tạo: `src/components/Catalog/CatalogTrackList.jsx`, tách từ phần danh sách kho trong `ModalSearch`. Nếu tách thì `ModalSearch` dùng lại nó.
- Test: `src/pages/Artist/__tests__/Artist.test.jsx`, cùng e2e `e2e/artist-catalog.spec.js`

**Interfaces:**
- Consumes:
  - endpoint của Task 1;
  - `CatalogService.addTrack`;
  - `catalogErrors.js`;
  - `usePlayMusic()`.
- Produces: `searchCatalogByArtist(name: string) => Promise<CatalogTrack[]>`

- [ ] **Bước 1: Viết test trước.**
  - Mục "Thêm từ kho nhạc" hiện dưới "Bài hát nổi bật" với dữ liệu mock.
  - Danh sách rỗng thì không có tiêu đề mục.
  - Khách bấm một dòng → toast "Đăng nhập để nghe bài này", chuyển tới `/login`, không gọi `addTrack`.
  - Người đã đăng nhập bấm → `addTrack` được gọi, rồi `addSongList` được gọi với bài trả về. Dòng đó biến mất và `getArtistByArtistName` được gọi lại.
  - Lỗi 429 → hiện đúng câu trong `catalogErrors`.
  - Kết quả về muộn của nghệ sĩ cũ không ghi đè nghệ sĩ mới (đổi param `artistName`).
  - Banner:
    - `avatar` rỗng → `src` là ảnh album đầu tiên;
    - không có album → ảnh bài đầu tiên;
    - có `avatar` → dùng `avatar`.
  - e2e: mở trang nghệ sĩ thì thấy mục kho. Đăng nhập và bấm thì thanh phát hiện tên bài.
- [ ] **Bước 2:** Chạy test, xác nhận FAIL.
- [ ] **Bước 3:** Viết code.
  - Cách thêm và phát bài làm giống `ModalSearch`: `busy` theo dòng, có spinner, khoá các dòng khác. Bài phát ngay khi thêm xong.
- [ ] **Bước 4:** Chạy Jest, Playwright và build, tất cả PASS.
- [ ] **Bước 5:** Commit `feat(artist): bài từ kho nhạc trên trang nghệ sĩ, ảnh banner dự phòng`.

### Task 4: FE — ô tìm kiếm: "Bài hát của <tên>"

**Files:**
- Sửa: `src/components/Modal/ModalSearch.jsx`
- Test: `src/components/Modal/__tests__/ModalSearch.test.jsx`

**Interfaces — Consumes:**
- `artistService.getArtistByArtistName(name)`, trả `{ artistName, songs: SongDTO[] }`;
- `totalListens` từ `src/utils/listens`;
- `fetchAndPlay` có sẵn trong ModalSearch.

- [ ] **Bước 1: Viết test trước.**
  - Kết quả DB có `{type:'artist', searchTitle:'Mr. Siro'}`, nghệ sĩ có 7 bài với lượt nghe khác nhau:
    - mục "Bài hát của Mr. Siro" hiện đúng 5 bài, theo thứ tự lượt nghe giảm dần;
    - có link "Xem tất cả" tới `/artists/Mr.%20Siro`.
  - Bấm một bài → phát qua đường bài DB, không điều hướng.
  - Kết quả DB không có nghệ sĩ → không có mục này và không gọi `getArtistByArtistName`.
  - Kết quả của từ khoá cũ về muộn không hiện.
- [ ] **Bước 2:** Chạy test, xác nhận FAIL.
- [ ] **Bước 3:** Viết code.
  - Mục này đặt giữa kết quả DB và "Thêm từ kho nhạc", nằm trong vùng cuộn `search-results`.
  - Bấm "Xem tất cả" thì đóng modal.
- [ ] **Bước 4:** Chạy Jest, Playwright và build, tất cả PASS.
- [ ] **Bước 5:** Commit `feat(search): tìm tên nghệ sĩ hiện kèm bài hát của nghệ sĩ`.
