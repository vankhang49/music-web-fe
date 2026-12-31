// Menu chuột phải của bài hát: mở tại con trỏ, nằm trong màn hình, các mục có tác dụng thật.
const { test, expect } = require("./fixtures");

const SONGS = Array.from({ length: 14 }, (_, i) => ({
  songId: 900 + i, title: `Bài menu ${i + 1}.`, artists: [{ artistId: 7, artistName: "Nghệ sĩ thử" }], coverImageUrl: "",
  duration: 180, songListens: 1, source: "YOUTUBE", externalId: `yt${i + 1}`, album: { albumId: 4, title: "Album thử" },
}));

// eslint-disable-next-line no-empty-pattern
test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/songs/top-100-songs") ? SONGS : undefined)) });

const row = (page, n) => page.getByRole("button", { name: `Bài menu ${n}. - Nghệ sĩ thử` }).getByText(`Bài menu ${n}.`);

async function expectInside(page, menu) {
  const box = await menu.boundingBox();
  const { width, height } = page.viewportSize();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
}

test("chuột phải mở menu, chuyển sang bài khác, Phát tiếp theo xếp đúng chỗ", async ({ page, pageErrors }, testInfo) => {
  await page.goto("/top-100-songs");
  await row(page, 1).click();
  await row(page, 3).click({ button: "right" });
  const menu = page.getByRole("menu");
  await expect(menu).toHaveAccessibleName("Tùy chọn bài hát Bài menu 3.");
  await expectInside(page, menu);
  await page.screenshot({ path: testInfo.outputPath("menu.png") });

  // Đang mở menu mà chuột phải vào bài khác: menu đổi sang bài đó.
  const other = await row(page, 2).boundingBox();
  await page.mouse.click(other.x + 5, other.y + 5, { button: "right" });
  await expect(menu).toHaveAccessibleName("Tùy chọn bài hát Bài menu 2.");

  // Bấm ra ngoài chỉ đóng menu, không phát bài nằm dưới.
  await page.mouse.click(3, 3);
  await expect(menu).toHaveCount(0);

  await row(page, 5).click({ button: "right" });
  await expectInside(page, menu);
  await menu.getByRole("menuitem", { name: "Phát tiếp theo" }).click();
  await expect(page.getByText("Sẽ phát ngay sau bài hiện tại")).toBeVisible();

  await page.locator("[data-player-slot]").getByRole("button", { name: "Mở trình phát" }).click();
  const dialog = page.getByRole("dialog", { name: "Đang phát" });
  await dialog.getByRole("tab", { name: "Tiếp theo" }).click();
  const queue = dialog.getByRole("button", { name: /^Bài menu/ });
  await expect(queue.nth(0)).toHaveAccessibleName(/Bài menu 1\./);
  await expect(queue.nth(1)).toHaveAccessibleName(/Bài menu 5\./);

  // Trong màn Đang phát: Esc chỉ đóng menu; Lời bài hát chuyển về tab lời dù màn đã mở sẵn.
  await queue.nth(0).getByText("Bài menu 1.").click({ button: "right" });
  await expectInside(page, menu);
  await page.screenshot({ path: testInfo.outputPath("menu-dang-phat.png") });
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await queue.nth(0).getByText("Bài menu 1.").click({ button: "right" });
  await menu.getByRole("menuitem", { name: "Lời bài hát" }).click();
  await expect(dialog.getByRole("tab", { name: "Lời bài hát" })).toHaveAttribute("aria-selected", "true");
  expect(pageErrors).toEqual([]);
});

test("thêm vào yêu thích gửi đúng một lần và Xem album chuyển trang", async ({ page }) => {
  const sent = [];
  page.on("request", (r) => r.url().endsWith("/favorites/song") && r.method() !== "OPTIONS" && sent.push([r.method(), r.postDataJSON()]));
  await page.goto("/top-100-songs");
  await row(page, 2).click({ button: "right" });
  const menu = page.getByRole("menu");
  await menu.getByRole("menuitem", { name: "Thêm vào yêu thích" }).click();
  await expect(page.getByText("Đã thêm vào yêu thích")).toBeVisible();
  await row(page, 2).click({ button: "right" });
  await expect(menu.getByRole("menuitem", { name: "Bỏ khỏi yêu thích" })).toBeVisible();
  expect(sent).toEqual([["POST", { songId: 901, title: "Bài menu 2." }]]);
  await menu.getByRole("menuitem", { name: "Xem album" }).click();
  await expect(page).toHaveURL(/\/albums\/4$/);
  await expect(menu).toHaveCount(0);
});
