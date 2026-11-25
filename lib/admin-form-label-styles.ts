/**
 * برچسب فیلدهای دست‌ساز فرم‌های ادمین (select بومی، گروه دکمهٔ وضعیت و …).
 *
 * چرا فایل مشترک: این کلاس باید **دقیقاً** برابر کلاسی باشد که `<Input>` خودش روی
 * برچسبش می‌گذارد (`components/atoms/Input.tsx` → `block shrink-0 font-dana-medium
 * text-zinc-700 dark:text-white text-sm`). وقتی نسخهٔ دست‌ساز جدا نوشته می‌شد،
 * دو بار از لِیبل داخلی جدا افتاد (`text-xs font-dana text-zinc-500`) و «نوع روش»
 * و «وضعیت روش» کوچک‌تر از بقیهٔ لیبل‌های همان فرم دیده می‌شدند.
 *
 * اگر روزی لِیبل `<Input>` عوض شد، فقط همین‌جا را عوض کن تا همهٔ فرم‌ها با آن
 * هم‌اندازه بمانند.
 */
export const ADMIN_FORM_LABEL_CLASS =
  "block shrink-0 font-dana-medium text-sm text-zinc-700 dark:text-white";
