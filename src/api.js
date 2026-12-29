/*
  Envoie une demande au serveur. Rend { ok: true }, ou { error, field } avec une
  phrase a montrer telle quelle : jamais d'exception, le formulaire garde toujours
  ce que la personne a ecrit.
*/
const FAILED = 'L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez, ou écrivez-moi sur WhatsApp.'

export async function sendRequest(data) {
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), 20_000)
  try {
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: stop.signal,
    })
    const body = await res.json()
    if (res.ok && body.ok) return { ok: true }
    // 4xx : la phrase du serveur dit quoi corriger. 5xx : une panne, on propose WhatsApp.
    return res.status < 500 && body.error ? { error: body.error, field: body.field } : { error: FAILED }
  } catch {
    return { error: FAILED }
  } finally {
    clearTimeout(timer)
  }
}
