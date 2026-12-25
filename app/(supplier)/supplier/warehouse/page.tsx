"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { PanelShell, PanelCard } from "@/components/panel/PanelKit";
import { supplierApi, type SupplierWarehouse } from "@/lib/api/supplier";
import { normalizeAmountDigits } from "@/lib/i18n/format";
import { LocationMapPicker } from "@/components/molecules/LocationMapPicker";

/**
 * «انبارهای من» — هر فروشنده اینجا انبارهایش را تعریف می‌کند.
 *
 * هر انبار شهر/استان، آدرس، مختصات (اختیاری) و شعاع پیک خودش را دارد. کرایهٔ
 * هر سفارش از انبارِ محصولِ همان سفارش تا مقصد حساب می‌شود (ShippingService)،
 * پس تا وقتی حداقل یک انبار با شهر ثبت نشده باشد محصولات فروشنده قابل سفارش
 * نیستند. ادمین شهر انبار فروشنده را وارد نمی‌کند.
 */

interface Province { id: number; name: string }
interface City { id: number; name: string }

async function fetchProvinces(): Promise<Province[]> {
  const res = await fetch("/api/locations/provinces?locale=fa");
  if (!res.ok) return [];
  const json = (await res.json()) as { data?: Province[] } | Province[];
  return Array.isArray(json) ? json : json.data ?? [];
}

async function fetchCities(provinceId: number): Promise<City[]> {
  const res = await fetch(`/api/locations/cities?province_id=${provinceId}&locale=fa`);
  if (!res.ok) return [];
  const json = (await res.json()) as { data?: City[] };
  return json.data ?? [];
}

type FormState = {
  id: number | null;
  name: string;
  provinceId: number | null;
  cityId: number | null;
  address: string;
  lat: string;
  lng: string;
  radius: string;
  isDefault: boolean;
};

const EMPTY_FORM: FormState = {
  id: null,
  name: "",
  provinceId: null,
  cityId: null,
  address: "",
  lat: "",
  lng: "",
  radius: "",
  isDefault: false,
};

const field =
  "h-11 w-full rounded-xl bg-field px-4 text-sm text-ink outline-none dark:bg-zinc-800/95 dark:text-gray-200";

export default function SupplierWarehousePage() {
  const qc = useQueryClient();

  const { data: warehouses = [], isLoading } = useQuery({
    queryKey: ["supplier", "warehouses"],
    queryFn: () => supplierApi.warehouses.list(),
    retry: false,
  });

  const { data: provinces = [] } = useQuery({
    queryKey: ["locations", "provinces"],
    queryFn: fetchProvinces,
    staleTime: Infinity,
  });

  const [form, setForm] = useState<FormState | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);

  const { data: cities = [] } = useQuery({
    queryKey: ["locations", "cities", form?.provinceId],
    queryFn: () => fetchCities(form?.provinceId as number),
    enabled: form?.provinceId !== null && form?.provinceId !== undefined,
    staleTime: Infinity,
  });

  const cityOptions = useMemo(() => cities.map((c) => ({ id: c.id, name: c.name })), [cities]);

  // مرکز اولیهٔ نقشه: مختصات فعلی فرم (اگر معتبر باشد)
  const mapCoords =
    form && form.lat.trim() !== "" && form.lng.trim() !== "" &&
    !Number.isNaN(Number(form.lat)) && !Number.isNaN(Number(form.lng))
      ? { lat: Number(form.lat), lng: Number(form.lng) }
      : null;

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["supplier", "warehouses"] });
    qc.invalidateQueries({ queryKey: ["supplier-shipping-catalog"] });
  };

  const save = useMutation({
    mutationFn: async (f: FormState) => {
      if (!f.name.trim()) throw new Error("نام انبار را وارد کنید.");
      if (!f.cityId) throw new Error("شهر انبار را انتخاب کنید.");

      const latText = normalizeAmountDigits(f.lat.trim());
      const lngText = normalizeAmountDigits(f.lng.trim());
      if ((latText === "") !== (lngText === "")) {
        throw new Error("عرض و طول جغرافیایی باید با هم وارد شوند یا هر دو خالی بمانند.");
      }
      const latNum = latText === "" ? null : Number(latText);
      const lngNum = lngText === "" ? null : Number(lngText);
      if ((latNum !== null && Number.isNaN(latNum)) || (lngNum !== null && Number.isNaN(lngNum))) {
        throw new Error("مختصات واردشده معتبر نیست.");
      }
      const radiusText = normalizeAmountDigits(f.radius.trim());

      const payload = {
        name: f.name.trim(),
        city_id: f.cityId,
        address: f.address.trim() || null,
        latitude: latNum,
        longitude: lngNum,
        delivery_radius_km: radiusText === "" ? null : Number(radiusText),
        is_default: f.isDefault,
      };

      return f.id === null
        ? supplierApi.warehouses.create(payload)
        : supplierApi.warehouses.update(f.id, payload);
    },
    onSuccess: () => {
      setErr(null);
      setOk("انبار ذخیره شد.");
      setForm(null);
      invalidate();
    },
    onError: (e: unknown) => {
      setOk(null);
      setErr(e instanceof Error ? e.message : "ذخیره نشد.");
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => supplierApi.warehouses.remove(id),
    onSuccess: () => {
      setErr(null);
      setOk("انبار حذف شد.");
      invalidate();
    },
    onError: (e: unknown) => {
      setOk(null);
      setErr(e instanceof Error ? e.message : "حذف نشد.");
    },
  });

  const setDefault = useMutation({
    mutationFn: (id: number) => supplierApi.warehouses.update(id, { is_default: true }),
    onSuccess: () => {
      setErr(null);
      setOk("انبار پیش‌فرض تغییر کرد.");
      invalidate();
    },
    onError: (e: unknown) => {
      setOk(null);
      setErr(e instanceof Error ? e.message : "ذخیره نشد.");
    },
  });

  const openEdit = (w: SupplierWarehouse) => {
    setErr(null);
    setOk(null);
    setMapOpen(false);
    setForm({
      id: w.id,
      name: w.name,
      provinceId: w.province_id ?? null,
      cityId: w.city_id,
      address: w.address ?? "",
      lat: w.latitude != null ? String(w.latitude) : "",
      lng: w.longitude != null ? String(w.longitude) : "",
      radius: w.delivery_radius_km != null ? String(w.delivery_radius_km) : "",
      isDefault: w.is_default,
    });
  };

  const readyCount = warehouses.filter((w) => w.city_id !== null).length;

  return (
    <PanelShell title="انبارهای من">
      <div className="space-y-4">
        <PanelCard title="مبدأ ارسال (شهر انبارها)">
          <p className="mb-4 rounded-xl bg-surface-muted px-3 py-2 text-xs text-ink-secondary dark:bg-zinc-900/60 dark:text-gray-400">
            هر انبار شهر خودش را دارد؛ هزینهٔ ارسال هر سفارش از <b>انبار ارسال همان محصول</b>
            تا شهر مشتری محاسبه می‌شود. می‌توانید چند انبار در شهرهای مختلف بسازید و در فرم هر
            محصول مشخص کنید از کدام انبار ارسال شود. تا وقتی حداقل یک انبار با شهر ثبت نشده
            باشد، محصولات شما قابل سفارش نیستند.
          </p>

          {ok && <p className="mb-3 text-sm text-success">{ok}</p>}
          {err && <p className="mb-3 text-sm text-danger">{err}</p>}

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-ink-secondary">
              {warehouses.length === 0
                ? "هنوز انباری ثبت نکرده‌اید."
                : `${warehouses.length} انبار — ${readyCount} انبار با شهر مشخص`}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setErr(null);
                  setOk(null);
                  setMapOpen(false);
                  setForm({ ...EMPTY_FORM, isDefault: warehouses.length === 0 });
                }}
                className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white"
              >
                + افزودن انبار
              </button>
              <Link
                href="/supplier/products"
                className="rounded-xl bg-field px-4 py-2 text-xs font-bold text-ink-secondary dark:bg-zinc-800/95"
              >
                بازگشت به محصولات
              </Link>
            </div>
          </div>

          {isLoading ? (
            <p className="text-sm text-ink-secondary">در حال بارگذاری…</p>
          ) : warehouses.length === 0 ? (
            <p className="rounded-xl border border-dashed border-soft px-4 py-6 text-center text-sm text-ink-secondary">
              اولین انبار را بسازید تا مبدأ ارسال و کرایهٔ سفارش‌ها مشخص شود.
            </p>
          ) : (
            <div className="space-y-2">
              {warehouses.map((w) => (
                <div
                  key={w.id}
                  className="rounded-xl border border-soft p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-ink dark:text-gray-100">{w.name}</span>
                      {w.is_default && (
                        <span className="rounded-lg bg-brand/10 px-2 py-0.5 text-[11px] font-bold text-brand">
                          پیش‌فرض
                        </span>
                      )}
                      {w.city_id === null ? (
                        <span className="rounded-lg bg-warning/10 px-2 py-0.5 text-[11px] font-bold text-warning">
                          شهر ثبت نشده
                        </span>
                      ) : (
                        <span className="text-xs text-ink-secondary">{w.city_name}</span>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      {!w.is_default && (
                        <button
                          type="button"
                          onClick={() => setDefault.mutate(w.id)}
                          className="rounded-lg bg-field px-3 py-1.5 text-[11px] font-bold text-ink-secondary dark:bg-zinc-800/95"
                        >
                          پیش‌فرض کن
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(w)}
                        className="rounded-lg bg-field px-3 py-1.5 text-[11px] font-bold text-ink-secondary dark:bg-zinc-800/95"
                      >
                        ویرایش
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`انبار «${w.name}» حذف شود؟`)) remove.mutate(w.id);
                        }}
                        className="rounded-lg bg-danger/10 px-3 py-1.5 text-[11px] font-bold text-danger"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                  {w.address && (
                    <p className="mt-2 text-xs text-ink-secondary">{w.address}</p>
                  )}
                  <p className="mt-1 text-[11px] text-ink-secondary/80">
                    {w.latitude != null && w.longitude != null
                      ? `مختصات: ${w.latitude}, ${w.longitude}`
                      : "مختصات ثبت نشده — مرکز شهر مبنا قرار می‌گیرد"}
                    {w.delivery_radius_km != null ? ` — شعاع پیک: ${w.delivery_radius_km} کیلومتر` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </PanelCard>

        {form && (
          <PanelCard title={form.id === null ? "انبار جدید" : "ویرایش انبار"}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-right text-xs text-ink-secondary">نام انبار</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="مثلاً انبار مرکزی"
                  className={field}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-2 block text-right text-xs text-ink-secondary">استان</label>
                  <select
                    value={form.provinceId ?? ""}
                    onChange={(e) => {
                      const id = e.target.value ? Number(e.target.value) : null;
                      setForm({ ...form, provinceId: id, cityId: null });
                    }}
                    className={field}
                  >
                    <option value="">انتخاب استان</option>
                    {provinces.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-right text-xs text-ink-secondary">شهر انبار</label>
                  <select
                    value={form.cityId ?? ""}
                    onChange={(e) => setForm({ ...form, cityId: e.target.value ? Number(e.target.value) : null })}
                    disabled={form.provinceId === null}
                    className={field}
                  >
                    <option value="">انتخاب شهر</option>
                    {cityOptions.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-3">
              <label className="mb-2 block text-right text-xs text-ink-secondary">آدرس انبار</label>
              <textarea
                rows={2}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="نشانی دقیق انبار"
                className="w-full rounded-xl bg-field p-3 text-sm outline-none dark:bg-zinc-800/95 dark:text-gray-200"
              />
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-2 block text-right text-xs text-ink-secondary">عرض جغرافیایی (اختیاری)</label>
                <input dir="ltr" inputMode="decimal" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} className={`${field} num`} placeholder="35.6892" />
              </div>
              <div>
                <label className="mb-2 block text-right text-xs text-ink-secondary">طول جغرافیایی (اختیاری)</label>
                <input dir="ltr" inputMode="decimal" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} className={`${field} num`} placeholder="51.3890" />
              </div>
              <div>
                <label className="mb-2 block text-right text-xs text-ink-secondary">شعاع ارسال (کیلومتر)</label>
                <input dir="ltr" inputMode="numeric" value={form.radius} onChange={(e) => setForm({ ...form, radius: e.target.value })} className={`${field} num`} placeholder="30" />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMapOpen(true)}
              className="mt-3 rounded-xl bg-field px-4 py-2 text-xs font-bold text-ink-secondary dark:bg-zinc-800/95"
            >
              📍 انتخاب موقعیت دقیق روی نقشه
            </button>

            <label className="mt-3 flex items-center gap-2 text-xs text-ink-secondary">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
              />
              انبار پیش‌فرض (محصولاتی که انبار مشخص ندارند از این انبار ارسال می‌شوند)
            </label>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => save.mutate(form)}
                disabled={save.isPending}
                className="rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                {save.isPending ? "در حال ذخیره…" : "ذخیره انبار"}
              </button>
              <button
                type="button"
                onClick={() => setForm(null)}
                className="rounded-xl bg-field px-5 py-2 text-xs font-bold text-ink-secondary dark:bg-zinc-800/95"
              >
                انصراف
              </button>
            </div>
          </PanelCard>
        )}

        <PanelCard title="چرا مهم است؟">
          <ul className="list-disc space-y-1 pr-5 text-xs text-ink-secondary">
            <li>مبدأ هر مرسوله = شهر انبارِ محصول (یا انبار پیش‌فرض شما)؛ کرایه از همان شهر تا مقصد حساب می‌شود.</li>
            <li>برای هر محصول می‌توانید از فرم «محصولات» انبار ارسال را انتخاب کنید.</li>
            <li>تحویل حضوری فقط وقتی به مشتری پیشنهاد می‌شود که او هم‌شهر انبار باشد.</li>
          </ul>
        </PanelCard>
      </div>

      {form && mapOpen && (
        <LocationMapPicker
          initial={mapCoords}
          onConfirm={(loc) => {
            setForm({ ...form, lat: String(loc.lat), lng: String(loc.lng) });
            setMapOpen(false);
          }}
          onClose={() => setMapOpen(false)}
          labels={{
            title: "موقعیت انبار روی نقشه",
            hint: "نقطهٔ دقیق انبار را انتخاب کنید",
          }}
        />
      )}
    </PanelShell>
  );
}
