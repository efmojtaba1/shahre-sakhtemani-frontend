// پروب ساده HTTP: navigation + evaluate از طریق /json/List
// راه‌حل: استفاده از Target.createTarget و سپس evaluate با fetch از طریق CDP HTTP
// اما Runtime.evaluate نیاز به WebSocket دارد. به جای آن از console.log و
// جمع‌آوری لاگ‌ها استفاده می‌کنیم... در واقع ساده‌ترین راه: استفاده از
// page.evaluate با Playwright که در cache است.
const { execSync } = require("child_process");

// playwright-core در npm cache وجود دارد — مسیر آن را پیدا می‌کنیم
const fs = require("fs");
const path = require("path");

const npxCache = path.join(process.env.LOCALAPPDATA, "npm-cache", "_npx");
let pwPath = null;
if (fs.existsSync(npxCache)) {
  for (const dir of fs.readdirSync(npxCache)) {
    const candidate = path.join(npxCache, dir, "node_modules", "playwright-core");
    if (fs.existsSync(candidate)) { pwPath = candidate; break; }
  }
}
if (!pwPath) {
  console.error("playwright-core not found");
  process.exit(1);
}
console.log("playwright-core at:", pwPath);

const { chromium } = require(pwPath);

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  const tabs = ["categories", "tags", "brands", "attributes"];
  const results = [];
  for (const tab of tabs) {
    await page.goto(`http://localhost:3003/admin?tab=${tab}`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(2500);

    const out = await page.evaluate(() => {
      const scroller = document.querySelector(".admin-list-scroller-hidden");
      if (!scroller) return { error: "scroller not found", url: location.href };
      const sr = scroller.getBoundingClientRect();
      const table = scroller.querySelector("table");
      if (!table) return { error: "table not found" };
      const tbody = table.querySelector("tbody");
      if (!tbody) return { error: "tbody not found" };
      const rows = Array.from(tbody.querySelectorAll("tr")).filter(r => r.getBoundingClientRect().height > 0);
      if (rows.length === 0) return { error: "no rows", url: location.href };

      // آخرین ردیف کاملاً قابل مشاهده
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
        url: location.href,
        rowCount: rows.length,
        scrollerBottom: Math.round(sr.bottom * 10) / 10,
        theadHeight: th ? Math.round(th.height * 10) / 10 : 0,
        firstRowH: Math.round(r1.height * 10) / 10,
        rowDelta: r2 ? Math.round((r2.top - r1.top) * 10) / 10 : 0,
        lastRowBottom: Math.round(lastBottom * 10) / 10,
        gap: Math.round((sr.bottom - lastBottom) * 10) / 10,
        snapped: scroller.classList.contains("admin-list-rows-snapped"),
        rowVar: scroller.style.getPropertyValue("--admin-list-row-height"),
        hdrVar: scroller.style.getPropertyValue("--admin-list-header-height"),
      };
    });
    console.log(`${tab}:`, JSON.stringify(out));
    results.push({ tab, ...out });
  }

  console.log("\n=== SUMMARY ===");
  for (const r of results) {
    if (r.error) { console.log(`${r.tab}: ERROR ${r.error}`); continue; }
    console.log(`${r.tab}: gap=${r.gap} tangent=${Math.abs(r.gap) < 2}`);
  }
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
