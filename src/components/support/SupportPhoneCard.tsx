"use client";

import type { SupportMeta } from "@/lib/customer-support/types";
import type { SupportLocale } from "@/lib/customer-support/types";
import { getUiCopy } from "@/lib/customer-support/ui-labels";

type SupportPhoneCardProps = {
  meta: SupportMeta;
  locale: SupportLocale;
};

export function SupportPhoneCard({ meta, locale }: SupportPhoneCardProps) {
  const copy = getUiCopy(locale);

  return (
    <div className="support-phone-card">
      <div className="support-phone-card__layout">
        <div className="support-phone-card__icon" aria-hidden>
          <i className="fas fa-phone-volume text-xl" />
        </div>
        <div className="support-phone-card__body">
          <h3 className="support-phone-card__title">{copy.phoneTitle}</h3>
          <p className="support-phone-card__desc">{copy.phoneDesc}</p>
          <p className="support-phone-card__number">{meta.phone24h}</p>
          <p className="support-phone-card__hours">{copy.phoneHours}</p>
          <div className="support-phone-card__actions">
            <a href={meta.phoneTelUri} className="support-phone-card__btn support-phone-card__btn--primary">
              <i className="fas fa-phone" aria-hidden />
              {copy.phoneCall}
            </a>
            <a
              href={`mailto:${meta.email}`}
              className="support-phone-card__btn support-phone-card__btn--secondary"
              title={meta.email}
            >
              <i className="fas fa-envelope" aria-hidden />
              <span className="support-phone-card__email">{meta.email}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
