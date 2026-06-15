export const PERMISSIONS = {
  canWrite: ["owner", "admin", "member"],
  canManageSettings: ["owner", "admin"],
  canManageModules: ["owner"],
  canManageMembers: ["owner", "admin"],
  canInvite: ["owner", "admin"],
} as const;

export function hasPermission(role: string, action: keyof typeof PERMISSIONS): boolean {
  return (PERMISSIONS[action] as readonly string[]).includes(role);
}
