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


## Langue et connexion Google

- L'interface et la connexion Clerk sont disponibles en français et en anglais. La langue du navigateur est utilisée par défaut et peut être modifiée dans les réglages (préférence locale à l'appareil). Les noms de critères personnels, tags et notes ne sont pas traduits automatiquement.
- La connexion Google est gérée par le composant Clerk existant : aucun second système d'authentification ni migration des comptes. Dans l'instance Clerk de production de Dotday, activer Google dans **SSO connections**, en conservant la connexion actuelle. Pour la production, configurer un client OAuth Google de type Web application et les URL autorisées indiquées par Clerk, puis enregistrer ses identifiants dans Clerk (jamais dans ce dépôt). Voir [le guide officiel](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google). Vérifier que la connexion avec l'adresse e-mail existante retrouve le même compte avant de considérer la configuration terminée.
- Sur iOS, supprimer l'ancien raccourci de l'écran d'accueil puis réinstaller via Safari si le système a mis en cache l'ancien visuel. L'icône Apple et celles du manifeste sont des PNG statiques, disponibles sans authentification.

Les rappels utilisent le PushManager de la registration du service worker, avec gestion distincte des permissions, de la disponibilité et de l’abonnement par appareil. L’abonnement est demandé directement au clic, notamment pour iOS.

La navigation garde une fenêtre de dates proches en mémoire de l’onglet (±7 jours, réutilisée pendant deux minutes). Les écritures restent des Server Actions PostgreSQL ; on attend les sauvegardes en cours avant de changer de jour et on actualise le cache avec les changements confirmés. La suppression d’une journée nécessite une confirmation et ne supprime que l’entrée du compte et ses valeurs. Les autres journées et critères sont préservés.
