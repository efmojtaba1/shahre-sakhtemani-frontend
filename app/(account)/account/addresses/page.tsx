"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccountShell } from "@/features/account/AccountShell";
import { Field } from "@/components/auth/AuthKit";
import { ProvinceCityFields } from "@/components/molecules/ProvinceCityFields";
import type { ProvinceCityValue } from "@/lib/iran-locations/types";
import { api, toApiError } from "@/lib/api/client";
import { findCityById, findProvinceById } from "@/lib/iran-locations";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";

/**
 * Addresses per Figma «adresses» + «new-addrerss»/«edit-addrerss»:
 * address cards list + add/edit sheet (province/city selects per mobile overlays).
 * داده از /user/addresses (Laravel) ��وانده و نوشته می‌شود.
 */
interface Address {
  id: number;
  province_id: number;
  city_id: number;
  transferee_name: string;
  transferee_mobile: string;
  address_detail: string;
  unit?: string | null;
  number?: string | null;
  postal_code?: string | null;
  is_default?: boolean;
}

interface Draft {
  id: number | null;
  transferee_name: string;
  transferee_mobile: string;
  address_detail: string;
  unit: string;
  number: string;
  postal_code: string;
  is_default: boolean;
}

const EMPTY_DRAFT: Draft = {
  id: null,
  transferee_name: "",
  transferee_mobile: "",
  address_detail: "",
  unit: "",
  number: "",
  postal_code: "",
  is_default: false,
};

const EMPTY_LOCATION: ProvinceCityValue = {
  provinceId: null,
  provinceName: "",
  cityName: "",
  cityId: null,
};

export default function AddressesPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [loc, setLoc] = useState<ProvinceCityValue>(EMPTY_LOCATION);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [names, setNames] = useState<{
    provinces: Record<number, string>;
    cities: Record<number, string>;
  }>({ provinces: {}, cities: {} });

  const { data: list = [], isLoading } = useQuery<Address[]>({
    queryKey: ["addresses"],
    queryFn: () =>
      api.get("/user/addresses").then((r) => (r.data?.data ?? []) as Address[]),
    retry: false,
  });

  // بک‌اند فقط id استان/شهر را برمی‌گرداند؛ نام‌ها از فایل‌های محلی خوانده می‌شوند
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const provinces: Record<number, string> = {};
      const cities: Record<number, string> = {};
      await Promise.all(
        list.map(async (a) => {
          const [p, c] = await Promise.all([
            findProvinceById(a.province_id),
            findCityById(a.city_id),
          ]);
          if (p) provinces[p.id] = p.name;
          if (c) cities[c.id] = c.name;
        })
      );
      if (!cancelled) setNames({ provinces, cities });
    })();
    return () => {
      cancelled = true;
    };
  }, [list]);

  const save = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      if (!loc.provinceId || !loc.cityId) {
        throw new Error("استان و شهر را انتخاب کنید");
      }
      if (!editing.transferee_name.trim() || !isValidIranMobile(editing.transferee_mobile)) {
        throw new Error("نام گیرنده و شماره همراه معتبر الزامی است");
      }
      if (!editing.address_detail.trim()) {
        throw new Error("آدرس کامل را وارد کنید");
      }
      const payload = {
        province_id: loc.provinceId,
        city_id: loc.cityId,
        transferee_name: editing.transferee_name.trim(),
        transferee_mobile: normalizeIranMobile(editing.transferee_mobile),
        address_detail: editing.address_detail.trim(),
        unit: editing.unit || undefined,
        number: editing.number || undefined,
        postal_code: editing.postal_code || undefined,
        is_default: editing.is_default,
      };
      if (editing.id) {
        await api.put(`/user/addresses/${editing.id}`, payload);
      } else {
        await api.post("/user/addresses", payload);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["addresses"] });
      setEditing(null);
      setError(null);
    },
    onError: (e) => setError(toApiError(e).message),
  });

  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/user/addresses/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["addresses"] });
      setConfirmDelete(null);
      setError(null);
    },
    onError: (e) => setError(toApiError(e).message),
  });

  const startNew = () => {
    setEditing({ ...EMPTY_DRAFT });
    setLoc(EMPTY_LOCATION);
    setError(null);
  };

  const startEdit = (a: Address) => {
    setEditing({
      id: a.id,
      transferee_name: a.transferee_name,
      transferee_mobile: a.transferee_mobile,
      address_detail: a.address_detail,
      unit: a.unit ?? "",
      number: a.number ?? "",
      postal_code: a.postal_code ?? "",
      is_default: Boolean(a.is_default),
    });
    setLoc({
      provinceId: a.province_id,
      provinceName: names.provinces[a.province_id] ?? "",
      cityId: a.city_id,
      cityName: names.cities[a.city_id] ?? "",
    });
    setError(null);
  };

  return (
    <AccountShell>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-ink-secondary">آدرس‌های من</h1>
        <button
          onClick={startNew}
          className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark"
        >
          + افزودن آدرس
        </button>
      </div>

      {error && !editing && (
        <p className="mb-3 rounded-xl bg-danger/10 p-3 text-sm text-danger">{error}</p>
      )}

      {isLoading ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-ink-muted shadow-sm">
          در حال دریافت آدرس‌ها…
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-ink-muted shadow-sm">
          هنوز آدرسی ثبت نکرده‌اید — با «افزودن آدرس» شروع کنید
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((a) => (
            <div key={a.id} className="rounded-2xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
              <div className="mb-2 flex items-center justify-between">
                <span className="badge-center rounded-full bg-field px-3 py-1 text-xs font-bold text-brand">
                  {a.is_default ? "پیش‌فرض" : "آدرس"}
                </span>
                <div className="flex gap-2 text-xs font-bold">
                  <button onClick={() => startEdit(a)} className="text-brand hover:underline">
                    ویرایش
                  </button>
                  <button
                    onClick={() => (confirmDelete === a.id ? remove.mutate(a.id) : setConfirmDelete(a.id))}
                    className="text-danger hover:underline"
                  >
                    {confirmDelete === a.id ? "مطمئنم، حذف" : "حذف"}
                  </button>
                </div>
              </div>
              <p className="mb-1 text-sm text-ink">
                گیرنده: <span className="font-bold">{a.transferee_name}</span> —{" "}
                <span className="num">{a.transferee_mobile}</span>
              </p>
              <p className="text-sm leading-6 text-ink-secondary">
                {names.provinces[a.province_id] ?? "—"}، {names.cities[a.city_id] ?? "—"}،{" "}
                {a.address_detail}
                {a.number && <> — پلاک {a.number}</>}
                {a.unit && <>، واحد {a.unit}</>}
                {a.postal_code && (
                  <>
                    {" "}
                    — کد پستی: <span className="num">{a.postal_code}</span>
                  </>
                )}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* add/edit sheet */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
          <div className="absolute inset-0 cursor-pointer bg-black/70 backdrop-blur-[1px]" onClick={() => setEditing(null)} />
          <div className="no-scrollbar relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-white p-6 md:rounded-[28px]">
            <h2 className="mb-5 text-center font-display text-2xl text-title-indigo">
              {editing.id ? "ویرایش آدرس" : "آدرس جدید"}
            </h2>

            <div className="space-y-3">
              <Field
                label="نام گیرنده"
                value={editing.transferee_name}
                onChange={(e) => setEditing({ ...editing, transferee_name: e.target.value })}
              />
              <Field
                label="شماره همراه"
                dir="ltr"
                inputMode="numeric"
                value={editing.transferee_mobile}
                onChange={(e) => setEditing({ ...editing, transferee_mobile: e.target.value })}
              />

              <div className="[&_label]:text-right [&_label]:text-sm [&_label]:text-ink-secondary">
                <ProvinceCityFields value={loc} onChange={setLoc} />
              </div>

              <Field
                label="آدرس کامل"
                value={editing.address_detail}
                onChange={(e) => setEditing({ ...editing, address_detail: e.target.value })}
              />

              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="پلاک"
                  dir="ltr"
                  inputMode="numeric"
                  value={editing.number}
                  onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                />
                <Field
                  label="واحد"
                  dir="ltr"
                  inputMode="numeric"
                  value={editing.unit}
                  onChange={(e) => setEditing({ ...editing, unit: e.target.value })}
                />
              </div>

              <Field
                label="کد پستی (اختیاری)"
                dir="ltr"
                inputMode="numeric"
                value={editing.postal_code}
                onChange={(e) => setEditing({ ...editing, postal_code: e.target.value })}
              />

              <label className="flex items-center gap-2 text-sm text-ink-secondary">
                <input
                  type="checkbox"
                  checked={editing.is_default}
                  onChange={(e) => setEditing({ ...editing, is_default: e.target.checked })}
                />
                این آدرس پیش‌فرض باشد
              </label>

              {error && <p className="text-sm text-danger">{error}</p>}

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  onClick={() => save.mutate()}
                  disabled={save.isPending}
                  className="h-12 flex-1 rounded-2xl bg-success text-sm font-bold text-white hover:opacity-90 disabled:opacity-60"
                >
                  {save.isPending ? "در حال ذخیره…" : "ذخیره"}
                </button>
                <button
                  onClick={() => setEditing(null)}
                  className="h-12 flex-1 rounded-2xl bg-ink-faint text-sm font-bold text-white hover:opacity-90"
                >
                  انصراف
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AccountShell>
  );
}
