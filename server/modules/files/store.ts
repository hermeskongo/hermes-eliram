import { randomToken } from '../../core/crypto'
import { AppError } from '../../core/errors'
import { database } from '../../db/client'
import { articles, profile, profileVersions, projects } from '../../db/schema'
import type { Bindings } from '../../env'
import { imagesOf } from '../articles/text'

/*
  Les fichiers envoyés depuis l'espace privé, rangés dans R2. Les images arrivent
  déjà réduites et converties en JPEG par le navigateur (admin/files.ts) : ici on
  vérifie et on range. Un fichier ne change jamais : le suivant prend un nouveau nom.
*/
const KINDS = {
  image: { folder: 'projets/', name: /^[0-9a-f]{32}\.jpg$/, end: '.jpg', type: 'image/jpeg', start: [0xff, 0xd8, 0xff], refused: 'Ce fichier n’est pas une image lisible.' },
  pdf: { folder: 'cv/', name: /^[0-9a-f]{32}\.pdf$/, end: '.pdf', type: 'application/pdf', start: [0x25, 0x50, 0x44, 0x46], refused: 'Ce fichier n’est pas un PDF.' },
} as const
type Kind = keyof typeof KINDS
const DAY = 864e5

export async function storeFile(env: Bindings, kind: Kind, body: ArrayBuffer): Promise<string> {
  const { folder, end, type, start, refused } = KINDS[kind]
  const bytes = new Uint8Array(body)
  if (!start.every((byte, i) => bytes[i] === byte)) throw new AppError(415, refused)
  const name = randomToken().slice(0, 32) + end
  await env.IMAGES.put(folder + name, body, { httpMetadata: { contentType: type } })
  return name
}

/* Le fichier prêt à partir, ou rien. */
export async function openFile(env: Bindings, kind: Kind, name: string, cache: string): Promise<Response | null> {
  const file = KINDS[kind].name.test(name) ? await env.IMAGES.get(KINDS[kind].folder + name) : null
  if (!file) return null
  return new Response(file.body as unknown as BodyInit, {
    headers: { 'Content-Type': KINDS[kind].type, 'Content-Length': String(file.size), 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' },
  })
}

/* Efface les fichiers que plus rien n'utilise : ni un projet, ni un article, ni une version
   du profil.
   Ceux du jour sont gardés : ils viennent peut-être d'être choisis dans une fiche pas
   encore enregistrée. */
export async function sweepFiles(env: Bindings): Promise<void> {
  const db = database(env)
  const [works, texts, versions, drafts] = await db.batch([
    db.select({ image: projects.image, shots: projects.shots }).from(projects),
    db.select({ cover: articles.cover, body: articles.body, draft: articles.draft }).from(articles),
    db.select({ content: profileVersions.content }).from(profileVersions),
    db.select({ content: profile.draft }).from(profile),
  ])
  const used = new Set([
    ...works.flatMap((w) => [w.image, ...w.shots.map((s) => s.src)]),
    ...texts.flatMap(({ draft, ...live }) => [live, ...(draft ? [draft] : [])]).flatMap((t) => [t.cover, ...imagesOf(t.body)]),
    ...[...versions, ...drafts].flatMap(({ content }) => (content ? [content.photo, content.cvFr, content.cvEn] : [])),
  ].map((path) => path.replace('/images/', '')))
  for (const { folder } of Object.values(KINDS)) {
    let cursor: string | undefined
    do {
      const page = await env.IMAGES.list({ prefix: folder, cursor })
      const old = page.objects.filter((o) => Date.now() - o.uploaded.getTime() > DAY && !used.has(o.key.slice(folder.length)))
      if (old.length) await env.IMAGES.delete(old.map((o) => o.key))
      cursor = page.truncated ? page.cursor : undefined
    } while (cursor)
  }
}
