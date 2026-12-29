import { env } from 'cloudflare:workers'
import { expect, test } from 'vitest'
import { app } from '../server/app'

const SITE = 'https://site.test'
const good = { name: 'Awa Traoré', company: 'Atelier', contact: 'awa@exemple.com', type: 'Plateforme web', delay: 'Urgent', message: 'Bonjour,\nune plateforme.' }

let visitors = 0
const post = (body: unknown, { ip = `10.1.0.${++visitors}`, type = 'application/json' } = {}) =>
  app.request(
    `${SITE}/api/requests`,
    { method: 'POST', headers: { Origin: SITE, 'Content-Type': type, 'CF-Connecting-IP': ip }, body: typeof body === 'string' ? body : JSON.stringify(body) },
    env
  )
const send = (over: Record<string, unknown> = {}, options?: { ip?: string; type?: string }) => post({ ...good, ...over }, options)
const rows = async () => (await env.DB.prepare('SELECT * FROM requests ORDER BY id').all()).results
const last = async () => (await rows()).at(-1)

test('enregistre la demande telle qu’écrite', async () => {
  const before = Date.now()
  expect((await send()).status).toBe(201)
  const row = await last()
  expect(row).toMatchObject({ ...good, status: 'nouvelle', notes: '' })
  expect(row?.created_at).toBeGreaterThanOrEqual(before)
})

test('accepte le minimum : nom, contact, type', async () => {
  expect((await post({ name: 'Ali', contact: '07425908', type: 'Autre' })).status).toBe(201)
  expect(await last()).toMatchObject({ name: 'Ali', company: '', delay: '', message: '' })
})

test('ignore ce qu’un visiteur n’a pas à choisir', async () => {
  await send({ id: 9999, status: 'gagnee', notes: 'x', created_at: 1, createdAt: 1 })
  const row = await last()
  expect(row).toMatchObject({ status: 'nouvelle', notes: '' })
  expect(row?.id).not.toBe(9999)
  expect(row?.created_at).toBeGreaterThan(1)
})

test('accepte un e-mail ou un numéro, avec ou sans indicatif', async () => {
  for (const contact of ['+226 07 42 59 08', '07425908', '00225 07-00-00-00-00', 'a.b+c@mail.exemple.bf']) {
    expect((await send({ contact })).status, contact).toBe(201)
  }
})

test('désigne le champ à corriger, et n’enregistre rien', async () => {
  const before = (await rows()).length
  for (const [over, field] of [
    [{ name: '   ' }, 'name'],
    [{ name: 'a'.repeat(101) }, 'name'],
    [{ contact: '' }, 'contact'],
    [{ contact: 'awa' }, 'contact'],
    [{ contact: '1234567' }, 'contact'],
    [{ contact: 'awa@exemple' }, 'contact'],
    [{ type: '' }, 'type'],
    [{ message: 'a'.repeat(4001) }, 'message'],
  ] as const) {
    const res = await send(over)
    const label = JSON.stringify(over).slice(0, 40)
    expect(res.status, label).toBe(400)
    const body = await res.json<{ error: string; field: string }>()
    expect(body.field, label).toBe(field)
    expect(body.error, label).toMatch(/^(Indiquez|Choisissez|Votre|Ce champ) /)
  }
  expect(await rows()).toHaveLength(before)
})

test('refuse proprement ce qui ne vient pas du formulaire', async () => {
  const before = (await rows()).length
  const bad: [string, Response, number][] = [
    ['JSON abîmé', await post('{'), 400],
    ['liste', await post('[]'), 400],
    ['objet à la place du nom', await send({ name: { a: 1 } }), 400],
    ['champ absent', await post({ name: 'Ali' }), 400],
    ['autre format', await send({}, { type: 'text/plain' }), 400],
    ['trop lourd', await send({ message: 'a'.repeat(30_000) }), 413],
    ['robot', await send({ website: 'http://spam.test' }), 400],
  ]
  for (const [label, res, status] of bad) {
    expect(res.status, label).toBe(status)
    expect((await res.json<{ error: string }>()).error, label).toMatch(/^(Demande illisible|Message trop long|L’envoi a été refusé)/)
  }
  expect(await rows()).toHaveLength(before)
})

test('garde un texte dangereux comme du simple texte', async () => {
  const name = `<img src=x onerror=alert(1)>'); DROP TABLE requests;--`
  expect((await send({ name })).status).toBe(201)
  expect(await last()).toMatchObject({ name })
})

test('cinq demandes par heure et par personne', async () => {
  const before = (await rows()).length
  const statuses = await Promise.all(Array.from({ length: 8 }, async () => (await send({}, { ip: '10.9.9.9' })).status))
  expect(statuses.filter((s) => s === 201)).toHaveLength(5)
  expect(statuses.filter((s) => s === 429)).toHaveLength(3)
  expect(await rows()).toHaveLength(before + 5)
  expect((await send()).status, 'une autre personne').toBe(201)
})

test('une faute de frappe ne consomme pas les envois', async () => {
  for (let i = 0; i < 10; i++) await send({ contact: 'awa' }, { ip: '10.9.9.8' })
  expect((await send({}, { ip: '10.9.9.8' })).status).toBe(201)
})
