# Variables d'environnement — pages juridiques

À renseigner en production (`.env` / hébergeur) pour personnaliser les mentions légales :

```env
LEGAL_COMPANY_NAME=GoRide SARL
LEGAL_FORM=Société à responsabilité limitée (SARL)
LEGAL_SHARE_CAPITAL=1 000 000 FCFA
LEGAL_RCCM=CI-ABJ-XXXX-XXXX
LEGAL_TAX_ID=XXXXXXXX
LEGAL_ADDRESS=Abidjan, Cocody Riviera Triangle, Côte d'Ivoire
LEGAL_PHONE=+2250700000000
LEGAL_EMAIL=contact@goride.app
LEGAL_PUBLISHER=Direction GoRide
LEGAL_HOST_NAME=Votre hébergeur
LEGAL_HOST_ADDRESS=Adresse de l'hébergeur
LEGAL_DPO_EMAIL=dpo@goride.app
LEGAL_JURISDICTION=tribunaux compétents d'Abidjan, République de Côte d'Ivoire
LEGAL_APPLICABLE_LAW=droit ivoirien et actes uniformes OHADA applicables
```

Après modification substantielle des textes, incrémenter les versions dans `src/lib/legal/versions.ts`.
