"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { focusInlineEditInput } from "@/lib/admin-inline-edit";
import {
  INLINE_FIELD_LABEL_CLASS,
  INLINE_LABEL_EDIT_BTN_CLASS,
  INLINE_LABEL_INPUT_CLASS,
  INLINE_LABEL_READONLY_CLASS,
  INLINE_LABEL_READONLY_ERROR_CLASS,
} from "@/lib/admin-inline-label-row-styles";

export interface TrilingualNameValues {
  name: string;
  en_name: string;
}

interface AdminTrilingualNameRowProps {
  values: TrilingualNameValues;
  onChange: (patch: Partial<TrilingualNameValues>) => void;
  defaultEditing?: boolean;
  nameError?: string;
  /** کلاس گرید ردیف — مثلاً ستون‌بندی سفارشی فرم استان */
  gridClassName?: string;
  /** عنصر اضافه در انتهای همین ردیف */
  trailing?: ReactNode;
}

type NameFieldKey = keyof TrilingualNameValues;

function AdminPencilIcon() {
  return (
    <svg
      className="h-5 w-5"
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
      />
    </svg>
  );
}

function NameFieldColumn({
  fieldKey,
  label,
  value,
  dir,
  defaultEditing,
  hasError,
  editAriaLabel,
  onChange,
}: {
  fieldKey: NameFieldKey;
  label: string;
  value: string;
  dir?: "ltr" | "rtl";
  defaultEditing: boolean;
  hasError?: boolean;
  editAriaLabel: string;
  onChange: (value: string) => void;
}) {
  const [editing, setEditing] = useState(defaultEditing);
  const [, setSnapshot] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (!editing) return;
    focusInlineEditInput(inputRef.current);
  }, [editing, fieldKey]);

  function toggleEdit() {
    if (editing) {
      setEditing(false);
      return;
    }
    setSnapshot(value);
    setEditing(true);
  }

  const display = value.trim() || "—";
  const readonlyClass = `${INLINE_LABEL_READONLY_CLASS}${
    hasError ? ` ${INLINE_LABEL_READONLY_ERROR_CLASS}` : ""
  }`;

  return (
    <div className="min-w-0 space-y-1.5">
      <span className={INLINE_FIELD_LABEL_CLASS}>{label}</span>
      <div className="flex items-stretch gap-2">
        <div className="min-w-0 flex-1">
          {editing ? (
            <input
              ref={inputRef}
              value={value}
              dir={dir}
              onChange={(e) => onChange(e.target.value)}
              className={INLINE_LABEL_INPUT_CLASS}
              aria-label={label}
            />
          ) : (
            <div className={readonlyClass} title={display !== "—" ? display : undefined}>
              <span className="min-w-0 truncate" dir={dir}>
                {display}
              </span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={toggleEdit}
          className={INLINE_LABEL_EDIT_BTN_CLASS}
          aria-label={editAriaLabel}
          aria-pressed={editing}
        >
          <AdminPencilIcon />
        </button>
      </div>
    </div>
  );
}

export function AdminTrilingualNameRow({
  values,
  onChange,
  defaultEditing = false,
  nameError,
  gridClassName,
  trailing,
}: AdminTrilingualNameRowProps) {
  const { t } = useLocale();

  const columns: {
    key: NameFieldKey;
    label: string;
    dir?: "ltr" | "rtl";
    editAriaLabel: string;
  }[] = [
    {
      key: "name",
      label: t("admin.locationName"),
      editAriaLabel: t("admin.locationsPanel.editPersianName"),
    },
    {
      key: "en_name",
      label: t("admin.locationsPanel.enName"),
      dir: "ltr",
      editAriaLabel: t("admin.locationsPanel.editEnglishName"),
    },
  ];

  return (
    <div className="shrink-0 space-y-2">
      <div className={`grid grid-cols-1 gap-2 ${gridClassName ?? "sm:grid-cols-2"}`}>
        {columns.map((col) => (
          <NameFieldColumn
            key={col.key}
            fieldKey={col.key}
            label={col.label}
            value={values[col.key]}
            dir={col.dir}
            defaultEditing={defaultEditing}
            hasError={col.key === "name" && Boolean(nameError)}
            editAriaLabel={col.editAriaLabel}
            onChange={(next) => onChange({ [col.key]: next })}
          />
        ))}
        {trailing}
      </div>
      {nameError ? (
        <p className="text-xs font-dana text-red-500">{nameError}</p>
      ) : null}
    </div>
  );
}
