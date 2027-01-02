// Biểu đồ M-Chart: rê chuột vào điểm hiện nhãn nhỏ gồm ảnh vuông, tên bài và số lượt nghe.
const { test, expect } = require("./fixtures");

const COVER = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="teal"/></svg>')}`;
const today = new Date().toISOString();
const SONGS = [1200, 300, 300].map((total, i) => ({
  songId: i + 1, title: `Bài biểu đồ tên khá dài để bị cắt ${i + 1}`, artists: [{ artistId: 7, artistName: "Nghệ sĩ thử" }],
  coverImageUrl: COVER, duration: 180, songListens: [{ dateCreate: today, total }],
}));

// eslint-disable-next-line no-empty-pattern
test.use({ apiMock: async ({}, use) => use((url) => (url.includes("top-3-songs-in-7-days") ? SONGS : undefined)) });

test("nhãn có ảnh vuông nhỏ, tên bài, lượt nghe; rời điểm thì ẩn", async ({ page, pageErrors }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "rê chuột");
  await page.goto("/m-chart");
  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible();
  await page.waitForTimeout(1200); // biểu đồ vẽ xong
  const box = await canvas.boundingBox();
  const tip = page.getByTestId("chart-tip");
  const find = async (fromY, toY) => {
    for (let y = fromY; y <= toY; y += 8) {
      for (let x = box.width - 2; x > box.width - 40; x -= 9) {
        await page.mouse.move(box.x + x, box.y + y);
        await page.waitForTimeout(20);
        if (await tip.count()) return;
      }
    }
  };
  await find(4, box.height / 2);
  await expect(tip).toHaveText("Bài biểu đồ tên khá dài để bị cắt 11.200 lượt nghe");
  const img = await tip.locator("img").boundingBox();
  expect([img.width, img.height]).toEqual([40, 40]);
  await page.screenshot({ path: testInfo.outputPath("tip1.png") });
  // Hai bài trùng điểm: mỗi bài một dòng; nhãn không tràn khỏi biểu đồ.
  await page.mouse.move(box.x + box.width / 2, box.y + 30);
  await expect(tip).toHaveCount(0);
  await find(box.height / 2, box.height - 30);
  await expect(tip.locator("img")).toHaveCount(2);
  const t = await tip.boundingBox();
  expect(t.x + t.width).toBeLessThanOrEqual(box.x + box.width + 1);
  expect(t.y).toBeGreaterThanOrEqual(box.y - 1);
  await page.screenshot({ path: testInfo.outputPath("tip2.png") });
  expect(pageErrors).toEqual([]);
});
