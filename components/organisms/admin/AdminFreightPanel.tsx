"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { Input } from "@/components/atoms/Input";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { toApiError } from "@/lib/api/client";
import {
  useAdminFreightRequests,
  useCreateFreightRequest,
  useFreightTransition,
  type AdminFreightAction,
} from "@/hooks/queries/use-admin-carriers";

const CARD = "rounded-2xl border border-gray-100 p-3 dark:border-white/10";
const SELECT =
  "h-11 w-full cursor-pointer rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";
const PRIMARY =
  "h-11 cursor-pointer rounded-xl bg-orange-500 px-4 text-sm font-dana text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50";
const SECONDARY =
  "h-9 cursor-pointer rounded-xl border border-gray-200 px-3 text-xs font-dana text-zinc-600 transition-colors hover:border-orange-300 hover:text-orange-500 disabled:opacity-50 dark:border-white/20 dark:text-gray-300";
const STATUS_STYLE: Record<string, string> = {
  requested: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  quoted: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  confirmed: "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  assigned: "bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
  in_transit: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  delivered: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  canceled: "bg-gray-100 text-gray-500 dark:bg-white/10",
};

/** اکشن‌های مجاز هر وضعیت — آینه چرخه FreightRequestStatus در بک‌اند */
const NEXT_ACTIONS: Record<string, AdminFreightAction[]> = {
  requested: ["quote", "cancel"],
  quoted: ["confirm", "cancel"],
  confirmed: ["assign", "cancel"],
  assigned: ["in_transit", "cancel"],
  in_transit: ["delivered"],
};

const ACTION_LABEL: Record<AdminFreightAction, string> = {
  quote: "ثبت کرایه",
  confirm: "تایید کرایه",
  assign: "تخصیص راننده",
  in_transit: "شروع حمل",
  delivered: "تحویل شد",
  cancel: "لغو",
};

export function AdminFreightPanel() {
  const { data, isLoading } = useAdminFreightRequests();
  const requests = data?.requests ?? [];
  const createFreight = useCreateFreightRequest();
  const transition = useFreightTransition();

  const [form, setForm] = useState({
    order_id: "",
    weight_kg: "",
    volume_m3: "",
    vehicle_type: "",
    is_postpaid: false,
    notes: "",
  });
  const [openId, setOpenId] = useState<number | null>(null);
  const [actionForm, setActionForm] = useState({
    action: "quote" as AdminFreightAction,
    quoted_price: 0,
    carrier_name: "",
    waybill_number: "",
    driver_name: "",
    driver_phone: "",
  });

  async function submitCreate() {
    if (!form.order_id.trim()) return toast.error("شناسه سفارش الزامی است.");
    if (!form.weight_kg.trim()) return toast.error("وزن بار الزامی است.");
    try {
      await createFreight.mutateAsync({
        order_id: Number(form.order_id),
        weight_kg: Number(form.weight_kg),
        volume_m3: form.volume_m3 ? Number(form.volume_m3) : null,
        vehicle_type: form.vehicle_type.trim() || null,
        is_postpaid: form.is_postpaid,
        notes: form.notes.trim() || null,
      });
      toast.success("درخواست حمل سنگین ثبت شد.");
      setForm({ order_id: "", weight_kg: "", volume_m3: "", vehicle_type: "", is_postpaid: false, notes: "" });
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  }

  async function submitAction(id: number) {
    try {
      await transition.mutateAsync({
        id,
        body: {
          action: actionForm.action,
          quoted_price: actionForm.action === "quote" ? actionForm.quoted_price : null,
          carrier_name: actionForm.carrier_name.trim() || null,
          waybill_number: actionForm.waybill_number.trim() || null,
          driver_name: actionForm.driver_name.trim() || null,
          driver_phone: actionForm.driver_phone.trim() || null,
        },
      });
      toast.success("وضعیت درخواست حمل به‌روز شد.");
      setOpenId(null);
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className={CARD}>
        <p className="mb-2 text-sm font-dana-medium text-zinc-700 dark:text-white">
          درخواست حمل سنگین / باربری
        </p>
        <div className="grid gap-2 lg:grid-cols-4">
          <Input label="شناسه سفارش" value={form.order_id} dir="ltr" inputMode="numeric" fillHeight placeholder="1234"
            onChange={(e) => setForm({ ...form, order_id: e.target.value.replace(/\D/g, "") })} />
          <Input label="وزن بار (kg)" value={form.weight_kg} dir="ltr" inputMode="decimal" fillHeight
            onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} />
          <Input label="حجم (m³)" value={form.volume_m3} dir="ltr" inputMode="decimal" fillHeight
            onChange={(e) => setForm({ ...form, volume_m3: e.target.value })} />
          <Input label="نوع خودرو" value={form.vehicle_type} fillHeight placeholder="کامیون تک، نیسان…"
            onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} />
          <div className="lg:col-span-3">
            <Input label="توضیحات" value={form.notes} fillHeight
              onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex items-end gap-3">
            <label className="flex h-11 items-center gap-2 text-sm font-dana">
              <input type="checkbox" checked={form.is_postpaid}
                onChange={(e) => setForm({ ...form, is_postpaid: e.target.checked })} /> پس‌کرایه
            </label>
            <button type="button" className={PRIMARY} disabled={createFreight.isPending} onClick={submitCreate}>
              {createFreight.isPending ? "در حال ثبت…" : "ثبت درخواست"}
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm font-dana text-gray-500">در حال بارگذاری…</p>
      ) : requests.length === 0 ? (
        <p className={CARD + " text-sm font-dana text-gray-500"}>درخواست حملی ثبت نشده است.</p>
      ) : (
        requests.map((request) => {
          const actions = NEXT_ACTIONS[request.status] ?? [];
          return (
            <div key={request.id} className={CARD}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-sm font-dana">
                  <span className="text-xs text-gray-400">#{request.id}</span>
                  <span className="font-morabba-medium text-zinc-700 dark:text-white">
                    سفارش {request.order_number ?? request.order_id}
                  </span>
                  <span className={`rounded-lg px-2 py-0.5 text-xs ${STATUS_STYLE[request.status] ?? ""}`}>
                    {request.status_label ?? request.status}
                  </span>
                  <span className="text-xs text-gray-500">
                    {request.weight_kg} kg{request.volume_m3 ? ` · ${request.volume_m3} m³` : ""}
                    {request.vehicle_type ? ` · ${request.vehicle_type}` : ""}
                  </span>
                  {request.quoted_price != null && (
                    <span className="text-xs text-gray-500">کرایه: {request.quoted_price} تومان</span>
                  )}
                  {request.carrier_name && <span className="text-xs text-gray-500">{request.carrier_name}</span>}
                  {request.waybill_number && (
                    <span dir="ltr" className="text-xs text-gray-500">بارنامه: {request.waybill_number}</span>
                  )}
                </div>
                {actions.length > 0 && openId !== request.id && (
                  <button type="button" className={SECONDARY}
                    onClick={() => { setOpenId(request.id); setActionForm((prev) => ({ ...prev, action: actions[0] })); }}>
                    تغییر وضعیت
                  </button>
                )}
              </div>

              {openId === request.id && (
                <div className="mt-2 rounded-xl bg-gray-50 p-2 dark:bg-white/5">
                  <div className="grid gap-2 lg:grid-cols-4">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-dana-medium">عملیات</span>
                      <SelectMenu value={actionForm.action} className={SELECT}
                        onChange={(next) => setActionForm({ ...actionForm, action: next as AdminFreightAction })}
                        options={actions.map((a) => ({ value: a, label: ACTION_LABEL[a] }))} />
                    </label>
                    {actionForm.action === "quote" && (
                      <MoneyInput label="کرایه اعلامی" value={actionForm.quoted_price} labelAlign="start"
                        compact showUnitAdornment={false}
                        onChange={(next) => setActionForm({ ...actionForm, quoted_price: next })} />
                    )}
                    {(actionForm.action === "quote" || actionForm.action === "confirm") && (
                      <Input label="نام باربری" value={actionForm.carrier_name} fillHeight
                        onChange={(e) => setActionForm({ ...actionForm, carrier_name: e.target.value })} />
                    )}
                    {actionForm.action === "assign" && (
                      <>
                        <Input label="نام راننده" value={actionForm.driver_name} fillHeight
                          onChange={(e) => setActionForm({ ...actionForm, driver_name: e.target.value })} />
                        <Input label="تلفن راننده" value={actionForm.driver_phone} dir="ltr" fillHeight
                          onChange={(e) => setActionForm({ ...actionForm, driver_phone: e.target.value })} />
                      </>
                    )}
                    {(actionForm.action === "assign" || actionForm.action === "confirm") && (
                      <Input label="شماره بارنامه" value={actionForm.waybill_number} dir="ltr" fillHeight
                        onChange={(e) => setActionForm({ ...actionForm, waybill_number: e.target.value })} />
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button type="button" className={PRIMARY} disabled={transition.isPending}
                      onClick={() => submitAction(request.id)}>
                      {transition.isPending ? "در حال ثبت…" : "ثبت"}
                    </button>
                    <button type="button" className={SECONDARY} onClick={() => setOpenId(null)}>انصراف</button>
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
