import { activateOrderAfterPayment } from "@/lib/server/orders";
import { chargeWallet } from "@/lib/server/wallet";
import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/server/site-settings";

export type PaymentProvider = "mock" | "zarinpal";

export type PaymentPurpose = "order" | "wallet";

export interface PaymentSessionInput {
  amount: number;
  reference: string;
  purpose: PaymentPurpose;
  userId: number;
  description?: string;
  callbackBaseUrl?: string;
}

export interface PaymentSessionResult {
  redirect_url: string;
  authority?: string;
  provider: PaymentProvider;
}

interface PendingPayment {
  userId: number;
  amount: number;
  purpose: PaymentPurpose;
  reference: string;
}

const pendingPayments = new Map<string, PendingPayment>();

export function getPaymentProvider(): PaymentProvider {
  const raw = (process.env.PAYMENT_PROVIDER ?? "mock").toLowerCase();
  return raw === "zarinpal" ? "zarinpal" : "mock";
}

/** درگاه فعال — اولویت با تنظیمات فروشگاه، سپس env */
export async function resolvePaymentProvider(): Promise<PaymentProvider> {
  try {
    const settings = await getSiteSettings();
    if (settings.active_payment_provider === "zarinpal") return "zarinpal";
    if (settings.active_payment_provider === "mock") return "mock";
  } catch {
    /* fallback */
  }
  return getPaymentProvider();
}

function appBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    "http://localhost:3000"
  );
}

async function registerPending(
  sessionKey: string,
  data: PendingPayment
): Promise<void> {
  pendingPayments.set(sessionKey, data);

  if (!isDatabaseEnabled()) return;

  await prisma.paymentSession.upsert({
    where: { id: sessionKey },
    create: {
      id: sessionKey,
      userId: data.userId,
      amount: data.amount,
      purpose: data.purpose,
      reference: data.reference,
    },
    update: {
      amount: data.amount,
      purpose: data.purpose,
      reference: data.reference,
      fulfilledAt: null,
    },
  });
}

async function loadPending(sessionKey: string): Promise<PendingPayment | null> {
  const mem = pendingPayments.get(sessionKey);
  if (mem) return mem;

  if (!isDatabaseEnabled()) return null;

  const row = await prisma.paymentSession.findUnique({
    where: { id: sessionKey },
  });
  if (!row || row.fulfilledAt) return null;

  const pending: PendingPayment = {
    userId: row.userId,
    amount: row.amount,
    purpose: row.purpose as PaymentPurpose,
    reference: row.reference,
  };
  pendingPayments.set(sessionKey, pending);
  return pending;
}

async function markFulfilled(sessionKey: string): Promise<void> {
  pendingPayments.delete(sessionKey);
  if (!isDatabaseEnabled()) return;
  await prisma.paymentSession.updateMany({
    where: { id: sessionKey, fulfilledAt: null },
    data: { fulfilledAt: new Date() },
  });
}

/**
 * شروع پرداخت — mock یا درخواست زرین‌پال
 */
export async function startPaymentSession(
  input: PaymentSessionInput
): Promise<PaymentSessionResult> {
  const provider = await resolvePaymentProvider();
  const base = input.callbackBaseUrl ?? appBaseUrl();
  const sessionKey = `${input.purpose}-${input.reference}-${Date.now()}`;

  await registerPending(sessionKey, {
    userId: input.userId,
    amount: input.amount,
    purpose: input.purpose,
    reference: input.reference,
  });

  const callbackQuery = new URLSearchParams({
    status: "success",
    ref: input.reference,
    session: sessionKey,
    purpose: input.purpose,
  });

  if (provider === "zarinpal") {
    const merchantId = process.env.ZARINPAL_MERCHANT_ID?.trim();
    if (!merchantId) {
      console.warn(
        "[payment] ZARINPAL_MERCHANT_ID missing — falling back to mock redirect"
      );
      return {
        provider: "mock",
        redirect_url: `${base}/payment/callback?${callbackQuery.toString()}`,
      };
    }

    try {
      const callbackUrl = `${base}/payment/callback?purpose=${input.purpose}&ref=${encodeURIComponent(input.reference)}&session=${encodeURIComponent(sessionKey)}`;
      const res = await fetch(
        "https://api.zarinpal.com/pg/v4/payment/request.json",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            merchant_id: merchantId,
            amount: input.amount,
            callback_url: callbackUrl,
            description:
              input.description ??
              (input.purpose === "wallet"
                ? "شارژ کیف پول"
                : `سفارش ${input.reference}`),
          }),
        }
      );

      const json = (await res.json()) as {
        data?: { authority?: string; code?: number };
        errors?: unknown;
      };

      const authority = json.data?.authority;
      if (authority && json.data?.code === 100) {
        if (isDatabaseEnabled()) {
          await prisma.paymentSession.update({
            where: { id: sessionKey },
            data: { authority },
          });
        }
        return {
          provider: "zarinpal",
          authority,
          redirect_url: `https://www.zarinpal.com/pg/StartPay/${authority}`,
        };
      }

      console.warn("[payment] Zarinpal request failed:", json);
    } catch (err) {
      console.warn("[payment] Zarinpal network error:", err);
    }
  }

  return {
    provider: "mock",
    redirect_url: `${base}/payment/callback?${callbackQuery.toString()}`,
  };
}

async function confirmOrderPaid(orderNumber: string): Promise<void> {
  await activateOrderAfterPayment(orderNumber);
}

/**
 * تأیید بازگشت از درگاه و تکمیل شارژ کیف پول / تأیید سفارش
 */
export async function fulfillPaymentCallback(params: {
  status?: string;
  ref?: string;
  session?: string;
  purpose?: string;
  authority?: string;
  amount?: string;
}): Promise<{ ok: boolean; message: string }> {
  const success =
    params.status === "success" ||
    params.status === "ok" ||
    params.status === "OK";

  if (!success) {
    return { ok: false, message: "پرداخت تأیید نشد." };
  }

  const sessionKey = params.session;
  const pending = sessionKey ? await loadPending(sessionKey) : null;

  if ((await resolvePaymentProvider()) === "zarinpal" && params.authority) {
    const merchantId = process.env.ZARINPAL_MERCHANT_ID?.trim();
    if (merchantId) {
      const amount = pending?.amount ?? Number(params.amount ?? 0);
      try {
        const res = await fetch(
          "https://api.zarinpal.com/pg/v4/payment/verify.json",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              merchant_id: merchantId,
              authority: params.authority,
              amount,
            }),
          }
        );
        const json = (await res.json()) as { data?: { code?: number } };
        if (json.data?.code !== 100 && json.data?.code !== 101) {
          return { ok: false, message: "تأیید زرین‌پال ناموفق بود." };
        }
      } catch {
        return { ok: false, message: "خطا در ارتباط با درگاه." };
      }
    }
  }

  const purpose = (params.purpose ?? pending?.purpose) as
    | PaymentPurpose
    | undefined;
  const reference = params.ref ?? pending?.reference;

  if (purpose === "wallet" && pending) {
    await chargeWallet(pending.userId, pending.amount);
    if (sessionKey) await markFulfilled(sessionKey);
    return { ok: true, message: "کیف پول با موفقیت شارژ شد." };
  }

  if (purpose === "order" && reference) {
    await confirmOrderPaid(reference);
  }

  if (sessionKey) await markFulfilled(sessionKey);

  return {
    ok: true,
    message:
      purpose === "order"
        ? "پرداخت سفارش با موفقیت ثبت شد."
        : "پرداخت با موفقیت انجام شد.",
  };
}

/**
 * Webhook درگاه — برای اعلان سروربه‌سرور
 */
export async function handlePaymentWebhook(
  body: Record<string, unknown>
): Promise<{ processed: boolean }> {
  const authority = String(body.authority ?? "");
  const status = String(body.status ?? body.Status ?? "");

  if (!authority) return { processed: false };

  let sessionKey = String(body.session ?? "");
  if (!sessionKey && isDatabaseEnabled()) {
    const row = await prisma.paymentSession.findFirst({
      where: { authority, fulfilledAt: null },
    });
    sessionKey = row?.id ?? "";
  }

  const ok = await fulfillPaymentCallback({
    status: status || "success",
    authority,
    purpose: String(body.purpose ?? "order"),
    ref: String(body.ref ?? ""),
    session: sessionKey || undefined,
  });

  return { processed: ok.ok };
}
