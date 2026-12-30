import { expect, test } from 'vitest'
import { insertBlock, mark, newLine, type Change, type Mark } from '../admin/markup'

/* « [ » et « ] » marquent la sélection ; « | » le curseur. */
const read = (s: string) => {
  const caret = s.indexOf('|')
  if (caret >= 0) return { value: s.replace('|', ''), start: caret, end: caret }
  const start = s.indexOf('‹')
  return { value: s.replace(/[‹›]/g, ''), start, end: s.indexOf('›') - 1 }
}
const show = (value: string, { from, to, text, select: [a, b] }: Change) => {
  const after = value.slice(0, from) + text + value.slice(to)
  return a === b ? `${after.slice(0, a)}|${after.slice(a)}` : `${after.slice(0, a)}‹${after.slice(a, b)}›${after.slice(b)}`
}
const press = (kind: Mark, s: string) => {
  const { value, start, end } = read(s)
  return show(value, mark(kind, value, start, end))
}

test('les boutons de l’éditeur', () => {
  for (const [kind, before, after] of [
    ['title', 'un\nde|ux\ntrois', 'un\n## deux|\ntrois'],
    ['title', '## deu|x', 'deux|'],
    ['title', '- deu|x', '## deux|'],
    ['title', '|', '## |'],
    ['list', '‹un\n\ndeux›', '‹- un\n\n- deux›'],
    ['list', '‹- un\n- deux›', '‹un\ndeux›'],
    ['quote', 'a\n|', 'a\n> |'],
    ['bold', 'un ‹mot › ici', 'un **‹mot›**  ici'],
    ['bold', 'un **‹mot›** ici', 'un ‹mot› ici'],
    ['bold', 'un |', 'un **‹texte›**'],
    ['link', 'voir ‹le site›', 'voir [le site](‹https://›)'],
    ['link', 'voir ‹https://a.fr›', 'voir [‹texte du lien›](https://a.fr)'],
    ['link', '|', '[texte du lien](‹https://›)'],
    ['code', 'la ‹commande› ici', 'la `‹commande›` ici'],
    ['code', 'un\n|', 'un\n\n```\n|\n```\n\n'],
    ['code', '‹a\nb›', '```\n‹a\nb›\n```\n\n'],
  ] as const)
    expect(press(kind, before), `${kind} : ${before}`).toBe(after)
})

test('Entrée continue une liste, puis en sort', () => {
  const enter = (s: string) => {
    const { value, start } = read(s)
    const change = newLine(value, start)
    return change && show(value, change)
  }
  expect(enter('- un|')).toBe('- un\n- |')
  expect(enter('- un\n- |')).toBe('- un\n|')
  expect(enter('  9. neuf|')).toBe('  9. neuf\n  10. |')
  expect(enter('> dit|')).toBe('> dit\n> |')
  expect(enter('un|')).toBeNull()
  expect(enter('- |un')).toBe('|un')
})

test('une image se pose dans son propre paragraphe', () => {
  for (const [before, after] of [
    ['|', 'X\n\n|'],
    ['un|', 'un\n\nX\n\n|'],
    ['un\n|', 'un\n\nX\n\n|'],
    ['un\n\n|\n\ndeux', 'un\n\nX|\n\ndeux'],
    ['un| deux', 'un\n\nX\n\n| deux'],
  ] as const) {
    const { value, start } = read(before)
    expect(show(value, insertBlock(value, start, start, 'X')), before).toBe(after)
  }
})
