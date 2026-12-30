import Icon from '../ui/icons'

/* « Disponible · Missions et collaborations » : une pastille, avec un lien ou non. */
export default function Availability({ available, note, href = undefined, className = '', style = undefined }) {
  const Tag = href ? 'a' : 'p'
  return (
    <Tag
      href={href}
      style={style}
      className={`group inline-flex min-h-[34px] w-max items-center gap-2 rounded-[17px] border border-ink/[0.06] bg-card py-[5px] pl-1.5 text-left text-[13px] font-medium leading-tight shadow-tile ${href ? 'pr-3' : 'pr-3.5'} ${className}`}
    >
      <span className={`flex h-[22px] shrink-0 items-center rounded-full px-2 text-xs leading-none ${available ? 'bg-accentsoft text-accentink' : 'bg-ink/[0.08] text-ink/75'}`}>{available ? 'Disponible' : 'Occupé'}</span>
      <span className="min-w-0 break-words">{note}</span>
      {href && <Icon name="chevron" className="-ml-1 h-3.5 w-3.5 opacity-50 transition-transform duration-300 group-hover:translate-x-0.5" />}
    </Tag>
  )
}
