const BARCODE_FORMATS = [
  "code_128",
  "code_39",
  "code_93",
  "ean_13",
  "ean_8",
  "itf",
  "qr_code",
  "upc_a",
  "upc_e",
] as const;

export function isBarcodeDetectorSupported(): boolean {
  // ZXing یک کتابخانهٔ خالص جاوااسکریپت است و به API بومی BarcodeDetector
  // وابسته نیست، بنابراین روی همهٔ مرورگرها (از جمله iOS Safari) در دسترس است.
  return typeof window !== "undefined" && typeof document !== "undefined";
}

export type DetectStats = {
  /** تعداد کل فریم‌های بررسی‌شده */
  attempts: number;
  /** تعداد دفعاتی که detect خطا داد */
  errors: number;
  /** آخرین خطای رخ‌داده */
  lastError: string | null;
};

export type ScanHandle = {
  /** توقف کامل موتور و آزادسازی منابع */
  stop: () => void;
};

/**
 * شروع اسکن مداوم دوربین با ZXing.
 *
 * برخلاف BarcodeDetector بومی مرورگر، ZXing یک کتابخانهٔ خالص جاوااسکریپت
 * است و روی همهٔ پلتفرم‌ها (از جمله iOS Safari) کار می‌کند. تصویر مستقیماً
 * از عنصر <video> خوانده می‌شود، بنابراین ویدیو باید به DOM متصل باشد.
 *
 * مقدار اسکن‌شده به محض شناسایی به `onDetected` داده می‌شود.
 * برای توقف، تابع `stop` از handle برگشتی صدا زده شود.
 */
export function startCameraScan(
  video: HTMLVideoElement,
  onDetected: (value: string) => void,
  stats?: DetectStats,
): ScanHandle {
  let stopped = false;
  let active = false;

  const run = async () => {
    const { BrowserMultiFormatReader } = await import("@zxing/browser");
    if (stopped) return;

    const reader = new BrowserMultiFormatReader(undefined, {
      delayBetweenScanAttempts: 100,
      delayBetweenScanSuccess: 200,
    });
    active = true;

    while (!stopped) {
      try {
        const result = await reader.decodeFromVideoElement(video);
        const value = result?.getText?.().trim();
        if (stats) stats.attempts += 1;
        if (value) {
          onDetected(value);
          return;
        }
      } catch (err) {
        if (stats) {
          stats.errors += 1;
          stats.lastError = String(err).slice(0, 160);
        }
        // NotFoundException زنجیره‌ای است — حلقه ادامه پیدا می‌کند
      }
      await new Promise((resolve) => window.setTimeout(resolve, 100));
    }
    active = false;
  };

  void run();

  return {
    stop: () => {
      stopped = true;
      active = false;
    },
  };
}

/**
 * لیست فرمت‌هایی که موتور اسکن برای آن‌ها پیکربندی شده است.
 * (برای نمایش دیباگ و ابزارهای توسعه.)
 */
export function getConfiguredFormats(): readonly string[] {
  return BARCODE_FORMATS;
}
