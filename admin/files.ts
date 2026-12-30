import { call } from './api'

const MAX_WIDTH = 1600
const MAX_HEIGHT = 4000

/* Une photo de téléphone pèse plusieurs mégaoctets : on la réduit ici, avant
   l'envoi. JPEG, parce que Safari ne sait pas écrire de WebP. */
async function shrink(file: File): Promise<{ blob: Blob; w: number; h: number }> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, MAX_WIDTH / img.naturalWidth, MAX_HEIGHT / img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const paint = canvas.getContext('2d')!
    paint.fillStyle = '#ffffff' // un fond transparent deviendrait noir
    paint.fillRect(0, 0, canvas.width, canvas.height)
    paint.imageSmoothingQuality = 'high'
    paint.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.84))
    if (!blob) throw new Error('image')
    return { blob, w: canvas.width, h: canvas.height }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function uploadImage(file: File): Promise<{ src: string; w: number; h: number }> {
  let small
  try {
    small = await shrink(file)
  } catch {
    throw new Error('Cette image est illisible. Essayez en JPEG ou en PNG.')
  }
  const { src } = await call<{ src: string }>(fetch('/api/admin/images', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: small.blob }))
  return { src, w: small.w, h: small.h }
}

export async function uploadPdf(file: File): Promise<string> {
  if (file.type !== 'application/pdf') throw new Error('Choisissez un fichier PDF.')
  if (file.size > 5 * 1024 * 1024) throw new Error('Ce PDF est trop lourd : 5 Mo au plus.')
  const { name } = await call<{ name: string }>(fetch('/api/admin/documents', { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: file }))
  return name
}
