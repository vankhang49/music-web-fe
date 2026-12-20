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
