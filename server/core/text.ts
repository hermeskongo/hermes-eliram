import { z } from 'zod'

/* Les champs de texte, nettoyés de la même façon partout. */

// Les caractères de contrôle n'ont rien à faire dans un formulaire.
const CONTROL = /[\u0000-\u0009\u000b-\u001f\u007f]/g

/* Une seule ligne. */
export const line = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(CONTROL, ' ').replace(/\s+/g, (space) => (space === ' ' ? space : ' ')).trim())
    .pipe(z.string().max(max, `Ce champ dépasse ${max} caractères.`))

/* Un texte, avec ses retours à la ligne. */
export const paragraph = (max: number, message = `Ce texte dépasse ${max.toLocaleString('fr-FR')} caractères.`) =>
  z
    .string()
    .transform((s) => s.replace(/\r\n?/g, '\n').replace(CONTROL, ' ').trim())
    .pipe(z.string().max(max, message))

/* Une vraie adresse web : jamais « javascript: » ou autre, elle s'ouvre depuis le site public. */
export const isWebUrl = (url: string) => /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(url) && URL.canParse(url)

/* Une image envoyée depuis l'espace privé, ou un fichier de public/projects/. */
export const image = z.string().regex(/^\/(images\/[0-9a-f]{32}\.jpg|projects\/[a-z0-9-]+\.(webp|jpg))$/, 'Image inconnue.')

/* Un texte tapé à la main : la ponctuation française ne doit pas finir seule en début de ligne. */
export const typeset = (text: string) => text.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
