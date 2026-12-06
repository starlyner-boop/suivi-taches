import { useMemo, useState } from 'react'
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, useDroppable, useSensor, useSensors,
} from '@dnd-kit/core'
import {
  addDays, addMonths, addWeeks, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday,
  startOfMonth, startOfWeek, parseISO,
} from 'date-fns'
import { fr } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Plus, CalendarDays, CalendarRange } from 'lucide-react'
import { TaskChip, TaskCard } from './TaskChip'
import { categoryColor } from '../lib/constants'

const key = (d) => format(d, 'yyyy-MM-dd')
const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const sortTasks = (a, b) => (a.time || '99').localeCompare(b.time || '99') || a.title.localeCompare(b.title)

function MonthCell({ day, inMonth, selected, tasks, onSelect, onOpen }) {
  const { setNodeRef, isOver } = useDroppable({ id: key(day) })
  const today = isToday(day)
  return (
    <div
      ref={setNodeRef}
      onClick={() => onSelect(day)}
      className={`min-h-[64px] sm:min-h-[104px] land:min-h-[42px] land:p-0.5 p-1 sm:p-1.5 border-b border-r border-slate-100 cursor-pointer transition-colors
        ${inMonth ? 'bg-surface' : 'bg-slate-50/70'} ${isOver ? '!bg-accent-50 ring-2 ring-inset ring-accent-300' : ''} ${selected ? 'bg-accent-50/60' : ''}`}
    >
      <div className="flex justify-center sm:justify-start land:justify-center mb-1 land:mb-0.5">
        <span
          className={`text-xs sm:text-sm h-6 w-6 sm:h-7 sm:w-7 flex items-center justify-center rounded-full font-medium
            ${today ? 'bg-accent-600 text-white' : selected ? 'ring-2 ring-accent-500 text-accent-700' : inMonth ? 'text-slate-700' : 'text-slate-300'}`}
        >
          {format(day, 'd')}
        </span>
      </div>
      {/* Mobile : pastilles */}
      <div className="flex flex-wrap justify-center gap-0.5 sm:hidden land:flex">
        {tasks.slice(0, 4).map((t) => (
          <span key={t.id} className={`h-1.5 w-1.5 rounded-full ${t.status === 'done' ? 'opacity-40' : ''}`} style={{ background: categoryColor(t.category) }} />
        ))}
        {tasks.length > 4 && <span className="text-[9px] leading-none text-slate-400">+{tasks.length - 4}</span>}
      </div>
      {/* Tablette / ordinateur : puces déplaçables */}
      <div className="hidden sm:flex land:hidden flex-col gap-0.5">
        {tasks.slice(0, 3).map((t) => <TaskChip key={t.id} task={t} onOpen={onOpen} />)}
        {tasks.length > 3 && <span className="text-[11px] text-slate-400 pl-1">+{tasks.length - 3} autre(s)</span>}
      </div>
    </div>
  )
}

function WeekDay({ day, tasks, onOpen, onToggle, onAdd }) {
  const { setNodeRef, isOver } = useDroppable({ id: key(day) })
  const today = isToday(day)
  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl p-2 md:min-h-[420px] land:min-h-0 land:min-w-[210px] land:w-[210px] land:shrink-0 land:snap-start land:max-h-[calc(100dvh-112px)] land:overflow-y-auto transition-colors ${isOver ? 'bg-accent-50 ring-2 ring-accent-300' : today ? 'bg-accent-50/50' : 'bg-surface'} border border-slate-200`}
    >
      <div className="flex items-center justify-between mb-2 px-1">
        <div className="flex items-baseline gap-1.5 md:flex-col md:gap-0">
          <span className={`text-xs uppercase tracking-wide ${today ? 'text-accent-600 font-semibold' : 'text-slate-500'}`}>
            {format(day, 'EEEE', { locale: fr })}
          </span>
          <span className={`text-lg font-semibold ${today ? 'text-accent-600' : 'text-slate-800'}`}>{format(day, 'd MMM', { locale: fr })}</span>
        </div>
        <button onClick={() => onAdd(key(day))} className="p-1.5 rounded-full hover:bg-accent-100 text-accent-600" aria-label="Ajouter">
          <Plus size={18} />
        </button>
      </div>
      <div className="flex flex-col gap-1.5">
        {tasks.map((t) => <TaskCard key={t.id} task={t} onOpen={onOpen} onToggle={onToggle} />)}
        {!tasks.length && <p className="text-xs text-slate-300 text-center py-2 md:py-6">Aucune tâche</p>}
      </div>
    </div>
  )
}

export default function CalendarView({ tasks, onOpen, onAdd, onMove, onToggle, selected, setSelected }) {
  const [mode, setMode] = useState('month')
  const [cursor, setCursor] = useState(new Date())
  const [dragging, setDragging] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  )

  const byDay = useMemo(() => {
    const m = {}
    for (const t of tasks) (m[t.date] ||= []).push(t)
    Object.values(m).forEach((l) => l.sort(sortTasks))
    return m
  }, [tasks])

  const days = useMemo(() => {
    const start = mode === 'month' ? startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 }) : startOfWeek(cursor, { weekStartsOn: 1 })
    const end = mode === 'month' ? endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 }) : endOfWeek(cursor, { weekStartsOn: 1 })
    const list = []
    for (let d = start; d <= end; d = addDays(d, 1)) list.push(d)
    return list
  }, [cursor, mode])

  const move = (n) => setCursor((c) => (mode === 'month' ? addMonths(c, n) : addWeeks(c, n)))
  const title = mode === 'month'
    ? format(cursor, 'MMM yyyy', { locale: fr })
    : `${format(days[0], 'd', { locale: fr })}–${format(days[6], 'd MMM', { locale: fr })}`

  const handleDragEnd = ({ active, over }) => {
    setDragging(null)
    if (over && active.data.current?.date !== over.id) {
      onMove(active.id, over.id)
      if (mode === 'month') setSelected(parseISO(over.id))
    }
  }

  const selectedTasks = byDay[key(selected)] || []

  return (
    <DndContext
      sensors={sensors}
      onDragStart={({ active }) => setDragging(active.data.current)}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <div className="flex items-center justify-between gap-2 mb-3 land:mb-2">
        <div className="flex items-center gap-1">
          <button onClick={() => move(-1)} className="p-2 rounded-full hover:bg-surface text-slate-600" aria-label="Précédent"><ChevronLeft size={20} /></button>
          <button onClick={() => move(1)} className="p-2 rounded-full hover:bg-surface text-slate-600" aria-label="Suivant"><ChevronRight size={20} /></button>
          <h2 className="text-base sm:text-xl font-semibold text-slate-900 capitalize ml-1 whitespace-nowrap">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setCursor(new Date()); setSelected(new Date()) }}
            className="hidden sm:block text-sm px-3 py-1.5 rounded-full border border-slate-200 bg-surface hover:bg-slate-50 text-slate-700"
          >
            Aujourd’hui
          </button>
          <div className="flex bg-slate-200/70 rounded-full p-0.5">
            {[['month', 'Mois', CalendarDays], ['week', 'Semaine', CalendarRange]].map(([m, label, Icon]) => (
              <button
                key={m}
                onClick={() => { setMode(m); setCursor(selected) }}
                className={`flex items-center gap-1 text-xs sm:text-sm px-2.5 sm:px-3 py-1.5 rounded-full transition ${mode === m ? 'bg-surface shadow text-accent-700 font-medium' : 'text-slate-600'}`}
              >
                <Icon size={14} /> <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {mode === 'month' ? (
        <div className="land:grid land:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] land:gap-4 land:items-start">
          <div className="rounded-3xl overflow-hidden border border-slate-200 bg-surface shadow-sm">
            <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200">
              {WEEKDAYS.map((d) => <div key={d} className="text-[11px] sm:text-xs font-medium text-slate-500 text-center py-2">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 [&>*:nth-child(7n)]:border-r-0">
              {days.map((d) => (
                <MonthCell
                  key={key(d)}
                  day={d}
                  inMonth={isSameMonth(d, cursor)}
                  selected={isSameDay(d, selected)}
                  tasks={byDay[key(d)] || []}
                  onSelect={setSelected}
                  onOpen={onOpen}
                />
              ))}
            </div>
          </div>

          <div className="mt-4 land:mt-0 land:max-h-[calc(100dvh-112px)] land:overflow-y-auto land:pr-1">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-slate-800 capitalize">{format(selected, 'EEEE d MMMM', { locale: fr })}</h3>
              <button onClick={() => onAdd(key(selected))} className="hidden md:flex land:flex items-center gap-1 text-sm text-accent-600 font-medium px-3 py-1.5 rounded-full hover:bg-accent-50">
                <Plus size={16} /> Ajouter
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {selectedTasks.map((t) => <TaskCard key={t.id} task={t} onOpen={onOpen} onToggle={onToggle} />)}
              {!selectedTasks.length && (
                <p className="text-sm text-slate-400 text-center py-6 bg-surface rounded-2xl border border-dashed border-slate-200">
                  Aucune tâche ce jour-là
                </p>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-3 text-center px-16 md:px-0 land:hidden">
              Astuce : maintenez une tâche (poignée ⋮⋮) puis glissez-la sur un autre jour pour la déplacer.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2 land:flex land:overflow-x-auto land:snap-x land:pb-1">
          {days.map((d) => (
            <WeekDay key={key(d)} day={d} tasks={byDay[key(d)] || []} onOpen={onOpen} onToggle={onToggle} onAdd={onAdd} />
          ))}
        </div>
      )}

      <DragOverlay dropAnimation={null}>
        {dragging && (
          <div className="px-3 py-2 rounded-xl bg-surface shadow-xl border-l-4 text-sm font-medium text-slate-800 max-w-[220px] truncate" style={{ borderColor: categoryColor(dragging.category) }}>
            {dragging.title}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
