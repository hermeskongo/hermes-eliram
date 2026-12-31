import { z } from 'zod'
import logos from '../../../src/logos.json'
import { isWebUrl, line, paragraph } from '../../core/text'
import { VISUALS, type SectionContents, type SectionName } from '../../db/schema'

const required = (max: number, message: string) => line(max).pipe(z.string().min(1, message))
const title = required(80, 'Écrivez le titre.')

/* Le type de projet du formulaire de contact porte le nom du service : 60 caractères, comme lui. */
const service = z.object({
  title: required(60, 'Donnez un nom à ce service.'),
  desc: paragraph(240).pipe(z.string().min(1, 'Décrivez ce service.')),
  visual: z.enum([...VISUALS, '']),
  shown: z.boolean(),
})
const services = z.object({
  title,
  tabs: z
    .array(z.object({ label: required(40, 'Donnez un nom à cet onglet.'), short: line(20), intro: paragraph(300), items: z.array(service).max(8, 'Huit services au plus par onglet.') }))
    .length(2)
    .superRefine((tabs, ctx) => {
      // Dans un même onglet, deux services du même nom : on ne saurait plus lequel a été choisi.
      tabs.forEach(({ items }, t) => items.forEach((s, i) => items.findIndex((other) => other.title === s.title) < i && ctx.addIssue({ code: 'custom', path: [t, 'items', i, 'title'], message: 'Un autre service de cet onglet porte déjà ce nom.' })))
    }),
  join: z.object({ shown: z.boolean(), title, desc: paragraph(240), cta: required(40, 'Écrivez le texte du bouton.') }),
  processTitle: line(80),
  processText: paragraph(240),
  steps: z.array(z.object({ title: required(40, 'Donnez un titre à cette étape.'), text: paragraph(160) })).max(6, 'Six étapes au plus.'),
})

const parcours = z.object({
  title,
  text: paragraph(240),
  steps: z
    .array(
      z
        .object({
          period: required(24, 'Dites quand.'),
          title: required(80, 'Donnez un titre à cette étape.'),
          text: paragraph(800).pipe(z.string().min(1, 'Racontez cette étape.')),
          tags: z.array(required(40, 'Un mot-clé est vide.')).max(8, 'Huit mots-clés au plus.'),
          linkLabel: line(60),
          linkUrl: line(500).pipe(z.string().refine((url) => !url || isWebUrl(url), 'Ce lien doit commencer par https://')),
        })
        .superRefine((s, ctx) => {
          if (s.linkUrl && !s.linkLabel) ctx.addIssue({ code: 'custom', path: ['linkLabel'], message: 'Écrivez le texte du lien.' })
          if (s.linkLabel && !s.linkUrl) ctx.addIssue({ code: 'custom', path: ['linkUrl'], message: 'Collez l’adresse du lien.' })
        })
    )
    .max(30, 'Trente étapes au plus.'),
})

const LOGOS = new Set(['', ...logos.map(([, logo]) => logo)])
const outils = z.object({
  title,
  text: paragraph(240),
  rows: z
    .array(
      z
        .array(z.object({ name: required(30, 'Donnez le nom de cet outil.'), logo: z.string().refine((logo) => LOGOS.has(logo), 'Logo inconnu.') }))
        .max(20, 'Vingt outils au plus par rangée.')
    )
    .length(3),
})

/* L'ordre des champs est celui de la base : deux contenus identiques s'écrivent pareil. */
export const sectionRules: { [N in SectionName]: z.ZodType<SectionContents[N]> } = { services, parcours, outils }
