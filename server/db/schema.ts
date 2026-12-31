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

/* Articles (modules/articles). Les colonnes sont ce qui est en ligne ; `draft` porte tout
   ce qui ne l'est pas encore. Un article jamais publié n'a donc que son brouillon. */
export const TOPICS = ['conseils', 'technique'] as const // pour un client, pour un développeur
export type ArticleContent = {
  title: string
  summary: string
  topic: (typeof TOPICS)[number]
  cover: string
  body: string // le texte, mis en forme avec des signes simples (modules/articles/text.ts)
}

export const articles = sqliteTable(
  'articles',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
    publishedAt: integer('published_at', { mode: 'timestamp_ms' }), // première publication : l'adresse est figée depuis
    slug: text().notNull().unique(), // l'adresse de la page : /articles/<slug>
    online: integer({ mode: 'boolean' }).notNull().default(false),

    title: text().notNull().default(''),
    summary: text().notNull().default(''),
    topic: text({ enum: TOPICS }).notNull().default('conseils'),
    cover: text().notNull().default(''),
    body: text().notNull().default(''),
    minutes: integer().notNull().default(0), // temps de lecture

    draft: text({ mode: 'json' }).$type<ArticleContent>(),
  },
  (t) => [
    index('articles_online').on(t.online, t.publishedAt),
    check('articles_topic_valid', sql`${t.topic} IN ('conseils', 'technique')`),
    check('articles_online_valid', sql`${t.online} = 0 OR ${t.publishedAt} IS NOT NULL`),
  ]
)

/* Profil (modules/profile) : l'accueil, les chiffres, « Qui suis-je », le CV et les
   contacts, d'un seul bloc. Chaque publication ajoute une version : la plus récente
   est en ligne, les autres permettent de revenir en arrière. */
export type ProfileContent = {
  headline: string // la grande phrase, une ligne par ligne
  intro: string
  statsTitle: string
  statsText: string
  projectsLabel: string // le premier chiffre, compté tout seul ; vide : pas affiché
  stats: { value: string; label: string }[]
  aboutTitle: string
  about: string // les paragraphes, séparés par une ligne vide
  photo: string
  photoX: number // le point de la photo à garder dans le cadre, en %
  photoY: number
  cvFr: string // le nom du PDF rangé dans R2 ; vide : celui du dépôt (public/cv/)
  cvEn: string // vide : pas de CV en anglais
  email: string
  whatsapp: string // tel qu'affiché : +226 07 42 59 08
  socials: { label: string; url: string }[]
}

export const profileVersions = sqliteTable('profile_versions', {
  id: integer().primaryKey({ autoIncrement: true }),
  publishedAt: integer('published_at', { mode: 'timestamp_ms' }).notNull(),
  content: text({ mode: 'json' }).$type<ProfileContent>().notNull(),
})

/* Une seule ligne. La disponibilité vit à part des versions : revenir à d'anciens
   textes ne doit pas annoncer une ancienne disponibilité. */
export const profile = sqliteTable(
  'profile',
  {
    id: integer().primaryKey(),
    available: integer({ mode: 'boolean' }).notNull(),
    availableNote: text('available_note').notNull(),
    busyNote: text('busy_note').notNull(),
    draft: text({ mode: 'json' }).$type<ProfileContent>(),
  },
  (t) => [check('profile_single', sql`${t.id} = 1`)]
)

/* Services, parcours et outils (modules/sections) : trois sections de l'accueil, chacune
   avec son brouillon et ses versions, comme le profil. */
export const SECTIONS = ['services', 'parcours', 'outils'] as const
export type SectionName = (typeof SECTIONS)[number]

export const VISUALS = ['saas', 'api', 'ecom', 'mobile', 'vitrine', 'reprise'] as const // les dessins de ServiceVisuals.jsx
export type ServicesContent = {
  title: string
  tabs: {
    label: string
    short: string // le nom de l'onglet sur téléphone ; vide : le même
    intro: string
    items: { title: string; desc: string; visual: (typeof VISUALS)[number] | ''; shown: boolean }[]
  }[] // toujours deux : les entreprises, puis les indépendants
  join: { shown: boolean; title: string; desc: string; cta: string } // la carte sombre du premier onglet
  processTitle: string
  processText: string
  steps: { title: string; text: string }[]
}
export type JourneyContent = {
  title: string
  text: string
  steps: { period: string; title: string; text: string; tags: string[]; linkLabel: string; linkUrl: string }[] // la plus récente d'abord
}
export type ToolsContent = {
  title: string
  text: string
  rows: { name: string; logo: string }[][] // toujours trois ; `logo` : un nom de src/logos.json, vide : les initiales
}
export type SectionContents = { services: ServicesContent; parcours: JourneyContent; outils: ToolsContent }
type AnySection = SectionContents[SectionName]

export const sections = sqliteTable('sections', {
  name: text({ enum: SECTIONS }).primaryKey(),
  draft: text({ mode: 'json' }).$type<AnySection>(),
})

export const sectionVersions = sqliteTable(
  'section_versions',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    section: text({ enum: SECTIONS }).notNull().references(() => sections.name),
    publishedAt: integer('published_at', { mode: 'timestamp_ms' }).notNull(),
    content: text({ mode: 'json' }).$type<AnySection>().notNull(),
  },
  (t) => [index('section_versions_latest').on(t.section, t.id)]
)
