import type { CreditScoreBand } from "@prisma/client";

export function runCreditCheck(userId: string): { score: number; band: CreditScoreBand } {
  if (process.env.CREDIT_CHECK_API_URL && process.env.CREDIT_CHECK_API_KEY) {
    // Point d'extension : appeler un bureau de crédit local
    console.info("[identity/credit] API externe non branchée, mode simulé.");
  }

  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash << 5) - hash + userId.charCodeAt(i);
    hash |= 0;
  }
  const score = 520 + (Math.abs(hash) % 280);
  let band: CreditScoreBand = "moyen";
  if (score < 580) band = "faible";
  else if (score < 670) band = "moyen";
  else if (score < 740) band = "bon";
  else band = "excellent";

  return { score, band };
}
