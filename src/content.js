// All copy lives here, except the projects, the reviews and the profile (see /admin). Edit this, not the components.
// [À REMPLIR] marks a placeholder for Hermes to fill in.

export const content = {
  // Nom public, ecrit pareil partout (pied de page, portrait).
  name: 'Hermès Kongo',
  location: 'Ouagadougou',

  // Meme ordre que les sections de la page (App.jsx).
  nav: [
    { id: 'work', label: 'Projets' },
    { id: 'services', label: 'Services' },
    { id: 'expertise', label: 'Outils' },
    { id: 'avis', label: 'Avis' },
    { id: 'about', label: 'Qui suis-je' },
    { id: 'parcours', label: 'Parcours' },
    { id: 'articles', label: 'Articles' },
  ],

  // Les articles s'ecrivent dans /admin. Les cles de `topics` sont celles de la base.
  articles: {
    title: 'Articles',
    lead: 'Mes derniers articles',
    text: 'Ce que je construis, et ce que j’apprends en le construisant.',
    topics: { conseils: 'Conseils', technique: 'Technique' },
    ask: { title: 'Une question, un projet ?', text: 'Écrivez-moi, je réponds sous 24 h.' },
  },

  // Parcours : seulement des faits verifiables, du plus ancien au plus recent
  // (la page les affiche dans l'ordre inverse, la derniere etape ouverte).
  // `link` ajoute un lien a l'etape.
  parcours: {
    lead: 'Mon parcours dans la tech',
    text: 'Des premiers tutoriels, fin 2021, aux applications publiées sur les stores.',
    steps: [
      {
        period: 'Fin 2021',
        title: 'Les premiers pas, avec Grafikart',
        text: "Je commence le développement web en autodidacte avec les tutoriels de Grafikart : HTML, CSS, JavaScript et PHP, puis l’algorithmique et les bases de la programmation.",
        tags: ['HTML', 'CSS', 'JavaScript', 'PHP'],
        link: { label: 'grafikart.fr', url: 'https://grafikart.fr' },
      },
      {
        period: '2022 — 2024',
        title: 'Des projets pour progresser',
        text: 'Je consolide mes compétences en construisant des projets personnels, de la classe de première au lycée jusqu’à ma première année d’université, en parallèle de mes études.',
      },
      {
        period: '2024',
        title: 'IGA Casablanca',
        text: 'J’intègre IGA Casablanca, où je suis aujourd’hui en 3ᵉ année.',
      },
      {
        period: '2026',
        title: 'Smart-Elec : 2ᵉ place',
        text: 'Station météo connectée : capteurs Arduino, backend Python et tableau de bord web en direct. Un projet primé au concours.',
        tags: ['Arduino', 'Python', 'Flask-SocketIO'],
      },
      {
        period: '2026',
        title: 'Open source : Seedly',
        text: 'Un outil en ligne de commande publié sur npm : il génère des jeux de données PostgreSQL cohérents en lisant le schéma.',
        tags: ['TypeScript', 'npm', 'PostgreSQL'],
      },
      {
        period: '2026',
        title: 'Elgo, une plateforme de livraison',
        text: 'Une plateforme montée entre associés, dont je suis le seul développeur : environ 8 mois de développement, et j’en assure toujours l’évolution. Trois applications mobiles publiées sur l’App Store et Google Play, deux back-offices web et une API centrale testée (près de 1 800 tests d’intégration).',
        tags: ['Flutter', 'Node.js', 'PostgreSQL', 'Socket.IO'],
      },
      {
        period: 'Aujourd’hui',
        title: 'Freelance, ouvert à une collaboration',
        text: 'Freelance depuis 2024, à distance. C’est dans ce cadre que j’ai réalisé Apicore, La Kollection et le serveur mail de QuakBox. Je travaille sur des plateformes web, des boutiques en ligne, des sites vitrines et des logiciels internes, et je suis ouvert à rejoindre une équipe, à distance.',
        tags: ['Plateformes web', 'E-commerce', 'Logiciels internes', 'À distance'],
      },
    ],
  },

  // Trois rangees d'outils qui defilent. Tous servent dans au moins un projet
  // ci-dessous ou dans mon travail courant.
  expertise: {
    lead: 'Les outils avec lesquels je travaille',
    text: 'Interface, mobile, serveur, base de données et mise en production\u00a0: je couvre toute la chaîne.',
    rows: [
      ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'Flutter', 'React Native', 'Vite'],
      ['Node.js', 'Express', 'PostgreSQL', 'REST API', 'Socket.IO', 'Redis', 'Prisma', 'Python'],
      ['Git', 'Docker', 'Figma', 'Nginx', 'Cloudflare', 'Postfix', 'SQLite', 'Arduino'],
    ],
    // Logo devant chaque outil (fichiers de public/logos/<slug>.svg et
    // <slug>-color.svg). Un outil absent de cette table porte ses initiales.
    icons: {
      'React': 'react',
      'Next.js': 'nextdotjs',
      'TypeScript': 'typescript',
      'Tailwind CSS': 'tailwindcss',
      'Framer Motion': 'framer',
      'Flutter': 'flutter',
      'React Native': 'react', // meme symbole que React
      'Node.js': 'nodedotjs',
      'Express': 'express',
      'PostgreSQL': 'postgresql',
      'Socket.IO': 'socketdotio',
      'Redis': 'redis',
      'Prisma': 'prisma',
      'Python': 'python',
      'Nginx': 'nginx',
      'Cloudflare': 'cloudflare',
      'SQLite': 'sqlite',
      'Arduino': 'arduino',
      'Git': 'git',
      'Docker': 'docker',
      'Figma': 'figma',
      'Vite': 'vite',
    },
  },

  // Les projets eux-memes vivent dans la base : ils s'ecrivent dans /admin.
  work: {
    lead: 'Des projets réels, de l’application au serveur',
    text: 'Applications mobiles, plateformes web, infrastructure, outil open source, objet connecté : voici ce que j’ai construit récemment.',
    more: 'Et aussi',
  },

  // Services : volontairement simple, sans prix ni options. Chaque ligne ouvre
  // un e-mail deja titre avec le service choisi.
  // Deux onglets : chacun porte ses quatre services. `icon` designe le dessin
  // dans Services.jsx (vitrine, saas, ecom, mobile, api, reprise).
  services: {
    lead: 'Ce que je construis pour vous',
    // Le deroule d'un projet, sous les cartes. Pas de prix affiche : sur devis.
    process: {
      title: 'Comment on travaille',
      note: 'Tarif sur devis : le prix et le délai sont fixés avant de commencer.',
      steps: [
        { title: 'On échange', text: 'Par message ou en appel : votre besoin, vos délais et votre budget.' },
        { title: 'Un devis clair', text: 'Ce qui sera livré, le prix et le délai, par écrit.' },
        { title: 'Le développement', text: 'Après validation et acompte, je construis et je vous montre l’avancement régulièrement.' },
        { title: 'La mise en ligne', text: 'Livraison, prise en main, et je reste joignable pour la suite.' },
      ],
    },
    // Le premier onglet est celui ouvert par defaut : les entreprises.
    audiences: [
      {
        id: 'entreprises',
        label: 'Entreprises',
        intro: 'Un produit à lancer, un outil interne à créer ou un développeur de plus dans votre équipe : je prends en charge l’interface, le serveur et la mise en production.',
        items: [
          {
            icon: 'saas',
            title: 'SaaS et outils métier',
            desc: 'Comptes, rôles, tableau de bord et abonnements : le produit que vous vendez, ou le logiciel dont vos équipes se servent chaque jour.',
          },
          {
            icon: 'api',
            title: 'API et intégrations',
            desc: 'Une API documentée et testée, reliée à vos outils : paiement, Mobile Money, notifications et temps réel.',
          },
          {
            icon: 'ecom',
            title: 'Plateforme web',
            desc: 'Vos clients commandent, suivent et échangent en ligne ; vous pilotez l’activité depuis un back-office.',
          },
          {
            icon: 'mobile',
            title: 'Application mobile',
            desc: 'iOS et Android, de la maquette à la publication, reliées à votre back-end.',
          },
        ],
        // Bandeau sous les cartes : l'offre d'integrer l'equipe, a distance.
        join: {
          title: 'Intégrer votre équipe, à distance',
          desc: 'Je suis aussi ouvert à une collaboration plus durable : rejoindre votre entreprise comme développeur, à distance, et travailler avec vos équipes.',
          cta: 'Proposer une collaboration',
          type: 'Collaboration à distance', // choix du formulaire du contact
        },
      },
      {
        id: 'commerces',
        label: 'Indépendants et commerces',
        short: 'Commerces', // libelle de l'onglet sur telephone
        intro: 'Commerçant, artisan, indépendant, créateur : un outil à votre mesure, simple à faire vivre au quotidien.',
        items: [
          {
            icon: 'vitrine',
            title: 'Site vitrine',
            desc: 'Un site rapide et soigné qui présente votre activité et transforme les visiteurs en contacts.',
          },
          {
            icon: 'ecom',
            title: 'Boutique en ligne',
            desc: 'Catalogue, panier et paiement en ligne pour vendre sans intermédiaire, avec un espace pour tout gérer.',
          },
          {
            icon: 'mobile',
            title: 'Application mobile',
            desc: 'iOS et Android, de la maquette à la publication sur les stores.',
          },
          {
            icon: 'reprise',
            title: 'Reprise de projet',
            desc: 'Un site ou une application à terminer, un bug à corriger : je reprends, je stabilise et je mets en ligne.',
          },
        ],
      },
    ],
  },

  // Les avis eux-memes s'ecrivent dans /admin.
  testimonials: {
    lead: 'Ce que disent mes clients',
    text: 'Leurs mots, dans leur langue d’origine.',
  },

  // `types` : les pastilles « Type de projet » du formulaire.
  contact: {
    lead: 'Un projet en tête ?',
    body: 'Application, plateforme, site ou serveur : décrivez votre besoin en quelques lignes.',
    response: 'Réponse sous 24 h',
    types: [
      'Application mobile',
      'Plateforme web',
      'Site vitrine',
      'Boutique en ligne',
      'SaaS et outils métier',
      'API et intégrations',
      'Serveur et mise en production',
      'Reprise de projet',
      'Collaboration à distance',
      'Autre',
    ],
    // « Pour quand ? » : facultatif, ajoute une ligne « Délai » au message.
    when: ['Urgent', 'Sous 1 mois', '2 à 3 mois', 'Flexible'],
  },
}
