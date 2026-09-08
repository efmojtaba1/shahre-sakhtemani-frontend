import axios, { AxiosError } from "axios";
import { getToken } from "./client";

/**
 * AI advisor client — calls the backend AI proxy endpoint
 * (POST /ai/chat → Laravel proxies to OpenRouter/NVIDIA/OpenAI — key never in frontend).
 * Backend route pending; the UI degrades gracefully with offline hint.
 *
 * Suggested backend (Laravel):
 *   Route::post('/ai/chat', [AiChatController::class, 'chat']);
 *   - system prompt: Persian building-materials expert for شهر ساختمانی
 *   - recommends products from DB (products table) when relevant
 */

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export const aiApi = {
  chat: async (messages: ChatMessage[]): Promise<string> => {
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1"}/ai/chat`,
        { messages },
        {
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
          },
          timeout: 60_000,
        },
      );
      return (
        res.data?.reply ??
        res.data?.message ??
        res.data?.content ??
        res.data?.data?.reply ??
        "پاسخی دریافت نشد."
      );
    } catch (e) {
      if (e instanceof AxiosError && e.response?.status === 404) {
        throw new Error("AI_OFFLINE");
      }
      throw e;
    }
  },
};

export const AI_SYSTEM_HINT =
  "تو دستیار متخصص شهر ساختمانی هستی؛ در حوزه مصالح ساختمانی (سیمان، گچ، سفال، آجر، کاشی) به فارسی پاسخ می‌دهی: عیار و نوع سیمان را بر اساس کاربرد پیشنهاد می‌دهی، مقادیر مصرف را تخمین می‌زنی و در صورت مرتبط بودن، محصولات فروشگاه را معرفی می‌کنی.";
