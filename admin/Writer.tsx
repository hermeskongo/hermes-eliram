import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import Prose, { proseText } from '../src/components/Prose'
import Icon from '../src/ui/icons'
import { toBlocks } from '../server/modules/articles/text'
import { insertBlock, mark, newLine, type Change, type Mark } from './markup'
import { field, FileButton, useFit } from './ui'

const MARKS: { kind: Mark; label: string }[] = [
  { kind: 'title', label: 'Titre' },
  { kind: 'bold', label: 'Gras' },
  { kind: 'link', label: 'Lien' },
  { kind: 'list', label: 'Liste' },
  { kind: 'quote', label: 'Citation' },
  { kind: 'code', label: 'Code' },
]

type Props = { value: string; onChange: (value: string) => void; onImage: (file: File) => Promise<string | null>; error?: string }

/* Le texte d'un article : des signes simples, posés par les boutons, et son aperçu. */
export default function Writer({ value, onChange, onImage, error }: Props) {
  const [reading, setReading] = useState(false)
  const area = useRef<HTMLTextAreaElement>(null)
  useFit(area, value, reading)

  /* Comme si on l'avait tapé : « Annuler » du navigateur marche encore. */
  const apply = (change: Change) => {
    const el = area.current!
    el.focus({ preventScroll: true })
    el.setSelectionRange(change.from, change.to)
    const done = change.text ? document.execCommand('insertText', false, change.text) : change.from === change.to || document.execCommand('delete')
    if (!done) {
      el.setRangeText(change.text, change.from, change.to)
      onChange(el.value)
    }
    el.setSelectionRange(...change.select)
  }
  const press = (kind: Mark) => {
    const el = area.current!
    apply(mark(kind, el.value, el.selectionStart, el.selectionEnd))
  }
  const addImage = async (file: File) => {
    const src = await onImage(file)
    const el = area.current
    if (src && el) apply(insertBlock(el.value, el.selectionStart, el.selectionEnd, `![](${src})`, [2, 2]))
  }
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget
    if (e.nativeEvent.isComposing) return
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && (e.key === 'b' || e.key === 'k')) {
      e.preventDefault()
      return press(e.key === 'b' ? 'bold' : 'link')
    }
    if (e.key !== 'Enter' || e.shiftKey || el.selectionStart !== el.selectionEnd) return
    const change = newLine(el.value, el.selectionStart)
    if (!change) return
    e.preventDefault()
    apply(change)
  }
  const onPaste = (e: ClipboardEvent) => {
    const file = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
    if (!file) return
    e.preventDefault()
    void addImage(file)
  }

  const tab = (on: boolean) => `flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors duration-200 ${on ? 'bg-card shadow-tile' : 'text-soft hover:text-ink'}`
  return (
    <div className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <label htmlFor="p-body" className="text-sm font-medium">Texte</label>
        <div role="group" aria-label="Affichage du texte" className="flex rounded-full bg-muted p-1">
          <button type="button" aria-pressed={!reading} onClick={() => setReading(false)} className={tab(!reading)}>Écrire</button>
          <button type="button" aria-pressed={reading} onClick={() => setReading(true)} className={tab(reading)}>Relire</button>
        </div>
      </div>
      {reading ? (
        <div className={`min-h-[320px] rounded-xl px-1 py-3 sm:px-4 ${proseText}`}>{value.trim() ? <Prose blocks={toBlocks(value)} /> : <p className="text-base text-soft">Rien à relire pour l’instant.</p>}</div>
      ) : (
        <>
          {/* Reste visible au-dessus d'un long texte. */}
          <div role="toolbar" aria-label="Mise en forme" className="no-scrollbar sticky top-2 z-[5] mb-2 flex gap-0.5 overflow-x-auto rounded-full bg-card p-1 shadow-tile ring-1 ring-ink/[0.08] lg:top-[72px]">
            {MARKS.map(({ kind, label }) => (
              <button key={kind} type="button" aria-label={label} title={label} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={() => press(kind)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink/75 transition-colors duration-200 hover:bg-muted hover:text-ink">
                <Icon name={kind} />
              </button>
            ))}
            <FileButton small icon="image" label="Image" onFiles={([file]) => file && void addImage(file)} />
          </div>
          <textarea
            ref={area}
            id="p-body"
            name="body"
            rows={14}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            aria-invalid={error ? true : undefined}
            aria-describedby="p-body-note"
            placeholder="Écrivez ici. Une ligne vide sépare deux paragraphes."
            className={`${field} resize-none overflow-hidden py-4 !text-[17px] leading-[1.7]`}
          />
        </>
      )}
      <p id="p-body-note" className={`mt-2 text-pretty text-sm ${error ? 'font-medium text-danger' : 'text-soft'}`}>
        {error ?? 'Choisissez des mots, puis un bouton. Pour une image, la légende se tape entre les crochets : ![légende].'}
      </p>
    </div>
  )
}
