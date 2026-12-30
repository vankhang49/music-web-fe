const { test, expect, FAKE_USER, mockProfile } = require("./fixtures");
const ACC = { default: "#ff2e93", theme_1: "#3d5afe", theme_2: "#ff6a1a", theme_3: "#14a86b", theme_4: "#7b4dff" };
for (const [theme, hex] of Object.entries(ACC)) {
  test.describe(theme, () => {
    test.use({ appTheme: theme });
    test(`--acc của ${theme} là ${hex}`, async ({ page }) => {
      await page.goto("/");
      const v = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--acc").trim().toLowerCase());
      expect(v).toBe(hex);
    });
  });
}
test("--bg sáng là #f4f1ec", async ({ page }) => {
  await page.goto("/");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim().toLowerCase())).toBe("#f4f1ec");
});
test("ModeToggle bật chế độ tối, --bg #17161a, tải lại vẫn tối", async ({ page }) => {
  // ModeToggle nằm ở Rail (desktop) và thanh trên cùng (mobile)
  await page.goto("/");
  const toggle = page.getByRole("button", { name: /chế độ tối|chế độ sáng/i });
  await expect(toggle).toHaveCount(1);
  await toggle.click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  const bg = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim().toLowerCase());
  expect(await bg()).toBe("#17161a");
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(await bg()).toBe("#17161a");
});

test("rail đánh dấu trang hiện tại", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Rail chỉ có trên desktop");
  await page.goto("/m-chart");
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  await expect(nav.getByRole("link", { name: "BXH" })).toHaveAttribute("aria-current", "page");
  await expect(nav.getByRole("link", { name: "Trang chủ" })).not.toHaveAttribute("aria-current", "page");
});

test.describe("chưa đăng nhập", () => {
  test.use({ loggedIn: false });
  test("trang chủ không lỗi, avatar mở modal đăng nhập", async ({ page, pageErrors }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(pageErrors.map((e) => e.message)).toEqual([]);
    await page.getByRole("button", { name: "Tài khoản" }).click();
    const dialog = page.getByRole("dialog", { name: "Tài khoản" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Đăng nhập" })).toBeVisible();
  });
});

test("mobile 390px không cuộn ngang", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "chỉ kiểm tra trên mobile");
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/m-chart", "/artists/test"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("navigation", { name: "Thanh tab" })).toBeVisible();
    const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    expect(sw, `${path}: scrollWidth ${sw} > innerWidth ${iw}`).toBeLessThanOrEqual(iw);
  }
});

// Bài mẫu: không có file nhạc thật, lời là dòng chữ trung tính.
const SAMPLE_SONG = {
  songId: 101,
  title: "Bài hát mẫu",
  artists: [{ artistId: 7, artistName: "Nghệ sĩ mẫu" }],
  coverImageUrl: "",
  songUrl: "",
  duration: 200,
  lyrics: "<p>Dòng chữ mẫu</p>",
  songListens: 10,
};

test.describe("Đang phát", () => {
  // option là hàm nên phải khai báo dạng fixture, nếu không Playwright hiểu nhầm là fixture
  // eslint-disable-next-line no-empty-pattern
  test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/songs/top-100-songs") ? [SAMPLE_SONG] : undefined)) });
  test("NowPlaying có 4 tab", async ({ page, pageErrors }) => {
    await page.goto("/top-100-songs");
    await page.getByRole("button", { name: new RegExp(SAMPLE_SONG.title) }).first().getByText(SAMPLE_SONG.title).click();
    await page.getByRole("button", { name: "Mở trình phát" }).click();
    const dialog = page.getByRole("dialog", { name: "Đang phát" });
    await expect(dialog).toBeVisible();
    const tabs = dialog.getByRole("tab");
    await expect(tabs).toHaveText(["Lời bài hát", "Tiếp theo", "Bình luận", "Nghệ sĩ"]);
    await expect(dialog.getByRole("tabpanel")).toContainText("Dòng chữ mẫu");
    await dialog.getByRole("tab", { name: "Nghệ sĩ" }).click();
    await expect(dialog.getByRole("link", { name: SAMPLE_SONG.artists[0].artistName })).toHaveAttribute("href", /\/artists\//);
    await dialog.getByRole("button", { name: "Thu nhỏ" }).click();
    await expect(dialog).toBeHidden();
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });
});

// Bài chưa có lời trong DB: lấy từ LRCLIB (giả lập), dòng có mốc thời gian, ghi nguồn.
const NO_LYRICS_SONG = { ...SAMPLE_SONG, songId: 102, title: "Bài chưa có lời", lyrics: null };
const LRCLIB_RESULT = [{
  id: 1, trackName: "Bài chưa có lời", artistName: "Nghệ sĩ mẫu", duration: 200, instrumental: false,
  plainLyrics: "Dòng mẫu từ kho lời", syncedLyrics: "[00:00.00]Dòng mẫu từ kho lời",
}];

test.describe("Đang phát: lời từ LRCLIB", () => {
  test.use({
    // eslint-disable-next-line no-empty-pattern
    apiMock: async ({}, use) =>
      use((url) => {
        if (url.includes("/songs/top-100-songs")) return [NO_LYRICS_SONG];
        if (url.startsWith("https://lrclib.net/api/search")) return LRCLIB_RESULT;
        return undefined;
      }),
  });
  test("tab Lời bài hát hiện lời tìm được và ghi nguồn LRCLIB", async ({ page, pageErrors }) => {
    const search = page.waitForRequest((r) => r.url().startsWith("https://lrclib.net/api/search"));
    await page.goto("/top-100-songs");
    await page.getByRole("button", { name: new RegExp(NO_LYRICS_SONG.title) }).first().getByText(NO_LYRICS_SONG.title).click();
    await page.getByRole("button", { name: "Mở trình phát" }).click();
    const dialog = page.getByRole("dialog", { name: "Đang phát" });
    await expect(dialog.getByRole("tabpanel")).toContainText("Dòng mẫu từ kho lời");
    await expect(dialog.getByRole("link", { name: "LRCLIB" })).toHaveAttribute("href", "https://lrclib.net");
    expect(new URL((await search).url()).searchParams.get("q")).toBe("Bai chua co loi Nghe si mau");
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });
});

// Trang chủ: API trả đúng 1 phần tử cho mỗi nguồn dữ liệu, để mọi khối đều có nội dung.
const HOME_SONG = {
  songId: 201,
  title: "Bài hát trang chủ",
  artists: [{ artistId: 8, artistName: "Nghệ sĩ trang chủ" }],
  coverImageUrl: "",
  songUrl: "",
  duration: 185,
  songListens: [{ listensId: 1, dateCreate: "2026-12-18", total: 1200 }, { listensId: 2, dateCreate: "2026-12-19", total: 300 }],
};
const HOME_ALBUM = { albumId: 31, title: "Album trang chủ", provide: "Đơn vị mẫu", coverImageUrl: "", artists: [], songs: [HOME_SONG] };

test.describe("Trang chủ", () => {
  // eslint-disable-next-line no-empty-pattern
  test.use({
    apiMock: async ({}, use) =>
      use((url) => {
        if (url.includes("/songs/suggestedSongs")) return { content: [HOME_SONG] };
        if (url.includes("/albums/suggestedAlbums")) return { content: [HOME_ALBUM] };
        if (url.includes("/songs/new-songs-release")) return [HOME_SONG];
        if (url.includes("/albums/new-albums-release")) return [HOME_ALBUM];
        if (url.includes("/songs/top-3-songs-in-7-days")) return [HOME_SONG];
        return undefined;
      }),
  });

  test("trang chủ giữ đủ 5 khối: 4 khối có dữ liệu khi tải, Nghe gần đây chỉ hiện sau khi phát bài", async ({ page, pageErrors }) => {
    await page.goto("/");
    for (const name of ["Gợi ý dành cho bạn", "Có thể bạn muốn nghe", "Mới phát hành", "Nhạc hot gây bão"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
    }
    const recent = page.getByRole("heading", { name: "Nghe gần đây", exact: true });
    await expect(recent).toHaveCount(0);
    await page.getByTestId("home-banner").getByRole("button", { name: "Phát" }).click();
    await expect(recent).toBeVisible();
    await expect(page.locator("section", { has: recent }).getByText(HOME_SONG.title)).toBeVisible();
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });

  test("API mới phát hành trả 204 thì ẩn hai khối đó, khối khác vẫn hiện", async ({ page, pageErrors }) => {
    await page.route(/\/api\/public\/(songs\/new-songs-release|albums\/new-albums-release)/, (route) =>
      route.fulfill({ status: 204 })
    );
    // 204 phải thật sự tới được trang (không phải bị chặn CORS).
    const empty = ["new-songs-release", "new-albums-release"].map((path) =>
      page.waitForEvent("requestfinished", (req) => req.url().includes(path))
    );
    await page.goto("/");
    for (const req of await Promise.all(empty)) expect((await req.response()).status()).toBe(204);
    await expect(page.getByRole("heading", { name: "Gợi ý dành cho bạn", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Có thể bạn muốn nghe", exact: true })).toBeVisible();
    for (const name of ["Mới phát hành", "Nhạc hot gây bão"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toHaveCount(0);
    }
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });

  test("banner là bài top 7 ngày, hiện hạng và tổng lượt nghe thật, nút phát bật trình phát", async ({ page }) => {
    await page.goto("/");
    const banner = page.getByTestId("home-banner");
    await expect(banner).toContainText(HOME_SONG.title);
    await expect(banner).toContainText("#1");
    await expect(banner).toContainText("1.500");
    await banner.getByRole("button", { name: "Phát" }).click();
    await expect(page.getByRole("button", { name: "Mở trình phát" }).first()).toBeVisible();
  });

  test("CutFrame: góc khoét ở trên trái, ôm sát khối, nền trong góc là màu nền", async ({ page }) => {
    await page.goto("/");
    const banner = page.getByTestId("home-banner");
    await expect(banner).toBeVisible();
    const g = await banner.evaluate((el) => {
      const r = (n) => n.getBoundingClientRect();
      const f = r(el);
      const block = el.querySelector('[data-cut-block="tl"]');
      const corners = [...el.querySelectorAll('[data-cut-corner="tl"]')].map(r);
      return { f: { x: f.x, y: f.y }, b: r(block), c: corners, radius: getComputedStyle(block).borderBottomRightRadius };
    });
    expect(g.b.x).toBeCloseTo(g.f.x, 0);
    expect(g.b.y).toBeCloseTo(g.f.y, 0);
    expect(g.radius).toBe("30px");
    // góc 1 nằm ngay bên phải khối, góc 2 nằm ngay dưới khối
    const right = g.c.find((c) => Math.abs(c.x - (g.b.x + g.b.width)) < 1);
    const below = g.c.find((c) => Math.abs(c.y - (g.b.y + g.b.height)) < 1);
    expect(right).toBeTruthy();
    expect(below).toBeTruthy();
  });

  test("cột phải hiện trình phát + hàng chờ khi có bài đang phát", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "cột phải chỉ có từ 1280px");
    await page.goto("/");
    await expect(page.getByRole("complementary")).toHaveCount(0);
    await page.getByTestId("home-banner").getByRole("button", { name: "Phát" }).click();
    const aside = page.getByRole("complementary");
    await expect(aside).toBeVisible();
    await expect(aside.getByRole("button", { name: "Mở trình phát" })).toBeVisible();
  });
});

// BXH: mỗi bài có songListens là mảng {dateCreate, total}, đúng như API.
const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toISOString().split("T")[0];
};
const chartSong = (id, title, total) => ({
  songId: id,
  title,
  artists: [{ artistId: id, artistName: `Nghệ sĩ ${id}` }],
  coverImageUrl: "",
  songUrl: "",
  duration: 180 + id,
  songListens: [{ listensId: id, dateCreate: day(1), total }, { listensId: id + 100, dateCreate: day(0), total: total / 2 }],
});
const CHART_SONGS = [chartSong(301, "Bài BXH một", 1000), chartSong(302, "Bài BXH hai", 500), chartSong(303, "Bài BXH ba", 0)];

test.describe("Nhóm trang BXH", () => {
  // eslint-disable-next-line no-empty-pattern
  test.use({
    apiMock: async ({}, use) =>
      use((url) => {
        if (url.includes("/songs/top-3-songs-in-7-days")) return CHART_SONGS;
        if (url.includes("/songs/top-song")) return { content: CHART_SONGS };
        if (url.includes("/songs/top-100-songs") || url.includes("/songs/new-song-ratings")) return CHART_SONGS;
        return undefined;
      }),
  });

  test("/m-chart giữ biểu đồ và 3 khối tuần", async ({ page, pageErrors }) => {
    await page.goto("/m-chart");
    await expect(page.locator("canvas")).toHaveCount(1);
    for (const name of ["Việt Nam", "Âu Mỹ", "Hàn Quốc"]) {
      await expect(page.getByRole("heading", { name })).toBeVisible();
    }
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });

  test("/m-chart: 7 ngày không có lượt nghe (204) thì báo trống, không treo 'Đang tải'", async ({ page, pageErrors }) => {
    // BE trả 204 No Content khi không có bài nào được nghe trong 7 ngày qua.
    await page.route("**/api/public/songs/top-3-songs-in-7-days", (route) => route.fulfill({ status: 204, body: "" }));
    await page.goto("/m-chart");
    await expect(page.getByText("Chưa có lượt nghe trong 7 ngày qua.")).toBeVisible();
    await expect(page.getByText("Đang tải…")).toHaveCount(0);
    await expect(page.locator("canvas")).toHaveCount(0);
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });

  test("/m-chart đổi chế độ tối vẫn một canvas và không lỗi", async ({ page, pageErrors }) => {
    await page.goto("/m-chart");
    await expect(page.locator("canvas")).toHaveCount(1);
    await page.getByRole("button", { name: /chế độ tối|chế độ sáng/i }).click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(page.locator("canvas")).toHaveCount(1);
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });

  for (const path of ["/top-100-songs", "/new-songs-ratings", "/m-chart-week/Việt Nam", "/m-chart"]) {
    test(`${path} không có biến động hạng giả, thanh lượt nghe không NaN`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByText("Bài BXH một").first()).toBeVisible();
      // "MỚI" là chữ trong tiêu đề /new-songs-ratings, nên trang đó chỉ chặn ▲/▼
      await expect(page.getByText(path === "/new-songs-ratings" ? /▲|▼/ : /▲|▼|MỚI/)).toHaveCount(0);
      const widths = await page.locator("[data-listens-bar]").evaluateAll((els) => els.map((e) => e.style.width));
      expect(widths.length).toBeGreaterThan(0);
      for (const w of widths) expect(w).toMatch(/^\d+(\.\d+)?%$/);
      expect(widths[0]).toBe("100%");
    });
  }

  test("/top-100-songs: bài #1 trong CutFrame, bấm phát bật trình phát", async ({ page }) => {
    await page.goto("/top-100-songs");
    const hero = page.getByTestId("chart-hero");
    await expect(hero).toContainText("Bài BXH một");
    await expect(hero.locator('[data-cut-block="tl"]')).toContainText("01");
    await hero.getByRole("button", { name: "Phát" }).click();
    await expect(page.getByRole("button", { name: "Mở trình phát" }).first()).toBeVisible();
  });

  test("/m-chart-week: bộ lọc quốc gia là liên kết thật", async ({ page }) => {
    await page.goto("/m-chart-week/Việt Nam");
    await page.getByRole("link", { name: "Âu Mỹ" }).click();
    await expect(page).toHaveURL(/m-chart-week\/(%C3%82u%20M%E1%BB%B9|Âu%20Mỹ|Âu Mỹ)/);
  });
});

// Trang người dùng còn lại: chỉ dữ liệu có thật, form đăng nhập vẫn gửi được.
const ARTIST_SONG = (id, title) => ({
  songId: id,
  title,
  artists: [{ artistId: 9, artistName: "A" }],
  coverImageUrl: "",
  songUrl: "",
  duration: 200,
  songListens: [{ listensId: id, dateCreate: day(0), total: 10 * id }],
});
const ARTIST_BODY = {
  artistName: "A",
  avatar: "",
  biography: "Tiểu sử ngắn",
  songs: [ARTIST_SONG(401, "Bài nghệ sĩ một"), ARTIST_SONG(402, "Bài nghệ sĩ hai")],
  albums: [{ albumId: 501, title: "Album một", coverImageUrl: "", provide: "A", songs: [] }],
};

test.describe("Trang nghệ sĩ", () => {
  // eslint-disable-next-line no-empty-pattern
  test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/artists/name/") ? ARTIST_BODY : undefined)) });

  test("/artists/:name chỉ hiện dữ liệu có thật", async ({ page, pageErrors }) => {
    await page.goto("/artists/A");
    const hero = page.getByTestId("artist-hero");
    await expect(hero).toContainText("A");
    await expect(page.getByTestId("artist-songs-count")).toHaveText("2");
    await expect(page.getByTestId("artist-albums-count")).toHaveText("1");
    await expect(hero.getByTestId("cover-fallback")).toBeVisible();
    await expect(hero.getByRole("link", { name: "Trang chủ" })).toHaveAttribute("href", "/");
    await expect(page.getByText("Bài nghệ sĩ một")).toBeVisible();
    await expect(page.getByText("Tiểu sử ngắn")).toBeVisible();
    for (const fake of ["Quê quán", "Năm hoạt động", "Quan tâm", "Theo dõi", "1.000.000"]) {
      await expect(page.getByText(fake)).toHaveCount(0);
    }
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });
});

test.describe("Đăng nhập", () => {
  test.use({ loggedIn: false });
  test("/login form vẫn gửi được", async ({ page }) => {
    await page.route("**/api/auth/authenticate", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ statusCode: 200, message: "ok", fullName: "Fake", userId: 1, avatar: null }),
      })
    );
    await page.goto("/login");
    await page.getByRole("button", { name: /email/i }).click();
    await page.getByLabel("Email").fill("fake@example.invalid");
    await page.getByLabel("Mật khẩu").fill("fake-password-not-real");
    const [req] = await Promise.all([
      page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/api/auth/authenticate")),
      page.getByRole("button", { name: "Đăng nhập", exact: true }).click(),
    ]);
    expect(req.postDataJSON()).toEqual({ email: "fake@example.invalid", password: "fake-password-not-real" });
  });

  test("đăng nhập xong: lấy hồ sơ từ get-profile, localStorage/sessionStorage không có user hay JWT", async ({ page }, testInfo) => {
    let loggedIn = false;
    await mockProfile(page, () => (loggedIn ? FAKE_USER : null));
    await page.route("**/api/auth/authenticate", (route) => {
      loggedIn = true; // BE đặt cookie token/rft; body không còn token
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ statusCode: 200, message: "ok", fullName: FAKE_USER.fullName, userId: 1, avatar: null }),
      });
    });
    // Bản cũ có thể còn khoá user kèm JWT: phải bị xoá khi tải trang.
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("seeded-legacy")) {
        localStorage.setItem("user", JSON.stringify({ userId: 1, token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXN0In0.c2ln" }));
        sessionStorage.setItem("seeded-legacy", "1");
      }
    });
    await page.goto("/login");
    await page.getByRole("button", { name: /email/i }).click();
    await page.getByLabel("Email").fill("fake@example.invalid");
    await page.getByLabel("Mật khẩu").fill("fake-password-not-real");
    const profileAfterLogin = page.waitForResponse((r) => /\/api\/auth\/get-profile/.test(r.url()) && r.status() === 200);
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await profileAfterLogin;
    await expect(page).toHaveURL(/\/dashboard$/);
    if (testInfo.project.name === "desktop") {
      await expect(page.getByRole("button", { name: "Tài khoản" }).first()).toContainText("ET");
    }
    const stored = await page.evaluate(() => {
      sessionStorage.removeItem("seeded-legacy"); // khoá của chính test này
      const dump = (s) => Object.keys(s).map((k) => [k, s.getItem(k)]);
      return { local: dump(localStorage), session: dump(sessionStorage) };
    });
    const JWT = /eyJ[\w-]+\.[\w-]+\.[\w-]+/;
    expect(stored.local.map(([k]) => k)).not.toContain("user");
    for (const [k, v] of [...stored.local, ...stored.session]) {
      expect(JWT.test(v), `khoá ${k} không được chứa JWT`).toBe(false);
      expect(["audioPlayerState", "appMode", "appTheme"], `khoá ${k}`).toContain(k);
    }
    expect(stored.session).toEqual([]);
  });

  test("/register mở trang đăng nhập ở sẵn màn đăng ký, không trắng trang", async ({ page, pageErrors }) => {
    await page.goto("/register");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Đăng ký" })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });
});

test.describe("Thư viện và yêu thích", () => {
  for (const path of ["/library", "/favorites"]) {
    test(`${path} hiển thị khi đã đăng nhập`, async ({ page, pageErrors }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(pageErrors.map((e) => e.message)).toEqual([]);
    });
  }
});

test.describe("trang quản trị", () => {
  test.skip(({ isMobile }) => isMobile, "Dashboard chỉ kiểm tra trên desktop");

  test("/dashboard/song-create báo lỗi khi bỏ trống", async ({ page, baseURL }) => {
    // Máy chủ từ chối bản ghi rỗng và trả lỗi theo từng trường
    const cors = {
      "access-control-allow-origin": new URL(page.url() === "about:blank" ? baseURL : page.url()).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "*",
      "access-control-allow-methods": "*",
    };
    await page.route(/\/api\/auth\/songs(\?|$)/, (route) =>
      route.request().method() === "OPTIONS"
        ? route.fulfill({ status: 204, headers: cors })
        : route.fulfill({
            status: 400,
            contentType: "application/json",
            headers: cors,
            body: JSON.stringify({ errorMessage: { title: "Tên bài hát không được để trống!" } }),
          })
    );
    await page.goto("/dashboard/song-create");
    await page.getByRole("button", { name: /thêm mới|lưu/i }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
  });

  test("/dashboard/songs bảng rỗng hiện 'Chưa có dữ liệu'", async ({ page }) => {
    await page.goto("/dashboard/songs");
    await expect(page.getByText("Chưa có dữ liệu")).toBeVisible();
  });
});

test.describe("Mới phát hành", () => {
  const NEW_SONG = { ...ARTIST_SONG(601, "Bài mới phát hành"), dateCreate: day(0) };
  // eslint-disable-next-line no-empty-pattern
  test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/songs/new-songs-release") ? [NEW_SONG] : undefined)) });

  test("mục điều hướng mở tab Bài hát", async ({ page }, testInfo) => {
    await page.goto("/library");
    if (testInfo.project.name === "mobile") {
      await page.goto("/new-release/song");
    } else {
      const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
      await expect(nav.getByRole("link", { name: "Mới phát hành" })).toHaveAttribute("href", "/new-release/songs");
      await nav.getByRole("link", { name: "Mới phát hành" }).click();
      await expect(page).toHaveURL(/\/new-release\/songs$/);
    }
    await expect(page.getByText("Bài mới phát hành")).toBeVisible();
  });

  test("tham số lạ vẫn là tab Bài hát, chỉ 'albums' là tab Album", async ({ page }) => {
    await page.goto("/new-release/xyz");
    await expect(page.getByText("Bài mới phát hành")).toBeVisible();
    await page.goto("/new-release/albums");
    await expect(page.getByText("Bài mới phát hành")).toHaveCount(0);
  });

  test("tab Nhật Bản gọi API với quốc gia Nhật Bản, thẻ bài hiện năm phát hành", async ({ page }) => {
    await page.route(/\/api\/public\/songs\/new-songs-release/, (route) => {
      const national = new URL(route.request().url()).searchParams.get("national");
      const songs = national === "Nhật Bản" ? [{ ...ARTIST_SONG(602, "Bài Nhật mẫu"), releaseDate: "2021-11-19" }] : [NEW_SONG];
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(songs) });
    });
    await page.goto("/new-release/songs");
    await expect(page.getByText("Bài mới phát hành")).toBeVisible();
    await page.getByRole("group", { name: "Quốc gia" }).getByRole("button", { name: "Nhật Bản" }).click();
    await expect(page.getByText("Bài Nhật mẫu")).toBeVisible();
    await expect(page.getByText(/· 2021$/)).toBeVisible();
  });

  test("nút quốc gia đang chọn có nền đặc, nhìn thấy được", async ({ page }) => {
    await page.goto("/new-release/songs");
    const group = page.getByRole("group", { name: "Quốc gia" });
    const pressed = group.locator('[aria-pressed="true"]');
    await expect(pressed).toHaveText("Tất cả");
    const bg = (loc) => loc.evaluate((el) => getComputedStyle(el).backgroundColor);
    const ink = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.backgroundColor = "var(--ink)";
      document.body.appendChild(probe);
      const c = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return c;
    });
    expect(await bg(pressed)).toBe(ink);
    expect(await bg(group.getByRole("button", { name: "Âu Mỹ" }))).toBe("rgba(0, 0, 0, 0)");
    await group.getByRole("button", { name: "Âu Mỹ" }).click();
    expect(await bg(group.getByRole("button", { name: "Âu Mỹ" }))).toBe(ink);
  });
});

test.describe("Không có dữ liệu giả", () => {
  test("/albums/:id không có dữ liệu thì báo không tìm thấy, không có album mẫu", async ({ page, pageErrors }) => {
    await page.goto("/albums/1");
    await expect(page.getByText("Không tìm thấy album.")).toBeVisible();
    await expect(page.getByText(/Sơn Tùng/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Phát album" })).toHaveCount(0);
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });

  test("trang chủ khi API lỗi không hiện bài/album mẫu", async ({ page, pageErrors }) => {
    await page.route(/\/api\/public\/(songs\/suggestedSongs|albums\/suggestedAlbums)/, (route) => route.fulfill({ status: 500, body: "" }));
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    for (const name of ["Gợi ý dành cho bạn", "Có thể bạn muốn nghe", "Mới phát hành", "Nhạc hot gây bão"]) {
      await expect(page.getByRole("heading", { name, exact: true })).toHaveCount(0);
    }
    await expect(page.locator('a[href^="/albums/"]')).toHaveCount(0);
    expect(pageErrors.map((e) => e.message)).toEqual([]);
  });
});

test.describe("Tiểu sử nghệ sĩ", () => {
  const XSS_BODY = { ...ARTIST_BODY, biography: '<p>Dòng một</p><p>Dòng hai</p><img src=x onerror="window.__xss=1">' };
  // eslint-disable-next-line no-empty-pattern
  test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/artists/name/") ? XSS_BODY : undefined)) });

  test("tiểu sử hiện dạng chữ, không chèn HTML", async ({ page }) => {
    await page.goto("/artists/A");
    const bio = page.getByTestId("artist-bio");
    await expect(bio).toContainText("Dòng một");
    await expect(bio).toContainText("Dòng hai");
    await expect(bio.locator("img, p")).toHaveCount(0);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
    await expect(page.getByText("Ca sĩ", { exact: true })).toHaveCount(0);
    await expect(page.getByTestId("artist-hero").getByText("Nghệ sĩ", { exact: true })).toBeVisible();
  });
});

// WAV im lặng 8 kHz, 8-bit, mono — đủ để <audio> phát thật mà không cần file nhạc.
function silentWav(seconds) {
  const n = 8000 * seconds;
  const b = Buffer.alloc(44 + n, 0x80);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34);
  b.write("data", 36); b.writeUInt32LE(n, 40);
  return b;
}

test.describe("Phát nhạc khi chuyển trang", () => {
  const PLAY_SONG = { ...SAMPLE_SONG, songId: 701, title: "Bài phát liên tục", songUrl: "http://media.e2e.invalid/im-lang.wav" };
  // eslint-disable-next-line no-empty-pattern
  test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/songs/top-100-songs") ? [PLAY_SONG] : undefined)) });

  test("cùng một <audio> vẫn phát khi đổi trang và đổi cỡ cửa sổ", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "dùng Rail của desktop");
    const wav = silentWav(30);
    await page.route("http://media.e2e.invalid/**", (route) => route.fulfill({ status: 200, contentType: "audio/wav", body: wav }));
    await page.goto("/top-100-songs");
    await page.getByRole("button", { name: new RegExp(PLAY_SONG.title) }).first().getByText(PLAY_SONG.title).click();
    await expect.poll(() => page.evaluate(() => {
      const a = document.querySelector("audio");
      return Boolean(a && !a.paused && a.currentTime > 0);
    })).toBe(true);
    await page.evaluate(() => { window.__audio = document.querySelector("audio"); });
    const state = () => page.evaluate(() => {
      const all = document.querySelectorAll("audio");
      return { count: all.length, same: all[0] === window.__audio, playing: !all[0].paused };
    });
    const expected = { count: 1, same: true, playing: true };

    const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
    await nav.getByRole("link", { name: "BXH" }).click();
    await expect(page).toHaveURL(/\/m-chart$/);
    expect(await state()).toEqual(expected);

    await page.setViewportSize({ width: 800, height: 900 });
    await expect.poll(state).toEqual(expected);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(state).toEqual(expected);

    await page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Trang chủ" }).click();
    await expect(page).toHaveURL(/\/$/);
    expect(await state()).toEqual(expected);
    const t1 = await page.evaluate(() => window.__audio.currentTime);
    await expect.poll(() => page.evaluate(() => window.__audio.currentTime)).toBeGreaterThan(t1);
  });
});

test.describe("Lượt nghe", () => {
  const LISTEN_SONG = { ...SAMPLE_SONG, songId: 702, title: "Bài đếm lượt nghe", songUrl: "http://media.e2e.invalid/ngan.wav" };
  // eslint-disable-next-line no-empty-pattern
  test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/songs/top-100-songs") ? [LISTEN_SONG] : undefined)) });

  test("nghe quá nửa bài thì gửi songId là số", async ({ page }) => {
    const wav = silentWav(3);
    await page.route("http://media.e2e.invalid/**", (route) => route.fulfill({ status: 200, contentType: "audio/wav", body: wav }));
    await page.goto("/top-100-songs");
    const listen = page.waitForRequest((r) => r.url().includes("/song-listens"), { timeout: 15_000 });
    await page.getByRole("button", { name: new RegExp(LISTEN_SONG.title) }).first().getByText(LISTEN_SONG.title).click();
    const req = await listen;
    expect(req.method()).toBe("PUT");
    expect(new URL(req.url()).searchParams.get("songId")).toBe("702");
  });
});

// Preflight của Tailwind tắt: cần box-sizing border-box toàn cục để w-full + padding + viền không tràn.
test.describe("Kích thước theo border-box", () => {
  const overflowing = (page, scope) =>
    page.evaluate((sel) => {
      const out = [];
      document.querySelectorAll(`${sel} input:not([type=hidden]):not([type=file]), ${sel} textarea`).forEach((el) => {
        const box = el.closest(".rounded-\\[999px\\]") || el;
        const parent = box.parentElement.getBoundingClientRect();
        const r = box.getBoundingClientRect();
        if (r.width > 0 && r.right > parent.right + 0.5) out.push(`${el.name || el.getAttribute("aria-label") || el.tagName}: ${r.right} > ${parent.right}`);
      });
      return out;
    }, scope);

  test.describe("đăng nhập", () => {
    test.use({ loggedIn: false });
    test("/login ô nhập không tràn khỏi thẻ ở 390px", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/login");
      await page.getByRole("button", { name: /email/i }).click();
      await expect(page.getByLabel("Email")).toBeVisible();
      expect(await overflowing(page, "body")).toEqual([]);
    });
  });

  test.describe("thẻ đăng nhập", () => {
    test.use({ loggedIn: false });
    test("/login rộng 496px ở desktop (tiêu đề một dòng), nằm trong màn hình 390px", async ({ page }, testInfo) => {
      await page.goto("/login");
      const card = page.getByRole("region", { name: "Đăng nhập" });
      await expect(card).toBeVisible();
      const box = await card.boundingBox();
      if (testInfo.project.name === "desktop") {
        expect(Math.round(box.width)).toBe(496);
        const h = await page.getByRole("heading", { name: /Đăng nhập vào Music Streaming/ }).boundingBox();
        expect(h.height).toBeLessThan(40);
      } else {
        const vw = page.viewportSize().width;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(vw);
      }
    });
  });

  test("/dashboard/song-create ô nhập không tràn ở 1440px", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "Dashboard chỉ kiểm tra trên desktop");
    await page.goto("/dashboard/song-create");
    await expect(page.locator("form input").first()).toBeVisible();
    expect(await overflowing(page, "form")).toEqual([]);
  });

  test.describe("Đang phát toàn màn hình", () => {
    // eslint-disable-next-line no-empty-pattern
    test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/songs/top-100-songs") ? [SAMPLE_SONG] : undefined)) });
    test("NowPlaying nằm gọn trong 1440x900", async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === "mobile", "kiểm tra cỡ desktop");
      await page.goto("/top-100-songs");
      await page.getByRole("button", { name: new RegExp(SAMPLE_SONG.title) }).first().getByText(SAMPLE_SONG.title).click();
      await page.getByRole("button", { name: "Mở trình phát" }).click();
      const dialog = page.getByRole("dialog", { name: "Đang phát" });
      await expect(dialog).toBeVisible();
      const box = await dialog.boundingBox();
      expect(box.y + box.height).toBeLessThanOrEqual(900);
      expect(box.x + box.width).toBeLessThanOrEqual(1440);
    });
  });
});

test("Đăng xuất gửi tới đúng máy chủ API (không có localhost cứng, không khoảng trắng)", async ({ page, baseURL }) => {
  const apiReq = page.waitForRequest((r) => r.url().includes("/api/public/"));
  await page.goto("/");
  const apiOrigin = new URL((await apiReq).url()).origin;
  const logoutReq = page.waitForRequest((r) => r.url().includes("/api/auth/logout"));
  await page.getByRole("button", { name: "Tài khoản" }).click();
  await page.getByRole("dialog", { name: "Tài khoản" }).getByRole("button", { name: "Đăng xuất" }).click();
  const url = new URL((await logoutReq).url());
  expect(url.origin).toBe(apiOrigin);
  expect(url.origin).not.toBe(new URL(baseURL).origin);
  expect(url.pathname).toBe("/api/auth/logout");
  // BE xoá phiên theo cookie, không cần ?userId.
  expect(url.searchParams.has("userId")).toBe(false);
});

test.describe("Tên nghệ sĩ có ký tự đặc biệt", () => {
  const NAME = "A/B ? C#";
  const ODD_SONG = { ...SAMPLE_SONG, songId: 801, title: "Bài tên lạ", artists: [{ artistId: 9, artistName: NAME }] };
  const ODD_ALBUM = { albumId: 802, title: "Album tên lạ", provide: "Mẫu", coverImageUrl: "", artists: [{ artistId: 9, artistName: NAME }], songs: [ODD_SONG] };
  const seen = [];
  test.use({
    // eslint-disable-next-line no-empty-pattern
    apiMock: async ({}, use) =>
      use((url) => {
        if (url.includes("/api/public/artists/name/")) {
          seen.push(url);
          return { artistName: NAME, avatar: "", biography: "", songs: [ODD_SONG], albums: [] };
        }
        if (/\/api\/public\/albums\/802$/.test(url)) return ODD_ALBUM;
        return undefined;
      }),
  });

  test("liên kết và request đều mã hoá tên, trang nghệ sĩ hiện đúng tên", async ({ page }) => {
    seen.length = 0;
    await page.goto("/albums/802");
    const link = page.getByRole("link", { name: NAME }).first();
    await expect(link).toHaveAttribute("href", `/artists/${encodeURIComponent(NAME)}`);
    await link.click();
    await expect(page.getByTestId("artist-hero")).toContainText(NAME);
    expect(seen.length).toBeGreaterThan(0);
    expect(new URL(seen[seen.length - 1]).pathname).toBe(`/api/public/artists/name/${encodeURIComponent(NAME)}`);
  });
});

test.describe("Quyền trang quản trị", () => {
  test.skip(({ isMobile }) => isMobile, "Dashboard chỉ kiểm tra trên desktop");

  test.describe("chưa đăng nhập", () => {
    test.use({ loggedIn: false });
    test("/dashboard chuyển tới /login", async ({ page }) => {
      await page.goto("/dashboard/songs");
      await expect(page).toHaveURL(/\/login$/);
    });
  });

  test("người dùng không phải admin bị đưa về trang chủ", async ({ page }) => {
    await mockProfile(page, { ...FAKE_USER, userId: 2, fullName: "Nghe nhạc", roles: ["ROLE_LISTENER"] });
    await page.goto("/dashboard/songs");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText("Chưa có dữ liệu")).toHaveCount(0);
  });

  test("admin vào được và thấy mục Cộng tác viên", async ({ page }) => {
    await page.goto("/dashboard/songs");
    await expect(page.getByText("Chưa có dữ liệu")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Quản trị" }).getByRole("link", { name: "Cộng tác viên" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Quản trị" }).getByRole("link", { name: "Danh sách phát" })).toBeVisible();
    for (const path of ["/dashboard/collaborators", "/dashboard/playlists"]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
  });

  const asAssistant = (page) => mockProfile(page, { ...FAKE_USER, userId: 4, fullName: "Trợ lý mẫu", roles: ["ROLE_ASSISTANT"] });

  test("trợ lý quản lý nội dung, không thấy và không vào được trang cộng tác viên / danh sách phát", async ({ page }) => {
    await asAssistant(page);
    for (const path of ["/dashboard/songs", "/dashboard/albums", "/dashboard/artists"]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
    const nav = page.getByRole("navigation", { name: "Quản trị" });
    await expect(nav.getByRole("link", { name: "Bài hát" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Cộng tác viên" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Danh sách phát" })).toHaveCount(0);
    for (const path of ["/dashboard/collaborators", "/dashboard/playlists"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/dashboard$/);
    }
  });

  test("trợ lý thấy lối vào Quản trị ở trang chủ", async ({ page }) => {
    await asAssistant(page);
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Quản trị" })).toBeVisible();
  });

  test("người nghe nhạc không thấy lối vào Quản trị", async ({ page }) => {
    await mockProfile(page, { ...FAKE_USER, userId: 2, roles: ["ROLE_LISTENER"] });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("link", { name: "Quản trị" })).toHaveCount(0);
  });

  test("trợ lý vào /Dashboard/Collaborators (hoa thường) vẫn bị chặn", async ({ page }) => {
    await asAssistant(page);
    await page.goto("/Dashboard/Collaborators");
    await expect(page).toHaveURL(/\/dashboard$/i);
    await expect(page.getByRole("navigation", { name: "Quản trị" }).getByRole("link", { name: "Cộng tác viên" })).toHaveCount(0);
  });

  test("F5 ở trang quản trị khi đã đăng nhập vẫn ở lại trang", async ({ page }) => {
    await page.goto("/dashboard/songs");
    await expect(page.getByText("Chưa có dữ liệu")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Chưa có dữ liệu")).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard\/songs$/);
  });

  test("F5 khi get-profile trả chậm: chờ rồi vào trang, không bị đẩy về /login", async ({ page }) => {
    await page.route(/\/api\/auth\/get-profile/, async (route) => {
      await new Promise((r) => setTimeout(r, 800));
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FAKE_USER) });
    });
    await page.goto("/dashboard/songs");
    await expect(page.getByText("Chưa có dữ liệu")).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard\/songs$/);
  });

  test("F5 khi get-profile lỗi 500 → ở lại trang, hiện Thử lại; Thử lại khi BE trả 200 → hiện trang", async ({ page, pageErrors }) => {
    let fail = true;
    await page.route(/\/api\/auth\/get-profile/, (route) =>
      fail
        ? route.fulfill({ status: 500, contentType: "application/json", body: "{}" })
        : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FAKE_USER) })
    );
    await page.goto("/dashboard/songs");
    await expect(page.getByRole("alert")).toContainText("Không kiểm tra được đăng nhập");
    await page.reload();
    await expect(page.getByRole("alert")).toContainText("Không kiểm tra được đăng nhập");
    await expect(page).toHaveURL(/\/dashboard\/songs$/);
    fail = false;
    await page.getByRole("button", { name: "Thử lại" }).click();
    await expect(page.getByText("Chưa có dữ liệu")).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard\/songs$/);
    expect(pageErrors).toEqual([]);
  });

  test("get-profile lỗi mạng ở trang công khai → hiển thị như khách, không chuyển trang", async ({ page, pageErrors }) => {
    await page.route(/\/api\/auth\/get-profile/, (route) => route.abort("failed"));
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Tài khoản" }).first()).toBeEnabled();
    await expect(page.getByRole("link", { name: "Quản trị" })).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
    expect(pageErrors).toEqual([]);
  });

  test("khoá localStorage.user cũ (có JWT) bị xoá khi tải trang; quyền lấy theo get-profile", async ({ page, pageErrors }) => {
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("seeded-legacy")) {
        localStorage.setItem("user", JSON.stringify({ userId: 9, token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXN0In0.c2ln" }));
        sessionStorage.setItem("seeded-legacy", "1");
      }
    });
    await page.goto("/dashboard");
    await expect(page.getByRole("navigation", { name: "Quản trị" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("user"))).toBeNull();
    expect(pageErrors).toEqual([]);
  });

  test("phiên hết hạn: 401 khi đang đăng nhập → báo hết phiên, chuyển /login", async ({ page }) => {
    let expired = false;
    await mockProfile(page, () => (expired ? null : FAKE_USER));
    await page.route(/\/api\/auth\/songs/, (route) => {
      expired = true; // BE coi phiên đã hết: get-profile sau đó cũng trả 401
      return route.fulfill({ status: 401, body: "" });
    });
    await page.goto("/dashboard/songs");
    await expect(page.getByText("Phiên đăng nhập đã hết, vui lòng đăng nhập lại")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("region", { name: "Đăng nhập" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("user"))).toBeNull();
  });
});

test.describe("khách vào route bảo vệ", () => {
  test.use({ loggedIn: false });
  test("/favorites chuyển sang /login", async ({ page, pageErrors }) => {
    await page.goto("/favorites");
    await expect(page).toHaveURL(/\/login$/);
    expect(pageErrors).toEqual([]);
  });
});

test.describe("401 với người chưa đăng nhập", () => {
  test.use({ loggedIn: false });
  test("trang công khai không bị chuyển sang /login", async ({ page }) => {
    await page.route(/\/api\/auth\//, (route) => route.fulfill({ status: 401, body: "" }));
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(/\/$/);
  });
});

test("tạo bài hát gửi kèm header Bearer", async ({ page, baseURL }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Dashboard chỉ kiểm tra trên desktop");
  const cors = {
    "access-control-allow-origin": new URL(baseURL).origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "*",
  };
  await page.route(/\/api\/auth\/songs(\?|$)/, (route) =>
    route.request().method() === "OPTIONS"
      ? route.fulfill({ status: 204, headers: cors })
      : route.fulfill({ status: 400, contentType: "application/json", headers: cors, body: JSON.stringify({ errorMessage: { title: "x" } }) })
  );
  await page.goto("/dashboard/song-create");
  const [req] = await Promise.all([
    page.waitForRequest((r) => r.method() === "POST" && new URL(r.url()).pathname.endsWith("/api/auth/songs")),
    page.getByRole("button", { name: /thêm mới|lưu/i }).click(),
  ]);
  expect(req.headers()["authorization"]).toBe("Bearer");
});

test.describe("Quên mật khẩu (hai bước trong thẻ đăng nhập)", () => {
  test.use({ loggedIn: false });
  const EMAIL = "nguoi.dung@example.test";
  const PASSWORD = "Abcdef1@";
  const GENERIC = "Nếu email tồn tại, mã đặt lại mật khẩu đã được gửi. Mã có hiệu lực trong 15 phút.";

  const mockReset = async (page, { request = { status: 200, body: { message: GENERIC } }, confirm = { status: 200, body: { message: "ok" } } } = {}) => {
    const calls = { request: 0, confirm: 0, confirmBody: null };
    await page.route(/\/api\/public\/password-reset\/(request|confirm)$/, (route) => {
      const kind = route.request().url().endsWith("/request") ? "request" : "confirm";
      calls[kind] += 1;
      if (kind === "confirm") calls.confirmBody = route.request().postDataJSON();
      const r = kind === "request" ? request : confirm;
      return route.fulfill({ status: r.status, contentType: "application/json", body: JSON.stringify(r.body) });
    });
    return calls;
  };
  const toStep1 = async (page) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /email/i }).click();
    await page.getByRole("button", { name: "Quên mật khẩu?" }).click();
  };
  const toStep2 = async (page) => {
    await toStep1(page);
    await page.getByLabel("Email").fill(EMAIL);
    await page.getByRole("button", { name: "Gửi mã" }).click();
    await expect(page.getByLabel("Mã xác nhận")).toBeVisible();
  };
  const fillStep2 = async (page, code = "123456") => {
    await page.getByLabel("Mã xác nhận").fill(code);
    await page.getByLabel("Mật khẩu mới", { exact: true }).fill(PASSWORD);
    await page.getByLabel("Xác nhận mật khẩu mới").fill(PASSWORD);
  };

  test("gửi email → thông báo chung và sang bước 2 (mã số, 6 ký tự)", async ({ page }) => {
    const calls = await mockReset(page);
    await toStep2(page);
    expect(calls.request).toBe(1);
    await expect(page.getByRole("status")).toContainText(GENERIC);
    const code = page.getByLabel("Mã xác nhận");
    await expect(code).toHaveAttribute("inputmode", "numeric");
    await expect(code).toHaveAttribute("maxlength", "6");
  });

  test("mật khẩu yếu bị chặn ở trình duyệt, không gọi máy chủ", async ({ page }) => {
    const calls = await mockReset(page);
    await toStep2(page);
    await page.getByLabel("Mã xác nhận").fill("123456");
    await page.getByLabel("Mật khẩu mới", { exact: true }).fill("yeu");
    await page.getByLabel("Xác nhận mật khẩu mới").fill("khac");
    await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click();
    await expect(page.getByText(/phải bắt đầu bằng một chữ hoa/)).toBeVisible();
    await expect(page.getByText("Mật khẩu xác nhận không trùng khớp!")).toBeVisible();
    expect(calls.confirm).toBe(0);
  });

  test("confirm 400 → hiện thông báo của máy chủ trong role=alert", async ({ page }) => {
    await mockReset(page, { confirm: { status: 400, body: { message: "Mã không hợp lệ hoặc đã hết hạn." } } });
    await toStep2(page);
    await fillStep2(page);
    await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click();
    await expect(page.getByRole("alert")).toHaveText("Mã không hợp lệ hoặc đã hết hạn.");
  });

  test("confirm 200 → về đăng nhập, email điền sẵn, có thông báo thành công", async ({ page }) => {
    const calls = await mockReset(page);
    await toStep2(page);
    await fillStep2(page);
    await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click();
    await expect(page.getByRole("heading", { name: "Đăng nhập", exact: true })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.");
    await expect(page.getByLabel("Email")).toHaveValue(EMAIL);
    expect(calls.confirmBody).toEqual({ email: EMAIL, code: "123456", newPassword: PASSWORD, confirmPassword: PASSWORD });
  });

  test("request 503 → alert, ở lại bước 1", async ({ page }) => {
    await mockReset(page, { request: { status: 503, body: { message: "Chức năng quên mật khẩu chưa được cấu hình gửi email." } } });
    await toStep1(page);
    await page.getByLabel("Email").fill(EMAIL);
    await page.getByRole("button", { name: "Gửi mã" }).click();
    await expect(page.getByRole("alert")).toHaveText("Chức năng quên mật khẩu chưa được cấu hình gửi email.");
    await expect(page.getByLabel("Mã xác nhận")).toHaveCount(0);
  });

  test("request 429 → alert với thông báo thao tác quá nhiều lần", async ({ page }) => {
    await mockReset(page, { request: { status: 429, body: { message: "Bạn thao tác quá nhiều lần, vui lòng thử lại sau." } } });
    await toStep1(page);
    await page.getByLabel("Email").fill(EMAIL);
    await page.getByRole("button", { name: "Gửi mã" }).click();
    await expect(page.getByRole("alert")).toHaveText("Bạn thao tác quá nhiều lần, vui lòng thử lại sau.");
  });

  test("confirm 429 → alert", async ({ page }) => {
    await mockReset(page, { confirm: { status: 429, body: { message: "Bạn thao tác quá nhiều lần, vui lòng thử lại sau." } } });
    await toStep2(page);
    await fillStep2(page);
    await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click();
    await expect(page.getByRole("alert")).toHaveText("Bạn thao tác quá nhiều lần, vui lòng thử lại sau.");
  });

  test("Gửi lại mã bị khoá 60 giây rồi mở lại; Quay lại đăng nhập", async ({ page }) => {
    const calls = await mockReset(page);
    await page.clock.install();
    await toStep2(page);
    const resend = page.getByRole("button", { name: /Gửi lại mã/ });
    await expect(resend).toBeDisabled();
    await expect(resend).toContainText("60s");
    await page.clock.runFor(30_000);
    await expect(resend).toBeDisabled();
    await page.clock.runFor(31_000);
    await expect(resend).toBeEnabled();
    await resend.click();
    await expect.poll(() => calls.request).toBe(2);
    await expect(page.getByRole("button", { name: /Gửi lại mã/ })).toBeDisabled();
    await page.getByRole("button", { name: "Quay lại đăng nhập" }).click();
    await expect(page.getByRole("heading", { name: "Đăng nhập", exact: true })).toBeVisible();
    await expect(page.getByLabel("Mật khẩu")).toBeVisible();
  });

  test("trong Modal (không phải /login): focus theo bước, quay lại đăng nhập vẫn trong dialog", async ({ page }) => {
    await mockReset(page);
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Tài khoản" }).click();
    await page.getByRole("dialog", { name: "Tài khoản" }).getByRole("button", { name: "Đăng nhập" }).click();
    const dialog = page.getByRole("dialog", { name: "Đăng nhập" });
    await dialog.getByRole("button", { name: /email/i }).click();
    await dialog.getByRole("button", { name: "Quên mật khẩu?" }).click();
    await expect(page.getByRole("dialog", { name: "Quên mật khẩu" })).toBeVisible();
    const forgot = page.getByRole("dialog", { name: "Quên mật khẩu" });
    await forgot.getByLabel("Email").fill(EMAIL);
    await forgot.getByRole("button", { name: "Gửi mã" }).click();
    await expect(forgot.getByLabel("Mã xác nhận")).toBeFocused();
    await forgot.getByRole("button", { name: "Quay lại đăng nhập" }).click();
    const signIn = page.getByRole("dialog", { name: "Đăng nhập" });
    await expect(signIn.getByLabel("Email")).toBeFocused();
    expect(await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]'))).toBe(true);
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]'))).toBe(true);
  });

  test("mã xác nhận chỉ giữ chữ số khi gõ/dán; gửi lại mã giữ focus ở ô mã", async ({ page }) => {
    const calls = await mockReset(page);
    await page.clock.install();
    await toStep2(page);
    const code = page.getByLabel("Mã xác nhận");
    await code.pressSequentially("12a 3-4");
    await expect(code).toHaveValue("1234");
    await code.fill("");
    await code.evaluate((el) => {
      const dt = new DataTransfer();
      dt.setData("text", "123 456");
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    });
    await expect(code).toHaveValue("123456");
    await page.clock.runFor(61_000);
    await page.getByRole("button", { name: /Gửi lại mã/ }).click();
    await expect.poll(() => calls.request).toBe(2);
    await expect(code).toBeFocused();
  });

  test("điều khiển được bằng bàn phím và không tràn ở 390px", async ({ page }) => {
    await mockReset(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await toStep1(page);
    await page.getByLabel("Email").fill(EMAIL);
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("Mã xác nhận")).toBeVisible();
    const vw = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(vw).toBeLessThanOrEqual(390);
  });
});
