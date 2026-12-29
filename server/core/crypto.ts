const encoder = new TextEncoder()

const toHex = (bytes: ArrayBuffer | Uint8Array) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
const fromHex = (hex: string) => new Uint8Array((hex.match(/../g) ?? []).map((h) => parseInt(h, 16)))

/* Empreinte liée à une clé secrète : la base peut la garder à la place de la
   valeur, personne ne remonte à celle-ci sans la clé. */
export async function sign(secret: string, text: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(text)))
}

export const randomToken = (): string => toHex(crypto.getRandomValues(new Uint8Array(32)))

/* --- Mot de passe : PBKDF2, volontairement lent à calculer. Ce fichier n'importe
   rien : scripts/motdepasse.mjs le charge tel quel dans Node. --- */
const ITERATIONS = 100_000 // le maximum accepté par Cloudflare

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256))
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return `pbkdf2:${ITERATIONS}:${toHex(salt)}:${toHex(await derive(password, salt, ITERATIONS))}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [kind, iterations, salt, hash] = stored.split(':')
  if (kind !== 'pbkdf2' || !iterations || !salt || !hash) throw new Error('ADMIN_PASSWORD_HASH est illisible.')
  const got = await derive(password, fromHex(salt), Number(iterations))
  const want = fromHex(hash)
  // Tout comparer, même après une différence : la durée ne renseigne personne.
  let diff = got.length ^ want.length
  got.forEach((byte, i) => (diff |= byte ^ (want[i] ?? 0)))
  return diff === 0
}
