// Optional contributor utility. Run from the project root after installing Playwright.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
  try {
    const page = await browser.newPage({ acceptDownloads: true });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    page.setDefaultTimeout(20000);
    for (const [width, height] of [
      [1360, 940],
      [390, 844],
      [320, 720],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto(pathToFileURL("index.html").href);
      const el = (id) => page.locator("#" + id);
      async function save(id) {
        const pending = page.waitForEvent("download");
        await el(id).click();
        const download = await pending;
        return readFileSync(await download.path());
      }
      assert.deepEqual(errors, []);
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        "Unexpected page overflow at " + width,
      );
      await page.waitForFunction(() => document.body.dataset.ready === "yes");
      if (width > 320)
        await page.screenshot({
          path: "docs/" + (width === 1360 ? "desktop" : "mobile") + ".png",
          fullPage: true,
        });
      assert.equal(await page.locator("#map button").count(), 168);
      await el("file").setInputFiles("examples/sample.txt");
      await page.getByText("Local export").waitFor();
      assert.equal(await page.locator("#stats b").first().innerText(), "6");
      const csv = (await save("csv")).toString();
      assert.doesNotMatch(csv, /Ali|Rana|train|March|2026/);
      assert.equal(csv.split("\r\n").length, 169);
      const png = await save("share");
      assert.equal(png.toString("ascii", 1, 4), "PNG");
      await el("paste").click();
      await el("data").fill("unsupported");
      await el("run").click();
      await el("error").waitFor();
      await el("data").fill("[03/04/26, 9:20:00 PM] Example: hidden");
      await el("run").click();
      assert.match(await el("parse").innerText(), /Ambiguous/);
      await el("order").selectOption("mdy");
      assert.doesNotMatch(await el("parse").innerText(), /Ambiguous/);
      assert.equal(await el("data").inputValue(), "");
      await el("range").selectOption("7");
      assert.equal(await page.locator("#stats b").first().innerText(), "1");

      assert.deepEqual(errors, []);
      console.log("Browser checks passed at width", width);
    }
  } finally {
    await browser.close();
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
