// Trang quản trị bài hát: thêm bài bằng link YouTube, cột và bộ lọc nguồn.
// Mọi API đều được giả lập bằng page.route, không ra mạng thật.
const { test, expect, FAKE_USER, mockProfile } = require("./fixtures");

const PREVIEW = {
  videoId: "AAAAAAAAAAA",
  title: "Bài thử YouTube",
  durationSec: 213,
  thumbnailUrl: "/logo192.png",
  channelId: "UC-thu",
  channelTitle: "Kênh thử",
  channelAvatarUrl: null,
  alreadyImportedSongId: null,
};

const song = (songId, title, source) => ({
  songId, title, source, externalId: source ? "AAAAAAAAAAA" : null, songUrl: null, duration: 213,
  coverImageUrl: "/logo192.png", lyrics: "", genres: [], artists: [], album: null,
});
const SONGS = [song(901, "Video thử", "YOUTUBE"), song(902, "Nhạc Jamendo thử", "JAMENDO"), song(903, "Bài cũ thử", null)];

async function mockApi(page, baseURL, { preview = { status: 200, body: PREVIEW }, create = { status: 200, body: {} } } = {}) {
  const cors = {
    "access-control-allow-origin": new URL(baseURL).origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "authorization, content-type, userid",
    "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
  };
  const calls = { previews: [], creates: [], updates: [], deletes: [] };
  await page.route(/\/api\/(auth|public)\//, (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const reply = (status, body) =>
      route.fulfill({ status, headers: cors, contentType: "application/json", body: JSON.stringify(body) });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (url.pathname.endsWith("/api/auth/import/youtube/preview")) {
      calls.previews.push(req.postDataJSON());
      return reply(preview.status, preview.body);
    }
    if (url.pathname.endsWith("/api/auth/songs") && req.method() === "POST") {
      calls.creates.push({ url, body: req.postDataJSON() });
      // `delay` giả lập BE chậm vì phải gọi YouTube.
      return new Promise((done) => setTimeout(done, create.delay || 0)).then(() => reply(create.status, create.body));
    }
    if (url.pathname.endsWith("/api/auth/songs")) return reply(200, { content: SONGS, totalPages: 1 });
    if (req.method() === "DELETE") {
      calls.deletes.push(url.pathname);
      return route.fulfill({ status: 204, headers: cors });
    }
    if (req.method() === "PUT") {
      calls.updates.push(req.postDataJSON());
      return reply(200, {});
    }
    const found = SONGS.find((s) => url.pathname.endsWith(`/api/public/songs/${s.songId}`));
    return reply(200, found || []);
  });
  // Route trên bắt cả /api/auth/get-profile: đặt lại phiên admin (route đăng ký sau được ưu tiên).
  await mockProfile(page, FAKE_USER);
  return calls;
}

const previewLink = async (page, link = "https://youtu.be/AAAAAAAAAAA") => {
  await page.getByLabel("Link YouTube").fill(link);
  await page.getByRole("button", { name: "Xem trước" }).click();
};
const save = (page) => page.getByRole("button", { name: "Lưu" }).click();

test.describe("bài hát (quản trị)", () => {
  test.skip(({ isMobile }) => isMobile, "Dashboard chỉ kiểm tra trên desktop");

  test("xem trước link YouTube rồi lưu kèm nguồn và kênh làm nghệ sĩ", async ({ page, baseURL, pageErrors }) => {
    const calls = await mockApi(page, baseURL);
    await page.goto("/dashboard/song-create");
    await previewLink(page);

    const card = page.getByTestId("youtube-preview");
    await expect(card.getByText("Bài thử YouTube")).toBeVisible();
    await expect(card.getByText("3:33")).toBeVisible();
    await expect(card.getByText("Kênh thử")).toBeVisible();
    await expect(card.locator("img")).toHaveAttribute("src", PREVIEW.thumbnailUrl);
    expect(calls.previews).toEqual([{ url: "https://youtu.be/AAAAAAAAAAA" }]);

    const title = page.getByLabel("Tên bài hát");
    await expect(title).toHaveValue("Bài thử YouTube");
    await title.fill("Tên đã sửa");
    await page.getByLabel("Dùng kênh làm nghệ sĩ").check();
    await save(page);

    await expect.poll(() => calls.creates.length).toBe(1);
    const { url, body } = calls.creates[0];
    expect(url.searchParams.get("channelAsArtist")).toBe("true");
    expect(body).toMatchObject({ source: "YOUTUBE", externalId: "AAAAAAAAAAA", title: "Tên đã sửa" });
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });

  test("không tick thì channelAsArtist=false; đổi link thì bỏ bản xem trước cũ", async ({ page, baseURL }) => {
    const calls = await mockApi(page, baseURL);
    await page.goto("/dashboard/song-create");
    await previewLink(page);
    await expect(page.getByTestId("youtube-preview")).toBeVisible();
    await save(page);
    await expect.poll(() => calls.creates.length).toBe(1);
    expect(calls.creates[0].url.searchParams.get("channelAsArtist")).toBe("false");

    await page.getByLabel("Link YouTube").fill("https://youtu.be/BBBBBBBBBBB");
    await expect(page.getByTestId("youtube-preview")).toHaveCount(0);
  });

  for (const [status, message] of [
    [422, "Video bị chặn ở Việt Nam"],
    [503, "Chưa cấu hình YouTube API"],
    [502, "Không gọi được YouTube/Jamendo, thử lại sau"],
  ]) {
    test(`xem trước lỗi ${status} hiện đúng thông báo`, async ({ page, baseURL }) => {
      await mockApi(page, baseURL, { preview: { status, body: { message } } });
      await page.goto("/dashboard/song-create");
      await previewLink(page);
      await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
      await expect(page.getByTestId("youtube-preview")).toHaveCount(0);
    });
  }

  test("lưu trùng (409) hiện thông báo của máy chủ", async ({ page, baseURL }) => {
    await mockApi(page, baseURL, { create: { status: 409, body: { message: "Bài này đã có trong hệ thống" } } });
    await page.goto("/dashboard/song-create");
    await previewLink(page);
    await save(page);
    await expect(page.getByRole("alert").filter({ hasText: "Bài này đã có trong hệ thống" })).toBeVisible();
  });

  test("bấm đúp Lưu khi máy chủ chậm chỉ gửi một lần", async ({ page, baseURL }) => {
    const calls = await mockApi(page, baseURL, { create: { status: 200, body: {}, delay: 1500 } });
    await page.goto("/dashboard/song-create");
    await previewLink(page);
    await expect(page.getByTestId("youtube-preview")).toBeVisible();
    const button = page.getByRole("button", { name: "Lưu" });
    await button.dblclick();
    await expect(page.getByText("Thêm mới bài hát thành công!").first()).toBeVisible();
    expect(calls.creates.length).toBe(1);
    // Xong request thì lưu lại được.
    await expect(button).toBeEnabled();
  });

  test("video đã nhập: báo 'Bài này đã có' kèm link sửa", async ({ page, baseURL }) => {
    await mockApi(page, baseURL, { preview: { status: 200, body: { ...PREVIEW, alreadyImportedSongId: 901 } } });
    await page.goto("/dashboard/song-create");
    await previewLink(page);
    await expect(page.getByText("Bài này đã có")).toBeVisible();
    await page.getByRole("link", { name: "Sửa bài này" }).click();
    await expect(page).toHaveURL(/\/dashboard\/song-update\/901$/);
    await expect(page.getByLabel("Tên bài hát")).toHaveValue("Video thử");
    await expect(page.getByText("Bài này đã có")).toHaveCount(0);
  });

  test("sửa bài YouTube: nguồn chỉ đọc, không có ô link hay tải ảnh", async ({ page, baseURL }) => {
    const calls = await mockApi(page, baseURL);
    await page.goto("/dashboard/song-update/901");
    await expect(page.getByLabel("Tên bài hát")).toHaveValue("Video thử");
    await expect(page.getByTestId("song-source")).toHaveText("Nguồn: YouTube");
    await expect(page.getByLabel("Link YouTube")).toHaveCount(0);
    await expect(page.getByRole("tablist")).toHaveCount(0);
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
    await expect(page.getByText("3:33")).toBeVisible();
    await save(page);
    await expect.poll(() => calls.updates.length).toBe(1);
    expect(calls.updates[0]).toMatchObject({ songId: 901, title: "Video thử" });
    expect(calls.creates).toEqual([]);
  });

  test("tab Jamendo chỉ có lời dẫn và link tới trang nhập", async ({ page, baseURL }) => {
    await mockApi(page, baseURL);
    await page.goto("/dashboard/song-create");
    await page.getByRole("tab", { name: "Jamendo" }).click();
    await expect(page.getByRole("tabpanel")).toHaveText("Bài Jamendo được thêm ở trang Nhập từ Jamendo");
    await expect(page.getByRole("tabpanel").getByRole("link", { name: "Nhập từ Jamendo" })).toHaveAttribute("href", "/dashboard/import-jamendo");
    await expect(page.getByLabel("Link YouTube")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Lưu" })).toHaveCount(0);
  });

  test("danh sách bài hát có cột Nguồn và lọc theo nguồn", async ({ page, baseURL }) => {
    await mockApi(page, baseURL);
    await page.goto("/dashboard/songs");
    await expect(page.getByRole("columnheader", { name: "Nguồn" })).toBeVisible();
    const row = (name) => page.getByRole("row").filter({ hasText: name });
    await expect(row("Video thử").getByRole("cell", { name: "YouTube", exact: true })).toBeVisible();
    await expect(row("Nhạc Jamendo thử").getByRole("cell", { name: "Jamendo", exact: true })).toBeVisible();
    await expect(row("Bài cũ thử").getByRole("cell", { name: "—", exact: true }).first()).toBeVisible();

    const filter = page.getByLabel("Lọc theo nguồn");
    await filter.selectOption({ label: "YouTube" });
    await expect(row("Video thử")).toBeVisible();
    await expect(row("Nhạc Jamendo thử")).toHaveCount(0);
    await expect(row("Bài cũ thử")).toHaveCount(0);
    await filter.selectOption({ label: "Jamendo" });
    await expect(row("Nhạc Jamendo thử")).toBeVisible();
    await expect(row("Video thử")).toHaveCount(0);
    await filter.selectOption({ label: "Tất cả nguồn" });
    await expect(page.locator("tbody tr")).toHaveCount(3);
  });
  test("xoá bài: hỏi xác nhận rồi mới gọi DELETE", async ({ page, baseURL, pageErrors }) => {
    const calls = await mockApi(page, baseURL);
    await page.goto("/dashboard/songs");
    await page.getByRole("button", { name: "Xoá Video thử" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Xoá bài này? Lượt nghe, yêu thích và bình luận của bài cũng bị xoá.");
    expect(calls.deletes).toEqual([]);
    await dialog.getByRole("button", { name: "Xoá", exact: true }).click();
    await expect(page.getByText("Đã xoá bài")).toBeVisible();
    await expect(dialog).toHaveCount(0);
    expect(calls.deletes).toEqual(["/api/auth/songs/901"]);
    expect(pageErrors).toEqual([]);
  });

  test("thêm bài từ kho nhạc ngay ở danh sách bài hát", async ({ page, baseURL, pageErrors }) => {
    const calls = await mockApi(page, baseURL);
    const cors = {
      "access-control-allow-origin": new URL(baseURL).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "authorization, content-type, userid",
    };
    const adds = [];
    await page.route(/\/api\/(public\/search\/catalog|auth\/catalog\/tracks\/)/, (route) => {
      const req = route.request();
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      if (req.method() === "POST") adds.push(new URL(req.url()).pathname);
      const body = req.method() === "POST" ? song(950, "Bài kho thử", "YOUTUBE")
        : [{ itunesTrackId: 111, title: "Bài kho thử", artistName: "Nghệ sĩ kho", artworkUrl: "", releaseYear: 2020 }];
      return route.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify(body) });
    });
    await page.goto("/dashboard/songs");
    await page.getByRole("searchbox", { name: "Tìm kiếm bài hát" }).fill("bài kho");
    await page.getByRole("button", { name: "Thêm vào hệ thống" }).click();
    await expect(page.getByRole("button", { name: "Đã thêm" })).toBeDisabled();
    expect(adds).toEqual(["/api/auth/catalog/tracks/111"]);
    expect(calls.creates).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("trang Bài đã chặn: mở từ menu, bỏ chặn sau khi xác nhận", async ({ page, baseURL, pageErrors }) => {
    const calls = await mockApi(page, baseURL);
    const cors = {
      "access-control-allow-origin": new URL(baseURL).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "authorization, content-type, userid",
      "access-control-allow-methods": "GET, DELETE, OPTIONS",
    };
    await page.route(/\/api\/auth\/catalog\/blocked$/, (route) =>
      route.request().method() === "OPTIONS"
        ? route.fulfill({ status: 204, headers: cors })
        : route.fulfill({
          status: 200, headers: cors, contentType: "application/json",
          body: JSON.stringify([{ itunesTrackId: 123, title: "Bài chặn thử", artistName: "Nghệ sĩ kho", blockedAt: "2026-12-28T10:15:30" }]),
        }));
    await page.goto("/dashboard/songs");
    await page.getByRole("navigation", { name: "Quản trị" }).getByRole("link", { name: "Bài đã chặn" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Bài đã chặn" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "28/12/2026" })).toBeVisible();
    await page.getByRole("button", { name: "Bỏ chặn Bài chặn thử" }).click();
    expect(calls.deletes).toEqual([]);
    await page.getByRole("dialog").getByRole("button", { name: "Bỏ chặn" }).click();
    await expect(page.getByText("Chưa có bài nào bị chặn")).toBeVisible();
    expect(calls.deletes).toEqual(["/api/auth/catalog/blocked/123"]);
    expect(pageErrors).toEqual([]);
  });
});
