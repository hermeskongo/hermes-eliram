import type { Status } from './api'

export const STATUS: { id: Status; label: string; plural: string; dot: string }[] = [
  { id: 'nouvelle', label: 'Nouvelle', plural: 'Nouvelles', dot: 'bg-accent' },
  { id: 'en_cours', label: 'En cours', plural: 'En cours', dot: 'bg-[#E0A02B]' },
  { id: 'gagnee', label: 'Gagnée', plural: 'Gagnées', dot: 'bg-[#2FB573]' },
  { id: 'perdue', label: 'Perdue', plural: 'Perdues', dot: 'bg-soft/50' },
]
