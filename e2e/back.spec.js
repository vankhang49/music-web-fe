// Nút Back: đóng màn Đang phát mà không rời trang; về danh sách thì đúng chỗ cũ, không gọi lại API.
const { test, expect } = require("./fixtures");

const SONGS = Array.from({ length: 60 }, (_, i) => ({
  songId: i + 1, title: `Bài mới ${i + 1}.`, artists: [{ artistId: 7, artistName: "Nghệ sĩ thử" }], coverImageUrl: "", duration: 180,
  source: "YOUTUBE", externalId: "dQw4w9WgXcQ",
}));
const ALBUMS = Array.from({ length: 60 }, (_, i) => ({
  albumId: i + 1, title: `Album mới ${i + 1}.`, artists: [{ artistId: 7, artistName: "Nghệ sĩ thử" }], songs: [SONGS[i]],
}));

// eslint-disable-next-line no-empty-pattern
test.use({ apiMock: async ({}, use) => use((url) => {
  if (url.includes("/songs/new-songs-release")) return SONGS;
  if (url.includes("/albums/new-albums-release")) return ALBUMS;
  if (/\/albums\/\d+$/.test(url)) return ALBUMS[Number(url.split("/").pop()) - 1];
  return undefined;
}) });

const scrollTop = (page) => page.evaluate(() =>
  (document.querySelector('[data-shell="desktop"] main') || document.scrollingElement).scrollTop);
const countCalls = (page) => {
  const calls = { n: 0 };
  page.on("request", (r) => { if (r.method() === "GET" && /new-(songs|albums)-release/.test(r.url())) calls.n += 1; });
  return calls;
};
const nowPlayingOf = (page) => page.getByRole("dialog", { name: "Đang phát" });
const openNowPlaying = async (page) => {
  await page.locator("[data-player-slot]").getByRole("button", { name: "Mở trình phát" }).click();
  await expect(nowPlayingOf(page)).toBeVisible();
};

test("nghe bài, mở Đang phát rồi Back / Thu nhỏ: vẫn ở danh sách, đúng chỗ, không gọi lại API", async ({ page, pageErrors }) => {
  const calls = countCalls(page);
  await page.goto("/library");
  await page.goto("/new-release/songs");
  await page.getByText("Bài mới 40.", { exact: true }).click();
  const before = await scrollTop(page);
  expect(before).toBeGreaterThan(300);
  for (const close of [() => page.goBack(), () => nowPlayingOf(page).getByRole("button", { name: "Thu nhỏ" }).dblclick({ delay: 0 }).catch(() => {}), () => page.keyboard.press("Escape")]) {
    await openNowPlaying(page);
    await close();
    await expect(nowPlayingOf(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/new-release\/songs$/);
    expect(Math.abs((await scrollTop(page)) - before)).toBeLessThanOrEqual(2);
  }
  expect(calls.n).toBe(1);

  // Sang trang nghệ sĩ từ Đang phát: màn này tự đóng, trang mới ở đầu.
  await openNowPlaying(page);
  await nowPlayingOf(page).getByRole("tab", { name: "Nghệ sĩ" }).click();
  await nowPlayingOf(page).getByRole("tabpanel").getByRole("link", { name: "Nghệ sĩ thử" }).click();
  await expect(page).toHaveURL(/\/artists\//);
  await expect(nowPlayingOf(page)).toHaveCount(0);
  expect(await scrollTop(page)).toBe(0);
  expect(pageErrors).toEqual([]);
});

test("mở album rồi Back: danh sách album đúng chỗ và đúng quốc gia, không gọi lại API", async ({ page, pageErrors }) => {
  await page.goto("/new-release/albums");
  await page.getByRole("group", { name: "Quốc gia" }).getByRole("button", { name: "Âu Mỹ" }).click();
  await expect(page).toHaveURL(/national=/);
  await expect(page.getByText("Album mới 50.")).toBeAttached();
  const calls = countCalls(page);
  const link = page.getByRole("link", { name: /Album mới 50\./ });
  await link.scrollIntoViewIfNeeded();
  await page.waitForTimeout(100); // sự kiện scroll tới sau một khung hình
  const before = await scrollTop(page);
  expect(before).toBeGreaterThan(300);
  await link.getByText("Album mới 50.").click();
  await expect(page).toHaveURL(/\/albums\/50$/);
  await expect(page.getByRole("heading", { level: 1, name: "Album mới 50." })).toBeVisible();
  expect(await scrollTop(page)).toBe(0);
  await page.goBack();
  await expect(page.getByRole("button", { name: "Âu Mỹ" })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => Math.abs((await scrollTop(page)) - before)).toBeLessThanOrEqual(2);
  expect(calls.n).toBe(0);
  expect(pageErrors).toEqual([]);
});

test("tải lại trang khi đang mở Đang phát: chọn bài khác thì màn này không tự bật lên", async ({ page }) => {
  await page.goto("/new-release/songs");
  await page.getByText("Bài mới 1.", { exact: true }).click();
  await openNowPlaying(page);
  await page.reload();
  await page.getByText("Bài mới 2.", { exact: true }).click();
  await expect(page.locator("[data-player-slot]").getByText("Bài mới 2.")).toBeVisible();
  await expect(nowPlayingOf(page)).toHaveCount(0);
});
