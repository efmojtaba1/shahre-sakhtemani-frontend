"use client";

import { useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { AdminCityPicker } from "@/components/molecules/admin/AdminCityPicker";
import { AdminSupplierOriginCitiesSection } from "@/components/organisms/admin/AdminSupplierOriginCitiesSection";
import {
  useAdminShippingMethods,
  useAdminShippingRoutes,
  useDeleteShippingRoute,
  useSaveShippingRoute,
  type AdminShippingRoute,
  type AdminShippingRouteInput,
} from "@/hooks/queries/use-admin-shipping";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { toApiError } from "@/lib/api/client";

type RouteForm = {
  shipping_method_id: string;
  from_city_id: number | null;
  to_city_id: number | null;
  base_price: string;
  price_per_kg: string;
  free_over_amount: string;
  max_weight_limit: string;
  estimated_days: string;
};

const EMPTY_FORM: RouteForm = {
  shipping_method_id: "",
  from_city_id: null,
  to_city_id: null,
  base_price: "",
  price_per_kg: "",
  free_over_amount: "",
  max_weight_limit: "",
  estimated_days: "",
};

const INPUT_CLASS =
  "h-10 rounded-xl border border-zinc-300 bg-white px-3 text-sm font-dana text-zinc-700 outline-none focus:border-orange-300 dark:border-zinc-600 dark:bg-zinc-800 dark:text-white";

function formFromRoute(route: AdminShippingRoute): RouteForm {
  return {
    shipping_method_id: String(route.shipping_method_id),
    from_city_id: route.from_city_id,
    to_city_id: route.to_city_id,
    base_price: String(route.base_price),
    price_per_kg: String(route.price_per_kg),
    free_over_amount: route.free_over_amount === null ? "" : String(route.free_over_amount),
    max_weight_limit: route.max_weight_limit === null ? "" : String(route.max_weight_limit),
    estimated_days: route.estimated_days === null ? "" : String(route.estimated_days),
  };
}

function bodyFromForm(form: RouteForm): AdminShippingRouteInput | string {
  if (!form.shipping_method_id) return "روش ارسال را انتخاب کنید";
  if (!form.from_city_id || !form.to_city_id) return "شهر مبدا و مقصد را انتخاب کنید";
  if (form.from_city_id === form.to_city_id) return "شهر مبدا و مقصد نباید یکی باشند";
  if (form.base_price.trim() === "") return "قیمت پایه را وارد کنید";

  const optional = (value: string) => (value.trim() === "" ? null : Number(value));

  return {
    shipping_method_id: Number(form.shipping_method_id),
    from_city_id: form.from_city_id,
    to_city_id: form.to_city_id,
    base_price: Number(form.base_price),
    price_per_kg: form.price_per_kg.trim() === "" ? 0 : Number(form.price_per_kg),
    free_over_amount: optional(form.free_over_amount),
    max_weight_limit: optional(form.max_weight_limit),
    estimated_days: optional(form.estimated_days),
  };
}

export function AdminShippingRoutesPanel() {
  const { data: methods = [] } = useAdminShippingMethods();
  const { data: routes = [], isLoading, isError } = useAdminShippingRoutes();
  const saveRoute = useSaveShippingRoute();
  const deleteRoute = useDeleteShippingRoute();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<RouteForm>(EMPTY_FORM);
  const [error, setError] = useState("");

  const setField = <K extends keyof RouteForm>(key: K, value: RouteForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
  };

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = bodyFromForm(form);
    if (typeof body === "string") {
      setError(body);
      return;
    }
    setError("");
    try {
      await saveRoute.mutateAsync({ id: editingId, body });
      toast.success("قانون مسیر ذخیره شد");
      resetForm();
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  async function handleDelete(route: AdminShippingRoute) {
    if (!window.confirm("این قانون مسیر حذف شود؟")) return;
    try {
      await deleteRoute.mutateAsync(route.id);
      toast.success("قانون مسیر حذف شد");
      if (editingId === route.id) resetForm();
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">قوانین مسیر ارسال</h2>
        <p className="mt-1 text-xs font-dana text-zinc-500 dark:text-zinc-400">
          هزینه هر مرسوله = قیمت پایه + وزن مرسوله (کیلوگرم) × هزینه هر کیلو. اگر جمع مبلغ مرسوله به حد ارسال رایگان برسد، هزینه صفر است.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-4 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-700 md:grid-cols-2 xl:grid-cols-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">روش ارسال</span>
          <select
            value={form.shipping_method_id}
            onChange={(e) => setField("shipping_method_id", e.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">انتخاب روش</option>
            {methods.map((method) => (
              <option key={method.id} value={method.id}>
                {method.name}
              </option>
            ))}
          </select>
        </label>
        <AdminCityPicker label="شهر مبدا (انبار تامین‌کننده)" value={form.from_city_id} onChange={(id) => setField("from_city_id", id)} />
        <AdminCityPicker label="شهر مقصد" value={form.to_city_id} onChange={(id) => setField("to_city_id", id)} />
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">قیمت پایه (تومان)</span>
          <input type="number" min={0} value={form.base_price} onChange={(e) => setField("base_price", e.target.value)} className={INPUT_CLASS} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">هزینه هر کیلوگرم (تومان)</span>
          <input type="number" min={0} value={form.price_per_kg} onChange={(e) => setField("price_per_kg", e.target.value)} className={INPUT_CLASS} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">ارسال رایگان از (تومان، اختیاری)</span>
          <input type="number" min={0} value={form.free_over_amount} onChange={(e) => setField("free_over_amount", e.target.value)} className={INPUT_CLASS} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">حداکثر وزن مرسوله (کیلوگرم، اختیاری)</span>
          <input type="number" min={0} value={form.max_weight_limit} onChange={(e) => setField("max_weight_limit", e.target.value)} className={INPUT_CLASS} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">مدت ارسال (روز، اختیاری)</span>
          <input type="number" min={0} value={form.estimated_days} onChange={(e) => setField("estimated_days", e.target.value)} className={INPUT_CLASS} />
        </label>

        <div className="flex flex-wrap items-center gap-3 md:col-span-2 xl:col-span-4">
          <button
            type="submit"
            disabled={saveRoute.isPending}
            className="h-10 cursor-pointer rounded-xl bg-orange-300 px-5 text-sm font-dana text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {editingId ? "ذخیره ویرایش" : "افزودن قانون مسیر"}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className={ADMIN_SECONDARY_ACTION_CLASS}>
              لغو ویرایش
            </button>
          )}
          {error && <p className="text-sm font-dana text-red-500">{error}</p>}
        </div>
      </form>

      {isLoading && <p className="font-dana text-zinc-500">در حال بارگذاری...</p>}
      {isError && <p className="font-dana text-red-500">بارگذاری قوانین مسیر ناموفق بود.</p>}

      {!isLoading && !isError && (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-700">
          <table className="min-w-full text-sm font-dana text-zinc-700 dark:text-zinc-200">
            <thead className="bg-zinc-50 text-xs text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              <tr>
                <th className="px-3 py-2 text-right">روش</th>
                <th className="px-3 py-2 text-right">مبدا</th>
                <th className="px-3 py-2 text-right">مقصد</th>
                <th className="px-3 py-2 text-right">قیمت پایه</th>
                <th className="px-3 py-2 text-right">هر کیلو</th>
                <th className="px-3 py-2 text-right">رایگان از</th>
                <th className="px-3 py-2 text-right">حداکثر وزن</th>
                <th className="px-3 py-2 text-right">روز</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {routes.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-3 py-6 text-center text-zinc-500">
                    قانونی ثبت نشده است
                  </td>
                </tr>
              )}
              {routes.map((route) => (
                <tr key={route.id} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="px-3 py-2">{route.shipping_method_name ?? "—"}</td>
                  <td className="px-3 py-2">{route.from_city_name ?? "—"}</td>
                  <td className="px-3 py-2">{route.to_city_name ?? "—"}</td>
                  <td className="px-3 py-2 tabular-nums">{route.base_price.toLocaleString("en-US")}</td>
                  <td className="px-3 py-2 tabular-nums">{route.price_per_kg.toLocaleString("en-US")}</td>
                  <td className="px-3 py-2 tabular-nums">{route.free_over_amount?.toLocaleString("en-US") ?? "—"}</td>
                  <td className="px-3 py-2 tabular-nums">{route.max_weight_limit ?? "—"}</td>
                  <td className="px-3 py-2 tabular-nums">{route.estimated_days ?? "—"}</td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(route.id);
                          setForm(formFromRoute(route));
                          setError("");
                        }}
                        className="cursor-pointer text-orange-300 hover:underline"
                      >
                        ویرایش
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(route)}
                        className="cursor-pointer text-red-500 hover:underline"
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminSupplierOriginCitiesSection />
    </div>
  );
}
