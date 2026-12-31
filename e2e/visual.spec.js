// So sánh ảnh chụp giao diện (visual regression).
// Chỉ chạy khi bật VISUAL=1 vì ảnh gốc phụ thuộc vào giao diện đang dùng:
//   VISUAL=1 npx playwright test visual --update-snapshots   # tạo/cập nhật ảnh gốc
//   VISUAL=1 npx playwright test visual                      # so sánh với ảnh gốc
// Ảnh gốc lưu ở e2e/__screenshots__/<project>/...
const { test, expect, mockProfile } = require("./fixtures");

test.skip(!process.env.VISUAL, "Bật VISUAL=1 để chạy so sánh ảnh chụp");

// Dữ liệu mẫu trung tính cho API trang chủ (không phải nội dung thật, không ảnh): để ảnh gốc thể hiện đúng thiết kế.
const sampleSong = (n) => ({
  songId: n,
  title: `Bài hát mẫu ${n}`,
  coverImageUrl: null,
  duration: 180 + n,
  artists: [{ artistId: 1, artistName: "Nghệ sĩ mẫu" }],
  songListens: [{ dateCreate: "2026-01-01", total: 1000 * (10 - n) }],
});
const sampleAlbum = (n) => ({ albumId: n, title: `Album mẫu ${n}`, provide: "Nghệ sĩ mẫu", coverImageUrl: null, songs: [] });
const homeApiMock = (url) => {
  const { pathname } = new URL(url);
  if (pathname.endsWith("/api/public/songs/suggestedSongs")) return [1, 2, 3, 4, 5, 6].map(sampleSong);
  if (pathname.endsWith("/api/public/songs/top-3-songs-in-7-days")) return [1, 2, 3].map(sampleSong);
  if (pathname.endsWith("/api/public/albums/suggestedAlbums")) return [1, 2, 3, 4, 5, 6].map(sampleAlbum);
  if (pathname.endsWith("/api/public/songs/new-songs-release")) return [1, 2, 3, 4, 5, 6].map(sampleSong);
  if (pathname.endsWith("/api/public/albums/new-albums-release")) return [1, 2, 3, 4, 5, 6].map(sampleAlbum);
  return undefined;
};

const pages = [
  { name: "home", path: "/" },
  { name: "m-chart", path: "/m-chart" },
  { name: "top-100", path: "/top-100-songs" },
  { name: "login", path: "/login" },
];

for (const theme of ["default", "theme_2"]) {
  test.describe(`theme ${theme}`, () => {
    // eslint-disable-next-line no-empty-pattern
    test.use({ appTheme: theme, apiMock: async ({}, use) => use(homeApiMock) });
    for (const p of pages) {
      test(`${p.name}`, async ({ page }) => {
        // Trang /login của khách: người đã đăng nhập (get-profile 200) sẽ bị chuyển sang /dashboard.
        if (p.name === "login") await mockProfile(page, null);
        await page.goto(p.path);
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => document.fonts.ready);
        await expect(page).toHaveScreenshot(`${p.name}-${theme}.png`, { fullPage: false });
      });
    }
  });
}
