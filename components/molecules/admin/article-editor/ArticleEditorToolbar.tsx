"use client";

import { useState, type ReactNode } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { normalizeAmountDigits, toPersianDigits } from "@/lib/i18n/format";
import { EditorIcon } from "../ArticleEditorIcons";

export function PercentField({
  value,
  onChange,
  ariaLabel,
  className = "",
}: {
  value: number | null;
  onChange: (value: number) => void;
  ariaLabel: string;
  className?: string;
}) {
  const { locale } = useLocale();
  /** عدد در حال تایپ - تا بِلر کردن همان چیزی که ذخیره شد نمایش داده نشود */
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? (value ? String(value) : "");
  const shown = locale === "fa" ? toPersianDigits(display) : display;
  /**
   * فارسی/عربی (RTL): علامت درصد پیش از عدد («٪۴۰») و انگلیسی پس از عدد («40%»).
   * هنگام تایپ علامت کنار نمی‌ماند تا تایپ راحت باشد.
   */
  const percentSign = locale === "en" ? "%" : "٪";
  const withUnit =
    draft === null && shown ? (locale === "en" ? `${shown}${percentSign}` : `${percentSign}${shown}`) : shown;
  const step = (delta: number) => {
    // پیش‌نویس تایپ‌شده کنار برود تا عدد جدید همان لحظه در فیلد دیده شود
    setDraft(null);
    onChange(Math.min(100, Math.max(1, (value ?? 50) + delta)));
  };
  return (
    <span className={`relative col-span-2 flex h-6 w-[3.125rem] min-w-0 items-center ${className}`} title={ariaLabel}>
      <input
        type="text"
        inputMode="numeric"
        dir="ltr"
        aria-label={ariaLabel}
        placeholder={percentSign}
        className="h-6 w-full min-w-0 rounded border border-gray-200 bg-transparent pl-[14px] pr-[8px] text-center text-[11px] font-semibold leading-none text-zinc-600 dark:border-white/10 dark:text-gray-300"
        value={withUnit}
        onFocus={() => setDraft(display)}
        onChange={(e) => {
          const latin = normalizeAmountDigits(e.target.value).replace(/\D/g, "").slice(0, 3);
          const number = Number(latin);
          if (number >= 1) {
            const clamped = Math.min(100, number);
            setDraft(String(clamped));
            onChange(clamped);
          } else {
            setDraft(latin);
          }
        }}
        onBlur={() => setDraft(null)}
      />
      <span className="absolute inset-y-1 end-1 flex w-[7px] flex-col">
        <button
          type="button"
          tabIndex={-1}
          aria-label="افزایش درصد"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => step(1)}
          className="flex flex-1 items-center justify-center rounded-[2px] text-zinc-400 hover:bg-gray-200/70 hover:text-zinc-600 dark:hover:bg-white/10"
        >
          <svg viewBox="0 0 10 6" className="h-[5px] w-[7px]" aria-hidden="true">
            <path d="M5 0 10 6H0Z" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="کاهش درصد"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => step(-1)}
          className="flex flex-1 items-center justify-center rounded-[2px] text-zinc-400 hover:bg-gray-200/70 hover:text-zinc-600 dark:hover:bg-white/10"
        >
          <svg viewBox="0 0 10 6" className="h-[5px] w-[7px]" aria-hidden="true">
            <path d="M5 6 0 0h10Z" fill="currentColor" />
          </svg>
        </button>
      </span>
    </span>
  );
}
export const TOOLBAR_BUTTON_CLASS =
  "flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-0.5 text-xs font-dana text-zinc-500 transition-colors hover:bg-gray-200 hover:text-orange-500 disabled:cursor-pointer disabled:opacity-40 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300";
export const TOOLBAR_BUTTON_ACTIVE_CLASS =
  "bg-orange-300/20 text-orange-500 dark:bg-orange-300/10 dark:text-orange-200";

export function ToolbarButton({
  label,
  title,
  active = false,
  disabled = false,
  hidden = false,
  onClick,
}: {
  label: ReactNode;
  title?: string;
  active?: boolean;
  disabled?: boolean;
  /** محوشدن بدون تغییر اندازه در چیدمان (برای جای‌گزینی با فیلد عرض) */
  hidden?: boolean;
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
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      title={title}
      className={`${TOOLBAR_BUTTON_CLASS} transition-opacity duration-150 ${active ? TOOLBAR_BUTTON_ACTIVE_CLASS : ""} ${hidden ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      {label}
    </button>
  );
}

/** گزینه‌های ترازبندی ۳×۳ متن خانهٔ جدول: سطر = عمودی، ستون = افقی */
const CELL_ALIGN_MATRIX = [
  ["cellAlignTopLeft", "cellAlignTopCenter", "cellAlignTopRight"],
  ["cellAlignMiddleLeft", "cellAlignCenter", "cellAlignMiddleRight"],
  ["cellAlignBottomLeft", "cellAlignBottomCenter", "cellAlignBottomRight"],
] as const;
const CELL_ALIGN_VERTICAL = ["top", "middle", "bottom"] as const;
const CELL_ALIGN_HORIZONTAL = ["left", "center", "right"] as const;
/** برچسب راهنمای ترازبندی به زبان رابط */
const CELL_ALIGN_LABELS: Record<"fa" | "en", Record<string, string>> = {
  fa: { top: "بالا", middle: "وسط", bottom: "پایین", left: "چپ", center: "وسط", right: "راست" },
  en: { top: "Top", middle: "Middle", bottom: "Bottom", left: "Left", center: "Center", right: "Right" },
};

/** انتخاب‌گر ترازبندی متن داخل خانهٔ جدول (افقی × عمودی) */
export function CellAlignPicker({
  value,
  onSelect,
}: {
  /** مثل «middle-center» */
  value: string;
  onSelect: (vertical: string, horizontal: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const { locale, dir } = useLocale();
  const [vertical = "middle", horizontal = "center"] = value.split("-");
  /** در RTL اولین ستون گرید سمت راست است، پس ترتیب ستون‌ها برعکس می‌شود تا ستون راست = ترازبندی راست */
  const horizontalOptions = dir === "rtl" ? [...CELL_ALIGN_HORIZONTAL].reverse() : CELL_ALIGN_HORIZONTAL;
  const alignLabel = (v: string, h: string) => {
    const labels = CELL_ALIGN_LABELS[locale === "fa" ? "fa" : "en"];
    return `${labels[v]} - ${labels[h]}`;
  };
  const rowIndex = Math.max(0, (CELL_ALIGN_VERTICAL as readonly string[]).indexOf(vertical));
  const colIndex = Math.max(0, (CELL_ALIGN_HORIZONTAL as readonly string[]).indexOf(horizontal));
  return (
    <span className="relative">
      <button
        type="button"
        title="ترازبندی متن خانهٔ جدول"
        aria-label="ترازبندی متن خانهٔ جدول"
        aria-haspopup="grid"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((prev) => !prev)}
        className={`${TOOLBAR_BUTTON_CLASS} gap-1 bg-gray-200 dark:bg-white/10 ${open ? TOOLBAR_BUTTON_ACTIVE_CLASS : ""}`}
      >
        <EditorIcon name={CELL_ALIGN_MATRIX[rowIndex][colIndex]} className="h-4 w-4" />
        <EditorIcon
          name="chevronDown"
          className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <>
          <span className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <span className="absolute start-[-2.625rem] top-full z-40 mt-1 grid w-[4.875rem] grid-cols-3 gap-0 rounded-lg border border-gray-200 bg-white p-0.5 shadow-lg dark:border-white/10 dark:bg-zinc-800">
            {CELL_ALIGN_VERTICAL.map((v, row) =>
              horizontalOptions.map((h) => (
                <button
                  key={`${v}-${h}`}
                  type="button"
                  title={alignLabel(v, h)}
                  aria-label={alignLabel(v, h)}
                  aria-pressed={v === vertical && h === horizontal}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onSelect(v, h);
                    setOpen(false);
                  }}
                  className={`flex h-6 w-full cursor-pointer items-center justify-center rounded transition-colors hover:bg-gray-100 dark:hover:bg-white/10 ${
                    v === vertical && h === horizontal
                      ? TOOLBAR_BUTTON_ACTIVE_CLASS
                      : "text-zinc-500 dark:text-gray-300"
                  }`}
                >
                  <EditorIcon name={CELL_ALIGN_MATRIX[row][CELL_ALIGN_HORIZONTAL.indexOf(h)]} className="h-4 w-4" />
                </button>
              ))
            )}
          </span>
        </>
      )}
    </span>
  );
}

/** گروه ابزارها در دو ردیف، شبیه بخش‌بندی نوار Word */
/** سمت‌های بوردر جدول که قابل حذف‌اند */
const TABLE_BORDER_SIDES = ["top", "bottom", "left", "right", "vertical", "horizontal"] as const;

/** آیتم‌های منوی بوردر جدول - شبکه ۳×۳ به ترتیب راست به چپ:
 *  سمت‌ها در میانه‌های ضربدر (بالا/پایین/راست/چپ)، همه بوردرها در مرکز و خطوط داخلی/بدون بوردر در گوشه ها */
const TABLE_BORDER_OPTIONS = [
  { key: "vertical", icon: "borderVertical", label: "خطوط عمودی" },
  { key: "top", icon: "borderTop", label: "بوردر بالا" },
  { key: "horizontal", icon: "borderHorizontal", label: "خطوط افقی" },
  { key: "right", icon: "borderRight", label: "بوردر راست" },
  { key: "border", icon: "border", label: "بوردر کلی" },
  { key: "left", icon: "borderLeft", label: "بوردر چپ" },
  { key: "none", icon: "borderNone", label: "بدون بوردر" },
  { key: "bottom", icon: "borderBottom", label: "بوردر پایین" },
  { key: "inside", icon: "borderInside", label: "خطوط داخلی" },
] as const;

/** منوی حذف/بازگردانی بوردرهای جدول - هر سمت جداگانه قابل انتخاب است */
export function TableBordersPicker({
  value,
  onChange,
  disabled = false,
}: {
  /** سمت‌های حذف‌شده با فاصله، مثل «top left» */
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const hidden = new Set(value.split(/\s+/).filter(Boolean));
  const toggle = (key: string) => {
    if (key === "border") {
      onChange("");
      return;
    }
    if (key === "none") {
      onChange(TABLE_BORDER_SIDES.join(" "));
      return;
    }
    if (key === "inside") {
      const next = new Set(hidden);
      const bothHidden = next.has("vertical") && next.has("horizontal");
      if (bothHidden) {
        next.delete("vertical");
        next.delete("horizontal");
      } else {
        next.add("vertical");
        next.add("horizontal");
      }
      onChange([...next].join(" "));
      return;
    }
    const next = new Set(hidden);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange([...next].join(" "));
  };
  const isActive = (key: string) => {
    if (key === "border") return hidden.size === 0;
    if (key === "none") return hidden.size === TABLE_BORDER_SIDES.length;
    if (key === "inside") return hidden.has("vertical") && hidden.has("horizontal");
    return hidden.has(key);
  };
  /** عنوان دکمه بر اساس عمل واقعی کلیک: حذف یا بازگردانی */
  const titleFor = (key: string, label: string) => {
    if (key === "border") return "نمایش تمام بوردرها";
    if (key === "none") return "حذف تمام بوردرها";
    if (key === "inside") {
      return hidden.has("vertical") && hidden.has("horizontal")
        ? "بازگردانی خطوط داخلی"
        : "حذف خطوط داخلی";
    }
    return hidden.has(key) ? `بازگردانی ${label}` : `حذف ${label}`;
  };
  return (
    <span className="relative">
      <button
        type="button"
        title="بوردر جدول"
        aria-label="بوردر جدول"
        aria-haspopup="true"
        aria-expanded={open}
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((prev) => !prev)}
        className={`${TOOLBAR_BUTTON_CLASS} ${open || hidden.size ? TOOLBAR_BUTTON_ACTIVE_CLASS : ""}`}
      >
        <EditorIcon name="border" />
      </button>
      {open && (
        <>
          <span className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <span
            role="menu"
            aria-label="بوردر جدول"
            className="absolute end-0 top-full z-40 mt-1 grid w-[4.875rem] grid-cols-3 gap-0 rounded-lg border border-gray-200 bg-white p-0.5 shadow-lg dark:border-white/10 dark:bg-zinc-800"
          >
            {TABLE_BORDER_OPTIONS.map((option) => {
              const title = titleFor(option.key, option.label);
              return (
                <button
                  key={option.key}
                  type="button"
                  title={title}
                  aria-label={title}
                  aria-pressed={isActive(option.key)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => toggle(option.key)}
                  className={`flex h-6 w-full items-center justify-center rounded transition-colors hover:bg-gray-100 dark:hover:bg-white/10 ${
                    isActive(option.key)
                      ? TOOLBAR_BUTTON_ACTIVE_CLASS
                      : "text-zinc-500 dark:text-gray-300"
                  }`}
                >
                  <EditorIcon name={option.icon} className="h-4 w-4" />
                </button>
              );
            })}
          </span>
        </>
      )}
    </span>
  );
}

export function ToolbarGroup({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`grid grid-flow-col grid-rows-2 content-center justify-items-center gap-0.5 rounded-lg border border-gray-100 p-1 dark:border-white/5 ${className}`}>
      {children}
    </div>
  );
}

/** سلکت کوچک نوار ابزار با لیست بازشوندهٔ هم‌عرض و کمی فاصله */
export type ToolbarOption = string | { value: string; label: string };

export function ToolbarDropdown({
  icon,
  title,
  value,
  options,
  onChange,
  hideValue = false,
  active = false,
}: {
  icon?: ReactNode;
  title: string;
  value: string;
  options: readonly ToolbarOption[];
  onChange: (value: string) => void;
  hideValue?: boolean;
  active?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative">
      <button
        type="button"
        title={title}
        aria-label={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((prev) => !prev)}
        className={`${TOOLBAR_BUTTON_CLASS} gap-1 ${hideValue ? "min-w-6" : "min-w-16"} ${open || active ? TOOLBAR_BUTTON_ACTIVE_CLASS : "bg-gray-200 dark:bg-white/10"}`}
      >
        {icon}
        {!hideValue && <span className="min-w-3 text-center text-[11px]">{value}</span>}
        <EditorIcon
          name="chevronDown"
          className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <>
          <span className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <span
            role="listbox"
            aria-label={title}
            className="absolute start-0 top-full z-40 mt-1 flex w-max min-w-full flex-col rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-white/10 dark:bg-zinc-800"
          >
            {options.map((option) => {
              const optionValue = typeof option === "string" ? option : option.value;
              const optionLabel = typeof option === "string" ? option : option.label;
              return (
                <button
                  key={optionValue}
                  type="button"
                  role="option"
                  aria-selected={optionValue === value}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(optionValue);
                    setOpen(false);
                  }}
                  className={`cursor-pointer whitespace-nowrap rounded px-2 py-0.5 text-center text-[11px] transition-colors hover:bg-gray-100 dark:hover:bg-white/10 ${
                    optionValue === value
                      ? "bg-orange-300/20 font-bold text-orange-500 dark:text-orange-200"
                      : "text-zinc-600 dark:text-gray-300"
                  }`}
                >
                  {optionLabel}
                </button>
              );
            })}
          </span>
        </>
      )}
    </span>
  );
}

/** مکان نمایش لودر آپلود تصویر در سند — فقط وضعیت رابط کاربری است و ذخیره نمی‌شود */
