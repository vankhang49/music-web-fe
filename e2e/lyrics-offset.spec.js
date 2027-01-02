// Lời bài hát: bấm vào câu thì tua tới câu đó; "Đang hát" canh lại lời, tải lại trang vẫn nhớ, quản trị lưu được cho mọi người.
const { test, expect } = require("./fixtures");

const SONG = {
  songId: 950, title: "Bài lệch lời", artists: [{ artistId: 7, artistName: "Nghệ sĩ thử" }], coverImageUrl: "", duration: 60,
  lyrics: "", songListens: 1, source: "JAMENDO", externalId: "950", songUrl: "/fake.mp3",
};
const LYRICS = [{
  id: 1, trackName: SONG.title, artistName: "Nghệ sĩ thử", duration: 60, instrumental: false, plainLyrics: "",
  syncedLyrics: "[00:00.00]câu một\n[00:20.00]câu hai\n[00:40.00]câu ba"
    + Array.from({ length: 30 }, (_, i) => `\n[01:${10 + i}.00]câu dài ${i + 1}`).join(""),
}];

function silentWav(seconds) {
  const n = 8000 * seconds;
  const b = Buffer.alloc(44 + n, 0x80);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34);
  b.write("data", 36); b.writeUInt32LE(n, 40);
  return b;
}

// eslint-disable-next-line no-empty-pattern
test.use({ apiMock: async ({}, use) => use((url) => (url.includes("/songs/top-100-songs") ? [SONG] : undefined)) });

test.beforeEach(async ({ page }) => {
  const wav = silentWav(60);
  await page.route("**/fake.mp3", (route) => {
    // Trình duyệt chỉ tua được khi máy chủ trả theo Range.
    const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range || "");
    const from = range ? Number(range[1]) : 0;
    const to = range && range[2] ? Number(range[2]) : wav.length - 1;
    return route.fulfill({
      status: range ? 206 : 200, contentType: "audio/wav", body: wav.subarray(from, to + 1),
      headers: { "accept-ranges": "bytes", ...(range && { "content-range": `bytes ${from}-${to}/${wav.length}` }) },
    });
  });
  await page.route("https://lrclib.net/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(LYRICS) }));
});

async function openLyrics(page) {
  await page.goto("/top-100-songs");
  await page.getByRole("button", { name: new RegExp(SONG.title) }).first().getByText(SONG.title).click();
  await page.locator("[data-player-slot]").getByRole("button", { name: "Mở trình phát" }).click();
  return page.getByRole("dialog", { name: "Đang phát" });
}

const singing = (dialog, text) => dialog.getByRole("button", { name: `Đang hát câu này: ${text}`, exact: true });

test("bấm vào câu thì tua tới câu đó; Đang hát thì lời dịch theo và được nhớ sau khi tải lại", async ({ page, pageErrors }, testInfo) => {
  let dialog = await openLyrics(page);
  await expect(dialog.getByText("câu một")).toHaveAttribute("aria-current", "true");
  await dialog.getByRole("button", { name: "câu ba", exact: true }).click();
  await expect(dialog.getByText("câu ba")).toHaveAttribute("aria-current", "true");
  await expect(dialog.getByText(/^0:4\d$/)).toBeVisible(); // nhạc đã nhảy tới giây 40
  await page.screenshot({ path: testInfo.outputPath("tua.png") });
  await dialog.getByRole("button", { name: "câu một", exact: true }).click();
  await expect(dialog.getByText("câu một")).toHaveAttribute("aria-current", "true");

  await dialog.getByRole("button", { name: "Lời bị lệch?" }).click();
  // Lời dài: bấm câu ở cuối, bảng chỉnh vẫn nằm trong tầm nhìn.
  await singing(dialog, "câu dài 30").click();
  await expect(dialog.getByText("câu dài 30", { exact: true })).toHaveAttribute("aria-current", "true");
  await expect(dialog.getByRole("button", { name: "Xong" })).toBeInViewport({ ratio: 1 });
  // Điện thoại: bảng chỉnh nằm dưới ảnh bìa dính, không đè lên (bài YouTube thì video sẽ che mất).
  const cover = dialog.locator("[data-sticky-cover]");
  if (await cover.count()) {
    const c = await cover.boundingBox();
    expect((await dialog.getByRole("button", { name: "Xong" }).boundingBox()).y).toBeGreaterThanOrEqual(c.y + c.height);
  }

  await singing(dialog, "câu hai").click();
  await expect(dialog.getByText("câu hai")).toHaveAttribute("aria-current", "true");
  await expect(dialog.getByText(/^Lệch: -\d+,\d giây$/)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("bang-chinh.png") });

  dialog = await openLyrics(page);
  await expect(dialog.getByText("câu một")).toBeVisible();
  // Mới phát lại từ đầu mà đã gần tới câu hai: mốc 20 giây đã được kéo về đúng chỗ vừa bấm.
  await expect(dialog.getByText("câu hai")).toHaveAttribute("aria-current", "true");
  expect(pageErrors).toEqual([]);
});

test("quản trị lưu cho mọi người: gửi đúng video và mốc", async ({ page, pageErrors }) => {
  await page.route(/\/api\/public\/songs\/950\/lyrics$/, (route) => route.fulfill({
    status: 200, contentType: "application/json", body: JSON.stringify({ syncedLyrics: LYRICS[0].syncedLyrics, plainLyrics: null, timing: [] }) }));
  let sent;
  await page.route(/\/api\/auth\/songs\/950\/lyrics\/timing$/, (route) => {
    if (route.request().method() === "PUT") sent = route.request().postDataJSON();
    return route.fulfill({ status: 204 });
  });
  const dialog = await openLyrics(page);
  await dialog.getByRole("button", { name: "Lời bị lệch?" }).click();
  await singing(dialog, "câu hai").click();
  await dialog.getByRole("button", { name: "Lưu cho mọi người" }).click();
  await expect(page.getByText("Đã lưu, mọi người sẽ thấy lời đã canh")).toBeVisible();
  expect(sent.video).toBe("JAMENDO:950");
  expect(sent.anchors).toHaveLength(1);
  expect(sent.anchors[0].at).toBe(20);
  expect(sent.anchors[0].shift).toBeLessThan(-10);
  expect(pageErrors).toEqual([]);
});
