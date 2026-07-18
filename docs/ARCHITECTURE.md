# GoRide — Architecture technique

## Stack

| Couche | Technologie | Rôle |
|--------|-------------|------|
| Frontend Web | Next.js 16 + **Turbopack** | App Router, UI catalogue, réservation, admin |
| API | Next.js Route Handlers (`/api/*`) | REST pour web et futures apps mobile |
| ORM | **Prisma** | Modèle relationnel, migrations, seed |
| Base de données | **MongoDB** | Flotte, réservations, paiements, utilisateurs |
| Auth | JWT + Prisma | Email, OAuth, WebAuthn, 2FA, SSO |
| Paiement | Stripe Checkout | Encaissement cartes via webhook |

## Applications

| App | Statut | Description |
|-----|--------|-------------|
| **Web** (`/`) | MVP | Catalogue, réservation, paiement, suivi location |
| **Admin** (`/admin`) | MVP | KPIs, réservations, flotte |
| **API REST** (`/api`) | MVP | Consommable par apps iOS/Android futures |
| Mobile iOS/Android | Phase 2 | Clients natifs sur la même API |

## Modèle de données (Prisma)

```
User ──┬── Booking ── Payment
       └── IdentityVerification

Agency ── Vehicle ── Booking
```

## Démarrage local

```bash
npm install
# MongoDB local ou Atlas
cp .env.local.example .env.local
# DATABASE_URL=mongodb://localhost:27017/goride

npx prisma db push
npm run db:seed
npm run dev          # Next.js + Turbopack
```

### Variables d'environnement

- `DATABASE_URL` — connexion MongoDB
- `AUTH_SECRET`, `SITE_URL`, `ADMIN_EMAILS`
- Twilio SMS : `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
- OAuth : `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (idem Apple, Facebook, Microsoft)
- Stripe : `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYMENT_WEBHOOK_SECRET`

Voir `.env.local.example` pour le détail et les URI de callback OAuth.

### Stripe webhook local

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

## API principale (mobile-ready)

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/vehicles` | Liste véhicules (filtres query) |
| GET | `/api/vehicles/[id]` | Détail véhicule |
| GET | `/api/vehicles/cities` | Villes disponibles |
| POST | `/api/bookings/availability` | Vérifier disponibilité |
| GET/POST | `/api/bookings` | Mes réservations / créer |
| POST | `/api/bookings/[id]/[action]` | start, complete, cancel |
| POST | `/api/stripe/checkout` | Session Stripe |
| GET | `/api/admin/*` | Dashboard admin |

Voir `docs/BACKLOG.md` pour la roadmap des 82 modules.
