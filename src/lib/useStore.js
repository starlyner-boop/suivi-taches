import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_CATEGORIES } from './constants'

const KEY = 'suivi-taches:v1'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* données corrompues : on repart de zéro */ }
  return { tasks: [], categories: DEFAULT_CATEGORIES, deletedGoogleIds: [], settings: {} }
}

export const newId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2))

export function useStore() {
  const [state, setState] = useState(load)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state))
  }, [state])

  const saveTask = useCallback((task) => {
    setState((s) => {
      const t = { ...task, updatedAt: new Date().toISOString() }
      const exists = s.tasks.some((x) => x.id === t.id)
      const categories = t.category && !s.categories.includes(t.category) ? [...s.categories, t.category] : s.categories
      return { ...s, categories, tasks: exists ? s.tasks.map((x) => (x.id === t.id ? t : x)) : [...s.tasks, { id: newId(), ...t }] }
    })
  }, [])

  const deleteTask = useCallback((id) => {
    setState((s) => {
      const t = s.tasks.find((x) => x.id === id)
      return {
        ...s,
        tasks: s.tasks.filter((x) => x.id !== id),
        deletedGoogleIds: t?.googleEventId ? [...s.deletedGoogleIds, t.googleEventId] : s.deletedGoogleIds,
      }
    })
  }, [])

  const patchTask = useCallback((id, patch) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((x) => (x.id === id ? { ...x, ...patch, updatedAt: new Date().toISOString() } : x)),
    }))
  }, [])

  /** Fusionne une liste de tâches (import ou synchro) : la plus récente gagne. */
  const mergeTasks = useCallback((incoming, { replace = false } = {}) => {
    setState((s) => {
      const map = new Map(replace ? [] : s.tasks.map((t) => [t.id, t]))
      for (const t of incoming) {
        const cur = map.get(t.id)
        if (!cur || (t.updatedAt || '') >= (cur.updatedAt || '')) map.set(t.id, { ...cur, ...t })
      }
      const tasks = [...map.values()]
      const categories = [...new Set([...s.categories, ...tasks.map((t) => t.category).filter(Boolean)])]
      return { ...s, tasks, categories }
    })
  }, [])

  const setTasksRaw = useCallback((fn) => setState((s) => ({ ...s, tasks: fn(s.tasks) })), [])
  const setCategories = useCallback((categories) => setState((s) => ({ ...s, categories })), [])
  const setSettings = useCallback((patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })), [])
  const clearDeletedGoogleIds = useCallback((ids) =>
    setState((s) => ({ ...s, deletedGoogleIds: s.deletedGoogleIds.filter((x) => !ids.includes(x)) })), [])

  return { state, saveTask, deleteTask, patchTask, mergeTasks, setTasksRaw, setCategories, setSettings, clearDeletedGoogleIds }
}
