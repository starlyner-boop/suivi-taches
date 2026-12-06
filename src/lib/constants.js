export const STATUSES = [
  { id: 'todo', label: 'Non traité', color: '#5b6ee1', badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300', dot: 'bg-indigo-500' },
  { id: 'doing', label: 'En cours', color: '#d97706', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300', dot: 'bg-amber-500' },
  { id: 'done', label: 'Traité', color: '#059669', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300', dot: 'bg-emerald-500' },
]
export const STATUS_BY_ID = Object.fromEntries(STATUSES.map((s) => [s.id, s]))
export const nextStatus = (id) => ({ todo: 'doing', doing: 'done', done: 'todo' })[id] || 'todo'

export const ACCENTS = [
  { id: 'indigo', label: 'Indigo', color: '#4f46e5' },
  { id: 'violet', label: 'Violet', color: '#7c3aed' },
  { id: 'blue', label: 'Bleu', color: '#2563eb' },
  { id: 'sky', label: 'Ciel', color: '#0284c7' },
  { id: 'teal', label: 'Sarcelle', color: '#0d9488' },
  { id: 'emerald', label: 'Émeraude', color: '#059669' },
  { id: 'rose', label: 'Rose', color: '#e11d48' },
  { id: 'orange', label: 'Orange', color: '#ea580c' },
  { id: 'slate', label: 'Ardoise', color: '#475569' },
]

export const DEFAULT_CATEGORIES = ['Travail', 'Personnel', 'Maison', 'Santé', 'Courses']

const PALETTE = ['#6366f1', '#0ea5e9', '#ec4899', '#14b8a6', '#f97316', '#8b5cf6', '#84cc16', '#ef4444', '#06b6d4', '#a855f7']
export function categoryColor(name = '') {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}
