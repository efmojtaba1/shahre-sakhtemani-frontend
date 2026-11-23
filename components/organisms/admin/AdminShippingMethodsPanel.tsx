"use client";

import { useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminCatalogTableActions } from "@/components/molecules/admin/AdminCatalogTableActions";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  shippingMethodName,
  useAdminShippingMethods,
  useCreateShippingMethod,
  useDeleteShippingMethod,
  useUpdateShippingMethod,
  type AdminShippingMethod,
  type AdminShippingMethodInput,
} from "@/hooks/queries/use-admin-shipping";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { toApiError } from "@/lib/api/client";

const INPUT_CLASS =
  "h-10 w-full rounded-xl border border-zinc-300 bg-white px-3 text-sm font-dana text-zinc-700 outline-none focus:border-orange-300 dark:border-zinc-600 dark:bg-zinc-800 dark:text-white";

const FIELD_LABEL_CLASS = "text-xs font-dana text-zinc-500 dark:text-zinc-400";
const FIELD_HINT_CLASS = "text-[11px] font-dana text-zinc-400 dark:text-zinc-500";

const SUBMIT_CLASS =
  "h-10 cursor-pointer rounded-xl bg-orange-300 px-5 text-sm font-dana text-white transition-opacity hover:opacity-90 disabled:opacity-60";

/** کلید ترجمه نوع روش — پایهٔ camelCase از مقدار اینام */
const TYPE_KEY: Record<string, string> = {
  courier: "Courier",
  post: "Post",
  truck: "Truck",
  freight: "Freight",
  in_person: "InPerson",
};

type MethodForm = {
  code: string;
  type: string;
  base_cost: number;
  max_weight: string;
  is_active: boolean;
  fa_name: string;
  fa_description: string;
  en_name: string;
  ar_name: string;
};

const EMPTY_FORM: MethodForm = {
  code: "",
  type: "",
  base_cost: 0,
  max_weight: "",
  is_active: true,
  fa_name: "",
  fa_description: "",
  en_name: "",
  ar_name: "",
};

function formFromMethod(method: AdminShippingMethod): MethodForm {
  return {
    code: method.code,
    type: method.type ?? "",
    base_cost: method.base_cost ?? 0,
    max_weight: method.max_weight === null ? "" : String(method.max_weight),
    is_active: method.is_active,
    fa_name: method.fa?.name ?? "",
    fa_description: method.fa?.description ?? "",
    en_name: method.en?.name ?? "",
    ar_name: method.ar?.name ?? "",
  };
}

/**
 * فرم «روش‌های ارسال» — کاتالوگ مشترک ادمین و همه فروشندگان.
 *
 * روش‌ها اینجا ساخته/ویرایش می‌شوند؛ فروشنده از همان کاتالوگ انتخاب می‌کند و
 * رفتار هر روش (سازگاری با کلاس محصول) از روی «نوع» آن تعیین می‌شود. «کد» فقط
 * شناسهٔ یکتاست و می‌تواند خالی بماند (از نوع روش ساخته می‌شود).
 */
export function AdminShippingMethodsPanel() {
  const { t } = useLocale();
  const { data, isLoading, isError, refetch } = useAdminShippingMethods();
  const methods = data?.methods ?? [];
  const types = data?.types ?? [];

  const create = useCreateShippingMethod();
  const update = useUpdateShippingMethod();
  const remove = useDeleteShippingMethod();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<MethodForm>(EMPTY_FORM);
  const [error, setError] = useState("");

  const setField = <K extends keyof MethodForm>(key: K, value: MethodForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const typeLabel = (value: string, fallback?: string | null) =>
    TYPE_KEY[value] ? t(`admin.shipping.type${TYPE_KEY[value]}`) : (fallback ?? value);

  const typeHint = (value: string, fallback?: string | null) =>
    TYPE_KEY[value] ? t(`admin.shipping.typeHint${TYPE_KEY[value]}`) : (fallback ?? "");

  const selectedType = types.find((type) => type.value === form.type);

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
  }

  function openCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, type: types[0]?.value ?? "" });
    setError("");
    setShowForm(true);
  }

  function openEdit(method: AdminShippingMethod) {
    setEditingId(method.id);
    setForm(formFromMethod(method));
    setError("");
    setShowForm(true);
  }

  function closeForm() {
    resetForm();
    setShowForm(false);
  }

  function bodyFromForm(): AdminShippingMethodInput | string {
    if (!form.type) return t("admin.shipping.errType");
    if (!form.fa_name.trim()) return t("admin.shipping.errFaName");

    return {
      code: form.code.trim() === "" ? null : form.code.trim(),
      type: form.type,
      base_cost: form.base_cost,
      max_weight: form.max_weight.trim() === "" ? null : Number(form.max_weight),
      is_active: form.is_active,
      fa: { name: form.fa_name.trim(), description: form.fa_description.trim() || null },
      en: { name: form.en_name.trim() || null, description: null },
      ar: { name: form.ar_name.trim() || null, description: null },
    };
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = bodyFromForm();
    if (typeof body === "string") {
      setError(body);
      return;
    }

    setError("");
    try {
      if (editingId) {
        await update.mutateAsync({ id: editingId, body });
        toast.success(t("admin.shipping.updated"));
      } else {
        await create.mutateAsync(body);
        toast.success(t("admin.shipping.created"));
      }
      closeForm();
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  async function handleDelete(method: AdminShippingMethod) {
    const question = t("admin.shipping.confirmDelete", { name: shippingMethodName(method) });
    if (!window.confirm(question)) return;

    try {
      await remove.mutateAsync({ id: method.id });
      toast.success(t("admin.shipping.deleted"));
      if (editingId === method.id) closeForm();
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  }

  if (isLoading) {
    return <p className="font-dana text-zinc-500">{t("admin.shipping.loading")}</p>;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("admin.shipping.loadError")}</p>
        <button type="button" onClick={() => refetch()} className={ADMIN_SECONDARY_ACTION_CLASS}>
          {t("admin.shipping.retry")}
        </button>
      </div>
    );
  }

  const columns = [
    {
      key: "name",
      header: t("admin.shipping.columnName"),
      align: "start" as const,
      render: (method: AdminShippingMethod) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-dana-medium text-zinc-700 dark:text-white">
            {shippingMethodName(method)}
          </span>
          <span className="text-xs text-zinc-400" dir="ltr">
            {method.code}
          </span>
        </div>
      ),
    },
    {
      key: "type",
      header: t("admin.shipping.columnType"),
      align: "center" as const,
      render: (method: AdminShippingMethod) => (
        <span className="text-zinc-600 dark:text-zinc-300">
          {method.type ? typeLabel(method.type, method.type_label) : "—"}
        </span>
      ),
    },
    {
      key: "base_cost",
      header: t("admin.shipping.columnBaseCost"),
      align: "center" as const,
      render: (method: AdminShippingMethod) => (
        <span className="tabular-nums">{method.base_cost.toLocaleString("en-US")}</span>
      ),
    },
    {
      key: "max_weight",
      header: t("admin.shipping.columnMaxWeight"),
      align: "center" as const,
      render: (method: AdminShippingMethod) => (
        <span className="tabular-nums">{method.max_weight ?? "—"}</span>
      ),
    },
    {
      key: "routes_count",
      header: t("admin.shipping.columnRoutes"),
      align: "center" as const,
      render: (method: AdminShippingMethod) => (
        <span className="tabular-nums">{method.routes_count}</span>
      ),
    },
    {
      key: "is_active",
      header: t("admin.shipping.columnStatus"),
      align: "center" as const,
      render: (method: AdminShippingMethod) => (
        <span
          className={
            method.is_active
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-zinc-400 dark:text-zinc-500"
          }
        >
          {method.is_active ? t("admin.shipping.active") : t("admin.shipping.inactive")}
        </span>
      ),
    },
    {
      key: "actions",
      header: t("admin.shipping.columnActions"),
      align: "center" as const,
      render: (method: AdminShippingMethod) => (
        <AdminCatalogTableActions
          isEditing={false}
          onSave={() => {}}
          onCancel={() => {}}
          onEdit={() => openEdit(method)}
          onDelete={() => void handleDelete(method)}
          stopRowClick
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.shipping.title")}
          </h2>
          <p className="mt-1 text-xs font-dana text-zinc-500 dark:text-zinc-400">
            {t("admin.shipping.subtitle")}
          </p>
        </div>
        {!showForm && (
          <button type="button" onClick={openCreate} className={SUBMIT_CLASS}>
            {t("admin.shipping.addMethod")}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid gap-4 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700 md:grid-cols-2 xl:grid-cols-3"
        >
          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL_CLASS}>{t("admin.shipping.typeLabel")}</span>
            <select
              value={form.type}
              onChange={(e) => setField("type", e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="">{t("admin.shipping.typePlaceholder")}</option>
              {types.map((type) => (
                <option key={type.value} value={type.value}>
                  {typeLabel(type.value, type.label)}
                </option>
              ))}
            </select>
            {selectedType && (
              <span className={FIELD_HINT_CLASS}>
                {typeHint(selectedType.value, selectedType.hint)}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL_CLASS}>{t("admin.shipping.faName")}</span>
            <input
              value={form.fa_name}
              onChange={(e) => setField("fa_name", e.target.value)}
              placeholder={t("admin.shipping.faNamePlaceholder")}
              className={INPUT_CLASS}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL_CLASS}>{t("admin.shipping.code")}</span>
            <input
              value={form.code}
              onChange={(e) => setField("code", e.target.value)}
              placeholder="tipax"
              dir="ltr"
              className={INPUT_CLASS}
            />
            <span className={FIELD_HINT_CLASS}>{t("admin.shipping.codeHint")}</span>
          </label>

          <div className="flex flex-col gap-1.5">
            <MoneyInput
              label={t("admin.shipping.baseCost")}
              value={form.base_cost}
              onChange={(value) => setField("base_cost", value)}
              labelAlign="start"
              compact
            />
          </div>

          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL_CLASS}>{t("admin.shipping.maxWeight")}</span>
            <input
              type="number"
              min={0}
              value={form.max_weight}
              onChange={(e) => setField("max_weight", e.target.value)}
              className={INPUT_CLASS}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL_CLASS}>{t("admin.shipping.enName")}</span>
            <input
              value={form.en_name}
              onChange={(e) => setField("en_name", e.target.value)}
              placeholder="Tipax"
              dir="ltr"
              className={INPUT_CLASS}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL_CLASS}>{t("admin.shipping.arName")}</span>
            <input
              value={form.ar_name}
              onChange={(e) => setField("ar_name", e.target.value)}
              dir="rtl"
              className={INPUT_CLASS}
            />
          </label>

          <label className="flex flex-col gap-1.5 md:col-span-2">
            <span className={FIELD_LABEL_CLASS}>{t("admin.shipping.faDescription")}</span>
            <input
              value={form.fa_description}
              onChange={(e) => setField("fa_description", e.target.value)}
              placeholder={t("admin.shipping.faDescriptionPlaceholder")}
              className={INPUT_CLASS}
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL_CLASS}>{t("admin.shipping.status")}</span>
            <div className="flex gap-2">
              <button
                type="button"
                aria-pressed={form.is_active}
                onClick={() => setField("is_active", true)}
                className={`h-10 flex-1 cursor-pointer rounded-xl border text-sm font-dana transition-colors ${
                  form.is_active
                    ? "border-orange-300 bg-orange-300/15 text-orange-500 dark:text-orange-200"
                    : "border-gray-100 text-zinc-600 hover:border-orange-300/50 dark:border-white/10 dark:text-gray-300"
                }`}
              >
                {t("admin.shipping.active")}
              </button>
              <button
                type="button"
                aria-pressed={!form.is_active}
                onClick={() => setField("is_active", false)}
                className={`h-10 flex-1 cursor-pointer rounded-xl border text-sm font-dana transition-colors ${
                  !form.is_active
                    ? "border-orange-300 bg-orange-300/15 text-orange-500 dark:text-orange-200"
                    : "border-gray-100 text-zinc-600 hover:border-orange-300/50 dark:border-white/10 dark:text-gray-300"
                }`}
              >
                {t("admin.shipping.inactive")}
              </button>
            </div>
            <span className={FIELD_HINT_CLASS}>{t("admin.shipping.statusHint")}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 md:col-span-2 xl:col-span-3">
            <button
              type="submit"
              disabled={create.isPending || update.isPending}
              className={SUBMIT_CLASS}
            >
              {editingId ? t("admin.shipping.saveEdit") : t("admin.shipping.addMethod")}
            </button>
            <button type="button" onClick={closeForm} className={ADMIN_SECONDARY_ACTION_CLASS}>
              {t("admin.shipping.cancel")}
            </button>
            {error && <p className="text-sm font-dana text-red-500">{error}</p>}
          </div>
        </form>
      )}

      {methods.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-6 text-center dark:border-zinc-700">
          <p className="font-dana text-sm text-zinc-500 dark:text-zinc-400">
            {t("admin.shipping.empty")}
          </p>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={methods}
          dir="rtl"
          scrollable
          tableClassName="min-w-[46rem]"
        />
      )}
    </div>
  );
}
