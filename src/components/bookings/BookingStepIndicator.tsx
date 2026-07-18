"use client";

const STEPS = [
  { id: 1, label: "Départ", icon: "fa-map-marker-alt" },
  { id: 2, label: "Notes", icon: "fa-pen" },
  { id: 3, label: "Vérification", icon: "fa-clipboard-check" },
  { id: 4, label: "Paiement", icon: "fa-credit-card" },
] as const;

type BookingStepIndicatorProps = {
  current: number;
};

export function BookingStepIndicator({ current }: BookingStepIndicatorProps) {
  return (
    <ol className="booking-steps" aria-label="Étapes de réservation">
      {STEPS.map((step, index) => {
        const done = current > step.id;
        const active = current === step.id;
        return (
          <li
            key={step.id}
            className="booking-steps__item"
            aria-current={active ? "step" : undefined}
          >
            {index < STEPS.length - 1 ? (
              <span
                className={`booking-steps__connector ${done ? "booking-steps__connector--done" : ""}`}
                aria-hidden
              />
            ) : null}
            <span
              className={`booking-steps__dot ${
                done ? "booking-steps__dot--done" : active ? "booking-steps__dot--active" : ""
              }`}
              aria-hidden
            >
              <i className={`fas ${done ? "fa-check" : step.icon}`} />
            </span>
            <span
              className={`booking-steps__label ${
                active ? "booking-steps__label--active" : done ? "booking-steps__label--done" : ""
              }`}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export const BOOKING_STEP_META = STEPS;
