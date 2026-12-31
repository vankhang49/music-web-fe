/* Chụp ảnh các khung trong mockups-bc.html ra docs/design/mockups/shots/*.png */
const path = require("path");
const fs = require("fs");
const { chromium } = require("@playwright/test");

(async () => {
  const file = path.join(__dirname, "mockups-bc.html");
  const outDir = path.join(__dirname, "shots");
  fs.mkdirSync(outDir, { recursive: true });
  const only = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.5 });
  await page.goto("file:///" + file.replace(/\\/g, "/"), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const names = await page.$$eval("[data-shot]", (els) => els.map((e) => e.dataset.shot));
  for (const name of names) {
    if (only.length && !only.includes(name)) continue;
    await page.locator(`[data-shot="${name}"]`).first().screenshot({ path: path.join(outDir, `${name}.png`) });
    console.log("shot", name);
  }
  await browser.close();
})();
