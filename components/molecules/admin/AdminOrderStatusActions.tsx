"use client";

import { useState } from "react";
import { AdminOrderTrackingModal } from "@/components/molecules/admin/AdminOrderTrackingModal";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useUpdateAdminOrderStatus } from "@/hooks/queries/use-admin-panel";
import {
  adminActionGrowClass,
  adminTableActionsRowClass,
} from "@/lib/admin-action-button-styles";
import {
  adminOrderActionClassForTargetStatus,
  adminOrderStatusActionLabel,
  availableOrderStatusActions,
} from "@/lib/admin-order-status";
import type { OrderStatus } from "@/types/models";

interface AdminOrderStatusActionsProps {
  orderId: number;
  status: OrderStatus;
  onError?: (message: string) => void;
  onSuccess?: (nextStatus: OrderStatus) => void;
}

export function AdminOrderStatusActions({
  orderId,
  status,
  onError,
  onSuccess,
}: AdminOrderStatusActionsProps) {
  const { t } = useLocale();
  const updateStatus = useUpdateAdminOrderStatus();
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const actions = availableOrderStatusActions(status);

  async function applyStatus(
    nextStatus: OrderStatus,
    trackingCode?: string
  ) {
    try {
      await updateStatus.mutateAsync({
        orderId,
        status: nextStatus,
        trackingCode,
      });
      onSuccess?.(nextStatus);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : t("common.error"));
    }
  }

  async function handleStatusChange(
    e: React.MouseEvent,
    nextStatus: OrderStatus
  ) {
    e.stopPropagation();
    if (updateStatus.isPending) return;

    if (nextStatus === "shipped") {
      setTrackingModalOpen(true);
      return;
    }

    await applyStatus(nextStatus);
  }

  async function handleTrackingSubmit(trackingCode: string) {
    if (updateStatus.isPending) return;

    try {
      await updateStatus.mutateAsync({
        orderId,
        status: "shipped",
        trackingCode,
      });
      setTrackingModalOpen(false);
      onSuccess?.("shipped");
    } catch (err) {
      onError?.(err instanceof Error ? err.message : t("common.error"));
    }
  }

  return (
    <>
      <div className={adminTableActionsRowClass(false)}>
        {actions.map((nextStatus) => (
          <button
            key={nextStatus}
            type="button"
            disabled={updateStatus.isPending}
            onClick={(e) => handleStatusChange(e, nextStatus)}
            className={`${adminOrderActionClassForTargetStatus(nextStatus)} ${adminActionGrowClass(false)}`}
          >
            {adminOrderStatusActionLabel(nextStatus, t)}
          </button>
        ))}
      </div>

      <AdminOrderTrackingModal
        open={trackingModalOpen}
        isSubmitting={updateStatus.isPending}
        onClose={() => {
          if (!updateStatus.isPending) setTrackingModalOpen(false);
        }}
        onSubmit={handleTrackingSubmit}
      />
    </>
  );
}
