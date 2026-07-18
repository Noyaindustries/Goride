import type { AdminFinanceData } from "@/lib/admin/types";
import { formatDate } from "@/lib/format";
import { formatAdminFinancePrice } from "@/lib/admin/finance-currency";

type Props = {
  finance: AdminFinanceData | null;
};

export function FinanceTreasuryReconciliation({ finance }: Props) {
  return (
    <div className="grid-2" style={{ marginBottom: "1.25rem" }}>
      <div className="card">
        <div className="card-header">
          <div>
            <span className="card-title">Trésorerie</span>
            <span className="card-sub">Flux du mois en cours</span>
          </div>
          <span
            className={`badge ${
              (finance?.treasury.balance ?? 0) >= 0 ? "active" : "danger"
            }`}
          >
            Solde {formatAdminFinancePrice(finance?.treasury.balance ?? 0)}
          </span>
        </div>
        <div className="grid-4" style={{ gap: "0.75rem" }}>
          <div className="mini-stat" style={{ background: "var(--surface3)" }}>
            <div className="n" style={{ color: "var(--success)" }}>
              {formatAdminFinancePrice(finance?.treasury.cashIn ?? 0)}
            </div>
            <div className="l">Encaissements</div>
          </div>
          <div className="mini-stat" style={{ background: "var(--surface3)" }}>
            <div className="n" style={{ color: "var(--danger)" }}>
              {formatAdminFinancePrice(finance?.treasury.cashOut ?? 0)}
            </div>
            <div className="l">Décaissements</div>
          </div>
          <div className="mini-stat" style={{ background: "var(--surface3)" }}>
            <div className="n">{formatAdminFinancePrice(finance?.treasury.pendingIn ?? 0)}</div>
            <div className="l">À encaisser</div>
          </div>
          <div className="mini-stat" style={{ background: "var(--surface3)" }}>
            <div className="n">{formatAdminFinancePrice(finance?.treasury.pendingOut ?? 0)}</div>
            <div className="l">À payer</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <span className="card-title">Rapprochement bancaire</span>
            <span className="card-sub">
              Dernière exécution{" "}
              {finance?.reconciliation.lastRunAt
                ? formatDate(finance.reconciliation.lastRunAt)
                : "—"}
            </span>
          </div>
          <span
            className={`badge ${
              finance?.reconciliation.status === "matched"
                ? "active"
                : finance?.reconciliation.status === "partial"
                  ? "warning"
                  : "pending"
            }`}
          >
            {finance?.reconciliation.status === "matched"
              ? "Rapproché"
              : finance?.reconciliation.status === "partial"
                ? "Partiel"
                : "En attente"}
          </span>
        </div>
        <div className="mini-stat-row">
          <div className="mini-stat">
            <div className="n">{formatAdminFinancePrice(finance?.reconciliation.bankTotal ?? 0)}</div>
            <div className="l">Relevé banque</div>
          </div>
          <div className="mini-stat">
            <div className="n">{formatAdminFinancePrice(finance?.reconciliation.ledgerTotal ?? 0)}</div>
            <div className="l">Grand livre</div>
          </div>
          <div className="mini-stat">
            <div className="n" style={{ color: "var(--gold)" }}>
              {finance?.reconciliation.matchedRate ?? 0}%
            </div>
            <div className="l">Taux rapproché</div>
          </div>
        </div>
        <p className="card-sub" style={{ marginTop: "0.75rem" }}>
          {finance?.reconciliation.matchedCount ?? 0} ligne(s) rapprochée(s) ·{" "}
          {finance?.reconciliation.unmatchedCount ?? 0} écart(s)
        </p>
      </div>
    </div>
  );
}
