import { useDraggable } from '@dnd-kit/core'
import { Circle, CircleDot, CheckCircle2, GripVertical } from 'lucide-react'
import { STATUS_BY_ID, categoryColor } from '../lib/constants'

export const StatusIcon = ({ status, size = 16 }) => {
  if (status === 'done') return <CheckCircle2 size={size} className="text-emerald-500" />
  if (status === 'doing') return <CircleDot size={size} className="text-amber-500" />
  return <Circle size={size} className="text-slate-400" />
}

/** Puce compacte, déplaçable (vue mois). */
export function TaskChip({ task, onOpen }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id, data: task })
  const color = categoryColor(task.category)
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={(e) => { e.stopPropagation(); onOpen(task) }}
      className={`group flex items-center gap-1 rounded-md px-1 sm:px-1.5 py-0.5 text-[10px] sm:text-xs leading-tight truncate cursor-grab active:cursor-grabbing touch-none select-none ${isDragging ? 'opacity-30' : ''} ${task.status === 'done' ? 'line-through opacity-60' : ''}`}
      style={{ background: color + '1f', color }}
      title={task.title}
    >
      <span className="hidden sm:inline-block h-1.5 w-1.5 rounded-full shrink-0" style={{ background: STATUS_BY_ID[task.status]?.color }} />
      <span className="truncate font-medium">{task.title}</span>
    </div>
  )
}

/** Carte détaillée, déplaçable (vue semaine / liste du jour). */
export function TaskCard({ task, onOpen, onToggle, draggable = true }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id, data: task, disabled: !draggable })
  const color = categoryColor(task.category)
  const s = STATUS_BY_ID[task.status]
  return (
    <div
      ref={setNodeRef}
      className={`flex items-center gap-2 bg-surface rounded-xl border border-slate-200 pl-1 pr-2 py-2 shadow-sm ${isDragging ? 'opacity-30' : ''}`}
      style={{ borderLeft: `4px solid ${color}` }}
    >
      {draggable && (
        <span {...listeners} {...attributes} className="touch-none p-1 text-slate-300 cursor-grab active:cursor-grabbing" aria-label="Déplacer">
          <GripVertical size={16} />
        </span>
      )}
      <button onClick={() => onToggle(task)} className="shrink-0 p-0.5" title={`Statut : ${s.label} (toucher pour changer)`}>
        <StatusIcon status={task.status} size={20} />
      </button>
      <button onClick={() => onOpen(task)} className="flex-1 min-w-0 text-left">
        <p className={`text-sm font-medium text-slate-800 truncate ${task.status === 'done' ? 'line-through text-slate-400' : ''}`}>{task.title}</p>
        <p className="text-xs text-slate-500 truncate">
          {task.time && <span className="mr-1.5">{task.time}</span>}
          {task.category && <span style={{ color }}>{task.category}</span>}
        </p>
      </button>
      <span className={`hidden sm:inline land:hidden text-[10px] px-2 py-0.5 rounded-full font-medium ${s.badge}`}>{s.label}</span>
    </div>
  )
}
