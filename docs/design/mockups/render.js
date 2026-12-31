/* Chụp ảnh từng khung [data-shot] trong mockups.html ra docs/design/mockups/shots/*.png */
const path = require("path");
const fs = require("fs");
const { chromium } = require("@playwright/test");

(async () => {
  const file = path.join(__dirname, "mockups.html");
  const outDir = path.join(__dirname, "shots");
  fs.mkdirSync(outDir, { recursive: true });
  const only = process.argv.slice(2);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.5 });
  await page.goto("file:///" + file.replace(/\\/g, "/"), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  const names = await page.$$eval("[data-shot]", (els) => els.map((e) => e.dataset.shot).filter((n) => !n.startsWith("_")));
  for (const name of names) {
    if (only.length && !only.includes(name)) continue;
    const el = page.locator(`[data-shot="${name}"]`).first();
    await el.screenshot({ path: path.join(outDir, `${name}.png`) });
    console.log("shot", name);
  }
  await browser.close();
})();
