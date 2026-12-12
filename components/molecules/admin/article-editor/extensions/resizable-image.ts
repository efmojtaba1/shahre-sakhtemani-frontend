import Image from "@tiptap/extension-image";
import { attachCornerResize } from "../resize";
import { applyMediaAlign, mediaAlignStyle, parseMediaAlign } from "../media-align";

/** تصویر با عرض اختیاری (درصد)، ترازبندی/جهت اختیاری و دستهٔ کشیدن گوشه */

export const ResizableImage = Image.extend({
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
