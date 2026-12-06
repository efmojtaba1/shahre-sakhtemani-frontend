"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import TextAlign from "@tiptap/extension-text-align";
import { articleMarkdownToHtml, isArticleHtml } from "@/lib/article-content";

const TOOLBAR_BUTTON_CLASS =
  "cursor-pointer rounded-lg border border-gray-200 px-2 py-1 text-xs font-dana text-zinc-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5";
const TOOLBAR_BUTTON_ACTIVE_CLASS =
  "border-orange-300 bg-orange-300/15 text-orange-500 dark:text-orange-200";
const TOOLBAR_SEPARATOR_CLASS =
  "mx-0.5 h-5 w-px shrink-0 self-center bg-gray-200 dark:bg-white/10";

/** خانهٔ جدول با رنگ پس‌زمینه/بوردر اختیاری (در بلاگ سانیتایز می‌شود) */
const CELL_COLOR_ATTRIBUTES = {
  backgroundColor: {
    default: null,
    parseHTML: (element: HTMLElement) => element.style.backgroundColor || null,
  },
  borderColor: {
    default: null,
    parseHTML: (element: HTMLElement) => element.style.borderColor || null,
  },
};

/** یک style ترکیبی از هر دو رنگ — دو attribute جدا آخرین style را بازنویسی می‌کرد */
function renderCellColorStyle(attributes: Record<string, unknown>) {
  const styles: string[] = [];
  if (attributes.backgroundColor) styles.push(`background-color: ${attributes.backgroundColor}`);
  if (attributes.borderColor) styles.push(`border-color: ${attributes.borderColor}`);
  return styles.length ? { style: styles.join("; ") } : {};
}

const ColoredTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      ...CELL_COLOR_ATTRIBUTES,
      backgroundColor: {
        ...CELL_COLOR_ATTRIBUTES.backgroundColor,
        renderHTML: (attributes) => renderCellColorStyle(attributes),
      },
    };
  },
});

const ColoredTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      ...CELL_COLOR_ATTRIBUTES,
      backgroundColor: {
        ...CELL_COLOR_ATTRIBUTES.backgroundColor,
        renderHTML: (attributes) => renderCellColorStyle(attributes),
      },
    };
  },
});

/** تصویر با عرض اختیاری (درصد) — در بلاگ به style width تبدیل می‌شود */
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
    isArticleHtml(value) ? value : articleMarkdownToHtml(value)
  );
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      // همهٔ بلوک‌های پایه (بولد…لیست‌ها…لینک) از StarterKit؛ تیتر فقط H2..H4
      // چون H1 عنوان خود مقاله است
      StarterKit.configure({ heading: { levels: [2, 3, 4] } }),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Highlight,
      TextStyle,
      Color,
      Table.configure({ resizable: false }),
      TableRow,
      ColoredTableHeader,
      ColoredTableCell,
      ResizableImage,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        dir,
        class: "tiptap min-h-[14rem] px-3 py-2 text-sm leading-7 outline-none",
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

  async function insertImage(file: File) {
    if (!editor || !onImageUpload) return;
    setUploadingImage(true);
    try {
      const url = await onImageUpload(file);
      if (url) editor.chain().focus().setImage({ src: url, alt: file.name }).run();
    } finally {
      setUploadingImage(false);
    }
  }

  return (
    <div className={`admin-article-editor flex min-h-0 flex-1 flex-col ${className ?? ""}`}>
      {editor && (
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 pb-2" role="toolbar" aria-label="ابزارهای متن مقاله">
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
          <ToolbarButton
            label="H4"
            title="تیتر کوچک"
            active={editor.isActive("heading", { level: 4 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
          />
          <span className={TOOLBAR_SEPARATOR_CLASS} aria-hidden />
          <ToolbarButton
            label="بولد"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          />
          <ToolbarButton
            label="ایتالیک"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          />
          <ToolbarButton
            label="زیرخط"
            active={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          />
          <ToolbarButton
            label="خط‌خورده"
            active={editor.isActive("strike")}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          />
          <ToolbarButton
            label="کد"
            active={editor.isActive("code")}
            onClick={() => editor.chain().focus().toggleCode().run()}
          />
          <ToolbarButton
            label="هایلایت"
            active={editor.isActive("highlight")}
            onClick={() => editor.chain().focus().toggleHighlight().run()}
          />
          <label
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 px-1.5 py-1 text-xs font-dana text-zinc-600 dark:border-white/10 dark:text-gray-300"
            title="رنگ متن"
          >
            رنگ متن
            <input
              type="color"
              aria-label="رنگ متن"
              className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
              value={(editor.getAttributes("textStyle").color as string) ?? "#303042"}
              onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
            />
          </label>
          <ToolbarButton
            label="حذف رنگ"
            title="حذف رنگ متن"
            active={!editor.isActive("textStyle")}
            onClick={() => editor.chain().focus().unsetColor().run()}
          />
          <span className={TOOLBAR_SEPARATOR_CLASS} aria-hidden />
          <ToolbarButton
            label="گلوله‌ای"
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          />
          <ToolbarButton
            label="شماره‌دار"
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          />
          <ToolbarButton
            label="چک‌لیست"
            active={editor.isActive("taskList")}
            onClick={() => editor.chain().focus().toggleTaskList().run()}
          />
          <span className={TOOLBAR_SEPARATOR_CLASS} aria-hidden />
          <ToolbarButton
            label="نقل‌قول"
            active={editor.isActive("blockquote")}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          />
          <ToolbarButton
            label="بلوک کد"
            active={editor.isActive("codeBlock")}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          />
          <ToolbarButton
            label="خط افقی"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          />
          <span className={TOOLBAR_SEPARATOR_CLASS} aria-hidden />
          <ToolbarButton
            label="لینک"
            active={editor.isActive("link")}
            onClick={setLink}
          />
          {onImageUpload && (
            <>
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
              <ToolbarButton
                label={uploadingImage ? "در حال آپلود…" : "تصویر"}
                disabled={uploadingImage}
                onClick={() => imageInputRef.current?.click()}
              />
            </>
          )}
          {editor.isActive("image") && (
            <>
              {(["25%", "50%", "75%", "100%"] as const).map((w) => (
                <ToolbarButton
                  key={w}
                  label={w}
                  title={`عرض تصویر ${w}`}
                  active={editor.getAttributes("image").width === w}
                  onClick={() => editor.chain().focus().updateAttributes("image", { width: w }).run()}
                />
              ))}
            </>
          )}
          <span className={TOOLBAR_SEPARATOR_CLASS} aria-hidden />
          <ToolbarButton
            label="درج جدول"
            onClick={() =>
              editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            }
          />
          <ToolbarButton
            label="+سطر"
            disabled={!editor.isActive("table")}
            onClick={() => editor.chain().focus().addRowAfter().run()}
          />
          <ToolbarButton
            label="−سطر"
            disabled={!editor.isActive("table")}
            onClick={() => editor.chain().focus().deleteRow().run()}
          />
          <ToolbarButton
            label="+ستون"
            disabled={!editor.isActive("table")}
            onClick={() => editor.chain().focus().addColumnAfter().run()}
          />
          <ToolbarButton
            label="−ستون"
            disabled={!editor.isActive("table")}
            onClick={() => editor.chain().focus().deleteColumn().run()}
          />
          <ToolbarButton
            label="حذف جدول"
            disabled={!editor.isActive("table")}
            onClick={() => editor.chain().focus().deleteTable().run()}
          />
          {editor.isActive("table") && (
            <>
              <label
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 px-1.5 py-1 text-xs font-dana text-zinc-600 dark:border-white/10 dark:text-gray-300"
                title="پس‌زمینهٔ خانهٔ جدول"
              >
                پس‌زمینه
                <input
                  type="color"
                  aria-label="پس‌زمینهٔ خانهٔ جدول"
                  className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  value={
                    (editor.getAttributes(
                      editor.isActive("tableHeader") ? "tableHeader" : "tableCell"
                    ).backgroundColor as string) ?? "#ffffff"
                  }
                  onChange={(e) => setCellColor("backgroundColor", e.target.value)}
                />
              </label>
              <label
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-gray-200 px-1.5 py-1 text-xs font-dana text-zinc-600 dark:border-white/10 dark:text-gray-300"
                title="رنگ بوردر خانهٔ جدول"
              >
                بوردر
                <input
                  type="color"
                  aria-label="رنگ بوردر خانهٔ جدول"
                  className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  value={
                    (editor.getAttributes(
                      editor.isActive("tableHeader") ? "tableHeader" : "tableCell"
                    ).borderColor as string) ?? "#a5a5d2"
                  }
                  onChange={(e) => setCellColor("borderColor", e.target.value)}
                />
              </label>
              <ToolbarButton
                label="حذف رنگ خانه"
                onClick={() => {
                  setCellColor("backgroundColor", null);
                  setCellColor("borderColor", null);
                }}
              />
            </>
          )}
          <span className={TOOLBAR_SEPARATOR_CLASS} aria-hidden />
          <ToolbarButton
            label={<AlignIcon align="right" />}
            title="راست‌چین"
            active={editor.isActive({ textAlign: "right" })}
            onClick={() => editor.chain().focus().setTextAlign("right").run()}
          />
          <ToolbarButton
            label={<AlignIcon align="center" />}
            title="وسط‌چین"
            active={editor.isActive({ textAlign: "center" })}
            onClick={() => editor.chain().focus().setTextAlign("center").run()}
          />
          <ToolbarButton
            label={<AlignIcon align="left" />}
            title="چپ‌چین"
            active={editor.isActive({ textAlign: "left" })}
            onClick={() => editor.chain().focus().setTextAlign("left").run()}
          />
          <span className={TOOLBAR_SEPARATOR_CLASS} aria-hidden />
          <ToolbarButton
            label="واگرد"
            disabled={!editor.can().undo()}
            onClick={() => editor.chain().focus().undo().run()}
          />
          <ToolbarButton
            label="از نو"
            disabled={!editor.can().redo()}
            onClick={() => editor.chain().focus().redo().run()}
          />
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-gray-200 bg-field dark:border-white/10 dark:bg-zinc-800 dark:text-white">
        <EditorContent editor={editor} className="h-full" />
      </div>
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

/** آیکون تراز متن — خطوط هم‌جهت با چینش */
function AlignIcon({ align }: { align: "left" | "center" | "right" }) {
  const widths = [18, 12, 18, 10];
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      aria-hidden
    >
      {widths.map((w, i) => {
        const y = 5 + i * 4.5;
        const x = align === "left" ? 3 : align === "right" ? 21 - w : (24 - w) / 2;
        return <line key={i} x1={x} y1={y} x2={x + w} y2={y} />;
      })}
    </svg>
  );
}
