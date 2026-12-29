import Icon from './icons'

const TONES = {
  white: 'bg-white text-ink shadow-tile hover:bg-white/80',
  dark: 'bg-ink text-white hover:bg-ink/85',
  soft: 'bg-white/45 text-ink hover:bg-white/70',
  muted: 'bg-muted text-ink hover:bg-line',
}

/* Le bouton du site : une pastille, une fleche qui avance un peu au survol. */
export default function Button({ as: Tag = 'a', tone = 'dark', size = 'md', icon = 'arrow', className = '', children, ...props }) {
  return (
    <Tag
      className={`group/b inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium leading-none transition-[background-color,transform] duration-200 active:scale-[0.97] ${
        size === 'lg' ? 'h-12 px-5 sm:px-6 text-[15px]' : 'h-11 px-5 text-sm'
      } ${TONES[tone]} ${className}`}
      {...props}
    >
      {children}
      {icon && <Icon name={icon} className="h-4 w-4 transition-transform duration-300 group-hover/b:translate-x-0.5" />}
    </Tag>
  )
}
