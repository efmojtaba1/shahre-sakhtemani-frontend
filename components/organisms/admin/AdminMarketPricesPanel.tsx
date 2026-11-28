"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState } from "react";
import { toast } from "react-toastify";
import { DataTable, type DataTableColumn } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminMarketPriceProductSearch } from "@/components/molecules/admin/AdminMarketPriceProductSearch";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatPriceInput } from "@/lib/design-tokens";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_FORM_LABEL_CLASS } from "@/lib/admin-form-label-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { toApiError } from "@/lib/api/client";
import {
  useAdminMarketPrices,
  useCreateMarketPrice,
  type AdminMarketPriceProductOption,
  type AdminMarketPriceRow,
} from "@/hooks/queries/use-admin-market-prices";

const UNIT_PREFIX = "تومان/";

const INPUT_CLASS =
  "h-11 w-full rounded-xl bg-field px-4 text-sm font-dana text-ink dark:text-white outline-none focus:outline-none";

const EMPTY_FORM = {
  low: "",
  high: "",
  avg: "",
  our_price: "",
  trend: "" as "" | "up" | "down" | "flat",
};

function parseAmount(value: string): number | undefined {
  return value.trim() === "" ? undefined : Number(value.replace(/[^\d]/g, ""));
}

function MarketPriceFormModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { locale } = useLocale();
  const create = useCreateMarketPrice();
  const [product, setProduct] = useState<AdminMarketPriceProductOption | null>(null);
  const [unit, setUnit] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [err, setErr] = useState("");

  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setProduct(null);
      setUnit("");
      setForm(EMPTY_FORM);
      setErr("");
    }
  }

  if (!open) return null;

  const avg = parseAmount(form.avg);
  const canSubmit = !!product && !!avg && !create.isPending;

  async function submit() {
    if (!product) {
      setErr("ابتدا محصول را انتخاب کنید");
      return;
    }
    if (!avg) {
      setErr("میانگین قیمت را وارد کنید");
      return;
    }
    setErr("");
    try {
      await create.mutateAsync({
        product: product.name,
        unit: unit ? `${UNIT_PREFIX}${unit}` : undefined,
        low: parseAmount(form.low),
        high: parseAmount(form.high),
        avg,
        our_price: parseAmount(form.our_price),
        trend: form.trend || undefined,
      });
      toast.success("قیمت امروز ثبت شد");
      onClose();
    } catch (e) {
      setErr(toApiError(e).message || "ثبت نشد — اطلاعات را بررسی کنید");
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true" aria-label="ثبت قیمت امروز">
      <button
        type="button"
        aria-label="بستن"
        disabled={create.isPending}
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />
      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-zinc-800">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <h3 className="font-dana-demibold text-sm text-zinc-700 dark:text-white">ثبت قیمت امروز</h3>
          <button type="button" onClick={onClose} disabled={create.isPending} className={ADMIN_SECONDARY_ACTION_CLASS}>
            <AdminBackIcon />
            <span>بستن</span>
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto px-4 py-4">
          <label className="flex flex-col gap-1.5">
            <span className={ADMIN_FORM_LABEL_CLASS}>کالا</span>
            <AdminMarketPriceProductSearch
              selected={product}
              onSelect={(next) => {
                setProduct(next);
                setUnit("");
              }}
              disabled={create.isPending}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className={ADMIN_FORM_LABEL_CLASS}>
              واحد ({UNIT_PREFIX}…) — از ویژگی‌های محصول
            </span>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              disabled={!product || product.unit_options.length === 0}
              className={`${INPUT_CLASS} disabled:opacity-60`}
            >
              <option value="">
                {!product
                  ? "ابتدا کالا را انتخاب کنید"
                  : product.unit_options.length === 0
                    ? "برای این محصول ویژگی ثبت نشده"
                    : "انتخاب واحد"}
              </option>
              {product?.unit_options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className={ADMIN_FORM_LABEL_CLASS}>پایین‌ترین (تومان)</span>
              <input dir="ltr" inputMode="numeric" value={form.low} onChange={(e) => setForm({ ...form, low: formatPriceInput(e.target.value, locale) })} className={`num ${INPUT_CLASS}`} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={ADMIN_FORM_LABEL_CLASS}>میانگین (تومان) *</span>
              <input dir="ltr" inputMode="numeric" value={form.avg} onChange={(e) => setForm({ ...form, avg: formatPriceInput(e.target.value, locale) })} className={`num ${INPUT_CLASS}`} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={ADMIN_FORM_LABEL_CLASS}>بالاترین (تومان)</span>
              <input dir="ltr" inputMode="numeric" value={form.high} onChange={(e) => setForm({ ...form, high: formatPriceInput(e.target.value, locale) })} className={`num ${INPUT_CLASS}`} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={ADMIN_FORM_LABEL_CLASS}>قیمت ما (خالی = میانگین)</span>
              <input dir="ltr" inputMode="numeric" value={form.our_price} onChange={(e) => setForm({ ...form, our_price: formatPriceInput(e.target.value, locale) })} className={`num ${INPUT_CLASS}`} />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className={ADMIN_FORM_LABEL_CLASS}>روند</span>
            <select value={form.trend} onChange={(e) => setForm({ ...form, trend: e.target.value as typeof form.trend })} className={INPUT_CLASS}>
              <option value="">خودکار (نسبت به قیمت قبلی)</option>
              <option value="up">▲ صعودی</option>
              <option value="down">▼ نزولی</option>
              <option value="flat">— ثابت</option>
            </select>
          </label>

          {err && <p className="text-sm font-dana text-red-500">{err}</p>}

          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} w-full justify-center`}
          >
            {create.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "ثبت قیمت امروز"}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * قیمت روز بازار — ثبت از طریق مودال و لیست قیمت‌های ثبت‌شده.
 */
export function AdminMarketPricesPanel() {
  const { formatMoney } = useCurrency();
  const { data: rows = [] } = useAdminMarketPrices();
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = rows
    .filter((r) =>
      !searchQuery.trim()
        ? true
        : String(r.product ?? "")
            .toLowerCase()
            .includes(searchQuery.trim().toLowerCase())
    )
    .map((row, index) => ({ ...row, id: row.id ?? index }));

  const columns: DataTableColumn<AdminMarketPriceRow & { id: number }>[] = [
    {
      key: "product",
      header: "کالا",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) => <span className="text-ink">{r.product ?? "—"}</span>,
    },
    {
      key: "unit",
      header: "واحد",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) => <span className="text-ink-muted">{r.unit ?? "—"}</span>,
    },
    {
      key: "low",
      header: "پایین‌ترین",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) => <span className="num">{r.low ? formatMoney(Number(r.low)) : "—"}</span>,
    },
    {
      key: "avg",
      header: "میانگین",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) => <span className="num font-bold">{r.avg ? formatMoney(Number(r.avg)) : "—"}</span>,
    },
    {
      key: "high",
      header: "بالاترین",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) => <span className="num">{r.high ? formatMoney(Number(r.high)) : "—"}</span>,
    },
    {
      key: "our_price",
      header: "قیمت ما",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) => (
        <span className="num text-ink dark:text-white">{r.our_price ? formatMoney(Number(r.our_price)) : "—"}</span>
      ),
    },
    {
      key: "trend",
      header: "روند",
      className: "whitespace-nowrap",
      render: (r: AdminMarketPriceRow) =>
        r.trend === "up" ? (
          <span className="text-danger">▲</span>
        ) : r.trend === "down" ? (
          <span className="text-success">▼</span>
        ) : (
          <span className="text-ink-faint">—</span>
        ),
    },
  ];

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">قیمت روز بازار</h2>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <Icon name="plus" className="h-4 w-4 shrink-0" />
          <span>ثبت قیمت امروز</span>
        </button>
      </div>

      <AdminPanelSearchBar value={searchQuery} onChange={setSearchQuery} placeholder="جستجوی کالا..." iconPosition="end" />

      <AdminListWithScrollbarRail snapOnMobile contentKey={`market-prices-${filtered.length}`}>
        <DataTable
          columns={columns}
          data={filtered}
          emptyMessage="قیمتی یافت نشد"
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName="min-w-0 lg:min-w-[32rem]"
        />
      </AdminListWithScrollbarRail>

      <MarketPriceFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
