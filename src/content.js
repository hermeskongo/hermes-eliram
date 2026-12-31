// All copy lives here, except what is written in /admin. Edit this, not the components.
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

  // Les projets eux-memes vivent dans la base : ils s'ecrivent dans /admin.
  work: {
    lead: 'Des projets réels, de l’application au serveur',
    text: 'Applications mobiles, plateformes web, infrastructure, outil open source, objet connecté : voici ce que j’ai construit récemment.',
    more: 'Et aussi',
  },

  // Les avis eux-memes s'ecrivent dans /admin.
  testimonials: {
    lead: 'Ce que disent mes clients',
    text: 'Leurs mots, dans leur langue d’origine.',
  },

  // `types` : les pastilles « Type de projet » du formulaire. Un nom de service ne s'y
  // montre que si le service est en ligne ; ceux de `always` restent toujours (projectTypes).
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
    always: ['Serveur et mise en production', 'Collaboration à distance', 'Autre'],
    // « Pour quand ? » : facultatif, ajoute une ligne « Délai » au message.
    when: ['Urgent', 'Sous 1 mois', '2 à 3 mois', 'Flexible'],
  },
}

/* Les types de projet a proposer : les services en ligne et les types fixes, dans
   l'ordre de `types` ; un nouveau nom de service vient juste avant les types fixes. */
export function projectTypes(services) {
  const { types, always } = content.contact
  const names = [...new Set(services.tabs.flatMap((t) => t.items.map((s) => s.title)))]
  const known = types.filter((t) => always.includes(t) || names.includes(t))
  known.splice(known.indexOf(always[0]), 0, ...names.filter((n) => !types.includes(n)))
  return known
}
