"use client";

import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { toApiError } from "@/lib/api/client";
import { useAdminShipments } from "@/hooks/queries/use-admin-panel";
import {
  useAdminCarriers,
  useAdminManifests,
  useCreateManifest,
  useManifestAction,
} from "@/hooks/queries/use-admin-carriers";

const CARD = "rounded-2xl border border-gray-100 p-3 dark:border-white/10";
const SELECT =
  "h-11 w-full cursor-pointer rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";
const PRIMARY =
  "h-11 cursor-pointer rounded-xl bg-orange-500 px-4 text-sm font-dana text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50";
const SECONDARY =
  "h-9 cursor-pointer rounded-xl border border-gray-200 px-3 text-xs font-dana text-zinc-600 transition-colors hover:border-orange-300 hover:text-orange-500 disabled:opacity-50 dark:border-white/20 dark:text-gray-300";
const STATUS_STYLE: Record<string, string> = {
  open: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  closed: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  handed_over: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  canceled: "bg-gray-100 text-gray-500 dark:bg-white/10",
};

/** مانیفست تحویل مرسولات به شرکت حمل: ساخت، بستن، تحویل و دانلود CSV. */
export function AdminManifestsPanel() {
  const { data: manifestData, isLoading } = useAdminManifests();
  const manifests = manifestData?.manifests ?? [];
  const { data: carrierData } = useAdminCarriers();
  const accounts = carrierData?.accounts ?? [];
  const { data: shipments = [] } = useAdminShipments();

  const createManifest = useCreateManifest();
  const manifestAction = useManifestAction();

  const [accountId, setAccountId] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number[]>([]);

  const filteredShipments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shipments
      .filter((s) => !q || String(s.tracking ?? "").toLowerCase().includes(q) || String(s.id) === q)
      .slice(0, 50);
  }, [shipments, search]);

  async function submit() {
    if (!accountId) return toast.error("شرکت حمل را انتخاب کنید.");
    if (selected.length === 0) return toast.error("حداقل یک مرسوله انتخاب کنید.");
    try {
      await createManifest.mutateAsync({ carrier_account_id: Number(accountId), shipment_ids: selected });
      toast.success("مانیفست ساخته شد.");
      setSelected([]);
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  }

  function act(id: number, action: "close" | "handover" | "cancel") {
    manifestAction.mutate(
      { id, action },
      {
        onSuccess: () => toast.success("وضعیت مانیفست به‌روز شد."),
        onError: (err) => toast.error(toApiError(err).message),
      }
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className={CARD}>
        <p className="mb-2 text-sm font-dana-medium text-zinc-700 dark:text-white">ساخت مانیفست جدید</p>
        <div className="grid gap-2 lg:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">شرکت حمل</span>
            <SelectMenu value={accountId} className={SELECT} onChange={setAccountId}
              options={[{ value: "", label: "انتخاب کنید" },
                ...accounts.filter((a) => a.is_active).map((a) => ({ value: String(a.id), label: a.name }))]} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">جستجوی مرسوله (کد رهگیری)</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              className="h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana outline-none focus:border-orange-300 dark:border-white/20 dark:bg-zinc-800 dark:text-white" />
          </label>
        </div>
        <div className="mt-2 max-h-52 overflow-y-auto rounded-xl border border-gray-100 p-1.5 dark:border-white/10">
          {filteredShipments.length === 0 ? (
            <p className="p-2 text-xs font-dana text-gray-400">مرسوله‌ای یافت نشد.</p>
          ) : (
            filteredShipments.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-dana hover:bg-orange-50 dark:hover:bg-white/5">
                <input type="checkbox" checked={selected.includes(s.id)}
                  onChange={(e) =>
                    setSelected((prev) => e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id))
                  } />
                <span dir="ltr" className="font-mono">{s.tracking ?? `#${s.id}`}</span>
                <span className="text-gray-400">{s.status ?? ""}</span>
              </label>
            ))
          )}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <button type="button" className={PRIMARY} disabled={createManifest.isPending} onClick={submit}>
            {createManifest.isPending ? "در حال ساخت…" : `ساخت مانیفست (${selected.length})`}
          </button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm font-dana text-gray-500">در حال بارگذاری…</p>
      ) : manifests.length === 0 ? (
        <p className={CARD + " text-sm font-dana text-gray-500"}>مانیفستی ثبت نشده است.</p>
      ) : (
        manifests.map((manifest) => (
          <div key={manifest.id} className={CARD}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-sm font-dana">
                <span className="font-morabba-medium text-zinc-700 dark:text-white">{manifest.number}</span>
                <span className="text-gray-500">{manifest.carrier_name}</span>
                <span className={`rounded-lg px-2 py-0.5 text-xs ${STATUS_STYLE[manifest.status] ?? ""}`}>
                  {manifest.status_label ?? manifest.status}
                </span>
                <span className="text-xs text-gray-400">
                  {manifest.shipment_count} مرسوله · {manifest.total_weight_kg} kg
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {manifest.status === "open" && (
                  <button type="button" className={SECONDARY} onClick={() => act(manifest.id, "close")}>بستن</button>
                )}
                {manifest.status === "closed" && (
                  <button type="button" className={SECONDARY} onClick={() => act(manifest.id, "handover")}>تحویل به شرکت</button>
                )}
                {(manifest.status === "open" || manifest.status === "closed") && (
                  <button type="button" className={SECONDARY} onClick={() => act(manifest.id, "cancel")}>لغو</button>
                )}
                <a className={SECONDARY} href={`/backend/admin/manifests/${manifest.id}/download`} target="_blank" rel="noreferrer">
                  دانلود CSV
                </a>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
