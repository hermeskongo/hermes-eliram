import { sql } from 'drizzle-orm'
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

/*
  Toutes les tables. Après un changement : `npm run db:generate`, relire la
  migration écrite, puis `npm run db:migrate`.
*/

/* Compteurs anti-abus (core/limits.ts). */
export const limits = sqliteTable('limits', {
  key: text().primaryKey(),
  count: integer().notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
})

/* Appareils connectés à l'espace privé : l'empreinte du jeton, jamais le jeton. */
export const sessions = sqliteTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
})

/* Demandes envoyées depuis le formulaire de contact (modules/requests). */
export const REQUEST_STATUSES = ['nouvelle', 'en_cours', 'gagnee', 'perdue'] as const

export const requests = sqliteTable(
  'requests',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
    name: text().notNull(),
    company: text().notNull().default(''),
    contact: text().notNull(), // e-mail ou téléphone, tel qu'écrit
    type: text().notNull(),
    delay: text().notNull().default(''),
    message: text().notNull().default(''),
    status: text({ enum: REQUEST_STATUSES }).notNull().default('nouvelle'),
    notes: text().notNull().default(''),
  },
  (t) => [
    index('requests_status').on(t.status, t.id),
    check('requests_status_valid', sql`${t.status} IN ('nouvelle', 'en_cours', 'gagnee', 'perdue')`),
  ]
)

/* Projets du portfolio (modules/projects). `position` : le plus petit s'affiche en premier. */
export const PROJECT_STATUSES = ['brouillon', 'publie'] as const
export type ProjectLink = { label: string; url: string }
export type Shot = { src: string; w: number; h: number; alt: string }

export const projects = sqliteTable(
  'projects',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
    publishedAt: integer('published_at', { mode: 'timestamp_ms' }), // première publication : l'adresse est figée depuis
    slug: text().notNull().unique(), // l'adresse de la page : /projets/<slug>
    status: text({ enum: PROJECT_STATUSES }).notNull().default('brouillon'),
    position: integer().notNull(),
    featured: integer({ mode: 'boolean' }).notNull().default(false), // grande carte sur l'accueil

    name: text().notNull(),
    pitch: text().notNull().default(''), // le résumé, sur la carte et en tête de page
    category: text().notNull().default(''),
    year: text().notNull().default(''),
    badge: text().notNull().default(''),
    image: text().notNull().default(''),

    context: text().notNull().default(''), // client ou contexte
    need: text().notNull().default(''),
    work: text().notNull().default(''),
    result: text().notNull().default(''),
    points: text({ mode: 'json' }).$type<string[]>().notNull().default([]),
    shots: text({ mode: 'json' }).$type<Shot[]>().notNull().default([]),

    role: text().notNull().default(''),
    duration: text().notNull().default(''),
    stage: text().notNull().default(''), // où en est le projet
    part: text().notNull().default(''), // ma participation, en détail

    tags: text({ mode: 'json' }).$type<string[]>().notNull().default([]),
    links: text({ mode: 'json' }).$type<ProjectLink[]>().notNull().default([]),
    install: text().notNull().default(''),
    similar: text().notNull().default(''), // type choisi dans le contact par « Le même pour moi »
  },
  (t) => [index('projects_order').on(t.position), check('projects_status_valid', sql`${t.status} IN ('brouillon', 'publie')`)]
)

/* Avis clients (modules/reviews). `token` : la partie secrète du lien envoyé au client ;
   vide pour un avis recopié à la main. Avec un lien, le texte et la note sont ceux du client. */
export const REVIEW_STATUSES = ['brouillon', 'publie'] as const
export const REVIEW_LANGS = ['fr', 'en'] as const

export const reviews = sqliteTable(
  'reviews',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
    status: text({ enum: REVIEW_STATUSES }).notNull().default('brouillon'),
    position: integer().notNull(),

    token: text().unique(),
    answeredAt: integer('answered_at', { mode: 'timestamp_ms' }), // réponse du client : le lien ne sert plus

    quote: text().notNull().default(''),
    pull: text().notNull().default(''), // les mots de l'avis mis en titre
    lang: text({ enum: REVIEW_LANGS }).notNull().default('fr'),
    rating: integer().notNull().default(0), // 0 : pas de note
    author: text().notNull(),
    company: text().notNull().default(''),
    detail: text().notNull().default(''), // « Client · Upwork · Août 2026 »
    sourceLabel: text('source_label').notNull().default(''),
    sourceUrl: text('source_url').notNull().default(''),
    projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  },
  (t) => [
    index('reviews_order').on(t.position),
    check('reviews_status_valid', sql`${t.status} IN ('brouillon', 'publie')`),
    check('reviews_rating_valid', sql`${t.rating} BETWEEN 0 AND 5`),
  ]
)
