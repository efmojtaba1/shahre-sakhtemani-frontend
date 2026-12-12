"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard } from "@/components/panel/PanelKit";
import { supplierApi } from "@/lib/api/supplier";
import { userExtrasApi } from "@/lib/api/user-extras";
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

const DOC_TYPES = [
  { value: "national_card_front", label: "روی کارت ملی" },
  { value: "national_card_back", label: "پشت کارت ملی" },
  { value: "birth_certificate", label: "شناسنامه" },
  { value: "business_license", label: "پروانه کسب" },
  { value: "economic_code", label: "کد اقتصادی" },
  { value: "tax_value_added", label: "گواهی ارزش افزوده" },
  { value: "official_gazette", label: "روزنامه رسمی آخرین تغییرات" },
  { value: "articles_of_association", label: "اساسنامه شرکت" },
  { value: "bank_confirmation", label: "تاییدیه شماره شبا" },
];

/** آپلود مدارک احراز هویت فروشندگی */
function DocumentsCard() {
  const [type, setType] = useState(DOC_TYPES[0].value);
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const { data: status } = useQuery({
    queryKey: ["supplier-request-status"],
    queryFn: () => supplierApi.documents.status(),
  });

  const upload = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append("type", type);
      if (file) fd.append("file", file);
      return supplierApi.documents.upload(fd);
    },
    onSuccess: () => {
      setMsg("مدرک آپلود شد و در انتظار تأیید است");
      setErr(null);
      setFile(null);
    },
    onError: (e) => {
      setMsg(null);
      setErr(toApiError(e).message);
    },
  });

  return (
    <PanelCard title="مدارک و احراز هویت">
      {status && (
        <p className="mb-3 text-xs text-ink-muted">
          وضعیت درخواست فروشندگی:{" "}
          <span className="font-bold text-ink-secondary">
            {status.label ?? (status.is_supplier ? "ثبت شده" : "درخواستی ثبت نشده")}
          </span>
        </p>
      )}
      <div className="space-y-2">
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="h-10 w-full rounded-xl bg-field px-3 text-sm text-ink outline-none"
        >
          {DOC_TYPES.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-xs text-ink-muted file:me-3 file:rounded-xl file:border-0 file:bg-field file:px-4 file:py-2 file:text-xs file:font-bold file:text-brand"
        />
        {msg && <p className="text-xs text-success">{msg}</p>}
        {err && <p className="text-xs text-danger">{err}</p>}
        <button
          onClick={() => upload.mutate()}
          disabled={upload.isPending || !file}
          className="w-full rounded-xl bg-brand py-2.5 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {upload.isPending ? "در حال آپلود…" : "آپلود مدرک"}
        </button>
        <p className="text-[10px] leading-5 text-ink-faint">
          فرمت‌های مجاز: JPG، PNG، WEBP، PDF — حداکثر ۵ مگابایت.
        </p>
      </div>
    </PanelCard>
  );
}

/** اطلاعات بانکی تسویه — بعد از اولین واریز قفل می‌شود */
function BankCard() {
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);
  const { data } = useQuery({
    queryKey: ["supplier-bank-details"],
    queryFn: () => supplierApi.bankDetails.get(),
    retry: false,
  });
  const save = useMutation({
    mutationFn: (payload: {
      bank_name: string;
      bank_account_name: string;
      bank_card_number: string;
      bank_iban: string;
    }) => supplierApi.bankDetails.save(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["supplier-bank-details"] }),
    onError: (e) => setErr(toApiError(e).message),
  });
  const inputClass =
    "h-10 w-full rounded-xl bg-field px-3 text-sm text-ink outline-none dark:bg-zinc-800/95 dark:text-gray-200";

  return (
    <PanelCard title="اطلاعات بانکی تسویه">
      {data?.is_locked ? (
        <p className="text-xs leading-6 text-ink-muted">
          به دلایل امنیتی، پس از اولین تسویه امکان تغییر اطلاعات بانکی نیست.
          برای تغییر با پشتیبانی تماس بگیرید.
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setErr(null);
            save.mutate({
              bank_name: String(fd.get("bank_name") ?? "").trim(),
              bank_account_name: String(fd.get("bank_account_name") ?? "").trim(),
              bank_card_number: String(fd.get("bank_card_number") ?? "").replace(/\D/g, ""),
              bank_iban: String(fd.get("bank_iban") ?? "").trim().toUpperCase(),
            });
          }}
          className="space-y-2"
        >
          <input name="bank_name" defaultValue={data?.bank_name ?? ""} placeholder="نام بانک" className={inputClass} />
          <input name="bank_account_name" defaultValue={data?.bank_account_name ?? ""} placeholder="نام صاحب حساب" className={inputClass} />
          <input name="bank_card_number" defaultValue={data?.bank_card_number ?? ""} placeholder="شماره کارت (۱۶ رقم)" dir="ltr" inputMode="numeric" maxLength={16} className={`num ${inputClass}`} />
          <input name="bank_iban" defaultValue={data?.bank_iban ?? ""} placeholder="شبا (IR + ۲۴ رقم)" dir="ltr" maxLength={26} className={`num ${inputClass}`} />
          <button type="submit" disabled={save.isPending} className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60">
            {save.isPending ? "…" : "ذخیره اطلاعات بانکی"}
          </button>
          {save.isSuccess && <p className="text-xs text-success">اطلاعات بانکی ذخیره شد</p>}
          {err && <p className="text-xs text-danger">{err}</p>}
        </form>
      )}
    </PanelCard>
  );
}

/** اطلاعات فروشگاه — همین اطلاعات در تب تامین‌کنندهٔ سفارش ادمین دیده می‌شود */
function StoreInfoCard() {
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const { data } = useQuery({
    queryKey: ["supplier-store-info"],
    queryFn: () => supplierApi.storeInfo.get(),
  });
  const save = useMutation({
    mutationFn: (payload: { shop_name: string; business_phone: string; address: string }) =>
      supplierApi.storeInfo.save(payload),
    onSuccess: () => {
      setErr(null);
      setMsg("اطلاعات فروشگاه ذخیره شد");
      qc.invalidateQueries({ queryKey: ["supplier-store-info"] });
    },
    onError: (e) => {
      setMsg(null);
      setErr(toApiError(e).message);
    },
  });
  const inputClass =
    "h-10 w-full rounded-xl bg-field px-3 text-sm text-ink outline-none dark:bg-zinc-800/95 dark:text-gray-200";

  return (
    <PanelCard title="اطلاعات فروشگاه">
      <p className="mb-3 text-xs leading-5 text-ink-muted">
        این اطلاعات در فاکتورها و در پنل ادمین (تب مشخصات تامین‌کننده) نمایش داده می‌شود.
      </p>
      <form
        key={data ? "loaded" : "loading"}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          setMsg(null);
          save.mutate({
            shop_name: String(fd.get("shop_name") ?? "").trim(),
            business_phone: String(fd.get("business_phone") ?? "").trim(),
            address: String(fd.get("address") ?? "").trim(),
          });
        }}
        className="space-y-2"
      >
        <input name="shop_name" defaultValue={data?.shop_name ?? ""} placeholder="نام فروشگاه" className={inputClass} />
        <input
          name="business_phone"
          defaultValue={data?.business_phone ?? ""}
          placeholder="تلفن فروشگاه"
          dir="ltr"
          className={`num ${inputClass}`}
        />
        <textarea
          name="address"
          defaultValue={data?.address ?? ""}
          placeholder="آدرس فروشگاه"
          rows={3}
          className="w-full rounded-xl bg-field px-3 py-2 text-sm text-ink outline-none dark:bg-zinc-800/95 dark:text-gray-200"
        />
        <button
          type="submit"
          disabled={save.isPending}
          className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {save.isPending ? "…" : "ذخیره اطلاعات فروشگاه"}
        </button>
        {msg && <p className="text-xs text-success">{msg}</p>}
        {err && <p className="text-xs text-danger">{err}</p>}
      </form>
    </PanelCard>
  );
}

/** تنظیمات فروشنده — حالت تعطیلات، روش‌های ارسال، خروجی داده */
export default function SupplierSettingsPage() {
  const vacation = useMutation({
    mutationFn: () => userExtrasApi.supplierExtras.toggleVacation(),
  });

  const { data: shipping } = useQuery({
    queryKey: ["supplier-shipping-methods"],
    queryFn: () => supplierApi.shippingMethods(),
  });

  const exportCsv = async () => {
    try {
      const blob = await userExtrasApi.supplierExtras.exportCsv();
      const url = URL.createObjectURL(blob.data as Blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sales-report.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* ignore */
    }
  };

  return (
    <PanelShell title="تنظیمات فروشنده" homeHref="/supplier" nav={NAV}>
      <div className="grid gap-4 lg:grid-cols-2">
        <PanelCard title="وضعیت فروش">
          <p className="mb-3 text-sm leading-6 text-ink-secondary">
            در حالت تعطیلات، سفارش جدید دریافت نمی‌کنید تا دوباره آن را خاموش کنید.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => vacation.mutate()}
              disabled={vacation.isPending}
              className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-xs font-bold text-ink-secondary hover:bg-surface-muted disabled:opacity-60"
            >
              {vacation.isPending ? "…" : "🏖 تغییر حالت تعطیلات"}
            </button>
            <button
              onClick={exportCsv}
              className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-xs font-bold text-ink-secondary hover:bg-surface-muted"
            >
              ⬇ خروجی CSV فروش
            </button>
            <Link
              href="/supplier/location"
              className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-xs font-bold text-ink-secondary hover:bg-surface-muted"
            >
              📍 موقعیت ارسال
            </Link>
          </div>
          {vacation.isSuccess && <p className="mt-3 text-xs text-success">حالت تعطیلات تغییر کرد</p>}
          {vacation.isError && <p className="mt-3 text-xs text-danger">تغییر اعمال نشد</p>}
        </PanelCard>

        <PanelCard title="روش‌های ارسال قابل استفاده">
          {!shipping?.data?.length ? (
            <p className="py-4 text-center text-sm text-ink-muted">روشی برای انبار شما تعریف نشده</p>
          ) : (
            <ul className="space-y-2">
              {shipping.data.map((m) => (
                <li key={m.id} className="flex items-center justify-between rounded-xl bg-surface-muted px-3 py-2 text-sm">
                  <span className="font-bold text-ink">{m.name}</span>
                  <span className="num text-xs text-ink-muted">
                    {m.min_base_price != null ? `از ${Number(m.min_base_price).toLocaleString("en-US")} تومان` : m.code}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {shipping?.warehouse_city_name && (
            <p className="mt-3 text-xs text-ink-muted">
              شهر انبار: <span className="font-bold text-ink-secondary">{shipping.warehouse_city_name}</span>
            </p>
          )}
        </PanelCard>

        <StoreInfoCard />
        <BankCard />
        <DocumentsCard />
      </div>
    </PanelShell>
  );
}
