"use client";

import type { ManualPaymentInstructions } from "@/lib/payment/types";

type ManualPaymentPanelProps = {
  instructions: ManualPaymentInstructions;
};

export function ManualPaymentPanel({ instructions }: ManualPaymentPanelProps) {
  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50/90 p-4 text-sm text-sky-950">
      <h3 className="font-semibold">{instructions.title}</h3>
      <ul className="mt-3 space-y-2">
        {instructions.lines.map((line) => (
          <li key={line} className="leading-relaxed">
            {line}
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-lg bg-white/80 px-3 py-2 font-mono text-xs">
        Référence : <strong>{instructions.reference}</strong>
      </p>
    </div>
  );
}
