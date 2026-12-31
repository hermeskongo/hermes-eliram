import { and, desc, eq, notInArray, sql } from 'drizzle-orm'
import { withBackup } from '../../core/backup'
import { versioned, type Version } from '../../core/versions'
import { database } from '../../db/client'
import { SECTIONS, sections, sectionVersions, type SectionContents, type SectionName, type ServicesContent } from '../../db/schema'
import type { Bindings } from '../../env'

/* Une section : sa ligne (le brouillon) et ses versions. Son nom dit la forme de son contenu. */
const section = <N extends SectionName>(name: N) => {
  type C = SectionContents[N]
  const mine = eq(sectionVersions.section, name)
  const newest = desc(sectionVersions.id)
  return versioned<C>({
    read: async (env, versions) => {
      const db = database(env)
      const [[row], history] = await db.batch([
        db.select({ draft: sections.draft }).from(sections).where(eq(sections.name, name)),
        db.select({ id: sectionVersions.id, publishedAt: sectionVersions.publishedAt, content: sectionVersions.content }).from(sectionVersions).where(mine).orderBy(newest).limit(versions),
      ])
      return { draft: (row?.draft ?? null) as C | null, history: history as Version<C>[] }
    },
    saveDraft: (env, draft) => database(env).update(sections).set({ draft }).where(eq(sections.name, name)),
    add: (env, content, kept) => {
      const db = database(env)
      return db.batch([
        db.insert(sectionVersions).values({ section: name, content, publishedAt: new Date() }),
        db.update(sections).set({ draft: null }).where(eq(sections.name, name)),
        db.delete(sectionVersions).where(and(mine, notInArray(sectionVersions.id, db.select({ id: sectionVersions.id }).from(sectionVersions).where(mine).orderBy(newest).limit(kept)))),
      ])
    },
    after: (env) => [saveBackup(env)],
  })
}
export const contents = { services: section('services'), parcours: section('parcours'), outils: section('outils') }

/* Les trois contenus en ligne, en une seule lecture. */
const { read, save: saveBackup } = withBackup('sections', async (env): Promise<SectionContents> => {
  const newest = sql`${sectionVersions.id} IN (SELECT max(id) FROM section_versions GROUP BY section)`
  const rows = await database(env).select({ name: sectionVersions.section, content: sectionVersions.content }).from(sectionVersions).where(newest)
  if (rows.length !== SECTIONS.length) throw new Error('Les sections ne sont pas dans la base : migrations à appliquer.')
  return Object.fromEntries(rows.map((r) => [r.name, r.content])) as SectionContents
})

/* Ce que le site reçoit : un service masqué n'en fait pas partie, un onglet ou une rangée vide non plus. */
const TABS = ['entreprises', 'commerces'] as const
const toPublic = ({ services: { tabs, join: { shown: joinShown, ...join }, ...services }, parcours, outils }: SectionContents) => ({
  services: { ...services, tabs: tabs.map((tab, i) => publicTab(tab, TABS[i], i === 0 && joinShown ? join : null)).filter((tab) => tab.items.length || tab.join) },
  parcours,
  outils: { ...outils, rows: outils.rows.filter((row) => row.length) },
})
const publicTab = <J>({ items, ...tab }: ServicesContent['tabs'][number], id: (typeof TABS)[number] | undefined, join: J) => ({
  id,
  ...tab,
  items: items.filter((s) => s.shown).map(({ shown, ...s }) => s),
  join,
})
export const publicSections = async (env: Bindings) => toPublic(await read(env))

/* Avec les modifications de l'une d'elles, à ne montrer qu'à la personne connectée. */
export async function previewSections(env: Bindings, name: SectionName) {
  const [live, { draft }] = await Promise.all([read(env), contents[name].latest(env, 1)])
  return toPublic(draft ? { ...live, [name]: draft } : live)
}
