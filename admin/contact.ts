/* Comment répondre à ce contact ? Rend les liens possibles. */
export type Reply = { mail?: string; whatsapp?: string; phone?: string }

export function replyTo({ contact, name, type }: { contact: string; name: string; type: string }): Reply {
  const hello = `Bonjour ${name}, c’est Hermès Kongo. Merci pour votre demande (${type}).`
  if (contact.includes('@')) return { mail: `mailto:${contact}?subject=${encodeURIComponent(`Votre demande : ${type}`)}&body=${encodeURIComponent(`${hello}\n\n`)}` }

  const written = contact.replace(/[^\d+]/g, '')
  let digits = written.replace(/\D/g, '')
  if (written.startsWith('00')) digits = digits.slice(2)
  else if (!written.startsWith('+')) {
    if (digits.length === 8) digits = `226${digits}` // numéro du Burkina écrit sans indicatif
    // Entre 9 et 10 chiffres, le pays reste inconnu : on appelle le numéro tel quel, sans deviner.
    else if (digits.length < 11) return { phone: `tel:${digits}` }
  }
  return { phone: `tel:+${digits}`, whatsapp: `https://wa.me/${digits}?text=${encodeURIComponent(`${hello}\n\n`)}` }
}
