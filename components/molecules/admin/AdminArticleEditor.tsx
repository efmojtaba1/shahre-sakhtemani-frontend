"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { EditorContent, useEditor } from "@tiptap/react";
import { Editor, Extension, Mark, Node } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { BulletList, OrderedList, TaskItem, TaskList } from "@tiptap/extension-list";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import Highlight from "@tiptap/extension-highlight";
import { BackgroundColor, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { Details, DetailsContent, DetailsSummary } from "@tiptap/extension-details";
import { Emoji, emojis as emojiItems } from "@tiptap/extension-emoji";
import TextAlign from "@tiptap/extension-text-align";
import { NodeSelection, Plugin, PluginKey, Selection } from "@tiptap/pm/state";
import { CellSelection, TableMap, cellAround, columnResizingPluginKey } from "@tiptap/pm/tables";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import CodeBlock from "@tiptap/extension-code-block";
import { articleMarkdownToHtml, isArticleHtml, mergeInlineCodeLines } from "@/lib/article-content";
import { CODE_COPIED_ICON, CODE_COPY_ICON } from "@/lib/code-copy";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { normalizeAmountDigits, toPersianDigits } from "@/lib/i18n/format";
import ThreeDot from "react-loading-indicators/ThreeDot";
import { loaderColor } from "@/lib/loading-indicator";
import { EditorIcon } from "./ArticleEditorIcons";

/**
 * عرض درصدی تصویر/ویدیو: هماندازهٔ خانهٔ دکمه‌اش، عدد با علامت درصد و مثلث‌های کوچک کم/زیاد
 * که کمی از لبه فاصله دارند. عدد کمی به سمت راست (دور از مثلث‌ها) و کمی درشت‌تر و بولد است.
 */
function PercentField({
  value,
  onChange,
  ariaLabel,
  className = "",
}: {
  value: number | null;
  onChange: (value: number) => void;
  ariaLabel: string;
  className?: string;
}) {
  const { locale } = useLocale();
  /** عدد در حال تایپ - تا بِلر کردن همان چیزی که ذخیره شد نمایش داده نشود */
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? (value ? String(value) : "");
  const shown = locale === "fa" ? toPersianDigits(display) : display;
  /** هنگام تایپ، علامت ٪ کنار عدد نمی‌ماند تا تایپ راحت باشد */
  const withUnit = draft === null && shown ? `${shown}٪` : shown;
  const step = (delta: number) => {
    // پیش‌نویس تایپ‌شده کنار برود تا عدد جدید همان لحظه در فیلد دیده شود
    setDraft(null);
    onChange(Math.min(100, Math.max(1, (value ?? 50) + delta)));
  };
  return (
    <span className={`relative col-span-2 flex h-6 w-[3.125rem] min-w-0 items-center ${className}`} title={ariaLabel}>
      <input
        type="text"
        inputMode="numeric"
        dir="ltr"
        aria-label={ariaLabel}
        placeholder="٪"
        className="h-6 w-full min-w-0 rounded border border-gray-200 bg-transparent pl-[14px] pr-[8px] text-center text-[11px] font-semibold leading-none text-zinc-600 dark:border-white/10 dark:text-gray-300"
        value={withUnit}
        onFocus={() => setDraft(display)}
        onChange={(e) => {
          const latin = normalizeAmountDigits(e.target.value).replace(/\D/g, "").slice(0, 3);
          const number = Number(latin);
          if (number >= 1) {
            const clamped = Math.min(100, number);
            setDraft(String(clamped));
            onChange(clamped);
          } else {
            setDraft(latin);
          }
        }}
        onBlur={() => setDraft(null)}
      />
      <span className="absolute inset-y-1 end-1 flex w-[7px] flex-col">
        <button
          type="button"
          tabIndex={-1}
          aria-label="افزایش درصد"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => step(1)}
          className="flex flex-1 items-center justify-center rounded-[2px] text-zinc-400 hover:bg-gray-200/70 hover:text-zinc-600 dark:hover:bg-white/10"
        >
          <svg viewBox="0 0 10 6" className="h-[5px] w-[7px]" aria-hidden="true">
            <path d="M5 0 10 6H0Z" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="کاهش درصد"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => step(-1)}
          className="flex flex-1 items-center justify-center rounded-[2px] text-zinc-400 hover:bg-gray-200/70 hover:text-zinc-600 dark:hover:bg-white/10"
        >
          <svg viewBox="0 0 10 6" className="h-[5px] w-[7px]" aria-hidden="true">
            <path d="M5 6 0 0h10Z" fill="currentColor" />
          </svg>
        </button>
      </span>
    </span>
  );
}
const TOOLBAR_BUTTON_CLASS =
  "flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-0.5 text-xs font-dana text-zinc-500 transition-colors hover:bg-gray-200 hover:text-orange-500 disabled:cursor-pointer disabled:opacity-40 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300";
const TOOLBAR_BUTTON_ACTIVE_CLASS =
  "bg-orange-300/20 text-orange-500 dark:bg-orange-300/10 dark:text-orange-200";

/** خانهٔ جدول با رنگ پس‌زمینه/بوردر اختیاری (در بلاگ سانیتایز می‌شود) */
const CELL_COLOR_ATTRIBUTES = {
  backgroundColor: {
    default: null,
    parseHTML: (element: HTMLElement) => element.style.backgroundColor || null,
  },
  borderColor: {
    default: null,
    parseHTML: (element: HTMLElement) => element.style.borderColor || null,
    // استایلش در رندر ترکیبی نوشته می‌شود؛ خودش نباید attribute جدا بسازد
    renderHTML: () => ({}),
  },
};

/** یک style ترکیبی از رنگ‌ها و ترازبندی — چند attribute جدا آخرین style را بازنویسی می‌کرد */
function renderCellStyle(attributes: Record<string, unknown>) {
  const styles: string[] = [];
  if (attributes.backgroundColor) styles.push(`background-color: ${attributes.backgroundColor}`);
  if (attributes.borderColor) styles.push(`border-color: ${attributes.borderColor}`);
  if (attributes.textAlign) styles.push(`text-align: ${attributes.textAlign}`);
  if (attributes.verticalAlign) styles.push(`vertical-align: ${attributes.verticalAlign}`);
  // ترازبندی بالا/پایین: پدینگ همان سمت کم می‌شود تا ترازبندی به خوبی اعمال شود
  if (attributes.verticalAlign === "top") styles.push("padding-top: 4px");
  if (attributes.verticalAlign === "bottom") styles.push("padding-bottom: 4px");
  return styles.length ? { style: styles.join("; ") } : {};
}

/** ترازبندی متن داخل خانهٔ جدول (افقی و عمودی) */
const CELL_ALIGN_ATTRIBUTES = {
  textAlign: {
    default: null,
    parseHTML: (element: HTMLElement) => element.style.textAlign || null,
    renderHTML: () => ({}),
  },
  verticalAlign: {
    default: null,
    parseHTML: (element: HTMLElement) => element.style.verticalAlign || null,
    renderHTML: () => ({}),
  },
};

const ColoredTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      ...CELL_COLOR_ATTRIBUTES,
      ...CELL_ALIGN_ATTRIBUTES,
      backgroundColor: {
        ...CELL_COLOR_ATTRIBUTES.backgroundColor,
        renderHTML: (attributes) => renderCellStyle(attributes),
      },
    };
  },
});

const ColoredTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      ...CELL_COLOR_ATTRIBUTES,
      ...CELL_ALIGN_ATTRIBUTES,
      backgroundColor: {
        ...CELL_COLOR_ATTRIBUTES.backgroundColor,
        renderHTML: (attributes) => renderCellStyle(attributes),
      },
    };
  },
});

/** ردیف جدول با ارتفاع اختیاری (در بلاگ سانیتایز می‌شود) */
const HeightTableRow = TableRow.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      rowHeight: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.height || null,
        renderHTML: (attributes: Record<string, unknown>) => {
          if (!attributes.rowHeight) return {};
          const raw = String(attributes.rowHeight);
          const px = raw.endsWith("rem") ? parseFloat(raw) * 16 : parseFloat(raw);
          // ردیف کوتاه‌تر از محتوای طبیعی: کلاس فشرده تا ارتفاع تنظیم‌شده واقعاً اعمال شود
          return { style: `height: ${raw}`, ...(px < 48 ? { class: "article-row-compact" } : {}) };
        },
      },
    };
  },
});

/** جدول با رنگ پس‌زمینهٔ اختیاری (در بلاگ سانیتایز می‌شود) */
const ColoredTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      // موقعیت جدول در صفحه: چپ/وسط/راست
      tableAlign: {
        default: null,
        // موقعیت در رندر استایل جدول نوشته می‌شود؛ خودش نباید attribute جدا بسازد
        renderHTML: () => ({}),
        parseHTML: (element: HTMLElement) => {
          const { marginLeft, marginRight } = element.style;
          if (marginLeft === "auto" && marginRight === "auto") return "center";
          if (marginLeft === "auto") return "right";
          if (marginRight === "auto") return "left";
          return null;
        },
      },
      // گوشه‌های کرو و بوردرهای حذف‌شده: data attribute تا در بلاگ هم استایل بگیرند
      borderRadius: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("data-radius"),
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.borderRadius ? { "data-radius": "1" } : {},
      },
      hiddenBorders: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("data-borders"),
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.hiddenBorders ? { "data-borders": attributes.hiddenBorders } : {},
      },
      // یک رندر برای همهٔ استایل‌ها (رنگ پس‌زمینه + موقعیت)
      backgroundColor: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.backgroundColor || null,
        renderHTML: (attributes: Record<string, unknown>) => {
          const styles: string[] = [];
          if (attributes.backgroundColor) {
            styles.push(`background-color: ${attributes.backgroundColor}`);
          }
          if (attributes.tableAlign === "center") {
            styles.push("margin-left: auto; margin-right: auto");
          } else if (attributes.tableAlign === "right") {
            styles.push("margin-left: auto; margin-right: 0");
          } else if (attributes.tableAlign === "left") {
            styles.push("margin-left: 0; margin-right: auto");
          }
          return styles.length ? { style: styles.join("; ") } : {};
        },
      },
    };
  },
});

/** آدرس ویدیو را به آدرس embed یوتیوب/آپارات تبدیل می‌کند */
function toEmbedUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.slice(1);
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (host.endsWith("youtube.com")) {
    if (url.pathname.startsWith("/embed/")) return value;
    const id = url.searchParams.get("v");
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (host.endsWith("aparat.com")) {
    if (url.pathname.includes("/embed/")) return value;
    const id = url.pathname.match(/\/v\/([^/]+)/)?.[1];
    return id ? `https://www.aparat.com/video/video/embed/videohash/${id}/vt/frame` : null;
  }
  return value;
}

/** آیکون پخش روی قاب ویدیو */
const PLAY_ICON =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14Z"/></svg>';

/** تصویر بندانگشتی یوتیوب از آدرس embed */
function youtubeThumbnail(src: string | null): string | null {
  if (!src) return null;
  const match = src.match(/(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)([\w-]{6,})/);
  return match ? `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg` : null;
}

/** آدرس پخش خودکار با کلیک روی دکمهٔ play */
function autoplayUrl(src: string | null): string {
  if (!src) return "";
  try {
    const url = new URL(src, window.location.href);
    if (url.hostname.endsWith("youtube.com") || url.hostname.endsWith("youtube-nocookie.com")) {
      url.searchParams.set("autoplay", "1");
    } else if (url.hostname.endsWith("aparat.com")) {
      url.searchParams.set("autoplay", "true");
    }
    return url.toString();
  } catch {
    return src;
  }
}

/** ویدیوی جاسازی‌شده — خروجی HTML همان iframe است که بلاگ سانیتایز می‌کند */
const VideoEmbed = Node.create({
  name: "videoEmbed",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          element.querySelector("iframe")?.getAttribute("src") ?? null,
      },
      width: {
        default: null,
        parseHTML: (element: HTMLElement) => element.style.width || null,
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.width ? { style: `width: ${attributes.width}` } : {},
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-video-embed]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      {
        "data-video-embed": "",
        class: "video-embed",
        ...(HTMLAttributes.style ? { style: HTMLAttributes.style } : {}),
      },
      [
        "iframe",
        {
          src: HTMLAttributes.src,
          frameborder: "0",
          allow:
            "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
          allowfullscreen: "true",
          loading: "lazy",
        },
      ],
    ];
  },
  addNodeView() {
    return ({ node, editor, getPos }) => {
      let currentNode = node;
      const dom = document.createElement("div");
      dom.className = "video-embed";
      dom.setAttribute("data-video-embed", "");

      const applyWidth = () => {
        const width = currentNode.attrs.width as string | null;
        dom.style.width = width ?? "";
      };
      applyWidth();

      const poster = document.createElement("div");
      poster.className = "video-embed-poster";
      const thumbnail = youtubeThumbnail(node.attrs.src as string | null);
      if (thumbnail) poster.style.backgroundImage = `url("${thumbnail}")`;
      const play = document.createElement("button");
      play.type = "button";
      play.className = "video-embed-play";
      play.setAttribute("aria-label", "پخش ویدیو");
      play.innerHTML = PLAY_ICON;
      poster.append(play);
      dom.append(poster);

      const select = () => {
        const pos = typeof getPos === "function" ? getPos() : undefined;
        if (typeof pos === "number") editor.commands.setNodeSelection(pos);
      };

      poster.addEventListener("mousedown", (event) => {
        if (event.target instanceof Element && event.target.closest(".video-embed-play")) return;
        event.preventDefault();
        select();
      });

      play.addEventListener("click", (event) => {
        event.stopPropagation();
        if (!poster.isConnected) return;
        const iframe = document.createElement("iframe");
        iframe.src = autoplayUrl(currentNode.attrs.src as string | null);
        iframe.setAttribute("frameborder", "0");
        iframe.setAttribute(
          "allow",
          "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        );
        iframe.setAttribute("allowfullscreen", "true");
        poster.replaceWith(iframe);
      });

      /** تغییر عرض از گوشه‌های خود قاب ویدیو (نشانگر مورب دو جهته، بدون مربع دسته) */
      attachCornerResize(
        dom,
        editor,
        () => (typeof getPos === "function" ? getPos() : undefined),
        () => currentNode.attrs
      );

      return {
        dom,
        update(updatedNode) {
          if (updatedNode.type !== node.type) return false;
          currentNode = updatedNode;
          applyWidth();
          return true;
        },
        selectNode() {
          dom.classList.add("is-selected");
        },
        deselectNode() {
          dom.classList.remove("is-selected");
        },
      };
    };
  },
});

/** ایموجی‌های پرکاربرد برای انتخابگر (درج به‌صورت متن ساده) */
/** اندازه‌های فونت ادیتور — مشترک بین لیست انتخاب و دکمه‌های A+/A− */
const FONT_SIZES = ["12px", "14px", "16px", "18px", "20px", "24px", "30px"] as const;

/** انواع مارکر لیست گلوله‌ای — dash/check با counter-style در globals.css تعریف شده‌اند */
const BULLET_LIST_STYLES = [
  { value: "disc", label: "● بالت" },
  { value: "circle", label: "○ دایره" },
  { value: "square", label: "■ مربع" },
  { value: "dash", label: "– دش" },
  { value: "check", label: "✓ تیک" },
] as const;

/** انواع شماره‌گذاری لیست شماره‌دار — fa-numeric اعداد فارسی است */
const ORDERED_LIST_STYLES = [
  { value: "fa-numeric", label: "۱ ۲ ۳" },
  { value: "decimal", label: "1 2 3" },
  { value: "lower-alpha", label: "a b c" },
  { value: "upper-alpha", label: "A B C" },
  { value: "lower-roman", label: "i ii iii" },
  { value: "fa-alpha", label: "ا ب ج" },
] as const;

/** ارتفاع خط برای بلوک‌های متنی — در بلاگ با regex محدود سانیتایز می‌شود */
const LineHeight = Extension.create({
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
const TextDirection = Extension.create({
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
const TabIndent = Extension.create({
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
const DigitStyle = Extension.create<{ getLocale: () => string }>({
  name: "digitStyle",
  addOptions() {
    return { getLocale: () => "fa" };
  },
  addProseMirrorPlugins() {
    const getLocale = this.options.getLocale;
    /** اسکریپت یک کاراکتر: فارسی/عربی، لاتین یا بی‌اثر (فاصله، نقطه، ایموجی…) */
    const scriptOf = (ch: string): "fa" | "en" | null => {
      if (/[\u0600-\u06ff\u0750-\u077f]/u.test(ch)) return "fa";
      if (/[a-z0-9]/i.test(ch)) return "en";
      return null;
    };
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
            let script: "fa" | "en" | null = null;
            for (const ch of [...before].reverse()) {
              script = scriptOf(ch);
              if (script) break;
            }
            if (!script) {
              for (const ch of after) {
                script = scriptOf(ch);
                if (script) break;
              }
            }
            if (!script) {
              const dir = ($from.parent.attrs.dir as string | null) ?? view.dom.getAttribute("dir");
              script = dir === "ltr" ? "en" : "fa";
            }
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
const Subscript = Mark.create({
  name: "subscript",
  excludes: "superscript",
  parseHTML() {
    return [{ tag: "sub" }];
  },
  renderHTML() {
    return ["sub", 0];
  },
});

const Superscript = Mark.create({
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
const AccordionSummary = DetailsSummary.extend({
  content: "inline*",
  addKeyboardShortcuts() {
    return {
      // hardBreak در نود isolating به‌صورت پیش‌فرض کار نمی‌کند
      "Shift-Enter": ({ editor }) => {
        if (editor.state.selection.$from.parent.type.name !== "detailsSummary") return false;
        return editor.commands.insertContent({ type: "hardBreak" });
      },
      Enter: ({ editor }) => {
        const { $from } = editor.state.selection;
        if ($from.parent.type.name !== "detailsSummary") return false;
        for (let depth = $from.depth; depth > 0; depth -= 1) {
          const details = $from.node(depth);
          if (details.type.name !== "details") continue;
          const detailsPos = $from.before(depth);
          const contentPos = detailsPos + details.child(0).nodeSize + 2;
          const dom = editor.view.nodeDOM(detailsPos);
          if (dom instanceof HTMLElement) {
            const toggle = dom.querySelector(":scope > button");
            if (toggle instanceof HTMLElement && !dom.classList.contains("is-open")) {
              toggle.click();
            }
          }
          const { state } = editor;
          editor
            .chain()
            .focus()
            .setTextSelection(Selection.near(state.doc.resolve(contentPos), 1))
            .run();
          return true;
        }
        return false;
      },
    };
  },
});

const EMOJI_PICKER = [
  "😀", "😄", "😁", "😂", "🤣", "😊", "😍", "😎", "🤔", "😅", "🙂", "😉",
  "🥰", "😢", "😭", "😡", "😱", "🤗", "😴", "🤩", "👍", "👎", "👌", "🙏",
  "👏", "💪", "✌️", "🤝", "❤️", "🔥", "⭐", "✨", "✅", "❌", "⚠️", "❓",
  "❗", "💡", "📌", "📎", "🔗", "📞", "📱", "✉️", "📅", "⏰", "💰", "🛒",
  "📦", "🚚", "🏠", "🏗️", "🧱", "🪨", "🔧", "🛠️", "⚙️", "📐", "📏", "📊",
  "📈", "🎯", "🚀", "💯", "🎉", "🎁", "☀️", "🌧️", "❄️", "🌱", "🌳", "🏭",
  "⛽", "🪵", "🚿", "🔌",
] as const;

/** ناحیهٔ گوشهٔ قاب (px) که وقتی موس داخلش می‌رود نشانگر دو جهته می‌شود */
const RESIZE_CORNER_ZONE = 16;

/**
 * اگر موس نزدیک یکی از چهار گوشهٔ قاب باشد، جهت کشیدن (چپ/راست) و نشانگر مورب همان گوشه
 * را برمی‌گرداند: بالا-چپ و پایین-راست ۱۳۵ درجه (nwse)، بالا-راست و پایین-چپ ۴۵ درجه (nesw).
 */
function resizeCornerAt(
  frame: HTMLElement,
  event: MouseEvent
): { side: "left" | "right"; cursor: string } | null {
  const rect = frame.getBoundingClientRect();
  const nearX =
    event.clientX - rect.left <= RESIZE_CORNER_ZONE
      ? "left"
      : rect.right - event.clientX <= RESIZE_CORNER_ZONE
        ? "right"
        : null;
  if (!nearX) return null;
  const nearTop = event.clientY - rect.top <= RESIZE_CORNER_ZONE;
  const nearBottom = rect.bottom - event.clientY <= RESIZE_CORNER_ZONE;
  if (!nearTop && !nearBottom) return null;
  const diagonal = (nearX === "left") === nearTop ? "nwse-resize" : "nesw-resize";
  return { side: nearX, cursor: diagonal };
}

/**
 * تغییر عرض با کشیدن از گوشه‌های خود قاب (بدون مربع دسته روی تصویر):
 * نزدیک هر گوشه نشانگر مورب همان گوشه و از هر گوشه مثل ورد/فتوشاپ قابل کشیدن است.
 */
function attachCornerResize(
  frame: HTMLElement,
  editor: { view: EditorView },
  getPos: () => number | undefined,
  getAttrs: () => Record<string, unknown>
) {
  let dragging = false;

  frame.addEventListener("pointermove", (event) => {
    if (dragging) return;
    frame.style.cursor = resizeCornerAt(frame, event)?.cursor ?? "";
  });

  frame.addEventListener("pointerleave", () => {
    if (dragging) return;
    frame.style.cursor = "";
  });

  frame.addEventListener("pointerdown", (event) => {
    const corner = resizeCornerAt(frame, event);
    if (!corner) return;
    const side = corner.side;
    event.preventDefault();
    event.stopPropagation();
    dragging = true;
    frame.style.cursor = corner.cursor;
    frame.setPointerCapture(event.pointerId);
    const container = editor.view.dom;
    const containerStyle = getComputedStyle(container);
    const containerWidth =
      container.clientWidth -
      Number.parseFloat(containerStyle.paddingLeft) -
      Number.parseFloat(containerStyle.paddingRight);
    const startWidth = frame.getBoundingClientRect().width;
    const startX = event.clientX;
    let percent = Math.round((startWidth / containerWidth) * 100);
    const onMove = (moveEvent: PointerEvent) => {
      /** سمت فیزیکی گوشه تعیین می‌کند کشیدن به کدام جهت عرض را زیاد کند */
      const delta = side === "left" ? startX - moveEvent.clientX : moveEvent.clientX - startX;
      percent = Math.min(100, Math.max(10, Math.round(((startWidth + delta) / containerWidth) * 100)));
      frame.style.width = `${percent}%`;
    };
    const onUp = () => {
      dragging = false;
      frame.style.cursor = "";
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const pos = getPos();
      if (typeof pos === "number") {
        const tr = editor.view.state.tr.setNodeMarkup(pos, undefined, {
          ...getAttrs(),
          width: `${percent}%`,
        });
        editor.view.dispatch(tr);
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  });
}

/** تصویر با عرض اختیاری (درصد) و دستهٔ کشیدن گوشه — در بلاگ به width تبدیل می‌شود */
const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) => element.getAttribute("width"),
        renderHTML: (attributes) =>
          attributes.width ? { width: attributes.width } : {},
      },
    };
  },
  addNodeView() {
    return ({ node, editor, getPos }) => {
      let currentNode = node;
      const wrap = document.createElement("div");
      wrap.className = "image-resize-wrap";
      const img = document.createElement("img");
      wrap.append(img);

      const applyAttrs = () => {
        img.src = (currentNode.attrs.src as string | null) ?? "";
        img.alt = (currentNode.attrs.alt as string | null) ?? "";
        const title = currentNode.attrs.title as string | null;
        if (title) img.title = title;
        wrap.style.width = (currentNode.attrs.width as string | null) ?? "";
      };
      applyAttrs();

      attachCornerResize(
        wrap,
        editor,
        () => (typeof getPos === "function" ? getPos() : undefined),
        () => currentNode.attrs
      );

      return {
        dom: wrap,
        update(updatedNode) {
          if (updatedNode.type !== node.type) return false;
          currentNode = updatedNode;
          applyAttrs();
          return true;
        },
        selectNode() {
          wrap.classList.add("is-selected");
        },
        deselectNode() {
          wrap.classList.remove("is-selected");
        },
      };
    };
  },
});

/** عرض ناحیه‌ای از لبهٔ خانهٔ جدول که گرفتن آن تغییر عرض ستون را شروع می‌کند */
const RESIZE_EDGE_WIDTH = 6;
/** حداقل عرض یک ستون */
const RESIZE_MIN_COLUMN_WIDTH = 25;

/** نزدیک‌ترین خانهٔ جدول (td/th) بالای عنصر هدف موس */
function domCellAround(target: EventTarget | null): HTMLElement | null {
  let node: globalThis.Node | null = target instanceof globalThis.Node ? target : null;
  while (node && node.nodeName !== "TD" && node.nodeName !== "TH") node = node.parentNode;
  return node as HTMLElement | null;
}

/**
 * ستونی که لبهٔ سمت راستش باید تغییر عرض بدهد (در RTL لبهٔ متحرک زیر موس همان لبهٔ چپ
 * ستون راست است). پلاگین پیش‌فرض prosemirror-tables ترتیب ستون‌ها را LTR فرض می‌کند و
 * همین باعث می‌شد در جدول راست‌به‌چپ لبهٔ مقابل جابه‌جا شود.
 */
function rtlResizeHandle(view: EditorView, event: MouseEvent): number {
  const cellDom = domCellAround(event.target);
  if (!cellDom) return -1;
  const rect = cellDom.getBoundingClientRect();
  const nearLeft = event.clientX - rect.left <= RESIZE_EDGE_WIDTH;
  const nearRight = rect.right - event.clientX <= RESIZE_EDGE_WIDTH;
  if (!nearLeft && !nearRight) return -1;
  const found = view.posAtCoords({ left: event.clientX, top: event.clientY });
  if (!found) return -1;
  const $cell = cellAround(view.state.doc.resolve(found.pos));
  if (!$cell) return -1;
  const map = TableMap.get($cell.node(-1));
  const start = $cell.start(-1);
  const index = map.map.indexOf($cell.pos - start);
  if (index < 0) return -1;
  if (nearLeft) return $cell.pos;
  return index % map.width > 0 ? start + map.map[index - 1] : -1;
}


/** در حال کشیدن لبه در جدول RTL — ممنوع کردن جابه‌جایی دسته توسط پلاگین پیش‌فرض */
let rtlDragging = false;

function rtlColumnResizeMouseMove(view: EditorView, event: MouseEvent): boolean {
  if (rtlDragging) return true;
  const pluginState = columnResizingPluginKey.getState(view.state);
  if (!pluginState || pluginState.dragging) return false;
  const tableDom = (event.target as HTMLElement | null)?.closest?.("table");
  if (!tableDom || getComputedStyle(tableDom).direction !== "rtl") return false;
  const handle = rtlResizeHandle(view, event);
  if (handle !== pluginState.activeHandle) {
    view.dispatch(view.state.tr.setMeta(columnResizingPluginKey, { setHandle: handle }));
  }
  // در جدول RTL کنترل کامل دست ماست تا پلاگین پیش‌فرض لبهٔ اشتباه را نشان ندهد
  return true;
}

/** کلیک روی بوردر بیرونی جدول: در mousedown فقط ثبت می‌شود و در mouseup جدول انتخاب می‌شود */
let pendingTableClick: { view: EditorView; pos: number; x: number; y: number } | null = null;

function tableBorderMouseDown(view: EditorView, event: MouseEvent): boolean {
  if (event.button !== 0) return false;
  const target = event.target as HTMLElement | null;
  const tableDom = target?.closest?.("table");
  if (!tableDom) return false;
  const rect = tableDom.getBoundingClientRect();
  const nearEdge =
    event.clientY - rect.top <= RESIZE_EDGE_WIDTH ||
    rect.bottom - event.clientY <= RESIZE_EDGE_WIDTH ||
    event.clientX - rect.left <= RESIZE_EDGE_WIDTH ||
    rect.right - event.clientX <= RESIZE_EDGE_WIDTH;
  if (!nearEdge) return false;
  const found = view.posAtCoords({ left: event.clientX, top: event.clientY });
  if (!found) return false;
  const $pos = view.state.doc.resolve(found.pos);
  for (let depth = $pos.depth; depth > 0; depth -= 1) {
    if ($pos.node(depth).type.name !== "table") continue;
    pendingTableClick = {
      view,
      pos: $pos.before(depth),
      x: event.clientX,
      y: event.clientY,
    };
    event.preventDefault();
    return true;
  }
  return false;
}

/** انتخاب کل جدول (همهٔ خانه‌ها) — CellSelection را پلاگین جدول نگه می‌دارد */
function selectWholeTable(view: EditorView, tablePos: number) {
  const table = view.state.doc.nodeAt(tablePos);
  if (!table || table.type.name !== "table") return;
  const map = TableMap.get(table);
  const first = tablePos + 1 + map.map[0];
  const last = tablePos + 1 + map.map[map.map.length - 1];
  view.dispatch(view.state.tr.setSelection(CellSelection.create(view.state.doc, first, last)));
}

function tableBorderMouseUp(view: EditorView, event: MouseEvent): boolean {
  const pending = pendingTableClick;
  pendingTableClick = null;
  if (!pending || pending.view !== view) return false;
  // کشیدن (نه کلیک ساده) روی بوردر نباید جدول را انتخاب کند
  if (Math.abs(event.clientX - pending.x) > 4 || Math.abs(event.clientY - pending.y) > 4) {
    return false;
  }
  if (view.state.doc.nodeAt(pending.pos)?.type.name !== "table") return false;
  selectWholeTable(view, pending.pos);
  event.preventDefault();
  return true;
}

function rtlColumnResizeMouseDown(view: EditorView, event: MouseEvent): boolean {
  if (event.button !== 0) return false;
  const pluginState = columnResizingPluginKey.getState(view.state);
  if (!pluginState || pluginState.dragging) return false;
  const tableDom = (event.target as HTMLElement | null)?.closest?.("table");
  if (!tableDom || getComputedStyle(tableDom).direction !== "rtl") return false;
  const handle = rtlResizeHandle(view, event);
  if (handle === -1) return false;

  const $cell = view.state.doc.resolve(handle);
  const cellNode = $cell.nodeAfter;
  if (!cellNode) return false;
  const table = $cell.node(-1);
  const map = TableMap.get(table);
  const start = $cell.start(-1);
  const col = map.colCount($cell.pos - start) + cellNode.attrs.colspan - 1;
  const colElements = Array.from(
    tableDom.querySelectorAll(":scope > colgroup > col"),
  ) as HTMLElement[];
  if (!colElements[col]) return false;
  const startWidths = colElements.map((element) => element.offsetWidth);
  const startWidth = startWidths[col];
  const startTableWidth = startWidths.reduce((sum, width) => sum + width, 0);
  const startX = event.clientX;

  /** پیش‌نمایش زنده: عرض همهٔ ستون‌ها ثابت می‌ماند جز ستون گرفته‌شده */
  const preview = (clientX: number) => {
    const width = Math.max(RESIZE_MIN_COLUMN_WIDTH, Math.round(startWidth + (startX - clientX)));
    colElements.forEach((element, index) => {
      element.style.width = `${index === col ? width : startWidths[index]}px`;
    });
    tableDom.style.width = `${startTableWidth + width - startWidth}px`;
    tableDom.style.minWidth = "";
    return width;
  };

  const onMove = (moveEvent: MouseEvent) => {
    preview(moveEvent.clientX);
  };
  const onUp = (upEvent: MouseEvent) => {
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", onUp);
    rtlDragging = false;
    if (upEvent.clientX === startX) {
      preview(startX);
      // کلیک ساده (بدون کشیدن) روی لبهٔ بیرونی جدول => انتخاب کل جدول
      const tableRect = tableDom.getBoundingClientRect();
      if (
        event.clientX - tableRect.left <= RESIZE_EDGE_WIDTH ||
        tableRect.right - event.clientX <= RESIZE_EDGE_WIDTH
      ) {
        selectWholeTable(view, $cell.start(-1) - 1);
      }
      return;
    }
    const width = preview(upEvent.clientX);
    // عرض همهٔ ستون‌ها ذخیره می‌شود تا جدول بعد از این ثابت بماند و لبه دقیقا زیر موس باشد
    const finalWidths = startWidths.slice();
    finalWidths[col] = width;
    const tr = view.state.tr;
    const seen = new Set<number>();
    for (let row = 0; row < map.height; row++) {
      for (let column = 0; column < map.width; column++) {
        const pos = map.map[row * map.width + column];
        if (seen.has(pos)) continue;
        seen.add(pos);
        const node = table.nodeAt(pos);
        if (!node) continue;
        const cellCol = map.colCount(pos);
        const colwidth = finalWidths.slice(cellCol, cellCol + node.attrs.colspan);
        tr.setNodeMarkup(start + pos, undefined, { ...node.attrs, colwidth });
      }
    }
    view.dispatch(tr);
  };

  rtlDragging = true;
  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);
  event.preventDefault();
  return true;
}

/** حداقل ارتفاع ردیف جدول هنگام کشیدن لبه بالا/پایین خانه */
const RESIZE_MIN_ROW_HEIGHT = 16;
/** استایل کرسرهای تغییر ارتفاع ردیف و انتخاب کل جدول (مثل ورد) */
const RESIZE_CURSOR_STYLE_ID = "article-editor-resize-cursors";
function ensureResizeCursorStyle() {
  if (document.getElementById(RESIZE_CURSOR_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = RESIZE_CURSOR_STYLE_ID;
  style.textContent = [
    ".article-editor-row-resize, .article-editor-row-resize * { cursor: row-resize !important; }",
    ".article-editor-table-move, .article-editor-table-move * { cursor: move !important; }",
    "#article-editor-row-resize-line { position: fixed; z-index: 70; display: none; height: 4px; border-radius: 2px; background: var(--color-brand); pointer-events: none; }",
  ].join("\n");
  document.head.appendChild(style);
}

/** خط آبی لبه ردیف زیر موس - مثل هاندل آبی تغییر عرض ستون */
const ROW_RESIZE_LINE_ID = "article-editor-row-resize-line";
function setRowResizeLine(edge: { y: number; left: number; width: number } | null) {
  ensureResizeCursorStyle();
  let line = document.getElementById(ROW_RESIZE_LINE_ID) as HTMLDivElement | null;
  if (!line) {
    line = document.createElement("div");
    line.id = ROW_RESIZE_LINE_ID;
    document.body.appendChild(line);
  }
  if (!edge) {
    line.style.display = "none";
    return;
  }
  line.style.display = "block";
  line.style.top = `${Math.round(edge.y) - 2}px`;
  line.style.left = `${Math.round(edge.left)}px`;
  line.style.width = `${Math.round(edge.width)}px`;
}

/** هدف لبه جدول زیر موس در آخرین mousemove - مبنای شروع کشیدن در mousedown */
type RowResizeTarget = {
  /** row: تغییر ارتفاع ردیف؛ move: انتخاب کل جدول از لبه بیرونی */
  mode: "row" | "move";
  rowDom: HTMLElement | null;
  rowPos: number;
  tablePos: number;
  height: number;
  /** لبه‌ای که کشیده می‌شود: بالایی (کشیدن به پایین = کم شدن ارتفاع) یا پایینی */
  edge: "top" | "bottom";
  /** مختصات لبه برای خط آبی */
  edgeY: number;
  rowLeft: number;
  rowWidth: number;
};
let rowResizePending: RowResizeTarget | null = null;
/** هنگام کشیدن، کرسر تا پایان کشیدن ثابت می‌ماند */
let rowResizeActive = false;

function setRowResizeCursor(view: EditorView, mode: "row" | "move" | null) {
  ensureResizeCursorStyle();
  view.dom.classList.toggle("article-editor-row-resize", mode === "row");
  view.dom.classList.toggle("article-editor-table-move", mode === "move");
}

/**
 * لبه بالا/پایین ردیف جدول زیر موس به همراه ارتفاع فعلی - مثل ورد:
 * خط بین ردیف‌ها مال ردیف بالایی است، لبه بالای جدول هم مال ردیف اول
 * (کشیدنش به پایین ارتفاع را کم می‌کند) و لبه پایین آخرین ردیف مال خودش است.
 */
function rowResizeHit(view: EditorView, event: MouseEvent): RowResizeTarget | null {
  const hoveredCell = domCellAround(event.target);
  const target = event.target as HTMLElement | null;
  const tableDom =
    hoveredCell?.closest("table") ?? target?.closest?.("table") ?? target?.querySelector?.("table") ?? null;
  if (!(tableDom instanceof HTMLTableElement)) return null;
  // نزدیک مرز ستون‌ها اولویت با تغییر عرض ستون است
  if (hoveredCell) {
    const cellRect = hoveredCell.getBoundingClientRect();
    if (
      event.clientX - cellRect.left <= RESIZE_EDGE_WIDTH ||
      cellRect.right - event.clientX <= RESIZE_EDGE_WIDTH
    ) {
      return null;
    }
  }
  const tableRect = tableDom.getBoundingClientRect();
  if (event.clientX < tableRect.left || event.clientX > tableRect.right) return null;
  const rows = Array.from(tableDom.rows);
  if (!rows.length) return null;
  // نزدیک‌ترین لبه افقی؛ در تساوی لبه پایینی برنده است تا ردیف بالایی تنظیم شود
  let best: { row: HTMLTableRowElement; edge: "top" | "bottom"; y: number; dist: number } | null = null;
  for (const row of rows) {
    const rect = row.getBoundingClientRect();
    for (const edge of ["bottom", "top"] as const) {
      const y = edge === "bottom" ? rect.bottom : rect.top;
      const dist = Math.abs(event.clientY - y);
      if (dist > RESIZE_EDGE_WIDTH) continue;
      const better = !best || dist < best.dist - 0.5 || (Math.abs(dist - best.dist) <= 0.5 && edge === "bottom");
      if (better) best = { row, edge, y, dist };
    }
  }
  if (!best) return null;
  // موقعیت ردیف مستقیماً از خود tr - با سلول‌های merge شده هم درست است
  const $pos = view.state.doc.resolve(view.posAtDOM(best.row, 0));
  let depth = $pos.depth;
  while (depth > 0 && $pos.node(depth).type.name !== "tableRow") depth--;
  if (depth === 0) return null;
  const rowRect = best.row.getBoundingClientRect();
  const insideTable = event.clientY >= tableRect.top && event.clientY <= tableRect.bottom;
  return {
    // بیرون جدول (از سمت خارج لبه بیرونی) مثل ورد برای انتخاب جدول است،
    // داخل جدول حتی روی لبه بیرونی ردیف اول/آخر هم تغییر ارتفاع ردیف می‌دهد
    mode: insideTable ? "row" : "move",
    rowDom: best.row,
    rowPos: $pos.before(depth),
    tablePos: $pos.before(depth - 1),
    height: rowRect.height,
    edge: best.edge,
    edgeY: best.y,
    rowLeft: rowRect.left,
    rowWidth: rowRect.width,
  };
}

/** کرسر و خط آبی روی لبه بالا/پایین خانه‌های جدول */
function rowResizeMouseMove(view: EditorView, event: MouseEvent): boolean {
  if (rtlDragging || rowResizeActive) return false;
  const hit = rowResizeHit(view, event);
  rowResizePending = hit;
  setRowResizeCursor(view, hit ? hit.mode : null);
  setRowResizeLine(
    hit && hit.mode === "row" ? { y: hit.edgeY, left: hit.rowLeft, width: hit.rowWidth } : null,
  );
  return Boolean(hit);
}

/**
 * کشیدن لبه بالا/پایین خانه: پیش نمایش ارتفاع ردیف و ذخیره آن در rowHeight.
 * روی لبه بیرونی جدول، کلیک ساده کل جدول را انتخاب می‌کند (مثل ورد).
 */
function rowResizeMouseDown(view: EditorView, event: MouseEvent): boolean {
  if (event.button !== 0) return false;
  const hit = rowResizeHit(view, event) ?? rowResizePending;
  if (!hit) return false;
  rowResizePending = null;
  event.preventDefault();
  if (hit.mode === "move") {
    const startX = event.clientX;
    const startY = event.clientY;
    const onUp = (upEvent: MouseEvent) => {
      window.removeEventListener("mouseup", onUp);
      if (Math.abs(upEvent.clientX - startX) <= 4 && Math.abs(upEvent.clientY - startY) <= 4) {
        selectWholeTable(view, hit.tablePos);
      }
    };
    window.addEventListener("mouseup", onUp);
    return true;
  }
  rowResizeActive = true;
  setRowResizeCursor(view, "row");
  const startY = event.clientY;
  const startHeight = hit.height;
  const startStyle = hit.rowDom?.style.height ?? "";
  // لبه بالایی مثل ورد برعکس است: کشیدن به پایین = کم شدن ارتفاع
  const dir = hit.edge === "top" ? -1 : 1;
  /** پیش نمایش زنده: ارتفاع ردیف + خط آبی لبه */
  const preview = (clientY: number) => {
    const height = Math.max(RESIZE_MIN_ROW_HEIGHT, Math.round(startHeight + dir * (clientY - startY)));
    if (hit.rowDom) hit.rowDom.style.height = `${height}px`;
    setRowResizeLine({
      y: hit.edge === "bottom" ? hit.edgeY + (height - startHeight) : hit.edgeY + (startHeight - height),
      left: hit.rowLeft,
      width: hit.rowWidth,
    });
    return height;
  };
  const onMove = (moveEvent: MouseEvent) => preview(moveEvent.clientY);
  const onUp = (upEvent: MouseEvent) => {
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", onUp);
    rowResizeActive = false;
    setRowResizeLine(null);
    setRowResizeCursor(view, null);
    if (upEvent.clientY === startY) {
      if (hit.rowDom) hit.rowDom.style.height = startStyle;
      return;
    }
    const height = Math.max(
      RESIZE_MIN_ROW_HEIGHT,
      Math.round(startHeight + dir * (upEvent.clientY - startY)),
    );
    const rowNode = view.state.doc.nodeAt(hit.rowPos);
    if (!rowNode) return;
    view.dispatch(
      view.state.tr.setNodeMarkup(hit.rowPos, undefined, { ...rowNode.attrs, rowHeight: `${height}px` }),
    );
  };
  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);
  return true;
}

/** استایل مارکر لیست (گلوله‌ای/شماره‌دار) به‌صورت style ذخیره می‌شود */
const LIST_STYLE_ATTRIBUTE = {
  listStyle: {
    default: null,
    parseHTML: (element: HTMLElement) => element.style.listStyleType || null,
    renderHTML: (attributes: Record<string, unknown>) =>
      attributes.listStyle ? { style: `list-style-type: ${attributes.listStyle}` } : {},
  },
};

const StyledBulletList = BulletList.extend({
  addAttributes() {
    return { ...this.parent?.(), ...LIST_STYLE_ATTRIBUTE };
  },
});

const StyledOrderedList = OrderedList.extend({
  addAttributes() {
    return { ...this.parent?.(), ...LIST_STYLE_ATTRIBUTE };
  },
});


/** دکمهٔ کپی در گوشهٔ بالا-راست هر بلوک کد (دکوراسیون است و در HTML خروجی نیست) */
function codeBlockCopyPlugin() {
  return new Plugin({
    props: {
      decorations(state) {
        const widgets: Decoration[] = [];
        state.doc.descendants((node, pos) => {
          if (node.type.spec.code !== true) return;
          widgets.push(
            Decoration.widget(
              pos + 1,
              () => {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "code-block-copy";
                button.contentEditable = "false";
                button.setAttribute("aria-label", "کپی کد");
                button.innerHTML = CODE_COPY_ICON;
                // انتخاب متن دست نخورد
                button.addEventListener("mousedown", (event) => event.preventDefault());
                button.addEventListener("click", (event) => {
                  event.preventDefault();
                  const pre = button.closest("pre");
                  const text =
                    pre?.querySelector("code")?.textContent ?? pre?.textContent ?? "";
                  void navigator.clipboard.writeText(text);
                  button.innerHTML = CODE_COPIED_ICON;
                  button.classList.add("is-copied");
                  window.setTimeout(() => {
                    button.innerHTML = CODE_COPY_ICON;
                    button.classList.remove("is-copied");
                  }, 1500);
                });
                return button;
              },
              { side: -1 },
            ),
          );
        });
        return DecorationSet.create(state.doc, widgets);
      },
    },
  });
}

/** بلوک کد: دکمهٔ کپی + اجازهٔ رنگ/استایل متن داخل کد */
const ArticleCodeBlock = CodeBlock.extend({
  marks: "textStyle",
  addProseMirrorPlugins() {
    return [codeBlockCopyPlugin()];
  },
});

/**
 * تبدیل انتخاب چندخطی به یک بلوک کد یکپارچه.
 * رفتار پیش‌فرض تیپ‌تپ هر پاراگراف را جدا به بلوک کد تبدیل می‌کند (هر خط یک
 * پس‌زمینه و یک دکمهٔ کپی)؛ اینجا متن کل انتخاب با خط‌جدید در یک بلوک می‌نشیند.
 */
function toggleCodeBlockMerged(editor: Editor) {
  const { state } = editor;
  const { from, to, empty } = state.selection;
  let textblocks = 0;
  // در انتخاب، تصویر/ویدیو/خط افقی نباید با ادغام حذف شوند
  let hasBlockLeaf = false;
  state.doc.nodesBetween(from, to, (node) => {
    if (node.isTextblock) textblocks += 1;
    else if (node.isLeaf && !node.isText && !node.isInline) hasBlockLeaf = true;
  });
  // تک‌خطی، داخل بلوک کد یا جدول، یا همراه با عنصر غیرمتنی: رفتار پیش‌فرض
  if (
    empty ||
    textblocks <= 1 ||
    hasBlockLeaf ||
    editor.isActive("codeBlock") ||
    editor.isActive("table")
  ) {
    editor.chain().focus().toggleCodeBlock().run();
    return;
  }
  editor
    .chain()
    .focus()
    .command(({ tr, state: current }) => {
      const { from: start, to: end } = current.selection;
      const text = current.doc.textBetween(start, end, "\n", "\n");
      const codeBlock = current.schema.nodes.codeBlock.create(
        null,
        text ? current.schema.text(text) : null,
      );
      tr.replaceWith(start, end, codeBlock);
      tr.setSelection(Selection.near(tr.doc.resolve(start + codeBlock.nodeSize - 1)));
      return true;
    })
    .run();
}

/** ناحیه ثابت عکس/ویدیو در نوار ابزار: عرض همیشه ۳.۱۲۵rem می‌ماند تا ردیف ابزارها
 *  هنگام انتخاب عکس/ویدیو نلرزد؛ آیکون‌های درج و فیلدهای عرض فقط محو-محوشو می‌شوند */
function MediaToolArea({
  imageSelected,
  videoSelected,
  icons,
  imageField,
  videoField,
}: {
  imageSelected: boolean;
  videoSelected: boolean;
  icons: ReactNode;
  imageField: ReactNode;
  videoField: ReactNode;
}) {
  const mediaSelected = imageSelected || videoSelected;
  const layer =
    "absolute inset-0 flex items-center justify-center transition-opacity duration-200 ease-out";
  return (
    <span className="relative inline-flex h-6 w-[3.125rem] shrink-0 items-center">
      <span
        aria-hidden={mediaSelected}
        inert={mediaSelected}
        className={`${layer} ${mediaSelected ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        {icons}
      </span>
      <span
        aria-hidden={!imageSelected}
        inert={!imageSelected}
        className={`${layer} ${imageSelected ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        {imageField}
      </span>
      <span
        aria-hidden={!videoSelected}
        inert={!videoSelected}
        className={`${layer} ${videoSelected ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        {videoField}
      </span>
    </span>
  );
}

/** مکان نمایش لودر آپلود تصویر در سند — فقط وضعیت رابط کاربری است و ذخیره نمی‌شود */
const imageUploadPluginKey = new PluginKey<number | null>("imageUpload");

/** لودر سه‌نقطه‌ای همان‌جایی که تصویر درج می‌شود */
function createUploadLoader() {
  const host = document.createElement("span");
  host.className = "image-upload-loader";
  host.contentEditable = "false";
  const root = createRoot(host);
  root.render(<ThreeDot color={loaderColor()} size="small" text="" textColor="" />);
  (host as HTMLElement & { reactRoot?: Root }).reactRoot = root;
  return host;
}

function destroyUploadLoader(node: globalThis.Node) {
  (node as unknown as HTMLElement & { reactRoot?: Root }).reactRoot?.unmount();
}

function imageUploadPlugin() {
  return new Plugin<number | null>({
    key: imageUploadPluginKey,
    state: {
      init: () => null,
      apply(tr, pos) {
        const meta = tr.getMeta(imageUploadPluginKey);
        if (meta !== undefined) return meta;
        if (pos === null) return null;
        return tr.mapping.mapResult(pos).deleted ? null : tr.mapping.map(pos);
      },
    },
    props: {
      decorations(state) {
        const pos = imageUploadPluginKey.getState(state);
        if (pos == null) return null;
        return DecorationSet.create(state.doc, [
          Decoration.widget(pos, createUploadLoader, { side: -1, destroy: destroyUploadLoader }),
        ]);
      },
    },
  });
}

/** افزودن لودر آپلود تصویر به ادیتور */
const ImageUploadIndicator = Extension.create({
  name: "imageUploadIndicator",
  addProseMirrorPlugins() {
    return [imageUploadPlugin()];
  },
});

interface AdminArticleEditorProps {
  /** HTML ادیتور یا مارک‌داون قدیمی — مارک‌داون فقط یک‌بار هنگام باز شدن تبدیل می‌شود */
  value: string;
  onChange: (html: string) => void;
  /** آپلود تصویر درون‌متن — آدرس نمایش تصویر یا null در خطا */
  onImageUpload?: (file: File) => Promise<string | null>;
  dir?: "rtl" | "ltr";
  placeholder?: string;
  className?: string;
}

/**
 * ویرایشگر متن مقاله (TipTap) — WYSIWYG با خروجی HTML.
 * همهٔ قابلیت‌هایی که سایت بلاگ رندرشان می‌کند: تیتر H2..H4، بولد/ایتالیک/
 * زیرخط/خط‌خوردگی/کد/هایلایت، لیست‌ها (گلوله‌ای/شماره‌دار/چک‌لیست)، نقل‌قول،
 * بلوک کد، خط افقی، لینک، تصویر آپلودی، جدول و ترازبندی متن.
 */
export function AdminArticleEditor({
  value,
  onChange,
  onImageUpload,
  dir = "rtl",
  placeholder,
  className,
}: AdminArticleEditorProps) {
  // تبدیل یک‌بارهٔ محتوای قدیمی به HTML — نه در هر رندر
  const [initialContent] = useState(() =>
    mergeInlineCodeLines(isArticleHtml(value) ? value : articleMarkdownToHtml(value))
  );
  /** زبان فعلی برای اکستنشن‌های ساخته‌شده یک‌باره (پنل ادمین همیشه فارسی است) */
  const { locale } = useLocale();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showTableGrid, setShowTableGrid] = useState(false);

  const [tableGrid, setTableGrid] = useState({ rows: 0, cols: 0 });
  const [showTableModal, setShowTableModal] = useState(false);
  const [tableSize, setTableSize] = useState({ rows: 3, cols: 3 });

  const editor = useEditor({
    immediatelyRender: false,
    // وضعیت فعال دکمه‌های نوار ابزار با هر تغییر انتخاب باید به‌روز شود
    shouldRerenderOnTransaction: true,
    extensions: [
      // همهٔ بلوک‌های پایه (بولد…لیست‌ها…لینک) از StarterKit؛ تیتر فقط H2..H4
      // چون H1 عنوان خود مقاله است
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        codeBlock: false,
        bulletList: false,
        orderedList: false,
      }),
      ArticleCodeBlock,
      ImageUploadIndicator,
      StyledBulletList,
      StyledOrderedList,
      Placeholder.configure({ placeholder: placeholder ?? "" }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Highlight,
      TextStyle,
      Color,
      FontSize,
      BackgroundColor,
      Subscript,
      Superscript,
      ColoredTable.configure({ resizable: true }),
      HeightTableRow,
      ColoredTableHeader,
      ColoredTableCell,
      Details.configure({
        renderToggleButton: ({ element, isOpen }) => {
          element.setAttribute("aria-label", isOpen ? "بستن آکاردئون" : "باز کردن آکاردئون");
          element.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
        },
      }),
      AccordionSummary,
      DetailsContent,
      Emoji.configure({ emojis: emojiItems, enableEmoticons: true }),
      VideoEmbed,
      LineHeight,
      TextDirection,
      ResizableImage,
      TextAlign.configure({ types: ["heading", "paragraph", "codeBlock"] }),
      // آخر لیست تا شورت‌کات تبش برتب و لیست اولویت بگیرد (رفتارشان را خودش صدا می‌زند)
      TabIndent,
      DigitStyle.configure({ getLocale: () => locale }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        dir,
        class: "tiptap min-h-[14rem] px-3 py-2 text-sm leading-7 outline-none",
      },
      // اگر کاربر چند خط کد را پیست کند (هر خط یک پاراگراف با کد درون‌خطی)،
      // همان لحظه به یک بلوک کد واقعی تبدیل می‌شود
      transformPastedHTML: (html) => mergeInlineCodeLines(html),
      handleDOMEvents: {
        mousemove: (view, event) => {
          // اولویت با لبهٔ ستون است؛ ولی کرسر ردیف هم همیشه به‌روز می‌شود
          const columnHandled = rtlColumnResizeMouseMove(view, event);
          rowResizeMouseMove(view, event);
          return columnHandled;
        },
        mousedown: (view, event) =>
          rtlColumnResizeMouseDown(view, event) ||
          rowResizeMouseDown(view, event) ||
          tableBorderMouseDown(view, event),
        mouseup: (view, event) => tableBorderMouseUp(view, event),
        mouseleave: (view) => {
          rowResizePending = null;
          if (!rowResizeActive) {
            setRowResizeCursor(view, null);
            setRowResizeLine(null);
          }
          return false;
        },
      },
    },
    onUpdate: ({ editor }) => {
      // ادیتور خالی «<p></p>» می‌دهد؛ برای اعتبارسنجی فرم، خالی واقعی بفرست
      onChange(editor.isEmpty ? "" : editor.getHTML());
    },
  });

  const setLink = useCallback(() => {
    if (!editor) return;
    const previous = (editor.getAttributes("link").href as string | undefined) ?? "";
    const href = window.prompt("آدرس لینک", previous || "https://");
    if (href === null) return;
    const trimmed = href.trim();
    if (!trimmed || trimmed === "https://") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
  }, [editor]);

  /** رنگ خانهٔ جدول — روی خانهٔ تیتر یا خانهٔ عادی، هرکدام که فعال است */
  const setCellColor = useCallback(
    (name: "backgroundColor" | "borderColor", value: string | null) => {
      if (!editor) return;
      const type = editor.isActive("tableHeader") ? "tableHeader" : "tableCell";
      editor.chain().focus().updateAttributes(type, { [name]: value }).run();
    },
    [editor]
  );

  /** رنگ پس‌زمینهٔ کل جدول */
  const setTableColor = useCallback(
    (value: string | null) => {
      if (!editor) return;
      editor.chain().focus().updateAttributes("table", { backgroundColor: value }).run();
    },
    [editor]
  );

  /** درج ویدیوی یوتیوب/آپارات با تبدیل آدرس به embed */
  /** یک پله بزرگ/کوچک‌تر کردن فونت انتخاب فعلی (مثل A+/A− در Word) */
  const stepFontSize = useCallback(
    (direction: 1 | -1) => {
      if (!editor) return;
      const current =
        Number.parseInt(String(editor.getAttributes("textStyle").fontSize ?? ""), 10) || 16;
      const sizes = FONT_SIZES.map((size) => Number.parseInt(size, 10));
      const next =
        direction === 1
          ? (sizes.find((size) => size > current) ?? sizes[sizes.length - 1])
          : ([...sizes].reverse().find((size) => size < current) ?? sizes[0]);
      editor.chain().focus().setFontSize(`${next}px`).run();
    },
    [editor]
  );

  /** انتخاب نوع لیست: همان استایل دوباره => حذف لیست، وگرنه تبدیل/ساخت لیست با استایل */
  const applyListStyle = useCallback(
    (type: "bulletList" | "orderedList", style: string) => {
      if (!editor) return;
      const isActive = editor.isActive(type);
      const currentStyle = (editor.getAttributes(type).listStyle as string | null) ?? null;
      if (isActive && currentStyle === style) {
        if (type === "bulletList") editor.chain().focus().toggleBulletList().run();
        else editor.chain().focus().toggleOrderedList().run();
        return;
      }
      const chain = editor.chain().focus();
      if (type === "bulletList") {
        if (!isActive) chain.toggleBulletList();
        chain.updateAttributes("bulletList", { listStyle: style }).run();
      } else {
        if (!isActive) chain.toggleOrderedList();
        chain.updateAttributes("orderedList", { listStyle: style }).run();
      }
    },
    [editor],
  );

  const addVideo = useCallback(() => {
    if (!editor) return;
    const url = window.prompt("آدرس ویدیو (یوتیوب یا آپارات)");
    if (url === null) return;
    const src = toEmbedUrl(url);
    if (!src) return;
    editor.chain().focus().insertContent({ type: "videoEmbed", attrs: { src } }).run();
  }, [editor]);

  async function insertImage(file: File) {
    if (!editor || !onImageUpload) return;
    setUploadingImage(true);
    // لودر دقیقاً همان‌جایی که تصویر درج می‌شود نمایش داده می‌شود
    editor.view.dispatch(
      editor.state.tr.setMeta(imageUploadPluginKey, editor.state.selection.from),
    );
    try {
      const url = await onImageUpload(file);
      if (url) editor.chain().focus().setImage({ src: url, alt: file.name }).run();
    } finally {
      setUploadingImage(false);
      if (!editor.isDestroyed) {
        editor.view.dispatch(editor.state.tr.setMeta(imageUploadPluginKey, null));
      }
    }
  }

  /** انتخاب عکس یا ویدیو: آیکون درج محو و فیلد عرض نرم جایش می‌آید */
  const imageSelected = !!editor?.isActive("image");
  const videoSelected = !!editor?.isActive("videoEmbed");
  /** نوع بلوک متنی فعال — برای فاصله و ارتفاع خط */
  const textBlockType: "heading" | "codeBlock" | "paragraph" = editor?.isActive("heading")
    ? "heading"
    : editor?.isActive("codeBlock")
      ? "codeBlock"
      : "paragraph";
  /** جهت خود بلوک متنی؛ null یعنی ارث‌بری از جهت صفحه */
  const textDirValue = (editor?.getAttributes(textBlockType).dir as "rtl" | "ltr" | null) ?? null;
  /** جهت مؤثر بلوک - بدون attribute جهت صفحه حاکم است (مثل ورد که RTL پیش‌فرض است و دکمه‌اش روشن) */
  const pageDir: "rtl" | "ltr" =
    editor && getComputedStyle(editor.view.dom).direction === "ltr" ? "ltr" : "rtl";
  const listDirValue = editor?.isActive("bulletList")
    ? ((editor.getAttributes("bulletList").dir as "rtl" | "ltr" | null) ?? null)
    : editor?.isActive("orderedList")
      ? ((editor.getAttributes("orderedList").dir as "rtl" | "ltr" | null) ?? null)
      : null;
  const textDir: "rtl" | "ltr" = textDirValue ?? listDirValue ?? pageDir;
  const spaceBefore = (editor?.getAttributes(textBlockType).spaceBefore as string | null) ?? null;
  const spaceAfter = (editor?.getAttributes(textBlockType).spaceAfter as string | null) ?? null;
  const hasSpace = (value: string | null) =>
    value !== null && Number.parseFloat(value) > 0;
  /** افزودن/حذف فاصله قبل یا بعد از پاراگراف جاری */
  const toggleSpace = (side: "before" | "after") => {
    if (!editor) return;
    const attr = side === "before" ? "spaceBefore" : "spaceAfter";
    const current = editor.getAttributes(textBlockType)[attr] as string | null;
    editor
      .chain()
      .focus()
      .updateAttributes(textBlockType, { [attr]: hasSpace(current) ? "0" : "1rem" })
      .run();
  };

  /** ترازبندی خود پاراگراف جاری؛ isActive({ textAlign }) خانهٔ جدول را هم می‌شمرد و انتخاب قبلی پاک نمی‌شد */
  const textAlignValue = (editor?.getAttributes(textBlockType).textAlign as string | null) ?? null;
  /** نوع خانهٔ فعال جدول */
  const cellType: "tableHeader" | "tableCell" = editor?.isActive("tableHeader")
    ? "tableHeader"
    : "tableCell";
  const cellAttributes = editor?.getAttributes(cellType) ?? {};
  /** آیا مکان‌نما داخل جدول است */
  const inTable = editor?.isActive("table") ?? false;
  /** ترازبندی مؤثر: پاراگراف، بعد خانهٔ جدول، در نهایت ابتدای خط بر اساس جهت */
  const effectiveAlign: string =
    textAlignValue ??
    (cellAttributes.textAlign as string | null) ??
    (textDir === "rtl" ? "right" : "left");
  /** وقتی کل جدول انتخاب شده، دکمه‌های ترازبندی موقعیت جدول را تغییر می‌دهند */
  const tableSelected = (() => {
    if (!editor) return false;
    const { selection } = editor.state;
    if (!(selection instanceof CellSelection)) return false;
    const $anchor = selection.$anchorCell;
    const table = $anchor.node(-1);
    const map = TableMap.get(table);
    const start = $anchor.start(-1);
    const anchorIndex = map.map.indexOf($anchor.pos - start);
    const headIndex = map.map.indexOf(selection.$headCell.pos - start);
    return (
      Math.min(anchorIndex, headIndex) === 0 &&
      Math.max(anchorIndex, headIndex) === map.map.length - 1
    );
  })();
  const tableAlignValue = (editor?.getAttributes("table").tableAlign as string | null) ?? null;
  /** تغییر جهت بلوک مثل ورد: ترازبندی کناره‌ای آینه می‌شود ولی وسط/هم‌تراز دست نمی‌خورد */
  const setDirection = (next: "rtl" | "ltr") => {
    if (!editor || textDir === next) return;
    const chain = editor.chain().focus().updateAttributes(textBlockType, { dir: next });
    if (editor.isActive("listItem")) {
      // مارکر لیست در مرورگرها تابع جهت خود li است؛ پس li هم باید بچرخد نه فقط ul/ol
      chain
        .updateAttributes("listItem", { dir: next })
        .updateAttributes("bulletList", { dir: next })
        .updateAttributes("orderedList", { dir: next });
    }
    // نوار عمودی نقل قول تابع جهت خود blockquote است، نه پاراگراف داخلش
    if (editor.isActive("blockquote")) chain.updateAttributes("blockquote", { dir: next });
    if (effectiveAlign === "left" || effectiveAlign === "right") {
      chain.setTextAlign(next === "rtl" ? "right" : "left");
    }
    chain.run();
  };
  const applyAlign = (value: "left" | "center" | "right" | "justify") => {
    if (!editor) return;
    if (tableSelected && value !== "justify") {
      editor.chain().focus().updateAttributes("table", { tableAlign: value }).run();
      return;
    }
    editor.chain().focus().setTextAlign(value).run();
  };

  return (
    <div className={`admin-article-editor flex min-h-0 flex-1 flex-col ${className ?? ""}`}>
      {editor && (
        <div className="flex flex-wrap items-start gap-0.5 pb-2 lg:justify-between" role="toolbar" aria-label="ابزارهای متن مقاله">
          <ToolbarGroup>
            <ToolbarButton
              label="H2"
              title="تیتر بخش"
              active={editor.isActive("heading", { level: 2 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            />
            <ToolbarButton
              label="H3"
              title="زیرتیتر"
              active={editor.isActive("heading", { level: 3 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            />
          </ToolbarGroup>
          <div className="flex flex-col gap-0.5 rounded-lg border border-gray-100 p-1 dark:border-white/5">
            <div className="article-align-row flex items-center gap-0.5">
              <ToolbarButton
                label={<EditorIcon name="directionRtl" className="h-[22px] w-[22px]" />}
                title="راست‌به‌چپ (RTL)"
                active={textDir === "rtl"}
                onClick={() => setDirection("rtl")}
              />
              <ToolbarButton
                label={<EditorIcon name="directionLtr" className="h-[22px] w-[22px]" />}
                title="چپ‌به‌راست (LTR)"
                active={textDir === "ltr"}
                onClick={() => setDirection("ltr")}
              />
              <ToolbarDropdown
                icon={<EditorIcon name="lineHeight" />}
                title="ارتفاع خط"
                value={String(editor.getAttributes(textBlockType).lineHeight ?? "1.5")}
                options={["1", "1.25", "1.5", "1.75", "2", "2.5"]}
                onChange={(value) =>
                  editor.chain().focus().updateAttributes(textBlockType, { lineHeight: value }).run()
                }
              />
              <ToolbarButton
                label={<EditorIcon name="spaceBefore" className="h-[22px] w-[22px]" />}
                title="فاصله قبل از پاراگراف"
                active={hasSpace(spaceBefore)}
                onClick={() => toggleSpace("before")}
              />
            </div>
            <div className="article-align-row flex items-center justify-between gap-0.5">
              <ToolbarButton
                label={<EditorIcon name="alignJustify" className="h-[22px] w-[22px]" />}
                title="هم‌تراز (Justify)"
                active={effectiveAlign === "justify"}
                onClick={() => applyAlign("justify")}
              />
              <ToolbarButton
                label={<EditorIcon name="alignRight" className="h-[22px] w-[22px]" />}
                title="راست‌چین"
                active={tableSelected ? tableAlignValue === "right" : effectiveAlign === "right"}
                onClick={() => applyAlign("right")}
              />
              <ToolbarButton
                label={<EditorIcon name="alignCenter" className="h-[22px] w-[22px]" />}
                title="وسط‌چین"
                active={tableSelected ? tableAlignValue === "center" : effectiveAlign === "center"}
                onClick={() => applyAlign("center")}
              />
              <ToolbarButton
                label={<EditorIcon name="alignLeft" className="h-[22px] w-[22px]" />}
                title="چپ‌چین"
                active={tableSelected ? tableAlignValue === "left" : effectiveAlign === "left"}
                onClick={() => applyAlign("left")}
              />
              <ToolbarButton
                label={<EditorIcon name="spaceAfter" className="h-[22px] w-[22px]" />}
                title="فاصله بعد از پاراگراف"
                active={hasSpace(spaceAfter)}
                onClick={() => toggleSpace("after")}
              />
            </div>
          </div>
          <ToolbarGroup>
            <ToolbarButton
              label={<EditorIcon name="italic" />}
              title="ایتالیک"
              active={editor.isActive("italic")}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            />
            <ToolbarButton
              label={<EditorIcon name="strike" />}
              title="خط‌خورده"
              active={editor.isActive("strike")}
              onClick={() => editor.chain().focus().toggleStrike().run()}
            />
            <ToolbarButton
              label={<EditorIcon name="underline" />}
              title="زیرخط"
              active={editor.isActive("underline")}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
            />
            <ToolbarButton
              label={<Icon name="highlight" />}
              title="هایلایت"
              active={editor.isActive("highlight")}
              onClick={() => editor.chain().focus().toggleHighlight().run()}
            />
            <ToolbarButton
              label={<EditorIcon name="bold" />}
              title="بولد"
              active={editor.isActive("bold")}
              onClick={() => editor.chain().focus().toggleBold().run()}
            />
            <label
              className="relative flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-gray-200 hover:text-orange-500 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300"
              title="رنگ متن"
            >
              <EditorIcon name="textColor" />
              <input
                type="color"
                aria-label="رنگ متن"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                value={(editor.getAttributes("textStyle").color as string) ?? "#303042"}
                onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
              />
            </label>
            <ToolbarButton
              label={<span dir="ltr" className="text-sm">A+</span>}
              title="افزایش اندازه فونت"
              onClick={() => stepFontSize(1)}
            />
            <label
              className="relative flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-gray-200 hover:text-orange-500 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300"
              title="رنگ پس‌زمینهٔ متن"
            >
              <EditorIcon name="backgroundColor" />
              <input
                type="color"
                aria-label="رنگ پس‌زمینهٔ متن"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                value={(editor.getAttributes("textStyle").backgroundColor as string) ?? "#fff3c4"}
                onChange={(e) => editor.chain().focus().setBackgroundColor(e.target.value).run()}
              />
            </label>
            <ToolbarButton
              label={<span dir="ltr">A−</span>}
              title="کاهش اندازه فونت"
              onClick={() => stepFontSize(-1)}
            />
            <ToolbarButton
              label={<EditorIcon name="eraser" />}
              title="حذف رنگ متن و پس‌زمینه"
              onClick={() => editor.chain().focus().unsetColor().unsetBackgroundColor().run()}
            />
            <ToolbarDropdown
              icon={<EditorIcon name="fontSize" />}
              title="اندازه فونت"
              value={((editor.getAttributes("textStyle").fontSize as string) ?? "16px").replace("px", "")}
              options={FONT_SIZES.map((size) => size.replace("px", ""))}
              onChange={(value) => editor.chain().focus().setFontSize(`${value}px`).run()}
            />
            <span className="flex items-center">
              <ToolbarButton
                label={<EditorIcon name="codeBlock" />}
                title="بلوک کد"
                active={editor.isActive("codeBlock")}
                onClick={() => toggleCodeBlockMerged(editor)}
              />
              <ToolbarButton
                label={<Icon name="subscript" />}
                title="زیرنویس"
                active={editor.isActive("subscript")}
                onClick={() => editor.chain().focus().toggleMark("subscript").run()}
              />
              <ToolbarButton
                label={<Icon name="superscript" />}
                title="بالانویس"
                active={editor.isActive("superscript")}
                onClick={() => editor.chain().focus().toggleMark("superscript").run()}
              />
            </span>
          </ToolbarGroup>
          <ToolbarGroup>
            <ToolbarDropdown
              icon={<EditorIcon name="bulletList" className="h-[18px] w-[18px]" />}
              title="لیست گلوله‌ای"
              hideValue
              active={editor.isActive("bulletList")}
              value={(editor.getAttributes("bulletList").listStyle as string) ?? "disc"}
              options={BULLET_LIST_STYLES}
              onChange={(value) => applyListStyle("bulletList", value)}
            />
            <ToolbarDropdown
              icon={<EditorIcon name="orderedList" className="h-[18px] w-[18px]" />}
              title="لیست شماره‌دار"
              hideValue
              active={editor.isActive("orderedList")}
              value={(editor.getAttributes("orderedList").listStyle as string) ?? "fa-numeric"}
              options={ORDERED_LIST_STYLES}
              onChange={(value) => applyListStyle("orderedList", value)}
            />
            <ToolbarButton
              label={<EditorIcon name="taskList" />}
              title="چک‌لیست"
              active={editor.isActive("taskList")}
              onClick={() => editor.chain().focus().toggleTaskList().run()}
            />
              <ToolbarButton
              label={<EditorIcon name="quote" />}
              title="نقل‌قول"
              active={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            />
            <ToolbarButton
              label={<EditorIcon name="accordion" />}
              title={editor.isActive("details") ? "حذف آکاردئون" : "آکاردئون"}
              active={editor.isActive("details")}
              onClick={() => {
                if (editor.isActive("details")) {
                  editor.chain().focus().unsetDetails().run();
                  return;
                }
                editor.chain().focus().setDetails().run();
                const { $from } = editor.state.selection;
                for (let depth = $from.depth; depth > 0; depth -= 1) {
                  const details = $from.node(depth);
                  if (details.type.name !== "details") continue;
                  const detailsPos = $from.before(depth);
                  const contentPos = detailsPos + details.child(0).nodeSize + 2;
                  const dom = editor.view.nodeDOM(detailsPos);
                  if (dom instanceof HTMLElement) {
                    const toggle = dom.querySelector(":scope > button");
                    if (toggle instanceof HTMLElement && !dom.classList.contains("is-open")) {
                      toggle.click();
                    }
                  }
                  const { state } = editor;
                  editor
                    .chain()
                    .focus()
                    .setTextSelection(Selection.near(state.doc.resolve(contentPos), 1))
                    .run();
                  break;
                }
              }}
            />
            <ToolbarButton
              label={<EditorIcon name="horizontalRule" />}
              title="خط افقی"
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
            />
          </ToolbarGroup>
          <ToolbarGroup>
            <ToolbarButton
              label={<EditorIcon name="link" />}
              title="لینک"
              active={editor.isActive("link")}
              onClick={setLink}
            />
            {onImageUpload && (
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void insertImage(file);
                }}
              />
            )}
            {/* ناحیه ثابت عکس/ویدیو: با انتخاب هرکدام، هر دو آیکون محو و فیلد عرض در همان عرض می‌آید */}
            <MediaToolArea
              imageSelected={imageSelected}
              videoSelected={videoSelected}
              icons={
                <>
                  {onImageUpload && (
                    <ToolbarButton
                      label={<EditorIcon name="image" />}
                      title="تصویر"
                      disabled={uploadingImage}
                      onClick={() => imageInputRef.current?.click()}
                    />
                  )}
                  <ToolbarButton
                    label={<EditorIcon name="video" />}
                    title="ویدیو (یوتیوب/آپارات)"
                    onClick={addVideo}
                  />
                </>
              }
              imageField={
                <PercentField
                  ariaLabel="عرض دلخواه تصویر (درصد)"
                  value={Number.parseInt(String(editor.getAttributes("image").width ?? ""), 10) || null}
                  onChange={(width) =>
                    editor.chain().updateAttributes("image", { width: `${width}%` }).run()
                  }
                />
              }
              videoField={
                <PercentField
                  ariaLabel="عرض دلخواه ویدیو (درصد)"
                  value={
                    Number.parseInt(String(editor.getAttributes("videoEmbed").width ?? ""), 10) || null
                  }
                  onChange={(width) =>
                    editor.chain().updateAttributes("videoEmbed", { width: `${width}%` }).run()
                  }
                />
              }
            />
            <span className="relative">
              <ToolbarButton
                label={<EditorIcon name="emoji" />}
                title="ایموجی"
                active={showEmoji}
                onClick={() => setShowEmoji((value) => !value)}
              />
              {showEmoji && (
                <>
                  <span className="fixed inset-0 z-30" onClick={() => setShowEmoji(false)} />
                  {/* پنل ایموجی از زیر خود دکمه باز می‌شود؛ ده ستون در دسکتاپ */}
                  <div className="absolute end-0 top-full z-40 mt-1 grid max-h-72 w-72 grid-cols-9 content-start gap-1 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-lg lg:grid-cols-10 dark:border-white/10 dark:bg-zinc-800">
                    {EMOJI_PICKER.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        className="rounded p-0.5 text-lg leading-6 hover:bg-gray-100 dark:hover:bg-white/10"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          editor.chain().focus().insertContent(emoji).run();
                          setShowEmoji(false);
                        }}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </span>

          </ToolbarGroup>
          <div className="flex flex-col gap-0.5 rounded-lg border border-gray-100 p-1 dark:border-white/5">
            <div className="flex items-center justify-start gap-0.5">
              <span
                className="relative inline-flex"
                onMouseEnter={() => setShowTableGrid(true)}
                onMouseLeave={() => setShowTableGrid(false)}
              >
                <ToolbarButton
                  label={<EditorIcon name="table" />}
                  title="درج جدول"
                  onClick={() => {
                    setShowTableGrid(false);
                    setShowTableModal(true);
                  }}
                />
                {showTableGrid && (
                  <div className="absolute start-0 top-full z-30 pt-1">
                    <div className="rounded-xl border border-gray-200 bg-white p-2 shadow-lg dark:border-white/10 dark:bg-zinc-800">
                    <div
                      className="grid gap-[2px]"
                      style={{ gridTemplateColumns: "repeat(10, 1.1rem)" }}
                      onMouseLeave={() => setTableGrid({ rows: 0, cols: 0 })}
                    >
                      {Array.from({ length: 80 }).map((_, index) => {
                        const row = Math.floor(index / 10) + 1;
                        const col = (index % 10) + 1;
                        const active = row <= tableGrid.rows && col <= tableGrid.cols;
                        return (
                          <button
                            key={index}
                            type="button"
                            aria-label={`جدول ${row} در ${col}`}
                            className={`h-[1.1rem] w-[1.1rem] rounded-[2px] border ${
                              active
                                ? "border-orange-300 bg-orange-300/40"
                                : "border-gray-200 bg-transparent dark:border-white/10"
                            }`}
                            onMouseEnter={() => setTableGrid({ rows: row, cols: col })}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              editor
                                .chain()
                                .focus()
                                .insertTable({ rows: row, cols: col, withHeaderRow: true })
                                .run();
                              setShowTableGrid(false);
                              setTableGrid({ rows: 0, cols: 0 });
                            }}
                          />
                        );
                      })}
                    </div>
                    <p className="mt-1 text-center text-[11px] text-zinc-500 dark:text-gray-400">
                      {tableGrid.rows > 0 ? `${tableGrid.rows} × ${tableGrid.cols}` : "انتخاب اندازه"}
                    </p>
                    </div>
                  </div>
                )}
              </span>
              <ToolbarButton
                label={<EditorIcon name="addRowBottom" />}
                title="افزودن سطر از پایین"
                disabled={!editor.isActive("table")}
                onClick={() => editor.chain().focus().addRowAfter().run()}
              />
              <ToolbarButton
                label={<EditorIcon name="addRowTop" />}
                title="افزودن سطر از بالا"
                disabled={!editor.isActive("table")}
                onClick={() => editor.chain().focus().addRowBefore().run()}
              />
              <ToolbarButton
                label={<EditorIcon name="addColumnRight" />}
                title="افزودن ستون از راست"
                disabled={!editor.isActive("table")}
                onClick={() => editor.chain().focus().addColumnBefore().run()}
              />
              <ToolbarButton
                label={<EditorIcon name="addColumnLeft" />}
                title="افزودن ستون از چپ"
                disabled={!editor.isActive("table")}
                onClick={() => editor.chain().focus().addColumnAfter().run()}
              />
              <ToolbarButton
                label={<EditorIcon name="tableCaption" />}
                title="عنوان جدول"
                disabled={!editor.isActive("table")}
                onClick={() => {
                  const { selection } = editor.state;
                  let tablePos: number | null = null;
                  if (selection instanceof NodeSelection && selection.node.type.name === "table") {
                    tablePos = selection.from;
                  } else {
                    const $from = selection.$from;
                    for (let depth = $from.depth; depth > 0; depth -= 1) {
                      if ($from.node(depth).type.name === "table") {
                        tablePos = $from.before(depth);
                        break;
                      }
                    }
                  }
                  if (tablePos === null) return;
                  const existing =
                    tablePos > 0 ? editor.state.doc.resolve(tablePos).nodeBefore : null;
                  if (existing?.type.name === "paragraph" && existing.attrs.fontSize === "12px") {
                    const start = tablePos - existing.nodeSize + 1;
                    editor
                      .chain()
                      .focus()
                      .setTextSelection({ from: start, to: start + existing.content.size })
                      .run();
                    return;
                  }
                  const caption = "عنوان جدول";
                  editor
                    .chain()
                    .focus()
                    .insertContentAt(tablePos, {
                      type: "paragraph",
                      attrs: { textAlign: "center", fontSize: "12px", spaceAfter: "0.5rem" },
                      content: [{ type: "text", text: caption }],
                    })
                    .setTextSelection({ from: tablePos + 1, to: tablePos + 1 + caption.length })
                    .run();
                }}
              />
              <ToolbarButton
                label={<EditorIcon name="mergeCells" />}
                title="ادغام خانه‌ها"
                disabled={!editor.can().mergeCells()}
                onClick={() => editor.chain().focus().mergeCells().run()}
              />
              <ToolbarButton
                label={<EditorIcon name="splitCell" />}
                title="تقسیم خانه"
                disabled={!editor.can().splitCell()}
                onClick={() => editor.chain().focus().splitCell().run()}
              />
              <ToolbarButton
                label={<Icon name="clear" />}
                title="حذف رنگ خانه"
                disabled={!inTable}
                onClick={() => {
                  setCellColor("backgroundColor", null);
                  setCellColor("borderColor", null);
                }}
              />
              <ToolbarButton
                label={<EditorIcon name="borderRadius" />}
                title="گوشه‌های کرو"
                active={Boolean(editor.getAttributes("table").borderRadius)}
                disabled={!inTable}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("table", {
                      borderRadius: editor.getAttributes("table").borderRadius ? null : "1",
                    })
                    .run()
                }
              />
            </div>
            <div className="flex items-center justify-start gap-0.5">
              <ToolbarButton
                label={<EditorIcon name="removeTable" />}
                title="حذف جدول"
                disabled={!editor.isActive("table")}
                onClick={() => editor.chain().focus().deleteTable().run()}
              />
              <ToolbarButton
                label={<EditorIcon name="removeRow" />}
                title="حذف سطر"
                disabled={!editor.isActive("table")}
                onClick={() => editor.chain().focus().deleteRow().run()}
              />
              <ToolbarButton
                label={<EditorIcon name="removeColumn" />}
                title="حذف ستون"
                disabled={!editor.isActive("table")}
                onClick={() => editor.chain().focus().deleteColumn().run()}
              />
              <ToolbarDropdown
                icon={<EditorIcon name="rowHeight" />}
                title="ارتفاع ردیف"
                hideValue
                active={Boolean(editor.getAttributes("tableRow").rowHeight)}
                value={(editor.getAttributes("tableRow").rowHeight as string) ?? "auto"}
                options={["auto", "2rem", "3rem", "4rem", "5rem", "6rem", "8rem"]}
                onChange={(value) =>
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("tableRow", { rowHeight: value === "auto" ? null : value })
                    .run()
                }
              />
              <CellAlignPicker
                value={`${(cellAttributes.verticalAlign as string) ?? "middle"}-${textAlignValue ?? (cellAttributes.textAlign as string) ?? "center"}`}
                onSelect={(verticalAlign, textAlign) =>
                  editor
                    .chain()
                    .focus()
                    .updateAttributes(cellType, { verticalAlign, textAlign })
                    // ترازبندی افقی همهٔ پاراگراف‌های داخل خانه هم بازنویسی شود، وگرنه استایل
                    // خود پاراگراف بر ترازبندی خانه اولویت می‌گیرد و تغییر دیده نمی‌شود؛
                    // با ذخیره روی پاراگراف، حتی اگر نما استایل خانه را بازسازی کند ترازبندی نمی‌پرد
                    .command(({ tr }) => {
                      const { selection } = tr;
                      const ranges: [number, number][] = [];
                      if (selection instanceof CellSelection) {
                        selection.forEachCell((cell, pos) => {
                          ranges.push([pos + 1, pos + 1 + cell.content.size]);
                        });
                      } else {
                        const { $from } = selection;
                        for (let depth = $from.depth; depth > 0; depth -= 1) {
                          const name = $from.node(depth).type.name;
                          if (name === "tableCell" || name === "tableHeader") {
                            ranges.push([$from.start(depth), $from.end(depth)]);
                            break;
                          }
                        }
                      }
                      if (!ranges.length) return false;
                      for (const [from, to] of ranges) {
                        tr.doc.nodesBetween(from, to, (node, pos) => {
                          if (node.isTextblock) {
                            tr.setNodeMarkup(pos, undefined, { ...node.attrs, textAlign });
                          }
                        });
                      }
                      return true;
                    })
                    .run()
                }
              />
              <span className="flex items-center gap-0.5">
                <label
                  className={`relative flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 hover:bg-gray-200 hover:text-orange-500 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300 ${
                    inTable ? "cursor-pointer" : "cursor-pointer opacity-40"
                  }`}
                  title="پس‌زمینهٔ خانهٔ جدول"
                >
                  <Icon name="color-fill" className="h-4 w-4 shrink-0" />
                  <input
                    type="color"
                    aria-label="پس‌زمینهٔ خانهٔ جدول"
                    disabled={!inTable}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    value={
                      (editor.getAttributes(
                        editor.isActive("tableHeader") ? "tableHeader" : "tableCell"
                      ).backgroundColor as string) ?? "#ffffff"
                    }
                    onChange={(e) => setCellColor("backgroundColor", e.target.value)}
                  />
                </label>
                <label
                  className={`relative flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 hover:bg-gray-200 hover:text-orange-500 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300 ${
                    inTable ? "cursor-pointer" : "cursor-pointer opacity-40"
                  }`}
                  title="رنگ بوردر خانهٔ جدول"
                >
                  <Icon name="border-color" className="h-4 w-4 shrink-0" />
                  <input
                    type="color"
                    aria-label="رنگ بوردر خانهٔ جدول"
                    disabled={!inTable}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    value={
                      (editor.getAttributes(
                        editor.isActive("tableHeader") ? "tableHeader" : "tableCell"
                      ).borderColor as string) ?? "#a5a5d2"
                    }
                    onChange={(e) => setCellColor("borderColor", e.target.value)}
                  />
                </label>
                <label
                  className={`relative flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 hover:bg-gray-200 hover:text-orange-500 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300 ${
                    inTable ? "cursor-pointer" : "cursor-pointer opacity-40"
                  }`}
                  title="رنگ پس‌زمینهٔ جدول"
                >
                  <Icon name="table-color" className="h-4 w-4 shrink-0" />
                  <input
                    type="color"
                    aria-label="رنگ پس‌زمینهٔ جدول"
                    disabled={!inTable}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    value={(editor.getAttributes("table").backgroundColor as string) ?? "#ffffff"}
                    onChange={(e) => setTableColor(e.target.value)}
                  />
                </label>
              </span>
              <TableBordersPicker
                value={(editor.getAttributes("table").hiddenBorders as string) ?? ""}
                disabled={!inTable}
                onChange={(next) =>
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("table", { hiddenBorders: next || null })
                    .run()
                }
              />
            </div>
          </div>
          <ToolbarGroup>
            <ToolbarButton
              label={<EditorIcon name="undo" />}
              title="واگرد"
              disabled={!editor.can().undo()}
              onClick={() => editor.chain().focus().undo().run()}
            />
            <ToolbarButton
              label={<EditorIcon name="redo" />}
              title="از نو"
              disabled={!editor.can().redo()}
              onClick={() => editor.chain().focus().redo().run()}
            />
          </ToolbarGroup>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-gray-200 bg-white dark:border-white/10 dark:bg-zinc-800 dark:text-white">
        <EditorContent editor={editor} className="h-full" />
      </div>
      {showTableModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="درج جدول"
          onClick={() => setShowTableModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-zinc-800"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-4 text-sm font-bold text-ink dark:text-white">درج جدول</p>
            <div className="mb-5 grid grid-cols-2 gap-3">
              <label className="text-xs text-zinc-600 dark:text-gray-300">
                تعداد سطر
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={tableSize.rows}
                  onChange={(e) =>
                    setTableSize((size) => ({
                      ...size,
                      rows: Math.min(20, Math.max(1, Number(e.target.value) || 1)),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm dark:border-white/10 dark:bg-transparent dark:text-white"
                />
              </label>
              <label className="text-xs text-zinc-600 dark:text-gray-300">
                تعداد ستون
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={tableSize.cols}
                  onChange={(e) =>
                    setTableSize((size) => ({
                      ...size,
                      cols: Math.min(20, Math.max(1, Number(e.target.value) || 1)),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm dark:border-white/10 dark:bg-transparent dark:text-white"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg border border-gray-200 px-4 py-1.5 text-xs font-dana text-zinc-600 hover:bg-gray-50 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5"
                onClick={() => setShowTableModal(false)}
              >
                لغو
              </button>
              <button
                type="button"
                className="rounded-lg bg-orange-300 px-4 py-1.5 text-xs font-bold text-zinc-800 hover:bg-orange-400"
                onClick={() => {
                  editor
                    ?.chain()
                    .focus()
                    .insertTable({
                      rows: tableSize.rows,
                      cols: tableSize.cols,
                      withHeaderRow: true,
                    })
                    .run();
                  setShowTableModal(false);
                }}
              >
                درج جدول
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ToolbarButton({
  label,
  title,
  active = false,
  disabled = false,
  onClick,
}: {
  label: ReactNode;
  title?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      // کلیک نباید فوکوس ادیتور را بدزدد
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      aria-label={title}
      title={title}
      className={`${TOOLBAR_BUTTON_CLASS} ${active ? TOOLBAR_BUTTON_ACTIVE_CLASS : ""}`}
    >
      {label}
    </button>
  );
}

/** گزینه‌های ترازبندی ۳×۳ متن خانهٔ جدول: سطر = عمودی، ستون = افقی */
const CELL_ALIGN_MATRIX = [
  ["cellAlignTopLeft", "cellAlignTopCenter", "cellAlignTopRight"],
  ["cellAlignMiddleLeft", "cellAlignCenter", "cellAlignMiddleRight"],
  ["cellAlignBottomLeft", "cellAlignBottomCenter", "cellAlignBottomRight"],
] as const;
const CELL_ALIGN_VERTICAL = ["top", "middle", "bottom"] as const;
const CELL_ALIGN_HORIZONTAL = ["left", "center", "right"] as const;
/** برچسب راهنمای ترازبندی به زبان رابط */
const CELL_ALIGN_LABELS: Record<"fa" | "en", Record<string, string>> = {
  fa: { top: "بالا", middle: "وسط", bottom: "پایین", left: "چپ", center: "وسط", right: "راست" },
  en: { top: "Top", middle: "Middle", bottom: "Bottom", left: "Left", center: "Center", right: "Right" },
};

/** انتخاب‌گر ترازبندی متن داخل خانهٔ جدول (افقی × عمودی) */
function CellAlignPicker({
  value,
  onSelect,
}: {
  /** مثل «middle-center» */
  value: string;
  onSelect: (vertical: string, horizontal: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const { locale, dir } = useLocale();
  const [vertical = "middle", horizontal = "center"] = value.split("-");
  /** در RTL اولین ستون گرید سمت راست است، پس ترتیب ستون‌ها برعکس می‌شود تا ستون راست = ترازبندی راست */
  const horizontalOptions = dir === "rtl" ? [...CELL_ALIGN_HORIZONTAL].reverse() : CELL_ALIGN_HORIZONTAL;
  const alignLabel = (v: string, h: string) => {
    const labels = CELL_ALIGN_LABELS[locale === "fa" ? "fa" : "en"];
    return `${labels[v]} - ${labels[h]}`;
  };
  const rowIndex = Math.max(0, (CELL_ALIGN_VERTICAL as readonly string[]).indexOf(vertical));
  const colIndex = Math.max(0, (CELL_ALIGN_HORIZONTAL as readonly string[]).indexOf(horizontal));
  return (
    <span className="relative">
      <button
        type="button"
        title="ترازبندی متن خانهٔ جدول"
        aria-label="ترازبندی متن خانهٔ جدول"
        aria-haspopup="grid"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((prev) => !prev)}
        className={`${TOOLBAR_BUTTON_CLASS} gap-1 bg-gray-200 dark:bg-white/10 ${open ? TOOLBAR_BUTTON_ACTIVE_CLASS : ""}`}
      >
        <EditorIcon name={CELL_ALIGN_MATRIX[rowIndex][colIndex]} className="h-4 w-4" />
        <EditorIcon
          name="chevronDown"
          className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <>
          <span className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <span className="absolute start-[-2.625rem] top-full z-40 mt-1 grid w-[4.875rem] grid-cols-3 gap-0 rounded-lg border border-gray-200 bg-white p-0.5 shadow-lg dark:border-white/10 dark:bg-zinc-800">
            {CELL_ALIGN_VERTICAL.map((v, row) =>
              horizontalOptions.map((h) => (
                <button
                  key={`${v}-${h}`}
                  type="button"
                  title={alignLabel(v, h)}
                  aria-label={alignLabel(v, h)}
                  aria-pressed={v === vertical && h === horizontal}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onSelect(v, h);
                    setOpen(false);
                  }}
                  className={`flex h-6 w-full cursor-pointer items-center justify-center rounded transition-colors hover:bg-gray-100 dark:hover:bg-white/10 ${
                    v === vertical && h === horizontal
                      ? TOOLBAR_BUTTON_ACTIVE_CLASS
                      : "text-zinc-500 dark:text-gray-300"
                  }`}
                >
                  <EditorIcon name={CELL_ALIGN_MATRIX[row][CELL_ALIGN_HORIZONTAL.indexOf(h)]} className="h-4 w-4" />
                </button>
              ))
            )}
          </span>
        </>
      )}
    </span>
  );
}

/** گروه ابزارها در دو ردیف، شبیه بخش‌بندی نوار Word */
/** سمت‌های بوردر جدول که قابل حذف‌اند */
const TABLE_BORDER_SIDES = ["top", "bottom", "left", "right", "vertical", "horizontal"] as const;

/** آیتم‌های منوی بوردر جدول به همان ترتیب آیکون‌های استاندارد */
const TABLE_BORDER_OPTIONS = [
  { key: "border", icon: "border", title: "بوردر کلی" },
  { key: "top", icon: "borderTop", title: "بوردر بالا" },
  { key: "vertical", icon: "borderVertical", title: "خطوط عمودی" },
  { key: "bottom", icon: "borderBottom", title: "بوردر پایین" },
  { key: "left", icon: "borderLeft", title: "بوردر چپ" },
  { key: "none", icon: "borderNone", title: "بدون بوردر" },
  { key: "right", icon: "borderRight", title: "بوردر راست" },
  { key: "horizontal", icon: "borderHorizontal", title: "خطوط افقی" },
  { key: "all", icon: "borderAll", title: "همهٔ بوردرها" },
] as const;

/** منوی حذف/بازگردانی بوردرهای جدول - هر سمت جداگانه قابل انتخاب است */
function TableBordersPicker({
  value,
  onChange,
  disabled = false,
}: {
  /** سمت‌های حذف‌شده با فاصله، مثل «top left» */
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const hidden = new Set(value.split(/\s+/).filter(Boolean));
  const toggle = (key: string) => {
    if (key === "all") {
      onChange("");
      return;
    }
    if (key === "none") {
      onChange(TABLE_BORDER_SIDES.join(" "));
      return;
    }
    if (key === "border") {
      onChange(hidden.size ? "" : TABLE_BORDER_SIDES.join(" "));
      return;
    }
    const next = new Set(hidden);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange([...next].join(" "));
  };
  const isActive = (key: string) => {
    if (key === "all") return hidden.size === 0;
    if (key === "none" || key === "border") return hidden.size === TABLE_BORDER_SIDES.length;
    return hidden.has(key);
  };
  return (
    <span className="relative">
      <button
        type="button"
        title="بوردر جدول"
        aria-label="بوردر جدول"
        aria-haspopup="true"
        aria-expanded={open}
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((prev) => !prev)}
        className={`${TOOLBAR_BUTTON_CLASS} ${open || hidden.size ? TOOLBAR_BUTTON_ACTIVE_CLASS : ""}`}
      >
        <EditorIcon name="border" />
      </button>
      {open && (
        <>
          <span className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <span
            role="menu"
            aria-label="بوردر جدول"
            className="absolute end-0 top-full z-40 mt-1 grid w-[4.875rem] grid-cols-3 gap-0 rounded-lg border border-gray-200 bg-white p-0.5 shadow-lg dark:border-white/10 dark:bg-zinc-800"
          >
            {TABLE_BORDER_OPTIONS.map((option) => (
              <button
                key={option.key}
                type="button"
                title={option.title}
                aria-label={option.title}
                aria-pressed={isActive(option.key)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => toggle(option.key)}
                className={`flex h-6 w-full items-center justify-center rounded transition-colors hover:bg-gray-100 dark:hover:bg-white/10 ${
                  isActive(option.key)
                    ? TOOLBAR_BUTTON_ACTIVE_CLASS
                    : "text-zinc-500 dark:text-gray-300"
                }`}
              >
                <EditorIcon name={option.icon} className="h-4 w-4" />
              </button>
            ))}
          </span>
        </>
      )}
    </span>
  );
}

function ToolbarGroup({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-flow-col grid-rows-2 content-center justify-items-center gap-0.5 rounded-lg border border-gray-100 p-1 dark:border-white/5">
      {children}
    </div>
  );
}

/** سلکت کوچک نوار ابزار با لیست بازشوندهٔ هم‌عرض و کمی فاصله */
type ToolbarOption = string | { value: string; label: string };

function ToolbarDropdown({
  icon,
  title,
  value,
  options,
  onChange,
  hideValue = false,
  active = false,
}: {
  icon?: ReactNode;
  title: string;
  value: string;
  options: readonly ToolbarOption[];
  onChange: (value: string) => void;
  hideValue?: boolean;
  active?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative">
      <button
        type="button"
        title={title}
        aria-label={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((prev) => !prev)}
        className={`${TOOLBAR_BUTTON_CLASS} gap-1 ${hideValue ? "min-w-6" : "min-w-16"} ${open || active ? TOOLBAR_BUTTON_ACTIVE_CLASS : "bg-gray-200 dark:bg-white/10"}`}
      >
        {icon}
        {!hideValue && <span className="min-w-3 text-center text-[11px]">{value}</span>}
        <EditorIcon
          name="chevronDown"
          className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <>
          <span className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <span
            role="listbox"
            aria-label={title}
            className="absolute start-0 top-full z-40 mt-1 flex w-max min-w-full flex-col rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-white/10 dark:bg-zinc-800"
          >
            {options.map((option) => {
              const optionValue = typeof option === "string" ? option : option.value;
              const optionLabel = typeof option === "string" ? option : option.label;
              return (
                <button
                  key={optionValue}
                  type="button"
                  role="option"
                  aria-selected={optionValue === value}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(optionValue);
                    setOpen(false);
                  }}
                  className={`cursor-pointer whitespace-nowrap rounded px-2 py-0.5 text-center text-[11px] transition-colors hover:bg-gray-100 dark:hover:bg-white/10 ${
                    optionValue === value
                      ? "bg-orange-300/20 font-bold text-orange-500 dark:text-orange-200"
                      : "text-zinc-600 dark:text-gray-300"
                  }`}
                >
                  {optionLabel}
                </button>
              );
            })}
          </span>
        </>
      )}
    </span>
  );
}
