import { env } from 'cloudflare:workers'
import { expect, test } from 'vitest'
import { projectChanges } from '../server/modules/projects/rules'
import { published } from '../server/modules/projects/store'

test('les huit projets repris du site respectent les règles des fiches', async () => {
  const all = await published(env)
  expect(all.map((p) => p.slug)).toEqual(['elgo', 'la-kollection', 'apicore', 'quakbox', 'habitudes', 'fluently', 'seedly', 'station-meteo-iot'])
  expect(all.filter((p) => p.featured)).toHaveLength(4)
  for (const project of all) expect(projectChanges.parse(project), project.name).toEqual(project)
})
