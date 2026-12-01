export const ADMIN_PERMISSIONS = {
  "users.view": "View users",
  "users.manage": "Create, edit, verify and delete users",
  "users.impersonate": "View the site as a user",
  "admins.view": "View admin accounts",
  "admins.manage":
    "Create, edit and delete admins, reset their 2FA, revoke their sessions",
  "blog.view": "View blog posts",
  "blog.manage": "Write, publish and delete blog posts",
  "messages.view": "Read contact messages",
  "messages.manage": "Change status of and delete contact messages",
  "notifications.view": "View sent notifications",
  "notifications.send": "Send and delete notifications",
  "settings.view": "View app settings",
  "settings.manage": "Change non-secret app settings",
  "settings.secrets": "Change and remove secret app settings",
  "errors.view": "View the error log",
  "errors.manage": "Resolve, ignore and delete errors",
  "audit.view": "View the audit log",
  "audit.purge": "Purge the audit log",
} as const;

export type AdminPermission = keyof typeof ADMIN_PERMISSIONS;

const ALL_PERMISSIONS = Object.keys(ADMIN_PERMISSIONS) as AdminPermission[];

type RoleDefinition = {
  label: string;
  description: string;
  permissions: readonly AdminPermission[];
};

/** Order matters: it's the order roles appear in pickers and filters. */
export const ADMIN_ROLES = {
  superadmin: {
    label: "Superadmin",
    description: "Full access, including admins, secrets and audit purge.",
    permissions: ALL_PERMISSIONS,
  },
  admin: {
    label: "Admin",
    description: "Runs the app day to day; can't manage admins or secrets.",
    permissions: ALL_PERMISSIONS.filter(
      (p) => !["admins.manage", "settings.secrets", "audit.purge"].includes(p),
    ),
  },
  editor: {
    label: "Editor",
    description: "Writes and publishes blog posts.",
    permissions: ["blog.view", "blog.manage"],
  },
  support: {
    label: "Support",
    description:
      "Helps users: accounts, impersonation, messages, notifications.",
    permissions: [
      "users.view",
      "users.manage",
      "users.impersonate",
      "messages.view",
      "messages.manage",
      "notifications.view",
      "notifications.send",
    ],
  },
  viewer: {
    label: "Viewer",
    description: "Read-only access to every section.",
    permissions: ALL_PERMISSIONS.filter((p) => p.endsWith(".view")),
  },
} as const satisfies Record<string, RoleDefinition>;

export type AdminRole = keyof typeof ADMIN_ROLES;

export const ADMIN_ROLE_KEYS = Object.keys(ADMIN_ROLES) as [
  AdminRole,
  ...AdminRole[],
];

export const DEFAULT_ADMIN_ROLE: AdminRole = "admin";

export function isAdminRole(role: string): role is AdminRole {
  return Object.hasOwn(ADMIN_ROLES, role);
}

export function adminRoleLabel(role: string): string {
  return isAdminRole(role) ? ADMIN_ROLES[role].label : role;
}

/** Unknown roles (e.g. a row left over after a role was removed) get nothing. */
export function permissionsForRole(role: string): readonly AdminPermission[] {
  return isAdminRole(role) ? ADMIN_ROLES[role].permissions : [];
}

export function can(
  admin: { role: string },
  permission: AdminPermission,
): boolean {
  return permissionsForRole(admin.role).includes(permission);
}

export const PERMISSION_DENIED = "You don't have permission to do that";

/**
 * Anti-escalation: an actor may only assign, edit or delete a role whose
 * permissions are a subset of their own.
 */
export function roleCovers(actorRole: string, targetRole: string): boolean {
  const own = permissionsForRole(actorRole);
  return permissionsForRole(targetRole).every((p) => own.includes(p));
}
