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
test("ModeToggle bật chế độ tối, --bg #17161a, tải lại vẫn tối", async ({ page }) => {
  // ModeToggle nằm ở Rail (desktop) và thanh trên cùng (mobile)
  await page.goto("/");
  const toggle = page.getByRole("button", { name: /chế độ tối|chế độ sáng/i });
  await expect(toggle).toHaveCount(1);
  await toggle.click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  const bg = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim().toLowerCase());
  expect(await bg()).toBe("#17161a");
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(await bg()).toBe("#17161a");
});

test("rail đánh dấu trang hiện tại", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Rail chỉ có trên desktop");
  await page.goto("/m-chart");
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  await expect(nav.getByRole("link", { name: "BXH" })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "Trang chủ" })).not.toHaveAttribute("aria-current", "page");
});

test.describe("chưa đăng nhập", () => {
  test.use({ loggedIn: false });
  test("trang chủ không lỗi, avatar mở modal đăng nhập", async ({ page, pageErrors }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(pageErrors.map((e) => e.message)).toEqual([]);
    await page.getByRole("button", { name: "Tài khoản" }).click();
    const dialog = page.getByRole("dialog", { name: "Tài khoản" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Đăng nhập" })).toBeVisible();
  });
});

test("mobile 390px không cuộn ngang", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "chỉ kiểm tra trên mobile");
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/m-chart", "/artists/test"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("navigation", { name: "Thanh tab" })).toBeVisible();
    const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    expect(sw, `${path}: scrollWidth ${sw} > innerWidth ${iw}`).toBeLessThanOrEqual(iw);
  }
});

// Bài mẫu: không có file nhạc thật, lời là dòng chữ trung tính.
const SAMPLE_SONG = {
  songId: 101,
  title: "Bài hát mẫu",
  artists: [{ artistId: 7, artistName: "Nghệ sĩ mẫu" }],
  coverImageUrl: "",
  songUrl: "",
  duration: 200,
  lyrics: "<p>Dòng chữ mẫu</p>",
  songListens: 10,
};

test.describe("Đang phát", () => {
  // option là hàm nên phải khai báo dạng fixture, nếu không Playwright hiểu nhầm là fixture
  // eslint-disable-next-line no-empty-pattern
  test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/songs/top-100-songs") ? [SAMPLE_SONG] : undefined)) });
  test("NowPlaying có 4 tab", async ({ page, pageErrors }) => {
    await page.goto("/top-100-songs");
    await page.getByText(SAMPLE_SONG.title).first().click();
    await page.getByRole("button", { name: "Mở trình phát" }).click();
    const dialog = page.getByRole("dialog", { name: "Đang phát" });
    await expect(dialog).toBeVisible();
    const tabs = dialog.getByRole("tab");
    await expect(tabs).toHaveText(["Lời bài hát", "Tiếp theo", "Bình luận", "Nghệ sĩ"]);
    await expect(dialog.getByRole("tabpanel")).toContainText("Dòng chữ mẫu");
    await dialog.getByRole("tab", { name: "Nghệ sĩ" }).click();
    await expect(dialog.getByRole("link", { name: SAMPLE_SONG.artists[0].artistName })).toHaveAttribute("href", /\/artists\//);
    await dialog.getByRole("button", { name: "Thu nhỏ" }).click();
    await expect(dialog).toBeHidden();
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });
});
