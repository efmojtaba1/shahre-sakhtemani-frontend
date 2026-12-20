"use client";

import { useState } from "react";
import { AdminCarriersPanel } from "@/components/organisms/admin/AdminCarriersPanel";
import { AdminFreightPanel } from "@/components/organisms/admin/AdminFreightPanel";
import { AdminManifestsPanel } from "@/components/organisms/admin/AdminManifestsPanel";

const TABS = [
  { id: "carriers", label: "شرکت‌های حمل" },
  { id: "manifests", label: "مانیفست‌ها" },
  { id: "freight", label: "حمل سنگین" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/**
 * مرکز درگاه حمل: حساب/سرویس شرکت‌های حمل، مانیفست تحویل و درخواست‌های
 * حمل سنگین (باربری/کامیون). تب‌ها در URL ذخیره نمی‌شوند تا صفحه ساده بماند.
 */
export function AdminShippingGatewayPanel() {
  const [tab, setTab] = useState<TabId>("carriers");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            aria-pressed={tab === item.id}
            className={`h-10 cursor-pointer rounded-xl border px-4 text-sm font-dana transition-colors ${
              tab === item.id
                ? "border-orange-300 bg-orange-300/15 text-orange-500 dark:text-orange-200"
                : "border-gray-200 text-zinc-600 hover:border-orange-300/50 dark:border-white/20 dark:text-gray-300"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "carriers" && <AdminCarriersPanel />}
      {tab === "manifests" && <AdminManifestsPanel />}
      {tab === "freight" && <AdminFreightPanel />}
    </div>
  );
}
