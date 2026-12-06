"use client";

import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Icon } from "@/components/atoms/Icon";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { SearchableMultiSelect } from "@/components/molecules/SearchableMultiSelect";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAdminCatalog } from "@/hooks/queries/use-admin-panel";
import {
  useCreateCategory,
  useUpdateCategory,
} from "@/hooks/queries/use-admin-catalog-crud";
import { mutationErrorMessage } from "@/lib/query/mutation-error";
import { queryFetch } from "@/lib/query/fetcher";
import { queryKeys } from "@/lib/query/keys";
import {
  ADMIN_ACTION_NEUTRAL,
  ADMIN_ACTION_SUCCESS,
  adminTableActionsRowClass,
} from "@/lib/admin-action-button-styles";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import {
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";
import {
  categoryAdminListLabel,
  categoryDisplayName,
  collectCategoriesWithPath,
  collectDuplicateCategoryNames,
  filterCategoriesByQuery,
  findCategoryInTree,
  flattenCategoryOptions,
  getCategoryPath,
  parentOptionsForCategoryEdit,
} from "@/lib/admin-category-tree";
import {
  filterAttributeOptions,
  getCategoryAttributeSelection,
  pruneDependentAttributeIds,
} from "@/lib/admin-category-attributes";
import type { MockAttribute } from "@/data/mock-panel-data";
import type { Category } from "@/types/models";

const ROOT_PARENT_ID = 0;

type CategoryPanelView = "list" | "create" | "edit";

const CATEGORY_EXPAND_BTN_CLASS =
  "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md p-1 text-gray-500 transition-colors hover:text-orange-300 dark:text-gray-400 dark:hover:text-orange-200";

const CATEGORY_INLINE_EXPAND_BTN_CLASS =
  "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md p-1 text-gray-500 transition-colors hover:text-orange-300 dark:text-gray-400 dark:hover:text-orange-200";

function CategoryExpandIcon({
  expanded,
  className = "h-4 w-4",
}: {
  expanded: boolean;
  className?: string;
}) {
  return (
    <svg
      className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""} ${className}`.trim()}
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m19.5 8.25-7.5 7.5-7.5-7.5"
      />
    </svg>
  );
}

function CategoryTreeConnector({ isLast }: { isLast: boolean }) {
  const lineClass =
    "border-gray-200/90 dark:border-white/12 border-dashed";

  return (
    <div
      className="relative w-7 shrink-0 self-stretch sm:w-8"
      aria-hidden
    >
      <div
        className={`absolute inset-s-3 top-0 h-5 w-0 border-s-2 sm:inset-s-3.5 ${lineClass}`}
      />
      <div
        className={`absolute inset-s-3 top-5 h-0 w-4 border-b-2 sm:inset-s-3.5 sm:w-5 ${lineClass}`}
      />
      {!isLast && (
        <div
          className={`absolute inset-s-3 top-5 bottom-0 w-0 border-s-2 sm:inset-s-3.5 ${lineClass}`}
        />
      )}
    </div>
  );
}

function CategoryTreeNodeInline({
  cat,
  depth,
  onEdit,
  duplicateNames,
  isLast = true,
  expandAll = false,
}: {
  cat: Category;
  depth: number;
  onEdit: (cat: Category) => void;
  duplicateNames: Set<string>;
  isLast?: boolean;
  expandAll?: boolean;
}) {
  const children = cat.children ?? [];
  const hasChildren = children.length > 0;
  const [expanded, setExpanded] = useState(expandAll);
  const isExpanded = expandAll || expanded;
  const showChildren = hasChildren && isExpanded;

  return (
    <li className="list-none flex">
      <CategoryTreeConnector isLast={isLast} />
      <div className="min-w-0 flex-1 pb-1">
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(cat)}
            className={`min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-start font-dana-demibold transition-colors hover:bg-gray-50/80 hover:text-orange-300 dark:hover:bg-zinc-600/25 cursor-pointer ${
              depth === 1
                ? "text-sm"
                : "text-sm text-zinc-600 dark:text-gray-200"
            }`}
          >
            {categoryAdminListLabel(cat, duplicateNames)}
          </button>
          {hasChildren && !expandAll ? (
            <button
              type="button"
              aria-expanded={isExpanded}
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((v) => !v);
              }}
              className={CATEGORY_INLINE_EXPAND_BTN_CLASS}
            >
              <CategoryExpandIcon expanded={isExpanded} />
            </button>
          ) : null}
        </div>
        {showChildren && (
          <ul className="mt-1 space-y-0.5">
            {children.map((child, index) => (
              <CategoryTreeNodeInline
                key={child.id}
                cat={child}
                depth={depth + 1}
                onEdit={onEdit}
                duplicateNames={duplicateNames}
                isLast={index === children.length - 1}
                expandAll={expandAll}
              />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

/** ارتفاع ثابت ردیف‌های ریشهٔ جدول دسته‌بندی — فقط کلاسی برای نشانه‌گذاری
 *  ردیف‌های عادی؛ ارتفاع واقعی از admin-list-rows-snapped (snapRows) می‌آید.
 *  ردیف والدِ بازشده چون زیرمجموعه‌ها را در خود جای می‌دهد نباید snap شود. */
const ROOT_ROW_CLASS = "admin-category-root-row";

function CategoryTableRow({
  cat,
  onEdit,
  duplicateNames,
  isFocused,
  isHidden,
  onFocus,
  onBack,
}: {
  cat: Category;
  onEdit: (cat: Category) => void;
  duplicateNames: Set<string>;
  isFocused: boolean;
  isHidden: boolean;
  onFocus: () => void;
  onBack: () => void;
}) {
  const { t } = useLocale();
  const children = cat.children ?? [];
  const hasChildren = children.length > 0;


  if (isHidden) {
    return null;
  }

  return (
    <tr
      className={`border-t border-gray-100 dark:border-white/10 transition-opacity duration-300 ${
        isFocused ? "" : ROOT_ROW_CLASS
      } ${isFocused ? "" : "hover:bg-gray-50/60 dark:hover:bg-zinc-800/40"}`}
    >
      <td className="relative px-5 py-3.5 align-middle text-zinc-700 dark:text-white">
        {/* هدر دسته — به‌صورت sticky روی بالا می‌چسبد تا فلش برگشت هنگام اسکرول در دسترس بماند */}
        <div
          className={
            isFocused
              ? "sticky top-0 z-20 rounded-xl border border-orange-300/40 bg-orange-300/15 px-2 py-2.5 backdrop-blur-sm dark:border-orange-300/25 dark:bg-orange-300/10"
              : "px-2"
          }
        >
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onEdit(cat)}
              className="min-w-0 flex-1 truncate text-start text-sm font-dana-demibold transition-colors hover:text-orange-300 cursor-pointer"
            >
              {categoryAdminListLabel(cat, duplicateNames)}
            </button>
            {hasChildren ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isFocused) onBack();
                  else onFocus();
                }}
                aria-expanded={isFocused}
                aria-label={t("admin.catalog.backToCategoriesList")}
                className={CATEGORY_EXPAND_BTN_CLASS}
              >
                <CategoryExpandIcon expanded={isFocused} />
              </button>
            ) : null}
          </div>
        </div>
        {isFocused && hasChildren && (
          <div className="mt-2">
            <ul className="space-y-0.5">
              {children.map((child, index) => (
                <CategoryTreeNodeInline
                  key={child.id}
                  cat={child}
                  depth={1}
                  onEdit={onEdit}
                  duplicateNames={duplicateNames}
                  isLast={index === children.length - 1}
                  expandAll
                />
              ))}
            </ul>
          </div>
        )}
      </td>
    </tr>
  );
}

function CategoryBrowseTable({
  tree,
  onEdit,
  duplicateNames,
  focusedRootId,
  onFocus,
  onBack,
}: {
  tree: Category[];
  onEdit: (cat: Category) => void;
  duplicateNames: Set<string>;
  focusedRootId: number | null;
  onFocus: (id: number) => void;
  onBack: () => void;
}) {
  return (
    <div className="list-scroll-x shrink-0 overflow-x-clip rounded-none border-0">
        <table className="admin-category-tree w-full min-w-0 text-sm font-dana text-start">
          <tbody>
            {tree.map((root) => (
              <CategoryTableRow
                key={root.id}
                cat={root}
                onEdit={onEdit}
                duplicateNames={duplicateNames}
                isFocused={focusedRootId === root.id}
                isHidden={focusedRootId != null && focusedRootId !== root.id}
                onFocus={() => onFocus(root.id)}
                onBack={onBack}
              />
            ))}
          </tbody>
        </table>
    </div>
  );
}

interface CategoryAttributeFieldsProps {
  attributeIds: number[];
  filterableIds: number[];
  variantIds: number[];
  onAttributeIdsChange: (ids: number[]) => void;
  onFilterableIdsChange: (ids: number[]) => void;
  onVariantIdsChange: (ids: number[]) => void;
  allAttrOptions: { id: number; name: string }[];
  /** ویژگی‌ها برای این دسته اجباری هستند (یعنی زیردسته است) */
  attributesRequired?: boolean;
}

function CategoryAttributeFields({
  attributeIds,
  filterableIds,
  variantIds,
  onAttributeIdsChange,
  onFilterableIdsChange,
  onVariantIdsChange,
  allAttrOptions,
  attributesRequired = true,
}: CategoryAttributeFieldsProps) {
  const { t } = useLocale();

  const selectedAttrOptions = useMemo(
    () => filterAttributeOptions(allAttrOptions, attributeIds),
    [allAttrOptions, attributeIds]
  );

  function handleAttributeIdsChange(ids: number[]) {
    onAttributeIdsChange(ids);
    const pruned = pruneDependentAttributeIds(ids, filterableIds, variantIds);
    onFilterableIdsChange(pruned.filterableIds);
    onVariantIdsChange(pruned.variantIds);
  }

  const noAttributesSelected = attributeIds.length === 0;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-3">
      <div className="min-w-0">
        <SearchableMultiSelect
          label={
            attributesRequired
              ? t("admin.catalog.categoryAttributesRequired")
              : t("admin.catalog.categoryAttributes")
          }
          placeholder={t("admin.catalog.categoryAttributesPlaceholder")}
          searchPlaceholder={t("admin.catalog.categoryAttributesPlaceholder")}
          menuVariant="combobox"
          options={allAttrOptions}
          selectedIds={attributeIds}
          onChange={handleAttributeIdsChange}
        />
      </div>
      <div className="min-w-0">
        <SearchableMultiSelect
          label={t("admin.catalog.categoryFilterableAttributes")}
          placeholder={t("admin.catalog.categoryFilterableAttributesPlaceholder")}
          searchPlaceholder={t("admin.catalog.categoryFilterableAttributesPlaceholder")}
          menuVariant="combobox"
          disabled={noAttributesSelected}
          disabledClickMessage={
            noAttributesSelected
              ? t("admin.catalog.categorySelectAttributesFirst")
              : undefined
          }
          options={selectedAttrOptions}
          selectedIds={filterableIds}
          onChange={onFilterableIdsChange}
        />
      </div>
      <div className="min-w-0">
        <SearchableMultiSelect
          label={t("admin.catalog.categoryVariantAttributes")}
          placeholder={t("admin.catalog.categoryVariantAttributesPlaceholder")}
          searchPlaceholder={t("admin.catalog.categoryVariantAttributesPlaceholder")}
          menuVariant="combobox"
          disabled={noAttributesSelected}
          options={selectedAttrOptions}
          selectedIds={variantIds}
          onChange={onVariantIdsChange}
        />
      </div>
    </div>
  );
}

function CategorySearchResults({
  results,
  onEdit,
  duplicateNames,
}: {
  results: ReturnType<typeof filterCategoriesByQuery>;
  onEdit: (cat: Category) => void;
  duplicateNames: Set<string>;
}) {
  const { t } = useLocale();

  if (results.length === 0) {
    return (
      <p className="text-sm font-dana text-gray-500 py-2">
        {t("admin.catalog.categorySearchNoResults")}
      </p>
    );
  }

  return (
    <ul className="space-y-1">
      {results.map(({ cat, path }) => {
        const breadcrumb =
          path.length > 1
            ? path.slice(0, -1).map(categoryDisplayName).join(" › ")
            : null;

        return (
          <li key={cat.id}>
            <button
              type="button"
              onClick={() => onEdit(cat)}
              className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start transition-colors hover:bg-gray-50 dark:hover:bg-zinc-600/40 cursor-pointer"
            >
              <div className="min-w-0 space-y-0.5">
                {breadcrumb && (
                  <p className="text-[11px] font-dana text-gray-400 truncate">
                    {breadcrumb}
                  </p>
                )}
                <span className="block font-dana-demibold text-sm text-zinc-700 dark:text-white truncate">
                  {categoryAdminListLabel(cat, duplicateNames)}
                </span>
              </div>
              <span className="shrink-0 text-xs font-dana text-orange-300">
                {t("admin.catalog.categorySearchSelect")}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function CategoryCreatePanel({
  tree,
  attrOptions,
  defaultParentId,
  onBack,
  onCreated,
}: {
  tree: Category[];
  attrOptions: { id: number; name: string }[];
  /** دستهٔ والدی که کاربر از داخل آن روی «افزودن دسته» کلیک کرده است */
  defaultParentId?: number | null;
  onBack: () => void;
  onCreated: () => void;
}) {
  const { t } = useLocale();
  const create = useCreateCategory();

  const [name, setName] = useState("");
  const [parentId, setParentId] = useState(
    defaultParentId != null ? String(defaultParentId) : ""
  );
  const [attributeIds, setAttributeIds] = useState<number[]>([]);
  const [filterableIds, setFilterableIds] = useState<number[]>([]);
  const [variantIds, setVariantIds] = useState<number[]>([]);
  const [formError, setFormError] = useState("");

  const parentOptions = useMemo(() => {
    const flat = flattenCategoryOptions(tree);
    return [
      { id: ROOT_PARENT_ID, name: t("admin.catalog.rootCategory") },
      ...flat.map((p) => ({ id: p.id, name: p.name })),
    ];
  }, [tree, t]);

  const selectedParentId = parentId ? Number(parentId) : ROOT_PARENT_ID;
  const selectedParentName =
    parentOptions.find((o) => Number(o.id) === selectedParentId)?.name ?? "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!name.trim()) {
      setFormError(t("admin.validation.nameRequired"));
      return;
    }
    try {
      await create.mutateAsync({
        name: name.trim(),
        parent_id: parentId ? Number(parentId) : null,
        attribute_ids: attributeIds,
        filterable_attribute_ids: filterableIds,
        variant_attribute_ids: variantIds,
      });
      onCreated();
    } catch (err) {
      setFormError(
        mutationErrorMessage(err, t("common.error"), t("admin.requestTimeout"))
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={ADMIN_USER_FORM_FILL_CLASS}>
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {t("admin.catalog.createCategoryTitle")}
        </h1>
        <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS} data-field-menu-boundary>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          {formError && (
            <p className="shrink-0 text-sm font-dana text-red-500">{formError}</p>
          )}
          <div className="flex min-h-0 flex-1 flex-col gap-4">
            <div className="shrink-0 space-y-4">
              <Input
                label={t("admin.name")}
                placeholder={t("admin.catalog.categoryNamePlaceholder")}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <SearchableSelect
                label={t("admin.catalog.parentCategory")}
                placeholder={t("admin.catalog.rootCategory")}
                searchPlaceholder={t("common.search")}
                menuVariant="panel"
                options={parentOptions}
                value={selectedParentName}
                selectedId={selectedParentId}
                onChange={(_label, id) => {
                  setParentId(
                    id != null && Number(id) !== ROOT_PARENT_ID ? String(id) : ""
                  );
                }}
              />
            </div>
            <div className="scroll-linear min-h-0 flex-1 overflow-y-auto lg:overscroll-contain">
              <CategoryAttributeFields
                attributeIds={attributeIds}
                filterableIds={filterableIds}
                variantIds={variantIds}
                onAttributeIdsChange={setAttributeIds}
                onFilterableIdsChange={setFilterableIds}
                onVariantIdsChange={setVariantIds}
                allAttrOptions={attrOptions}
                attributesRequired={Boolean(parentId)}
              />
            </div>
          </div>
          <div className="mt-auto shrink-0">
            <button
              type="submit"
              disabled={create.isPending}
              className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
            >
              {create.isPending ? <AdminPanelLoading /> : t("admin.addCategory")}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function CategoryEditPanel({
  category,
  path,
  tree,
  attrOptions,
  returnTo,
  onCreateChild,
  onBack,
  onSaved,
}: {
  category: Category;
  path: Category[];
  tree: Category[];
  attrOptions: { id: number; name: string }[];
  /** مسیر بازگشت — وقتی از فرم محصول آمده‌ایم، دکمهٔ ادامه به این مسیر می‌رود */
  returnTo?: string | null;
  /** ایجاد زیردسته با والدِ همین دسته */
  onCreateChild: () => void;
  onBack: () => void;
  onSaved: () => void;
}) {
  const { t } = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const update = useUpdateCategory();
  const selection = getCategoryAttributeSelection(category);
  const [editName, setEditName] = useState(categoryDisplayName(category));
  const [editParentId, setEditParentId] = useState(
    category.parent_id != null ? String(category.parent_id) : ""
  );
  const [editAttributeIds, setEditAttributeIds] = useState(selection.attributeIds);
  const [editFilterableIds, setEditFilterableIds] = useState(selection.filterableIds);
  const [editVariantIds, setEditVariantIds] = useState(selection.variantIds);
  const [editError, setEditError] = useState("");

  // همگام‌سازی انتخاب ویژگی‌ها با تغییر دسته — حین رندر (جایگزین useEffect)
  const [prevAttrCategory, setPrevAttrCategory] = useState(category);
  if (category !== prevAttrCategory) {
    setPrevAttrCategory(category);
    const next = getCategoryAttributeSelection(category);
    setEditAttributeIds(next.attributeIds);
    setEditFilterableIds(next.filterableIds);
    setEditVariantIds(next.variantIds);
  }

  const parentOptions = useMemo(
    () =>
      parentOptionsForCategoryEdit(
        tree,
        category.id,
        t("admin.catalog.rootCategory")
      ),
    [tree, category.id, t]
  );

  const selectedParentId = editParentId ? Number(editParentId) : ROOT_PARENT_ID;
  const selectedParentName =
    parentOptions.find((o) => Number(o.id) === selectedParentId)?.name ?? "";

  async function handleSave(options?: { stayInEditPanel?: boolean }): Promise<boolean> {
    setEditError("");
    if (!editName.trim()) {
      setEditError(t("admin.validation.nameRequired"));
      return false;
    }
    try {
      await update.mutateAsync({
        id: category.id,
        name: editName.trim(),
        parent_id: editParentId ? Number(editParentId) : null,
        attribute_ids: editAttributeIds,
        filterable_attribute_ids: editFilterableIds,
        variant_attribute_ids: editVariantIds,
      });
      // در مسیر «ادامه ویرایش محصول» پنل ادیت را نمی‌بندیم تا صفحهٔ لیست
      // دسته‌بندی‌ها برای یک لحظه نمایان نشود — ناوبری بلافاصله پس از این انجام می‌شود.
      if (!options?.stayInEditPanel) {
        onSaved();
      } else {
        void queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories() });
      }
      return true;
    } catch (err) {
      setEditError(
        mutationErrorMessage(err, t("common.error"), t("admin.requestTimeout"))
      );
      return false;
    }
  }

  return (
    <div className={ADMIN_USER_FORM_FILL_CLASS}>
      <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
            {/* موبایل: «ویرایش دسته‌بندی»؛ دسکتاپ: عنوان کامل ویژگی‌های دسته */}
            <span className="lg:hidden">{t("admin.catalog.editCategoryTitle")}</span>
            <span className="hidden lg:inline">
              {t("admin.catalog.editCategoryTitleFor", {
                name: categoryDisplayName(category),
              })}
            </span>
          </h1>
          {path.length > 1 && (
            <p className="max-lg:hidden text-xs font-dana text-gray-500">
              {path.map((c) => categoryDisplayName(c)).join(" › ")}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {/* ایجاد زیردسته برای همین دسته — والد پیش‌فرض از قبل پر می‌شود */}
          <button
            type="button"
            onClick={onCreateChild}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            <Icon name="plus" className="h-4 w-4 shrink-0" />
            <span className="lg:hidden">{t("common.add")}</span>
            <span className="hidden lg:inline">{t("admin.addCategory")}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              // وقتی از فرم محصول آمده‌ایم، بازگشتِ بالا هم مثل «ادامه ایجاد/ویرایش محصول»
              // به فرم محصول برمی‌گردد (تغییرات دسته‌بندی ذخیره نمی‌شود — برای ذخیره
              // و بازگشت، دکمهٔ «ادامه ایجاد/ویرایش محصول» پایین فرم است)
              if (returnTo) {
                router.push(returnTo);
                return;
              }
              onBack();
            }}
            className={ADMIN_USER_SECONDARY_ACTION_CLASS}
          >
            <AdminBackIcon />
            <span>{t("common.back")}</span>
          </button>
        </div>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS} data-field-menu-boundary>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          {editError && (
            <p className="shrink-0 text-sm font-dana text-red-500">{editError}</p>
          )}
          <div className="flex min-h-0 flex-1 flex-col gap-4">
            <div className="shrink-0 space-y-4">
              <Input
                label={t("admin.name")}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
              <SearchableSelect
                label={t("admin.catalog.parentCategory")}
                placeholder={t("admin.catalog.rootCategory")}
                searchPlaceholder={t("common.search")}
                menuVariant="panel"
                options={parentOptions}
                value={selectedParentName}
                selectedId={selectedParentId}
                onChange={(_label, id) => {
                  setEditParentId(
                    id != null && Number(id) !== ROOT_PARENT_ID ? String(id) : ""
                  );
                }}
              />
            </div>
            <div className="scroll-linear min-h-0 flex-1 overflow-y-auto lg:overscroll-contain">
              <CategoryAttributeFields
                attributeIds={editAttributeIds}
                filterableIds={editFilterableIds}
                variantIds={editVariantIds}
                onAttributeIdsChange={setEditAttributeIds}
                onFilterableIdsChange={setEditFilterableIds}
                onVariantIdsChange={setEditVariantIds}
                allAttrOptions={attrOptions}
                attributesRequired={editParentId !== ""}
              />
            </div>
          </div>
          <div className={`mt-auto shrink-0 ${adminTableActionsRowClass(false)}`}>
            {returnTo ? (
              <button
                type="button"
                disabled={update.isPending}
                onClick={async () => {
                  // ویژگی‌ها را ذخیره می‌کند سپس به فرم محصول برمی‌گردد
                  const ok = await handleSave({ stayInEditPanel: true });
                  if (!ok) return;
                  try {
                    await queryClient.prefetchQuery({
                      queryKey: ["admin", "categoryCatalog", category.id] as const,
                      queryFn: () =>
                        queryFetch(
                          `/backend/admin/categories/${category.id}/catalog-config`
                        ).then((r) => (r as { data: unknown }).data),
                    });
                  } catch {
                    // اگر prefetch ناموفق بود، ناوبری همچنان انجام می‌شود
                  }
                  router.push(returnTo);
                }}
                className={`${ADMIN_USER_SECONDARY_ACTION_CLASS} admin-action-btn--grow min-h-[38px] min-w-28 justify-center py-2 hover:bg-orange-300/20 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent`}
              >
                {update.isPending
                  ? <AdminPanelLoading />
                  : returnTo?.includes("/edit")
                    ? t("admin.catalog.continueProductEdit")
                    : t("admin.catalog.continueProductCreate")}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={update.isPending}
                  onClick={() => void handleSave()}
                  className={`${ADMIN_ACTION_SUCCESS} admin-action-btn--grow min-w-28`}
                >
                  {update.isPending ? <AdminPanelLoading /> : t("common.save")}
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className={`${ADMIN_ACTION_NEUTRAL} admin-action-btn--grow min-w-28`}
                >
                  {t("common.cancel")}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * wrapper که searchParams را می‌خواند و در اختیار پنل می‌گذارد.
 * این کامپوننت باید داخل Suspense رندر شود (الزام useSearchParams در Next.js ۱۵).
 */
export function AdminCategoriesPanelWithQuery() {
  const searchParams = useSearchParams();
  return (
    <AdminCategoriesPanel
      initialEditId={searchParams.get("edit")}
      returnTo={searchParams.get("returnTo")}
    />
  );
}

export function AdminCategoriesPanel({
  initialEditId,
  returnTo,
}: {
  initialEditId?: string | null;
  returnTo?: string | null;
} = {}) {
  const { t } = useLocale();
  const { data: treeData, isLoading, isError, refetch } =
    useAdminCatalog<Category>(
      queryKeys.admin.categories(),
      "/backend/admin/categories"
    );
  // دیفالت `= []` در هر رندر آرایهٔ جدید می‌ساخت و مقایسهٔ هویتی tree در
  // editAttempt (حین رندر) را به حلقهٔ بی‌نهایت می‌کشید — هویت باید پایدار باشد.
  const tree = useMemo(() => treeData ?? [], [treeData]);
  const { data: attributes = [] } = useAdminCatalog<MockAttribute>(
    queryKeys.admin.attributes(),
    "/backend/admin/attributes"
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [panelView, setPanelView] = useState<CategoryPanelView>("list");
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(
    null
  );
  const [focusedRootId, setFocusedRootId] = useState<number | null>(null);
  // «ایجاد دسته‌بندی» از داخل فرم ویرایش ویژگی‌ها → والد پیش‌فرض = همان دسته
  const [createParentId, setCreateParentId] = useState<number | null>(null);
  const [createReturnView, setCreateReturnView] = useState<"list" | "edit">(
    "list"
  );

  // پشتیبانی از باز شدن مستقیم حالت ویرایش یک دسته (مثلاً از فرم محصول)
  // ?edit=<categoryId>&returnTo=<encoded path>
  const editParam = initialEditId;

  // تصمیمِ باز شدن از پارامتر edit حین رندر گرفته می‌شود (جایگزین setState در effect)؛
  // پاک‌سازی URL در effect می‌ماند — نوشتن در history حین رندر مجاز نیست.
  const [editAttempt, setEditAttempt] = useState<{
    editParam: typeof editParam;
    panelView: CategoryPanelView;
    tree: Category[];
    cleanup: boolean;
  } | null>(null);
  if (
    editParam !== editAttempt?.editParam ||
    panelView !== editAttempt?.panelView ||
    tree !== editAttempt.tree
  ) {
    let cleanup = false;
    if (editParam && panelView === "list") {
      const id = Number(editParam);
      if (!Number.isFinite(id) || id <= 0) {
        // پارامتر نامعتبر است — پاکش می‌کنیم
        cleanup = true;
      } else if (tree.length > 0) {
        // جستجو در تمام سطوح درخت (زیرمجموعه‌ها) — نه فقط ریشه‌ها
        if (findCategoryInTree(tree, id)) {
          setEditingCategoryId(id);
          setPanelView("edit");
        }
        // پاک کردن پارامتر از URL بدون reload — فقط بعد از تلاش برای باز کردن
        cleanup = true;
      }
      // تا زمانی که tree لود نشده صبر می‌کنیم (در غیر این صورت edit از دست می‌رود)
    }
    setEditAttempt({ editParam, panelView, tree, cleanup });
  }

  useEffect(() => {
    if (!editAttempt?.cleanup) return;
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("edit");
      window.history.replaceState(null, "", url);
    }
  }, [editAttempt]);

  const attrOptions = useMemo(
    () => attributes.map((a) => ({ id: a.id, name: a.name })),
    [attributes]
  );

  const editingCategory = editingCategoryId
    ? findCategoryInTree(tree, editingCategoryId)
    : undefined;
  const editingPath = editingCategoryId
    ? getCategoryPath(tree, editingCategoryId)
    : [];

  const categorySearchRows = useMemo(
    () => collectCategoriesWithPath(tree),
    [tree]
  );

  const categorySearchResults = useMemo(
    () => filterCategoriesByQuery(categorySearchRows, searchQuery),
    [categorySearchRows, searchQuery]
  );

  const duplicateCategoryNames = useMemo(
    () => collectDuplicateCategoryNames(tree),
    [tree]
  );

  const isSearching = searchQuery.trim().length > 0;

  function startEdit(cat: Category) {
    setEditingCategoryId(cat.id);
    setPanelView("edit");
    setSearchQuery("");
  }

  function closeEdit() {
    setEditingCategoryId(null);
    setPanelView("list");
  }

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("common.error")}</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="text-sm font-dana text-orange-300 hover:underline"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  if (panelView === "create") {
    // بعد از ساخت/بازگشت به همان جا برمی‌گردیم که «ایجاد» از آن باز شده بود
    const backFromCreate = () => {
      setPanelView(createReturnView);
      setCreateParentId(null);
    };
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <CategoryCreatePanel
          tree={tree}
          attrOptions={attrOptions}
          defaultParentId={createParentId ?? focusedRootId}
          onBack={backFromCreate}
          onCreated={backFromCreate}
        />
      </div>
    );
  }

  if (panelView === "edit" && editingCategory) {
    return (
      <div
        className={`${ADMIN_PANEL_FADE_OVERLAY_CLASS} max-md:h-[calc(100dvh-6.5rem)] md:max-lg:h-[calc(100dvh-8.5rem)] max-lg:overflow-hidden`}
      >
        <CategoryEditPanel
          category={editingCategory}
          path={editingPath}
          tree={tree}
          attrOptions={attrOptions}
          returnTo={returnTo}
          onCreateChild={() => {
            setCreateParentId(editingCategory.id);
            setCreateReturnView("edit");
            setPanelView("create");
          }}
          onBack={closeEdit}
          onSaved={() => {
            closeEdit();
            void refetch();
          }}
        />
      </div>
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.categories")}
        </h2>
        {/* موبایل: متن کوتاه دکمهٔ افزودن */}
        <button
          type="button"
          onClick={() => {
            setCreateParentId(null);
            setCreateReturnView("list");
            setPanelView("create");
          }}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <Icon name="plus" className="h-4 w-4 shrink-0" />
          <span className="lg:hidden">{t("common.add")}</span>
          <span className="hidden lg:inline">{t("admin.addCategory")}</span>
        </button>
      </div>

      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.catalog.categorySearchPlaceholder")}
        />
      </div>

      <AdminListWithScrollbarRail
        contentKey={`${searchQuery}-${tree.length}-${categorySearchResults.length}-focus-${focusedRootId ?? "none"}`}
        snapRows
        snapOnMobile
        rowSelector="tbody tr.admin-category-root-row"
      >
        {isSearching ? (
          <CategorySearchResults
            results={categorySearchResults}
            onEdit={startEdit}
            duplicateNames={duplicateCategoryNames}
          />
        ) : tree.length > 0 ? (
          <CategoryBrowseTable
            tree={tree}
            onEdit={startEdit}
            duplicateNames={duplicateCategoryNames}
            focusedRootId={focusedRootId}
            onFocus={setFocusedRootId}
            onBack={() => setFocusedRootId(null)}
          />
        ) : (
          <p className="py-8 text-center text-sm font-dana text-gray-500">
            {t("admin.catalog.browseCategoriesEmpty")}
          </p>
        )}
      </AdminListWithScrollbarRail>
    </div>
  );
}
