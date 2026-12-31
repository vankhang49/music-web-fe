// Trang quản trị "Nhập từ Jamendo": tìm, nghe thử, chọn và nhập nhiều bài.
// Mọi API và file nghe thử đều được giả lập bằng page.route, không ra mạng thật.
const { test, expect, FAKE_USER, mockProfile } = require("./fixtures");

const track = (n, extra) => ({
  jamendoId: `j${n}`, title: `Bản thử ${n}`, artistName: `Nghệ sĩ ${n}`, artistId: `a${n}`,
  albumName: `Album ${n}`, albumId: `al${n}`, durationSec: 184 + n, imageUrl: "/logo192.png",
  audioUrl: `/preview-${n}.wav`, licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
  alreadyImported: false, ...extra,
});
const TRACKS = [track(1), track(2, { alreadyImported: true })];
const GENRES = [{ genreId: 1, genreName: "Thể loại thử" }, { genreId: 2, genreName: "Thể loại khác" }];
// Bài đang nằm trong hàng đợi của bộ phát chung.
const QUEUED = {
  songId: 903, title: "Bài đang phát", source: "JAMENDO", externalId: "9", songUrl: "/queued.wav",
  artists: [{ artistId: 7, artistName: "Nghệ sĩ chung" }], coverImageUrl: "", duration: 30, lyrics: "", songListens: 1,
};

function silentWav(seconds) {
  const n = 8000 * seconds;
  const b = Buffer.alloc(44 + n, 0x80);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34);
  b.write("data", 36); b.writeUInt32LE(n, 40);
  return b;
}

async function mockApi(page, baseURL, {
  search = () => ({ status: 200, body: TRACKS }),
  imported = { status: 200, body: { created: 1, skipped: 0, failed: [] } },
  delay = 0,
} = {}) {
  const cors = {
    "access-control-allow-origin": new URL(baseURL).origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "authorization, content-type, userid",
    "access-control-allow-methods": "GET, POST, OPTIONS",
  };
  const calls = { searches: [], imports: [] };
  const wav = silentWav(30);
  await page.route(/\/(preview-\d+|queued)\.wav$/, (route) => route.fulfill({ status: 200, contentType: "audio/wav", body: wav }));
  await page.route(/\/api\/(auth|public)\//, (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const reply = (status, body) =>
      route.fulfill({ status, headers: cors, contentType: "application/json", body: JSON.stringify(body) });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (url.pathname.endsWith("/api/auth/import/jamendo/search")) {
      const query = { q: url.searchParams.get("q"), page: Number(url.searchParams.get("page")) };
      calls.searches.push(query);
      const { status, body } = search(query);
      return reply(status, body);
    }
    if (url.pathname.endsWith("/api/auth/import/jamendo")) {
      calls.imports.push(req.postDataJSON());
      return new Promise((done) => setTimeout(done, delay)).then(() => reply(imported.status, imported.body));
    }
    if (url.pathname.endsWith("/api/public/genres")) return reply(200, GENRES);
    if (url.pathname.endsWith("/songs/top-100-songs")) return reply(200, [QUEUED]);
    return reply(200, []);
  });
  // Route trên bắt cả /api/auth/get-profile: đặt lại phiên admin (route đăng ký sau được ưu tiên).
  await mockProfile(page, FAKE_USER);
  return calls;
}

const searchFor = async (page, q = "thu") => {
  await page.getByLabel("Tìm trên Jamendo").fill(q);
  await page.getByRole("button", { name: "Tìm", exact: true }).click();
};
const row = (page, name) => page.getByRole("row").filter({ hasText: name });
const importButton = (page) => page.getByRole("button", { name: /^Nhập \(\d+\)$/ });
const audioState = (handle) => handle.evaluate((a) => ({ src: a.getAttribute("src"), paused: a.paused }));
// Đổi trang phía client (không tải lại) để giữ nguyên trạng thái bộ phát chung.
const navigate = (page, path) =>
  page.evaluate((p) => {
    window.history.pushState({}, "", p);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, path);

test.describe("nhập từ Jamendo (quản trị)", () => {
  test.skip(({ isMobile }) => isMobile, "Dashboard chỉ kiểm tra trên desktop");

  test("menu quản trị có 'Nhập từ Jamendo' và điều hướng được", async ({ page, baseURL, pageErrors }) => {
    await mockApi(page, baseURL);
    await page.goto("/dashboard");
    await page.getByRole("navigation", { name: "Quản trị" }).getByRole("link", { name: "Nhập từ Jamendo" }).click();
    await expect(page).toHaveURL(/\/dashboard\/import-jamendo$/);
    await expect(page.getByRole("heading", { level: 1, name: "Nhập từ Jamendo" })).toBeVisible();
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });

  test("tìm bằng Enter: hiện 2 dòng, bài đã có bị khoá checkbox", async ({ page, baseURL }) => {
    const calls = await mockApi(page, baseURL);
    await page.goto("/dashboard/import-jamendo");
    await expect(importButton(page)).toHaveText("Nhập (0)");
    await expect(importButton(page)).toBeDisabled();
    await page.getByLabel("Tìm trên Jamendo").fill("thu");
    await page.getByLabel("Tìm trên Jamendo").press("Enter");

    await expect(page.locator("tbody tr")).toHaveCount(2);
    expect(calls.searches).toEqual([{ q: "thu", page: 0 }]);
    const first = row(page, "Bản thử 1");
    await expect(first.getByRole("cell", { name: "Nghệ sĩ 1", exact: true })).toBeVisible();
    await expect(first.getByRole("cell", { name: "Album 1", exact: true })).toBeVisible();
    await expect(first.getByRole("cell", { name: "3:05", exact: true })).toBeVisible();
    await expect(first.getByRole("link", { name: "Giấy phép" })).toHaveAttribute("href", TRACKS[0].licenseUrl);
    await expect(first.locator("img")).toHaveAttribute("src", "/logo192.png");
    await expect(first.getByRole("checkbox")).toBeEnabled();
    await expect(row(page, "Bản thử 2").getByRole("checkbox")).toBeDisabled();
    await expect(row(page, "Bản thử 2").getByText("Đã có")).toBeVisible();
  });

  test("chọn bài và thể loại rồi nhập: gửi đúng body, bấm đúp chỉ gửi một lần", async ({ page, baseURL }) => {
    const calls = await mockApi(page, baseURL, { delay: 1500 });
    await page.goto("/dashboard/import-jamendo");
    await searchFor(page);
    await page.getByRole("checkbox", { name: "Chọn Bản thử 1" }).check();
    await page.getByRole("checkbox", { name: "Thể loại thử" }).check();
    await expect(importButton(page)).toHaveText("Nhập (1)");
    await importButton(page).dblclick();

    await expect(page.getByRole("status").filter({ hasText: "Đã thêm 1 · Bỏ qua 0 · Lỗi 0" })).toBeVisible();
    expect(calls.imports).toEqual([{ trackIds: ["j1"], genreIds: [1] }]);
    // Bài vừa nhập chuyển sang "Đã có" và bỏ chọn.
    await expect(row(page, "Bản thử 1").getByRole("checkbox")).toBeDisabled();
    await expect(importButton(page)).toHaveText("Nhập (0)");
  });

  test("bài lỗi được liệt kê và vẫn còn chọn để thử lại", async ({ page, baseURL }) => {
    await mockApi(page, baseURL, {
      imported: { status: 200, body: { created: 0, skipped: 0, failed: [{ trackId: "j1", reason: "Không lưu được bài này" }] } },
    });
    await page.goto("/dashboard/import-jamendo");
    await searchFor(page);
    await page.getByRole("checkbox", { name: "Chọn Bản thử 1" }).check();
    await importButton(page).click();
    const status = page.getByRole("status").filter({ hasText: "Đã thêm 0 · Bỏ qua 0 · Lỗi 1" });
    await expect(status.getByRole("listitem")).toHaveText("Bản thử 1: Không lưu được bài này");
    await expect(importButton(page)).toHaveText("Nhập (1)");
    await expect(page.getByRole("checkbox", { name: "Chọn Bản thử 1" })).toBeChecked();
  });

  for (const [status, message] of [
    [503, "Chưa cấu hình Jamendo"],
    [502, "Không gọi được YouTube/Jamendo, thử lại sau"],
  ]) {
    test(`tìm lỗi ${status} hiện thông báo của máy chủ`, async ({ page, baseURL }) => {
      await mockApi(page, baseURL, { search: () => ({ status, body: { message } }) });
      await page.goto("/dashboard/import-jamendo");
      await searchFor(page);
      await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
      await expect(page.locator("tbody tr")).toHaveCount(0);
    });
  }

  test("nhập lỗi thì hiện thông báo và giữ lựa chọn", async ({ page, baseURL }) => {
    const message = "Không gọi được YouTube/Jamendo, thử lại sau";
    await mockApi(page, baseURL, { imported: { status: 502, body: { message } } });
    await page.goto("/dashboard/import-jamendo");
    await searchFor(page);
    await page.getByRole("checkbox", { name: "Chọn Bản thử 1" }).check();
    await importButton(page).click();
    await expect(page.getByRole("alert").filter({ hasText: message })).toBeVisible();
    await expect(importButton(page)).toBeEnabled();
    await expect(importButton(page)).toHaveText("Nhập (1)");
  });

  test("phân trang: đủ 20 bài thì có trang sau, ít hơn 20 là hết; tìm mới bỏ lựa chọn", async ({ page, baseURL }) => {
    const calls = await mockApi(page, baseURL, {
      search: ({ page: p }) => ({
        status: 200,
        body: Array.from({ length: p === 0 ? 20 : 3 }, (_, i) => track(p * 20 + i + 1)),
      }),
    });
    await page.goto("/dashboard/import-jamendo");
    await searchFor(page);
    await expect(page.locator("tbody tr")).toHaveCount(20);
    await page.getByRole("checkbox", { name: "Chọn Bản thử 1", exact: true }).check();
    // Trang đang xem dùng từ khoá đã tìm, không phải chữ đang gõ dở.
    await page.getByLabel("Tìm trên Jamendo").fill("chua bam tim");
    await page.getByRole("button", { name: "Trang sau" }).click();
    await expect(page.locator("tbody tr")).toHaveCount(3);
    expect(calls.searches).toEqual([{ q: "thu", page: 0 }, { q: "thu", page: 1 }]);
    await expect(page.getByRole("button", { name: "Trang sau" })).toBeDisabled();
    await expect(importButton(page)).toHaveText("Nhập (1)");
    await page.getByRole("button", { name: "Trang trước" }).click();
    await expect(page.getByRole("checkbox", { name: "Chọn Bản thử 1", exact: true })).toBeChecked();
    await searchFor(page, "khac");
    await expect(importButton(page)).toHaveText("Nhập (0)");
  });

  test("nghe thử: chỉ một bài kêu, dừng bộ phát chung, không đổi hàng đợi, rời trang thì dừng", async ({ page, baseURL, pageErrors }) => {
    await mockApi(page, baseURL, { search: () => ({ status: 200, body: [track(1), track(2)] }) });
    await page.goto("/top-100-songs");
    await page.getByRole("button", { name: new RegExp(QUEUED.title) }).first().click();
    const shared = page.locator("audio").first();
    await expect.poll(() => shared.evaluate((a) => a.paused)).toBe(false);

    await navigate(page, "/dashboard/import-jamendo");
    await searchFor(page);
    await page.getByRole("button", { name: "Nghe thử Bản thử 1" }).click();
    const audio = await page.getByTestId("preview-audio").elementHandle();
    await expect.poll(() => audioState(audio)).toEqual({ src: "/preview-1.wav", paused: false });

    await page.getByRole("button", { name: "Nghe thử Bản thử 2" }).click();
    await expect.poll(() => audioState(audio)).toEqual({ src: "/preview-2.wav", paused: false });
    await expect(page.getByRole("button", { name: /^Dừng nghe thử/ })).toHaveCount(1);

    await page.getByRole("button", { name: "Dừng nghe thử Bản thử 2" }).click();
    await expect.poll(async () => (await audioState(audio)).paused).toBe(true);
    await page.getByRole("button", { name: "Nghe thử Bản thử 1" }).click();
    await expect.poll(async () => (await audioState(audio)).paused).toBe(false);

    await navigate(page, "/top-100-songs");
    await expect.poll(async () => (await audioState(audio)).paused).toBe(true);
    const bar = page.locator("[data-player-slot]");
    await expect(bar.getByText(QUEUED.title).first()).toBeVisible();
    await expect(bar.getByText(/Bản thử/)).toHaveCount(0);
    // Bộ phát chung đã được dừng khi bắt đầu nghe thử, không tự phát lại.
    await expect(bar.getByRole("button", { name: "Phát", exact: true })).toBeVisible();
    await expect.poll(() => page.locator("audio").first().evaluate((a) => a.paused)).toBe(true);
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });
});
