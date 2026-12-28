// Tên nghệ sĩ bấm được: dẫn tới trang nghệ sĩ mà không phát bài, và giữ nguyên bố cục hàng bài hát.
const { test, expect } = require("./fixtures");

const SONG = {
  songId: 601, title: "Bài có nghệ sĩ", songUrl: "", coverImageUrl: "", duration: 100,
  songListens: [{ total: 3 }], lyrics: "", genres: [], artists: [{ artistId: 61, artistName: "Mr. Siro" }],
};

test.describe("Liên kết nghệ sĩ", () => {
  test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/songs/top-100-songs") ? [SONG] : undefined)) });

  test("hàng bài hát: tên bài và ca sĩ cùng cột chữ; bấm ca sĩ sang trang nghệ sĩ; hàng chờ đóng màn Đang phát", async ({ page, pageErrors }) => {
    await page.goto("/top-100-songs");
    const row = page.getByRole("button", { name: "Bài có nghệ sĩ - Mr. Siro" });
    const title = row.getByText("Bài có nghệ sĩ");
    const link = row.locator("..").getByRole("link", { name: "Mr. Siro" });
    await expect(link).toHaveAttribute("href", "/artists/Mr.%20Siro");

    const [t, l, cover] = await Promise.all([title.boundingBox(), link.boundingBox(), row.locator("span > span").first().boundingBox()]);
    expect(Math.abs(l.x - t.x)).toBeLessThan(2);
    expect(l.y).toBeGreaterThanOrEqual(t.y + t.height - 4);
    // Cột chữ canh giữa theo ảnh bìa.
    expect(Math.abs((t.y + l.y + l.height) / 2 - (cover.y + cover.height / 2))).toBeLessThan(4);
    expect(t.x).toBeGreaterThan(cover.x + cover.width);

    // Mở trình phát, vào hàng chờ, bấm tên ca sĩ.
    await title.click();
    await page.getByRole("button", { name: "Mở trình phát" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Đang phát" });
    await dialog.getByRole("tab", { name: "Tiếp theo" }).click();
    await dialog.getByRole("tabpanel").getByRole("link", { name: "Mr. Siro" }).click();
    await expect(page).toHaveURL(/\/artists\/Mr\.%20Siro$/);
    await expect(dialog).toBeHidden();
    expect(pageErrors).toEqual([]);
  });
});
