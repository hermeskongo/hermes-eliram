import { motion, useReducedMotion } from 'framer-motion'
import { content } from '../content'
import { useIntroDone } from '../motion/intro'

/*
  WhatsApp, le moyen le plus rapide de me joindre : le glyphe, un lien qui
  ouvre la conversation avec une premiere phrase deja ecrite, et le bouton
  rond fixe en bas a droite de la page, present partout une fois l'ouverture
  terminee. Il passe sous le menu du telephone (z-30) et sous la fiche d'un
  projet (z-80).
*/
export const WA_PATH =
  'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z'

export function WhatsAppGlyph({ className = 'h-6 w-6' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d={WA_PATH} />
    </svg>
  )
}

export function whatsappLink(text = 'Bonjour Hermès, j’ai un projet\u00a0: ') {
  return `${content.identity.whatsapp.url}?text=${encodeURIComponent(text)}`
}

export default function WhatsAppButton() {
  const go = useIntroDone()
  const reduce = useReducedMotion()
  return (
    <motion.a
      href={whatsappLink()}
      target="_blank"
      rel="noreferrer"
      aria-label="Écrire sur WhatsApp"
      data-cursor="WhatsApp"
      initial={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
      animate={go ? { opacity: 1, scale: 1 } : { opacity: 0, scale: reduce ? 1 : 0.6 }}
      transition={{ duration: 0.6, delay: 1.2, ease: [0.16, 1, 0.3, 1] }}
      className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-[25] grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_18px_40px_-14px_rgba(18,26,36,0.55)] ring-1 ring-black/5 transition-transform duration-300 hover:scale-105 sm:right-7"
    >
      <WhatsAppGlyph className="h-7 w-7" />
    </motion.a>
  )
}
