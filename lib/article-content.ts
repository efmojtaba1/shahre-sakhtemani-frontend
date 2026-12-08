/**
 * ابزارهای مشترک متن مقاله (ادمین و بلاگ) — بدون React.
 *
 * بعد از مهاجرت ویرایشگر مقاله به TipTap، محتوای مقالات جدید HTML است و
 * مقالات قدیمی همان مارک‌داون سبک خودمان (## / ### / "- ")؛ این ماژول هر دو
 * شکل را تشخیص می‌دهد تا رندر سایت و شمارش‌ها یک مسیر واحد داشته باشند.
 */

const HTML_CONTENT_PATTERN =
  /<\/?(p|h2|h3|h4|ul|ol|li|blockquote|strong|em|br)\b[^>]*>/i;

/** آیا محتوا HTML ادیتور است یا مارک‌داون قدیمی؟ */
export function isArticleHtml(content: string): boolean {
  return HTML_CONTENT_PATTERN.test(content);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * مارک‌داون سبک قدیم را به HTML قابل ویرایش در TipTap تبدیل می‌کند.
 * فقط برای باز کردن مقالات قدیمی در ادیتور؛ محتوای ذخیره‌شده دست نمی‌خورد
 * مگر کاربر ویرایش و ذخیره کند.
 */
export function articleMarkdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html: string[] = [];
  const para: string[] = [];
  const list: string[] = [];
  const flush = () => {
    if (para.length) {
      html.push(
        `<p>${para.splice(0).map(escapeHtml).join("<br>")}</p>`
      );
    }
    if (list.length) {
      html.push(
        `<ul>${list
          .splice(0)
          .map((item) => `<li><p>${escapeHtml(item)}</p></li>`)
          .join("")}</ul>`
      );
    }
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) flush();
    else if (line.startsWith("## ")) {
      flush();
      html.push(`<h2>${escapeHtml(line.slice(3).trim())}</h2>`);
    } else if (line.startsWith("### ")) {
      flush();
      html.push(`<h3>${escapeHtml(line.slice(4).trim())}</h3>`);
    } else if (line.startsWith("- ")) {
      if (para.length) flush();
      list.push(line.slice(2).trim());
    } else {
      if (list.length) flush();
      para.push(line);
    }
  }
  flush();
  return html.join("");
}

/** متن سادهٔ محتوا — برای شمارش کلمه، توضیحات متا و خلاصهٔ کارت‌ها */
export function articleContentText(content: string): string {
  if (!content) return "";
  if (!isArticleHtml(content)) {
    return content.replace(/^[ \t]*(#{2,3}|-) /gm, "");
  }
  return content
    .replace(/<(br|\/p|\/h[1-6]|\/li|\/blockquote)[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** ادیتور خالی معمولاً «<p></p>» می‌دهد — اینجا خالی حساب می‌شود */
export function articleContentIsEmpty(content: string): boolean {
  return articleContentText(content).trim().length === 0;
}

export function articleContentWordCount(content: string): number {
  const text = articleContentText(content).trim();
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}

/** تیترهای H2 — فهرست مطالب سایت و شمارش «بخش» فرم ادمین */
export function articleContentH2s(content: string): string[] {
  if (!content) return [];
  if (!isArticleHtml(content)) {
    return content
      .split("\n")
      .filter((line) => line.startsWith("## "))
      .map((line) => line.slice(3).trim())
      .filter(Boolean);
  }
  const out: string[] = [];
  const re = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(content))) {
    const text = match[1].replace(/<[^>]+>/g, "").trim();
    if (text) out.push(text);
  }
  return out;
}

/** خلاصهٔ یک‌خطی برای کارت/متا — بدون تگ و فاصله‌های تکراری */
export function articleContentExcerpt(content: string, limit = 160): string {
  const text = articleContentText(content).replace(/\s+/g, " ").trim();
  if (!text) return "";
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

/**
 * خطوطی که در محتوا به‌صورت «پاراگراف‌های پشت‌سرهم با یک کد درون‌خطی» ذخیره شده‌اند را به
 * یک بلوک کد واقعی (`<pre><code>`) تبدیل می‌کند تا پس‌زمینه یکدست و دکمهٔ کپی داشته باشد.
 * پاراگراف‌های خالی بین خطوط نادیده گرفته و هنگام ادغام حذف می‌شوند؛ متن عادی دست نمی‌خورد.
 */
export function mergeInlineCodeLines(html: string): string {
  if (!html || !html.includes("<code") || typeof DOMParser === "undefined") return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  /** اگر کل محتوای بلوک فقط کد (و br) باشد، خط‌هایش را برمی‌گرداند */
  const codeLinesOf = (el: Element): string[] | null => {
    const lines: string[] = [];
    for (const child of [...el.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        if ((child.textContent ?? "").trim()) return null;
        continue;
      }
      if (!(child instanceof Element)) return null;
      if (child.tagName === "BR") continue;
      if (child.tagName === "CODE") {
        const text = child.textContent ?? "";
        // کد خالی (فقط br) خط حساب نمی‌شود
        if (!text.trim() && [...child.querySelectorAll("*")].every((g) => g.tagName === "BR")) continue;
        lines.push(text);
        continue;
      }
      return null;
    }
    return lines.length ? lines : null;
  };
  /** پاراگراف کاملاً خالی (فقط br یا فاصله) */
  const isEmptyBlock = (el: Element): boolean => {
    if ((el.textContent ?? "").trim()) return false;
    return [...el.querySelectorAll("*")].every((child) => child.tagName === "BR");
  };
  let parts: Element[] = [];
  let lines: string[] = [];
  let pendingGaps: Element[] = [];
  const flush = () => {
    if (lines.length >= 2) {
      const pre = doc.createElement("pre");
      const code = doc.createElement("code");
      code.textContent = lines.join("\n");
      pre.append(code);
      parts[0].replaceWith(pre);
      parts.slice(1).forEach((el) => el.remove());
    }
    parts = [];
    lines = [];
    pendingGaps = [];
  };
  /** فقط بلوک‌های مجاور (خواهر و برادر پشت‌سرهم) با هم ادغام می‌شوند */
  const lastPart = () => (pendingGaps.length ? pendingGaps[pendingGaps.length - 1] : parts[parts.length - 1]);
  for (const el of [...doc.body.querySelectorAll("p, div")]) {
    if (el.closest("pre")) continue;
    const linked = parts.length > 0 && lastPart()?.nextElementSibling === el;
    const elLines = codeLinesOf(el);
    if (elLines) {
      if (linked) {
        parts.push(...pendingGaps);
      } else {
        flush();
      }
      pendingGaps = [];
      parts.push(el);
      lines.push(...elLines);
      continue;
    }
    if (isEmptyBlock(el) && linked) {
      pendingGaps.push(el);
      continue;
    }
    flush();
  }
  flush();
  return doc.body.innerHTML;
}
