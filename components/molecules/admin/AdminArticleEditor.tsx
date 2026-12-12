"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import Highlight from "@tiptap/extension-highlight";
import { BackgroundColor, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import { Details, DetailsContent, DetailsSummary } from "@tiptap/extension-details";
import { Emoji, emojis as emojiItems } from "@tiptap/extension-emoji";
import TextAlign from "@tiptap/extension-text-align";
import { NodeSelection, Selection } from "@tiptap/pm/state";
import { CellSelection, TableMap } from "@tiptap/pm/tables";
import { articleMarkdownToHtml, isArticleHtml, mergeInlineCodeLines } from "@/lib/article-content";
import { Icon } from "@/components/atoms/Icon";
import { ScrollAreaScrollbarRail } from "@/components/atoms/ScrollAreaScrollbarRail";
import { useLocale } from "@/components/providers/LocaleProvider";
import { EditorIcon } from "./ArticleEditorIcons";
import { attachCornerResize } from "./article-editor/resize";
import {
  handleRowResizeMouseLeave,
  rowResizeMouseDown,
  rowResizeMouseMove,
  rtlColumnResizeMouseDown,
  rtlColumnResizeMouseMove,
  setRowResizeCursor,
  setRowResizeLine,
  tableBorderMouseDown,
  tableBorderMouseUp,
} from "./article-editor/table-resize";
import { applyMediaAlign, mediaAlignStyle, parseMediaAlign } from "./article-editor/media-align";
import { ColorField } from "./article-editor/ColorField";
import { VideoEmbed, toEmbedUrl } from "./article-editor/extensions/video";
import {
  ImageUploadIndicator,
  imageUploadPluginKey,
} from "./article-editor/extensions/image-upload";
import {
  CellAlignPicker,
  PercentField,
  TableBordersPicker,
  ToolbarButton,
  ToolbarDropdown,
  ToolbarGroup,
} from "./article-editor/ArticleEditorToolbar";
import {
  ArticleCodeBlock,
  StyledBulletList,
  StyledOrderedList,
  toggleCodeBlockMerged,
} from "./article-editor/extensions/lists-code";
import {
  BULLET_LIST_STYLES,
  DigitStyle,
  FONT_SIZES,
  LineHeight,
  ORDERED_LIST_STYLES,
  Subscript,
  Superscript,
  TabIndent,
  TextDirection,
} from "./article-editor/extensions/typography";

/**
 * عرض درصدی تصویر/ویدیو: هماندازهٔ خانهٔ دکمه‌اش، عدد با علامت درصد و مثلث‌های کوچک کم/زیاد
 * که کمی از لبه فاصله دارند. عدد کمی به سمت راست (دور از مثلث‌ها) و کمی درشت‌تر و بولد است.
 */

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
/** ایموجی‌های پرکاربرد برای انتخابگر (درج به‌صورت متن ساده) */
/** اندازه‌های فونت ادیتور — مشترک بین لیست انتخاب و دکمه‌های A+/A− */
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


/** تصویر با عرض اختیاری (درصد)، ترازبندی/جهت اختیاری و دستهٔ کشیدن گوشه */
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
      textAlign: {
        default: null,
        parseHTML: (element) => parseMediaAlign(element as HTMLElement),
        renderHTML: (attributes) =>
          attributes.textAlign
            ? { style: `display: block; ${mediaAlignStyle(attributes.textAlign)}` }
            : {},
      },
      dir: {
        default: null,
        parseHTML: (element) => element.getAttribute("dir"),
        renderHTML: (attributes) => (attributes.dir ? { dir: attributes.dir } : {}),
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
        const width = (currentNode.attrs.width as string | null) ?? "";
        const align = currentNode.attrs.textAlign as string | null;
        wrap.style.width = width;
        // ترازبندی فقط با کادر بلوکی معنا دارد؛ بدون عرض ثبت‌شده به اندازهٔ خود تصویر
        wrap.style.display = align ? "block" : "";
        if (align && !width) wrap.style.width = "fit-content";
        applyMediaAlign(wrap, align);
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
  const emojiAnchorRef = useRef<HTMLSpanElement>(null);
  const emojiPanelRef = useRef<HTMLDivElement>(null);
  const [emojiPanelPos, setEmojiPanelPos] = useState<{
    top: number;
    left: number;
    maxHeight: number;
  } | null>(null);
  const [showTableGrid, setShowTableGrid] = useState(false);

  const [tableGrid, setTableGrid] = useState({ rows: 0, cols: 0 });
  const [showTableModal, setShowTableModal] = useState(false);
  const [tableSize, setTableSize] = useState({ rows: 3, cols: 3 });

  const closeEmojiPanel = useCallback(() => {
    setShowEmoji(false);
    setEmojiPanelPos(null);
  }, []);

  /**
   * پنل ایموجی با موقعیت ثابت باز می‌شود تا از کادرهای overflow-hidden بیرون
   * بزند؛ اگر زیر دکمه جا نبود، بالای آن باز می‌شود.
   */
  const toggleEmojiPanel = useCallback(() => {
    if (showEmoji) {
      closeEmojiPanel();
      return;
    }
    const rect = emojiAnchorRef.current?.getBoundingClientRect();
    if (!rect) return;
    const margin = 8;
    const gap = 4;
    const panelWidth = 288; // w-72
    const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const openUp = spaceBelow < 160 && spaceAbove > spaceBelow;
    // ۳۲۰ = ارتفاع کامل ۹ ردیف ایموجی در عرض باریک‌تر؛ ردیف آخر نصفه نماند
    const maxHeight = Math.max(120, Math.min(320, openUp ? spaceAbove : spaceBelow));
    setEmojiPanelPos({
      top: openUp ? rect.top - gap - maxHeight : Math.min(rect.bottom + gap, window.innerHeight - margin - maxHeight),
      left: Math.min(Math.max(margin, rect.left), window.innerWidth - panelWidth - margin),
      maxHeight,
    });
    setShowEmoji(true);
  }, [showEmoji, closeEmojiPanel]);

  // با اسکرول یا تغییر اندازهٔ صفحه، پنل ثابت جابه‌جا می‌شود؛ بسته شود
  useEffect(() => {
    if (!showEmoji) return;
    const handleScroll = (event: Event) => {
      const panel = emojiPanelRef.current;
      if (panel && event.target instanceof Node && panel.contains(event.target)) return;
      closeEmojiPanel();
    };
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", closeEmojiPanel);
    return () => {
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", closeEmojiPanel);
    };
  }, [showEmoji, closeEmojiPanel]);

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
          handleRowResizeMouseLeave(view);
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

  /** انتخاب عکس یا ویدیو: آیکون‌های درج جای خود را به فیلد عرض می‌دهند */
  const imageSelected = !!editor?.isActive("image");
  const videoSelected = !!editor?.isActive("videoEmbed");
  const mediaSelected = imageSelected || videoSelected;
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
  /** عکس/ویدیوی انتخاب‌شده: ترازبندی و جهت مخصوص خودش (پاراگراف اطراف ملاک نیست) */
  const mediaNodeName = imageSelected ? ("image" as const) : videoSelected ? ("videoEmbed" as const) : null;
  const mediaAttrs = mediaNodeName && editor ? editor.getAttributes(mediaNodeName) : {};
  const mediaDir = (mediaAttrs.dir as "rtl" | "ltr" | null) ?? null;
  const mediaAlign = (mediaAttrs.textAlign as string | null) ?? null;
  /** جهت مؤثر رسانه؛ پیش‌فرض مثل ورد سمت شروع جهت صفحه است */
  const mediaEffectiveDir: "rtl" | "ltr" = mediaDir ?? pageDir;
  const mediaEffectiveAlign = mediaAlign ?? (mediaEffectiveDir === "rtl" ? "right" : "left");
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
    if (!editor) return;
    if (mediaNodeName) {
      // جهت روی عکس/ویدیو ذخیره می‌شود و تراز به همان سمت می‌رود؛ وسط‌چین دست نمی‌خورد
      const nextAlign = mediaAlign === "center" ? "center" : next === "rtl" ? "right" : "left";
      editor.chain().focus().updateAttributes(mediaNodeName, { dir: next, textAlign: nextAlign }).run();
      return;
    }
    if (textDir === next) return;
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
    if (mediaNodeName) {
      // هم‌تراز برای عکس/ویدیو معنا ندارد؛ فقط چپ/وسط/راست
      if (value !== "justify") {
        editor.chain().focus().updateAttributes(mediaNodeName, { textAlign: value }).run();
      }
      return;
    }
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
                active={mediaSelected ? mediaEffectiveDir === "rtl" : textDir === "rtl"}
                onClick={() => setDirection("rtl")}
              />
              <ToolbarButton
                label={<EditorIcon name="directionLtr" className="h-[22px] w-[22px]" />}
                title="چپ‌به‌راست (LTR)"
                active={mediaSelected ? mediaEffectiveDir === "ltr" : textDir === "ltr"}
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
                active={!mediaSelected && effectiveAlign === "justify"}
                onClick={() => applyAlign("justify")}
              />
              <ToolbarButton
                label={<EditorIcon name="alignRight" className="h-[22px] w-[22px]" />}
                title="راست‌چین"
                active={
                  mediaSelected
                    ? mediaEffectiveAlign === "right"
                    : tableSelected
                      ? tableAlignValue === "right"
                      : effectiveAlign === "right"
                }
                onClick={() => applyAlign("right")}
              />
              <ToolbarButton
                label={<EditorIcon name="alignCenter" className="h-[22px] w-[22px]" />}
                title="وسط‌چین"
                active={
                  mediaSelected
                    ? mediaEffectiveAlign === "center"
                    : tableSelected
                      ? tableAlignValue === "center"
                      : effectiveAlign === "center"
                }
                onClick={() => applyAlign("center")}
              />
              <ToolbarButton
                label={<EditorIcon name="alignLeft" className="h-[22px] w-[22px]" />}
                title="چپ‌چین"
                active={
                  mediaSelected
                    ? mediaEffectiveAlign === "left"
                    : tableSelected
                      ? tableAlignValue === "left"
                      : effectiveAlign === "left"
                }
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
            <ColorField
              title="رنگ متن"
              sample="text"
              value={(editor.getAttributes("textStyle").color as string) ?? "#303042"}
              onChange={(hex) => editor.chain().focus().setColor(hex).run()}
            >
              <EditorIcon name="textColor" />
            </ColorField>
            <ToolbarButton
              label={<span dir="ltr" className="text-sm">A+</span>}
              title="افزایش اندازه فونت"
              onClick={() => stepFontSize(1)}
            />
            <ColorField
              title="رنگ پس‌زمینهٔ متن"
              value={(editor.getAttributes("textStyle").backgroundColor as string) ?? "#fff3c4"}
              onChange={(hex) => editor.chain().focus().setBackgroundColor(hex).run()}
            >
              <EditorIcon name="backgroundColor" />
            </ColorField>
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
          <ToolbarGroup className="relative">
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
            {/* ردیف اول: لینک و ایموجی · ردیف دوم: درج عکس و ویدیو */}
            <ToolbarButton
              label={<EditorIcon name="link" />}
              title="لینک"
              active={editor.isActive("link")}
              onClick={setLink}
            />
            <ToolbarButton
              hidden={mediaSelected}
              label={<EditorIcon name="image" />}
              title="تصویر"
              disabled={!onImageUpload || uploadingImage}
              onClick={() => imageInputRef.current?.click()}
            />
            <span ref={emojiAnchorRef} className="relative">
              <ToolbarButton
                label={<EditorIcon name="emoji" />}
                title="ایموجی"
                active={showEmoji}
                onClick={toggleEmojiPanel}
              />
              {showEmoji && emojiPanelPos && (
                <>
                  <span className="fixed inset-0 z-30" onClick={closeEmojiPanel} />
                  {/* پنل ایموجی با موقعیت ثابت از زیر دکمه باز می‌شود؛ ده ستون در دسکتاپ */}
                  <div
                    ref={emojiPanelRef}
                    className="fixed z-40 grid w-72 grid-cols-9 content-start gap-1 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-lg lg:grid-cols-10 dark:border-white/10 dark:bg-zinc-800"
                    style={{ top: emojiPanelPos.top, left: emojiPanelPos.left, maxHeight: emojiPanelPos.maxHeight }}
                  >
                    {EMOJI_PICKER.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        className="rounded p-0.5 text-lg leading-6 hover:bg-gray-100 dark:hover:bg-white/10"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          editor.chain().focus().insertContent(emoji).run();
                          closeEmojiPanel();
                        }}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </span>
            <ToolbarButton
              hidden={mediaSelected}
              label={<EditorIcon name="video" />}
              title="ویدیو (یوتیوب/آپارات)"
              onClick={addVideo}
            />
            {/* با انتخاب عکس/ویدیو، فیلد عرض دقیقاً جای همان دو آیکون (ردیف دوم)
                می‌نشیند؛ عرض گروه تغییری نمی‌کند و با دیسلکت به حالت قبل برمی‌گردد */}
            <span
              aria-hidden={!mediaSelected}
              inert={!mediaSelected}
              className={`absolute bottom-1 start-1 end-1 flex h-6 items-center justify-center transition-opacity duration-200 ${
                mediaSelected ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              {imageSelected ? (
                <PercentField
                  ariaLabel="عرض دلخواه تصویر (درصد)"
                  value={Number.parseInt(String(editor.getAttributes("image").width ?? ""), 10) || null}
                  onChange={(width) =>
                    editor.chain().updateAttributes("image", { width: `${width}%` }).run()
                  }
                />
              ) : (
                <PercentField
                  ariaLabel="عرض دلخواه ویدیو (درصد)"
                  value={
                    Number.parseInt(String(editor.getAttributes("videoEmbed").width ?? ""), 10) || null
                  }
                  onChange={(width) =>
                    editor.chain().updateAttributes("videoEmbed", { width: `${width}%` }).run()
                  }
                />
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
                <ColorField
                  title="پس‌زمینهٔ خانهٔ جدول"
                  disabled={!inTable}
                  value={
                    (editor.getAttributes(
                      editor.isActive("tableHeader") ? "tableHeader" : "tableCell"
                    ).backgroundColor as string) ?? "#ffffff"
                  }
                  onChange={(hex) => setCellColor("backgroundColor", hex)}
                >
                  <Icon name="color-fill" className="h-4 w-4 shrink-0" />
                </ColorField>
                <ColorField
                  title="رنگ بوردر خانهٔ جدول"
                  disabled={!inTable}
                  value={
                    (editor.getAttributes(
                      editor.isActive("tableHeader") ? "tableHeader" : "tableCell"
                    ).borderColor as string) ?? "#a5a5d2"
                  }
                  onChange={(hex) => setCellColor("borderColor", hex)}
                >
                  <Icon name="border-color" className="h-4 w-4 shrink-0" />
                </ColorField>
                <ColorField
                  title="رنگ پس‌زمینهٔ جدول"
                  disabled={!inTable}
                  value={(editor.getAttributes("table").backgroundColor as string) ?? "#ffffff"}
                  onChange={(hex) => setTableColor(hex)}
                >
                  <Icon name="table-color" className="h-4 w-4 shrink-0" />
                </ColorField>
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
      <ScrollAreaScrollbarRail className="min-h-0 flex-1">
        {(scrollRef) => (
          <div
            ref={scrollRef}
            className="no-scrollbar min-h-0 flex-1 overflow-y-auto rounded-xl border border-gray-200 bg-white dark:border-white/10 dark:bg-zinc-800 dark:text-white"
          >
            <EditorContent editor={editor} className="h-full" />
          </div>
        )}
      </ScrollAreaScrollbarRail>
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

