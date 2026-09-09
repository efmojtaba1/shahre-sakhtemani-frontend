export function registrationErrorMessage(code: string | undefined): string {
  switch (code) {
    case "mobile_required":
      return "شماره موبایل الزامی است.";
    case "email_required":
      return "ایمیل الزامی است.";
    case "password_required":
      return "رمز عبور الزامی است.";
    case "email_taken":
      return "این ایمیل قبلاً ثبت شده است.";
    case "email_not_found":
      return "کاربری با این مشخصات یافت نشد";
    case "mobile_taken":
      return "این شماره موبایل قبلاً ثبت شده است.";
    case "pending_expired":
      return "درخواست ثبت‌نام منقضی شده است. دوباره تلاش کنید.";
    case "otp_send_failed":
      return "ارسال کد تأیید ناموفق بود.";
    default:
      return "خطا در ثبت‌نام.";
  }
}

export function registrationErrorKey(message: string): string {
  if (message.includes("قبلاً ثبت")) return "auth.validation.emailTaken";
  if (message.includes("موبایل قبلاً")) return "auth.validation.mobileTaken";
  if (message.includes("منقضی")) return "auth.validation.registerPendingExpired";
  if (message.includes("ارسال")) return "auth.validation.resendFailed";
  return "auth.validation.registerFailed";
}
