"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { PanelShell, PanelCard } from "@/components/panel/PanelKit";
import { supplierApi } from "@/lib/api/supplier";
import { normalizeAmountDigits } from "@/lib/i18n/format";

/**
 * انبار من — شهر انبار (مبدا ارسال) + موقعیت روی نقشه + آدرس.
 *
 * چرا این صفحه لازم شد: موتور ارسال (ShippingService::quote) مبدا هر مرسوله را
 * از `suppliers.city_id` می‌خواند و اگر خالی باشد سفارش با خطای «شهر
 * تامین‌کننده تنظیم نشده» رد می‌شد. اندپوینت `POST /supplier/location` وجود
 * داشت ولی هیچ صفحه‌ای صدایش نمی‌زد، پس فروشنده راهی برای ست‌کردن نداشت.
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

export default function SupplierWarehousePage() {
  const qc = useQueryClient();

  const { data: location, isLoading } = useQuery({
    queryKey: ["supplier", "location"],
    queryFn: () => supplierApi.location.get(),
    retry: false,
  });

  const [cityId, setCityId] = useState<number | null>(null);
  const [provinceId, setProvinceId] = useState<number | null>(null);
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [radius, setRadius] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const { data: provinces = [] } = useQuery({
    queryKey: ["locations", "provinces"],
    queryFn: fetchProvinces,
    staleTime: Infinity,
  });

  const { data: cities = [] } = useQuery({
    queryKey: ["locations", "cities", provinceId],
    queryFn: () => fetchCities(provinceId as number),
    enabled: provinceId !== null,
    staleTime: Infinity,
  });

  // مقدارهای ذخیره‌شده یک‌بار در فرم بنشینند (بدون بازنویسی تایپ کاربر).
  // همگام‌سازی در فاز رندر — همان الگوی بقیهٔ فرم‌های پروژه؛ setState داخل
  // effect باعث رندر آبشاری و خطای lint می‌شد.
  const [hydrated, setHydrated] = useState(false);
  if (location && !hydrated) {
    setHydrated(true);
    setProvinceId(location.province_id ?? null);
    setCityId(location.city_id);
    setAddress(location.address ?? "");
    setLat(location.latitude != null ? String(location.latitude) : "");
    setLng(location.longitude != null ? String(location.longitude) : "");
    setRadius(location.delivery_radius_km != null ? String(location.delivery_radius_km) : "");
  }

  const save = useMutation({
    mutationFn: async () => {
      // خالی = مختصات ثبت‌شده نیست (null)؛ قبلاً ۰ ذخیره می‌شد و انبار روی «۰,۰»
      // می‌نشست و پیک موتوری هرگز در شعاع نمی‌افتاد.
      const latText = normalizeAmountDigits(lat.trim());
      const lngText = normalizeAmountDigits(lng.trim());
      if ((latText === "") !== (lngText === "")) {
        throw new Error("عرض و طول جغرافیایی باید با هم وارد شوند یا هر دو خالی بمانند.");
      }
      const latNum = latText === "" ? null : Number(latText);
      const lngNum = lngText === "" ? null : Number(lngText);
      if ((latNum !== null && Number.isNaN(latNum)) || (lngNum !== null && Number.isNaN(lngNum))) {
        throw new Error("مختصات واردشده معتبر نیست.");
      }
      if (!cityId) throw new Error("شهر انبار را انتخاب کنید.");
      if (!address.trim()) throw new Error("آدرس انبار را وارد کنید.");
      return supplierApi.location.save({
        lat: latNum,
        lng: lngNum,
        address: address.trim(),
        city_id: cityId,
        delivery_radius_km: radius ? Number(normalizeAmountDigits(radius)) : null,
      });
    },
    onSuccess: () => {
      setErr(null);
      setOk(true);
      qc.invalidateQueries({ queryKey: ["supplier", "location"] });
      qc.invalidateQueries({ queryKey: ["supplier-shipping-methods"] });
    },
    onError: (e: unknown) => {
      setOk(false);
      setErr(e instanceof Error ? e.message : "ذخیره نشد.");
    },
  });

  const cityOptions = useMemo(
    () => cities.map((c) => ({ id: c.id, name: c.name })),
    [cities],
  );
  const field =
    "h-11 w-full rounded-xl bg-field px-4 text-sm text-ink outline-none dark:bg-zinc-800/95 dark:text-gray-200";

  return (
    <PanelShell title="انبار من">
      <div className="space-y-4">
        <PanelCard title="مبدا ارسال (شهر انبار)">
          <p className="mb-4 rounded-xl bg-surface-muted px-3 py-2 text-xs text-ink-secondary dark:bg-zinc-900/60 dark:text-gray-400">
            هزینهٔ ارسال هر سفارش از این شهر تا شهر مشتری محاسبه می‌شود. تا وقتی شهر انبار
            ثبت نشده باشد، محصولات شما قابل سفارش نیستند.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-right text-xs text-ink-secondary">استان</label>
              <select
                value={provinceId ?? ""}
                onChange={(e) => {
                  const id = e.target.value ? Number(e.target.value) : null;
                  setProvinceId(id);
                  setCityId(null);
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
                value={cityId ?? ""}
                onChange={(e) => setCityId(e.target.value ? Number(e.target.value) : null)}
                disabled={provinceId === null}
                className={field}
              >
                <option value="">انتخاب شهر</option>
                {cityOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3">
            <label className="mb-2 block text-right text-xs text-ink-secondary">آدرس انبار</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="نشانی دقیق انبار"
              className="w-full rounded-xl bg-field p-3 text-sm outline-none dark:bg-zinc-800/95 dark:text-gray-200"
            />
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-2 block text-right text-xs text-ink-secondary">عرض جغرافیایی (اختیاری)</label>
              <input dir="ltr" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} className={`${field} num`} placeholder="35.6892" />
            </div>
            <div>
              <label className="mb-2 block text-right text-xs text-ink-secondary">طول جغرافیایی (اختیاری)</label>
              <input dir="ltr" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} className={`${field} num`} placeholder="51.3890" />
            </div>
            <div>
              <label className="mb-2 block text-right text-xs text-ink-secondary">شعاع ارسال (کیلومتر)</label>
              <input dir="ltr" inputMode="numeric" value={radius} onChange={(e) => setRadius(e.target.value)} className={`${field} num`} placeholder="30" />
            </div>
          </div>

          {err && <p className="mt-3 text-sm text-danger">{err}</p>}
          {ok && <p className="mt-3 text-sm text-success">ذخیره شد.</p>}

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => save.mutate()}
              disabled={save.isPending || isLoading}
              className="rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white disabled:opacity-60"
            >
              {save.isPending ? "در حال ذخیره…" : "ذخیره"}
            </button>
            <Link
              href="/supplier/products"
              className="rounded-xl bg-field px-5 py-2 text-xs font-bold text-ink-secondary dark:bg-zinc-800/95"
            >
              بازگشت به محصولات
            </Link>
          </div>
        </PanelCard>

        <PanelCard title="چرا مهم است؟">
          <ul className="list-disc space-y-1 pr-5 text-xs text-ink-secondary">
            <li>مبدا هر مرسوله = شهر انبار شما؛ مسیرهای ارسال ادمین از همین شهر شروع می‌شوند.</li>
            <li>اگر برای شهر انبار شما مسیری تعریف نشده باشد، مشتری «هیچ روش ارسالی» می‌بیند.</li>
            <li>تحویل حضوری فقط وقتی به مشتری پیشنهاد می‌شود که او هم‌شهر انبار شما باشد.</li>
          </ul>
        </PanelCard>
      </div>
    </PanelShell>
  );
}
