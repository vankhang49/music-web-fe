// So sánh ảnh chụp giao diện (visual regression).
// Chỉ chạy khi bật VISUAL=1 vì ảnh gốc phụ thuộc vào giao diện đang dùng:
//   VISUAL=1 npx playwright test visual --update-snapshots   # tạo/cập nhật ảnh gốc
//   VISUAL=1 npx playwright test visual                      # so sánh với ảnh gốc
// Ảnh gốc lưu ở e2e/__screenshots__/<project>/...
const { test, expect } = require("./fixtures");

test.skip(!process.env.VISUAL, "Bật VISUAL=1 để chạy so sánh ảnh chụp");

const pages = [
  { name: "home", path: "/" },
  { name: "m-chart", path: "/m-chart" },
  { name: "top-100", path: "/top-100-songs" },
  { name: "login", path: "/login" },
];

for (const theme of ["default", "theme_2"]) {
  test.describe(`theme ${theme}`, () => {
    test.use({ appTheme: theme });
    for (const p of pages) {
      test(`${p.name}`, async ({ page }) => {
        await page.goto(p.path);
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => document.fonts.ready);
        await expect(page).toHaveScreenshot(`${p.name}-${theme}.png`, { fullPage: false });
      });
    }
  });
}
