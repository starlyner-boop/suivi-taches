import { STATUSES } from './constants'
import { newId } from './useStore'

const COLS = ['id', 'titre', 'date', 'heure', 'categorie', 'statut', 'notes', 'modifie_le']

function download(filename, content, mime) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

const stamp = () => new Date().toISOString().slice(0, 10)

export function exportJSON(state) {
  const data = { app: 'suivi-taches', version: 1, exportedAt: new Date().toISOString(), categories: state.categories, tasks: state.tasks }
  download(`taches-${stamp()}.json`, JSON.stringify(data, null, 2), 'application/json')
}

const esc = (v) => {
  const s = String(v ?? '')
  return /[";\n\r,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function exportCSV(tasks) {
  const label = Object.fromEntries(STATUSES.map((s) => [s.id, s.label]))
  const rows = tasks.map((t) => [t.id, t.title, t.date, t.time || '', t.category || '', label[t.status] || '', t.notes || '', t.updatedAt || ''])
  // Séparateur « ; » + BOM : s'ouvre directement dans Excel en français.
  const csv = '﻿' + [COLS, ...rows].map((r) => r.map(esc).join(';')).join('\r\n')
  download(`taches-${stamp()}.csv`, csv, 'text/csv;charset=utf-8')
}

function parseCSV(text) {
  text = text.replace(/^﻿/, '')
  const firstLine = text.split(/\r?\n/)[0]
  const sep = (firstLine.match(/;/g) || []).length >= (firstLine.match(/,/g) || []).length ? ';' : ','
  const rows = []
  let row = [], field = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') q = false
      else field += c
    } else if (c === '"') q = true
    else if (c === sep) { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
    } else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows.filter((r) => r.some((x) => x.trim()))
}

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

function toStatus(v = '') {
  const n = norm(v)
  if (['done', 'traite', 'termine', 'fait'].includes(n)) return 'done'
  if (['doing', 'en cours'].includes(n)) return 'doing'
  return 'todo'
}

function toDate(v = '') {
  v = v.trim()
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10)
  const m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  return null
}

/** Lit un fichier JSON ou CSV et renvoie { tasks, categories }. */
export async function importFile(file) {
  const text = await file.text()
  const now = new Date().toISOString()
  if (file.name.toLowerCase().endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
    const data = JSON.parse(text)
    const list = Array.isArray(data) ? data : data.tasks
    if (!Array.isArray(list)) throw new Error('Fichier JSON non reconnu')
    const tasks = list
      .filter((t) => t && t.title && t.date)
      .map((t) => ({ ...t, id: t.id || newId(), status: toStatus(t.status), updatedAt: t.updatedAt || now }))
    return { tasks, categories: data.categories || [] }
  }
  const rows = parseCSV(text)
  const header = rows.shift().map(norm)
  const idx = (...names) => header.findIndex((h) => names.includes(h))
  const I = {
    id: idx('id'), title: idx('titre', 'title'), date: idx('date'), time: idx('heure', 'time'),
    cat: idx('categorie', 'category'), status: idx('statut', 'status'), notes: idx('notes'), upd: idx('modifie_le', 'updatedat'),
  }
  if (I.title < 0 || I.date < 0) throw new Error('Colonnes « titre » et « date » requises')
  const tasks = []
  for (const r of rows) {
    const date = toDate(r[I.date])
    if (!r[I.title] || !date) continue
    tasks.push({
      id: (I.id >= 0 && r[I.id]) || newId(),
      title: r[I.title].trim(),
      date,
      time: I.time >= 0 ? r[I.time] || '' : '',
      category: I.cat >= 0 ? r[I.cat] || '' : '',
      status: toStatus(I.status >= 0 ? r[I.status] : ''),
      notes: I.notes >= 0 ? r[I.notes] || '' : '',
      updatedAt: (I.upd >= 0 && r[I.upd]) || now,
    })
  }
  return { tasks, categories: [] }
}
