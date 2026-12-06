// Synchronisation bidirectionnelle avec Google Agenda (agenda principal).
// Utilise Google Identity Services (OAuth 2, flux « token » côté navigateur) + l'API REST Calendar v3.
import { STATUS_BY_ID } from './constants'
import { newId } from './useStore'

const SCOPE = 'https://www.googleapis.com/auth/calendar.events'
const API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'
const TAG = 'suivi-taches'
const PREFIX = { done: '✅ ', doing: '⏳ ', todo: '' }
const COLOR = { done: '10', doing: '5', todo: undefined }

let token = null
let tokenExp = 0

function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = resolve
    s.onerror = () => reject(new Error('Impossible de charger Google (connexion internet ?)'))
    document.head.appendChild(s)
  })
}

export async function getToken(clientId, interactive = true) {
  if (token && Date.now() < tokenExp - 60_000) return token
  if (!clientId) throw new Error('Renseignez d’abord votre « Client ID » Google dans l’onglet Données.')
  await loadGis()
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (resp) => {
        if (resp.error) return reject(new Error(resp.error_description || resp.error))
        token = resp.access_token
        tokenExp = Date.now() + resp.expires_in * 1000
        resolve(token)
      },
      error_callback: (err) => reject(new Error(err?.message || 'Connexion Google annulée')),
    })
    client.requestAccessToken({ prompt: interactive ? '' : 'none' })
  })
}

export function signOut() {
  if (token && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(token)
  token = null
  tokenExp = 0
}

async function api(path, { method = 'GET', body, query } = {}) {
  const url = new URL(API + path)
  if (query) Object.entries(query).forEach(([k, v]) => v !== undefined && url.searchParams.set(k, v))
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (res.status === 204 || res.status === 410) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.error?.message || `Erreur Google ${res.status}`)
  return data
}

async function listAll(query) {
  const items = []
  let pageToken
  do {
    const r = await api('', { query: { ...query, pageToken, maxResults: 2500 } })
    items.push(...(r.items || []))
    pageToken = r.nextPageToken
  } while (pageToken)
  return items
}

const addDay = (d, n) => {
  const x = new Date(d + 'T12:00:00')
  x.setDate(x.getDate() + n)
  return x.toISOString().slice(0, 10)
}

function toEvent(t) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  let start, end
  if (t.time) {
    const [h, m] = t.time.split(':').map(Number)
    const endH = String(Math.min(h + 1, 23)).padStart(2, '0')
    start = { dateTime: `${t.date}T${t.time}:00`, timeZone: tz }
    end = { dateTime: `${t.date}T${endH}:${String(h >= 23 ? 59 : m).padStart(2, '0')}:00`, timeZone: tz }
  } else {
    start = { date: t.date }
    end = { date: addDay(t.date, 1) }
  }
  return {
    summary: PREFIX[t.status] + t.title,
    description: [`Catégorie : ${t.category || '—'}`, `Statut : ${STATUS_BY_ID[t.status]?.label}`, t.notes ? `\n${t.notes}` : '']
      .filter(Boolean).join('\n'),
    start, end,
    colorId: COLOR[t.status] ?? null,
    extendedProperties: { private: { app: TAG, taskId: t.id, status: t.status, category: t.category || '' } },
  }
}

function fromEvent(ev, base = {}) {
  const p = ev.extendedProperties?.private || {}
  const status = p.status || base.status || 'todo'
  const title = (ev.summary || '(sans titre)').replace(/^(✅|⏳)\s*/, '')
  const date = ev.start?.date || ev.start?.dateTime?.slice(0, 10)
  const time = ev.start?.dateTime ? ev.start.dateTime.slice(11, 16) : ''
  return {
    ...base,
    id: base.id || p.taskId || newId(),
    title, date, time, status,
    category: p.category ?? base.category ?? 'Agenda Google',
    googleEventId: ev.id,
    googleSyncedAt: ev.updated,
    updatedAt: ev.updated,
  }
}

/**
 * Synchronise. Renvoie { tasks, stats, deletedDone } — la nouvelle liste complète de tâches.
 * Règle : pour chaque tâche liée, la modification la plus récente (appli ou Google) l'emporte.
 */
export async function sync({ clientId, tasks, deletedGoogleIds = [], importOthers = false }) {
  await getToken(clientId)
  const stats = { created: 0, updated: 0, pulled: 0, removed: 0, imported: 0 }

  // 1. Suppressions faites dans l'appli → Google
  for (const id of deletedGoogleIds) {
    await api(`/${id}`, { method: 'DELETE' }).catch(() => {})
    stats.removed++
  }

  // 2. Récupération des événements créés par l'appli (y compris supprimés côté Google)
  const remote = await listAll({ privateExtendedProperty: `app=${TAG}`, showDeleted: true })
  const byTask = new Map(tasks.map((t) => [t.id, t]))
  const seen = new Set()

  for (const ev of remote) {
    const taskId = ev.extendedProperties?.private?.taskId
    if (!taskId) continue
    seen.add(taskId)
    const local = byTask.get(taskId)
    if (ev.status === 'cancelled') {
      if (local && local.googleEventId === ev.id) { byTask.delete(taskId); stats.removed++ }
      continue
    }
    if (!local) {
      byTask.set(taskId, fromEvent(ev, { id: taskId }))
      stats.pulled++
      continue
    }
    const remoteChanged = ev.updated > (local.googleSyncedAt || '')
    const localChanged = (local.updatedAt || '') > (local.googleSyncedAt || '')
    if (remoteChanged && (!localChanged || ev.updated > local.updatedAt)) {
      byTask.set(taskId, fromEvent(ev, local))
      stats.pulled++
    }
  }

  // 3. Envoi des tâches nouvelles / modifiées → Google
  for (const t of [...byTask.values()]) {
    if (t.googleEventId && !seen.has(t.id)) {
      // l'événement a disparu côté Google sans trace : on le recrée
      t.googleEventId = undefined
    }
    if (!t.googleEventId) {
      const ev = await api('', { method: 'POST', body: toEvent(t) })
      byTask.set(t.id, { ...t, googleEventId: ev.id, googleSyncedAt: ev.updated })
      stats.created++
    } else if ((t.updatedAt || '') > (t.googleSyncedAt || '')) {
      const ev = await api(`/${t.googleEventId}`, { method: 'PUT', body: toEvent(t) })
      byTask.set(t.id, { ...t, googleSyncedAt: ev.updated })
      stats.updated++
    }
  }

  // 4. Option : importer les autres événements de l'agenda (−30 j / +90 j)
  if (importOthers) {
    const now = new Date()
    const timeMin = new Date(now.getTime() - 30 * 864e5).toISOString()
    const timeMax = new Date(now.getTime() + 90 * 864e5).toISOString()
    const others = await listAll({ timeMin, timeMax, singleEvents: true, orderBy: 'startTime' })
    for (const ev of others) {
      if (ev.extendedProperties?.private?.app === TAG || ev.status === 'cancelled') continue
      const t = fromEvent(ev, { category: 'Agenda Google', status: 'todo' })
      // On marque l'événement pour qu'il soit lié à la tâche désormais
      const tagged = await api(`/${ev.id}`, {
        method: 'PATCH',
        body: { extendedProperties: { private: { app: TAG, taskId: t.id, status: 'todo', category: 'Agenda Google' } } },
      }).catch(() => null)
      if (!tagged) continue
      byTask.set(t.id, { ...t, googleSyncedAt: tagged.updated, updatedAt: tagged.updated })
      stats.imported++
    }
  }

  return { tasks: [...byTask.values()], stats }
}
