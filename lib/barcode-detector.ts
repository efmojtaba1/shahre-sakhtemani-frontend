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
  return typeof window !== "undefined" && "BarcodeDetector" in window;
}

type Detector = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue: string }>>;
};

function createDetector(): Detector {
  const DetectorCtor = (
    window as unknown as {
      BarcodeDetector: new (options?: { formats?: string[] }) => Detector;
    }
  ).BarcodeDetector;

  // برخی دستگاه‌ها با کل فرمت‌های لیست مشکل دارند (مثلاً itf را نمی‌شناسند)
  // و constructor خطا می‌دهد. در آن حالت detector بدون محدودیت فرمت ساخته می‌شود
  // تا از تمام فرمت‌های پشتیبانی‌شدهٔ دستگاه استفاده کنیم.
  try {
    return new DetectorCtor({ formats: [...BARCODE_FORMATS] });
  } catch {
    return new DetectorCtor();
  }
}

async function detectFrame(
  detector: Detector,
  video: HTMLVideoElement,
): Promise<string | null> {
  try {
    const codes = await detector.detect(video);
    return codes[0]?.rawValue?.trim() || null;
  } catch {
    // برخی مرورگرهای موبایل نمونهٔ <video> را مستقیماً نمی‌پذیرند.
    // در این حالت فریم جاری روی canvas کشیده و canvas به detect داده می‌شود.
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    if (!canvas.width || !canvas.height) return null;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    const codes = await detector.detect(canvas);
    return codes[0]?.rawValue?.trim() || null;
  }
}

/**
 * یک فریم از ویدیو را بررسی می‌کند و مقدار بارکد را برمی‌گرداند.
 * برخلاف حلقهٔ داخلی، این تابع فقط یک‌بار detect را صدا می‌زند تا
 * فراخوان بتواند وضعیت را بین تلاش‌ها به‌روزرسانی کند.
 */
export async function detectOneFrame(
  video: HTMLVideoElement,
): Promise<string | null> {
  if (!isBarcodeDetectorSupported()) {
    throw new Error("BARCODE_UNSUPPORTED");
  }

  // HAVE_CURRENT_DATA (2) کافی است؛ موبایل گاهی هرگز به HAVE_ENOUGH_DATA (4)
  // نمی‌رسد و در نتیجه detect اصلاً اجرا نمی‌شد.
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth) {
    return null;
  }

  return detectFrame(createDetector(), video);
}

export async function scanBarcodeFromCamera(
  video: HTMLVideoElement,
  signal: AbortSignal,
): Promise<string> {
  if (!isBarcodeDetectorSupported()) {
    throw new Error("BARCODE_UNSUPPORTED");
  }

  const detector = createDetector();

  while (!signal.aborted) {
    // HAVE_CURRENT_DATA (2) کافی است؛ موبایل گاهی هرگز به HAVE_ENOUGH_DATA (4)
    // نمی‌رسد و در نتیجه detect اصلاً اجرا نمی‌شد.
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth > 0) {
      const value = await detectFrame(detector, video);
      if (value) return value;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 100));
  }

  throw new Error("BARCODE_SCAN_ABORTED");
}
