export function isAdminRole(role: string | undefined | null): boolean {
  return role === "admin";
}

export function isChauffeurRole(role: string | undefined | null): boolean {
  return role === "chauffeur";
}

export const ADMIN_DASHBOARD_PATH = "/admin";
