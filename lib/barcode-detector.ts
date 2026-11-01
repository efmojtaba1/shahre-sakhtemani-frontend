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

export function isCameraScanSupported(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  return (
    window.isSecureContext &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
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

export type ScanOptions = {
  /**
   * عنصر قاب اسکن روی صفحه. فقط منطقهٔ متناظر با آن از تصویر دوربین
   * decode می‌شود تا بارکدهای اطراف (مثلاً ردیف‌های بالایی/پایینی در یک
   * ستون از برچسب‌ها) به اشتباه اسکن نشوند.
   */
  getFrameEl?: () => HTMLElement | null;
  /** ضریب گسترش crop نسبت به قاب (پیش‌فرض ۱.۲ — کمی بزرگتر برای جبران خطا) */
  cropMargin?: number;
  /** پس از شناسایی بارکد، حلقهٔ اسکن فعال بماند */
  continuous?: boolean;
  /**
   * فاصلهٔ مجاز بین دو اسکن متوالی از «همان» کد (میل‌ثانیه) — معادل
   * Same Code Delay در بارکدخوان‌های سخت‌افزاری. همان کد تا پایان این
   * بازه دوباره ارسال نمی‌شود (حتی اگر جلوی دوربین بماند)؛ کد متفاوت
   * بلافاصله قبول می‌شود. پیش‌فرض ۱۵۰۰.
   */
  sameCodeDelayMs?: number;
};

/**
 * محاسبهٔ منطقهٔ قاب اسکن به مختصات ویدیو.
 *
 * عنصر `<video>` با `object-cover` کل صفحه را می‌پوشاند، بنابراین
 * تصویر دوربین ممکن است از لبه‌های صفحه بریده شده باشد. این تابع
 * جایگاه قاب روی صفحه را به مختصات واقعی ویدیو نگاشت می‌کند.
 */
function computeVideoRegion(
  video: HTMLVideoElement,
  frameEl: HTMLElement | null,
  margin: number,
): { x: number; y: number; w: number; h: number } | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh || !frameEl) return null;

  const container = video.getBoundingClientRect();
  const cw = container.width;
  const ch = container.height;
  if (!cw || !ch) return null;

  // نگاشت object-cover: تصویر طوری بزرگ می‌شود که کل container را بپوشاند
  const scale = Math.max(cw / vw, ch / vh);
  const offsetX = (cw - vw * scale) / 2;
  const offsetY = (ch - vh * scale) / 2;

  const r = frameEl.getBoundingClientRect();
  let left = (r.left - container.left - offsetX) / scale;
  let top = (r.top - container.top - offsetY) / scale;
  const right = (r.right - container.left - offsetX) / scale;
  const bottom = (r.bottom - container.top - offsetY) / scale;

  // گسترش با حاشیه برای جبران خطای کوچک در جایگاه قاب
  const centerX = (left + right) / 2;
  const centerY = (top + bottom) / 2;
  const w = (right - left) * margin;
  const h = (bottom - top) * margin;
  left = centerX - w / 2;
  top = centerY - h / 2;

  // محدودسازی به مرزهای ویدیو
  const x = Math.max(0, Math.min(left, vw - 1));
  const y = Math.max(0, Math.min(top, vh - 1));
  const regionW = Math.min(w, vw - x);
  const regionH = Math.min(h, vh - y);
  if (regionW < 16 || regionH < 16) return null;

  return { x, y, w: regionW, h: regionH };
}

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
export async function startCameraScan(
  video: HTMLVideoElement,
  onDetected: (value: string) => void,
  stats?: DetectStats,
  options?: ScanOptions,
): Promise<ScanHandle> {
  let stopped = false;

  const { BrowserMultiFormatReader } = await import("@zxing/browser");
  if (stopped) {
    return { stop: () => { stopped = true; } };
  }

  const reader = new BrowserMultiFormatReader(undefined, {
    delayBetweenScanAttempts: 100,
    delayBetweenScanSuccess: 200,
  });

  // canvas کشیده می‌شود تا تصویر فریم برای decode آماده شود.
  // این روش روی همه دستگاه‌ها کار می‌کند و نیازی به API بومی ندارد.
  const canvas = document.createElement("canvas");
  const margin = options?.cropMargin ?? 1.2;
  const sameCodeDelayMs = options?.sameCodeDelayMs ?? 1500;
  let lastDetectedValue: string | null = null;
  let lastDetectedAt = 0;

  const loop = async () => {
    while (!stopped) {
      try {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (vw > 0 && vh > 0 && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          // crop به منطقهٔ قاب اسکن، در صورتی که عنصر قاب در دسترس باشد.
          // در غیر این صورت تصویر کامل decode می‌شود.
          const region = computeVideoRegion(
            video,
            options?.getFrameEl?.() ?? null,
            margin,
          );

          if (region) {
            canvas.width = Math.round(region.w);
            canvas.height = Math.round(region.h);
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(
                video,
                region.x,
                region.y,
                region.w,
                region.h,
                0,
                0,
                canvas.width,
                canvas.height,
              );
            }
          } else {
            if (canvas.width !== vw || canvas.height !== vh) {
              canvas.width = vw;
              canvas.height = vh;
            }
            const ctx = canvas.getContext("2d");
            if (ctx) ctx.drawImage(video, 0, 0, vw, vh);
          }

          const result = await reader.decodeFromCanvas(canvas);
          const value = result?.getText?.().trim();
          if (stats) stats.attempts += 1;
          if (value) {
            const now = Date.now();
            // رفتار بارکدخوان‌های سخت‌افزاری (Same Code Delay): همان کد تا
            // پایان بازهٔ تأخیر دوباره ارسال نمی‌شود؛ کد جدید فوراً قبول است.
            if (
              !options?.continuous ||
              value !== lastDetectedValue ||
              now - lastDetectedAt >= sameCodeDelayMs
            ) {
              onDetected(value);
              lastDetectedValue = value;
              lastDetectedAt = now;
            }
          }
        }
      } catch (err) {
        if (stats) {
          stats.errors += 1;
          stats.lastError = String(err).slice(0, 160);
        }
        // NotFoundException زنجیره‌ای است — حلقه ادامه پیدا می‌کند
      }
      if (!options?.continuous && lastDetectedValue !== null) return;
      await new Promise((resolve) => window.setTimeout(resolve, 100));
    }
  };

  void loop();

  return {
    stop: () => {
      stopped = true;
    },
  };
}

export function getConfiguredFormats(): readonly string[] {
  return BARCODE_FORMATS;
}
