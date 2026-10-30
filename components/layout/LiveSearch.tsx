"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/client";
import { formatPrice } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

/**
 * Live search per UX doc (line 201): typing → product suggestions dropdown
 * under the search box (debounced 300ms, GET /shop/products?search=).
 * Mobile: full-width results; Enter → /products?search=.
 */
interface Suggestion {
  id: number;
  name?: string;
  title?: string;
  slug?: string;
  image?: { url: string } | string | null;
  final_price?: number | string;
}

export function LiveSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // ریست/آماده‌سازی وضعیت با تغییر عبارت — در فاز رندر (جایگزین setStateهای effect قبلی)
  const [prevQ, setPrevQ] = useState(q);
  if (prevQ !== q) {
    setPrevQ(q);
    if (q.trim().length < 2) {
      setResults([]);
      setOpen(false);
    } else {
      setBusy(true);
    }
  }

  // debounce live search
  useEffect(() => {
    if (q.trim().length < 2) return;
    timer.current = setTimeout(async () => {
      try {
        const res = await api
          .get("/shop/products", { params: { search: q.trim(), per_page: 6 } })
          .then((r) => r.data);
        setResults(res?.data ?? []);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setBusy(false);
      }
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [q]);

  // close on outside click
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const go = () => {
    if (!q.trim()) return;
    setOpen(false);
    router.push(`/products?search=${encodeURIComponent(q.trim())}`);
  };

  const img = (s: Suggestion) =>
    typeof s.image === "string" ? s.image : s.image?.url ?? "/images/cement/Saveh-portland-T2.webp";

  return (
    <div ref={boxRef} className="relative flex-1">
      {/* input row inside white pill (existing design) */}
      <div className="flex h-8 flex-1 items-center gap-1.5 md:h-10 md:gap-2">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#70708F" strokeWidth="2" className="md:hidden">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#70708F" strokeWidth="2" className="hidden md:block">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          onKeyDown={(e) => e.key === "Enter" && go()}
          placeholder="جست و جوی محصولات عمده..."
          className="w-full bg-transparent text-[11px] text-ink outline-none placeholder:text-ink-muted md:text-sm"
        />
        {q && (
          <button onClick={go} aria-label="جستجو" className="shrink-0 rounded-lg bg-field px-2 py-1 text-[10px] font-bold text-brand md:hidden">
            جستجو
          </button>
        )}
      </div>

      {/* suggestions dropdown */}
      <div
        className={cn(
          "absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl bg-white shadow-2xl transition-all",
          open && (results.length > 0 || busy) ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        {busy && results.length === 0 ? (
          <p className="px-4 py-4 text-center text-xs text-ink-muted">در حال جستجو...</p>
        ) : (
          <>
            {results.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setOpen(false);
                  router.push(`/products/${s.slug ?? s.id}`);
                }}
                className="flex w-full items-center gap-3 border-b border-border-subtle/40 px-4 py-2.5 text-right transition-colors hover:bg-surface-muted"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(s)} alt="" className="size-10 shrink-0 rounded-lg object-contain" />
                <span className="flex-1 truncate text-xs font-medium text-ink">
                  {s.name ?? s.title}
                </span>
                <span className="num shrink-0 text-[11px] font-bold text-brand">
                  {formatPrice(Number(s.final_price ?? 0))}
                </span>
              </button>
            ))}
            <button
              onClick={go}
              className="w-full bg-surface-muted px-4 py-2.5 text-center text-xs font-bold text-brand hover:bg-field"
            >
              مشاهده همه نتایج «{q}»
            </button>
          </>
        )}
      </div>
    </div>
  );
}
