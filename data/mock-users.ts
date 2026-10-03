import type { AuthUser } from "@/types/auth";

/** کاربران دمو — احراز هویت داخلی Next.js */
export const MOCK_AUTH_USERS: AuthUser[] = [
  {
    id: 1,
    name: "علی محمدی",
    email: "ali@example.com",
    mobile: "09121234567",
    role: "customer",
    avatar: null,
  },
  {
    id: 2,
    name: "رضا تأمین‌کننده",
    email: "supplier@example.com",
    mobile: "09129876543",
    role: "supplier",
    avatar: null,
  },
  {
    id: 3,
    name: "مدیر سیستم",
    email: "efmojtaba1@gmail.com",
    mobile: null,
    role: "admin",
    avatar: null,
  },
];

/** رمز عبور دمو (فقط توسعه) */
export const MOCK_PASSWORDS: Record<string, string> = {
  "ali@example.com": "password123",
  "supplier@example.com": "password123",
  "efmojtaba1@gmail.com": "@Mef452690@",
};
