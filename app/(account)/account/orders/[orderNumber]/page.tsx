"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { userApi } from "@/lib/api/orders";
import { formatPrice } from "@/lib/design-tokens";
import Link from "next/link";
import { AccountShell } from "@/features/account/AccountShell";
import { TrackingMap } from "@/features/account/TrackingMap";
import { StatusBadge, PanelTable, type PanelColumn } from "@/components/panel/PanelKit";
import { cn } from "@/lib/utils";

/**
 * Order detail per Figma «order-detail» + «print-order»:
 * status timeline → items table → totals → invoice/print actions.
 */
interface OrderDetail {
  id: number;
  order_number?: string;
  status: string;
  created_at?: string;
  total?: number | string;
  items?: {
    id: number;
    title?: string;
    product?: { title: string };
    qty: number;
    unit_price?: number | string;
    total_price?: number | string;
  }[];
  [key: string]: unknown;
}

const TIMELINE = ["ثبت شده", "پرداخت شده", "در حال پردازش", "ارسال شده", "تحویل شده"];

export default function OrderDetailPage() {
  const params = useParams<{ orderNumber: string }>();
  const router = useRouter();

  const { data, isLoading } = useQuery({
    queryKey: ["order", params.orderNumber],
    queryFn: () => userApi.order(params.orderNumber),
    retry: false,
  });

  const order = (data?.data ?? data) as OrderDetail | undefined;
  const statusIndex = order
    ? Math.max(0, TIMELINE.indexOf(order.status ?? "ثبت شده"))
    : 0;

  const columns: PanelColumn<NonNullable<OrderDetail["items"]>[number]>[] = [
    { key: "actions", header: "جمع (تومان)", render: (it) => (
      <span className="num font-bold">
        {formatPrice(Number(it.total_price ?? (Number(it.qty) * Number(it.unit_price ?? 0))))}
      </span>
    )},
    { key: "unit", header: "فی (تومان)", render: (it) => <span className="num">{formatPrice(Number(it.unit_price ?? 0))}</span> },
    { key: "qty", header: "تعداد", render: (it) => <span className="num">{it.qty}</span> },
    { key: "title", header: "نام کالا", render: (it) => it.product?.title ?? it.title ?? "—" },
  ];

  if (isLoading) {
    return (
      <AccountShell>
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-ink-muted shadow-sm">
          در حال بارگذاری سفارش...
        </div>
        <Link href="/track" className="mt-4 block rounded-2xl bg-white p-4 text-center text-sm font-bold text-brand shadow-sm hover:underline">
      🚚 ارسال و پیگیری سفارش — راهنمای کامل
    </Link>
  </AccountShell>
    );
  }

  return (
    <AccountShell>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-ink-secondary">
          سفارش <span className="num text-brand">#{order?.order_number ?? order?.id}</span>
        </h1>
        <button onClick={() => router.push("/account/orders")} className="text-sm font-bold text-brand">
          → بازگشت
        </button>
      </div>

      {/* status timeline */}
      <div className="mb-4 rounded-2xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
        <div className="flex flex-wrap items-center gap-1" dir="rtl">
          {TIMELINE.map((s, i) => (
            <div key={s} className="flex items-center">
              <div className="flex flex-col items-center gap-1.5">
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full text-xs font-bold",
                    i <= statusIndex ? "bg-success text-white" : "bg-surface-muted text-ink-faint",
                  )}
                >
                  {i <= statusIndex ? "✓" : i + 1}
                </span>
                <span
                  className={cn(
                    "whitespace-nowrap text-[10px]",
                    i <= statusIndex ? "font-bold text-success" : "text-ink-faint",
                  )}
                >
                  {s}
                </span>
              </div>
              {i < TIMELINE.length - 1 && (
                <span className={cn("mx-1 mb-5 h-0.5 w-8 md:w-14", i < statusIndex ? "bg-success" : "bg-surface-muted")} />
              )}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-border-subtle/60 pt-3 text-sm">
          <StatusBadge status={order?.status ?? "ثبت شده"} tone="info" />
          {order?.created_at && (
            <span className="num text-ink-secondary">تاریخ ثبت: {order.created_at}</span>
          )}
        </div>
      </div>

      {/* live tracking map (UX doc: ردیابی آنلاین روی نقشه) */}
      <div className="mb-4">
        <TrackingMap label="موقعیت فعلی مرسوله" />
      </div>

      {/* items */}
      <PanelTable columns={columns} data={order?.items ?? []} emptyMessage="قلمی ثبت نشده" />

      {/* actions */}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          onClick={() => window.print()}
          className="h-11 rounded-xl border border-border-subtle bg-white px-5 text-sm font-bold text-ink-secondary hover:bg-surface-muted"
        >
          🖨 چاپ سفارش
        </button>
        <a
          href={`/api/invoices/${order?.id}/pdf`}
          target="_blank"
          rel="noreferrer"
          className="flex h-11 items-center rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark"
        >
          📄 دریافت فاکتور PDF
        </a>
      </div>
      <Link href="/track" className="mt-4 block rounded-2xl bg-white p-4 text-center text-sm font-bold text-brand shadow-sm hover:underline">
      🚚 ارسال و پیگیری سفارش — راهنمای کامل
    </Link>
  </AccountShell>
  );
}
