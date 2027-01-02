// Nút tim: thêm/bỏ yêu thích ngay trên hàng bài hát, thẻ album và trang album; BE giả có nhớ trạng thái.
const { test, expect } = require("./fixtures");

const SONG = { songId: 1, title: "Bài có tim", artists: [{ artistId: 7, artistName: "Nghệ sĩ thử" }], coverImageUrl: "", duration: 180, source: "JAMENDO", externalId: "1", songUrl: "/x.mp3" };
const ALBUM = { albumId: 4, title: "Album có tim", artists: SONG.artists, coverImageUrl: "", songs: [SONG] };
const page0 = (content) => ({ content, totalPages: 1, totalElements: content.length, number: 0, size: 100 });

test.beforeEach(async ({ page }) => {
  const liked = { song: false, album: false };
  const json = (route, body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  await page.route(/\/api\/auth\/favorites\/(song|album)$/, (route) => {
    const kind = route.request().url().split("/").pop();
    if (route.request().method() !== "OPTIONS") liked[kind] = route.request().method() === "POST";
    return json(route, 200);
  });
  await page.route(/\/api\/auth\/songs\/favorites/, (route) => json(route, page0(liked.song ? [SONG] : [])));
  await page.route(/\/api\/auth\/albums\/favorites/, (route) => json(route, page0(liked.album ? [ALBUM] : [])));
  await page.route(/\/api\/public\/albums\/suggestedAlbums/, (route) => json(route, page0([ALBUM])));
  await page.route(/\/api\/public\/albums\/4$/, (route) => json(route, ALBUM));
});

test("thích album từ trang chủ: sáng ở trang album, có trong Yêu thích, bỏ thích thì biến mất", async ({ page, pageErrors }, testInfo) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Thêm vào yêu thích" }).first().click();
  await expect(page.getByText("Đã thêm vào yêu thích")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("home.png") });
  await page.getByRole("link", { name: "Album có tim" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Album có tim" })).toBeVisible();
  const heart = page.getByRole("button", { name: "Bỏ khỏi yêu thích" });
  await expect(heart).toHaveCount(1);
  // Tim của bài hát trên cùng trang là trạng thái riêng.
  await page.getByRole("button", { name: "Thêm vào yêu thích" }).first().click();
  await expect(heart).toHaveCount(2);
  await page.screenshot({ path: testInfo.outputPath("album.png") });

  await page.goto("/favorites");
  await expect(page.getByText("Bài có tim").first()).toBeVisible();
  await page.getByRole("tab", { name: "Album" }).click();
  await expect(page.getByText("Album có tim")).toBeVisible();
  await page.getByRole("button", { name: "Bỏ khỏi yêu thích" }).click();
  await expect(page.getByRole("link", { name: "Album có tim" })).toHaveCount(0);
  await page.reload();
  await page.getByRole("tab", { name: "Album" }).click();
  await expect(page.getByRole("link", { name: "Album có tim" })).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});
