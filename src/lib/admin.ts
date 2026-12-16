import { getCurrentUser } from "./auth";

export const ADMIN_ROLES = ["ADMIN", "ADMIN_EDITOR", "ADMIN_VIEWER"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const ADMIN_PERMISSIONS = [
  "analytics:view",
  "catalog:edit",
  "labels:edit",
  "promos:edit",
  "members:export",
  "team:manage",
] as const;
export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

export const ROLE_DEFAULT_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  ADMIN: [...ADMIN_PERMISSIONS],
  ADMIN_EDITOR: [
    "analytics:view",
    "catalog:edit",
    "labels:edit",
    "promos:edit",
    "members:export",
  ],
  ADMIN_VIEWER: ["analytics:view"],
};

export function isAdminRole(role?: string | null): role is AdminRole {
  return Boolean(role && (ADMIN_ROLES as readonly string[]).includes(role));
}

export function getEffectivePermissions(user: {
  role: string;
  adminPermissions?: string | null;
}): AdminPermission[] {
  if (!isAdminRole(user.role)) return [];
  if (user.adminPermissions) {
    try {
      const parsed = JSON.parse(user.adminPermissions);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((p): p is AdminPermission =>
          (ADMIN_PERMISSIONS as readonly string[]).includes(p)
        );
        if (valid.length > 0) return valid;
      }
    } catch {
      // fall through to role defaults
    }
  }
  return ROLE_DEFAULT_PERMISSIONS[user.role];
}

export async function requireAdmin(requiredPermission?: AdminPermission) {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.role) || user.isRevoked) {
    return null;
  }
  const permissions = getEffectivePermissions(user);
  if (requiredPermission && !permissions.includes(requiredPermission)) {
    return null;
  }
  return { ...user, permissions };
}

export function getExternalApiKey(): string {
  return process.env.EXTERNAL_API_KEY || "hc_live_demo_api_key_2026";
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function extractYouTubeId(input?: string | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}
