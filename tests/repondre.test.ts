import { expect, test } from 'vitest'
import { replyTo } from '../admin/contact'

const reply = (contact: string) => replyTo({ contact, name: 'Awa & Co', type: 'Site vitrine' })
const to = (contact: string) => reply(contact).whatsapp?.split('?')[0]

test('un numéro complet ouvre la bonne conversation WhatsApp', () => {
  expect(to('+226 70 00 00 01')).toBe('https://wa.me/22670000001')
  expect(to('00225 07-00-00-00-02')).toBe('https://wa.me/2250700000002')
  expect(to('22670000003')).toBe('https://wa.me/22670000003')
  expect(to('70 00 00 04'), 'huit chiffres : Burkina').toBe('https://wa.me/22670000004')
})

test('un pays inconnu n’est pas deviné : on peut seulement appeler', () => {
  expect(reply('07 00 00 00 05')).toEqual({ phone: 'tel:0700000005' })
})

test('un e-mail ouvre un message déjà commencé', () => {
  const { mail, whatsapp, phone } = reply('awa@exemple.com')
  expect(decodeURIComponent(mail!)).toContain('Bonjour Awa & Co, c’est Hermès Kongo.')
  expect(mail).toMatch(/^mailto:awa@exemple\.com\?subject=[^&]+&body=[^&]+$/)
  expect([whatsapp, phone]).toEqual([undefined, undefined])
})
