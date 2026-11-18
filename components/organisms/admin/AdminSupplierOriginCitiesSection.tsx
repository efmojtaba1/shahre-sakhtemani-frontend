"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { AdminCityPicker } from "@/components/molecules/admin/AdminCityPicker";
import { useAdminSupplierOrigins, useUpdateSupplierCity } from "@/hooks/queries/use-admin-shipping";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { toApiError } from "@/lib/api/client";

function SupplierOriginRow({ supplierId, shopName, initialCityId }: { supplierId: number; shopName: string | null; initialCityId: number | null }) {
  const [cityId, setCityId] = useState<number | null>(initialCityId);
  const [dirty, setDirty] = useState(false);
  const updateCity = useUpdateSupplierCity();

  async function save() {
    if (!cityId) return;
    try {
      await updateCity.mutateAsync({ supplierId, cityId });
      setDirty(false);
      toast.success("شهر انبار تامین‌کننده ثبت شد");
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  }

  return (
    <tr className="border-t border-zinc-100 dark:border-zinc-800">
      <td className="px-3 py-2">{shopName ?? "—"}</td>
      <td className="px-3 py-2">
        <AdminCityPicker
          label=""
          value={cityId}
          onChange={(id) => {
            setCityId(id);
            setDirty(true);
          }}
        />
      </td>
      <td className="px-3 py-2">
        <button
          type="button"
          onClick={save}
          disabled={!dirty || !cityId || updateCity.isPending}
          className={`${ADMIN_SECONDARY_ACTION_CLASS} disabled:opacity-50`}
        >
          ذخیره
        </button>
      </td>
    </tr>
  );
}

export function AdminSupplierOriginCitiesSection() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useAdminSupplierOrigins(page);
  const suppliers = data?.data ?? [];
  const lastPage = data?.meta.last_page ?? 1;

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">شهر انبار تامین‌کنندگان</h2>
        <p className="mt-1 text-xs font-dana text-zinc-500 dark:text-zinc-400">
          هزینه ارسال از شهر انبار هر تامین‌کننده به شهر مشتری محاسبه می‌شود. تامین‌کنندهٔ بدون شهر در سبد خرید قابل ارسال نیست.
        </p>
      </div>

      {isLoading && <p className="font-dana text-zinc-500">در حال بارگذاری...</p>}
      {isError && <p className="font-dana text-red-500">بارگذاری تامین‌کنندگان ناموفق بود.</p>}

      {!isLoading && !isError && (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-700">
          <table className="min-w-full text-sm font-dana text-zinc-700 dark:text-zinc-200">
            <thead className="bg-zinc-50 text-xs text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              <tr>
                <th className="px-3 py-2 text-right">تامین‌کننده</th>
                <th className="px-3 py-2 text-right">شهر انبار</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {suppliers.map((supplier) => (
                <SupplierOriginRow
                  key={`${supplier.id}-${supplier.city_id ?? "none"}`}
                  supplierId={supplier.id}
                  shopName={supplier.shop_name}
                  initialCityId={supplier.city_id}
                />
              ))}
              {suppliers.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-3 py-6 text-center text-zinc-500">
                    تامین‌کننده‌ای ثبت نشده است
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {lastPage > 1 && (
        <div className="flex items-center gap-3 text-sm font-dana">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={`${ADMIN_SECONDARY_ACTION_CLASS} disabled:opacity-50`}>
            قبلی
          </button>
          <span className="text-zinc-500">
            {page} از {lastPage}
          </span>
          <button type="button" disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)} className={`${ADMIN_SECONDARY_ACTION_CLASS} disabled:opacity-50`}>
            بعدی
          </button>
        </div>
      )}
    </div>
  );
}
