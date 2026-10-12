const fs = require("fs");
const path = require("path");
const npxCache = path.join(process.env.LOCALAPPDATA, "npm-cache", "_npx");
let pwPath = null;
for (const dir of fs.readdirSync(npxCache)) {
  const c = path.join(npxCache, dir, "node_modules", "playwright-core");
  if (fs.existsSync(c)) { pwPath = c; break; }
}
const { chromium } = require(pwPath);

const tab = process.argv[2];

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`http://localhost:3003/admin?tab=${tab}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);

  const out = await page.evaluate(() => {
    const sc = document.querySelector(".admin-list-scroller-hidden");
    if (!sc) return { url: location.href.slice(-70), hasScroller: false };
    const sr = sc.getBoundingClientRect();
    const table = sc.querySelector("table");
    if (!table) return { url: location.href.slice(-70), hasScroller: true, error: "no table" };
    const tbody = table.querySelector("tbody");
    if (!tbody) return { url: location.href.slice(-70), hasScroller: true, error: "no tbody" };
    const rows = Array.from(tbody.querySelectorAll("tr")).filter(r => r.getBoundingClientRect().height > 0);
    if (rows.length === 0) return { url: location.href.slice(-70), hasScroller: true, error: "no rows" };

    let lastRow = rows[0], lastBottom = rows[0].getBoundingClientRect().bottom;
    for (const r of rows) {
      const rr = r.getBoundingClientRect();
      if (rr.bottom <= sr.bottom + 0.5) { lastRow = r; lastBottom = rr.bottom; }
      else break;
    }
    const r1 = rows[0].getBoundingClientRect();
    const r2 = rows.length > 1 ? rows[1].getBoundingClientRect() : null;
    const thead = table.querySelector("thead");
    const th = thead ? thead.getBoundingClientRect() : null;

    return {
      url: location.href.slice(-70),
      hasScroller: true,
      rowCount: rows.length,
      scrollerBottom: Math.round(sr.bottom * 10) / 10,
      theadH: th ? Math.round(th.height * 10) / 10 : 0,
      firstRowH: Math.round(r1.height * 10) / 10,
      rowDelta: r2 ? Math.round((r2.top - r1.top) * 10) / 10 : 0,
      lastRowBottom: Math.round(lastBottom * 10) / 10,
      gap: Math.round((sr.bottom - lastBottom) * 10) / 10,
      snapped: sc.classList.contains("admin-list-rows-snapped"),
      rowVar: sc.style.getPropertyValue("--admin-list-row-height"),
      hdrVar: sc.style.getPropertyValue("--admin-list-header-height"),
    };
  });
  console.log(JSON.stringify(out));
  await browser.close();
})().catch(e => console.error("ERR:", e.message));
