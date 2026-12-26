"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  PanelCard,
  PanelSearchBar,
  PanelShell,
  PanelTable,
  type PanelColumn,
} from "@/components/panel/PanelKit";
import { toApiError } from "@/lib/api/client";
import {
  supplierApi,
  type SupplierManifest,
  type SupplierManifestDetail,
  type SupplierReadyShipment,
} from "@/lib/api/supplier";

/**
 * «تحویل به باربری» در پنل فروشنده.
 *
 * دو تب: «مرسوله‌های آماده» (انتخاب گروهی + ثبت نام باربری/بارنامه و ساخت سند)
 * و «سندهای تحویل» (سابقه + برگهٔ چاپی). هر فروشنده فقط مرسوله‌ها و سندهای
 * خودش را می‌بیند؛ همین محدوده در بک‌اند هم اعمال می‌شود.
 */

type Tab = "ready" | "manifests";
type ReadyRow = SupplierReadyShipment & { id: number };

const FIELD =
  "h-10 w-full rounded-xl border border-border-subtle bg-white px-3 text-sm text-ink outline-none transition-colors focus:border-brand dark:border-white/10 dark:bg-zinc-900";
const LABEL = "text-xs text-ink-secondary";
const PRIMARY =
  "h-10 cursor-pointer rounded-xl bg-brand px-4 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";
const SECONDARY =
  "h-10 cursor-pointer rounded-xl border border-border-subtle px-4 text-sm text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50";

const numberFormat = new Intl.NumberFormat("fa-IR");

const formatNumber = (value: number | undefined | null) => numberFormat.format(Number(value ?? 0));

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("fa-IR") : "—";

type HandoverFields = {
  carrier_name: string;
  tracking_number: string;
  driver_name: string;
  driver_phone: string;
  note: string;
};

const EMPTY_FIELDS: HandoverFields = {
  carrier_name: "",
  tracking_number: "",
  driver_name: "",
  driver_phone: "",
  note: "",
};

export default function SupplierManifestsPage() {
  const [tab, setTab] = useState<Tab>("ready");
  const [openManifestId, setOpenManifestId] = useState<number | null>(null);

  const tabs: { id: Tab; label: string }[] = [
    { id: "ready", label: "مرسوله‌های آماده" },
    { id: "manifests", label: "سندهای تحویل (مانیفست)" },
  ];

  return (
    <PanelShell title="تحویل به باربری">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-1.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition-colors sm:text-sm ${
                tab === item.id
                  ? "bg-brand text-white"
                  : "bg-surface-muted text-ink-secondary hover:bg-surface-lavender"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "ready" ? (
          <ReadySection
            onDone={(manifestId) => {
              setOpenManifestId(manifestId);
              setTab("manifests");
            }}
          />
        ) : (
          <ManifestsSection onOpen={setOpenManifestId} />
        )}
      </div>

      {openManifestId !== null && (
        <ManifestDetailModal id={openManifestId} onClose={() => setOpenManifestId(null)} />
      )}
    </PanelShell>
  );
}

/* ───────────────────────── تب ۱: مرسوله‌های آماده ───────────────────────── */

function ReadySection({ onDone }: { onDone: (manifestId: number) => void }) {
  const qc = useQueryClient();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Record<number, boolean>>({});
  const [fields, setFields] = useState<HandoverFields>(EMPTY_FIELDS);
  const [formError, setFormError] = useState("");
  const [skipped, setSkipped] = useState<{ shipment_id: number; reason: string }[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
      setSelected({});
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["supplier-manifest-ready", search, page],
    queryFn: () => supplierApi.manifests.ready({ search: search || undefined, page }),
  });

  const rows: ReadyRow[] = useMemo(
    () => (data?.data ?? []).map((row) => ({ ...row, id: row.shipment_id })),
    [data]
  );
  const lastPage = data?.meta?.last_page ?? 1;
  const total = data?.meta?.total ?? rows.length;

  const selectedRows = useMemo(
    () => rows.filter((row) => selected[row.shipment_id]),
    [rows, selected]
  );
  const selectedCount = selectedRows.length;
  const selectedWeight = selectedRows.reduce((sum, row) => sum + (row.weight_kg ?? 0), 0);
  const allOnPageSelected = rows.length > 0 && rows.every((row) => selected[row.shipment_id]);

  function toggle(shipmentId: number) {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[shipmentId]) delete next[shipmentId];
      else next[shipmentId] = true;
      return next;
    });
  }

  function toggleAll() {
    if (allOnPageSelected) {
      setSelected({});
      return;
    }
    const next: Record<number, boolean> = {};
    rows.forEach((row) => {
      next[row.shipment_id] = true;
    });
    setSelected(next);
  }

  function setField(key: keyof HandoverFields, value: string) {
    setFields((prev) => ({ ...prev, [key]: value }));
  }

  const handover = useMutation({
    mutationFn: supplierApi.manifests.handover,
    onSuccess: (result) => {
      toast.success(result.message);
      void qc.invalidateQueries({ queryKey: ["supplier-manifest-ready"] });
      void qc.invalidateQueries({ queryKey: ["supplier-manifests"] });

      if (result.skipped.length > 0) {
        setSkipped(result.skipped);
        toast.warning(`${result.skipped.length} مرسوله تحویل نشد — دلیلش پایین فرم آمده است.`);
        return;
      }

      setSkipped([]);
      setSelected({});
      setFields((prev) => ({ ...prev, tracking_number: "", note: "" }));
      onDone(result.data.id);
    },
    onError: (error) => setFormError(toApiError(error).message),
  });

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    setSkipped([]);

    if (selectedCount === 0) {
      setFormError("حداقل یک مرسوله را انتخاب کنید.");
      return;
    }
    if (!fields.carrier_name.trim()) {
      setFormError("نام شرکت حمل (باربری/پست) را وارد کنید.");
      return;
    }
    if (fields.driver_phone.trim() && !/^09\d{9}$/.test(fields.driver_phone.trim())) {
      setFormError("شماره همراه راننده باید ۱۱ رقم و با ۰۹ شروع شود.");
      return;
    }

    handover.mutate({
      shipment_ids: selectedRows.map((row) => row.shipment_id),
      carrier_name: fields.carrier_name.trim(),
      tracking_number: fields.tracking_number.trim() || null,
      driver_name: fields.driver_name.trim() || null,
      driver_phone: fields.driver_phone.trim() || null,
      note: fields.note.trim() || null,
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <PanelCard
        title="مرسوله‌های آمادهٔ تحویل"
        action={
          <span className="text-xs text-ink-secondary">
            {formatNumber(total)} مرسوله
            {selectedCount > 0 && ` — ${formatNumber(selectedCount)} انتخاب‌شده (${formatNumber(selectedWeight)} kg)`}
          </span>
        }
      >
        <div className="flex flex-col gap-3">
          <PanelSearchBar
            value={searchInput}
            onChange={setSearchInput}
            placeholder="جستجو: کد مرسوله، شماره سفارش، نام یا تلفن گیرنده"
          />

          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-11 animate-pulse rounded-xl bg-surface-lavender/50" />
              ))}
            </div>
          ) : isError ? (
            <div className="space-y-3">
              <p className="text-sm text-danger">خطا در دریافت مرسوله‌های آماده.</p>
              <button type="button" onClick={() => void refetch()} className={SECONDARY}>
                تلاش دوباره
              </button>
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              icon="📦"
              title="مرسوله‌ای آمادهٔ تحویل نیست"
              description="وقتی سفارشی آمادهٔ ارسال شود، اینجا برای انتخاب نمایش داده می‌شود"
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-gray-100 dark:border-white/10">
              <table className="w-full min-w-[40rem] border-collapse text-sm">
                <thead>
                  <tr className="bg-surface-muted text-xs text-ink-secondary dark:bg-zinc-900">
                    <th className="w-10 px-2 py-3">
                      <input
                        type="checkbox"
                        aria-label="انتخاب همهٔ مرسوله‌های این صفحه"
                        checked={allOnPageSelected}
                        onChange={toggleAll}
                        className="h-4 w-4 cursor-pointer accent-brand"
                      />
                    </th>
                    <th className="whitespace-nowrap px-3 py-3 text-right font-medium">کد مرسوله</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right font-medium">سفارش</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right font-medium">گیرنده</th>
                    <th className="whitespace-nowrap px-3 py-3 text-right font-medium">مقصد</th>
                    <th className="whitespace-nowrap px-3 py-3 text-center font-medium">وزن (kg)</th>
                    <th className="whitespace-nowrap px-3 py-3 text-center font-medium">کرایه</th>
                    <th className="whitespace-nowrap px-3 py-3 text-center font-medium">وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.shipment_id}
                      onClick={() => toggle(row.shipment_id)}
                      className="cursor-pointer border-t border-gray-100 transition-colors hover:bg-surface-muted/60 dark:border-white/10"
                    >
                      <td className="px-2 py-3">
                        <input
                          type="checkbox"
                          aria-label={`انتخاب مرسوله ${row.tracking_code ?? row.shipment_id}`}
                          checked={Boolean(selected[row.shipment_id])}
                          onChange={() => toggle(row.shipment_id)}
                          onClick={(e) => e.stopPropagation()}
                          className="h-4 w-4 cursor-pointer accent-brand"
                        />
                      </td>
                      <td className="num whitespace-nowrap px-3 py-3 text-xs" dir="ltr">
                        {row.tracking_code ?? `#${row.shipment_id}`}
                      </td>
                      <td className="num whitespace-nowrap px-3 py-3 text-xs">{row.order_number ?? "—"}</td>
                      <td className="px-3 py-3 text-xs">
                        <div className="flex flex-col gap-0.5">
                          <span>{row.receiver_name ?? "—"}</span>
                          {row.receiver_phone && (
                            <span className="num text-ink-muted" dir="ltr">
                              {row.receiver_phone}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs">{row.shipping_city ?? "—"}</td>
                      <td className="num whitespace-nowrap px-3 py-3 text-center text-xs">
                        {formatNumber(row.weight_kg)}
                      </td>
                      <td className="num whitespace-nowrap px-3 py-3 text-center text-xs">
                        {formatNumber(row.shipping_cost)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-center text-xs">
                        {row.status_label ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {lastPage > 1 && (
            <div className="flex items-center justify-center gap-2 text-xs">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setSelected({});
                  setPage((p) => Math.max(1, p - 1));
                }}
                className={SECONDARY}
              >
                قبلی
              </button>
              <span className="text-ink-secondary">
                صفحهٔ {formatNumber(page)} از {formatNumber(lastPage)}
              </span>
              <button
                type="button"
                disabled={page >= lastPage}
                onClick={() => {
                  setSelected({});
                  setPage((p) => p + 1);
                }}
                className={SECONDARY}
              >
                بعدی
              </button>
            </div>
          )}
        </div>
      </PanelCard>

      <PanelCard title="ثبت تحویل و ساخت سند">
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className={LABEL}>نام شرکت حمل (باربری/پست) *</span>
              <input
                value={fields.carrier_name}
                onChange={(e) => setField("carrier_name", e.target.value)}
                className={FIELD}
                placeholder="مثلاً باربری تهران"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className={LABEL}>شماره بارنامه / کد رهگیری</span>
              <input
                value={fields.tracking_number}
                onChange={(e) => setField("tracking_number", e.target.value)}
                className={FIELD}
                dir="ltr"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className={LABEL}>نام راننده</span>
              <input
                value={fields.driver_name}
                onChange={(e) => setField("driver_name", e.target.value)}
                className={FIELD}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className={LABEL}>همراه راننده</span>
              <input
                value={fields.driver_phone}
                onChange={(e) => setField("driver_phone", e.target.value)}
                className={FIELD}
                dir="ltr"
                inputMode="tel"
                placeholder="09xxxxxxxxx"
              />
            </label>
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className={LABEL}>یادداشت</span>
              <input
                value={fields.note}
                onChange={(e) => setField("note", e.target.value)}
                className={FIELD}
              />
            </label>
          </div>

          {formError && <p className="text-xs text-danger">{formError}</p>}
          {skipped.length > 0 && (
            <ul className="space-y-1 rounded-xl bg-warning/10 p-3 text-xs text-accent-dark">
              {skipped.map((item) => (
                <li key={item.shipment_id}>
                  مرسوله #{item.shipment_id}: {item.reason}
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-ink-secondary">
              {selectedCount > 0
                ? `${formatNumber(selectedCount)} مرسوله انتخاب شده — جمع وزن ${formatNumber(selectedWeight)} کیلوگرم`
                : "برای ساخت سند، مرسوله‌ها را از جدول بالا انتخاب کنید."}
            </span>
            <div className="flex items-center gap-2">
              {selectedCount > 0 && (
                <button type="button" onClick={() => setSelected({})} className={SECONDARY}>
                  پاک کردن انتخاب
                </button>
              )}
              <button type="submit" disabled={handover.isPending} className={PRIMARY}>
                {handover.isPending ? "در حال ثبت..." : "ثبت تحویل و ساخت سند"}
              </button>
            </div>
          </div>
        </form>
      </PanelCard>
    </div>
  );
}

/* ───────────────────────── تب ۲: سندهای تحویل ───────────────────────── */

function ManifestsSection({ onOpen }: { onOpen: (id: number) => void }) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["supplier-manifests", search, page],
    queryFn: () => supplierApi.manifests.list({ search: search || undefined, page }),
  });

  const rows = data?.data ?? [];
  const lastPage = data?.meta?.last_page ?? 1;

  const columns: PanelColumn<SupplierManifest>[] = [
    {
      key: "number",
      header: "شماره سند",
      render: (m) => <span className="num text-xs font-medium">{m.number}</span>,
    },
    { key: "carrier", header: "شرکت حمل", render: (m) => <span className="text-xs">{m.carrier_name}</span> },
    {
      key: "count",
      header: "مرسوله",
      render: (m) => <span className="num text-xs">{formatNumber(m.shipment_count)}</span>,
    },
    {
      key: "weight",
      header: "وزن (kg)",
      render: (m) => <span className="num text-xs">{formatNumber(m.total_weight_kg)}</span>,
    },
    {
      key: "cost",
      header: "کرایه",
      render: (m) => <span className="num text-xs">{formatNumber(m.total_cost)}</span>,
    },
    { key: "date", header: "تاریخ", render: (m) => <span className="text-xs">{formatDate(m.handed_over_at ?? m.created_at)}</span> },
    {
      key: "actions",
      header: "عملیات",
      render: (m) => (
        <button
          type="button"
          onClick={() => onOpen(m.id)}
          className="cursor-pointer rounded-lg bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand hover:bg-brand/20"
        >
          مشاهده
        </button>
      ),
    },
  ];

  return (
    <PanelCard title="سندهای تحویل">
      <div className="flex flex-col gap-3">
        <PanelSearchBar value={searchInput} onChange={setSearchInput} placeholder="جستجوی شماره سند یا باربری..." />

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-11 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت سندها" description="اتصال به سرور برقرار نشد" />
        ) : rows.length === 0 ? (
          <EmptyState
            icon="🧾"
            title="سندی ثبت نشده"
            description="بعد از تحویل بار به باربری، سند اینجا نمایش داده می‌شود"
          />
        ) : (
          <PanelTable columns={columns} data={rows} emptyMessage="سندی یافت نشد" />
        )}

        {lastPage > 1 && (
          <div className="flex items-center justify-center gap-2 text-xs">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={SECONDARY}
            >
              قبلی
            </button>
            <span className="text-ink-secondary">
              صفحهٔ {formatNumber(page)} از {formatNumber(lastPage)}
            </span>
            <button
              type="button"
              disabled={page >= lastPage}
              onClick={() => setPage((p) => p + 1)}
              className={SECONDARY}
            >
              بعدی
            </button>
          </div>
        )}
      </div>
    </PanelCard>
  );
}

/* ───────────────────────── مودال جزئیات + چاپ ───────────────────────── */

function ManifestDetailModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["supplier-manifest", id],
    queryFn: () => supplierApi.manifests.detail(id),
  });

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-zinc-800"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="جزئیات سند تحویل"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">
            سند تحویل {data ? <span className="num">{data.number}</span> : null}
          </h2>
          <div className="flex items-center gap-2">
            {data && (
              <button type="button" onClick={() => printManifest(data)} className={PRIMARY}>
                چاپ
              </button>
            )}
            <button type="button" onClick={onClose} className={SECONDARY}>
              بازگشت
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError || !data ? (
          <EmptyState icon="⚠️" title="سند دریافت نشد" description="دوباره تلاش کنید" />
        ) : (
          <div className="flex flex-col gap-4">
            <div className="grid gap-2 text-xs sm:grid-cols-2">
              <p>
                <span className="text-ink-secondary">شرکت حمل: </span>
                {data.carrier_name}
              </p>
              <p>
                <span className="text-ink-secondary">شماره بارنامه: </span>
                <span className="num">{data.tracking_number ?? "—"}</span>
              </p>
              <p>
                <span className="text-ink-secondary">راننده: </span>
                {data.driver_name ?? "—"}
                {data.driver_phone ? ` (${data.driver_phone})` : ""}
              </p>
              <p>
                <span className="text-ink-secondary">تاریخ: </span>
                {formatDate(data.handed_over_at ?? data.created_at)}
              </p>
              <p>
                <span className="text-ink-secondary">تعداد مرسوله: </span>
                {formatNumber(data.shipment_count)}
              </p>
              <p>
                <span className="text-ink-secondary">جمع وزن: </span>
                {formatNumber(data.total_weight_kg)} کیلوگرم
              </p>
              <p>
                <span className="text-ink-secondary">جمع کرایه: </span>
                {formatNumber(data.total_cost)} تومان
              </p>
              {data.note && (
                <p className="sm:col-span-2">
                  <span className="text-ink-secondary">یادداشت: </span>
                  {data.note}
                </p>
              )}
            </div>

            <div className="overflow-x-auto rounded-2xl border border-gray-100 dark:border-white/10">
              <table className="w-full min-w-[36rem] border-collapse text-sm">
                <thead>
                  <tr className="bg-surface-muted text-xs text-ink-secondary dark:bg-zinc-900">
                    <th className="px-3 py-2.5 text-right font-medium">کد مرسوله</th>
                    <th className="px-3 py-2.5 text-right font-medium">سفارش</th>
                    <th className="px-3 py-2.5 text-right font-medium">گیرنده</th>
                    <th className="px-3 py-2.5 text-right font-medium">مقصد</th>
                    <th className="px-3 py-2.5 text-center font-medium">وزن</th>
                    <th className="px-3 py-2.5 text-center font-medium">کرایه</th>
                  </tr>
                </thead>
                <tbody>
                  {data.shipments.map((s) => (
                    <tr key={s.shipment_id} className="border-t border-gray-100 dark:border-white/10">
                      <td className="num whitespace-nowrap px-3 py-2.5 text-xs" dir="ltr">
                        {s.tracking_code ?? `#${s.shipment_id}`}
                      </td>
                      <td className="num whitespace-nowrap px-3 py-2.5 text-xs">{s.order_number ?? "—"}</td>
                      <td className="px-3 py-2.5 text-xs">{s.receiver_name ?? "—"}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs">{s.shipping_city ?? "—"}</td>
                      <td className="num px-3 py-2.5 text-center text-xs">{formatNumber(s.weight_kg)}</td>
                      <td className="num px-3 py-2.5 text-center text-xs">{formatNumber(s.cost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** برگهٔ چاپ سند در پنجرهٔ جدا — مستقل از استایل پنل. */
function printManifest(manifest: SupplierManifestDetail) {
  const win = window.open("", "_blank", "width=820,height=900");
  if (!win) return;

  const escape = (value: unknown) =>
    String(value ?? "—").replace(/[&<>"]/g, (char) => {
      const map: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
      return map[char];
    });

  const rows = manifest.shipments
    .map(
      (s, index) => `<tr>
        <td>${index + 1}</td>
        <td>${escape(s.tracking_code ?? `#${s.shipment_id}`)}</td>
        <td>${escape(s.order_number)}</td>
        <td>${escape(s.receiver_name)}</td>
        <td>${escape(s.shipping_city)}</td>
        <td>${formatNumber(s.weight_kg)}</td>
        <td>${formatNumber(s.cost)}</td>
      </tr>`
    )
    .join("");

  win.document.write(`<!doctype html>
<html dir="rtl" lang="fa">
<head>
  <meta charset="utf-8" />
  <title>${escape(manifest.number)}</title>
  <style>
    body { font-family: Tahoma, Arial, sans-serif; padding: 24px; color: #222; }
    h1 { font-size: 18px; margin: 0 0 12px; }
    .meta { display: flex; flex-wrap: wrap; gap: 8px 24px; font-size: 12px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #bbb; padding: 6px; text-align: center; }
    th { background: #f2f2f2; }
  </style>
</head>
<body>
  <h1>سند تحویل بار به باربری — ${escape(manifest.number)}</h1>
  <div class="meta">
    <span>شرکت حمل: ${escape(manifest.carrier_name)}</span>
    <span>شماره بارنامه: ${escape(manifest.tracking_number)}</span>
    <span>راننده: ${escape(manifest.driver_name)} ${escape(manifest.driver_phone)}</span>
    <span>تاریخ: ${escape(new Date(manifest.handed_over_at ?? manifest.created_at ?? Date.now()).toLocaleDateString("fa-IR"))}</span>
    <span>تعداد مرسوله: ${formatNumber(manifest.shipment_count)}</span>
    <span>جمع وزن: ${formatNumber(manifest.total_weight_kg)} کیلوگرم</span>
    <span>جمع کرایه: ${formatNumber(manifest.total_cost)} تومان</span>
  </div>
  <table>
    <thead>
      <tr><th>#</th><th>کد مرسوله</th><th>سفارش</th><th>گیرنده</th><th>مقصد</th><th>وزن (kg)</th><th>کرایه</th></tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`);

  win.document.close();
  win.focus();
  win.print();
}
