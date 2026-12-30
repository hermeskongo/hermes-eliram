import { z } from 'zod'
import { isWebUrl, line, paragraph } from '../../core/text'

const required = (max: number, message: string) => line(max).pipe(z.string().min(1, message))
const percent = z.number().int().min(0).max(100)
const pdf = z.string().regex(/^([0-9a-f]{32}\.pdf)?$/, 'Fichier inconnu.')

/* Un numéro international : WhatsApp ne sait pas ouvrir les autres. */
const isPhone = (text: string) => /^\+[\d ().-]+$/.test(text) && /^\d{8,15}$/.test(text.replace(/\D/g, ''))

/* Tout le profil, d'un bloc. L'ordre des champs est celui de la base : deux profils
   identiques s'écrivent pareil. */
export const profileContent = z.object({
  headline: paragraph(120)
    .transform((s) => s.split('\n').map((l) => l.trim()).filter(Boolean).join('\n'))
    .pipe(z.string().min(1, 'Écrivez la grande phrase.').refine((s) => s.split('\n').length <= 4, 'Quatre lignes au plus.')),
  intro: paragraph(300),
  statsTitle: line(80),
  statsText: paragraph(240),
  projectsLabel: line(80),
  stats: z.array(z.object({ value: required(8, 'Écrivez le chiffre.'), label: required(80, 'Dites ce que compte ce chiffre.') })).max(5, 'Cinq chiffres au plus.'),
  aboutTitle: required(80, 'Écrivez le titre.'),
  about: paragraph(3000).pipe(z.string().min(1, 'Écrivez votre présentation.')),
  photo: z.string().regex(/^\/(personal-brand\.webp|images\/[0-9a-f]{32}\.jpg)$/, 'Image inconnue.'),
  photoX: percent,
  photoY: percent,
  cvFr: pdf,
  cvEn: pdf,
  email: line(160).pipe(z.email('Cette adresse e-mail est incomplète.')),
  whatsapp: line(30).pipe(z.string().refine(isPhone, 'Écrivez le numéro avec son indicatif : +226 …')),
  socials: z
    .array(z.object({ label: required(30, 'Donnez le nom du réseau.'), url: line(500).pipe(z.string().refine(isWebUrl, 'Ce lien doit commencer par https://')) }))
    .max(8, 'Huit réseaux au plus.'),
})

export const availability = z
  .object({ available: z.boolean(), availableNote: line(60), busyNote: line(60) })
  .superRefine((v, ctx) => {
    const shown = v.available ? 'availableNote' : 'busyNote'
    if (!v[shown]) ctx.addIssue({ code: 'custom', path: [shown], message: 'Écrivez la phrase à montrer.' })
  })
