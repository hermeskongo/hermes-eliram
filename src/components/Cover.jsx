import { motion, useReducedMotion } from 'framer-motion'
import Icon from '../ui/icons'
import { ease } from './Reveal'

/* QuakBox n'a pas de capture a montrer : ce qui a ete mis en place, a l'ecran. */
const MAIL = [
  ['lock', 'TLS', 'Sur tous les ports'],
  ['check', 'SPF, DKIM, DMARC', 'Domaine authentifié'],
  ['user', '52 alias', 'Configurés'],
  ['mail', 'Gmail et Outlook', 'Envoi et réception vérifiés'],
]
function MailServer() {
  const reduce = useReducedMotion()
  return (
    <div className="absolute inset-0 flex flex-col justify-center gap-[3%] bg-gradient-to-b from-card to-[#EAF3FA] dark:to-[#14283A] px-[7%] pb-[6%] sm:pb-0">
      {MAIL.map(([icon, t, s], i) => (
        <motion.div
          key={t}
          initial={reduce ? false : { opacity: 0, x: -14 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.15 + i * 0.12, ease }}
          className="flex items-center gap-3 rounded-xl border border-ink/[0.06] bg-card p-1.5 shadow-tile sm:p-2.5"
        >
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-accentsoft text-accentink sm:h-9 sm:w-9">
            <Icon name={icon} />
          </span>
          <span className="min-w-0 flex-1 text-left text-[13px] leading-[1.35]">
            <span className="block truncate font-medium">{t}</span>
            <span className="hidden truncate text-soft sm:block">{s}</span>
          </span>
          <span className="mr-1 h-2 w-2 rounded-full bg-[#2FB573]" />
        </motion.div>
      ))}
    </div>
  )
}

/* Pas encore d'image : le nom du projet, sur le quadrillage du site. */
const NameOnly = ({ name }) => (
  <span className="absolute inset-0 grid place-items-center bg-card">
    <span aria-hidden="true" className="paper-grid absolute inset-0" />
    <span className="relative line-clamp-2 break-words px-[8%] text-center text-[clamp(1.5rem,4vw,2.5rem)] font-medium leading-[1.15] tracking-[-0.03em]">{name}</span>
  </span>
)

/* Le visuel d'un projet, toujours au format 3:2. */
export default function Cover({ p, eager = false, className = '' }) {
  return (
    <div className={`relative aspect-[3/2] w-full overflow-hidden bg-line ${className}`}>
      {p.image ? (
        <img src={p.image} alt={`Aperçu de ${p.name}`} loading={eager ? 'eager' : 'lazy'} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      ) : p.slug === 'quakbox' ? (
        <MailServer />
      ) : (
        <NameOnly name={p.name} />
      )}
    </div>
  )
}
