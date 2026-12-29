import { randomToken } from '../../core/crypto'
import { AppError } from '../../core/errors'
import { database } from '../../db/client'
import { projects } from '../../db/schema'
import type { Bindings } from '../../env'

/*
  Les images envoyées depuis l'espace privé. Le navigateur les réduit et les
  convertit en JPEG avant l'envoi (admin/images.ts) : ici on vérifie et on range.
  Une image ne change jamais : une nouvelle photo prend un nouveau nom.
*/
const FOLDER = 'projets/'
const NAME = /^[0-9a-f]{32}\.jpg$/
const DAY = 864e5

export async function storeImage(env: Bindings, body: ArrayBuffer): Promise<string> {
  const [a, b, c] = new Uint8Array(body)
  if (a !== 0xff || b !== 0xd8 || c !== 0xff) throw new AppError(415, 'Ce fichier n’est pas une image lisible.')
  const name = `${randomToken().slice(0, 32)}.jpg`
  await env.IMAGES.put(FOLDER + name, body, { httpMetadata: { contentType: 'image/jpeg' } })
  return `/images/${name}`
}

export const readImage = async (env: Bindings, name: string) => (NAME.test(name) ? env.IMAGES.get(FOLDER + name) : null)

/* Efface les images qu'aucun projet n'utilise plus. Celles du jour sont gardées :
   elles viennent peut-être d'être choisies dans une fiche pas encore enregistrée. */
export async function sweepImages(env: Bindings): Promise<void> {
  const rows = await database(env).select({ image: projects.image, shots: projects.shots }).from(projects)
  const used = new Set(rows.flatMap((r) => [r.image, ...r.shots.map((s) => s.src)]))
  let cursor: string | undefined
  do {
    const page = await env.IMAGES.list({ prefix: FOLDER, cursor })
    const old = page.objects.filter((o) => Date.now() - o.uploaded.getTime() > DAY && !used.has(`/images/${o.key.slice(FOLDER.length)}`))
    if (old.length) await env.IMAGES.delete(old.map((o) => o.key))
    cursor = page.truncated ? page.cursor : undefined
  } while (cursor)
}
