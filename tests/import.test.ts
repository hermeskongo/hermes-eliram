import { env } from 'cloudflare:workers'
import { expect, test } from 'vitest'
import saved from '../src/profile.json'
import { profileContent } from '../server/modules/profile/rules'
import { everything, publicProfile } from '../server/modules/profile/store'
import { projectChanges } from '../server/modules/projects/rules'
import { published } from '../server/modules/projects/store'
import { isFrom, reviewChanges } from '../server/modules/reviews/rules'
import { publishedReviews } from '../server/modules/reviews/store'

test('les huit projets repris du site respectent les règles des fiches', async () => {
  const all = await published(env)
  expect(all.map((p) => p.slug)).toEqual(['elgo', 'la-kollection', 'apicore', 'quakbox', 'habitudes', 'fluently', 'seedly', 'station-meteo-iot'])
  expect(all.filter((p) => p.featured)).toHaveLength(4)
  for (const project of all) expect(projectChanges.parse(project), project.name).toEqual(project)
})

test('les deux avis repris du site respectent les règles, et leur projet est relié', async () => {
  const all = await publishedReviews(env)
  expect(all.map((r) => [r.author, r.project?.slug])).toEqual([['Gatien Georges', 'quakbox'], ['Alice Traoré', 'apicore']])
  for (const { project, ...review } of all) {
    expect(reviewChanges.parse(review), review.author).toEqual(review)
    expect(isFrom(review.pull, review.quote), review.author).toBe(true)
  }
})

test('le profil repris du site respecte les règles, et c’est aussi le dernier recours du site', async () => {
  const { live } = await everything(env)
  // Le même texte, à la lettre : sinon l'écran Profil croirait à une modification.
  expect(JSON.stringify(profileContent.parse(live.content))).toBe(JSON.stringify(live.content))
  expect(await publicProfile(env)).toEqual({ ...saved, available: true, note: 'Missions et collaborations', preview: false })
})
