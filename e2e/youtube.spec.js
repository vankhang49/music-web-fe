// Nguồn YouTube: khung nhúng nổi (≥200×200), phủ vào ảnh bìa khi mở "Đang phát",
// giữ nguyên khi chuyển trang, ẩn khi sang bài mp3, lỗi nhúng thì báo và dừng.
// API YouTube là bản giả trong fixtures.js (route **/iframe_api), không ra mạng thật.
const { test, expect } = require("./fixtures");

const base = { artists: [{ artistId: 7, artistName: "Nghệ sĩ thử" }], coverImageUrl: "", duration: 180, lyrics: "", songListens: 1 };
const SONGS = [
  { ...base, songId: 901, title: "Video thử một", source: "YOUTUBE", externalId: "AAAAAAAAAAA", songUrl: null },
  { ...base, songId: 902, title: "Video thử hai", source: "YOUTUBE", externalId: "AAAAAAAAAAA", songUrl: null },
  { ...base, songId: 903, title: "Bài Jamendo thử", source: "JAMENDO", externalId: "1", songUrl: "/fake.mp3" },
];

function silentWav(seconds) {
  const n = 8000 * seconds;
  const b = Buffer.alloc(44 + n, 0x80);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34);
  b.write("data", 36); b.writeUInt32LE(n, 40);
  return b;
}

// Điểm giữa khung thuộc về chính khung (không bị phần tử nào khác đè lên).
const onTop = (frame) =>
  frame.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return el.contains(hit);
  });

const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

// eslint-disable-next-line no-empty-pattern
test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/songs/top-100-songs") ? SONGS : undefined)) });

test.beforeEach(async ({ page }) => {
  const wav = silentWav(30);
  await page.route("**/fake.mp3", (route) => route.fulfill({ status: 200, contentType: "audio/wav", body: wav }));
});

async function playFirstYouTube(page) {
  await page.goto("/top-100-songs");
  await page.getByRole("button", { name: new RegExp(SONGS[0].title) }).first().getByText(SONGS[0].title).click();
  const frame = page.getByTestId("youtube-frame");
  await expect(frame).toBeVisible();
  await expect(page.locator("[data-fake-yt]")).toHaveAttribute("data-state", "1");
  return frame;
}

const player = (page) => page.locator("[data-player-slot]");

test("phát YouTube: khung nổi ≥200×200 góc dưới phải, phủ ảnh bìa ở Đang phát, giữ khi đổi trang, ẩn khi sang mp3", async ({ page, pageErrors }, testInfo) => {
  const mobile = testInfo.project.name === "mobile";
  const frame = await playFirstYouTube(page);
  const vp = page.viewportSize();

  // Khung nổi: đúng cỡ, nằm ở 1/4 dưới phải (tâm khung) và trọn trong màn hình.
  const box = await frame.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(200);
  expect(box.height).toBeGreaterThanOrEqual(200);
  expect(Math.round(box.width)).toBe(mobile ? 200 : 224);
  expect(box.x + box.width / 2).toBeGreaterThanOrEqual(vp.width / 2);
  expect(box.y + box.height / 2).toBeGreaterThanOrEqual(vp.height / 2);
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
  expect(await onTop(frame)).toBe(true);
  // Không che trình phát.
  expect(overlaps(box, await player(page).boundingBox())).toBe(false);
  // Iframe/khung không nhận Tab.
  expect(await frame.locator("iframe").evaluateAll((els) => els.every((el) => el.tabIndex === -1))).toBe(true);

  // Đang phát: khung trùng VideoSlot (lệch ≤2px), không chồng nút "Thu nhỏ" và nút phát.
  await player(page).getByRole("button", { name: "Mở trình phát" }).click();
  const dialog = page.getByRole("dialog", { name: "Đang phát" });
  await expect(dialog).toBeVisible();
  const slot = dialog.locator("[data-video-slot]");
  await expect
    .poll(async () => {
      const [a, b] = [await frame.boundingBox(), await slot.boundingBox()];
      return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.width - b.width), Math.abs(a.height - b.height));
    })
    .toBeLessThanOrEqual(2);
  expect(await onTop(frame)).toBe(true);
  const inSlot = await frame.boundingBox();
  expect(inSlot.width).toBeGreaterThanOrEqual(200);
  expect(inSlot.height).toBeGreaterThanOrEqual(200);
  expect(overlaps(inSlot, await dialog.getByRole("button", { name: "Thu nhỏ" }).boundingBox())).toBe(false);
  expect(overlaps(inSlot, await dialog.getByRole("button", { name: "Tạm dừng" }).boundingBox())).toBe(false);
  await dialog.getByRole("button", { name: "Thu nhỏ" }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(async () => Math.round((await frame.boundingBox()).width)).toBe(mobile ? 200 : 224);

  // Chuyển trang trong app: khung vẫn hiện, vẫn đang phát.
  await page.getByRole("navigation", { name: mobile ? "Thanh tab" : "Điều hướng chính" }).getByRole("link", { name: "BXH" }).click();
  await expect(page).toHaveURL(/\/m-chart$/);
  await expect(frame).toBeVisible();
  await expect(player(page).getByRole("button", { name: "Tạm dừng" })).toBeVisible();
  await expect(page.locator("[data-fake-yt]")).toHaveAttribute("data-state", "1");

  // Sang bài Jamendo: khung ẩn, YouTube nhận pauseVideo.
  const before = await page.evaluate(() => window.__fakeYT.calls.length);
  await player(page).getByRole("button", { name: "Bài sau" }).click(); // bài YouTube thứ hai
  await expect(player(page)).toContainText(SONGS[1].title);
  await player(page).getByRole("button", { name: "Bài sau" }).click(); // bài Jamendo
  await expect(player(page)).toContainText(SONGS[2].title);
  await expect(frame).toBeHidden();
  const after = await page.evaluate((n) => window.__fakeYT.calls.slice(n).map((c) => c[0]), before);
  expect(after).toContain("pauseVideo");
  await expect(page.locator("[data-fake-yt]")).toHaveAttribute("data-state", "2");
  expect(pageErrors.map((e) => e.message)).toEqual([]);
});

test("YouTube báo onError(150) → toast 'Không phát được bài này', nút về 'Phát'", async ({ page, pageErrors }) => {
  await playFirstYouTube(page);
  await expect(player(page).getByRole("button", { name: "Tạm dừng" })).toBeVisible();
  await page.evaluate(() => window.__fakeYT.fireError(150));
  await expect(page.getByText("Không phát được bài này")).toBeVisible();
  await expect(player(page).getByRole("button", { name: "Phát", exact: true })).toBeVisible();
  expect(pageErrors.map((e) => e.message)).toEqual([]);
});

const maxDelta = async (frame, slot) => {
  const [a, b] = [await frame.boundingBox(), await slot.boundingBox()];
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.width - b.width), Math.abs(a.height - b.height));
};

test("modal khác (Tìm kiếm) mở khi khung đang phủ thẻ phát ở trang chủ → khung về góc nổi, không phủ thẻ", async ({ page, pageErrors }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "thẻ phát ở cột phải chỉ có từ 1280px");
  const frame = await playFirstYouTube(page);
  await page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Trang chủ" }).click();
  await expect(page).toHaveURL(/\/$/);
  const cardSlot = page.locator('[data-variant="card"] [data-video-slot]');
  await expect(cardSlot).toBeVisible();
  await expect.poll(() => maxDelta(frame, cardSlot)).toBeLessThanOrEqual(2);

  await page.getByRole("searchbox", { name: "Tìm kiếm" }).click();
  const search = page.getByRole("dialog", { name: "Tìm kiếm" });
  await expect(search).toBeVisible();
  await expect.poll(async () => Math.round((await frame.boundingBox()).width)).toBe(224);
  const box = await frame.boundingBox();
  const vp = page.viewportSize();
  expect(Math.round(vp.width - (box.x + box.width))).toBe(16);
  expect(box.y + box.height / 2).toBeGreaterThanOrEqual(vp.height / 2);
  expect(overlaps(box, await cardSlot.boundingBox())).toBe(false);
  expect(await onTop(frame)).toBe(true);

  await page.keyboard.press("Escape");
  await expect(search).toBeHidden();
  await expect.poll(() => maxDelta(frame, cardSlot)).toBeLessThanOrEqual(2);
  expect(pageErrors.map((e) => e.message)).toEqual([]);
});

test("mobile: cuộn màn Đang phát xuống, khung vẫn trùng VideoSlot (ảnh bìa dính đầu)", async ({ page, pageErrors }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "chỉ màn hẹp < 768px");
  const frame = await playFirstYouTube(page);
  await player(page).getByRole("button", { name: "Mở trình phát" }).click();
  const dialog = page.getByRole("dialog", { name: "Đang phát" });
  await expect(dialog).toBeVisible();
  const slot = dialog.locator("[data-video-slot]");
  await expect.poll(() => maxDelta(frame, slot)).toBeLessThanOrEqual(2);
  // Chưa cuộn: bố cục như khi không dính — ảnh bìa cách mép hộp thoại 14px (p-3.5), cách nhãn "Đang phát" 24px (gap-6).
  const sticky = dialog.locator("[data-sticky-cover]");
  await expect(sticky).toHaveCount(1);
  const cover = sticky.locator(":scope > *").first();
  const [dBox, cBox, pill] = [await dialog.boundingBox(), await cover.boundingBox(), await dialog.getByText("Đang phát", { exact: true }).boundingBox()];
  expect(Math.abs(cBox.y - dBox.y - 14)).toBeLessThanOrEqual(1);
  expect(Math.abs(pill.y - (cBox.y + cBox.height) - 24)).toBeLessThanOrEqual(1);
  const scrolled = await dialog.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    return el.scrollTop;
  });
  expect(scrolled).toBeGreaterThan(0); // thật sự có cuộn
  await expect(dialog.getByRole("tabpanel")).toBeInViewport();
  await expect.poll(() => maxDelta(frame, slot)).toBeLessThanOrEqual(2);
  expect(await frame.getAttribute("data-mode")).toBe("slot");
  expect(await onTop(frame)).toBe(true);
  const inSlot = await frame.boundingBox();
  expect(inSlot.y).toBeGreaterThanOrEqual(0);
  expect(inSlot.height).toBeGreaterThanOrEqual(200);
  // Đang dính: khối dính sát mép trên hộp thoại, không hở dải nào cho nội dung lộ qua.
  expect(Math.abs((await sticky.boundingBox()).y - (await dialog.boundingBox()).y)).toBeLessThanOrEqual(1);
  expect(Math.abs((await cover.boundingBox()).y - dBox.y - 14)).toBeLessThanOrEqual(1);
  expect(pageErrors.map((e) => e.message)).toEqual([]);
});

test("điện thoại xoay ngang 667×375: Đang phát cuộn được tới tiêu đề và nút phát, khung YouTube ≥200×200 không bị đè", async ({ page, pageErrors }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "giả lập điện thoại xoay ngang");
  await page.setViewportSize({ width: 667, height: 375 });
  const frame = await playFirstYouTube(page);
  await player(page).getByRole("button", { name: "Mở trình phát" }).click();
  const dialog = page.getByRole("dialog", { name: "Đang phát" });
  await expect(dialog).toBeVisible();
  // Màn thấp: ảnh bìa không dính (nếu dính sẽ che hết phần còn lại của hộp thoại).
  await expect(dialog.locator("[data-sticky-cover]")).toHaveCount(0);

  // Cuộn để phần tử nằm dưới khung nổi (khung ở góc trên phải), rồi kiểm tra nó thật sự nhận được thao tác.
  const reachable = async (locator) => {
    await locator.evaluate((el) => {
      const scroller = el.closest('[role="dialog"]');
      const r = el.getBoundingClientRect();
      scroller.scrollTop += r.top + r.height / 2 - (window.innerHeight - 70);
    });
    await expect(locator).toBeInViewport();
    expect(
      await locator.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      })
    ).toBe(true);
  };
  await reachable(dialog.getByRole("heading", { name: SONGS[0].title }));
  const play = dialog.getByRole("button", { name: "Tạm dừng" });
  await reachable(play);
  await play.click({ trial: true });

  const box = await frame.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(200);
  expect(box.height).toBeGreaterThanOrEqual(200);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(375);
  expect(await onTop(frame)).toBe(true);
  expect(pageErrors.map((e) => e.message)).toEqual([]);
});
