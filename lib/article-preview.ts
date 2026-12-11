/**
 * پیش‌نمایش مقاله در تب جداگانه — بدون روت و بدون وابستگی به وضعیت سرور.
 * HTML ادیتور سبک پاک‌سازی می‌شود و با استایل نزدیک به صفحهٔ بلاگ رندر می‌شود.
 */

import { enhanceCodeBlocks } from "@/lib/code-copy";
import { mergeInlineCodeLines } from "@/lib/article-content";

const ALLOWED_IFRAME_HOSTS = [
  "www.youtube.com",
  "youtube.com",
  "www.youtube-nocookie.com",
  "www.aparat.com",
  "aparat.com",
];

const PREVIEW_STYLES = `
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #f8f8fb; color: #303042; font-family: Vazirmatn, Tahoma, sans-serif; line-height: 1.9; }
  .preview-bar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 20px; background: #22247c; color: #fff; font-size: 13px; }
  .preview-bar button { cursor: pointer; border: 1px solid rgba(255,255,255,.5); background: transparent; color: #fff; border-radius: 10px; padding: 4px 14px; font: inherit; }
  .preview-note { opacity: .8; font-size: 11px; }
  .wrap { max-width: 900px; margin: 24px auto; padding: 0 16px 48px; }
  .card { background: #fff; border-radius: 24px; padding: 32px; box-shadow: 0 2px 10px rgba(48,48,66,.06); }
  h1.title { margin: 0 0 18px; font-size: 26px; line-height: 1.6; color: #303042; }
  .cover { width: 100%; border-radius: 20px; margin-bottom: 22px; display: block; }
  .article h2 { color: #303042; margin: 1.75rem 0 .75rem; font-size: 1.125rem; font-weight: 700; }
  .article h3 { color: #303042; margin: 1.25rem 0 .5rem; font-size: 1rem; font-weight: 700; }
  .article h4 { color: #303042; margin: 1rem 0 .5rem; font-size: .95rem; font-weight: 700; }
  .article p { color: #5a5a76; margin: 0 0 1.25rem; font-size: 15px; line-height: 2; }
  @counter-style fa-numeric { system: numeric; symbols: "۰" "۱" "۲" "۳" "۴" "۵" "۶" "۷" "۸" "۹"; }
  @counter-style dash { system: cyclic; symbols: "–"; suffix: " "; }
  @counter-style check { system: cyclic; symbols: "✓"; suffix: " "; }
  .article ul, .article ol { color: #5a5a76; margin: 0 0 1.25rem; padding-inline-start: 1.5rem; font-size: 15px; line-height: 2; }
  .article ol { list-style-type: fa-numeric; }
  .article li { margin-bottom: .375rem; }
  .article blockquote { border-inline-start: 4px solid #ffbd5c; color: #5a5a76; margin: 0 0 1.25rem; padding-inline-start: 1rem; }
  .article a { color: #5a57d6; text-decoration: underline; }
  .article strong { color: #303042; }
  .article mark { background: #ffe9b8; border-radius: .25em; padding: 0 .15em; }
  .article code { direction: ltr; unicode-bidi: isolate; background: #27272a; color: #e4e4e7; border-radius: .375rem; padding: .1em .35em; font-family: "Fira Code", ui-monospace, Consolas, monospace; font-size: .875em; }
  .article pre { direction: ltr; text-align: left; width: fit-content; max-width: 100%; margin-right: auto; margin-left: 0; background: #27272a; color: #e4e4e7; border-radius: 16px; padding: 16px; overflow-x: auto; font-size: 13px; line-height: 1.4; }
  .article pre code, .article pre code * { font-size: inherit !important; line-height: inherit !important; }
  .article pre code { background: transparent; padding: 0; color: inherit; }
  .article pre[dir="rtl"] { direction: rtl; text-align: right; }
  .article pre[dir="ltr"] { direction: ltr; text-align: left; }
  .article hr { border: 0; border-top: 1px solid #c9c9e2; margin: 1.75rem 0; }
  .article img { border-radius: 16px; max-width: 100%; height: auto; margin-bottom: 1.25rem; }
  .article table { border-collapse: collapse; width: 100%; margin-bottom: 1.25rem; font-size: 14px; display: table; table-layout: fixed; }
  .article table[style*="margin"] { display: table; width: auto; max-width: 100%; }
  .article th, .article td { border: 1px solid #c9c9e2; text-align: start; vertical-align: top; padding: .375rem .5rem; }
  .article td p, .article th p { margin-block: .375rem; font-size: inherit; }
  .article tr.article-row-compact td, .article tr.article-row-compact th { padding-block: 0; vertical-align: middle; overflow: hidden; }
  .article tr.article-row-compact td p, .article tr.article-row-compact th p { margin-block: 0; line-height: 1.15; }
  .article th { background: #f8f8fb; color: #303042; font-weight: 700; }
  /* جدول: گوشه‌های کرو و بوردرهای حذف‌شده - هماهنگ با ادیتور و صفحهٔ بلاگ */
  .article table[data-radius] { border-collapse: separate; border-spacing: 0; border: 1px solid #c9c9e2; border-radius: 12px; }
  .article table[data-radius] tr:first-child > *:first-child { border-start-start-radius: 11px; }
  .article table[data-radius] tr:first-child > *:last-child { border-start-end-radius: 11px; }
  .article table[data-radius] tr:last-child > *:first-child { border-end-start-radius: 11px; }
  .article table[data-radius] tr:last-child > *:last-child { border-end-end-radius: 11px; }
  .article table[data-radius] th, .article table[data-radius] td { border: 0; border-inline-end: 1px solid #c9c9e2; border-block-end: 1px solid #c9c9e2; }
  .article table[data-radius] tr > *:last-child { border-inline-end-width: 0; }
  .article table[data-radius] tr:last-child > * { border-block-end-width: 0; }
  .article table[data-radius][data-borders~="top"] { border-top-width: 0; border-top-left-radius: 0; border-top-right-radius: 0; }
  .article table[data-radius][data-borders~="bottom"] { border-bottom-width: 0; border-bottom-left-radius: 0; border-bottom-right-radius: 0; }
  .article table[data-radius][data-borders~="right"] { border-right-width: 0; border-top-right-radius: 0; border-bottom-right-radius: 0; }
  .article table[data-radius][data-borders~="left"] { border-left-width: 0; border-top-left-radius: 0; border-bottom-left-radius: 0; }
  .article table[data-radius][data-borders~="vertical"] tr > * { border-inline-end-width: 0 !important; }
  .article table[data-radius][data-borders~="horizontal"] tr > * { border-block-end-width: 0 !important; }
  .article table[data-borders~="top"] tr:first-child > * { border-top-width: 0 !important; }
  .article table[data-borders~="bottom"] tr:last-child > * { border-bottom-width: 0 !important; }
  .article table[data-borders~="right"]:dir(rtl) tr > *:first-child { border-right-width: 0 !important; }
  .article table[data-borders~="right"]:dir(ltr) tr > *:last-child { border-right-width: 0 !important; }
  .article table[data-borders~="left"]:dir(rtl) tr > *:last-child { border-left-width: 0 !important; }
  .article table[data-borders~="left"]:dir(ltr) tr > *:first-child { border-left-width: 0 !important; }
  .article table[data-borders~="vertical"] tr > *:not(:first-child) { border-right-width: 0 !important; }
  .article table[data-borders~="vertical"] tr > *:not(:last-child) { border-left-width: 0 !important; }
  .article table[data-borders~="horizontal"] tr:not(:first-child) > * { border-top-width: 0 !important; }
  .article table[data-borders~="horizontal"] tr:not(:last-child) > * { border-bottom-width: 0 !important; }
  .article ul[data-type="taskList"] { padding-inline-start: 0; list-style: none; }
  .article ul[data-type="taskList"] li { display: flex; align-items: flex-start; gap: .5rem; }
  .article li:has(> p[style*="text-align: center"]) { list-style-position: inside; text-align: center; }
  .article li:has(> p[style*="text-align: center"]) > p { display: inline; }
  .article ul:has(> li > p):not(:has(> li > p:not([style*="text-align: center"]))),
  .article ol:has(> li > p):not(:has(> li > p:not([style*="text-align: center"]))) { padding-inline-start: 0; }
  .article ul[data-type="taskList"] li:has(> div > p[style*="text-align: center"]) { justify-content: center; }
  .article li:has(> p[style*="text-align: left"]):dir(rtl) { direction: ltr; list-style-position: inside; text-align: left; }
  .article li:has(> p[style*="text-align: right"]):dir(ltr) { direction: rtl; list-style-position: inside; text-align: right; }
  .article li:has(> p[style*="text-align: left"]):dir(rtl) > p, .article li:has(> p[style*="text-align: right"]):dir(ltr) > p { display: inline; }
  .article ul[data-type="taskList"] li:has(> div > p[style*="text-align: left"]):dir(rtl),
  .article ul[data-type="taskList"] li:has(> div > p[style*="text-align: right"]):dir(ltr) { flex-direction: row-reverse; }
  .article ul[data-type="taskList"] li:has(> div > p[style*="text-align: center"]) > div { flex: 0 1 auto; }
  .article details { border: 1px solid #c9c9e2; border-radius: 12px; padding: .5rem .75rem; margin: .75rem 0; }
  .article summary { cursor: pointer; font-weight: 700; color: #303042; }
  .article details > div[data-type="detailsContent"] { padding-top: .5rem; padding-inline-start: 1.25rem; }
  .article details > div[data-type="detailsContent"] > p { padding-inline-start: 1.25rem; }
  .article [data-video-embed] iframe { width: 100%; aspect-ratio: 16 / 9; height: auto; border: 0; border-radius: 12px; }
  .empty { color: #70708f; text-align: center; padding: 40px 0; }
  .article pre { position: relative; }
  .code-block-copy {
    position: absolute; top: 6px; right: 6px; display: flex; align-items: center; justify-content: center;
    width: 24px; height: 24px; padding: 0; border: 0; border-radius: 6px;
    background: rgba(255 255 255 / 0.12); color: #e4e4e7; cursor: pointer;
    opacity: 0.7; transition: opacity .15s, background .15s;
  }
  .code-block-copy:hover { opacity: 1; background: rgba(255 255 255 / 0.2); }
  .code-block-copy.is-copied { color: #4ade80; }
`;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[char] ?? char;
  });
}

/** پاک‌سازی سبک HTML ادیتور برای پیش‌نمایش: اسکریپت، رویدادها، javascript: و iframe غیرمجاز حذف می‌شوند */
export function sanitizeArticlePreviewHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script, style, link, meta, object, embed").forEach((el) => el.remove());
  doc.querySelectorAll("iframe").forEach((el) => {
    const src = el.getAttribute("src") ?? "";
    try {
      const host = new URL(src, window.location.href).hostname;
      if (!ALLOWED_IFRAME_HOSTS.includes(host)) el.remove();
    } catch {
      el.remove();
    }
  });
  doc.querySelectorAll("*").forEach((el) => {
    for (const attr of [...el.attributes]) {
      if (attr.name.toLowerCase().startsWith("on") || /^\s*javascript:/i.test(attr.value)) {
        el.removeAttribute(attr.name);
      }
    }
  });
  return doc.body.innerHTML;
}

export interface ArticlePreviewOptions {
  title: string;
  html: string;
  coverUrl?: string | null;
}

/** سند کامل HTML پیش‌نمایش — خالص و قابل تست */
export function buildArticlePreviewDocument({
  title,
  html,
  coverUrl,
}: ArticlePreviewOptions): string {
  const safeTitle = escapeHtml(title.trim() || "بدون عنوان");
  const safeCover =
    coverUrl && /^(https?:\/\/|\/)/i.test(coverUrl) ? escapeHtml(coverUrl) : null;
  const body = mergeInlineCodeLines(sanitizeArticlePreviewHtml(html));
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>پیش‌نمایش — ${safeTitle}</title>
<style>${PREVIEW_STYLES}</style>
</head>
<body>
<div class="preview-bar">
  <span>پیش‌نمایش مقاله <span class="preview-note">(آنچه تا اینجا نوشته شده)</span></span>
  <button type="button" onclick="window.close()">بستن</button>
</div>
<div class="wrap">
  <div class="card">
    <h1 class="title">${safeTitle}</h1>
    ${safeCover ? `<img class="cover" src="${safeCover}" alt="">` : ""}
    <div class="article">${body || '<p class="empty">هنوز متنی نوشته نشده است.</p>'}</div>
  </div>
</div>
</body>
</html>`;
}

/** باز کردن پیش‌نمایش در تب جدید */
export function openArticlePreview(options: ArticlePreviewOptions): void {
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.open();
  win.document.write(buildArticlePreviewDocument(options));
  win.document.close();
  const article = win.document.querySelector(".article");
  if (article) enhanceCodeBlocks(article, win);
}
