"use client";

import { useState } from "react";
import { AccountShell } from "@/features/account/AccountShell";
import { Field } from "@/components/auth/AuthKit";
import { ProvinceCityFields } from "@/components/molecules/ProvinceCityFields";
import type { ProvinceCityValue } from "@/lib/iran-locations/types";

/**
 * Addresses per Figma «adresses» + «new-addrerss»/«edit-addrerss»:
 * address cards list + add/edit sheet (province/city selects per mobile overlays).
 */
interface Address {
  id: number;
  title: string;
  receiver: string;
  phone: string;
  province: string;
  city: string;
  detail: string;
  postal_code?: string;
}

const DEMO: Address[] = [
  {
    id: 1,
    title: "منزل",
    receiver: "مجتبی افتخاری",
    phone: "09171234567",
    province: "بوشهر",
    city: "بوشهر",
    detail: "بلوار خلیج فارس، نبش کوچه ۲۴، پلاک ۱۲",
    postal_code: "7518934567",
  },
];

export default function AddressesPage() {
  const [list, setList] = useState<Address[]>(DEMO);
  const [editing, setEditing] = useState<Address | null>(null);
  const [open, setOpen] = useState(false);
  const [loc, setLoc] = useState<ProvinceCityValue>({
    provinceId: null,
    provinceName: "",
    cityName: "",
    cityId: null,
  });

  const startNew = () => {
    setEditing({
      id: 0,
      title: "",
      receiver: "",
      phone: "",
      province: "",
      city: "",
      detail: "",
    });
    setLoc({ provinceId: null, provinceName: "", cityName: "", cityId: null });
    setOpen(true);
  };

  const save = () => {
    if (!editing) return;
    const merged: Address = {
      ...editing,
      province: loc.provinceName.trim(),
      city: loc.cityName.trim(),
    };
    setList((l) =>
      editing.id ? l.map((a) => (a.id === editing.id ? merged : a)) : [...l, { ...merged, id: Date.now() }],
    );
    setOpen(false);
  };

  const remove = (id: number) => setList((l) => l.filter((a) => a.id === id));

  async function startEdit(a: Address) {
    setEditing(a);
    // پر کردن نام‌ها و یافتن id استان برای لیست شهرها
    const { findProvinceByName } = await import("@/lib/iran-locations");
    const p = await findProvinceByName(a.province);
    setLoc({
      provinceId: p?.id ?? null,
      provinceName: a.province,
      cityName: a.city,
      cityId: null,
    });
    setOpen(true);
  }

  return (
    <AccountShell>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-ink-secondary">آدرس‌های من</h1>
        <button
          onClick={startNew}
          className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark"
        >
          + افزودن آدرس
        </button>
      </div>

      <div className="space-y-3">
        {list.map((a) => (
          <div key={a.id} className="rounded-2xl bg-white p-5 shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
            <div className="mb-2 flex items-center justify-between">
              <span className="badge-center rounded-full bg-field px-3 py-1 text-xs font-bold text-brand">{a.title}</span>
              <div className="flex gap-2 text-xs font-bold">
                <button
                  onClick={() => {
                    void startEdit(a);
                  }}
                  className="text-brand hover:underline"
                >
                  ویرایش
                </button>
                <button onClick={() => remove(a.id)} className="text-danger hover:underline">
                  حذف
                </button>
              </div>
            </div>
            <p className="mb-1 text-sm text-ink">
              گیرنده: <span className="font-bold">{a.receiver}</span> — <span className="num">{a.phone}</span>
            </p>
            <p className="text-sm leading-6 text-ink-secondary">
              {a.province}، {a.city}، {a.detail}
              {a.postal_code && (
                <>
                  {" "}
                  — کد پستی: <span className="num">{a.postal_code}</span>
                </>
              )}
            </p>
          </div>
        ))}
      </div>

      {/* add/edit sheet */}
      {open && editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
          <div className="absolute inset-0 cursor-pointer bg-black/70" onClick={() => setOpen(false)} />
          <div className="no-scrollbar relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-white p-6 md:rounded-[28px]">
            <h2 className="mb-5 text-center font-display text-2xl text-title-indigo">
              {editing.id ? "ویرایش آدرس" : "آدرس جدید"}
            </h2>

            <div className="space-y-3">
              <Field label="عنوان آدرس" placeholder="منزل / محل کار" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
              <Field label="نام گیرنده" value={editing.receiver} onChange={(e) => setEditing({ ...editing, receiver: e.target.value })} />
              <Field label="شماره همراه" dir="ltr" inputMode="numeric" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />

              <div className="[&_label]:text-right [&_label]:text-sm [&_label]:text-ink-secondary">
                <ProvinceCityFields value={loc} onChange={setLoc} />
              </div>

              <Field label="آدرس کامل" value={editing.detail} onChange={(e) => setEditing({ ...editing, detail: e.target.value })} />
              <Field label="کد پستی (اختیاری)" dir="ltr" inputMode="numeric" value={editing.postal_code ?? ""} onChange={(e) => setEditing({ ...editing, postal_code: e.target.value })} />

              <div className="flex items-center justify-between gap-3 pt-2">
                <button onClick={save} className="h-12 flex-1 rounded-2xl bg-success text-sm font-bold text-white hover:opacity-90">
                  ذخیره
                </button>
                <button onClick={() => setOpen(false)} className="h-12 flex-1 rounded-2xl bg-ink-faint text-sm font-bold text-white hover:opacity-90">
                  انصراف
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AccountShell>
  );
}
