/*
  Envoie un formulaire au serveur. Rend { ok: true }, ou { error, field } avec une
  phrase a montrer telle quelle : jamais d'exception, le formulaire garde toujours
  ce que la personne a ecrit. `error` est vide si le serveur n'a pas pu repondre.
*/
async function post(url, data) {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), 20_000)
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: stop.signal,
    })
    const body = await res.json()
    if (res.ok && body.ok) return { ok: true }
    // 4xx : la phrase du serveur dit quoi corriger. 5xx : une panne.
    return res.status < 500 && body.error ? { status: res.status, error: body.error, field: body.field } : { error: '' }
  } catch {
    return { error: '' }
  } finally {
    clearTimeout(timer)
  }
}

const FAILED = 'L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez, ou écrivez-moi sur WhatsApp.'

export async function sendRequest(data) {
  const res = await post('/api/requests', data)
  return res.ok ? res : { ...res, error: res.error || FAILED }
}

export const sendReview = (token, data) => post(`/api/reviews/invitation/${token}`, data)
