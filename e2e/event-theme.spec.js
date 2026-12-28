// Gói sự kiện: popup mỗi ngày, bài sự kiện vào trình phát sau khi popup đóng.
const { test, expect } = require("./fixtures");

const SONG = { songId: 950, title: "Bài sự kiện thử", source: "JAMENDO", externalId: "1", songUrl: "/event.mp3", coverImageUrl: "", duration: 30, artists: [], songListens: [] };
const ALBUM_SONG = { ...SONG, songId: 951, title: "Bài người dùng chọn", songUrl: "/event.mp3" };

const appearance = (due) => ({
  avatarUrl: null, backgroundUrl: null, theme: "default", mode: "light", eventsEnabled: true, saved: true,
  event: {
    eventId: 3, name: "Lễ hội thử", message: "Chúc bạn một ngày vui", backgroundUrl: null, frameUrl: null,
    song: SONG, disabled: false, popupDue: due, songDue: due,
  },
});

function silentWav(seconds) {
  const n = 8000 * seconds;
  const b = Buffer.alloc(44 + n, 0x80);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34);
  b.write("data", 36); b.writeUInt32LE(n, 40);
  return b;
}

let due;
test.use({
  // eslint-disable-next-line no-empty-pattern
  apiMock: async ({}, use) => use((url) => {
    if (url.includes("/me/appearance")) return appearance(due);
    if (url.includes("/songs/top-100-songs")) return [ALBUM_SONG];
    return undefined;
  }),
});

test.beforeEach(async ({ page }) => {
  due = true;
  const wav = silentWav(30);
  await page.route("**/event.mp3", (route) => route.fulfill({ status: 200, contentType: "audio/wav", body: wav }));
});

const player = (page) => page.locator("[data-player-slot]");

test("popup → Tuyệt → bấm vùng trống thì trình phát hiện bài sự kiện; tải lại không còn popup", async ({ page, pageErrors }) => {
  await page.goto("/");
  const popup = page.getByRole("dialog", { name: "Lễ hội thử" });
  await expect(popup).toBeVisible();
  await expect(popup.getByText("Chúc bạn một ngày vui")).toBeVisible();
  const ok = popup.getByRole("button", { name: "Tuyệt" });
  await expect(ok).toBeFocused();
  await expect(player(page).getByText(SONG.title)).toHaveCount(0);

  const seen = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/me/events/3/seen") && r.postDataJSON().song === true);
  await ok.click();
  await expect(popup).toHaveCount(0);
  await page.mouse.click(5, 300);
  await expect(player(page).getByText(SONG.title).first()).toBeVisible();
  await seen;

  due = false;
  await page.reload();
  await expect(page.getByRole("navigation").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(popup).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});

test.describe("khách", () => {
  test.use({
    loggedIn: false,
    // eslint-disable-next-line no-empty-pattern
    apiMock: async ({}, use) => use((url) => {
      if (url.includes("/public/events/active")) return { ...appearance(true).event, disabled: null, popupDue: null, songDue: null };
      if (url.includes("/songs/top-100-songs")) return [ALBUM_SONG];
      return undefined;
    }),
  });

  test("cú bấm chọn bài đầu tiên (chuột giữ một lúc): bài đã chọn phát trước, bài sự kiện ngay sau", async ({ page, pageErrors }) => {
    await page.goto("/top-100-songs");
    const popup = page.getByRole("dialog", { name: "Lễ hội thử" });
    await expect(popup).toBeVisible();
    // Đóng bằng Esc: không tính là tương tác mở khoá phát nhạc.
    await page.keyboard.press("Escape");
    await expect(popup).toHaveCount(0);

    await page.getByRole("button", { name: new RegExp(ALBUM_SONG.title) }).first().getByText(ALBUM_SONG.title).click({ delay: 150 });
    await expect(page.getByText("Đã thêm bài của sự kiện vào danh sách phát")).toBeVisible();
    await expect(player(page).getByText(ALBUM_SONG.title).first()).toBeVisible();
    await player(page).getByRole("button", { name: /Bài (tiếp|sau|kế)/ }).first().click();
    await expect(player(page).getByText(SONG.title).first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
