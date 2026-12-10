"use client";

import { createRoot, type Root } from "react-dom/client";
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import ThreeDot from "react-loading-indicators/ThreeDot";
import { loaderColor } from "@/lib/loading-indicator";

export const imageUploadPluginKey = new PluginKey<number | null>("imageUpload");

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
export const ImageUploadIndicator = Extension.create({
  name: "imageUploadIndicator",
  addProseMirrorPlugins() {
    return [imageUploadPlugin()];
  },
});
