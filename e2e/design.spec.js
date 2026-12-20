const { test, expect } = require("./fixtures");
const ACC = { default: "#ff2e93", theme_1: "#3d5afe", theme_2: "#ff6a1a", theme_3: "#14a86b", theme_4: "#7b4dff" };
for (const [theme, hex] of Object.entries(ACC)) {
  test.describe(theme, () => {
    test.use({ appTheme: theme });
    test(`--acc của ${theme} là ${hex}`, async ({ page }) => {
      await page.goto("/");
      const v = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--acc").trim().toLowerCase());
      expect(v).toBe(hex);
    });
  });
}
test("--bg sáng là #f4f1ec", async ({ page }) => {
  await page.goto("/");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim().toLowerCase())).toBe("#f4f1ec");
});
test("ModeToggle bật chế độ tối, --bg #17161a, tải lại vẫn tối", async ({ page }, testInfo) => {
  // nút mở modal chủ đề chỉ hiện ở màn rộng (LayoutHome breakpoints 4-6); Task sau đưa ModeToggle vào header
  test.skip(testInfo.project.name === "mobile", "nút mở modal chủ đề không hiện trên mobile");
  await page.goto("/");
  await page.getByAltText("shirt").first().click(); // mở modal chủ đề
  await page.getByRole("button", { name: /chế độ tối|chế độ sáng/i }).first().click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  const bg = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim().toLowerCase());
  expect(await bg()).toBe("#17161a");
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(await bg()).toBe("#17161a");
});
