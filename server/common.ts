import { Hono, type Context } from 'hono'
import { SECTIONS } from './db/schema'
import type { AppEnv } from './env'
import { hasArticles } from './modules/articles/store'
import { hasSession } from './modules/auth/session'
import { previewProfile, publicProfile } from './modules/profile/store'
import { previewSections, publicSections } from './modules/sections/store'

/* Les données, ou rien si tout est en panne. */
export const orNothing = <T>(promise: Promise<T>) =>
  promise.catch((error) => {
    console.error(error)
    return undefined
  })

/* « ?apercu=services » : la page telle qu'elle sera une fois ces modifications publiées.
   « ?apercu » tout court : le profil. */
async function previewOf(c: Context<AppEnv>) {
  const asked = c.req.query('apercu')
  if (asked === undefined || !(await hasSession(c))) return ''
  return SECTIONS.find((name) => name === asked) ?? 'profil'
}

/*
  Ce que toutes les pages reçoivent : le profil, pour les contacts, le CV et la
  disponibilité ; les sections, pour le menu et les types de projet du formulaire ;
  et `blog` : il y a des articles, le menu montre leur lien.
*/
export async function common(c: Context<AppEnv>, { mayPreview = false } = {}) {
  const preview = mayPreview ? await previewOf(c) : ''
  const [profile, sections, blog] = await Promise.all([
    orNothing(preview === 'profil' ? previewProfile(c.env) : publicProfile(c.env)),
    orNothing(preview && preview !== 'profil' ? previewSections(c.env, preview) : publicSections(c.env)),
    orNothing(hasArticles(c.env)),
  ])
  return { profile, sections, ...(blog && { blog }), ...(preview && { preview }) }
}
export type Common = Awaited<ReturnType<typeof common>>

/* Le site ne le demande que si la page est arrivée sans. */
export const commonRoute = new Hono<AppEnv>().get('/', async (c) => c.json(await common(c, { mayPreview: true })))
