import { desc, notInArray } from 'drizzle-orm'
import { withBackup } from '../../core/backup'
import { versioned } from '../../core/versions'
import { database } from '../../db/client'
import { profile, profileVersions, type ProfileContent } from '../../db/schema'
import type { Bindings } from '../../env'
import { openFile, sweepFiles } from '../files/store'

/* L'adresse de chaque CV ne change jamais : elle a pu être envoyée. */
export const CV = { fr: '/cv/CV-Hermes-KONGO.pdf', en: '/cv/CV-Hermes-KONGO-EN.pdf' } as const
export type CvLang = keyof typeof CV

const NEWEST = desc(profileVersions.id)

/* La seule ligne du profil : la disponibilité, et le brouillon. */
export async function state(env: Bindings) {
  const [row] = await database(env).select().from(profile)
  if (!row) throw new Error('Le profil n’est pas dans la base : migrations à appliquer.')
  return row
}

export const content = versioned<ProfileContent>({
  read: async (env, versions) => {
    const db = database(env)
    const [[row], history] = await db.batch([db.select({ draft: profile.draft }).from(profile), db.select().from(profileVersions).orderBy(NEWEST).limit(versions)])
    return { draft: row?.draft ?? null, history }
  },
  saveDraft: (env, draft) => database(env).update(profile).set({ draft }),
  add: (env, content, kept) => {
    const db = database(env)
    return db.batch([
      db.insert(profileVersions).values({ content, publishedAt: new Date() }),
      db.update(profile).set({ draft: null }),
      db.delete(profileVersions).where(notInArray(profileVersions.id, db.select({ id: profileVersions.id }).from(profileVersions).orderBy(NEWEST).limit(kept))),
    ])
  },
  after: (env) => [saveBackup(env), sweepFiles(env)],
})

type Live = { content: ProfileContent; available: boolean; note: string }
const { read, save: saveBackup } = withBackup('profil', async (env): Promise<Live> => {
  const [{ live }, { available, availableNote, busyNote }] = await Promise.all([content.latest(env, 1), state(env)])
  return { content: live.content, available, note: available ? availableNote : busyNote }
})
export { saveBackup }

/* Ce que le site reçoit. En aperçu, les CV s'ouvrent à leur adresse privée. */
function toPublic({ content: { cvFr, cvEn, ...texts }, available, note }: Live, preview: boolean) {
  const at = (lang: CvLang, file: string) => (preview && file ? `/api/admin/documents/${file}` : CV[lang])
  return { ...texts, cv: { fr: at('fr', cvFr), en: cvEn && at('en', cvEn) }, available, note }
}
export const publicProfile = async (env: Bindings) => toPublic(await read(env), false)

/* Les modifications pas encore en ligne, à ne montrer qu'à la personne connectée. */
export async function previewProfile(env: Bindings) {
  const [live, { draft }] = await Promise.all([read(env), content.latest(env, 1)])
  return toPublic({ ...live, content: draft ?? live.content }, true)
}

/* Le CV en ligne. Vide : c'est encore celui du dépôt. */
export async function openCv(env: Bindings, lang: CvLang): Promise<Response | null> {
  const { cvFr, cvEn } = (await read(env)).content
  return openFile(env, 'pdf', lang === 'fr' ? cvFr : cvEn, 'public, max-age=0, must-revalidate')
}
