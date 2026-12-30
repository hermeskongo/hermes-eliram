import { desc } from 'drizzle-orm'
import { withBackup } from '../../core/backup'
import { database } from '../../db/client'
import { profile, profileVersions, type ProfileContent } from '../../db/schema'
import type { Bindings } from '../../env'
import { openFile } from '../files/store'

/* L'adresse de chaque CV ne change jamais : elle a pu être envoyée. */
export const CV = { fr: '/cv/CV-Hermes-KONGO.pdf', en: '/cv/CV-Hermes-KONGO-EN.pdf' } as const
export type CvLang = keyof typeof CV

/* La ligne du profil et ses versions, la plus récente d'abord. */
export async function everything(env: Bindings, versions = 100) {
  const db = database(env)
  const [[state], history] = await db.batch([db.select().from(profile), db.select().from(profileVersions).orderBy(desc(profileVersions.id)).limit(versions)])
  const live = history[0]
  if (!state || !live) throw new Error('Le profil n’est pas dans la base : migrations à appliquer.')
  return { state, live, history }
}

const { read, save: saveBackup } = withBackup('profil', async (env) => {
  const { state, live } = await everything(env, 1)
  return { content: live.content, available: state.available, note: state.available ? state.availableNote : state.busyNote }
})
export { saveBackup }
type Live = Awaited<ReturnType<typeof read>>

/* Ce que le site reçoit. En aperçu, les CV s'ouvrent à leur adresse privée. */
function toPublic({ content: { cvFr, cvEn, ...content }, available, note }: Live, preview: boolean) {
  const at = (lang: CvLang, file: string) => (preview && file ? `/api/admin/documents/${file}` : CV[lang])
  return { ...content, cv: { fr: at('fr', cvFr), en: cvEn && at('en', cvEn) }, available, note, preview }
}
export const publicProfile = async (env: Bindings) => toPublic(await read(env), false)

/* Les modifications pas encore en ligne, à ne montrer qu'à la personne connectée. */
export async function previewProfile(env: Bindings) {
  const [live, { state }] = await Promise.all([read(env), everything(env, 1)])
  return toPublic({ ...live, content: state.draft ?? live.content }, true)
}

/* Le CV en ligne. Vide : c'est encore celui du dépôt. */
export async function openCv(env: Bindings, lang: CvLang): Promise<Response | null> {
  const { cvFr, cvEn } = (await read(env)).content as ProfileContent
  return openFile(env, 'pdf', lang === 'fr' ? cvFr : cvEn, 'public, max-age=0, must-revalidate')
}
