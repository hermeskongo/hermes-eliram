/*
  Les boutons de l'éditeur : chacun remplace un morceau du texte, puis dit quoi
  sélectionner. Des calculs seulement ; Writer.tsx les applique au champ.
*/
export type Change = { from: number; to: number; text: string; select: [number, number] }
export type Mark = 'title' | 'bold' | 'link' | 'list' | 'quote' | 'code'

const PREFIX = { title: '## ', list: '- ', quote: '> ' } as const
const ANY = /^(#{1,6} |[-*] |\d+[.)] |> )/

/* Titre, liste, citation : un signe devant chaque ligne choisie, ou retiré s'il y est déjà. */
function lines(value: string, start: number, end: number, prefix: string): Change {
  const from = value.lastIndexOf('\n', start - 1) + 1
  const next = value.indexOf('\n', end)
  const to = next < 0 ? value.length : next
  const rows = value.slice(from, to).split('\n')
  const filled = rows.length === 1 ? rows : rows.filter((l) => l.trim())
  const on = filled.every((l) => l.startsWith(prefix))
  const text = rows.map((l) => (l.trim() || rows.length === 1 ? (on ? l.slice(prefix.length) : prefix + l.replace(ANY, '')) : l)).join('\n')
  return { from, to, text, select: start === end ? [from + text.length, from + text.length] : [from, from + text.length] }
}

/* Entoure la sélection, sans ses espaces de bord. */
function wrap(value: string, start: number, end: number, sign: string, empty: string): Change {
  while (start < end && /\s/.test(value[start]!)) start++
  while (end > start && /\s/.test(value[end - 1]!)) end--
  const n = sign.length
  if (start < end && value.slice(start - n, start) === sign && value.slice(end, end + n) === sign)
    return { from: start - n, to: end + n, text: value.slice(start, end), select: [start - n, end - n] }
  const inside = value.slice(start, end) || empty
  return { from: start, to: end, text: sign + inside + sign, select: [start + n, start + n + inside.length] }
}

/* Un bloc à part : une ligne vide avant et après. */
export function insertBlock(value: string, start: number, end: number, text: string, inside?: [number, number]): Change {
  const before = value.slice(0, start)
  const after = value.slice(end)
  const head = !before.trim() ? '' : /\n[ \t]*\n[ \t]*$/.test(before) ? '' : before.endsWith('\n') ? '\n' : '\n\n'
  const tail = /^[ \t]*\n[ \t]*(\n|$)/.test(after) ? '' : after.startsWith('\n') ? '\n' : '\n\n'
  const at = start + head.length
  return { from: start, to: end, text: head + text + tail, select: inside ? [at + inside[0], at + inside[1]] : [at + text.length + tail.length, at + text.length + tail.length] }
}

export function mark(kind: Mark, value: string, start: number, end: number): Change {
  const chosen = value.slice(start, end)
  switch (kind) {
    case 'bold':
      return wrap(value, start, end, '**', 'texte')
    case 'link': {
      const isUrl = /^(https?:\/\/|mailto:)\S+$/i.test(chosen.trim())
      const label = isUrl ? 'texte du lien' : chosen.trim() || 'texte du lien'
      const url = isUrl ? chosen.trim() : 'https://'
      const at = start + label.length + 3
      return { from: start, to: end, text: `[${label}](${url})`, select: isUrl ? [start + 1, start + 1 + label.length] : [at, at + url.length] }
    }
    case 'code': {
      const alone = !value.slice(value.lastIndexOf('\n', start - 1) + 1, start).trim() && /^\s*(\n|$)/.test(value.slice(end))
      if (chosen.includes('\n') || alone) {
        const code = chosen.replace(/^\n+|\n+$/g, '')
        return insertBlock(value, start, end, '```\n' + code + '\n```', [4, 4 + code.length])
      }
      return wrap(value, start, end, '`', 'code')
    }
    default:
      return lines(value, start, end, PREFIX[kind])
  }
}

/* Entrée dans une liste ou une citation : la ligne suivante continue, une ligne vide l'arrête. */
export function newLine(value: string, at: number): Change | null {
  const from = value.lastIndexOf('\n', at - 1) + 1
  const row = /^(\s*)([-*] |(\d+)([.)]) |> )(.*)$/.exec(value.slice(from, at))
  if (!row) return null
  const [, indent, sign, number, dot, rest] = row
  if (!rest!.trim()) return { from, to: at, text: '', select: [from, from] }
  const text = `\n${indent}${number ? `${Number(number) + 1}${dot} ` : sign}`
  return { from: at, to: at, text, select: [at + text.length, at + text.length] }
}
