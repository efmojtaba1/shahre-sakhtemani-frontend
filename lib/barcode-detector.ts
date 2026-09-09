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

export async function scanBarcodeFromCamera(
  video: HTMLVideoElement,
  signal: AbortSignal
): Promise<string> {
  if (!isBarcodeDetectorSupported()) {
    throw new Error("BARCODE_UNSUPPORTED");
  }

  const Detector = (
    window as unknown as {
      BarcodeDetector: new (options?: { formats?: string[] }) => {
        detect: (
          source: ImageBitmapSource
        ) => Promise<Array<{ rawValue: string }>>;
      };
    }
  ).BarcodeDetector;

  const detector = new Detector({ formats: [...BARCODE_FORMATS] });

  while (!signal.aborted) {
    if (video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
      const codes = await detector.detect(video);
      const value = codes[0]?.rawValue?.trim();
      if (value) return value;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 120));
  }

  throw new Error("BARCODE_SCAN_ABORTED");
}
