import { describe, expect, it } from "vitest";
import {
  articleContentExcerpt,
  articleContentH2s,
  articleContentIsEmpty,
  articleContentText,
  articleContentWordCount,
  articleMarkdownToHtml,
  isArticleHtml,
} from "@/lib/article-content";

describe("isArticleHtml", () => {
  it("HTML ادیتور را از مارک‌داون قدیمی تشخیص می‌دهد", () => {
    expect(isArticleHtml("<p>سلام</p>")).toBe(true);
    expect(isArticleHtml("## تیتر\nمتن")).toBe(false);
  });
});

describe("articleMarkdownToHtml", () => {
  it("تیتر و لیست را به HTML تبدیل می‌کند", () => {
    expect(articleMarkdownToHtml("## تیتر")).toBe("<h2>تیتر</h2>");
    expect(articleMarkdownToHtml("- یک\n- دو")).toBe(
      "<ul><li><p>یک</p></li><li><p>دو</p></li></ul>",
    );
  });

  it("پاراگراف چندخطی را با br به هم می‌چسباند", () => {
    expect(articleMarkdownToHtml("خط اول\nخط دوم")).toBe("<p>خط اول<br>خط دوم</p>");
  });

  it("کاراکترهای HTML را escape می‌کند", () => {
    expect(articleMarkdownToHtml("<b>خام</b>")).toBe("<p>&lt;b&gt;خام&lt;/b&gt;</p>");
  });
});

describe("articleContentText", () => {
  it("تگ‌های HTML را حذف می‌کند و بلوک‌ها را جدا می‌کند", () => {
    expect(articleContentText("<p>سلام</p><h2>تیتر</h2>").trim()).toBe("سلام تیتر");
  });

  it("مارکرهای مارک‌داون را از خطوط حذف می‌کند", () => {
    expect(articleContentText("## تیتر\n- آیتم")).toBe("تیتر\nآیتم");
  });
});

describe("articleContentIsEmpty / WordCount", () => {
  it("ادیتور خالی (<p></p>) را خالی می‌شمارد", () => {
    expect(articleContentIsEmpty("<p></p>")).toBe(true);
    expect(articleContentIsEmpty("<p>متن</p>")).toBe(false);
  });

  it("کلمات متن را می‌شمارد", () => {
    expect(articleContentWordCount("<p>یک دو سه</p>")).toBe(3);
    expect(articleContentWordCount("")).toBe(0);
  });
});

describe("articleContentH2s", () => {
  it("تیترهای H2 را از HTML و مارک‌داون می‌گیرد", () => {
    expect(articleContentH2s("<h2>الف</h2><h2>ب</h2>")).toEqual(["الف", "ب"]);
    expect(articleContentH2s("## الف\nمتن\n## ب")).toEqual(["الف", "ب"]);
  });
});

describe("articleContentExcerpt", () => {
  it("فاصله‌ها را یکدست و متن را کوتاه می‌کند", () => {
    expect(articleContentExcerpt("<p>الف   ب</p>")).toBe("الف ب");
    const long = articleContentExcerpt("x".repeat(20), 10);
    expect(long).toBe("xxxxxxxxxx…");
  });
});
