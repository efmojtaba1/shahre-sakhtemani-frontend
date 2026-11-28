"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { AdminDocumentPreviewModal } from "@/components/molecules/admin/AdminDocumentPreviewModal";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { AdminUserDocument } from "@/hooks/queries/use-admin-users";
import {
  documentFileExtension,
  fetchAdminUserDocument,
} from "@/lib/admin-user-documents";
import {
  adminUserDocumentSlotLabel,
  adminUserDocumentSlots,
} from "@/lib/admin-user-document-slots";
import {
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_DIVIDER_CLASS,
} from "@/lib/admin-user-panel-layout";

interface AdminUserDocumentActionsProps {
  userId: number;
  documents: AdminUserDocument[];
  /** نقش کاربر — برای مشخص‌کردن مدارک مورد انتظار وقتی مدرکی آپلود نشده */
  role: string;
}

/** دکمهٔ غیرفعال — برای مدرکی که هنوز آپلود نشده */
const DISABLED_DOC_BUTTON_CLASS = `${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} cursor-not-allowed opacity-50 hover:bg-transparent`;

/**
 * دکمه‌های «مشاهده/دانلود مدرک» در پایین فرم مشاهدهٔ کاربر.
 *
 * فایل مدرک آدرس عمومی ندارد (خصوصی است)؛ با کلیک روی دکمه، فایل با توکن
 * ادمین گرفته می‌شود، به Blob تبدیل و در همان مودال پیش‌نمایشِ مدارک
 * (`AdminDocumentPreviewModal` — همان مودال فرم تامین‌کننده) نمایش داده می‌شود.
 * PDF در تب جدید باز می‌شود چون مودال فقط تصویر را رندر می‌کند.
 *
 * اگر کاربر هیچ مدرکی آپلود نکرده باشد، بلوک حذف نمی‌شود: همان مدارک مورد
 * انتظار نقش (`adminUserDocumentSlots` — منبع مشترک با فرم ایجاد) به‌صورت
 * غیرفعال رندر می‌شوند تا کاربر بداند چه مدارکی باید آپلود شود و جای خالی
 * در پایین فرم نماند.
 */
export function AdminUserDocumentActions({
  userId,
  documents,
  role,
}: AdminUserDocumentActionsProps) {
  const { t } = useLocale();
  const [previewDoc, setPreviewDoc] = useState<{ label: string; url: string } | null>(null);
  /** شناسهٔ مدرکی که فایلش در حال دریافت است — دکمهٔ همان مدرک لودینگ می‌شود */
  const [pendingId, setPendingId] = useState<number | null>(null);
  /** آدرس‌های Blob ساخته‌شده — با unmount یا تغییر مدارک آزاد می‌شوند */
  const objectUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.length = 0;
    };
  }, []);

  const hasDocuments = documents.length > 0;
  /** مدرک‌های مورد انتظار نقش — فقط برای حالت بدون مدرک */
  const expectedSlots = hasDocuments ? [] : adminUserDocumentSlots(role, t);

  // هیچ مدرکی آپلود نشده و نقش هم مدرکی نمی‌خواهد (مشتری) — بلوکی نیست
  if (!hasDocuments && expectedSlots.length === 0) return null;

  function trackUrl(url: string) {
    objectUrlsRef.current.push(url);
    return url;
  }

  async function handleView(doc: AdminUserDocument) {
    if (pendingId !== null) return;
    setPendingId(doc.id);
    try {
      const blob = await fetchAdminUserDocument(userId, doc.id);
      const url = trackUrl(URL.createObjectURL(blob));
      const isPdf = !doc.is_image && (doc.mime_type ?? "").includes("pdf");

      if (isPdf) {
        // مودال فقط تصویر را نشان می‌دهد؛ PDF در تب جدید باز می‌شود.
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }
      setPreviewDoc({ label: doc.label, url });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setPendingId(null);
    }
  }

  async function handleDownload(doc: AdminUserDocument) {
    if (pendingId !== null) return;
    setPendingId(doc.id);
    try {
      const blob = await fetchAdminUserDocument(userId, doc.id);
      const url = trackUrl(URL.createObjectURL(blob));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${doc.type}.${documentFileExtension(doc.mime_type)}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setPendingId(null);
    }
  }

  /** تعداد خانه‌های هر ردیف — مثل فرم ایجاد، حداکثر ۳ ستون */
  const columnCount = Math.min(hasDocuments ? documents.length : expectedSlots.length, 3);

  return (
    <>
      <div className={`shrink-0 border-t pt-2.5 ${ADMIN_USER_DIVIDER_CLASS}`}>
        <p className="mb-2 text-sm font-dana-medium text-zinc-700 dark:text-white">
          {t("admin.documents")}
        </p>
        <div
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
        >
          {hasDocuments
            ? documents.map((doc) => (
                <div key={doc.id} className="grid min-w-0 grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleView(doc)}
                    disabled={pendingId !== null}
                    title={doc.label}
                    className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
                  >
                    <span className="truncate">
                      {pendingId === doc.id
                        ? t("common.loading")
                        : `${t("common.view")} ${doc.label}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(doc)}
                    disabled={pendingId !== null}
                    title={doc.label}
                    className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
                  >
                    <span className="truncate">
                      {t("admin.downloadDoc")} {doc.label}
                    </span>
                  </button>
                </div>
              ))
            : expectedSlots.map((slot) => {
                const label = adminUserDocumentSlotLabel(slot);
                return (
                  <div key={slot.type} className="grid min-w-0 grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled
                      title={t("admin.documentNotUploaded")}
                      aria-disabled="true"
                      className={DISABLED_DOC_BUTTON_CLASS}
                    >
                      <span className="truncate">
                        {t("common.view")} {label}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled
                      title={t("admin.documentNotUploaded")}
                      aria-disabled="true"
                      className={DISABLED_DOC_BUTTON_CLASS}
                    >
                      <span className="truncate">
                        {t("admin.downloadDoc")} {label}
                      </span>
                    </button>
                  </div>
                );
              })}
        </div>
      </div>

      <AdminDocumentPreviewModal
        doc={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </>
  );
}
