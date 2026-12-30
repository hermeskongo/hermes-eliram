import { content } from '../content'
import { cv, HOME, profile, PROJECT } from '../data'
import { whatsappLink } from './WhatsApp'
import { Wrap } from './Section'

function Column({ title, links }) {
  return (
    <div>
      <h2 className="text-sm font-medium">{title}</h2>
      <ul className="mt-2">
        {links.map((l) => (
          <li key={l.label}>
            <a
              href={l.href}
              {...(l.download ? { download: l.download } : l.href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
              className="inline-flex min-h-[40px] items-center text-[15px] text-soft transition-colors duration-200 hover:text-ink"
            >
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Footer() {
  const { name, location, nav } = content
  const pages = nav.map((n) => ({ label: n.label, href: `${HOME}#${n.id}` }))
  return (
    <footer className="pb-24 pt-16 sm:pb-12 sm:pt-20">
      <Wrap>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <a href={HOME || '#top'} aria-label={PROJECT ? 'Accueil' : 'Haut de page'} className="inline-flex min-h-[44px] items-center text-lg font-semibold tracking-[-0.02em]">
              HK<span aria-hidden="true" className="text-accent">_</span>
            </a>
            <p className="mt-2 max-w-[260px] text-pretty text-[15px] leading-relaxed text-soft">
              Du premier écran à la production, un seul interlocuteur.
            </p>
          </div>
          <Column title="Travail" links={pages.slice(0, 3)} />
          <Column title="À propos" links={pages.slice(3)} />
          <Column
            title="Contact"
            links={[
              { label: 'WhatsApp', href: whatsappLink() },
              { label: 'E-mail', href: `mailto:${profile.email}` },
              ...profile.socials.map((s) => ({ label: s.label, href: s.url })),
              { label: 'CV (PDF)', ...cv('fr') },
              ...(cv('en') ? [{ label: 'CV in English (PDF)', lang: 'en', ...cv('en') }] : []),
            ]}
          />
        </div>
        <p className="mt-14 text-sm text-soft">
          © {new Date().getFullYear()} {name} · {location}
        </p>
      </Wrap>
    </footer>
  )
}
