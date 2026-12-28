# Nghệ sĩ: liên kết, bài từ kho nhạc, tìm kèm bài hát — thiết kế ngắn

Ngày: 2026-12-28. Người dùng duyệt trong hội thoại ("duyệt, làm phần 1 luôn").
Đây là phần (1) của đợt "phần 2". Giao diện cá nhân và gói sự kiện có thiết kế riêng sau.

## Vì sao

Người dùng tìm theo tên nghệ sĩ hoặc mở trang nghệ sĩ thì chỉ thấy vài bài đã có trong DB. Ví dụ: Mr. Siro chỉ có 1 bài, dù iTunes có 9.
Tên nghệ sĩ ở dòng bài hát cũng chưa bấm được.
Mục tiêu: từ một nghệ sĩ, người dùng đi được tới nhiều bài của họ và nghe ngay.

## Mục tiêu

1. **Tên nghệ sĩ bấm được.** Tên nghệ sĩ là liên kết tới `/artists/:artistName` ở:
   - `SongRow`: dòng bài hát, dùng ở trang nghệ sĩ, album, gợi ý...
   - `MiniPlayer`: cả bản thu gọn và bản đầy đủ.
   - `ChartParts`: bảng xếp hạng.

   Quy tắc chung:
   - Bài có nhiều ca sĩ thì mỗi tên là một liên kết riêng, ngăn bằng ", ".
   - Bấm tên không phát bài.
   - Liên kết không được lồng trong nút phát. Muốn vậy, cấu trúc lại dòng cho đúng HTML: nút phát bao ảnh và tên bài, dòng ca sĩ nằm ngoài nút.

2. **Mục "Thêm từ kho nhạc" trên trang nghệ sĩ**, đặt dưới "Bài hát nổi bật".
   - **Nguồn dữ liệu:**
     - BE thêm `GET /api/public/search/catalog/artist?name=` trả `List<CatalogTrackDTO>` (cùng DTO với tìm kho).
     - Gọi iTunes `searchArtistSongs(name, "VN", USER)` (`attribute=artistTerm`, `limit=25`), dùng chung cache 10 phút của `CatalogSearchService` với khoá riêng.
   - **Lọc kết quả:**
     - Chỉ giữ track có tập khoá ca sĩ (`ITunesMatcher.artistKeys`) chứa khoá của `name`. Như vậy bài có nghệ sĩ là ca sĩ khách vẫn được giữ.
     - Áp các bộ lọc sẵn có: bài đã chặn, trùng `itunesTrackId`, trùng bài trong DB.
     - Tên dưới 2 ký tự, hoặc tính năng đang tắt, thì trả `[]`.
   - **Bấm một dòng:** giống ô tìm kiếm. Khách thì được mời đăng nhập. Đã đăng nhập thì gọi `addTrack`, rồi phát. Thông báo lỗi dùng `catalogErrors.js`.
     - Sau khi thêm thành công, dòng đó biến mất khỏi mục kho.
     - Trang tải lại dữ liệu nghệ sĩ để bài vừa thêm vào "Bài hát nổi bật".
   - **Trạng thái tải và rỗng:**
     - Đang tải thì hiện skeleton.
     - Danh sách rỗng thì ẩn cả mục.

3. **Banner trang nghệ sĩ khi thiếu ảnh.** `artist.avatar` rỗng thì dùng ảnh theo thứ tự:
   1. ảnh bìa album đầu tiên (`albumCoverOf`);
   2. nếu không có, `coverImageUrl` của bài đầu tiên;
   3. nếu vẫn không có, giữ hình mặc định như hiện nay.

4. **Ô tìm kiếm: mục "Bài hát của <tên>"**, đặt giữa kết quả DB và "Thêm từ kho nhạc".
   - **Khi nào hiện:** khi kết quả DB có nghệ sĩ (`type === 'artist'`). Lấy nghệ sĩ đầu tiên.
   - **Nguồn dữ liệu:**
     - Gọi `getArtistByArtistName`.
     - Hiện tối đa 5 bài, sắp theo tổng lượt nghe giảm dần.
     - Dòng cuối là liên kết "Xem tất cả" tới trang nghệ sĩ.
   - **Bấm bài:** phát như bài DB hiện nay (`fetchAndPlay`).
   - **Chống kết quả cũ:** đổi từ khoá thì bỏ kết quả cũ, dùng cờ `stale` như các effect khác.
   - Mục "Thêm từ kho nhạc" giữ nguyên. Khi gõ tên nghệ sĩ, mục này vốn đã ra bài của họ.

## Ngoài phạm vi

- Không lấy ảnh nghệ sĩ từ nguồn ngoài, vì iTunes không có ảnh nghệ sĩ.
- Không phân trang mục kho. Trang nghệ sĩ lấy tối đa 25 bài một lần (trước khi lọc); tìm theo từ khoá vẫn 10 bài.
- Không đổi tìm kiếm DB ở BE.

## Ràng buộc

- Dùng chung giới hạn iTunes và cache sẵn có.
- Lời gọi iTunes của người dùng phải dùng `Caller.USER`.
- Không thêm thư viện.
- Không commit `.env` hoặc `.idea/workspace.xml`.
- Không đưa lời bài hát vào code hay dữ liệu test.

## Các cách đã cân nhắc

- **Lọc theo nghệ sĩ ở FE:** gọi `/search/catalog?keyword=<tên>` rồi tự lọc. Bị loại vì FE không có hàm tạo khoá ca sĩ giống BE, sẽ lọc lệch.
- **Dùng iTunes `attribute=artistTerm`:** chính xác hơn, cần thêm một kiểu gọi và một khoá cache riêng. Đã dùng cho endpoint nghệ sĩ, để không chỉ ra vài bài.
- **Đã chọn:** endpoint riêng ở BE, dùng lại cache và bộ lọc của `CatalogSearchService`.

## Quyết định của người làm (kiểm tra lại)

- Mục "Bài hát của <tên>" hiện tối đa 5 bài.
- Bài có nghệ sĩ là ca sĩ khách vẫn được tính là bài của nghệ sĩ.
- Ảnh banner dự phòng ưu tiên ảnh album trước ảnh bài.
