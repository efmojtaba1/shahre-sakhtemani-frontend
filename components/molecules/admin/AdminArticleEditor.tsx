"use client";

import { useCallback, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { articleMarkdownToHtml, isArticleHtml } from "@/lib/article-content";

const TOOLBAR_BUTTON_CLASS =
  "cursor-pointer rounded-lg border border-gray-200 px-2 py-1 text-xs font-dana text-zinc-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5";
const TOOLBAR_BUTTON_ACTIVE_CLASS =
  "border-orange-300 bg-orange-300/15 text-orange-500 dark:text-orange-200";

interface AdminArticleEditorProps {
  /** HTML ادیتور یا مارک‌داون قدیمی — مارک‌داون فقط یک‌بار هنگام باز شدن تبدیل می‌شود */
  value: string;
  onChange: (html: string) => void;
  dir?: "rtl" | "ltr";
  placeholder?: string;
  className?: string;
}

/**
 * ویرایشگر متن مقاله (TipTap) — WYSIWYG با خروجی HTML.
 * فقط بلوک‌هایی که سایت بلاگ رندر می‌کند: H2/H3، پاراگراف، لیست، نقل‌قول،
 * بولد/ایتالیک و لینک؛ عمداً امکانات بیشتر (جدول، عکس درون‌متن) فعال نیست.
 */
export function AdminArticleEditor({
  value,
  onChange,
  dir = "rtl",
  placeholder,
  className,
}: AdminArticleEditorProps) {
  // تبدیل یک‌بارهٔ محتوای قدیمی به HTML — نه در هر رندر
  const [initialContent] = useState(() =>
    isArticleHtml(value) ? value : articleMarkdownToHtml(value)
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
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
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
  }, [editor]);

  return (
    <div className={`admin-article-editor flex min-h-0 flex-1 flex-col ${className ?? ""}`}>
      {editor && (
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 pb-2" role="toolbar" aria-label="ابزارهای متن مقاله">
          <ToolbarButton
            label="تیتر بخش (H2)"
            active={editor.isActive("heading", { level: 2 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          />
          <ToolbarButton
            label="زیرتیتر (H3)"
            active={editor.isActive("heading", { level: 3 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          />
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
            label="فهرست گلوله‌ای"
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          />
          <ToolbarButton
            label="فهرست شماره‌دار"
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          />
          <ToolbarButton
            label="نقل‌قول"
            active={editor.isActive("blockquote")}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          />
          <ToolbarButton
            label="لینک"
            active={editor.isActive("link")}
            onClick={setLink}
          />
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
      <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-gray-200 bg-field dark:border-white/10">
        <EditorContent editor={editor} className="h-full" />
      </div>
    </div>
  );
}

function ToolbarButton({
  label,
  active = false,
  disabled = false,
  onClick,
}: {
  label: string;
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
      className={`${TOOLBAR_BUTTON_CLASS} ${active ? TOOLBAR_BUTTON_ACTIVE_CLASS : ""}`}
    >
      {label}
    </button>
  );
}
