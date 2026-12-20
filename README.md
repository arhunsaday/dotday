# Dotday

Une couleur par jour. Dotday est un journal quotidien en PWA : chaque soir, tu notes ta journée de 1 à 5 et tu remplis quelques critères (sommeil, salle, progrès…). L'année devient une grille de couleurs, que tu peux lire critère par critère.

Production : https://dotday.arhun.fr

## Stack

Next.js 16 (App Router, Cache Components), shadcn/ui, Clerk, Drizzle et Postgres sur Neon, Web Push. Hébergé sur Vercel (région `fra1`). Neon et Clerk sont branchés par le Marketplace Vercel, qui fournit leurs variables d'environnement.

## Développer

```bash
pnpm install
pnpm dlx vercel@latest env pull .env.local
pnpm dev
```

`.env.local` reçoit aussi `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` et `CRON_SECRET` depuis Vercel. En local, Clerk tourne sur son instance de développement : une adresse en `+clerk_test@example.com` se vérifie avec le code `424242`.

| Commande | Rôle |
|---|---|
| `pnpm test` | Tests de la logique (jours, séries, liens, rappels) |
| `pnpm typecheck` / `pnpm lint` | Types et lint |
| `pnpm db:generate` | Génère une migration depuis `lib/db/schema.ts` |
| `pnpm db:migrate` | Applique les migrations (lit `DATABASE_URL_UNPOOLED`) |

## Fonctionnement

- **Jour** : une date locale `YYYY-MM-DD` dans le fuseau de l'utilisateur, qui commence à 4 h. Une saisie à 1 h du matin compte pour la veille (`lib/day.ts`).
- **Critères** : échelle 1–5, oui/non ou nombre, éventuellement inversés (moins, c'est mieux). Archiver un critère garde son historique.
- **Rappels** : Vercel Cron appelle `/api/cron/reminders` toutes les 15 minutes. Un rappel part une fois par jour, après l'heure choisie, seulement si la journée est vide. Sur iPhone, il faut d'abord installer l'app sur l'écran d'accueil.
- **Auth** : chaque page, Server Function et route vérifie l'utilisateur là où elle lit les données. Le proxy Clerk ne protège aucune route lui-même.
