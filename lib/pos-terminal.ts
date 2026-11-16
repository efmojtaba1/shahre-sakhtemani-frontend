/**
 * اتصال به دستگاه کارتخوان از طریق سرویس واسط محلی (Local Bridge).
 *
 * قرارداد سرویس واسط — هر پیاده‌سازی (برنامهٔ واسط روی سیستم صندوق یا سرویس
 * سازندهٔ ترمینال) باید این قرارداد را رعایت کند:
 *   POST {url}
 *   body: { "amount": 150000 }            — مبلغ به تومان
 *   پاسخ 200: { "success": true, "trace": "123456", "rrn": "…", "message": "…" }
 *   هر پاسخ دیگر یا خطای شبکه = تراکنش ناموفق.
 *
 * ترمینال شبکه‌ای (سپند/پردیس و…) هم از طریق همین قرارداد پشتیبانی می‌شود:
 * سرویس واسط، پروتکل شبکه‌ای ترمینال را روی IP ترمینال اجرا می‌کند و از بیرون
 * همین API محلی را ارائه می‌دهد.
 *
 * نکته: صفحهٔ POS روی HTTPS سرو می‌شود و فراخوانی http:// فقط برای localhost
 * مجاز است (استثنای secure-context کروم) — سرویس واسط باید روی همان دستگاهی
 * اجرا شود که مرورگر POS باز است؛ به همین دلیل تنظیمات در localStorage همان
 * دستگاه نگه‌داری می‌شود.
 */

export interface PosTerminalConfig {
  enabled: boolean;
  /** آدرس کامل سرویس واسط — مثلا http://localhost:8080/pay */
  url: string;
  /** مهلت انتظار پاسخ تراکنش به میلی‌ثانیه */
  timeoutMs: number;
}

export interface PosTerminalResult {
  success: boolean;
  /** شماره پیگیری تراکنش — در reference ردیف پرداخت ثبت می‌شود */
  trace?: string;
  rrn?: string;
  message?: string;
}

const POS_TERMINAL_CONFIG_KEY = "pos-terminal-config";
export const POS_TERMINAL_DEFAULT_URL = "http://localhost:8080/pay";
export const POS_TERMINAL_DEFAULT_TIMEOUT_MS = 60_000;

export function loadPosTerminalConfig(): PosTerminalConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(POS_TERMINAL_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PosTerminalConfig> | null;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      enabled: parsed.enabled === true,
      url:
        typeof parsed.url === "string" && parsed.url.trim()
          ? parsed.url
          : POS_TERMINAL_DEFAULT_URL,
      timeoutMs:
        typeof parsed.timeoutMs === "number" && parsed.timeoutMs >= 5_000
          ? parsed.timeoutMs
          : POS_TERMINAL_DEFAULT_TIMEOUT_MS,
    };
  } catch {
    return null;
  }
}

export function savePosTerminalConfig(config: PosTerminalConfig): void {
  try {
    window.localStorage.setItem(POS_TERMINAL_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ذخیرهٔ تنظیمات نباید جریان ثبت فروش را متوقف کند.
  }
}

/** ارسال مبلغ به دستگاه کارتخوان از طریق سرویس واسط — نتیجهٔ تراکنش برمی‌گردد */
export async function sendToTerminal(
  config: PosTerminalConfig,
  amount: number
): Promise<PosTerminalResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    const response = await fetch(config.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
      signal: controller.signal,
    });
    const data = (await response.json().catch(() => null)) as
      | (Partial<PosTerminalResult> & { success?: boolean })
      | null;
    return {
      success: response.ok && data?.success === true,
      trace: typeof data?.trace === "string" ? data.trace : undefined,
      rrn: typeof data?.rrn === "string" ? data.rrn : undefined,
      message: typeof data?.message === "string" ? data.message : undefined,
    };
  } catch {
    // خطای شبکه یا پایان مهلت انتظار
    return { success: false, message: "unreachable" };
  } finally {
    clearTimeout(timer);
  }
}
