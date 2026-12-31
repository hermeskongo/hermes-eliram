// Logos presque noirs : blancs sur fond sombre.
const DARK = new Set(
  'nextdotjs express socketdotio prisma angular remix threedotjs shadcnui symfony sanity openjdk rust django fastify bun deno mariadb apachekafka expo ios github vercel netlify railway render sentry pm2 notion anthropic numpy pandas resend drizzle betterauth googleplay letsencrypt paypal'.split(' ')
)

/* Le logo d'un outil (public/logos/<logo>-color.svg), ou ses initiales. */
export default function Logo({ name, logo }) {
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-card shadow-tile">
      {logo ? <img src={`/logos/${logo}-color.svg`} alt="" width="20" height="20" className={`h-5 w-5 ${DARK.has(logo) ? 'dark:brightness-0 dark:invert' : 'dark:brightness-125'}`} /> : <span className="text-xs font-semibold text-soft">{name.slice(0, 2)}</span>}
    </span>
  )
}
