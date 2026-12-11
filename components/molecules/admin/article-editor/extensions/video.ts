import { Node } from "@tiptap/core";
import { attachCornerResize } from "../resize";
import { applyMediaAlign, mediaAlignStyle, parseMediaAlign } from "../media-align";

export function toEmbedUrl(raw: string): string | null {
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
export const VideoEmbed = Node.create({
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
        // استایل در attribute ترازبندی ترکیب می‌شود (خروجی فقط یک style واحد دارد)
        renderHTML: () => ({}),
      },
      textAlign: {
        default: null,
        parseHTML: (element: HTMLElement) => parseMediaAlign(element),
        renderHTML: (attributes: Record<string, unknown>) => {
          const styles = [
            attributes.width ? `width: ${attributes.width}` : "",
            mediaAlignStyle(attributes.textAlign),
          ].filter(Boolean);
          return styles.length ? { style: styles.join("; ") } : {};
        },
      },
      dir: {
        default: null,
        parseHTML: (element: HTMLElement) => element.getAttribute("dir"),
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.dir ? { dir: attributes.dir } : {},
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

      const applyAttrs = () => {
        dom.style.width = (currentNode.attrs.width as string | null) ?? "";
        applyMediaAlign(dom, currentNode.attrs.textAlign);
        const dirAttr = currentNode.attrs.dir as string | null;
        if (dirAttr) dom.setAttribute("dir", dirAttr);
        else dom.removeAttribute("dir");
      };
      applyAttrs();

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
          applyAttrs();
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

