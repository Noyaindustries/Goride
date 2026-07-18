"use client";

import type { AdminPromoCampaignRow } from "../admin-types";
import {
  campaignEndDate,
  formatCampaignDiscount,
  KIND_LABELS,
} from "@/lib/admin/promotions-panel-data";
import { formatDate } from "@/lib/format";

type PromotionsHighlightsProps = {
  expiring: AdminPromoCampaignRow[];
  topRedeemed: AdminPromoCampaignRow[];
  quotaFull: AdminPromoCampaignRow[];
  onFocusCampaign: (id: string) => void;
};

function PromoMiniRow({
  campaign,
  extra,
  onClick,
}: {
  campaign: AdminPromoCampaignRow;
  extra?: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <li className="admin-promo-mini">
      <button type="button" className="admin-promo-mini__main" onClick={onClick}>
        <span className="bold">{campaign.code}</span>
        <span className="card-sub">{campaign.title}</span>
      </button>
      <span className={`badge ${campaign.isActive ? "active" : "inactive"}`}>
        {KIND_LABELS[campaign.kind] ?? campaign.kind}
      </span>
      {extra ? <span className="admin-promo-mini__meta">{extra}</span> : null}
    </li>
  );
}

export function PromotionsHighlights({
  expiring,
  topRedeemed,
  quotaFull,
  onFocusCampaign,
}: PromotionsHighlightsProps) {
  if (!expiring.length && !topRedeemed.length && !quotaFull.length) return null;

  return (
    <section className="admin-promotions-highlights">
      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Expire bientôt</span>
            <span className="card-sub">Dans les 7 prochains jours</span>
          </div>
          <span className="badge pending">{expiring.length}</span>
        </header>
        {expiring.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune échéance proche</p>
        ) : (
          <ul className="admin-promo-mini-list">
            {expiring.map((c) => (
              <PromoMiniRow
                key={c.id}
                campaign={c}
                extra={
                  <span>
                    {formatDate(campaignEndDate(c)?.toISOString() ?? c.createdAt)} ·{" "}
                    {formatCampaignDiscount(c)}
                  </span>
                }
                onClick={() => onFocusCampaign(c.id)}
              />
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Plus utilisées</span>
            <span className="card-sub">Classement par utilisations</span>
          </div>
        </header>
        {topRedeemed.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune utilisation enregistrée</p>
        ) : (
          <ul className="admin-promo-mini-list">
            {topRedeemed.map((c) => (
              <PromoMiniRow
                key={c.id}
                campaign={c}
                extra={
                  <span className="admin-promo-mini__uses">
                    {c.redemptionCount}
                    {c.maxRedemptions != null ? ` / ${c.maxRedemptions}` : ""} util.
                  </span>
                }
                onClick={() => onFocusCampaign(c.id)}
              />
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Quota atteint</span>
            <span className="card-sub">Plafond d&apos;utilisations atteint</span>
          </div>
          <span className="badge inactive">{quotaFull.length}</span>
        </header>
        {quotaFull.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucun plafond atteint</p>
        ) : (
          <ul className="admin-promo-mini-list">
            {quotaFull.map((c) => (
              <PromoMiniRow
                key={c.id}
                campaign={c}
                extra={
                  <span className="admin-promo-mini__uses">
                    {c.redemptionCount} / {c.maxRedemptions}
                  </span>
                }
                onClick={() => onFocusCampaign(c.id)}
              />
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}
