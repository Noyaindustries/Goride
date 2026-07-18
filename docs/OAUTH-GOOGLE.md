# Connexion Google (OAuth)

## 1. Créer les identifiants Google

1. Ouvrez [Google Cloud Console](https://console.cloud.google.com/).
2. Créez ou sélectionnez un projet.
3. **APIs et services** → **Bibliothèque** → activez **Google People API** (ou laissez l’API par défaut du flux OAuth).
4. **APIs et services** → **Écran de consentement OAuth** : configurez l’écran (externe en test, ajoutez votre e-mail comme utilisateur test).
5. **APIs et services** → **Identifiants** → **Créer des identifiants** → **ID client OAuth**.
6. Type d’application : **Application Web**.

## 2. URI de redirection autorisées

Ajoutez **exactement** ces URL (selon votre environnement) :

| Environnement | URI de redirection |
|---------------|-------------------|
| API Next.js (local) | `http://localhost:3000/api/auth/oauth/google/callback` |
| API Next.js (127.0.0.1) | `http://127.0.0.1:3000/api/auth/oauth/google/callback` (si vous ouvrez l’API via 127.0.0.1) |
| Production GoRide CI | `https://www.gorideci.com/api/auth/oauth/google/callback` |
| Tunnel ngrok (mobile web sur téléphone) | `https://VOTRE-SOUS-DOMAINE.ngrok-free.app/api/auth/oauth/google/callback` |
| App mobile native (Expo) | `goride://oauth/google` |
| Expo web sur **PC** (`localhost`) | `http://localhost:8081/oauth/google` et `http://127.0.0.1:8081/oauth/google` |

### IP privées (192.168.x.x) — interdit par Google

**Ne tentez pas** d’ajouter `http://192.168.1.6:8081/oauth/google` dans Google Cloud : la console affiche une erreur du type :

- *« Redirection non valide : l'URI doit se terminer par une extension de domaine public »*
- *« vous devez utiliser un principal domaine privé valide »*

Google n’accepte **pas** les adresses IP de réseau local comme `redirect_uri`.

| Situation | Solution |
|-----------|----------|
| Expo web sur **PC** | Ouvrez `http://localhost:8081` (pas l’IP LAN) + URI `http://localhost:8081/oauth/google` |
| Expo web sur **téléphone** (URL `http://192.168.x.x:8081`) | E-mail/mot de passe, **app native** (`goride://`), ou **tunnel ngrok** (voir ci-dessous) |
| Site web Next.js | URI callback API (`SITE_URL` + `/api/auth/oauth/google/callback`) |

## 3. Variables `.env.local` (serveur)

```env
SITE_URL="http://localhost:3000"
GOOGLE_CLIENT_ID="123456789-xxxx.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-xxxxxxxx"
```

Pour **Google sur téléphone** via Expo web (IP LAN), ajoutez un tunnel public vers l’API :

```env
# URL HTTPS publique du tunnel (sans slash final) — ex. ngrok
GOOGLE_OAUTH_PUBLIC_CALLBACK_BASE="https://abc123.ngrok-free.app"
```

Dans Google Cloud, ajoutez aussi :

`https://abc123.ngrok-free.app/api/auth/oauth/google/callback`

Puis redémarrez `npm run dev`.

## 4. Variables mobile (`apps/mobile/.env`)

```env
EXPO_PUBLIC_API_URL=http://192.168.1.6:3000
```

Sur téléphone, l’API doit être joignable à cette adresse. Le flux Google passe par le serveur (`/api/auth/oauth/google?mobileWeb=1`) et revient sur l’app avec un jeton de session.

## 5. Redémarrer les serveurs

```bash
npm run dev          # API :3000
npm run mobile:web   # Expo web :8081
```

Vérifiez : `GET http://localhost:3000/api/auth/providers` doit contenir `"oauth":["google",...]` et `mobile.google.publicCallbackConfigured` (true si ngrok est configuré).

## Dépannage

| Problème | Solution |
|----------|----------|
| Bouton Google absent | Vérifier `GOOGLE_CLIENT_ID` **et** `GOOGLE_CLIENT_SECRET`, redémarrer Next.js |
| Google refuse `192.168.x.x:8081` dans la console | Normal — utiliser ngrok ou `localhost:8081` sur PC |
| Message jaune sur téléphone (IP LAN) | Définir `GOOGLE_OAUTH_PUBLIC_CALLBACK_BASE` + URI ngrok dans Google |
| `redirect_uri_mismatch` | URI callback API identique dans Google et `SITE_URL` / ngrok |
| `access_denied` | Ajouter votre compte dans **Utilisateurs test** (écran de consentement) |
| Erreur 503 au clic Google (mobile LAN) | `GOOGLE_OAUTH_PUBLIC_CALLBACK_BASE` ou `SITE_URL` manquant |

### Erreur 400 `redirect_uri_mismatch`

Google compare **l’URI envoyée** et **la liste « URI de redirection autorisées »**. Elles doivent être **identiques** (protocole, domaine, port, chemin).

1. **URI callback API** : `{SITE_URL ou ngrok}/api/auth/oauth/google/callback`
2. **URI Expo web (PC uniquement)** : `http://localhost:8081/oauth/google`
3. **URI app native** : `goride://oauth/google`

Après modification : redémarrer `npm run dev` et recharger l’app Expo.

### ngrok (exemple rapide)

```bash
ngrok http 3000
```

Copiez l’URL HTTPS → `GOOGLE_OAUTH_PUBLIC_CALLBACK_BASE` dans `.env.local` → ajoutez l’URI callback dans Google → redémarrez Next.js.
