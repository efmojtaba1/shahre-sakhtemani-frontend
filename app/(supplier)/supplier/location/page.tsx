"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard } from "@/components/panel/PanelKit";
import { Field } from "@/components/auth/AuthKit";
import { ProvinceCityFields } from "@/components/molecules/ProvinceCityFields";
import type { ProvinceCityValue } from "@/lib/iran-locations/types";
import { supplierApi, type SupplierLocation } from "@/lib/api/supplier";
import { toApiError } from "@/lib/api/client";

const NAV = [
  { href: "/supplier", label: "داشبورد", icon: "🏠" },
  { href: "/supplier/products", label: "محصولات", icon: "🧱" },
  { href: "/supplier/orders", label: "سفارش‌ها", icon: "📦" },
  { href: "/supplier/settlements", label: "تسویه حساب‌ها", icon: "💰" },
  { href: "/supplier/analytics", label: "تحلیل فروش", icon: "📈" },
  { href: "/supplier/location", label: "موقعیت ارسال", icon: "📍" },
  { href: "/supplier/settings", label: "تنظیمات", icon: "⚙️" },
  { href: "/supplier/tickets", label: "تیکت‌ها", icon: "💬" },
];

const EMPTY_LOC: ProvinceCityValue = {
  provinceId: null,
  provinceName: "",
  cityId: null,
  cityName: "",
};

function LocationForm({ initial }: { initial: SupplierLocation }) {
  const qc = useQueryClient();
  const [address, setAddress] = useState(initial.address ?? "");
  const [lat, setLat] = useState(initial.latitude != null ? String(initial.latitude) : "");
  const [lng, setLng] = useState(initial.longitude != null ? String(initial.longitude) : "");
  const [radius, setRadius] = useState(
    initial.delivery_radius_km != null ? String(initial.delivery_radius_km) : ""
  );
  const [loc, setLoc] = useState<ProvinceCityValue>({
    ...EMPTY_LOC,
    cityId: initial.city_id ?? null,
    cityName: initial.city_name ?? "",
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () =>
      supplierApi.location.save({
        lat: Number(lat),
        lng: Number(lng),
        address: address.trim() || undefined,
        city_id: loc.cityId,
        delivery_radius_km: radius ? Number(radius) : null,
      }),
    onSuccess: () => {
      setErr(null);
      setMsg("موقعیت ذخیره شد");
      qc.invalidateQueries({ queryKey: ["supplier-location"] });
    },
    onError: (e) => {
      setMsg(null);
      setErr(toApiError(e).message);
    },
  });

  return (
    <div className="max-w-xl space-y-3">
      <div className="[&_label]:text-right [&_label]:text-sm [&_label]:text-ink-secondary">
        <ProvinceCityFields value={loc} onChange={setLoc} />
      </div>
      <Field
        label="آدرس کامل"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        placeholder="خیابان، کوچه، پلاک…"
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="عرض جغرافیایی (lat)"
          dir="ltr"
          inputMode="decimal"
          value={lat}
          onChange={(e) => setLat(e.target.value)}
          placeholder="35.6892"
        />
        <Field
          label="طول جغرافیایی (lng)"
          dir="ltr"
          inputMode="decimal"
          value={lng}
          onChange={(e) => setLng(e.target.value)}
          placeholder="51.3890"
        />
      </div>
      <Field
        label="شعاع ارسال (کیلومتر)"
        dir="ltr"
        inputMode="numeric"
        value={radius}
        onChange={(e) => setRadius(e.target.value)}
        placeholder="50"
      />
      {msg && <p className="text-sm text-success">{msg}</p>}
      {err && <p className="text-sm text-danger">{err}</p>}
      <button
        onClick={() => save.mutate()}
        disabled={save.isPending || !lat || !lng}
        className="h-11 rounded-xl bg-success px-6 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60"
      >
        {save.isPending ? "در حال ذخیره…" : "ذخیره موقعیت"}
      </button>
    </div>
  );
}

/** موقعیت انبار/ارسال تأمین‌کننده — GET/POST /supplier/location */
export default function SupplierLocationPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["supplier-location"],
    queryFn: () => supplierApi.location.get(),
  });

  return (
    <PanelShell title="موقعیت ارسال" homeHref="/supplier" nav={NAV}>
      <PanelCard title="مختصات و آدرس انبار">
        {isLoading || !data ? (
          <div className="h-24 animate-pulse rounded-xl bg-surface-lavender/50" />
        ) : (
          <LocationForm initial={data} />
        )}
      </PanelCard>
    </PanelShell>
  );
}
