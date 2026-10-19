// این اسکریپت مستقل CommonJS است و با `node fixStep3.js` اجرا می‌شود.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require("fs");

// --- AccountShell.tsx: حذف سفارش‌ها و کیف پول از منوی سایدبار/موبایل ---
let shPath = "features/account/AccountShell.tsx";
let sh = fs.readFileSync(shPath, "utf8");
let beforeSh = sh.length;

sh = sh.replace(
  '  { href: "/account/orders", label: "سفارش\u200cها", icon: <OrdersIcon /> },\n',
  ""
);
sh = sh.replace(
  '  { href: "/account/wallet", label: "کیف پول", icon: <WalletIcon /> },\n',
  ""
);

fs.writeFileSync(shPath, sh);
console.log("AccountShell.tsx:", beforeSh - sh.length, "bytes removed");
console.log("سفارش‌ها refs:", (sh.match(/سفارش\u200cها/g) || []).length);
console.log("کیف پول refs:", (sh.match(/کیف پول/g) || []).length);

// --- page.tsx: حذف بخش کلیدهای عبور از دسکتاپ ---
let pgPath = "app/(account)/account/page.tsx";
let pg = fs.readFileSync(pgPath, "utf8");

// حذف کل بخش "کلیدهای عبور" از دسکتاپ
pg = pg.replace(
  /        <div className="mt-4 rounded-2xl bg-white p-5 shadow-sm">\n          <p className="mb-1 text-sm font-bold text-ink">\n            کلیدهای عبور \(Passkey\)\n          <\/p>\n[\s\S]*?\n        <\/div>\n/,
  ""
);

fs.writeFileSync(pgPath, pg);
console.log("page.tsx:", "Passkey section removed");
console.log("Passkey refs in page:", (pg.match(/کلیدهای عبور/g) || []).length);
