"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AuthSheet, Field, PrimaryButton } from "@/components/auth/AuthKit";

/**
 * صادرات per UX doc (lines 271+): form for export requests —
 * عمده/خورده first field, product info + destination country.
 * Target: عراق / افغانستان / امارات (درآمد دلاری).
 */
export default function ExportPage() {
  const router = useRouter();
  const [saleType, setSaleType] = useState<"عمده" | "خورده">("عمده");
  const [product, setProduct] = useState("");
  const [qty, setQty] = useState("");
  const [country, setCountry] = useState("عراق");
  const [port, setPort] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [desc, setDesc] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!product.trim() || !phone.trim()) {
      setError("نام کالا و شماره تماس الزامی است");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
      const res = await fetch(`${apiBase}/exports`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8", Accept: "application/json" },
        body: JSON.stringify({
          sale_type: saleType, product, tonnage: qty || undefined,
          country, customs_port: port || undefined, company: company || undefined,
          phone, description: desc || undefined,
        }),
      });
      if (!res.ok) throw new Error();
      setDone(true);
    } catch {
      setError("خطا در ثبت — دوباره تلاش کنید");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSheet title="درخواست صادرات" onClose={() => router.push("/")}>
      {done ? (
        <div className="space-y-4 py-8 text-center">
          <span className="text-5xl">🚢</span>
          <p className="text-lg font-bold text-ink">درخواست صادرات ثبت شد</p>
          <p className="text-sm leading-6 text-ink-secondary">
            کارشناسان صادرات شهر ساختمانی جهت هماهنگی جزئیات (کنتینر، ترانزیت، اسناد گمرکی)
            با شما تماس می‌گیرند.
          </p>
          <PrimaryButton onClick={() => router.push("/")} className="h-12 w-full">
            بازگشت
          </PrimaryButton>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-center text-sm leading-6 text-ink-secondary">
            صادرات سیمان و مصالح به کشورهای همسایه — کارخانه‌های طرف قرارداد ما آماده
            صدور فاکتور صادراتی و بارگیری کنتینری هستند.
          </p>

          {/* عمده/خورده — اولین فیلد */}
          <div className="flex rounded-2xl bg-field p-1">
            {(["عمده", "خورده"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setSaleType(t)}
                className={`h-10 flex-1 rounded-xl text-sm font-bold transition-all ${
                  saleType === t ? "bg-white text-brand shadow" : "text-ink-secondary"
                }`}
              >
                {t === "عمده" ? "صادرات عمده" : "صادرات خورده"}
              </button>
            ))}
          </div>

          <Field label="کالای درخواستی" placeholder="سیمان پورتلند تیپ ۲ — پاکتی" value={product} onChange={(e) => setProduct(e.target.value)} />
          <Field label="تناژ / مقدار" dir="ltr" inputMode="numeric" placeholder="500 (تن)" value={qty} onChange={(e) => setQty(e.target.value)} />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-2 block text-right text-sm text-ink-secondary">کشور مقصد :</label>
              <select value={country} onChange={(e) => setCountry(e.target.value)} className="h-12 w-full rounded-2xl bg-field px-4 text-sm text-ink outline-none">
                {["عراق", "افغانستان", "امارات", "عمان", "قطر", "سایر"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <Field label="گمرک / مرز خروج" placeholder="بصره / دوغارون..." value={port} onChange={(e) => setPort(e.target.value)} />
          </div>

          <Field label="نام شرکت / شخص حقیقی" value={company} onChange={(e) => setCompany(e.target.value)} />
          <Field label="شماره همراه / واتساپ" dir="ltr" inputMode="numeric" placeholder="00964..." value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Field label="توضیحات تکمیلی" placeholder="زمان‌بندی بارگیری، زبان فاکتور..." value={desc} onChange={(e) => setDesc(e.target.value)} />

          {error && <p className="text-sm text-danger">{error}</p>}
          <PrimaryButton onClick={submit} loading={busy} className="h-12 w-full">
            ثبت درخواست صادرات
          </PrimaryButton>
        </div>
      )}
    </AuthSheet>
  );
}
