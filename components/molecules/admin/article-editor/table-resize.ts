import type { EditorView } from "@tiptap/pm/view";
import { CellSelection, TableMap, cellAround, columnResizingPluginKey } from "@tiptap/pm/tables";

/**
 * هندل‌های تغییر اندازهٔ جدول در ادیتور مقاله: عرض ستون (RTL)، ارتفاع ردیف،
 * انتخاب کل جدول با کلیک روی بوردر، و کرسر/خط راهنمای همان کشیدن‌ها.
 * مستقل از React است؛ فقط DOM و EditorView می‌بیند.
 */

/** عرض ناحیه‌ای از لبهٔ خانهٔ جدول که گرفتن آن تغییر عرض ستون را شروع می‌کند */
const RESIZE_EDGE_WIDTH = 6;
/** حداقل عرض یک ستون */
const RESIZE_MIN_COLUMN_WIDTH = 25;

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

export function rtlColumnResizeMouseMove(view: EditorView, event: MouseEvent): boolean {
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

export function tableBorderMouseDown(view: EditorView, event: MouseEvent): boolean {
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

export function tableBorderMouseUp(view: EditorView, event: MouseEvent): boolean {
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

export function rtlColumnResizeMouseDown(view: EditorView, event: MouseEvent): boolean {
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
export function setRowResizeLine(edge: { y: number; left: number; width: number } | null) {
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

export function setRowResizeCursor(view: EditorView, mode: "row" | "move" | null) {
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
export function rowResizeMouseMove(view: EditorView, event: MouseEvent): boolean {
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
/** خروج موس از ادیتور: هدف لبه پاک می‌شود و اگر کشیدن ردیف در جریان نیست، کرسر و خط هم پاک می‌شوند */
export function handleRowResizeMouseLeave(view: EditorView) {
  rowResizePending = null;
  if (!rowResizeActive) {
    setRowResizeCursor(view, null);
    setRowResizeLine(null);
  }
}

export function rowResizeMouseDown(view: EditorView, event: MouseEvent): boolean {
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
