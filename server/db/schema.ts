import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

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
