// Trang nghệ sĩ: mục "Thêm từ kho nhạc"; người đã đăng nhập bấm một dòng thì bài được thêm, phát và chuyển lên bài nổi bật.
const { test, expect } = require("./fixtures");

const NAME = "Nghệ sĩ kho";
const TRACK = {
  itunesTrackId: 111, title: "Bài kho thử", artistName: NAME, albumTitle: "Đĩa thử",
  albumType: "ALBUM", artworkUrl: "", releaseYear: 2020, durationSec: 180, genreName: "V-Pop",
};
const SONG = {
  songId: 950, title: TRACK.title, artists: [{ artistId: 8, artistName: NAME }], coverImageUrl: "",
  duration: 180, lyrics: "", songListens: [], source: "YOUTUBE", externalId: "AAAAAAAAAAA", songUrl: null,
};

test.use({
  apiMock: async ({}, use) => { // eslint-disable-line no-empty-pattern
    let added = false;
    await use((url, req) => {
      const u = new URL(url);
      if (u.pathname.endsWith("/api/public/search/catalog/artist")) return u.searchParams.get("name") === NAME ? [TRACK] : [];
      if (u.pathname.includes("/api/public/artists/name/")) {
        return { artistId: 8, artistName: NAME, avatar: "", songs: added ? [SONG] : [], albums: [] };
      }
      if (u.pathname.endsWith("/api/auth/catalog/tracks/111") && req.method() === "POST") {
        added = true;
        return SONG;
      }
      return undefined;
    });
  },
});

test("thấy mục kho; bấm thì thanh phát hiện tên bài", async ({ page, pageErrors }) => {
  await page.goto(`/artists/${encodeURIComponent(NAME)}`);
  await expect(page.getByRole("heading", { name: "Thêm từ kho nhạc" })).toBeVisible();
  await page.getByRole("button", { name: new RegExp(TRACK.title) }).click();
  await expect(page.locator("[data-player-slot]").getByText(TRACK.title).first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__fakeYT?.calls ?? []))
    .toEqual(expect.arrayContaining([["cueVideoById", SONG.externalId], ["playVideo"]]));
  await expect(page.getByRole("heading", { name: "Bài hát nổi bật" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Thêm từ kho nhạc" })).toBeHidden();
  expect(pageErrors).toEqual([]);
});
