// Trang "Giao diện của tôi": vào từ menu tài khoản, đổi bộ màu thì lưu lên tài khoản.
const { test, expect } = require("./fixtures");

const APPEARANCE = {
  avatarUrl: null, backgroundUrl: null, theme: "default", mode: "light",
  eventsEnabled: true, saved: true, event: null,
};

test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/me/appearance") ? APPEARANCE : undefined)) }); // eslint-disable-line no-empty-pattern

test("mở menu tài khoản → Giao diện của tôi → đổi bộ màu thì PUT /me/appearance", async ({ page, pageErrors }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Tài khoản" }).click();
  await page.getByRole("button", { name: "Giao diện của tôi" }).click();
  await expect(page).toHaveURL(/\/me\/appearance$/);
  await expect(page.getByRole("heading", { name: "Giao diện của tôi" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const put = page.waitForRequest((r) => r.method() === "PUT" && r.url().endsWith("/me/appearance"));
  await page.getByRole("button", { name: "Cam" }).click();
  expect((await put).postDataJSON()).toMatchObject({ theme: "theme_2" });
  await expect(page.locator("html")).toHaveClass(/theme_2/);
  expect(pageErrors).toEqual([]);
});

test.describe("khách", () => {
  test.use({ loggedIn: false });

  test("mở /me/appearance thì sang trang đăng nhập", async ({ page }) => {
    await page.goto("/me/appearance");
    await expect(page).toHaveURL(/\/login$/);
  });
});
