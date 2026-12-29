# Hermes Eliram — Portfolio

Ingénieur logiciel. Je conçois et livre des produits complets, du premier écran à la production.

Portfolio en ligne : https://hermes-eliram.pages.dev

## Stack

- **Site** : React, Vite, Tailwind CSS, Framer Motion.
- **Serveur** : TypeScript, Hono, Drizzle, Zod, sur Cloudflare Pages Functions et D1 (SQLite).

## Développement

Il faut Node 22.18 ou plus.

```bash
npm install
cp .dev.vars.example .dev.vars   # puis y mettre une valeur au hasard : openssl rand -hex 32
npm run motdepasse               # choisit le mot de passe de /admin sur l'ordinateur
npm run db:migrate               # crée la base sur l'ordinateur
npm run build                    # une première fois : dev:api sert le dossier dist/

npm run dev:api                  # l'API, http://localhost:8788
npm run dev                      # le site, http://localhost:5173 (relaie /api), et /admin
```

Avant d'enregistrer un changement : `npm run typecheck && npm test`.

## Structure

- `src/` : le site public. Tout le texte vit dans `src/content.js`.
- `admin/` : l'espace privé (`/admin`), en TypeScript. Ses types viennent du serveur.
- `functions/api/` : la porte d'entrée de Cloudflare, qui passe la main à Hono.
- `server/app.ts` : assemble les modules.
- `server/modules/` : un dossier par brique (routes, règles).
- `server/core/` : erreurs, contrôle d'origine, limites d'envoi.
- `server/db/` : schéma Drizzle et migrations.
- `tests/` : tests de l'API, dans le moteur de Cloudflare.

Une brique de l'espace privé se branche sous `admin` dans `server/app.ts` : elle exige alors d'être connecté.

Ajouter une brique : créer son dossier dans `server/modules/`, puis la brancher dans `server/app.ts`.
Changer la base : modifier `server/db/schema.ts`, puis `npm run db:generate` et `npm run db:migrate`.

## Déploiement

Cloudflare Pages, déploiement automatique depuis `main`. Les réglages sont dans `wrangler.jsonc`,
les secrets dans Cloudflare. Aucun secret ne doit entrer dans ce dépôt.

## Contact

- Email : hermeskongo@gmail.com
- GitHub : https://github.com/hermeskongo
- Upwork : https://www.upwork.com/freelancers/~01da2964c90bee8c17
