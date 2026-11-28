"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import {
  useAdminPermissionsList,
  useAdminRoles,
  useUpdateAdminRole,
} from "@/hooks/queries/use-admin-roles";
import { focusInlineEditInput } from "@/lib/admin-inline-edit";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { MockRole } from "@/data/mock-panel-data";

const PAGE_STACK_CLASS =
  "flex min-h-0 flex-col gap-3 max-lg:min-h-0 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-border-subtle lg:bg-white lg:p-3 dark:lg:border-white/10 dark:lg:bg-zinc-900";

const PANEL_RING_CLASS =
  "flex min-h-0 flex-1 flex-col gap-3 overflow-hidden rounded-2xl border border-gray-100 p-4 dark:border-white/10";

const ROLE_LABEL_READONLY_CLASS =
  "flex min-h-[42px] min-w-0 flex-1 items-center rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-dana text-zinc-700 dark:border-white/20 dark:text-white";

const ROLE_LABEL_INPUT_CLASS =
  "min-w-0 flex-1 rounded-xl border border-gray-200 bg-transparent px-4 py-2.5 text-sm font-dana text-zinc-700 outline-none focus:border-orange-300/60 focus:ring-1 focus:ring-orange-300/20 dark:border-white/20 dark:text-white";

const EDIT_LABEL_BTN_CLASS =
  "inline-flex h-[42px] w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-orange-300/40 text-orange-300 transition-all hover:border-orange-300/55 hover:text-orange-400 dark:border-orange-300/25 dark:text-orange-200 dark:hover:text-orange-100";

const SECONDARY_ACTION_CLASS =
  "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-orange-300/40 px-3 py-2 text-sm font-dana text-orange-300 transition-all hover:border-orange-300/55 hover:text-orange-400 dark:border-orange-300/25 dark:text-orange-200 dark:hover:text-orange-100";

interface AdminRolePermissionsPanelProps {
  roleId: number;
  onBack: () => void;
  onAddPermission?: () => void;
}

export function AdminRolePermissionsPanel({
  roleId,
  onBack,
  onAddPermission,
}: AdminRolePermissionsPanelProps) {
  const { t } = useLocale();
  const { data: roles = [] } = useAdminRoles();
  const { data: permsData, isLoading: permsLoading } =
    useAdminPermissionsList();
  // دیفالت `= []` حین لود در هر رندر آرایهٔ جدید می‌ساخت و مقایسهٔ هویتی
  // permissions در سینک حین رندر را به حلقهٔ بی‌نهایت می‌کشید.
  const permissions = useMemo(() => permsData ?? [], [permsData]);
  const updateRole = useUpdateAdminRole();
  const [editLabel, setEditLabel] = useState("");
  const [editingLabel, setEditingLabel] = useState(false);
  const [editName, setEditName] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const labelInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const role = roles.find((r) => r.id === roleId);

  // نقش «مدیر ارشد» (super_admin) فقط‌خواندنی است: تمام دسترسی‌ها تیک خورده و
  // تغییر نام یا ویرایش دسترسی‌ها برای آن غیرفعال است.
  const isSuperAdmin = role?.name?.toLowerCase() === "super_admin";

  // فهرست id دسترسی‌های نقش — API یک آرایه آبجکت Permission می‌فرستد
  function resolvePermissionIds(r: MockRole | undefined): number[] {
    if (!r) return [];
    if (Array.isArray(r.permissionIds) && r.permissionIds.length) {
      return r.permissionIds;
    }
    if (Array.isArray(r.permissions)) {
      return r.permissions
        .map((p) => (typeof p === "number" ? p : p.id))
        .filter((id): id is number => typeof id === "number");
    }
    return [];
  }

  // همگام‌سازی فرم با نقش — الگوی «تنظیم state هنگام رندر»
  // (به‌جای setState همگام داخل effect). null مقدار سنتینل است تا
  // اولین رندری که role در دسترس است هم همگام‌سازی شود.
  const [prevSyncRole, setPrevSyncRole] = useState<MockRole | null>(null);
  const [prevSyncPerms, setPrevSyncPerms] = useState<typeof permissions | null>(
    null
  );
  if (role && (role !== prevSyncRole || permissions !== prevSyncPerms)) {
    setPrevSyncRole(role);
    setPrevSyncPerms(permissions);
    setEditLabel(role.label);
    setEditName(role.name);
    let ids = resolvePermissionIds(role);
    // مدیر ارشد همیشه تمام دسترسی‌ها را دارد — حتی اگر رابطه‌ای در
    // دیتابیس ثبت نشده بود، نمایش فقط‌خواندنی همه را تیک می‌زند.
    if (role.name?.toLowerCase() === "super_admin") {
      const allIds = permissions.map((p) => p.id);
      ids = Array.from(new Set([...ids, ...allIds]));
    }
    setChecked(new Set(ids));
    setEditingLabel(false);
    setEditingName(false);
  }

  useLayoutEffect(() => {
    if (!editingLabel) return;
    focusInlineEditInput(labelInputRef.current);
  }, [editingLabel]);

  useLayoutEffect(() => {
    if (!editingName) return;
    focusInlineEditInput(nameInputRef.current);
  }, [editingName]);

  function toggleLabelEdit() {
    if (editingLabel) {
      setEditLabel(role?.label ?? "");
      setEditingLabel(false);
      return;
    }
    setEditingLabel(true);
  }

  function toggleNameEdit() {
    if (editingName) {
      setEditName(role?.name ?? "");
      setEditingName(false);
      return;
    }
    setEditingName(true);
  }

  function togglePermission(id: number) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function saveRole() {
    if (!editLabel.trim()) {
      toast.error(t("admin.roleLabelRequired"));
      return;
    }
    if (!editName.trim()) {
      toast.error(t("admin.roleNameRequired"));
      return;
    }
    try {
      await updateRole.mutateAsync({
        id: roleId,
        payload: {
          label: editLabel.trim(),
          name: editName.trim(),
          permissionIds: Array.from(checked),
        },
      });
      setEditingLabel(false);
      setEditingName(false);
      toast.success(t("admin.roleSaved"));
    } catch (err) {
      const apiMessage =
        err instanceof Error && err.message ? err.message : null;
      toast.error(apiMessage ?? t("common.error"));
    }
  }

  if (!role) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-gray-500">{t("admin.roleNotFound")}</p>
        <button type="button" onClick={onBack} className={SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>
    );
  }

  return (
    <div className={PAGE_STACK_CLASS}>
      <div className="flex shrink-0 items-center justify-between gap-4">
        <h2 className="min-w-0 truncate text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.editRoleTitle")}
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          {onAddPermission && (
            <button
              type="button"
              onClick={onAddPermission}
              className={SECONDARY_ACTION_CLASS}
            >
              <PlusIcon />
              <span className="lg:hidden">{t("admin.addPermissionShort")}</span>
              <span className="hidden lg:inline">{t("admin.addPermission")}</span>
            </button>
          )}
          <button type="button" onClick={onBack} className={SECONDARY_ACTION_CLASS}>
            <AdminBackIcon />
            <span>{t("common.back")}</span>
          </button>
        </div>
      </div>

      <div className={PANEL_RING_CLASS}>
        <div className="grid shrink-0 gap-3 sm:grid-cols-2">
          {isSuperAdmin && (
            <p className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-dana text-blue-700 dark:bg-blue-500/10 dark:text-blue-300 sm:col-span-2">
              {t("admin.superAdminReadonlyHint")}
            </p>
          )}
          <div className="min-w-0 space-y-1.5">
            <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">
              {t("admin.roleLabel")}
            </span>
            <div className="flex items-stretch gap-2">
              <div className="min-w-0 flex-1">
                {editingLabel && !isSuperAdmin ? (
                  <input
                    ref={labelInputRef}
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                    className={`${ROLE_LABEL_INPUT_CLASS} w-full`}
                    aria-label={t("admin.roleLabel")}
                  />
                ) : (
                  <div className={ROLE_LABEL_READONLY_CLASS}>
                    <span className="min-w-0 truncate">{editLabel}</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={toggleLabelEdit}
                className={EDIT_LABEL_BTN_CLASS}
                aria-label={t("admin.editRoleName")}
                aria-pressed={editingLabel}
                disabled={isSuperAdmin}
              >
                <PencilIcon />
              </button>
            </div>
          </div>
          <div className="min-w-0 space-y-1.5">
            <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">
              {t("admin.roleName")}
            </span>
            <div className="flex items-stretch gap-2">
              <div className="min-w-0 flex-1">
                {editingName && !isSuperAdmin ? (
                  <input
                    ref={nameInputRef}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className={`${ROLE_LABEL_INPUT_CLASS} w-full text-left`}
                    aria-label={t("admin.roleName")}
                    dir="ltr"
                  />
                ) : (
                  <div
                    className={`${ROLE_LABEL_READONLY_CLASS} justify-start`}
                    dir="ltr"
                  >
                    <span className="min-w-0 truncate">{editName}</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={toggleNameEdit}
                className={EDIT_LABEL_BTN_CLASS}
                aria-label={t("admin.editRoleName")}
                aria-pressed={editingName}
                disabled={isSuperAdmin}
              >
                <PencilIcon />
              </button>
            </div>
          </div>
        </div>

        <p className="shrink-0 text-xs leading-snug font-dana text-gray-500">
          {t("admin.permissionsAssignHint")}
        </p>

        <div className="dashboard-sidebar-panel min-h-0 flex-1 overflow-y-auto lg:overscroll-contain">
          {permsLoading ? (
            <AdminLoadingState />
          ) : (
            <ul className="grid grid-cols-4 gap-1.5 max-sm:grid-cols-1 sm:max-md:grid-cols-2 md:max-lg:grid-cols-3 lg:grid-cols-4">
              {permissions.map((perm) => {
                const permChecked = isSuperAdmin
                  ? true
                  : checked.has(perm.id);
                return (
                <li key={perm.id}>
                  <label
                    className={`flex items-start gap-3 rounded-lg border border-transparent px-2 py-2 transition-colors ${
                      isSuperAdmin
                        ? "cursor-not-allowed bg-gray-50 dark:bg-white/[0.03]"
                        : "cursor-pointer hover:border-gray-200/80 dark:hover:border-white/10"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={permChecked}
                      onChange={() => {
                        if (!isSuperAdmin) togglePermission(perm.id);
                      }}
                      disabled={isSuperAdmin}
                      className="mt-1 cursor-pointer accent-orange-300 disabled:cursor-not-allowed"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-dana text-zinc-700 dark:text-white">
                        {perm.label ?? perm.name}
                      </span>
                      <span
                        className="block text-xs font-dana text-gray-500"
                        dir="ltr"
                      >
                        {perm.name}
                      </span>
                    </span>
                  </label>
                </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="shrink-0 space-y-2 border-t border-gray-100 pt-3 dark:border-white/10">
          {!isSuperAdmin && (
            <button
              type="button"
              onClick={saveRole}
              disabled={
                updateRole.isPending ||
                permsLoading ||
                !editLabel.trim() ||
                !editName.trim()
              }
              className={`${ADMIN_SECONDARY_ACTION_CLASS} max-lg:w-full justify-center disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {updateRole.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : t("common.save")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg
      className="h-5 w-5"
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
      />
    </svg>
  );
}
