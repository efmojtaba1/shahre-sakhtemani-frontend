"use client";

import { useState } from "react";
import { AiAssistant } from "@/features/ai/AiAssistant";

/**
 * محاسبه‌گر مصالح per UX doc pain-points (محاسبه مقدار):
 * متراژ پروژه → تعداد کیسه سیمان / مترمکعب بتن / تعداد سفال و آجر.
 * Neither سیمانو nor سیوان‌لند has it — SEO magnet + differentiator.
 * Formulas: industry rules-of-thumb (قابل تنظیم توسط بک‌اند).
 */
type Calc = "concrete" | "wall" | "plaster";

const CALCS: { key: Calc; label: string; icon: string }[] = [
  { key: "concrete", label: "بتن و سیمان فونداسیون", icon: "🏗️" },
  { key: "wall", label: "دیوارچینی (سفال/بلوک)", icon: "🧱" },
  { key: "plaster", label: "گچ و سیمان نازک‌کاری", icon: "🖌️" },
];

export function MaterialCalculator() {
  const [calc, setCalc] = useState<Calc>("concrete");
  const [area, setArea] = useState("");
  const [thickness, setThickness] = useState("30");
  const [result, setResult] = useState<Record<string, string> | null>(null);

  const compute = () => {
    const a = Number(area.replace(/[^\d.]/g, ""));
    if (!a || a <= 0) return;
    const t = Number(thickness) || 30;

    if (calc === "concrete") {
      // فونداسیون: حجم = سطح × ضخامت(cm)/100 ; هر m³ بتن = ۳۵۰kg سیمان ≈ ۷ کیسه
      const volume = (a * t) / 100;
      const bags = Math.ceil((volume * 350) / 50);
      setResult({
        "حجم بتن موردنیاز": `${volume.toFixed(1)} مترمکعب`,
        "سیمان لازم": `${bags.toLocaleString("en-US")} کیسه ۵۰ کیلویی`,
        "شن و ماسه (حدود)": `${(volume * 0.5).toFixed(1)} مترمکعب`,
        "پیشنهاد": bags >= 200 ? "خرید عمده (کامیون تک) — تماس برای قیمت" : "خرید پاکتی از فروشگاه",
      });
    } else if (calc === "wall") {
      // هر m² دیوار ۱۰cm: ۸.۳ سفال تیغه ۱۰ / بلوک: ۱۲.۵ عدد در m²; ملات: ۲۵kg سیمان در m³ ملات
      const blocks = Math.ceil(a * 8.3);
      const mortarBags = Math.ceil((a * 0.02 * 320) / 50);
      setResult({
        "سفال تیغه ۱۰ لازم": `${blocks.toLocaleString("en-US")} عدد`,
        "سیمان ملات": `${mortarBags.toLocaleString("en-US")} کیسه`,
        "مقدار ملات": `${(a * 0.02).toFixed(1)} مترمکعب`,
        "پیشنهاد": "۵٪ اضافه برای شکستگی در نظر بگیرید",
      });
    } else {
      // نازک‌کاری: هر m² گچ‌کاری ۱۰-۱۲kg گچ (دو لایه)؛ سیمان‌کاری ۱۵kg
      const plasterKg = a * 11;
      const bags = Math.ceil(plasterKg / 30);
      const cementBags = Math.ceil((a * 6) / 50);
      setResult({
        "گچ لازم": `${bags.toLocaleString("en-US")} کیسه ۳۰ کیلویی`,
        "سیمان لایه زیرکار (سیمان‌کاری)": `${cementBags.toLocaleString("en-US")} کیسه`,
        "مجموع وزن": `${Math.ceil(plasterKg / 1000).toLocaleString("en-US")} تن تقریبی`,
        "پیشنهاد": "گچ سفید ساختمانی سمنان — موجود در فروشگاه",
      });
    }
  };

  return (
    <section className="md:mx-auto md:max-w-[1440px] px-4 pb-8">
      <div className="rounded-3xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)] md:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink-secondary md:text-xl">
            🧮 محاسبه‌گر مصالح پروژه
          </h2>
          <span className="rounded-full bg-success/10 px-3 py-1 text-[10px] font-bold text-success">
            رایگان — فقط در شهر ساختمانی
          </span>
        </div>

        {/* calc type tabs */}
        <div className="mb-5 flex flex-wrap gap-2">
          {CALCS.map((c) => (
            <button
              key={c.key}
              onClick={() => {
                setCalc(c.key);
                setResult(null);
              }}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                calc === c.key
                  ? "bg-brand text-white"
                  : "bg-field text-ink-secondary hover:bg-surface-lavender"
              }`}
            >
              {c.icon} {c.label}
            </button>
          ))}
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {/* inputs */}
          <div className="space-y-3">
            <div>
              <label className="mb-2 block text-right text-sm text-ink-secondary">
                {calc === "concrete" ? "مساحت فونداسیون (متر مربع) :" : calc === "wall" ? "متراژ دیوار (متر مربع) :" : "متراژ نازک‌کاری (متر مربع) :"}
              </label>
              <input
                value={area}
                onChange={(e) => setArea(e.target.value)}
                inputMode="decimal"
                dir="ltr"
                placeholder="120"
                className="h-12 w-full rounded-2xl bg-field px-5 text-left text-base font-medium text-brand outline-none focus:bg-field-focus"
              />
            </div>
            {calc === "concrete" && (
              <div>
                <label className="mb-2 block text-right text-sm text-ink-secondary">ضخامت (سانتی‌متر) :</label>
                <select
                  value={thickness}
                  onChange={(e) => setThickness(e.target.value)}
                  className="h-12 w-full rounded-2xl bg-field px-4 text-sm text-ink outline-none"
                >
                  {["20", "25", "30", "40", "50", "60", "80", "100"].map((t) => (
                    <option key={t} value={t}>{t} سانتی‌متر</option>
                  ))}
                </select>
              </div>
            )}
            <button
              onClick={compute}
              className="h-12 w-full rounded-2xl bg-brand font-bold text-white transition-colors hover:bg-brand-dark"
            >
              محاسبه کن
            </button>
            <p className="text-[10px] leading-4 text-ink-muted">
              * اعداد تقریبی و بر اساس ضرایب متعارف صنعت است — برای سفارش دقیق با کارشناسان ما تماس بگیرید.
            </p>
          </div>

          {/* result */}
          <div className="flex items-center justify-center rounded-2xl bg-surface-muted p-5">
            {result ? (
              <dl className="w-full space-y-3">
                {Object.entries(result).map(([k, v], i) => (
                  <div
                    key={k}
                    className={`flex items-center justify-between rounded-xl px-4 py-3 ${
                      i === Object.keys(result).length - 1
                        ? "bg-brand/5 text-xs text-brand"
                        : "bg-white text-sm shadow-sm"
                    }`}
                  >
                    <span className={i === Object.keys(result).length - 1 ? "" : "num font-bold text-ink"}>{v}</span>
                    <span className="text-ink-secondary">{k} :</span>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-center text-sm text-ink-muted">
                متراژ پروژه را وارد کنید
                <br />
                تا مقدار دقیق مصالح را محاسبه کنیم
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
