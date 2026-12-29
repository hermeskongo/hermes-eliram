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
