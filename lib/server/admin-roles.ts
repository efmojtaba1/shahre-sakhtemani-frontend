import { mem } from "@/lib/server/memory-data";
import { slugify } from "@/lib/slugify";
import {
  MOCK_PERMISSIONS,
  MOCK_ROLES,
  type MockPermission,
  type MockRole,
} from "@/data/mock-panel-data";

/** فقط این نقش‌ها پس از حذف/راه‌اندازی دوباره ساخته می‌شوند — بقیهٔ MOCK_ROLES فقط seed اولیه است */
const SYSTEM_ROLE_NAMES = new Set(["admin", "supplier", "customer"]);

function nextRoleId(): number {
  return mem.roles.reduce((max, r) => Math.max(max, r.id), 0) + 1;
}

export function listAdminRolesDetailed(): MockRole[] {
  return mem.roles.map((r) => ({
    ...r,
    permissions: (r.permissionIds ?? []).length,
  }));
}

export function listAdminPermissionsDetailed(): MockPermission[] {
  return mem.permissions;
}

function nextPermissionId(): number {
  return mem.permissions.reduce((max, p) => Math.max(max, p.id), 0) + 1;
}

export function createAdminPermission(input: {
  label: string;
  name: string;
  description?: string;
}): MockPermission {
  const label = input.label.trim();
  const name = input.name.trim().toLowerCase();
  const description = input.description?.trim() || undefined;

  if (!label || !name) throw new Error("VALIDATION");
  // حروف کوچک/رقم/خط تیره، نقطه اختیاری — هم manage-orders هم orders.create
  if (!/^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]+)*$/.test(name)) {
    throw new Error("INVALID_PERMISSION_NAME");
  }
  if (mem.permissions.some((p) => p.name === name)) {
    throw new Error("PERMISSION_EXISTS");
  }

  const permission: MockPermission = {
    id: nextPermissionId(),
    name,
    description,
    label,
  };
  mem.permissions.push(permission);
  return permission;
}

export function createAdminRole(input: {
  label: string;
  name?: string;
  permissionIds?: number[];
}): MockRole {
  const label = input.label.trim();
  const name = input.name?.trim() || slugify(label, "role");
  const labelKey = label.toLocaleLowerCase("fa");
  if (
    mem.roles.some(
      (r) =>
        r.name === name || r.label.trim().toLocaleLowerCase("fa") === labelKey
    )
  ) {
    throw new Error("ROLE_EXISTS");
  }
  const role: MockRole = {
    id: nextRoleId(),
    name,
    label,
    permissionIds: input.permissionIds ?? [],
    isSystem: false,
  };
  mem.roles.push(role);
  return { ...role, permissions: (role.permissionIds ?? []).length };
}

export function updateAdminRole(
  id: number,
  input: Partial<Pick<MockRole, "label" | "name" | "permissionIds">>
): MockRole {
  const role = mem.roles.find((r) => r.id === id);
  if (!role) throw new Error("NOT_FOUND");
  if (input.name && input.name !== role.name) {
    if (role.isSystem) throw new Error("SYSTEM_ROLE");
    if (mem.roles.some((r) => r.id !== id && r.name === input.name)) {
      throw new Error("ROLE_EXISTS");
    }
    role.name = input.name;
  }
  if (input.label) role.label = input.label.trim();
  if (input.permissionIds) role.permissionIds = [...input.permissionIds];
  return { ...role, permissions: (role.permissionIds ?? []).length };
}

export function deleteAdminRole(id: number): void {
  const role = mem.roles.find((r) => r.id === id);
  if (!role) throw new Error("NOT_FOUND");
  if (role.isSystem) throw new Error("SYSTEM_ROLE");
  mem.roles = mem.roles.filter((r) => r.id !== id);
}

export function initDefaultRoles() {
  // فقط اگر هیچ دسترسی وجود نداشت، MOCK را کپی کن
  // (دسترسی‌های جدید کاربر حفظ می‌شوند)
  if (mem.permissions.length === 0) {
    mem.permissions = JSON.parse(JSON.stringify(MOCK_PERMISSIONS));
  } else {
    // اطمینان از اینکه MOCK_PERMISSIONS همیشه موجود است
    // (حتی اگر کاربر دسترسی جدید اضافه کرده باشد)
    for (const mock of MOCK_PERMISSIONS) {
      if (!mem.permissions.some((p) => p.id === mock.id)) {
        mem.permissions.push({ ...mock });
      }
    }
  }
  if (mem.roles.length === 0) {
    mem.roles = JSON.parse(JSON.stringify(MOCK_ROLES)) as MockRole[];
    return;
  }
  for (const template of MOCK_ROLES) {
    if (!SYSTEM_ROLE_NAMES.has(template.name)) continue;
    if (!mem.roles.some((r) => r.name === template.name)) {
      mem.roles.push({
        ...template,
        id: nextRoleId(),
      });
    }
  }
  mem.roles = mem.roles.map((r) => ({
    ...r,
    permissionIds:
      r.permissionIds ??
      (typeof (r as { permissions?: number }).permissions === "number"
        ? mem.permissions.slice(0, 4).map((p) => p.id)
        : []),
    isSystem: r.isSystem ?? ["admin", "supplier", "customer"].includes(r.name),
  }));
}
