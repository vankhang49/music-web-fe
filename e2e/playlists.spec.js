// Playlist: tạo, thêm bài bằng menu chuột phải, mở, bỏ bài, xóa. BE giả giữ dữ liệu trong bộ nhớ.
const { test, expect } = require("./fixtures");

const SONGS = [1, 2, 3].map((i) => ({
  songId: i, title: `Bài list ${i}.`, artists: [{ artistId: 7, artistName: "Nghệ sĩ thử" }], coverImageUrl: "", duration: 180,
  ...(i === 3 ? { source: "YOUTUBE", externalId: "dQw4w9WgXcQ" } : { source: "JAMENDO", externalId: String(i), songUrl: "/x.mp3" }),
}));

// eslint-disable-next-line no-empty-pattern
test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/songs/top-100-songs") ? SONGS : undefined)) });

test.beforeEach(async ({ page }) => {
  let lists = [];
  let nextId = 30;
  const json = (route, body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  const dto = (p) => ({ playlistId: p.id, playlistName: p.name, appUser: { userId: 1, fullName: "E2E Tester" }, songOfPlaylist: p.songs.length ? p.songs.map((id) => SONGS[id - 1]) : null });
  const guard = (fn) => (route) => (route.request().method() === "OPTIONS" ? route.fulfill({ status: 204 }) : fn(route));
  await page.route(/\/api\/public\/playlists$/, guard((route) => {
    const body = route.request().postDataJSON();
    lists.unshift({ id: (nextId += 1), name: body.playlistName, songs: (body.playListSongs || []).map((s) => s.song.songId) });
    return json(route, { playlistId: nextId });
  }));
  await page.route(/\/api\/public\/playlists\/\d+$/, guard((route) => {
    const found = lists.find((p) => p.id === Number(route.request().url().split("/").pop()));
    return found ? json(route, dto(found)) : json(route, {}, 404);
  }));
  await page.route(/\/api\/auth\/playlists\/mine$/, guard((route) => json(route, lists.map(dto))));
  await page.route(/\/api\/auth\/playlists\/\d+\/songs\/\d+$/, guard((route) => {
    const [, id, song] = route.request().url().match(/playlists\/(\d+)\/songs\/(\d+)/).map(Number);
    const list = lists.find((p) => p.id === id);
    const had = list.songs.includes(song);
    list.songs = list.songs.filter((s) => s !== song);
    if (route.request().method() === "POST") list.songs.push(song);
    return json(route, { added: !had });
  }));
  await page.route(/\/api\/auth\/playlists\/remove\/\d+$/, guard((route) => {
    lists = lists.filter((p) => p.id !== Number(route.request().url().split("/").pop()));
    return route.fulfill({ status: 204 });
  }));
});

const addToPlaylist = async (page, n) => {
  await page.getByRole("button", { name: `Bài list ${n}. - Nghệ sĩ thử` }).getByText(`Bài list ${n}.`).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Thêm vào playlist" }).click();
  return page.getByRole("dialog", { name: "Thêm vào playlist" });
};

test("tạo playlist, thêm bài, mở nghe, bỏ bài rồi xóa", async ({ page, pageErrors }, testInfo) => {
  await page.goto("/playlists");
  await page.getByRole("button", { name: "Tạo playlist" }).click();
  await page.getByLabel("Tên playlist").fill("  Nhạc tối  ");
  await page.getByRole("button", { name: "Tạo mới" }).click();
  await expect(page).toHaveURL(/\/playlists\/31$/);
  await expect(page.getByRole("heading", { level: 1, name: "Nhạc tối" })).toBeVisible();
  await expect(page.getByText("Playlist chưa có bài nào.")).toBeVisible();

  await page.goto("/top-100-songs");
  let dialog = await addToPlaylist(page, 1);
  await dialog.getByRole("button", { name: /Nhạc tối/ }).click();
  await expect(page.getByText("Đã thêm vào Nhạc tối")).toBeVisible();
  await expect(dialog).toHaveCount(0);
  dialog = await addToPlaylist(page, 2);
  await dialog.getByRole("button", { name: /Nhạc tối/ }).click();
  await expect(dialog).toHaveCount(0);
  // Bài đã có: không bấm thêm lần nữa được; tạo playlist mới chứa luôn bài.
  dialog = await addToPlaylist(page, 1);
  await expect(dialog.getByRole("button", { name: /Nhạc tối.*Đã có bài này/ })).toBeDisabled();
  await page.screenshot({ path: testInfo.outputPath("chon-playlist.png") });
  await dialog.getByLabel("Tên playlist mới").fill("Nhạc sáng");
  await dialog.getByRole("button", { name: "Tạo" }).click();
  await expect(dialog).toHaveCount(0);

  await page.goto("/playlists");
  await expect(page.getByText("2 bài hát")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("cua-toi.png") });
  await page.getByRole("link", { name: /Nhạc tối/ }).click();
  await page.getByRole("button", { name: "Phát playlist" }).click();
  await expect(page.locator("[data-player-slot]").getByText("Bài list 1.")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("playlist.png") });
  await page.getByRole("button", { name: "Bỏ khỏi playlist" }).last().click();
  await expect(page.getByText("Playlist · 1 bài hát · E2E Tester")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Playlist · 1 bài hát · E2E Tester")).toBeVisible();

  await page.getByRole("button", { name: "Xóa playlist" }).click();
  await page.getByRole("dialog", { name: "Xóa playlist?" }).getByRole("button", { name: "Xóa" }).click();
  await expect(page).toHaveURL(/\/playlists$/);
  await expect(page.getByRole("link", { name: /Nhạc sáng/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Nhạc tối/ })).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});

test("màn Đang phát (bài YouTube): thêm yêu thích và thêm vào playlist, hộp chọn nằm trên video", async ({ page, pageErrors }, testInfo) => {
  await page.route(/youtube\.com|ytimg\.com/, (route) => route.abort());
  await page.goto("/top-100-songs");
  await page.getByRole("button", { name: "Bài list 3. - Nghệ sĩ thử" }).getByText("Bài list 3.").click();
  await page.locator("[data-player-slot]").getByText("Bài list 3.").click();
  const nowPlaying = page.getByRole("dialog", { name: "Đang phát" });
  await nowPlaying.getByRole("button", { name: "Thêm vào yêu thích" }).click();
  await expect(nowPlaying.getByRole("button", { name: "Bỏ khỏi yêu thích" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("dang-phat.png") });
  await nowPlaying.getByRole("button", { name: "Thêm vào playlist" }).click();
  const dialog = page.getByRole("dialog", { name: "Thêm vào playlist" });
  // Khung YouTube ở z 60; lớp nền của hộp chọn phải cao hơn.
  expect(await dialog.evaluate((el) => Number(getComputedStyle(el.parentElement).zIndex))).toBeGreaterThan(60);
  await dialog.getByLabel("Tên playlist mới").fill("Nghe sau");
  await page.screenshot({ path: testInfo.outputPath("dang-phat-chon.png") });
  await dialog.getByRole("button", { name: "Tạo" }).click();
  await expect(page.getByText("Đã thêm vào Nghe sau")).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expect(nowPlaying).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test.describe("không phải chủ", () => {
  test.use({ loggedIn: false });

  test("khách: nhắc đăng nhập khi thêm vào playlist; /playlists sang trang đăng nhập; playlist lạ báo không tìm thấy", async ({ page }) => {
    await page.goto("/top-100-songs");
    const dialog = await addToPlaylist(page, 1);
    await expect(page.getByText("Đăng nhập để tạo và dùng playlist")).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await page.goto("/playlists/999");
    await expect(page.getByText("Không tìm thấy playlist.")).toBeVisible();
    await page.goto("/playlists");
    await expect(page).toHaveURL(/\/login$/);
  });
});
