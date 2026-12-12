/**
 * فارسی‌سازی متن‌های ابزار رسم leaflet-draw.
 *
 * leaflet-draw همهٔ titleها (tooltip روی هاور) و راهنمای رسم را از
 * L.drawLocal می‌خواند؛ قبل از ساخت Control.Draw مقدارها را جایگزین می‌کنیم.
 */

export const DRAW_LOCAL_FA = {
  draw: {
    toolbar: {
      actions: {
        title: "لغو رسم",
        text: "لغو",
      },
      finish: {
        title: "پایان رسم",
        text: "پایان",
      },
      undo: {
        title: "حذف آخرین نقطهٔ رسم‌شده",
        text: "حذف آخرین نقطه",
      },
      buttons: {
        polyline: "رسم خط",
        polygon: "رسم چندضلعی",
        rectangle: "رسم مستطیل",
        circle: "رسم دایره",
        marker: "درج نشانگر",
        circlemarker: "درج نشانگر دایره‌ای",
      },
    },
    handlers: {
      circle: {
        tooltip: {
          start: "برای رسم دایره کلیک کنید و ماوس را بکشید.",
        },
        radius: "شعاع",
      },
      circlemarker: {
        tooltip: {
          start: "برای درج نشانگر دایره‌ای روی نقشه کلیک کنید.",
        },
      },
      marker: {
        tooltip: {
          start: "برای درج نشانگر روی نقشه کلیک کنید.",
        },
      },
      polygon: {
        error: "<strong>خطا:</strong> لبه‌های شکل نباید یکدیگر را قطع کنند!",
        tooltip: {
          start: "برای شروع رسم روی نقشه کلیک کنید.",
          cont: "برای ادامهٔ رسم کلیک کنید.",
          end: "برای بستن شکل روی اولین نقطه کلیک کنید.",
        },
      },
      polyline: {
        error: "<strong>خطا:</strong> لبه‌های شکل نباید یکدیگر را قطع کنند!",
        tooltip: {
          start: "برای شروع رسم کلیک کنید.",
          cont: "برای ادامه کلیک کنید.",
          end: "برای پایان روی آخرین نقطه کلیک کنید.",
        },
      },
      rectangle: {
        tooltip: {
          start: "برای رسم مستطیل کلیک کنید و ماوس را بکشید.",
        },
      },
      simpleshape: {
        tooltip: {
          end: "برای پایان رسم، ماوس را رها کنید.",
        },
      },
    },
  },
  edit: {
    toolbar: {
      actions: {
        save: {
          title: "ذخیرهٔ تغییرات",
          text: "ذخیره",
        },
        cancel: {
          title: "لغو ویرایش و دورریختن همهٔ تغییرات",
          text: "لغو",
        },
        clearAll: {
          title: "پاک‌کردن همهٔ لایه‌ها",
          text: "پاک‌کردن همه",
        },
      },
      buttons: {
        edit: "ویرایش لایه‌ها",
        editDisabled: "لایه‌ای برای ویرایش نیست",
        remove: "حذف لایه‌ها",
        removeDisabled: "لایه‌ای برای حذف نیست",
      },
    },
    handlers: {
      edit: {
        tooltip: {
          text: "برای ویرایش، نقاط را جابه‌جا کنید.",
          subtext: "برای پایان، لغو یا ذخیره را بزنید.",
        },
      },
      remove: {
        tooltip: {
          text: "برای حذف روی لایه کلیک کنید.",
        },
      },
    },
  },
};

/**
 * L.drawLocal را با زبان فعال هماهنگ می‌کند.
 * فقط فارسی جایگزین می‌شود؛ بقیهٔ زبان‌ها پیش‌فرض انگلیسی leaflet-draw را دارند.
 */
export function applyDrawLocalLocale(locale: string): void {
  if (locale !== "fa") return;
  const leaflet = (window as { L?: { drawLocal?: unknown } }).L;
  if (!leaflet) return;
  leaflet.drawLocal = DRAW_LOCAL_FA;
}
