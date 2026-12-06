import { useEffect, useState } from 'react'
import { X, Trash2, Save, Calendar, Clock, Tag, FileText } from 'lucide-react'
import { STATUSES, categoryColor } from '../lib/constants'

export default function TaskModal({ task, categories, onSave, onDelete, onClose }) {
  const [form, setForm] = useState(task)
  useEffect(() => setForm(task), [task])
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target ? e.target.value : e }))
  const isNew = !task.id
  const submit = (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.date) return
    onSave({ ...form, title: form.title.trim(), category: (form.category || '').trim() })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md land:max-w-xl bg-surface rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 land:p-4 safe-bottom max-h-[92vh] land:max-h-[96dvh] overflow-y-auto"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900">{isNew ? 'Nouvelle tâche' : 'Modifier la tâche'}</h2>
          <button type="button" onClick={onClose} className="p-2 -mr-2 rounded-full hover:bg-slate-100 text-slate-500" aria-label="Fermer">
            <X size={20} />
          </button>
        </div>

        <input
          autoFocus={isNew}
          value={form.title}
          onChange={set('title')}
          placeholder="Titre de la tâche"
          className="w-full text-base px-4 py-3 rounded-2xl bg-slate-100 focus:bg-surface focus:ring-2 focus:ring-accent-500 outline-none mb-3"
          required
        />

        <div className="grid grid-cols-2 gap-3 mb-3">
          <label className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-slate-100">
            <Calendar size={16} className="text-slate-500 shrink-0" />
            <input type="date" value={form.date} onChange={set('date')} required className="bg-transparent outline-none w-full text-sm" />
          </label>
          <label className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-slate-100">
            <Clock size={16} className="text-slate-500 shrink-0" />
            <input type="time" value={form.time || ''} onChange={set('time')} className="bg-transparent outline-none w-full text-sm" />
          </label>
        </div>

        <label className="flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-slate-100 mb-2">
          <Tag size={16} className="text-slate-500 shrink-0" />
          <input
            list="categories"
            value={form.category || ''}
            onChange={set('category')}
            placeholder="Catégorie (choisir ou saisir)"
            className="bg-transparent outline-none w-full text-sm"
          />
          <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </label>
        <div className="flex gap-2 overflow-x-auto no-scrollbar mb-4 pb-1">
          {categories.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setForm((f) => ({ ...f, category: c }))}
              className={`shrink-0 text-xs px-3 py-1.5 rounded-full border transition ${form.category === c ? 'text-white border-transparent' : 'text-slate-600 border-slate-200 bg-surface'}`}
              style={form.category === c ? { background: categoryColor(c) } : {}}
            >
              {c}
            </button>
          ))}
        </div>

        <p className="text-xs font-medium text-slate-500 mb-2">Statut</p>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {STATUSES.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => setForm((f) => ({ ...f, status: s.id }))}
              className={`text-sm py-2.5 rounded-2xl border-2 transition font-medium ${form.status === s.id ? 'border-transparent text-white' : 'border-slate-200 text-slate-600'}`}
              style={form.status === s.id ? { background: s.color } : {}}
            >
              {s.label}
            </button>
          ))}
        </div>

        <label className="flex gap-2 px-3 py-2.5 rounded-2xl bg-slate-100 mb-5">
          <FileText size={16} className="text-slate-500 shrink-0 mt-0.5" />
          <textarea value={form.notes || ''} onChange={set('notes')} rows={2} placeholder="Notes (facultatif)" className="bg-transparent outline-none w-full text-sm resize-none" />
        </label>

        <div className="flex gap-3">
          {!isNew && (
            <button
              type="button"
              onClick={() => confirm('Supprimer cette tâche ?') && onDelete(task.id)}
              className="p-3 rounded-2xl text-red-600 bg-red-50 hover:bg-red-100 dark:text-red-400 dark:bg-red-500/15 dark:hover:bg-red-500/25"
              aria-label="Supprimer"
            >
              <Trash2 size={20} />
            </button>
          )}
          <button type="submit" className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-accent-600 hover:bg-accent-700 text-white font-semibold shadow-lg shadow-accent-600/20">
            <Save size={18} /> Enregistrer
          </button>
        </div>
      </form>
    </div>
  )
}
