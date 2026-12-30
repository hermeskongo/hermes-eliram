# Hermes Eliram — Portfolio

Ingénieur logiciel. Je conçois et livre des produits complets, du premier écran à la production.

Portfolio en ligne : https://hermes-eliram.pages.dev

## Stack

- **Site** : React, Vite, Tailwind CSS, Framer Motion.
- **Serveur** : TypeScript, Hono, Drizzle, Zod, sur Cloudflare Pages Functions, D1 (SQLite) et R2 (images).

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

- `src/` : le site public. Les textes vivent dans `src/content.js`, sauf les projets, les avis, les articles et le profil, qui s'écrivent dans `/admin`. `src/profile.json` est le dernier recours si tout est en panne.
- `admin/` : l'espace privé (`/admin`), en TypeScript. Ses types viennent du serveur.
- `functions/` : les portes d'entrée de Cloudflare, qui passent la main à Hono.
- `server/app.ts` : l'API, assemble les modules.
- `server/site.ts` : les pages publiques ; il glisse dans la page construite les données à jour et l'aperçu du lien.
- `server/modules/` : un dossier par brique (routes, règles).
- `server/core/` : erreurs, contrôle d'origine, limites d'envoi.
- `server/db/` : schéma Drizzle et migrations.
- `tests/` : tests de l'API, dans le moteur de Cloudflare.

Une brique de l'espace privé se branche sous `admin` dans `server/app.ts` : elle exige alors d'être connecté.

Ajouter une brique : créer son dossier dans `server/modules/`, puis la brancher dans `server/app.ts`.
Changer la base : modifier `server/db/schema.ts`, puis `npm run db:generate` et `npm run db:migrate`.

## Projets et images

- L'accueil, `/projets/<adresse>` et `/articles` reçoivent leurs données dans la page elle-même. Avec `npm run dev`, le site les demande à l'API.
- Après chaque changement, les projets, les avis, les articles et le profil publiés sont recopiés dans R2 : si la base ne répond plus, le site montre cette copie.
- Les images choisies dans `/admin` sont réduites et converties en JPEG par le navigateur, puis rangées dans R2. Celles que plus rien n'utilise sont effacées après un jour.
- Une image posée à la main dans `public/projects/` en `.webp` a besoin de son double en `.jpg`, pour les aperçus de lien.

## Avis

- Un avis se recopie à la main (Upwork…), ou s'écrit par le client avec un lien à lui : `/avis/<secret>`.
- Un lien sert une fois. La réponse reste masquée tant qu'elle n'est pas affichée depuis `/admin`.
- Le texte et la note d'un client ne se modifient pas dans `/admin` : un nouveau lien lui permet de corriger.
- Le titre d'une carte doit reprendre des mots de l'avis.

## Articles

- Le texte s'écrit en Markdown, avec des boutons. `server/modules/articles/text.ts` le change en blocs, `src/components/Prose.jsx` les dessine : jamais de HTML, et seulement des images envoyées depuis `/admin`.
- Un article en ligne qu'on modifie ne bouge pas sur le site avant « Publier ». L'aperçu : `/articles/<adresse>?apercu`, en étant connecté.
- L'adresse est figée, et la date ne change plus, dès la première publication.
- Deux rubriques : Conseils (pour un client) et Technique (pour un développeur). En ajouter une : `TOPICS` dans `server/db/schema.ts`, avec sa migration, et `articles.topics` dans `src/content.js`.
- Sans article publié, le site n'affiche ni la section ni le lien du menu.

## Profil

- L'accueil, les chiffres, « Qui suis-je », le CV et les contacts forment un seul bloc, avec un brouillon et un aperçu (`/?apercu`, en étant connecté).
- Chaque publication garde la version d'avant ; on peut revenir à l'une des dix dernières.
- La disponibilité est à part : elle s'applique tout de suite, et revenir à une version n'y touche pas.
- Le nombre de projets se compte tout seul.
- `/cv/CV-Hermes-KONGO.pdf` et `/cv/CV-Hermes-KONGO-EN.pdf` ouvrent toujours le dernier CV publié. Sans CV envoyé depuis `/admin`, le premier est le fichier de `public/cv/`.

## Déploiement

Cloudflare Pages, déploiement automatique depuis `main`. Une autre branche poussée ouvre une adresse de test,
qui a sa propre base et ses propres images (`env.preview`). Une migration s'applique avant de publier le code qui en a
besoin : `npx wrangler d1 migrations apply DB --remote` (avec `--env preview` pour les essais). Les réglages sont dans `wrangler.jsonc`,
les secrets dans Cloudflare. Aucun secret ne doit entrer dans ce dépôt.

## Contact

- Email : hermeskongo@gmail.com
- GitHub : https://github.com/hermeskongo
- Upwork : https://www.upwork.com/freelancers/~01da2964c90bee8c17
