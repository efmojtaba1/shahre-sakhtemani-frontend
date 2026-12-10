"use client";

import { useState } from "react";
import { submitContactForm } from "@/lib/api/contact";
import type { ContactFormData } from "@/types/contact";

const EMPTY: ContactFormData = { name: "", email: "", phone: "", subject: "", message: "" };

/** فرم تماس با ما — POST /contact */
export function ContactForm() {
  const [form, setForm] = useState<ContactFormData>(EMPTY);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const set = (key: keyof ContactFormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      await submitContactForm(form);
      setSent(true);
      setForm(EMPTY);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ارسال پیام با خطا مواجه شد.");
    } finally {
      setSending(false);
    }
  };

  const input = "h-11 w-full rounded-xl bg-field px-3 text-sm text-ink outline-none placeholder:text-ink-faint focus:ring-2 focus:ring-brand/30";

  if (sent) {
    return (
      <div className="rounded-2xl bg-success/10 p-6 text-center">
        <p className="text-2xl">✅</p>
        <p className="mt-2 font-bold text-success">پیام شما ثبت شد</p>
        <p className="mt-1 text-xs text-ink-secondary">کارشناسان ما در اسرع وقت پاسخ می‌دهند.</p>
        <button
          onClick={() => setSent(false)}
          className="mt-4 rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white hover:bg-brand-dark"
        >
          ارسال پیام دیگر
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <input required placeholder="نام و نام خانوادگی *" value={form.name} onChange={set("name")} className={input} />
        <input
          required
          type="email"
          dir="ltr"
          placeholder="ایمیل *"
          value={form.email}
          onChange={set("email")}
          className={input}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          dir="ltr"
          inputMode="tel"
          placeholder="شماره تماس (اختیاری)"
          value={form.phone}
          onChange={set("phone")}
          className={input}
        />
        <input required placeholder="موضوع *" value={form.subject} onChange={set("subject")} className={input} />
      </div>
      <textarea
        required
        rows={5}
        placeholder="متن پیام * (حداقل ۱۰ حرف)"
        value={form.message}
        onChange={set("message")}
        className="w-full rounded-xl bg-field p-3 text-sm text-ink outline-none placeholder:text-ink-faint focus:ring-2 focus:ring-brand/30"
      />
      {error && <p className="text-xs text-danger">{error}</p>}
      <button
        type="submit"
        disabled={sending}
        className="h-12 w-full rounded-xl bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
      >
        {sending ? "در حال ارسال…" : "ارسال پیام"}
      </button>
    </form>
  );
}
