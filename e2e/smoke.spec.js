// Smoke test: mỗi trang chính phải hiển thị được mà không văng lỗi JS.
// Đây là lưới an toàn cho giao diện "Thẻ mềm" (bộ component riêng trong src/ui).
const { test, expect } = require("./fixtures");

const userPages = [
  { name: "Trang chủ", path: "/" },
  { name: "Thư viện", path: "/library" },
  { name: "#M-Chart", path: "/m-chart" },
  { name: "Chart tuần", path: "/m-chart-week/vn" },
  { name: "BXH nhạc mới", path: "/new-songs-ratings" },
  { name: "Top 100", path: "/top-100-songs" },
  { name: "Album", path: "/albums/1" },
  { name: "Nghệ sĩ", path: "/artists/test" },
  { name: "Yêu thích", path: "/favorites" },
  { name: "Mới phát hành", path: "/new-release/songs" },
  { name: "Đăng nhập", path: "/login" },
];

const adminPages = [
  { name: "Dashboard", path: "/dashboard" },
  { name: "DS bài hát", path: "/dashboard/songs" },
  { name: "Thêm bài hát", path: "/dashboard/song-create" },
  { name: "DS album", path: "/dashboard/albums" },
  { name: "Thêm album", path: "/dashboard/album-create" },
  { name: "DS nghệ sĩ", path: "/dashboard/artists" },
  { name: "Thêm nghệ sĩ", path: "/dashboard/artist-create" },
];

test.describe("Trang người dùng", () => {
  for (const p of userPages) {
    test(`${p.name} (${p.path}) hiển thị không lỗi`, async ({ page, pageErrors }) => {
      await page.goto(p.path);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("#root")).not.toBeEmpty();
      expect(pageErrors.map((e) => e.message), "Không được có lỗi JS chưa bắt").toEqual([]);
    });
  }
});

test.describe("Trang quản trị", () => {
  test.skip(({ isMobile }) => isMobile, "Dashboard chỉ kiểm tra trên desktop");
  for (const p of adminPages) {
    test(`${p.name} (${p.path}) hiển thị không lỗi`, async ({ page, pageErrors }) => {
      await page.goto(p.path);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("#root")).not.toBeEmpty();
      expect(pageErrors.map((e) => e.message), "Không được có lỗi JS chưa bắt").toEqual([]);
    });
  }
});

test.describe("Điều hướng & bảo vệ route", () => {
  test.use({ loggedIn: false });
  test("Chưa đăng nhập vào /favorites bị chuyển sang /login", async ({ page }) => {
    await page.goto("/favorites");
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("Theme", () => {
  for (const theme of ["default", "theme_1", "theme_2", "theme_3", "theme_4"]) {
    test.describe(theme, () => {
      test.use({ appTheme: theme });
      test(`áp class ${theme} lên thẻ <html>`, async ({ page }) => {
        await page.goto("/");
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));
      });
    });
  }
});
