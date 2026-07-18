# GoRide

Plateforme de **location de voiture 100 % digitale** : catalogue, réservation, paiement Stripe, prise en main / retour en ligne, espace client, back-office admin, portail hôte et espace chauffeur.

## Prérequis

- Node.js 20+
- MongoDB (local, Atlas, ou `npm run dev:mongo` pour une instance embarquée)

## Démarrage rapide

```bash
npm install
cp .env.example .env.local
# Éditer .env.local (DATABASE_URL, AUTH_SECRET, SITE_URL, ENCRYPTION_KEY)
npm run db:push
npm run db:seed
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

### Comptes admin / chauffeur (développement)

En local, les rôles sont attribués via les listes d'e-mails dans `.env.local` :

```env
ADMIN_EMAILS="votre@email.com"
CHAUFFEUR_EMAILS="chauffeur@example.com"
```

En **production**, les rôles viennent uniquement du champ `role` en base de données.

## Scripts utiles

| Commande | Description |
|----------|-------------|
| `npm run dev` | Serveur Next.js (Turbopack) |
| `npm run dev:mongo` | Dev + MongoDB en mémoire |
| `npm run build` | Build production |
| `npm run db:push` | Synchroniser le schéma Prisma |
| `npm run db:seed` | Données de démo |
| `npm run db:studio` | Interface Prisma Studio |
| `npm run lint` | ESLint |

## Architecture

- **Framework** : Next.js 16 (App Router), React 19
- **Base** : MongoDB + Prisma
- **Auth** : sessions JWT (cookie), OAuth, WebAuthn, 2FA, OTP téléphone
- **Sécurité** : `src/proxy.ts` (garde API, rate limit, rôles)
- **Paiements** : Stripe

```
src/app/          # Pages et routes API
src/components/   # UI
src/lib/          # Logique métier
prisma/           # Schéma et seed
docs/             # Documentation (LEGAL-ENV.md)
```

## Pages clés

| Route | Accès |
|-------|--------|
| `/` | Accueil |
| `/vehicules`, `/recherche`, `/reserver` | Catalogue et réservation |
| `/compte` | Client connecté |
| `/admin` | Administrateur |
| `/hote` | Propriétaire |
| `/chauffeur` | Chauffeur |
| `/legal` | Documents juridiques |

## Configuration production

Voir `.env.example` et `src/lib/security/production-config.ts`. Pages juridiques : [docs/LEGAL-ENV.md](docs/LEGAL-ENV.md).

**Vercel** : si vous voyez `Service temporairement indisponible` (503), consultez [docs/VERCEL.md](docs/VERCEL.md) — `AUTH_SECRET`, `ENCRYPTION_KEY`, `DATABASE_URL` et `SITE_URL` sont requis.

`GET /api/health` — état de la configuration et de la base.

## Connexion Google

Voir [docs/OAUTH-GOOGLE.md](docs/OAUTH-GOOGLE.md) : identifiants Google Cloud, URI de redirection et variables `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` dans `.env.local`.

## Tests E2E

```bash
npm install
npx playwright install chromium
npm run test:e2e
```

Scénarios de fumée : accueil, catalogue, légal, connexion, redirection `/reserver`, `/api/health`.

## Performances

- Accueil pré-rendu côté serveur (`revalidate` 60 s) avec données home et agences.
- Cache court des sessions en proxy (30 s) et validation session+rôle en une requête MongoDB.
- APIs publiques (`/api/public/home`, branding, agences) : en-têtes `Cache-Control` + revalidation ISR.
