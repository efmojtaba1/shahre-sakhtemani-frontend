import { Extension, Mark } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { digitScriptForContext } from "@/lib/i18n/format";

export const FONT_SIZES = ["12px", "14px", "16px", "18px", "20px", "24px", "30px"] as const;

/** انواع مارکر لیست گلوله‌ای — dash/check با counter-style در globals.css تعریف شده‌اند */
export const BULLET_LIST_STYLES = [
  { value: "disc", label: "● بالت" },
  { value: "circle", label: "○ دایره" },
  { value: "square", label: "■ مربع" },
  { value: "dash", label: "– دش" },
  { value: "check", label: "✓ تیک" },
] as const;

/** انواع شماره‌گذاری لیست شماره‌دار — fa-numeric اعداد فارسی است */
export const ORDERED_LIST_STYLES = [
  { value: "fa-numeric", label: "۱ ۲ ۳" },
  { value: "decimal", label: "1 2 3" },
  { value: "lower-alpha", label: "a b c" },
  { value: "upper-alpha", label: "A B C" },
  { value: "lower-roman", label: "i ii iii" },
  { value: "fa-alpha", label: "ا ب ج" },
] as const;

/** ارتفاع خط برای بلوک‌های متنی — در بلاگ با regex محدود سانیتایز می‌شود */
export const LineHeight = Extension.create({
  name: "lineHeight",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading", "codeBlock"],
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element: HTMLElement) => element.style.lineHeight || null,
            renderHTML: (attributes: Record<string, unknown>) =>
              attributes.lineHeight ? { style: `line-height: ${attributes.lineHeight}` } : {},
          },
          spaceBefore: {
            default: null,
            parseHTML: (element: HTMLElement) => element.style.marginTop || null,
            renderHTML: (attributes: Record<string, unknown>) =>
              attributes.spaceBefore ? { style: `margin-top: ${attributes.spaceBefore}` } : {},
          },
          spaceAfter: {
            default: null,
            parseHTML: (element: HTMLElement) => element.style.marginBottom || null,
            renderHTML: (attributes: Record<string, unknown>) =>
              attributes.spaceAfter ? { style: `margin-bottom: ${attributes.spaceAfter}` } : {},
          },
          fontSize: {
            default: null,
            parseHTML: (element: HTMLElement) => element.style.fontSize || null,
            renderHTML: (attributes: Record<string, unknown>) =>
              attributes.fontSize ? { style: `font-size: ${attributes.fontSize}` } : {},
          },
        },
      },
    ];
  },
});

/** جهت بلوک متن (RTL/LTR) روی پاراگراف/تیتر/بلوک کد */
export const TextDirection = Extension.create({
  name: "textDirection",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading", "codeBlock", "blockquote", "bulletList", "orderedList", "listItem"],
        attributes: {
          dir: {
            default: null,
            parseHTML: (element: HTMLElement) => element.getAttribute("dir"),
            renderHTML: (attributes: Record<string, unknown>) =>
              attributes.dir ? { dir: attributes.dir } : {},
          },
        },
      },
    ];
  },
});

/** تب در ادیتور: ۴ کاراکتر تورفتگی - داخل جدول و لیست مثل ورد جابه‌جایی خانه/سطح */
export const TabIndent = Extension.create({
  name: "tabIndent",
  addKeyboardShortcuts() {
    /** حذف حداکثر ۴ فاصله (معمولی/نشکن) یا تب قبل از مکان‌نما */
    const outdent = () => {
      const { state } = this.editor;
      const { from, empty } = state.selection;
      if (!empty) return false;
      const $from = state.doc.resolve(from);
      const textBefore = $from.parent.textBetween(
        Math.max(0, $from.parentOffset - 4),
        $from.parentOffset,
        undefined,
        "\ufffc",
      );
      const match = textBefore.match(/[ \u00a0\t]+$/);
      if (!match) return false;
      return this.editor.commands.deleteRange({ from: from - match[0].length, to: from });
    };
    return {
      Tab: () => {
        if (this.editor.isActive("table")) return this.editor.commands.goToNextCell();
        if (this.editor.isActive("listItem")) return this.editor.commands.sinkListItem("listItem");
        // در بلوک کد فاصلهٔ معمولی؛ در بقیهٔ متن فاصلهٔ نشکن تا تورفتگی در HTML هم دیده شود
        // متن مستقیم (نه رشته) درج می‌شود وگرنه رشتهٔ فقط-فاصله به‌عنوان HTML خالی تجزیه می‌شود
        const spaces = this.editor.isActive("codeBlock") ? "    " : "\u00a0\u00a0\u00a0\u00a0";
        return this.editor.commands.insertContent(this.editor.state.schema.text(spaces));
      },
      "Shift-Tab": () => {
        if (this.editor.isActive("table")) return this.editor.commands.goToPreviousCell();
        if (this.editor.isActive("listItem")) return this.editor.commands.liftListItem("listItem");
        return outdent();
      },
    };
  },
});

/**
 * ارقام هنگام تایپ: مرورگر زبان کیبورد را نمی‌بیند، پس متن اطراف مکان‌نما ملاک است
 * (مثل تنظیم Context در ورد): نزدیک‌ترین حرف/رقم قبل از مکان‌نما، اگر نبود بعد از آن،
 * و اگر بلوک خالی بود جهت همان بلوک/ادیتور تعیین می‌کند. در بافت فارسی ارقام انگلیسی
 * تایپ‌شده فارسی درج می‌شوند؛ در بافت انگلیسی انگلیسی می‌مانند و داخل بلوک کد هرگز
 * تبدیل نمی‌شوند.
 */
export const DigitStyle = Extension.create<{ getLocale: () => string }>({
  name: "digitStyle",
  addOptions() {
    return { getLocale: () => "fa" };
  },
  addProseMirrorPlugins() {
    const getLocale = this.options.getLocale;
    return [
      new Plugin({
        props: {
          handleTextInput(view, from, to, text) {
            if (getLocale() !== "fa") return false;
            if (!/^[0-9]+$/.test(text)) return false;
            const { $from } = view.state.selection;
            if ($from.parent.type.name === "codeBlock") return false;
            const before = $from.parent.textBetween(0, $from.parentOffset, undefined, "\ufffc");
            const after = $from.parent.textBetween(
              $from.parentOffset,
              $from.parent.content.size,
              undefined,
              "\ufffc",
            );
            const dir =
              ($from.parent.attrs.dir as string | null) ?? view.dom.getAttribute("dir");
            const script = digitScriptForContext(before, after, dir === "ltr" ? "ltr" : "rtl");
            if (script !== "fa") return false;
            const persian = text.replace(/[0-9]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
            view.dispatch(view.state.tr.insertText(persian, from, to));
            return true;
          },
        },
      }),
    ];
  },
});

/** زیرنویس و بالانویس متنی (sub/sup) که همدیگر را حذف می‌کنند */
export const Subscript = Mark.create({
  name: "subscript",
  excludes: "superscript",
  parseHTML() {
    return [{ tag: "sub" }];
  },
  renderHTML() {
    return ["sub", 0];
  },
});

export const Superscript = Mark.create({
  name: "superscript",
  excludes: "subscript",
  parseHTML() {
    return [{ tag: "sup" }];
  },
  renderHTML() {
    return ["sup", 0];
  },
});

/** Enter در عنوان آکاردئون: باز کردن آکاردئون و انتقال کرسر به محتوای آن */
