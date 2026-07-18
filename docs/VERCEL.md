# Déploiement Vercel

Si le site répond `{"error":"Service temporairement indisponible."}` avec le code **503**, le proxy bloque le trafic car la **configuration de sécurité production** est incomplète.

## Variables obligatoires (Production)

Dans **Vercel → Project → Settings → Environment Variables**, ajoutez au minimum :

| Variable | Description | Exemple |
|----------|-------------|---------|
| `DATABASE_URL` | MongoDB Atlas (connection string) | `mongodb+srv://user:pass@cluster.mongodb.net/goride` |
| `AUTH_SECRET` | Secret session JWT (**≥ 32 caractères**, aléatoire) | `openssl rand -base64 32` |
| `ENCRYPTION_KEY` | Chiffrement au repos (**≥ 32 caractères**) | `openssl rand -base64 32` |
| `SITE_URL` | URL publique **avec https** | `https://votre-app.vercel.app` |

### Si Stripe est activé

| Variable | Description |
|----------|-------------|
| `STRIPE_SECRET_KEY` | Clé secrète Stripe |
| `STRIPE_WEBHOOK_SECRET` | Secret webhook Stripe |
| `PAYMENT_WEBHOOK_SECRET` | Secret interne paiement (**≥ 32 caractères**) |

Sans `STRIPE_SECRET_KEY`, `PAYMENT_WEBHOOK_SECRET` n'est **pas** exigé.

## SITE_URL sur Vercel

- Définissez **`SITE_URL`** explicitement sur votre domaine de production (recommandé).
- Si `SITE_URL` est absent, l'app utilise `https://${VERCEL_URL}` (fourni par Vercel).
- Pour un **domaine custom**, `SITE_URL` est obligatoire.
- Si vous testez sur une **URL de preview** (`*-xxx.vercel.app`) différente de `SITE_URL`, ajoutez-la dans **`ALLOWED_ORIGINS`** ou utilisez la même URL que `SITE_URL` (sinon `POST /api/auth/login` peut répondre **403 Origine non autorisée**).

Exemple preview + domaine prod :

```env
SITE_URL=https://www.gorideci.com
ALLOWED_ORIGINS=https://goride-xxx.vercel.app
```

(GoRide CI : utilisez exactement l’URL affichée dans le navigateur, avec ou sans `www`, de façon cohérente partout.)

## Variables à ne pas activer en prod

| Variable | Risque |
|----------|--------|
| `SSO_DEMO_ENABLED=true` | Bloque le site (sécurité) |
| `AUTH_SECRET` = `changez-moi` / trop court | Bloque le site |

## Vérifier la configuration

Après déploiement, la réponse 503 inclut désormais un tableau `issues` listant ce qui manque.

Exemple :

```json
{
  "error": "Service temporairement indisponible.",
  "code": "CONFIG_INVALID",
  "issues": ["AUTH_SECRET manquant ou < 32 caractères", "ENCRYPTION_KEY manquant ou < 32 caractères"],
  "hint": "Configurez les variables d'environnement sur Vercel (voir docs/VERCEL.md)."
}
```

Endpoint santé (après correction) : `GET /api/health`

## Générer des secrets (PowerShell)

```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }) -as [byte[]])
```

Exécutez deux fois : une valeur pour `AUTH_SECRET`, une pour `ENCRYPTION_KEY`.

## Photos véhicules (admin) — Vercel Blob

Le disque du projet (`data/vehicle-photos`) **n’est pas persistant** sur Vercel. Les uploads admin utilisent **Vercel Blob** dès que `BLOB_READ_WRITE_TOKEN` est défini.

1. [Vercel Dashboard](https://vercel.com) → votre projet → **Storage** → **Create Database** → **Blob**
2. Liez le store au projet : Vercel ajoute **`BLOB_READ_WRITE_TOKEN`** et **`BLOB_STORE_ID`**
3. Vérifiez que **`BLOB_READ_WRITE_TOKEN`** est bien présent pour **Production** (pas seulement en local)
4. Pour l’affichage direct des photos dans l’admin et le site, créez un store **Public** (ou `BLOB_DEFAULT_ACCESS=private` si store privé — URLs non affichables sans proxy)
5. **Redéployez** après création du store
4. Ré-uploadez les photos véhicules en admin (les anciennes URLs `/api/fleet/vehicle-photos?f=...` locales ne fonctionnent pas en prod)

En local, sans `BLOB_READ_WRITE_TOKEN`, les fichiers restent dans `data/vehicle-photos`.

## Redéploiement

Après avoir ajouté les variables, **redéployez** (Deployments → Redeploy) : les variables ne sont pas toujours prises en compte sur un déploiement déjà en cours sans rebuild.
