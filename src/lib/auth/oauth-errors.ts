const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth: "Connexion sociale annulée ou refusée. Réessayez.",
  oauth_state: "Lien de connexion expiré. Relancez la connexion Google.",
  oauth_token:
    "Google n’a pas pu valider la connexion. Vérifiez SITE_URL sur Vercel (https://www.gorideci.com), les secrets GOOGLE_CLIENT_* et l’URI de redirection dans Google Cloud.",
  oauth_account:
    "Connexion Google validée, mais le compte n’a pas pu être synchronisé. Réessayez ou contactez le support.",
  oauth_session:
    "Connexion Google validée, mais la session n’a pas pu être créée. Réessayez dans un instant.",
  oauth_server: "Erreur serveur lors de la connexion Google. Réessayez dans un instant.",
  user: "Compte introuvable après connexion Google.",
};

export function oauthSignInErrorMessage(code: string | null | undefined): string | null {
  if (!code?.trim()) return null;
  return OAUTH_ERROR_MESSAGES[code.trim()] ?? "Connexion Google impossible. Réessayez.";
}
