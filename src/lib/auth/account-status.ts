import { AccountStatus, type User } from "@prisma/client";

export function isAccountActive(user: Pick<User, "accountStatus">): boolean {
  return user.accountStatus === AccountStatus.active;
}

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  active: "Actif",
  blocked: "Bloqué",
  deleted: "Supprimé",
};

export function accountAuthErrorMessage(status: AccountStatus): string {
  switch (status) {
    case AccountStatus.blocked:
      return "Compte suspendu. Contactez le support.";
    case AccountStatus.deleted:
      return "Ce compte n'existe plus.";
    case AccountStatus.active:
      return "";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}
