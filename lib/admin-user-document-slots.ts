import { isAdminCourierRole } from "@/lib/admin-user-display";

/** یک خانهٔ مدرک در فرم ایجاد/مشاهدهٔ کاربر */
export type AdminUserDocumentSlot = {
  /** کلید DocumentType در بک‌اند */
  type: string;
  /** برچسب کامل — دسکتاپ */
  label: string;
  /** برچسب کوتاه — موبایل (دکمه‌ها باید در یک ردیف بمانند) */
  shortLabel: string;
};

/**
 * مدارکی که برای هر نقش انتظار می‌رود — منبع مشترک فرم ایجاد و فرم مشاهده.
 *
 * فرم ایجاد این فهرست را به دکمه‌های «آپلود …» تبدیل می‌کند و فرم مشاهده به
 * دکمه‌های «مشاهده/دانلود …»؛ پس هر دو فرم همیشه همان مجموعه را نشان می‌دهند.
 * برای کاربر بدون مدرک، فرم مشاهده همین خانه‌ها را غیرفعال رندر می‌کند تا
 * جای خالی/نامعلوم نماند.
 */
export function adminUserDocumentSlots(
  role: string,
  t: (key: string) => string,
  roleLabel?: string
): AdminUserDocumentSlot[] {
  const slug = role.trim().toLowerCase().replace(/[\s-]+/g, "_");
  // تامین‌کننده صاحب کسب‌وکار است → مجوز کسب + مدارک هویتی.
  if (slug === "supplier") {
    return [
      {
        type: "business_license",
        label: t("admin.uploadBusinessLicense"),
        shortLabel: t("admin.uploadBusinessLicenseShort"),
      },
      {
        type: "national_card_front",
        label: t("admin.uploadNationalCard"),
        shortLabel: t("admin.uploadNationalCardShort"),
      },
      {
        type: "birth_certificate",
        label: t("admin.uploadBirthCertificate"),
        shortLabel: t("admin.uploadBirthCertificateShort"),
      },
    ];
  }
  // فروشنده از حساب خودش محصولات ما را می‌فروشد (کارمند فروش)، نه صاحب
  // کسب‌وکار مستقل → مجوز کسب نمی‌خواهد؛ فقط کارت ملی و شناسنامه.
  if (slug === "seller") {
    return [
      {
        type: "national_card_front",
        label: t("admin.uploadNationalCard"),
        shortLabel: t("admin.uploadNationalCardShort"),
      },
      {
        type: "birth_certificate",
        label: t("admin.uploadBirthCertificate"),
        shortLabel: t("admin.uploadBirthCertificateShort"),
      },
    ];
  }
  if (isAdminCourierRole(slug, roleLabel)) {
    return [
      {
        type: "birth_certificate",
        label: t("admin.uploadBirthCertificate"),
        shortLabel: t("admin.uploadBirthCertificateShort"),
      },
      {
        type: "national_card_front",
        label: t("admin.uploadNationalCard"),
        shortLabel: t("admin.uploadNationalCardShort"),
      },
      {
        type: "driving_license",
        label: t("admin.uploadDrivingLicense"),
        shortLabel: t("admin.uploadDrivingLicenseShort"),
      },
      {
        type: "vehicle_card",
        label: t("admin.uploadVehicleCard"),
        shortLabel: t("admin.uploadVehicleCardShort"),
      },
    ];
  }
  // مشتری مدارک هویتی اجباری ندارد — فرم ایجاد هم برایش دکمه‌ای نمی‌سازد
  if (slug === "user" || slug === "customer") return [];
  return [
    {
      type: "birth_certificate",
      label: t("admin.uploadBirthCertificate"),
      shortLabel: t("admin.uploadBirthCertificateShort"),
    },
    {
      type: "national_card_front",
      label: t("admin.uploadNationalCard"),
      shortLabel: t("admin.uploadNationalCardShort"),
    },
  ];
}

/** کوتاه‌سازی برچسب مدرک برای دکمهٔ مشاهده — «آپلود تصویر کارت ملی» → «کارت ملی» */
export function adminUserDocumentSlotLabel(
  slot: AdminUserDocumentSlot,
  docLabel?: string
): string {
  return docLabel?.trim() ? docLabel : slot.shortLabel;
}
