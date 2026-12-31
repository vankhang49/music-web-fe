// Tìm trong kho nhạc (iTunes): khách thấy mục kho nhạc; người đã đăng nhập bấm một dòng thì bài được thêm và phát.
const { test, expect } = require("./fixtures");

const TRACK = {
  itunesTrackId: 111, title: "Bài kho thử", artistName: "Nghệ sĩ kho", albumTitle: "Đĩa thử",
  albumType: "ALBUM", artworkUrl: "", releaseYear: 2020, durationSec: 180, genreName: "V-Pop",
};
const SONG = {
  songId: 950, title: TRACK.title, artists: [{ artistId: 8, artistName: TRACK.artistName }], coverImageUrl: "",
  duration: 180, lyrics: "", songListens: 0, source: "YOUTUBE", externalId: "AAAAAAAAAAA", songUrl: null,
};

test.use({
  apiMock: async ({}, use) => // eslint-disable-line no-empty-pattern
    use((url, req) => {
      if (url.includes("/api/public/search/catalog")) return [TRACK];
      if (url.endsWith("/api/auth/catalog/tracks/111") && req.method() === "POST") return SONG;
      return undefined;
    }),
});

async function searchCatalog(page) {
  await page.goto("/");
  await page.getByRole("banner").getByLabel("Tìm kiếm").first().click();
  const dialog = page.getByRole("dialog", { name: "Tìm kiếm" });
  await dialog.getByRole("searchbox", { name: "Tìm kiếm" }).fill("bài kho");
  await expect(dialog.getByText("Thêm từ kho nhạc")).toBeVisible();
  return dialog;
}

test.describe("khách", () => {
  test.use({ loggedIn: false });

  test("thấy mục kho nhạc, bấm thì được mời đăng nhập", async ({ page, pageErrors }) => {
    const dialog = await searchCatalog(page);
    await expect(dialog.getByText("Đĩa thử · 2020")).toBeVisible();
    await dialog.getByRole("button", { name: new RegExp(TRACK.title) }).click();
    await expect(page.getByText("Đăng nhập để nghe bài này")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
    expect(pageErrors).toEqual([]);
  });
});

test("đã đăng nhập: bấm thì thanh phát nhạc hiện tên bài", async ({ page, pageErrors }) => {
  const dialog = await searchCatalog(page);
  await dialog.getByRole("button", { name: new RegExp(TRACK.title) }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("[data-player-slot]").getByText(TRACK.title).first()).toBeVisible();
  // Phát thật sự: trình phát YouTube (bản giả) nạp đúng video (lượt đầu là cue) và được lệnh phát.
  await expect.poll(() => page.evaluate(() => window.__fakeYT?.calls ?? []))
    .toEqual(expect.arrayContaining([["cueVideoById", SONG.externalId], ["playVideo"]]));
  await expect(page.locator("[data-fake-yt]")).toHaveAttribute("data-state", "1");
  expect(pageErrors).toEqual([]);
});

test.describe("kéo ảnh bìa", () => {
  const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  test.use({
    apiMock: async ({}, use) => // eslint-disable-line no-empty-pattern
      use((url) => (url.includes("/api/public/search/catalog") ? [{ ...TRACK, artworkUrl: "/bia-thu.png" }] : undefined)),
  });

  test("thả ảnh bìa vào ô tìm kiếm thì từ khoá giữ nguyên", async ({ page, isMobile }) => {
    test.skip(isMobile, "kéo thả bằng chuột");
    await page.route("**/bia-thu.png", (route) => route.fulfill({ status: 200, contentType: "image/png", body: PNG }));
    const dialog = await searchCatalog(page);
    const box = dialog.getByRole("searchbox", { name: "Tìm kiếm" });
    // Playwright không giả lập bước trình duyệt dán địa chỉ vào ô, nên kiểm tra việc dán đã bị chặn.
    await page.evaluate(() => window.addEventListener("drop", (e) => { window.__dropBlocked = e.defaultPrevented; }));
    await dialog.locator('img[src="/bia-thu.png"]').dragTo(box);
    expect(await page.evaluate(() => window.__dropBlocked)).toBe(true);
    await expect(box).toHaveValue("bài kho");
  });
});
