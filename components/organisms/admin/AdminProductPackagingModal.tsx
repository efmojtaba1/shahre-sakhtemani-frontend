"use client";

import { Input } from "@/components/atoms/Input";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
/** شکل موردنیاز مودال از نوع بسته‌بندی (زیرمجموعهٔ پاسخ API). */
interface PackagingTypeItem {
  id: number;
  name: string;
  is_active?: boolean;
}

interface AdminProductPackagingModalProps {
  open: boolean;
  onClose: () => void;
  name: string;
  onNameChange: (value: string) => void;
  onSubmitNew: () => void;
  packagingTypes: PackagingTypeItem[];
  editingId: number | null;
  editingName: string;
  onEditingNameChange: (value: string) => void;
  onStartEdit: (pkg: PackagingTypeItem) => void;
  onCancelEdit: () => void;
  onSubmitEdit: () => void;
  updatePending: boolean;
  deletingId: number | null;
  onStartDelete: (id: number) => void;
  onCancelDelete: () => void;
  onSubmitDelete: (id: number) => void;
  deletePending: boolean;
}

/** مودال مدیریت نوع بسته‌بندی (افزودن/ویرایش/حذف) تب ارسال فرم محصول. */
export function AdminProductPackagingModal({
  open,
  onClose,
  name,
  onNameChange,
  onSubmitNew,
  packagingTypes,
  editingId,
  editingName,
  onEditingNameChange,
  onStartEdit,
  onCancelEdit,
  onSubmitEdit,
  updatePending,
  deletingId,
  onStartDelete,
  onCancelDelete,
  onSubmitDelete,
  deletePending,
}: AdminProductPackagingModalProps) {
  const { t } = useLocale();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t("admin.catalog.addPackagingTitle")}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 font-dana-demibold text-base text-zinc-800 dark:text-white">
          {t("admin.catalog.addPackagingTitle")}
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitNew();
          }}
          className="space-y-4"
        >
          <Input
            label={t("admin.catalog.addPackagingNameLabel")}
            placeholder={t("admin.catalog.addPackagingPlaceholder")}
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-dana text-zinc-600 transition-colors hover:bg-gray-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              disabled={name.trim() === ""}
              onClick={(e) => {
                e.preventDefault();
                onSubmitNew();
              }}
              className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-dana-demibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("admin.catalog.addPackagingSubmit")}
            </button>
          </div>
        </form>

        <div className="mt-5 border-t border-gray-100 pt-4 dark:border-white/10">
          <p className="mb-2 text-xs font-dana text-gray-500 dark:text-gray-400">
            {t("admin.catalog.packagingManageExisting")}
          </p>
          {packagingTypes.length === 0 ? (
            <p className="text-xs font-dana text-gray-400 dark:text-gray-500">
              {t("common.noData")}
            </p>
          ) : (
            <ul className="max-h-44 space-y-1.5 overflow-y-auto">
              {packagingTypes.map((pkg) => (
                <li
                  key={pkg.id}
                  className="flex items-center gap-2 rounded-lg bg-gray-50 px-2.5 py-1.5 dark:bg-white/5"
                >
                  {editingId === pkg.id ? (
                    <>
                      <input
                        value={editingName}
                        onChange={(e) => onEditingNameChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            onSubmitEdit();
                          }
                        }}
                        autoFocus
                        className="h-8 min-w-0 flex-1 rounded-md border border-orange-200 bg-white px-2 text-sm font-dana text-zinc-700 outline-none dark:border-orange-500/40 dark:bg-zinc-800 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={onSubmitEdit}
                        disabled={!editingName.trim() || updatePending}
                        className="shrink-0 text-xs font-dana-demibold text-green-600 disabled:opacity-40"
                      >
                        {t("common.save")}
                      </button>
                      <button
                        type="button"
                        onClick={onCancelEdit}
                        aria-label={t("common.cancel")}
                        className="shrink-0 text-gray-400 hover:text-gray-600"
                      >
                        <Icon name="x-mark" className="h-4 w-4" />
                      </button>
                    </>
                  ) : deletingId === pkg.id ? (
                    <>
                      <span className="min-w-0 flex-1 truncate text-xs font-dana text-red-500">
                        {t("admin.catalog.packagingDeleteConfirm")}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSubmitDelete(pkg.id)}
                        disabled={deletePending}
                        className="shrink-0 text-xs font-dana-demibold text-red-500 disabled:opacity-40"
                      >
                        {t("common.confirm")}
                      </button>
                      <button
                        type="button"
                        onClick={onCancelDelete}
                        className="shrink-0 text-xs font-dana text-gray-400 hover:text-gray-600"
                      >
                        {t("common.cancel")}
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="min-w-0 flex-1 truncate text-sm font-dana text-zinc-700 dark:text-zinc-200">
                        {pkg.name}
                        {!pkg.is_active && (
                          <span className="ms-1 text-[10px] text-gray-400">
                            ({t("admin.catalog.packagingInactive")})
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => onStartEdit(pkg)}
                        aria-label={t("common.edit")}
                        className="shrink-0 text-gray-400 hover:text-orange-500"
                      >
                        <Icon name="pencil-square" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartDelete(pkg.id)}
                        aria-label={t("common.delete")}
                        className="shrink-0 text-gray-400 hover:text-red-500"
                      >
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
