"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { userApi, type ShippingRequest } from "@/lib/api/orders";
import { toApiError } from "@/lib/api/client";
import { formatPrice } from "@/lib/design-tokens";
import Link from "next/link";
import { useState } from "react";
import { userExtrasApi } from "@/lib/api/user-extras";
import { AccountShell } from "@/features/account/AccountShell";
import { TrackingMap, type TrackingEvent } from "@/features/account/TrackingMap";
import { StatusBadge, PanelTable, type PanelColumn } from "@/components/panel/PanelKit";
import { QrImage } from "@/components/atoms/QrImage";
import { cn } from "@/lib/utils";

/**
 * Order detail per Figma «order-detail» + «print-order»:
 * status timeline → items table → totals → invoice/print actions.
 * شکل داده مطابق OrderResource بک‌اند: shipments[].items و tracking_events.
 */
interface OrderShipmentItem {
  id?: number;
  status?: string;
  product_id?: number;
  product_name?: string;
  quantity?: number;
  unit_price?: string | number;
  total_price?: string | number;
  image?: string | null;
}

interface OrderShipment {
  id: number;
  supplier_name?: string;
  status?: string;
  status_label?: string;
  logistics?: {
    tracking_code?: string | null;
    tracking_number?: string | null;
    tracking_url?: string | null;
    driver_name?: string | null;
    driver_phone?: string | null;
    shipped_at?: string | null;
    delivered_at?: string | null;
  };
  tracking_events?: TrackingEvent[];
  items?: OrderShipmentItem[];
}

interface ReturnRequest {
  id: number;
  refund_number?: string;
  kind?: string;
  status: string;
  amount?: number;
  reason?: string | null;
  admin_note?: string | null;
  created_at?: string | null;
  items?: { order_item_id: number; product_name?: string | null; quantity: number }[];
}

interface OrderDetail {
  id: number;
  order_number?: string;
  status?: string;
  status_label?: string;
  can_cancel?: boolean;
  created_at?: string;
  barcode?: string | null;
  shipments?: OrderShipment[];
  return_requests?: ReturnRequest[];
  [key: string]: unknown;
}

/** مراحل تایم‌لاین بر اساس OrderStatus انگلیسی بک‌اند */
const TIMELINE = ["ثبت شده", "در حال پردازش", "ارسال شده", "تحویل شده"];

const STATUS_STEP: Record<string, number> = {
  pending: 0,
  on_hold: 0,
  processing: 1,
  shipped: 2,
  delivered: 3,
  completed: 3,
};

/** وضعیت‌های پایانی غیرعادی که تایم‌لاین را بی‌معنا می‌کنند */
const ABNORMAL_STATUSES = new Set(["canceled", "refunded", "failed"]);

export default function OrderDetailPage() {
  const params = useParams<{ orderNumber: string }>();
  const router = useRouter();

  const { data, isLoading } = useQuery({
    queryKey: ["order", params.orderNumber],
    queryFn: () => userApi.order(params.orderNumber),
    retry: false,
  });

  const order = (data?.data ?? data) as OrderDetail | undefined;

  // درخواست‌های استعلام کرایهٔ باربری همین سفارش (فاز ۴) — سرور فیلتر می‌کند
  // تا با هر بازدید، کل تاریخچهٔ استعلام‌های کاربر دانلود نشود.
  const { data: shippingRequests = [] } = useQuery({
    queryKey: ["shipping-requests", order?.order_number],
    queryFn: () => userApi.shippingRequests({ order_number: order!.order_number }),
    enabled: Boolean(order?.order_number),
    retry: false,
  });
  const orderShippingRequests = shippingRequests.filter(
    (r) =>
      (order?.id !== undefined && r.order_id === order.id) ||
      (order?.order_number !== undefined && r.order_number === order.order_number),
  );
  const status = order?.status ?? "";
  const isAbnormal = ABNORMAL_STATUSES.has(status);
  const statusIndex = isAbnormal ? -1 : Math.max(0, STATUS_STEP[status] ?? 0);

  const qc = useQueryClient();
  const [canceling, setCanceling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  /** لغو سفارش تا قبل از ارسال — سرور وضعیت را دوباره بررسی می‌کند */
  const cancelOrder = async () => {
    if (!window.confirm("سفارش لغو شود؟ این کار قابل بازگشت نیست.")) return;
    setCancelError("");
    setCanceling(true);
    try {
      await userApi.cancelOrder(params.orderNumber);
      await qc.invalidateQueries({ queryKey: ["order", params.orderNumber] });
    } catch (e) {
      setCancelError((e as Error).message);
    } finally {
      setCanceling(false);
    }
  };

  const shipments = order?.shipments ?? [];
  const returnRequests = order?.return_requests ?? [];
  const items = shipments
    .flatMap((s) => s.items ?? [])
    .map((it, index) => ({ ...it, id: index }));
  const trackingEvents = shipments.flatMap((s) => s.tracking_events ?? []);
  const logisticsWithTracking = shipments
    .map((s) => s.logistics)
    .find((l) => l?.tracking_number || l?.tracking_url);

  const columns: PanelColumn<OrderShipmentItem>[] = [
    {
      key: "total",
      header: "جمع (تومان)",
      render: (it) => (
        <span className="num font-bold">
          {formatPrice(Number(it.total_price ?? (Number(it.quantity ?? 0) * Number(it.unit_price ?? 0))))}
        </span>
      ),
    },
    {
      key: "unit",
      header: "فی (تومان)",
      render: (it) => <span className="num">{formatPrice(Number(it.unit_price ?? 0))}</span>,
    },
    { key: "qty", header: "تعداد", render: (it) => <span className="num">{it.quantity ?? 0}</span> },
    { key: "title", header: "نام کالا", render: (it) => it.product_name ?? "—" },
  ];

  const reviewableItem = items.find((it) => typeof it.product_id === "number");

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

      {order?.barcode ? (
        <div className="mb-4 flex items-center gap-4 rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
          <QrImage
            value={order.barcode}
            size={72}
            className="shrink-0 rounded-lg border border-gray-100 bg-white p-1.5"
          />
          <div className="flex flex-col gap-1">
            <span className="text-xs text-ink-faint">بارکد سفارش (قابل اسکن)</span>
            <span dir="ltr" className="num font-mono text-sm font-bold text-ink-secondary">
              {order.barcode}
            </span>
          </div>
        </div>
      ) : null}

      {/* status timeline */}
      <div className="mb-4 rounded-2xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
        {isAbnormal ? (
          <p className="text-sm font-bold text-danger">
            این سفارش در وضعیت «{order?.status_label ?? status}» است.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-1" dir="rtl">
            {TIMELINE.map((s, i) => (
              <div key={s} className="flex items-center">
                <div className="flex flex-col items-center gap-1.5">
                  <span
                    className={cn(
                      "badge-center flex size-8 items-center justify-center rounded-full text-xs font-bold",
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
        )}
        <div className="mt-3 flex items-center justify-between border-t border-border-subtle/60 pt-3 text-sm">
          <StatusBadge status={order?.status_label ?? order?.status ?? "ثبت شده"} tone={isAbnormal ? "danger" : "info"} />
          {order?.created_at && (
            <span className="num text-ink-secondary">تاریخ ثبت: {order.created_at}</span>
          )}
        </div>
      </div>

      {/* کرایهٔ باربری مرسوله‌های استعلامی: اعلام کرایه، پذیرش و لینک پرداخت */}
      <ShippingRequestsBox requests={orderShippingRequests} />

      {/* live tracking map / تایم‌لاین رهگیری مرسوله */}
      <div className="mb-4">
        <TrackingMap
          label="موقعیت فعلی مرسوله"
          trackingNumber={logisticsWithTracking?.tracking_number ?? logisticsWithTracking?.tracking_code}
          trackingUrl={logisticsWithTracking?.tracking_url}
          events={trackingEvents}
        />
      </div>

      {/* items */}
      <PanelTable columns={columns} data={items} emptyMessage="قلمی ثبت نشده" />

      {/* درخواست مرجوعی برای هر مرسولهٔ تحویل‌شده */}
      {order?.order_number &&
        shipments
          .filter((s) => s.status === "delivered")
          .map((s) => (
            <ReturnRequestBox
              key={s.id}
              orderNumber={order!.order_number as string}
              shipment={s}
            />
          ))}

      {/* وضعیت درخواست‌های مرجوعی ثبت‌شده */}
      {returnRequests.length > 0 && <ReturnRequestsList requests={returnRequests} />}

      {/* ثبت دیدگاه — فقط سفارش تحویل/تکمیل‌شده (doc 432) */}
      {(status === "delivered" || status === "completed") && reviewableItem && order ? (
        <ReviewBox orderId={order.id} productId={Number(reviewableItem.product_id)} />
      ) : null}

      {/* actions */}
      {cancelError && <p className="mt-3 text-sm font-bold text-danger">{cancelError}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        {order?.can_cancel && (
          <button
            onClick={cancelOrder}
            disabled={canceling}
            className="h-11 rounded-xl border border-danger/40 bg-white px-5 text-sm font-bold text-danger hover:bg-danger/5 disabled:opacity-60"
          >
            {canceling ? "..." : "لغو سفارش"}
          </button>
        )}
        <button
          onClick={() => window.print()}
          className="h-11 rounded-xl border border-border-subtle bg-white px-5 text-sm font-bold text-ink-secondary hover:bg-surface-muted"
        >
          🖨 چاپ سفارش
        </button>
        <a
          href={`/backend/user/orders/${params.orderNumber}/receipt`}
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

/** رنگ متن وضعیت درخواست استعلام کرایه */
const SHIPPING_REQUEST_STATUS_CLASS: Record<ShippingRequest["status"], string> = {
  pending: "text-amber-700",
  quoted: "text-blue-700",
  accepted: "text-blue-700",
  paid: "text-success",
  expired: "text-danger",
  canceled: "text-ink-muted",
};

const shortJalaliDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("fa-IR");
};

/**
 * درخواست‌های استعلام کرایهٔ باربری سفارش.
 *
 * مرسولهٔ سنگین/حجیم بدون نرخ ثابت با کرایهٔ صفر ثبت می‌شود؛ فروشنده/ادمین
 * کرایه را اعلام می‌کند، مشتری می‌پذیرد و از لینک پرداخت (واریز مستقیم به کیف
 * پول فروشنده) تسویه می‌کند. تا پرداخت کرایه، مرسوله ارسال نمی‌شود.
 */
function ShippingRequestsBox({ requests }: { requests: ShippingRequest[] }) {
  const qc = useQueryClient();
  const [acceptingId, setAcceptingId] = useState<number | null>(null);
  const [reopeningId, setReopeningId] = useState<number | null>(null);
  const [error, setError] = useState("");

  if (requests.length === 0) return null;

  /** درخواست مجدد استعلام منقضی‌شده — فروشنده دوباره کرایه را اعلام می‌کند */
  const reopen = async (request: ShippingRequest) => {
    setError("");
    setReopeningId(request.id);
    try {
      await userApi.reopenShippingRequest(request.id);
      await qc.invalidateQueries({ queryKey: ["shipping-requests"] });
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setReopeningId(null);
    }
  };

  const acceptAndPay = async (request: ShippingRequest) => {
    const payUrl = request.pay_link?.url;
    setError("");

    if (request.status === "accepted") {
      if (payUrl) window.location.assign(payUrl);
      return;
    }

    setAcceptingId(request.id);
    try {
      const res = await userApi.acceptShippingRequest(request.id);
      await qc.invalidateQueries({ queryKey: ["shipping-requests"] });
      const url = res.data.pay_link?.url ?? payUrl;
      if (url) window.location.assign(url);
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setAcceptingId(null);
    }
  };

  return (
    <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
      <h2 className="text-sm font-bold text-ink">کرایهٔ باربری مرسوله‌های سنگین</h2>
      <p className="mt-1 text-xs leading-6 text-ink-secondary">
        برای مرسوله‌های سنگین یا حجیم بدون نرخ ثابت، کرایه پس از بررسی فروشنده اعلام
        می‌شود و جداگانه از طریق لینک پرداخت تسویه می‌گردد. تا پرداخت کرایه، مرسوله
        ارسال نمی‌شود.
      </p>

      {error && <p className="mt-2 text-xs font-bold text-danger">{error}</p>}

      <ul className="mt-3 space-y-2">
        {requests.map((r) => {
          const payable = r.is_payable && Boolean(r.pay_link?.url);
          const amount = r.quoted_cost ?? r.pay_link?.amount ?? 0;
          const statusClass =
            SHIPPING_REQUEST_STATUS_CLASS[r.status] ?? "text-ink-secondary";

          return (
            <li key={r.id} className="rounded-xl bg-white p-3 text-xs shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-ink">
                  {r.supplier_name ? `فروشنده: ${r.supplier_name}` : "مرسولهٔ باربری"}
                  {r.shipping_class_label ? ` — ${r.shipping_class_label}` : ""}
                </span>
                <span className={`font-bold ${statusClass}`}>{r.status_label}</span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-secondary">
                {r.billable_weight !== null && (
                  <span>
                    وزن قابل پرداخت:{" "}
                    <span className="num font-bold">{r.billable_weight}</span> کیلوگرم
                  </span>
                )}
                {r.quoted_cost !== null && (
                  <span>
                    کرایهٔ اعلام‌شده:{" "}
                    <span className="num font-bold">{formatPrice(r.quoted_cost)}</span> تومان
                  </span>
                )}
                {r.shipping_company && <span>باربری: {r.shipping_company}</span>}
                {r.expires_at && r.status !== "paid" && r.status !== "canceled" && (
                  <span>مهلت: {shortJalaliDate(r.expires_at)}</span>
                )}
              </div>

              {r.note && (
                <p className="mt-1.5 text-ink-muted">توضیح فروشنده: {r.note}</p>
              )}

              {r.status === "pending" && (
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 leading-5 text-amber-800">
                  در انتظار اعلام کرایه توسط فروشنده — پس از اعلام، مبلغ کرایه و لینک
                  پرداخت در همین بخش نمایش داده می‌شود.
                </p>
              )}

              {r.status === "paid" && (
                <p className="mt-2 rounded-lg bg-success/10 px-3 py-2 text-success">
                  ✓ کرایه پرداخت شد
                  {r.paid_at ? ` — ${shortJalaliDate(r.paid_at)}` : ""}
                </p>
              )}

              {r.is_past_due && r.status !== "paid" && r.status !== "canceled" && r.status !== "expired" && (
                <p className="mt-2 rounded-lg bg-danger/10 px-3 py-2 text-danger">
                  مهلت این استعلام به پایان رسیده است؛ لطفاً با پشتیبانی تماس بگیرید.
                </p>
              )}

              {r.status === "expired" && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void reopen(r)}
                    disabled={reopeningId === r.id}
                    className="h-9 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
                  >
                    {reopeningId === r.id ? "..." : "درخواست مجدد استعلام"}
                  </button>
                  <span className="text-ink-muted">
                    مهلت استعلام تمام شده؛ با درخواست مجدد، فروشنده کرایه را دوباره اعلام می‌کند.
                  </span>
                </div>
              )}

              {payable && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void acceptAndPay(r)}
                    disabled={acceptingId === r.id}
                    className="h-9 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
                  >
                    {acceptingId === r.id
                      ? "..."
                      : r.status === "accepted"
                        ? `پرداخت کرایه (${formatPrice(amount)} تومان)`
                        : `تأیید کرایه و پرداخت (${formatPrice(amount)} تومان)`}
                  </button>
                  {r.status === "quoted" && (
                    <span className="text-ink-muted">
                      با تأیید، به صفحهٔ پرداخت منتقل می‌شوید.
                    </span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** برچسب وضعیت درخواست مرجوعی (هم‌نام با RefundService بک‌اند) */
const RETURN_STATUS: Record<string, { label: string; className: string }> = {
  requested: { label: "در انتظار بررسی", className: "text-warning" },
  processed: { label: "تایید و استرداد شد", className: "text-success" },
  rejected: { label: "رد شد", className: "text-danger" },
};

/**
 * درخواست مرجوعی اقلام یک مرسولهٔ تحویل‌شده.
 * تا تایید پشتیبانی هیچ اثر مالی ندارد؛ ادمین آن را در پنل تایید یا رد می‌کند.
 */
function ReturnRequestBox({
  orderNumber,
  shipment,
}: {
  orderNumber: string;
  shipment: OrderShipment;
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [kind, setKind] = useState<"refund" | "exchange">("refund");
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  const items = (shipment.items ?? []).filter(
    (it): it is OrderShipmentItem & { id: number } => typeof it.id === "number"
  );

  const submit = async () => {
    const payload = Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({ order_item_id: Number(id), quantity: qty }));
    if (payload.length === 0) {
      setError("حداقل یک قلم با تعداد مثبت انتخاب کنید.");
      return;
    }

    setState("sending");
    setError("");
    try {
      await userApi.requestReturn(orderNumber, {
        shipment_id: shipment.id,
        kind,
        reason: reason || undefined,
        items: payload,
      });
      setState("done");
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["order", orderNumber] });
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "ثبت درخواست مرجوعی انجام نشد.");
    }
  };

  return (
    <div className="my-4 rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-ink">
          مرجوعی مرسوله {shipment.supplier_name ?? ""}
        </h3>
        <button
          onClick={() => setOpen((v) => !v)}
          className="h-9 rounded-xl border border-border-subtle px-4 text-xs font-bold text-ink-secondary hover:bg-surface-muted"
        >
          {open ? "بستن" : "درخواست مرجوعی"}
        </button>
      </div>

      {state === "done" && (
        <p className="mt-3 rounded-xl bg-success/10 px-4 py-3 text-sm text-success">
          ✓ درخواست شما ثبت شد و پس از بررسی پشتیبانی نتیجه اعلام می‌شود.
        </p>
      )}

      {open && (
        <div className="mt-3 flex flex-col gap-2">
          <div className="flex gap-2">
            {(
              [
                ["refund", "استرداد وجه"],
                ["exchange", "تعویض کالا"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setKind(value)}
                className={
                  kind === value
                    ? "h-9 rounded-xl bg-brand px-4 text-xs font-bold text-white"
                    : "h-9 rounded-xl border border-border-subtle px-4 text-xs font-bold text-ink-secondary hover:bg-surface-muted"
                }
              >
                {label}
              </button>
            ))}
          </div>
          {items.length === 0 && <p className="text-xs text-ink-faint">قلمی برای مرجوعی یافت نشد.</p>}
          {items.map((it) => (
            <label
              key={it.id}
              className="flex items-center justify-between gap-2 rounded-xl bg-field px-3 py-2 text-xs"
            >
              <span className="text-ink-secondary">
                {it.product_name} <span className="text-ink-faint">(خرید: {it.quantity})</span>
              </span>
              <input
                type="number"
                min={0}
                max={it.quantity}
                value={quantities[it.id] ?? 0}
                onChange={(e) =>
                  setQuantities((prev) => ({
                    ...prev,
                    [it.id]: Math.min(Number(e.target.value) || 0, it.quantity ?? 0),
                  }))
                }
                className="w-20 rounded-lg border border-border-subtle bg-white px-2 py-1 text-center"
              />
            </label>
          ))}
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="علت مرجوعی (اختیاری)"
            className="h-10 rounded-xl bg-field px-3 text-sm outline-none"
          />
          {error && <p className="text-xs text-danger">{error}</p>}
          <button
            onClick={submit}
            disabled={state === "sending" || items.length === 0}
            className="h-10 self-start rounded-xl bg-brand px-5 text-sm font-bold text-white disabled:opacity-60"
          >
            {state === "sending" ? "..." : "ثبت درخواست"}
          </button>
        </div>
      )}
    </div>
  );
}

/** فهرست درخواست‌های مرجوعی سفارش با وضعیت بررسی */
function ReturnRequestsList({ requests }: { requests: ReturnRequest[] }) {
  return (
    <div className="my-4 rounded-2xl bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-bold text-ink">درخواست‌های مرجوعی</h3>
      <ul className="flex flex-col gap-2">
        {requests.map((r) => {
          const status = RETURN_STATUS[r.status] ?? { label: r.status, className: "text-ink-muted" };
          return (
            <li key={r.id} className="rounded-xl bg-field px-3 py-2 text-xs">
              <div className="flex items-center justify-between font-bold">
                <span className="num">#{r.refund_number ?? r.id}</span>
                <span className={status.className}>{status.label}</span>
              </div>
              <p className="mt-1 text-ink-muted">
                {r.kind === "exchange" ? "تعویض کالا" : "استرداد وجه"} —
                {(r.items ?? [])
                  .map((i) => `${i.product_name ?? ""} ×${i.quantity}`)
                  .join("، ") || "—"}
              </p>
              {r.reason && <p className="text-ink-faint">علت: {r.reason}</p>}
              {r.admin_note && <p className="text-ink-faint">پاسخ پشتیبانی: {r.admin_note}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** فرم دیدگاه — rating + comment، POST /user/reviews */
function ReviewBox({ orderId, productId }: { orderId: number; productId: number }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  const submit = async () => {
    setState("sending");
    try {
      await userExtrasApi.reviews.create({ order_id: orderId, product_id: productId, rating, comment: comment || undefined });
      setState("done");
    } catch {
      setState("error");
    }
  };

  return (
    <div className="my-4 rounded-2xl bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-bold text-ink"> نظر خود را درباره این سفارش ثبت کنید</h3>
      {state === "done" ? (
        <p className="rounded-xl bg-success/10 px-4 py-3 text-sm text-success">✓ دیدگاه شما ثبت شد — سپاسگزاریم</p>
      ) : state === "error" ? (
        <p className="mb-2 text-sm text-danger">ثبت نشد — دوباره تلاش کنید</p>
      ) : (
        <>
          <div className="mb-3 flex gap-1" dir="rtl">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setRating(n)}
                aria-label={`${n} ستاره`}
                className="text-2xl transition-transform hover:scale-110"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill={n <= rating ? "#F5B301" : "none"} stroke="#F5B301" strokeWidth="1.6">
                  <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z" />
                </svg>
              </button>
            ))}
          </div>
          <textarea
            placeholder="تجربه خود را بنویسید (اختیاری)"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full rounded-xl bg-field p-3 text-sm outline-none"
          />
          <button
            onClick={submit}
            disabled={state === "sending"}
            className="mt-2 h-11 rounded-xl bg-brand px-6 text-sm font-bold text-white disabled:opacity-60"
          >
            {state === "sending" ? "..." : "ثبت دیدگاه"}
          </button>
        </>
      )}
    </div>
  );
}
