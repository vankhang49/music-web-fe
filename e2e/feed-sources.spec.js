// Trang quản trị "Nguồn tự động": xem bảng và thêm nguồn. Mọi API được giả lập, không ra mạng thật.
const { test, expect, FAKE_USER, mockProfile } = require("./fixtures");

const SOURCE = {
  feedSourceId: 1, type: "PLAYLIST", youtubeId: "PLthu", title: "Danh sách thử", genreId: 1, genreName: "Thể loại thử",
  enabled: true, lastSyncAt: "2026-12-26T03:00:00", lastAddedCount: 12, lastError: null,
  url: "https://www.youtube.com/playlist?list=PLthu",
};
const ADDED = {
  ...SOURCE, feedSourceId: 2, type: "CHANNEL", youtubeId: "UCthu", title: "Kênh thử", lastSyncAt: null,
  lastAddedCount: 0, url: "https://www.youtube.com/channel/UCthu",
};
const GENRES = [{ genreId: 1, genreName: "Thể loại thử" }];

async function mockApi(page, baseURL) {
  const cors = {
    "access-control-allow-origin": new URL(baseURL).origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "authorization, content-type, userid",
    "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
  };
  const calls = { creates: [] };
  const sources = [SOURCE];
  await page.route(/\/api\/(auth|public)\//, (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const reply = (status, body) =>
      route.fulfill({ status, headers: cors, contentType: "application/json", body: JSON.stringify(body) });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (url.pathname.endsWith("/api/auth/feed-sources/sync/status")) {
      return reply(200, { running: false, lastRunAt: null, lastRunAdded: 0, notice: null });
    }
    if (url.pathname.endsWith("/api/auth/feed-sources")) {
      if (req.method() !== "POST") return reply(200, sources);
      calls.creates.push(req.postDataJSON());
      sources.push(ADDED);
      return reply(200, ADDED);
    }
    if (url.pathname.endsWith("/api/public/genres")) return reply(200, GENRES);
    return reply(200, []);
  });
  // Route trên bắt cả /api/auth/get-profile: đặt lại phiên admin (route đăng ký sau được ưu tiên).
  await mockProfile(page, FAKE_USER);
  return calls;
}

test.describe("nguồn tự động (quản trị)", () => {
  test.skip(({ isMobile }) => isMobile, "Dashboard chỉ kiểm tra trên desktop");

  test("mở từ menu, thấy bảng và thêm được nguồn", async ({ page, baseURL, pageErrors }) => {
    const calls = await mockApi(page, baseURL);
    await page.goto("/dashboard");
    await page.getByRole("navigation", { name: "Quản trị" }).getByRole("link", { name: "Nguồn tự động" }).click();
    await expect(page).toHaveURL(/\/dashboard\/feed-sources$/);
    await expect(page.getByRole("heading", { level: 1, name: "Nguồn tự động" })).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.getByRole("link", { name: SOURCE.title })).toHaveAttribute("href", SOURCE.url);

    await page.getByRole("button", { name: "+ Thêm nguồn" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Link kênh hoặc playlist").fill("https://www.youtube.com/@thu");
    await dialog.getByLabel("Thể loại").selectOption("1");
    await dialog.getByRole("button", { name: "Thêm", exact: true }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.locator("tbody tr")).toHaveCount(2);
    expect(calls.creates).toEqual([{ url: "https://www.youtube.com/@thu", genreId: 1 }]);
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });
});
