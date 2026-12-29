import { env } from 'cloudflare:workers'
import { Hono } from 'hono'
import { describe, expect, test, vi } from 'vitest'
import { app } from '../server/app'
import { onError } from '../server/core/errors'
import { limit, network } from '../server/core/limits'
import type { AppEnv } from '../server/env'

const SITE = 'https://site.test'
const call = (path: string, init?: RequestInit, bindings: Partial<AppEnv['Bindings']> = env) => app.request(SITE + path, init, bindings)

describe('le serveur', () => {
  test('répond, base comprise', async () => {
    const res = await call('/api/health')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
  })

  test('répond en JSON à une adresse inconnue', async () => {
    const res = await call('/api/nulle-part')
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'Adresse inconnue.' })
  })

  test('refuse une écriture venue d’un autre site', async () => {
    const post = (origin?: string) => call('/api/nulle-part', { method: 'POST', headers: origin ? { Origin: origin } : {} })
    for (const origin of [undefined, 'null', 'https://mechant.test', 'http://site.test', 'https://site.test.mechant.test']) {
      expect((await post(origin)).status, String(origin)).toBe(403)
    }
    expect((await post(SITE)).status, 'nos pages passent').toBe(404)
  })

  test('cache le détail d’une panne, et le garde dans le journal', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const DB = { prepare: () => { throw new Error('mot de passe de la base : 1234') } } as unknown as D1Database
    for (const broken of [{ ...env, DB }, { DB: env.DB }, { APP_SECRET: 'x' }]) {
      const res = await call('/api/health', undefined, broken)
      expect(res.status).toBe(500)
      expect(await res.json()).toEqual({ error: 'Le service est momentanément indisponible.' })
    }
    expect(log).toHaveBeenCalledTimes(3)
    log.mockRestore()
  })
})

describe('la limite d’envois', () => {
  const rule = { max: 3, seconds: 3600, message: 'Trop d’envois.' }
  const small = new Hono<AppEnv>().get('/:name', async (c) => {
    await limit(c, { ...rule, name: c.req.param('name') })
    return c.text('ok')
  })
  small.onError(onError)
  const hit = async (name: string, ip: string) => (await small.request(`/${name}`, { headers: { 'CF-Connecting-IP': ip } }, env)).status

  test('compte aussi les envois simultanés, visiteur par visiteur', async () => {
    const statuses = await Promise.all(Array.from({ length: 8 }, () => hit('a', '10.0.0.1')))
    expect(statuses.filter((s) => s === 200)).toHaveLength(3)
    expect(statuses.filter((s) => s === 429)).toHaveLength(5)
    expect(await hit('a', '10.0.0.2'), 'une autre personne').toBe(200)
    expect(await hit('b', '10.0.0.1'), 'une autre règle').toBe(200)
  })

  test('repart à zéro à la période suivante et efface les anciens compteurs', async () => {
    for (let i = 0; i < 3; i++) await hit('c', '10.0.0.3')
    expect(await hit('c', '10.0.0.3')).toBe(429)
    vi.useFakeTimers({ now: Date.now() + rule.seconds * 1000, toFake: ['Date'] })
    try {
      expect(await hit('c', '10.0.0.3')).toBe(200)
      const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM limits').first<{ n: number }>()
      expect(row?.n).toBe(1)
    } finally {
      vi.useRealTimers()
    }
  })

  test('ne garde aucune adresse IP dans la base', async () => {
    await hit('d', '203.0.113.77')
    const { results } = await env.DB.prepare('SELECT * FROM limits').all()
    expect(JSON.stringify(results)).not.toContain('203.0.113')
  })

  test('compte un bloc IPv6 comme une seule personne', () => {
    expect(network('2001:db8:1:2::1')).toBe(network('2001:0db8:0001:0002:ffff:1:2:3'))
    expect(network('2001:db8:1:2::1')).not.toBe(network('2001:db8:1:3::1'))
    expect(network('::1')).toBe('0:0:0:0')
    expect(network('10.0.0.1')).toBe('10.0.0.1')
  })
})
