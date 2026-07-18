import { getSiteUrl } from "@/lib/site-url";

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type SendEmailResult = {
  sent: boolean;
  /** Lien ou contenu affiché en dev si l’e-mail n’est pas envoyé */
  devPreview?: string;
};

function emailFrom(): string {
  return process.env.EMAIL_FROM?.trim() || "GoRide <noreply@gorideci.com>";
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (apiKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: emailFrom(),
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("[email] Resend error", res.status, body.slice(0, 300));
      throw new Error("Envoi d’e-mail impossible.");
    }
    return { sent: true };
  }

  if (process.env.NODE_ENV !== "production") {
    console.info("[email dev]", {
      to: input.to,
      subject: input.subject,
      text: input.text,
    });
    return { sent: false, devPreview: input.text };
  }

  console.warn("[email] RESEND_API_KEY manquant — e-mail non envoyé en production.");
  return { sent: false };
}

export function passwordResetEmailContent(resetUrl: string): Pick<SendEmailInput, "subject" | "html" | "text"> {
  const subject = "Réinitialisation de votre mot de passe GoRide";
  const text = `Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n${resetUrl}\n\nSi vous n’êtes pas à l’origine de cette demande, ignorez ce message.\n\n— GoRide`;
  const html = `<p>Bonjour,</p><p>Pour choisir un nouveau mot de passe, cliquez sur le lien ci-dessous (valable <strong>1 heure</strong>) :</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.</p><p>— GoRide</p>`;
  return { subject, html, text };
}

export function buildPasswordResetUrl(rawToken: string): string {
  const base = getSiteUrl();
  return `${base}/reinitialiser-mot-de-passe?token=${encodeURIComponent(rawToken)}`;
}
