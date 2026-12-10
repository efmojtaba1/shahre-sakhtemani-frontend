import { Editor } from "@tiptap/core";
import { BulletList, OrderedList } from "@tiptap/extension-list";
import { Plugin, Selection } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { CodeBlock } from "@tiptap/extension-code-block";
import { CODE_COPIED_ICON, CODE_COPY_ICON } from "@/lib/code-copy";

/** استایل مارکر لیست (گلوله‌ای/شماره‌دار) به‌صورت style ذخیره می‌شود */
const LIST_STYLE_ATTRIBUTE = {
  listStyle: {
    default: null,
    parseHTML: (element: HTMLElement) => element.style.listStyleType || null,
    renderHTML: (attributes: Record<string, unknown>) =>
      attributes.listStyle ? { style: `list-style-type: ${attributes.listStyle}` } : {},
  },
};

export const StyledBulletList = BulletList.extend({
  addAttributes() {
    return { ...this.parent?.(), ...LIST_STYLE_ATTRIBUTE };
  },
});

export const StyledOrderedList = OrderedList.extend({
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
export const ArticleCodeBlock = CodeBlock.extend({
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
export function toggleCodeBlockMerged(editor: Editor) {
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
