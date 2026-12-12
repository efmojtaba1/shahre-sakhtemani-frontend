import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";

/**
 * افزونه‌های جدول ادیتور مقاله: خانه/سرستون/ردیف با رنگ و ترازبندی، و جدول با
 * node view سفارشی (دسته‌های کشیدن، رنگ‌آمیزی خانه). در بلاگ سانیتایز می‌شود.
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

export const ColoredTableCell = TableCell.extend({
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

export const ColoredTableHeader = TableHeader.extend({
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
export const HeightTableRow = TableRow.extend({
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
export const ColoredTable = Table.extend({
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
