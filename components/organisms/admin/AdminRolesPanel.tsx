"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Icon } from "@/components/atoms/Icon";
import { Input } from "@/components/atoms/Input";
import { PanelLoadState } from "@/components/molecules/dashboard/PanelLoadState";
import {
  useAdminPermissionsList,
  useAdminRoles,
  useCreateAdminPermission,
  useCreateAdminRole,
  useDeleteAdminRole,
} from "@/hooks/queries/use-admin-roles";
import type { MockRole } from "@/data/mock-panel-data";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatIntegerDigits } from "@/lib/i18n/format";
import { useIsMobileView } from "@/hooks/use-is-mobile-view";
import { AdminPermissionCreatePanel } from "@/components/organisms/admin/AdminPermissionCreatePanel";
import { AdminRolePermissionsPanel } from "@/components/organisms/admin/AdminRolePermissionsPanel";
import { isDuplicateAdminRoleLabel } from "@/lib/admin-role-duplicate";
import { ADMIN_PANEL_FADE_OVERLAY_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import {
  ADMIN_ROLE_TEMPLATE_KEYS,
  ADMIN_ROLE_TEMPLATE_MORE_KEYS,
  ROLE_TEMPLATE_SLUGS,
} from "@/lib/admin-role-templates";

const SIDEBAR_MATCH_STACK_CLASS =
  "flex min-h-0 flex-col gap-3 max-lg:min-h-0 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-border-subtle lg:bg-white lg:p-3 dark:lg:border-white/10 dark:lg:bg-zinc-900";

const ROLES_PANEL_RING_CLASS =
  "flex min-h-0 flex-1 flex-col gap-3 overflow-hidden rounded-2xl border border-gray-100 p-4 dark:border-white/10";

const PLAIN_FIELD_CLASS =
  "!bg-transparent dark:!bg-transparent focus:ring-1 focus:ring-orange-300/20";

const TEMPLATE_CHIP_CLASS =
  "inline-flex min-h-[2rem] cursor-pointer items-center rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-dana leading-none text-zinc-600 transition-all hover:border-orange-300/50 hover:text-orange-300 dark:border-white/15 dark:text-gray-300 dark:hover:text-orange-200";

const ROLE_CARDS_GRID_CLASS =
  "grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5";
const ROLE_CARD_CLASS =
  "flex min-w-0 w-full cursor-pointer flex-col gap-1.5 rounded-xl border border-gray-200 px-3 py-2 transition-colors hover:border-orange-300/40 dark:border-white/15";

const ROLE_CARD_DANGER_CLASS =
  "cursor-pointer text-xs font-dana text-red-500 transition-colors hover:text-red-400";


/** مدت نمایش پیام موقت قبل از محو شدن (ms) */
const TRANSIENT_MESSAGE_VISIBLE_MS = 3_000;
const TRANSIENT_MESSAGE_FADE_MS = 500;

export function AdminRolesPanel() {
  const { t, locale } = useLocale();
  const isMobileView = useIsMobileView();
  const { data: roles = [], isLoading, isError, refetch } = useAdminRoles();
  const { data: permissions = [] } = useAdminPermissionsList();
  const createRole = useCreateAdminRole();
  const createPermission = useCreateAdminPermission();
  const deleteRole = useDeleteAdminRole();
  const [label, setLabel] = useState("");
  const [roleName, setRoleName] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [showCreatePermission, setShowCreatePermission] = useState(false);
  const [showMoreRoleTemplates, setShowMoreRoleTemplates] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageFading, setMessageFading] = useState(false);
  const [labelError, setLabelError] = useState<string | null>(null);
  const [labelErrorFading, setLabelErrorFading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showPermissions = selectedRoleId != null;

  // ریست «در حال محو شدن» با هر تغییر پیام — الگوی «تنظیم state هنگام رندر»
  // (به‌جای setState همگام داخل effect)
  const [prevMessage, setPrevMessage] = useState(message);
  if (message !== prevMessage) {
    setPrevMessage(message);
    setMessageFading(false);
  }
  useEffect(() => {
    if (!message) return;
    const fadeTimer = window.setTimeout(
      () => setMessageFading(true),
      TRANSIENT_MESSAGE_VISIBLE_MS
    );
    const clearTimer = window.setTimeout(
      () => {
        setMessage(null);
        setMessageFading(false);
      },
      TRANSIENT_MESSAGE_VISIBLE_MS + TRANSIENT_MESSAGE_FADE_MS
    );
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(clearTimer);
    };
  }, [message]);

  const [prevLabelError, setPrevLabelError] = useState(labelError);
  if (labelError !== prevLabelError) {
    setPrevLabelError(labelError);
    setLabelErrorFading(false);
  }
  useEffect(() => {
    if (!labelError) return;
    const fadeTimer = window.setTimeout(
      () => setLabelErrorFading(true),
      TRANSIENT_MESSAGE_VISIBLE_MS
    );
    const clearTimer = window.setTimeout(
      () => {
        setLabelError(null);
        setLabelErrorFading(false);
      },
      TRANSIENT_MESSAGE_VISIBLE_MS + TRANSIENT_MESSAGE_FADE_MS
    );
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(clearTimer);
    };
  }, [labelError]);

  function showDuplicateLabelError() {
    setLabelError(t("admin.roleAlreadyExists"));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLabelError(null);
    const trimmed = label.trim();
    const trimmedRoleName = roleName.trim();
    if (!trimmed) {
      setError(t("admin.roleLabelRequired"));
      return;
    }
    if (isDuplicateAdminRoleLabel(roles, trimmed)) {
      showDuplicateLabelError();
      return;
    }
    if (
      trimmedRoleName &&
      roles.some(
        (role) => role.name.trim().toLowerCase() === trimmedRoleName.toLowerCase()
      )
    ) {
      setError(t("admin.roleAlreadyExists"));
      return;
    }
    try {
      await createRole.mutateAsync({
        label: trimmed,
        name: trimmedRoleName || undefined,
      });
      setLabel("");
      setRoleName("");
      setMessage(t("admin.roleCreated"));
    } catch (err) {
      const apiError = err as Error & {
        status?: number;
        errors?: Record<string, string[]>;
      };
      const apiMessage = apiError.message?.toLowerCase() ?? "";
      const isDuplicate =
        Boolean(apiError.errors?.name?.length) ||
        Boolean(apiError.errors?.label?.length) ||
        apiMessage.includes("وجود دارد") ||
        apiMessage.includes("already been taken") ||
        apiMessage.includes("already exists") ||
        apiMessage.includes("has already been used");
      if (isDuplicate) {
        setError(t("admin.roleAlreadyExists"));
        return;
      }
      setError(t("admin.roleCreateError"));
    }
  }

  async function handleDelete(id: number) {
    setMessage(null);
    setError(null);
    try {
      await deleteRole.mutateAsync(id);
      setMessage(t("admin.roleDeleted"));
    } catch (err) {
      const apiMessage =
        err instanceof Error && err.message ? err.message : null;
      setError(apiMessage ?? t("admin.roleDeleteError"));
    }
  }

  if (showCreatePermission) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminPermissionCreatePanel
          title={t("admin.createPermissionTitle")}
          submitLabel={t("admin.addPermission")}
          onBack={() => setShowCreatePermission(false)}
          onCreated={() => setShowCreatePermission(false)}
          isDuplicateName={(name) =>
            permissions.some((perm) => perm.name === name)
          }
          onCreate={async (input) => {
            await createPermission.mutateAsync(input);
          }}
          isPending={createPermission.isPending}
        />
      </div>
    );
  }

  return (
    <PanelLoadState
      isLoading={isLoading}
      isError={isError}
      hasData={!isError}
      onRetry={() => refetch()}
      errorMessageKey="common.error"
    >
      {showPermissions && selectedRoleId != null ? (
        <div className="admin-panel-fade-in">
          <AdminRolePermissionsPanel
            roleId={selectedRoleId}
            onBack={() => setSelectedRoleId(null)}
            onAddPermission={() => setShowCreatePermission(true)}
          />
        </div>
      ) : (
        <div className={SIDEBAR_MATCH_STACK_CLASS}>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.rolesAndPermissions")}
          </h2>
          <button
            type="button"
            onClick={() => setShowCreatePermission(true)}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            <Icon name="plus" className="h-4 w-4 shrink-0" />
            <span>{t("admin.addPermission")}</span>
          </button>
        </div>

        <div className={ROLES_PANEL_RING_CLASS}>
          <p className="shrink-0 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-dana text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
            {t("admin.rolesManageHint")}
          </p>

          <form onSubmit={handleCreate} className="shrink-0 space-y-3">
          <h3 className="text-sm font-dana-demibold text-zinc-700 dark:text-white">
            {t("admin.addRole")}
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            {/* موبایل: فقط دو قالب اول تا باتم … در همان ردیف بماند */}
            {ADMIN_ROLE_TEMPLATE_KEYS.slice(0, isMobileView && !showMoreRoleTemplates ? 2 : 5).map((key) => {
              const templateLabel = t(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setLabel(templateLabel);
                    setRoleName(ROLE_TEMPLATE_SLUGS[key] ?? "");
                    setLabelError(null);
                  }}
                  className={TEMPLATE_CHIP_CLASS}
                >
                  {templateLabel}
                </button>
              );
            })}
            {showMoreRoleTemplates &&
              [
                ...ADMIN_ROLE_TEMPLATE_KEYS.slice(5),
                ...ADMIN_ROLE_TEMPLATE_MORE_KEYS,
              ].map((key) => {
                const templateLabel = t(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setLabel(templateLabel);
                      setRoleName(ROLE_TEMPLATE_SLUGS[key] ?? "");
                      setLabelError(null);
                    }}
                    className={TEMPLATE_CHIP_CLASS}
                  >
                    {templateLabel}
                  </button>
                );
              })}
            {/* دکمه همیشه آخرِ ردیف است؛ نقش‌های اضافه سمت راستِ آن ظاهر
                می‌شوند (در RTL قبل از دکمه در DOM). در حالت باز به arrow
                تبدیل می‌شود و جهتش همیشه سمت نقش‌هاست. */}
            <button
              type="button"
              aria-expanded={showMoreRoleTemplates}
              aria-label={t("admin.roleTemplatesMore")}
              onClick={() => setShowMoreRoleTemplates((open) => !open)}
              className={`${TEMPLATE_CHIP_CLASS} min-w-[2rem] justify-center px-2 ${
                showMoreRoleTemplates
                  ? "border-orange-300/50 text-orange-300 dark:text-orange-200"
                  : ""
              }`}
            >
              {showMoreRoleTemplates ? (
                <Icon name="arrow-left-mini" className="h-4 w-4" flipInRtl />
              ) : (
                "…"
              )}
            </button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Input
                label={t("admin.roleLabel")}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={t("admin.roleLabelPlaceholder")}
                className={PLAIN_FIELD_CLASS}
                error={labelError ?? undefined}
                inlineErrorOverlay={Boolean(labelError)}
                inlineErrorFading={labelErrorFading}
                onErrorDismiss={() => {
                  setLabelError(null);
                  setLabelErrorFading(false);
                }}
              />
            </div>
            <div className="min-w-0 flex-1 sm:max-w-[14rem]">
              <Input
                label={t("admin.roleName")}
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder={t("admin.roleNamePlaceholder")}
                className={PLAIN_FIELD_CLASS}
                dir="ltr"
              />
            </div>
            <Button
              type="submit"
              disabled={createRole.isPending}
              className="shrink-0 sm:mb-0.5"
            >
              {createRole.isPending ? t("common.saving") : t("admin.addRole")}
            </Button>
          </div>

          {(message || error) && (
            <div className="space-y-0.5">
              {message && (
                <p
                  className={`text-xs font-dana text-emerald-600 transition-opacity duration-500 ${
                    messageFading ? "opacity-0" : "opacity-100"
                  }`}
                >
                  {message}
                </p>
              )}
              {error && (
                <p className="text-xs font-dana text-red-500">{error}</p>
              )}
            </div>
          )}
          </form>

          <section
            className="dashboard-sidebar-panel flex min-h-0 flex-1 flex-col overflow-hidden border-t border-gray-100 pt-3 dark:border-white/10"
            aria-label={t("admin.roles")}
          >
            <p className="mb-2 shrink-0 text-xs font-dana text-gray-500">
              {roles.length > 0
                ? t("admin.rolesListCount", { count: formatIntegerDigits(roles.length, locale) })
                : t("admin.rolesListEmpty")}
            </p>
            <div className="scroll-linear min-h-0 flex-1 overflow-y-auto lg:overscroll-contain">
              <div className={`${ROLE_CARDS_GRID_CLASS} pe-0.5`}>
                {roles.map((role) => (
                  <RoleCard
                    key={role.id}
                    role={role}
                    onOpenPermissions={() => setSelectedRoleId(role.id)}
                    onDelete={() => handleDelete(role.id)}
                    deletePending={
                      deleteRole.isPending && deleteRole.variables === role.id
                    }
                    t={t}
                  />
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
      )}


    </PanelLoadState>
  );
}

export type AdminRoleRow = MockRole;

function RoleCard({
  role,
  onOpenPermissions,
  onDelete,
  deletePending,
  t,
}: {
  role: AdminRoleRow;
  onOpenPermissions: () => void;
  onDelete: () => void;
  deletePending: boolean;
  t: ReturnType<typeof useLocale>["t"];
}) {
  const permissionCount =
    role.permissionIds?.length ??
    (Array.isArray(role.permissions) ? role.permissions.length : 0) ??
    0;

  return (
    <article
      className={ROLE_CARD_CLASS}
      onClick={onOpenPermissions}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpenPermissions();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={t("admin.openRolePermissions", { role: role.label })}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="min-w-0 truncate text-sm font-dana-demibold text-zinc-700 dark:text-white">
          {role.label}
        </h4>
        {role.isSystem && (
          <span className="shrink-0 text-[10px] font-dana text-gray-500">
            {t("admin.systemRole")}
          </span>
        )}
      </div>
      <p className="truncate text-[11px] font-dana text-gray-500" dir="ltr">
        {role.name}
      </p>
      <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-1.5 dark:border-white/10">
        <span className="text-[11px] font-dana text-orange-300">
          {t("admin.permissionsCount", { count: permissionCount })}
        </span>
        {!role.isSystem && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              disabled={deletePending}
              className={ROLE_CARD_DANGER_CLASS}
            >
              {t("common.delete")}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
