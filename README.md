# ANIMORA — Expériences Animalières Responsables & Réservations

Plateforme full-stack de découverte et de réservation d’expériences animalières encadrées, construite autour d’une direction artistique **ANIMORA Signature** (vert forêt profond `#0E3422`, vert végétal `#3CA328`, champagne `#C6A56B`, ivoire `#F7F4ED`), d’une isolation stricte à **deux rôles métier** (`CLIENT` et `LOCATEUR`) et du respect prioritaire du bien-être animal.

---

## Stack technique réelle

- **Frontend** : React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion (`motion/react`), React Router v7, TanStack Query v5, Lucide React.
- **Backend** : Express 4, Node.js (`tsx` en développement, `esbuild` -> `dist/server.mjs` en production), Socket.IO (notifications temps réel), Zod, `bcryptjs`, `jsonwebtoken`, cookies `HttpOnly`.
- **Base de données** : **MongoDB Atlas** via le pilote officiel **`mongodb`** (`MongoClient`, indexation automatique des collections et verrouillage atomique `findOneAndUpdate` des créneaux via `MONGODB_URI` / `MONGODB_DB_NAME`). En l’absence de `MONGODB_URI` dans l’environnement local, un stockage documentaire local de secours prend automatiquement le relais sans configuration.
- **Paiement** : Module **Stripe volontairement bloqué** (`STRIPE_LOCKED = true`, HTTP `423 Locked` sur `/api/bookings/:id/checkout` et `/api/bookings/webhook/stripe`) ; les réservations sont enregistrées et maintenues sans débit en ligne jusqu’à confirmation directe avec le sanctuaire.
- **Tests** : Vitest + Supertest (`tests/animora.test.ts`).

---

## Rôles métier & Isolation multi-locataires

La plateforme applique strictement **deux rôles métier uniquement** :

1. **`CLIENT`** : recherche et filtrage d’expériences, gestion de favoris, réservation atomique de créneaux avec acceptation obligatoire de la charte bien-être, suivi des réservations (`/dashboard/bookings/:id`), annulation avec libération automatique des places, messagerie avec le Locateur, dépôt d’avis vérifiés après complétion.
2. **`LOCATEUR`** : gestion multi-locataires isolée par `organization_id` — création et édition d’établissements, fiche complète des animaux (statuts `AVAILABLE`, `RESTING`, `MEDICAL_HOLD`, `RESTRICTED`, `RETIRED`, archivage/restauration), création/édition/mise en pause d’expériences, ouverture et blocage de créneaux calendrier, confirmation/refus/complétion des réservations, lecture des avis, export financier CSV.

---

## Comptes de démonstration (Développement & QA)

Mot de passe commun : `AnimoraDemo2026!`

| Rôle | E-mail | Organisation |
| --- | --- | --- |
| **LOCATEUR** | `locateur@animora.demo` | Domaine de Valensole |
| **LOCATEUR** | `locateur2@animora.demo` | Alpage des Écrins |
| **CLIENT** | `client@animora.demo` | Compte visiteur vérifié |
| **CLIENT** | `client2@animora.demo` | Compte visiteur vérifié |

---

## Installation & Commandes

```bash
npm install
npm run dev        # Serveur unifié Express + Vite sur http://localhost:3000
npm run lint       # Vérification TypeScript (tsc --noEmit)
npm test           # Suite d’intégration & sécurité (vitest run)
npm run build      # Build client Vite (dist/) + serveur (dist/server.mjs)
npm start          # Lancement production (NODE_ENV=production node dist/server.mjs)
```

---

## Configuration MongoDB Atlas

Dans `.env` ou les secrets de déploiement :

```env
MONGODB_URI="mongodb+srv://<utilisateur>:<mot_de_passe>@<cluster>.mongodb.net/?retryWrites=true&w=majority"
MONGODB_DB_NAME="animora"
```

Au premier démarrage avec `MONGODB_URI`, le serveur :
1. Se connecte au cluster MongoDB Atlas via `MongoClient`.
2. Crée automatiquement les index uniques et de recherche sur les 17 collections (`users`, `organizations`, `establishments`, `animals`, `experiences`, `availabilities`, `bookings`, `payments`, `reviews`, `notifications`, `messages`, `favorites`, `sessions`, `plans`, `audit_logs`, `contact_inquiries`, `newsletter_subscribers`).
3. Initialise les données de démonstration si la collection `users` est vide.
