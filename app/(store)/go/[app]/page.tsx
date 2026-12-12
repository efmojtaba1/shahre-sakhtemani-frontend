"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { INSTALL_TARGETS } from "@/lib/map-navigation";

/**
 * صفحه واسط نصب اپ (/go/balad و ...).
 *
 * اول market:// را امتحان می‌کند تا فروشگاه نصب‌شده روی دستگاه (بازار/مایکت/پلی)
 * باز شود؛ اگر هیچ فروشگاهی نصب نبود، به صفحه وب همان اپ می‌رود.
 */
export default function GoInstallPage() {
  const params = useParams<{ app: string }>();
  const app = typeof params?.app === "string" ? params.app : "";
  const target = INSTALL_TARGETS[app];
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    if (!target) return;
    window.location.href = `market://details?id=${target.packageName}`;
    const timer = setTimeout(() => {
      setShowButton(true);
      if (document.visibilityState === "visible") {
        window.location.replace(target.webStore);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [target]);

  if (!target) {
    return (
      <main className="container-page py-16 text-center">
        برنامه موردنظر پیدا نشد.
      </main>
    );
  }

  return (
    <main className="container-page flex flex-col items-center gap-4 py-16 text-center">
      <p className="text-sm text-ink-secondary">
        در حال انتقال به فروشگاه برنامه‌ها برای نصب…
      </p>
      <a
        href={target.webStore}
        className="rounded-xl bg-orange-300 px-5 py-2.5 text-sm font-bold text-zinc-800"
      >
        دانلود از فروشگاه
      </a>
      {showButton && (
        <p className="text-xs text-gray-500">
          اگر فروشگاه برنامه‌ها باز نشد، از دکمه بالا نصب کنید.
        </p>
      )}
    </main>
  );
}
