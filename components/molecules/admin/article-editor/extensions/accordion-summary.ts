import { DetailsSummary } from "@tiptap/extension-details";
import { Selection } from "@tiptap/pm/state";

/** سرستون جزئیات (accordion) با رفتار Enter/Shift+Enter مخصوص نود isolating */

export const AccordionSummary = DetailsSummary.extend({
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
