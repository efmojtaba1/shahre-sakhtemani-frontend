import { backendUrlFor, withAuthHeader } from "@/lib/query/fetcher";

/**
 * دانلود مدرک آپلودشدهٔ کاربر با هدر احراز ادمین.
 *
 * مدارک هویتی (کارت ملی، شناسنامه، مجوز کسب، کارت خودرو، گواهینامه) آدرس
 * عمومی ندارند؛ بک‌اند آن‌ها را فقط از مسیر احراز‌شدهٔ
 * `GET /admin/users/{user}/documents/{media}` سرو می‌کند. پس برای نمایش یا
 * دانلود باید خودمان درخواست را با توکن بزنیم و پاسخ را به Blob تبدیل کنیم.
 */
export async function fetchAdminUserDocument(
  userId: number,
  mediaId: number
): Promise<Blob> {
  const headers = withAuthHeader();
  delete headers["Content-Type"];
  const path = `/backend/admin/users/${userId}/documents/${mediaId}`;

  let res: Response;
  try {
    // مسیر مستقیم API (یک hop کمتر) — مثل دریافت PDF فاکتور
    res = await fetch(backendUrlFor(path), { headers });
  } catch {
    // قطعی شبکه/CORS — fallback روی proxy داخلی
    res = await fetch(path, { headers });
  }

  if (!res.ok) {
    let message = `خطا در دریافت مدرک (HTTP ${res.status})`;
    const text = await res.text().catch(() => "");
    try {
      const payload = JSON.parse(text) as { message?: unknown };
      if (typeof payload.message === "string" && payload.message.trim()) {
        message = payload.message;
      }
    } catch {
      // پاسخ غیر JSON — همان پیام پیش‌فرض نمایش داده می‌شود.
    }
    throw new Error(message);
  }

  return res.blob();
}

/** پسوند فایل از MIME — برای نام فایل دانلود */
export function documentFileExtension(mimeType?: string): string {
  const mime = (mimeType ?? "").toLowerCase();
  if (mime.includes("pdf")) return "pdf";
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
  return "bin";
}
