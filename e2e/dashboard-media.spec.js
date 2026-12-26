// Trang quản trị: nghệ sĩ, album, bài cũ/Jamendo nhập ảnh bằng link (không còn tải tệp lên).
// Mọi API đều được giả lập bằng page.route, không ra mạng thật.
const { test, expect, FAKE_USER, mockProfile } = require("./fixtures");

const GENRE = { genreId: 1, genreName: "Thể loại thử" };
const ARTIST = { artistId: 11, artistName: "Nghệ sĩ thử" };
const ALBUM = {
  albumId: 5, title: "Album thử", coverImageUrl: "", provide: "Bản quyền thử", dateCreate: null, artists: [ARTIST],
  songs: [
    { songId: 901, title: "Bài thử 1", coverImageUrl: "/logo192.png" },
    { songId: 902, title: "Bài thử 2", coverImageUrl: "/logo512.png" },
  ],
};
const JAMENDO_SONG = {
  songId: 902, title: "Nhạc Jamendo thử", source: "JAMENDO", coverImageUrl: "/logo192.png",
  duration: 213, lyrics: "", genres: [], artists: [], album: null,
};

async function mockApi(page, baseURL, { album = ALBUM } = {}) {
  const cors = {
    "access-control-allow-origin": new URL(baseURL).origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "authorization, content-type, userid",
    "access-control-allow-methods": "GET, POST, PUT, OPTIONS",
  };
  const writes = [];
  await page.route(/\/api\/(auth|public)\//, (route) => {
    const req = route.request();
    const { pathname } = new URL(req.url());
    const reply = (body) =>
      route.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify(body) });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (req.method() === "POST" || req.method() === "PUT") {
      writes.push({ method: req.method(), pathname, body: req.postDataJSON() });
      return reply({});
    }
    if (pathname.endsWith(`/api/public/albums/${album.albumId}`)) return reply(album);
    if (pathname.endsWith(`/api/public/songs/${JAMENDO_SONG.songId}`)) return reply(JAMENDO_SONG);
    if (/genres/i.test(pathname)) return reply([GENRE]);
    if (pathname.endsWith("/artists/all")) return reply([ARTIST]);
    return reply([]);
  });
  // Route trên bắt cả /api/auth/get-profile: đặt lại phiên admin (route đăng ký sau được ưu tiên).
  await mockProfile(page, FAKE_USER);
  return writes;
}

const imageLink = (page) => page.getByLabel("Link ảnh");
const fileInputs = (page) => page.locator('input[type="file"]');
const coverSelect = (page) => page.getByLabel("Lấy ảnh bìa từ bài trong album");

test.describe("ảnh bằng link (quản trị)", () => {
  test.skip(({ isMobile }) => isMobile, "Dashboard chỉ kiểm tra trên desktop");

  test("tạo nghệ sĩ: không có ô tải tệp, gửi avatar đúng link đã nhập", async ({ page, baseURL, pageErrors }) => {
    const writes = await mockApi(page, baseURL);
    await page.goto("/dashboard/artist-create");
    await expect(imageLink(page)).toHaveAttribute("type", "url");
    await expect(fileInputs(page)).toHaveCount(0);

    await page.getByLabel("Tên nghệ sĩ").fill("Nghệ sĩ thử");
    await page.getByLabel("Thể loại").selectOption({ label: GENRE.genreName });
    await imageLink(page).fill("/logo192.png");
    await expect(page.getByRole("img", { name: "Ảnh xem trước" })).toHaveAttribute("src", "/logo192.png");
    await page.getByRole("button", { name: "Thêm mới" }).click();

    await expect.poll(() => writes.length).toBe(1);
    expect(writes[0].body).toMatchObject({ artistName: "Nghệ sĩ thử", avatar: "/logo192.png" });
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });

  test("tạo nghệ sĩ: bỏ trống link vẫn lưu; link hỏng thì hiện ảnh mặc định", async ({ page, baseURL, pageErrors }) => {
    const writes = await mockApi(page, baseURL);
    await page.goto("/dashboard/artist-create");
    await page.getByLabel("Tên nghệ sĩ").fill("Nghệ sĩ thử");
    await page.getByLabel("Thể loại").selectOption({ label: GENRE.genreName });

    await imageLink(page).fill("/khong-co-anh.png");
    // Ảnh lỗi: primitive thay <img> bằng ô nền mặc định.
    await expect(page.locator('img[alt="Ảnh xem trước"]')).toHaveCount(0);
    await expect(page.getByRole("img", { name: "Ảnh xem trước" })).toBeVisible();

    await imageLink(page).fill("");
    await expect(page.getByRole("img", { name: "Ảnh xem trước" })).toHaveCount(0);
    await page.getByRole("button", { name: "Thêm mới" }).click();
    await expect.poll(() => writes.length).toBe(1);
    expect(writes[0].body.avatar).toBe("");
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });

  test("sửa album: chọn bài thì điền ảnh bìa của bài đó và gửi đi", async ({ page, baseURL }) => {
    const writes = await mockApi(page, baseURL);
    await page.goto("/dashboard/album-update/5");
    await expect(page.getByLabel("Tên album")).toHaveValue("Album thử");
    await expect(fileInputs(page)).toHaveCount(0);
    await expect(coverSelect(page).locator("option")).toHaveText(["-- Chọn bài hát --", "Bài thử 1", "Bài thử 2"]);

    await coverSelect(page).selectOption({ label: "Bài thử 2" });
    await expect(imageLink(page)).toHaveValue("/logo512.png");
    await expect(page.getByRole("img", { name: "Ảnh xem trước" })).toHaveAttribute("src", "/logo512.png");
    await page.getByRole("button", { name: "Thêm mới" }).click();

    await expect.poll(() => writes.length).toBe(1);
    expect(writes[0]).toMatchObject({ method: "PUT", body: { albumId: 5, coverImageUrl: "/logo512.png" } });
  });

  test("sửa album không có bài: không có ô chọn bài", async ({ page, baseURL }) => {
    await mockApi(page, baseURL, { album: { ...ALBUM, songs: [] } });
    await page.goto("/dashboard/album-update/5");
    await expect(page.getByLabel("Tên album")).toHaveValue("Album thử");
    await expect(imageLink(page)).toBeVisible();
    await expect(coverSelect(page)).toHaveCount(0);
  });

  test("tạo album: không có ô chọn bài, bỏ trống link vẫn lưu", async ({ page, baseURL }) => {
    const writes = await mockApi(page, baseURL);
    await page.goto("/dashboard/album-create");
    await expect(imageLink(page)).toHaveAttribute("type", "url");
    await expect(fileInputs(page)).toHaveCount(0);
    await expect(coverSelect(page)).toHaveCount(0);

    await page.getByLabel("Tên album").fill("Album thử");
    await page.getByLabel("Nghệ sĩ thực hiện").selectOption({ label: ARTIST.artistName });
    await page.getByLabel("Cung cấp bởi").fill("Bản quyền thử");
    await page.getByRole("button", { name: "Thêm mới" }).click();
    await expect.poll(() => writes.length).toBe(1);
    expect(writes[0]).toMatchObject({ method: "POST", body: { title: "Album thử", coverImageUrl: "" } });
  });

  test("sửa bài Jamendo: đổi ảnh bìa bằng link", async ({ page, baseURL }) => {
    const writes = await mockApi(page, baseURL);
    await page.goto("/dashboard/song-update/902");
    await expect(imageLink(page)).toHaveValue("/logo192.png");
    await expect(fileInputs(page)).toHaveCount(0);
    await imageLink(page).fill("/logo512.png");
    await page.getByRole("button", { name: "Lưu" }).click();
    await expect.poll(() => writes.length).toBe(1);
    expect(writes[0].body).toMatchObject({ songId: 902, coverImageUrl: "/logo512.png" });
  });
});
