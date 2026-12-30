import { z } from 'zod'
import { slug } from '../../core/slug'
import { image, isWebUrl, line, paragraph } from '../../core/text'
import { PROJECT_STATUSES } from '../../db/schema'

/* Un lien mène vers une adresse web, ou une section de l'accueil (#avis). */
const isLink = (url: string) => /^#[a-z-]+$/.test(url) || isWebUrl(url)

const words = (each: number, max: number, message: string) =>
  z
    .array(line(each))
    .transform((all) => [...new Set(all.filter(Boolean))])
    .pipe(z.array(z.string()).max(max, message))

const name = line(80).pipe(z.string().min(1, 'Donnez un nom au projet.'))

export const newProject = z.object({ name })

/* Tout ce que l'espace privé peut changer. Un champ absent ne bouge pas. */
export const projectChanges = z
  .object({
    name,
    slug,
    status: z.enum(PROJECT_STATUSES, 'Statut inconnu.'),
    featured: z.boolean(),
    pitch: paragraph(300),
    category: line(60),
    year: line(20),
    badge: line(40),
    image: image.or(z.literal('')),
    context: line(120),
    need: paragraph(3000),
    work: paragraph(6000),
    result: paragraph(3000),
    points: words(90, 5, 'Cinq points clés au plus.'),
    shots: z.array(z.object({ src: image, w: z.number().int().min(1).max(10_000), h: z.number().int().min(1).max(10_000), alt: line(120) })).max(10, 'Dix captures au plus.'),
    role: line(80),
    duration: line(60),
    stage: line(80),
    part: paragraph(3000),
    tags: words(40, 20, 'Vingt outils au plus.'),
    links: z
      .array(z.object({ label: line(40).pipe(z.string().min(1, 'Donnez un nom à ce lien.')), url: line(500).pipe(z.string().refine(isLink, 'Ce lien doit commencer par https://')) }))
      .max(6, 'Six liens au plus.'),
    install: line(200),
    similar: line(60),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Rien à modifier.')
