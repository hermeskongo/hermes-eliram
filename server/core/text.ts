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
