"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { Input } from "@/components/atoms/Input";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { toApiError } from "@/lib/api/client";
import {
  useAdminCarriers,
  useDeleteCarrierAccount,
  useDeleteCarrierService,
  useSaveCarrierAccount,
  useSaveCarrierService,
  type AdminCarrierAccount,
  type AdminCarrierService,
} from "@/hooks/queries/use-admin-carriers";

const CARD = "rounded-2xl border border-gray-100 p-3 dark:border-white/10";
const SELECT =
  "h-11 w-full cursor-pointer rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";
const PRIMARY =
  "h-11 cursor-pointer rounded-xl bg-orange-500 px-4 text-sm font-dana text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50";
const SECONDARY =
  "h-9 cursor-pointer rounded-xl border border-gray-200 px-3 text-xs font-dana text-zinc-600 transition-colors hover:border-orange-300 hover:text-orange-500 dark:border-white/20 dark:text-gray-300";
const DANGER =
  "h-9 cursor-pointer rounded-xl border border-red-200 px-3 text-xs font-dana text-red-500 transition-colors hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10";
const LABEL = "text-sm font-dana-medium text-zinc-700 dark:text-white";
const TEXTAREA =
  "rounded-xl border border-gray-200 bg-white p-3 font-mono text-xs text-zinc-700 outline-none focus:border-orange-300 dark:border-white/20 dark:bg-zinc-800 dark:text-white";

interface AccountForm {
  id?: number;
  code: string;
  name: string;
  is_active: boolean;
  sandbox: boolean;
  credentialsText: string;
  settingsText: string;
}

interface ServiceForm {
  id?: number;
  carrier_account_id: string;
  code: string;
  name: string;
  type: string;
  coverage: string;
  max_weight_kg: string;
  max_length_cm: string;
  supports_cod: boolean;
  supports_insurance: boolean;
  supports_pickup: boolean;
  supports_label: boolean;
  base_fee: number;
  price_per_kg: number;
  priority: string;
  is_active: boolean;
}

function emptyAccount(account?: AdminCarrierAccount): AccountForm {
  return {
    id: account?.id,
    code: account?.code ?? "",
    name: account?.name ?? "",
    is_active: account?.is_active ?? true,
    sandbox: account?.sandbox ?? false,
    credentialsText: "",
    settingsText: account ? JSON.stringify(account.settings ?? {}, null, 2) : "",
  };
}

function emptyService(accountId: number, service?: AdminCarrierService): ServiceForm {
  return {
    id: service?.id,
    carrier_account_id: String(service?.carrier_account_id ?? accountId),
    code: service?.code ?? "",
    name: service?.name ?? "",
    type: service?.type ?? "courier",
    coverage: service?.coverage ?? "nationwide",
    max_weight_kg: service?.max_weight_kg != null ? String(service.max_weight_kg) : "",
    max_length_cm: service?.max_length_cm != null ? String(service.max_length_cm) : "",
    supports_cod: service?.supports_cod ?? false,
    supports_insurance: service?.supports_insurance ?? false,
    supports_pickup: service?.supports_pickup ?? false,
    supports_label: service?.supports_label ?? false,
    base_fee: service?.base_fee ?? 0,
    price_per_kg: service?.price_per_kg ?? 0,
    priority: String(service?.priority ?? 100),
    is_active: service?.is_active ?? true,
  };
}

function parseObject(raw: string): Record<string, unknown> | null | string {
  if (!raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return "JSON باید یک شیء باشد.";
    }
    return parsed as Record<string, unknown>;
  } catch {
    return "JSON معتبر نیست.";
  }
}

/** مدیریت حساب‌ها و سرویس‌های شرکت‌های حمل. اعتبارنامه‌ها هرگز برنمی‌گردند. */
export function AdminCarriersPanel() {
  const { data, isLoading } = useAdminCarriers();
  const accounts = data?.accounts ?? [];
  const types = data?.types ?? [];
  const coverages = data?.coverages ?? [];

  const saveAccount = useSaveCarrierAccount();
  const deleteAccount = useDeleteCarrierAccount();
  const saveService = useSaveCarrierService();
  const deleteService = useDeleteCarrierService();

  const [accForm, setAccForm] = useState<AccountForm | null>(null);
  const [svcForm, setSvcForm] = useState<ServiceForm | null>(null);
  const [error, setError] = useState("");

  async function submitAccount() {
    if (!accForm) return;
    if (!accForm.code.trim() || !accForm.name.trim()) return setError("کد و نام حساب الزامی است.");
    const credentials = parseObject(accForm.credentialsText);
    if (typeof credentials === "string") return setError(`اعتبارنامه: ${credentials}`);
    const settings = parseObject(accForm.settingsText);
    if (typeof settings === "string") return setError(`تنظیمات: ${settings}`);
    setError("");
    try {
      await saveAccount.mutateAsync({
        id: accForm.id,
        body: {
          code: accForm.code.trim(),
          name: accForm.name.trim(),
          is_active: accForm.is_active,
          sandbox: accForm.sandbox,
          ...(credentials ? { credentials } : {}),
          ...(settings ? { settings } : {}),
        },
      });
      toast.success(accForm.id ? "حساب شرکت حمل به‌روز شد." : "حساب شرکت حمل ساخته شد.");
      setAccForm(null);
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  async function submitService() {
    if (!svcForm) return;
    if (!svcForm.carrier_account_id || !svcForm.code.trim() || !svcForm.name.trim()) {
      return setError("حساب، کد و نام سرویس الزامی است.");
    }
    setError("");
    try {
      await saveService.mutateAsync({
        id: svcForm.id,
        body: {
          carrier_account_id: Number(svcForm.carrier_account_id),
          code: svcForm.code.trim(),
          name: svcForm.name.trim(),
          type: svcForm.type,
          coverage: svcForm.coverage,
          max_weight_kg: svcForm.max_weight_kg ? Number(svcForm.max_weight_kg) : null,
          max_length_cm: svcForm.max_length_cm ? Number(svcForm.max_length_cm) : null,
          supports_cod: svcForm.supports_cod,
          supports_insurance: svcForm.supports_insurance,
          supports_pickup: svcForm.supports_pickup,
          supports_label: svcForm.supports_label,
          base_fee: svcForm.base_fee,
          price_per_kg: svcForm.price_per_kg,
          priority: Number(svcForm.priority) || 100,
          is_active: svcForm.is_active,
        },
      });
      toast.success(svcForm.id ? "سرویس به‌روز شد." : "سرویس ساخته شد.");
      setSvcForm(null);
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-dana text-gray-500 dark:text-gray-400">
          شرکت‌های حمل (تیپاکس، پست، اسنپ باکس، باربری…) و سرویس‌های هر کدام. کلیدها رمزنگاری
          می‌شوند و هرگز برنمی‌گردند.
        </p>
        <button type="button" className={PRIMARY} onClick={() => { setAccForm(emptyAccount()); setError(""); }}>
          افزودن شرکت حمل
        </button>
      </div>

      {accForm && (
        <div className={CARD}>
          <p className={`${LABEL} mb-2`}>{accForm.id ? "ویرایش حساب شرکت حمل" : "حساب شرکت حمل جدید"}</p>
          <div className="grid gap-2 lg:grid-cols-3">
            <Input label="کد (لاتین)" value={accForm.code} dir="ltr" fillHeight placeholder="tipax"
              onChange={(e) => setAccForm({ ...accForm, code: e.target.value })} />
            <Input label="نام نمایشی" value={accForm.name} fillHeight placeholder="تیپاکس"
              onChange={(e) => setAccForm({ ...accForm, name: e.target.value })} />
            <div className="flex items-end gap-3">
              <label className="flex h-11 items-center gap-2 text-sm font-dana">
                <input type="checkbox" checked={accForm.is_active}
                  onChange={(e) => setAccForm({ ...accForm, is_active: e.target.checked })} /> فعال
              </label>
              <label className="flex h-11 items-center gap-2 text-sm font-dana">
                <input type="checkbox" checked={accForm.sandbox}
                  onChange={(e) => setAccForm({ ...accForm, sandbox: e.target.checked })} /> محیط تست
              </label>
            </div>
            <label className="flex flex-col gap-1.5 lg:col-span-2">
              <span className={LABEL}>اعتبارنامه‌ها (JSON) — خالی یعنی تغییر نکنند</span>
              <textarea dir="ltr" rows={3} value={accForm.credentialsText} className={TEXTAREA}
                placeholder='{"api_key": "…", "secret": "…"}'
                onChange={(e) => setAccForm({ ...accForm, credentialsText: e.target.value })} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={LABEL}>تنظیمات (JSON)</span>
              <textarea dir="ltr" rows={3} value={accForm.settingsText} className={TEXTAREA}
                placeholder='{"base_url": "https://…"}'
                onChange={(e) => setAccForm({ ...accForm, settingsText: e.target.value })} />
            </label>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button type="button" className={PRIMARY} disabled={saveAccount.isPending} onClick={submitAccount}>
              {saveAccount.isPending ? "در حال ذخیره…" : "ذخیره حساب"}
            </button>
            <button type="button" className={SECONDARY} onClick={() => setAccForm(null)}>انصراف</button>
          </div>
        </div>
      )}

      {svcForm && (
        <div className={CARD}>
          <p className={`${LABEL} mb-2`}>{svcForm.id ? "ویرایش سرویس" : "سرویس جدید"}</p>
          <div className="grid gap-2 lg:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className={LABEL}>شرکت حمل</span>
              <SelectMenu value={svcForm.carrier_account_id} className={SELECT}
                onChange={(next) => setSvcForm({ ...svcForm, carrier_account_id: next })}
                options={[{ value: "", label: "انتخاب کنید" },
                  ...accounts.map((a) => ({ value: String(a.id), label: a.name }))]} />
            </label>
            <Input label="کد سرویس" value={svcForm.code} dir="ltr" fillHeight placeholder="tipax_post"
              onChange={(e) => setSvcForm({ ...svcForm, code: e.target.value })} />
            <Input label="نام سرویس" value={svcForm.name} fillHeight placeholder="پست تیپاکس"
              onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })} />
            <label className="flex flex-col gap-1.5">
              <span className={LABEL}>نوع</span>
              <SelectMenu value={svcForm.type} className={SELECT}
                onChange={(next) => setSvcForm({ ...svcForm, type: next })}
                options={types.map((t) => ({ value: t.value, label: t.label }))} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={LABEL}>پوشش</span>
              <SelectMenu value={svcForm.coverage} className={SELECT}
                onChange={(next) => setSvcForm({ ...svcForm, coverage: next })}
                options={coverages.map((c) => ({ value: c.value, label: c.label }))} />
            </label>
            <Input label="حداکثر وزن (kg)" value={svcForm.max_weight_kg} dir="ltr" fillHeight inputMode="decimal"
              onChange={(e) => setSvcForm({ ...svcForm, max_weight_kg: e.target.value })} />
            <Input label="حداکثر طول (cm)" value={svcForm.max_length_cm} dir="ltr" fillHeight inputMode="decimal"
              onChange={(e) => setSvcForm({ ...svcForm, max_length_cm: e.target.value })} />
            <MoneyInput label="هزینه پایه" value={svcForm.base_fee} labelAlign="start" compact showUnitAdornment={false}
              onChange={(next) => setSvcForm({ ...svcForm, base_fee: next })} />
            <MoneyInput label="هزینه هر کیلو" value={svcForm.price_per_kg} labelAlign="start" compact showUnitAdornment={false}
              onChange={(next) => setSvcForm({ ...svcForm, price_per_kg: next })} />
            <Input label="اولویت" value={svcForm.priority} dir="ltr" fillHeight inputMode="numeric"
              onChange={(e) => setSvcForm({ ...svcForm, priority: e.target.value.replace(/\D/g, "") })} />
            <div className="flex flex-wrap items-center gap-3 lg:col-span-3">
              {([
                ["supports_cod", "پرداخت در محل"],
                ["supports_insurance", "بیمه"],
                ["supports_pickup", "جمع‌آوری"],
                ["supports_label", "برچسب"],
                ["is_active", "فعال"],
              ] as const).map(([key, label]) => (
                <label key={key} className="flex items-center gap-1.5 text-sm font-dana">
                  <input type="checkbox" checked={svcForm[key]}
                    onChange={(e) => setSvcForm({ ...svcForm, [key]: e.target.checked })} /> {label}
                </label>
              ))}
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button type="button" className={PRIMARY} disabled={saveService.isPending} onClick={submitService}>
              {saveService.isPending ? "در حال ذخیره…" : "ذخیره سرویس"}
            </button>
            <button type="button" className={SECONDARY} onClick={() => setSvcForm(null)}>انصراف</button>
          </div>
        </div>
      )}

      {error && <p className="text-sm font-dana text-red-500">{error}</p>}

      {isLoading ? (
        <p className="text-sm font-dana text-gray-500">در حال بارگذاری…</p>
      ) : accounts.length === 0 ? (
        <p className={CARD + " text-sm font-dana text-gray-500"}>
          هنوز شرکت حملی ثبت نشده. با «افزودن شرکت حمل» شروع کنید.
        </p>
      ) : (
        accounts.map((account) => (
          <div key={account.id} className={CARD}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-morabba-medium text-zinc-700 dark:text-white">{account.name}</span>
                <span dir="ltr" className="rounded-lg bg-gray-100 px-2 py-0.5 font-mono text-xs text-gray-500 dark:bg-white/10">
                  {account.code}
                </span>
                <span className={`rounded-lg px-2 py-0.5 text-xs font-dana ${
                  account.is_active
                    ? "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300"
                    : "bg-gray-100 text-gray-500 dark:bg-white/10"
                }`}>
                  {account.is_active ? "فعال" : "غیرفعال"}
                </span>
                {account.sandbox && (
                  <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-dana text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    محیط تست
                  </span>
                )}
                {account.credential_keys.length > 0 && (
                  <span dir="ltr" className="text-xs text-gray-400">keys: {account.credential_keys.join(", ")}</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" className={SECONDARY}
                  onClick={() => { setAccForm(emptyAccount(account)); setError(""); }}>ویرایش</button>
                <button type="button" className={SECONDARY}
                  onClick={() => { setSvcForm(emptyService(account.id)); setError(""); }}>+ سرویس</button>
                <button type="button" className={DANGER}
                  onClick={() => {
                    if (!window.confirm(`حساب «${account.name}» حذف/غیرفعال شود؟`)) return;
                    deleteAccount.mutate(account.id, {
                      onSuccess: (r) => toast.success(r.message),
                      onError: (err) => toast.error(toApiError(err).message),
                    });
                  }}>حذف</button>
              </div>
            </div>

            {account.services.length === 0 ? (
              <p className="mt-2 text-xs font-dana text-gray-400">سرویسی ندارد — حداقل یک سرویس اضافه کنید.</p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[640px] text-start text-xs font-dana">
                  <thead className="text-gray-400">
                    <tr>
                      <th className="p-1.5 text-start">سرویس</th>
                      <th className="p-1.5 text-start">نوع</th>
                      <th className="p-1.5 text-start">پوشش</th>
                      <th className="p-1.5 text-start">سقف وزن</th>
                      <th className="p-1.5 text-start">پایه/کیلو</th>
                      <th className="p-1.5 text-start">وضعیت</th>
                      <th className="p-1.5 text-start">عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {account.services.map((service) => (
                      <tr key={service.id} className="border-t border-gray-100 dark:border-white/10">
                        <td className="p-1.5">
                          <span className="font-dana-medium text-zinc-700 dark:text-white">{service.name}</span>
                          <span dir="ltr" className="ms-1 font-mono text-gray-400">{service.code}</span>
                        </td>
                        <td className="p-1.5">{service.type_label ?? service.type ?? "—"}</td>
                        <td className="p-1.5">{service.coverage_label ?? service.coverage ?? "—"}</td>
                        <td className="p-1.5">{service.max_weight_kg != null ? `${service.max_weight_kg} kg` : "—"}</td>
                        <td className="p-1.5">{service.base_fee} / {service.price_per_kg}</td>
                        <td className="p-1.5">
                          <span className={service.is_active ? "text-green-600" : "text-gray-400"}>
                            {service.is_active ? "فعال" : "غیرفعال"}
                          </span>
                        </td>
                        <td className="p-1.5">
                          <div className="flex items-center gap-1.5">
                            <button type="button" className={SECONDARY}
                              onClick={() => { setSvcForm(emptyService(account.id, service)); setError(""); }}>
                              ویرایش
                            </button>
                            <button type="button" className={DANGER}
                              onClick={() => {
                                if (!window.confirm(`سرویس «${service.name}» حذف/غیرفعال شود؟`)) return;
                                deleteService.mutate(service.id, {
                                  onSuccess: (r) => toast.success(r.message),
                                  onError: (err) => toast.error(toApiError(err).message),
                                });
                              }}>حذف</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
