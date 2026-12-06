import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { format } from 'date-fns'
import { CalendarDays, PieChart, Settings, Plus, Search, X, CheckSquare, Sun, Moon } from 'lucide-react'
import { useStore } from './lib/useStore'
import { STATUSES, nextStatus, categoryColor } from './lib/constants'
import CalendarView from './components/CalendarView'
import Reports from './components/Reports'
import DataView, { Toast } from './components/DataView'
import TaskModal from './components/TaskModal'

const TABS = [
  { id: 'calendar', label: 'Calendrier', icon: CalendarDays },
  { id: 'reports', label: 'Rapports', icon: PieChart },
  { id: 'data', label: 'Réglages', icon: Settings },
]

export default function App() {
  const store = useStore()
  const { state, saveTask, deleteTask, patchTask } = store
  const [tab, setTab] = useState('calendar')
  const [editing, setEditing] = useState(null)
  const [toast, setToast] = useState(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState(null)
  const [catFilter, setCatFilter] = useState(null)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const timer = useRef()

  // Thème : clair / sombre / système + couleur d'accent
  const themePref = state.settings.theme || 'system'
  const accent = state.settings.accent || 'indigo'
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const on = (e) => setSystemDark(e.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const isDark = themePref === 'dark' || (themePref === 'system' && systemDark)
  useEffect(() => {
    document.body.classList.toggle('dark', isDark)
    if (accent === 'indigo') delete document.body.dataset.accent
    else document.body.dataset.accent = accent
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', isDark ? '#020617' : '#f8fafc')
  }, [isDark, accent])
  const toggleDark = () => store.setSettings({ theme: isDark ? 'light' : 'dark' })

  const notify = useCallback((msg, type = 'success') => {
    setToast({ msg, type })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), 4000)
  }, [])

  const openNew = (date = format(new Date(), 'yyyy-MM-dd')) =>
    setEditing({ title: '', date, time: '', category: state.categories[0] || '', status: 'todo', notes: '' })

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return state.tasks.filter((t) =>
      (!statusFilter || t.status === statusFilter) &&
      (!catFilter || t.category === catFilter) &&
      (!q || t.title.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q)))
  }, [state.tasks, query, statusFilter, catFilter])

  const usedCats = useMemo(() => [...new Set(state.tasks.map((t) => t.category).filter(Boolean))], [state.tasks])

  return (
    <div className="min-h-full flex flex-col">
      <header className="land:hidden sticky top-0 z-30 bg-slate-50/85 backdrop-blur border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-3">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <span className="h-8 w-8 rounded-xl bg-accent-600 text-white flex items-center justify-center"><CheckSquare size={18} /></span>
            <span>Mes tâches</span>
          </div>
          <nav className="hidden md:flex ml-6 gap-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm transition ${tab === id ? 'bg-surface shadow-sm text-accent-700 font-medium' : 'text-slate-600 hover:text-slate-900'}`}>
                <Icon size={16} /> {label}
              </button>
            ))}
          </nav>
          <button onClick={toggleDark} className="ml-auto p-2 rounded-full text-slate-500 hover:bg-slate-200/70" aria-label="Basculer clair / sombre">
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button onClick={() => openNew(format(selectedDate, 'yyyy-MM-dd'))} className="hidden md:flex items-center gap-2 px-4 py-2 rounded-full bg-accent-600 text-white text-sm font-medium hover:bg-accent-700 shadow-lg shadow-accent-600/20">
            <Plus size={16} /> Nouvelle tâche
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-4 pb-28 md:pb-8 land:max-w-none land:pl-[6.5rem] land:pr-4 land:py-3 land:pb-3">
        {tab === 'calendar' && (
          <>
            <div className="flex flex-col gap-2 mb-4 land:flex-row land:items-center land:mb-2">
              <label className="flex items-center gap-2 bg-surface rounded-2xl border border-slate-200 px-3 py-2 land:w-56 land:shrink-0 land:py-1.5">
                <Search size={16} className="text-slate-400" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une tâche…" className="flex-1 outline-none text-sm bg-transparent" />
                {query && <button onClick={() => setQuery('')}><X size={16} className="text-slate-400" /></button>}
              </label>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {STATUSES.map((s) => (
                  <button key={s.id} onClick={() => setStatusFilter((f) => (f === s.id ? null : s.id))}
                    className={`shrink-0 flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition ${statusFilter === s.id ? 'bg-accent-600 text-white border-accent-600' : 'bg-surface text-slate-600 border-slate-200'}`}>
                    <span className="h-2 w-2 rounded-full" style={{ background: s.color }} /> {s.label}
                  </button>
                ))}
                <span className="w-px bg-slate-200 mx-1 shrink-0" />
                {usedCats.map((c) => (
                  <button key={c} onClick={() => setCatFilter((f) => (f === c ? null : c))}
                    className={`shrink-0 text-xs px-3 py-1.5 rounded-full border transition ${catFilter === c ? 'text-white border-transparent' : 'bg-surface text-slate-600 border-slate-200'}`}
                    style={catFilter === c ? { background: categoryColor(c) } : {}}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <CalendarView
              tasks={visible}
              onOpen={setEditing}
              onAdd={openNew}
              onMove={(id, date) => { patchTask(id, { date }); notify('Tâche déplacée') }}
              onToggle={(t) => patchTask(t.id, { status: nextStatus(t.status) })}
              selected={selectedDate}
              setSelected={setSelectedDate}
            />
          </>
        )}
        {tab === 'reports' && <Reports tasks={state.tasks} themeKey={`${isDark}-${accent}`} />}
        {tab === 'data' && <DataView store={store} notify={notify} />}
      </main>

      {/* Bouton flottant + barre de navigation mobile */}
      {tab === 'calendar' && (
        <button onClick={() => openNew(format(selectedDate, 'yyyy-MM-dd'))} className="md:hidden land:hidden fixed right-5 bottom-24 z-30 h-14 w-14 rounded-2xl bg-accent-600 text-white shadow-xl shadow-accent-600/30 flex items-center justify-center active:scale-95 transition" aria-label="Nouvelle tâche">
          <Plus size={26} />
        </button>
      )}
      <nav className="md:hidden land:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur border-t border-slate-200 safe-bottom">
        <div className="grid grid-cols-3">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)} className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${tab === id ? 'text-accent-600 font-semibold' : 'text-slate-500'}`}>
              <span className={`px-4 py-1 rounded-full ${tab === id ? 'bg-accent-100' : ''}`}><Icon size={20} /></span>
              {label}
            </button>
          ))}
        </div>
      </nav>

      {/* Rail de navigation latéral (paysage) */}
      <nav className="hidden land:flex fixed left-0 inset-y-0 z-30 w-[5.5rem] flex-col items-center gap-1 py-3 bg-surface border-r border-slate-200">
        <span className="h-10 w-10 mb-2 rounded-2xl bg-accent-600 text-white flex items-center justify-center"><CheckSquare size={20} /></span>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} className={`flex flex-col items-center gap-0.5 w-full py-1.5 text-[10px] ${tab === id ? 'text-accent-600 font-semibold' : 'text-slate-500'}`}>
            <span className={`px-3 py-1 rounded-full ${tab === id ? 'bg-accent-100' : ''}`}><Icon size={20} /></span>
            {label}
          </button>
        ))}
        <button onClick={toggleDark} className="mt-auto mb-2 p-2 rounded-full text-slate-500 hover:bg-slate-100" aria-label="Basculer clair / sombre">
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button onClick={() => openNew(format(selectedDate, 'yyyy-MM-dd'))} className="h-12 w-12 rounded-2xl bg-accent-600 text-white shadow-lg shadow-accent-600/30 flex items-center justify-center active:scale-95" aria-label="Nouvelle tâche">
          <Plus size={24} />
        </button>
      </nav>

      {editing && (
        <TaskModal
          task={editing}
          categories={state.categories}
          onClose={() => setEditing(null)}
          onSave={(t) => { saveTask(t); setEditing(null); notify(t.id ? 'Tâche modifiée' : 'Tâche ajoutée') }}
          onDelete={(id) => { deleteTask(id); setEditing(null); notify('Tâche supprimée') }}
        />
      )}
      <Toast toast={toast} />
    </div>
  )
}
