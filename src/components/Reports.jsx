import { useMemo, useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import { format, startOfWeek, startOfMonth, subMonths, subWeeks, addWeeks, addMonths, parseISO, isAfter, startOfYear } from 'date-fns'
import { fr } from 'date-fns/locale'
import { CheckCircle2, CircleDot, Circle, ListTodo, Table2, BarChart3 } from 'lucide-react'
import { STATUSES } from '../lib/constants'

const PERIODS = [
  { id: 'all', label: 'Tout' },
  { id: 'month', label: 'Ce mois' },
  { id: '3m', label: '3 mois' },
  { id: 'year', label: 'Cette année' },
]

function Tile({ icon: Icon, label, value, sub, tone }) {
  return (
    <div className="bg-surface rounded-2xl border border-slate-200 p-4 shadow-sm">
      <div className="flex items-center gap-2 text-slate-500 text-xs font-medium mb-1">
        <Icon size={16} className={tone} /> {label}
      </div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  )
}

function Card({ title, children, action }) {
  return (
    <section className="bg-surface rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3 gap-2">
        <h3 className="font-semibold text-slate-800">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

const TooltipBox = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  const total = payload.reduce((s, p) => s + (p.value || 0), 0)
  return (
    <div className="bg-surface rounded-xl shadow-lg border border-slate-200 px-3 py-2 text-xs">
      {label && <p className="font-semibold text-slate-800 mb-1 capitalize">{label}</p>}
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-slate-600">
          <span className="h-2 w-2 rounded-full" style={{ background: p.payload?.fill || p.color }} />
          {p.name} : <b className="text-slate-900">{p.value}</b>
        </p>
      ))}
      {payload.length > 1 && <p className="text-slate-500 mt-1 border-t border-slate-100 pt-1">Total : {total}</p>}
    </div>
  )
}

const StatusLegend = () => (
  <div className="flex justify-center gap-4 mt-2 text-xs text-slate-600">
    {STATUSES.map((s) => (
      <span key={s.id} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />{s.label}</span>
    ))}
  </div>
)

/** Couleurs du thème courant, lues depuis les variables CSS (pour les graphiques SVG). */
function useThemeColors(themeKey) {
  return useMemo(() => {
    const cs = getComputedStyle(document.body)
    const v = (n) => cs.getPropertyValue(n).trim()
    return { surface: v('--color-surface'), grid: v('--color-slate-100'), tick: v('--color-slate-500'), label: v('--color-slate-700'), cursor: v('--color-slate-100') }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeKey])
}

export default function Reports({ tasks, themeKey }) {
  const C = useThemeColors(themeKey)
  const [period, setPeriod] = useState('all')
  const [granularity, setGranularity] = useState('week')
  const [showTable, setShowTable] = useState(false)

  const filtered = useMemo(() => {
    const now = new Date()
    const from = { month: startOfMonth(now), '3m': subMonths(startOfMonth(now), 2), year: startOfYear(now) }[period]
    return from ? tasks.filter((t) => !isAfter(from, parseISO(t.date))) : tasks
  }, [tasks, period])

  const counts = useMemo(() => {
    const c = { todo: 0, doing: 0, done: 0 }
    filtered.forEach((t) => { c[t.status] = (c[t.status] || 0) + 1 })
    return c
  }, [filtered])
  const total = filtered.length
  const rate = total ? Math.round((counts.done / total) * 100) : 0

  const pieData = STATUSES.map((s) => ({ name: s.label, value: counts[s.id], fill: s.color })).filter((d) => d.value)

  const byCategory = useMemo(() => {
    const m = {}
    filtered.forEach((t) => {
      const c = t.category || 'Sans catégorie'
      m[c] ||= { name: c, todo: 0, doing: 0, done: 0, total: 0 }
      m[c][t.status]++
      m[c].total++
    })
    return Object.values(m).sort((a, b) => b.total - a.total).slice(0, 8)
  }, [filtered])

  const evolution = useMemo(() => {
    const now = new Date()
    const n = granularity === 'week' ? 8 : 6
    const buckets = []
    for (let i = n - 1; i >= 0; i--) {
      const start = granularity === 'week' ? subWeeks(startOfWeek(now, { weekStartsOn: 1 }), i) : subMonths(startOfMonth(now), i)
      const end = granularity === 'week' ? addWeeks(start, 1) : addMonths(start, 1)
      const label = granularity === 'week' ? format(start, 'd/MM') : format(start, 'MMM yy', { locale: fr })
      const b = { label, todo: 0, doing: 0, done: 0 }
      tasks.forEach((t) => {
        const d = parseISO(t.date)
        if (d >= start && d < end) b[t.status]++
      })
      const tot = b.todo + b.doing + b.done
      b.rate = tot ? Math.round((b.done / tot) * 100) : null
      buckets.push(b)
    }
    return buckets
  }, [tasks, granularity])

  const Seg = ({ value, set, options }) => (
    <div className="flex bg-slate-100 rounded-full p-0.5">
      {options.map(([id, label]) => (
        <button key={id} onClick={() => set(id)} className={`text-xs px-3 py-1 rounded-full transition ${value === id ? 'bg-surface shadow text-accent-700 font-medium' : 'text-slate-600'}`}>
          {label}
        </button>
      ))}
    </div>
  )

  const statusBars = (radiusTop) =>
    STATUSES.map((s, i) => (
      <Bar isAnimationActive={false} key={s.id} dataKey={s.id} name={s.label} stackId="a" fill={s.color} stroke={C.surface} strokeWidth={2}
        radius={i === STATUSES.length - 1 ? radiusTop : [0, 0, 0, 0]} maxBarSize={36} />
    ))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-xl font-semibold text-slate-900">Rapports</h2>
        <Seg value={period} set={setPeriod} options={PERIODS.map((p) => [p.id, p.label])} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 land:grid-cols-4 gap-3">
        <Tile icon={ListTodo} label="Tâches" value={total} tone="text-accent-500" />
        <Tile icon={CheckCircle2} label="Taux d’achèvement" value={`${rate} %`} sub={`${counts.done} traitée(s)`} tone="text-emerald-600" />
        <Tile icon={CircleDot} label="En cours" value={counts.doing} tone="text-amber-600" />
        <Tile icon={Circle} label="Non traitées" value={counts.todo} tone="text-indigo-500" />
      </div>

      {!total ? (
        <p className="text-center text-slate-400 py-16 bg-surface rounded-3xl border border-dashed border-slate-200">
          Aucune tâche sur cette période. Ajoutez-en depuis le calendrier !
        </p>
      ) : (
        <div className="grid lg:grid-cols-2 land:grid-cols-2 gap-4">
          <Card title="Répartition par statut">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="relative h-52 w-52 land:h-32 land:w-32 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie isAnimationActive={false} data={pieData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="100%" paddingAngle={2} stroke={C.surface} strokeWidth={2} cornerRadius={4}>
                      {pieData.map((d) => <Cell key={d.name} fill={d.fill} />)}
                    </Pie>
                    <Tooltip content={<TooltipBox />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl land:text-2xl font-bold text-slate-900">{rate}%</span>
                  <span className="text-xs text-slate-500">achevé</span>
                </div>
              </div>
              <ul className="flex-1 w-full space-y-2">
                {STATUSES.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 text-sm">
                    <span className="h-3 w-3 rounded-sm" style={{ background: s.color }} />
                    <span className="flex-1 text-slate-700 whitespace-nowrap">{s.label}</span>
                    <span className="font-semibold text-slate-900">{counts[s.id]}</span>
                    <span className="w-12 land:w-10 text-right text-slate-500">{total ? Math.round((counts[s.id] / total) * 100) : 0} %</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card title="Par catégorie">
            <div style={{ height: Math.max(180, byCategory.length * 40 + 50) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCategory} layout="vertical" margin={{ left: 0, right: 12 }}>
                  <CartesianGrid horizontal={false} stroke={C.grid} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: C.tick }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 12, fill: C.label }} axisLine={false} tickLine={false} />
                  <Tooltip content={<TooltipBox />} cursor={{ fill: C.cursor }} />
                  {statusBars([0, 4, 4, 0])}
                </BarChart>
              </ResponsiveContainer>
            </div>
            <StatusLegend />
          </Card>
        </div>
      )}

      <Card
        title="Évolution"
        action={
          <div className="flex items-center gap-2">
            <Seg value={granularity} set={setGranularity} options={[['week', 'Semaines'], ['month', 'Mois']]} />
            <button onClick={() => setShowTable((v) => !v)} className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500" title={showTable ? 'Voir le graphique' : 'Voir le tableau'}>
              {showTable ? <BarChart3 size={18} /> : <Table2 size={18} />}
            </button>
          </div>
        }
      >
        {showTable ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 text-xs">
                  <th className="py-2 pr-2 font-medium">{granularity === 'week' ? 'Semaine du' : 'Mois'}</th>
                  {STATUSES.map((s) => <th key={s.id} className="py-2 px-2 font-medium text-right">{s.label}</th>)}
                  <th className="py-2 pl-2 font-medium text-right">Achèvement</th>
                </tr>
              </thead>
              <tbody>
                {evolution.map((b) => (
                  <tr key={b.label} className="border-t border-slate-100">
                    <td className="py-2 pr-2 text-slate-700 capitalize">{b.label}</td>
                    {STATUSES.map((s) => <td key={s.id} className="py-2 px-2 text-right text-slate-900">{b[s.id]}</td>)}
                    <td className="py-2 pl-2 text-right font-medium text-slate-900">{b.rate === null ? '—' : `${b.rate} %`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <div className="h-64 land:h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={evolution} margin={{ left: -20, right: 4 }}>
                  <CartesianGrid vertical={false} stroke={C.grid} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: C.tick }} axisLine={false} tickLine={false} interval={0} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: C.tick }} axisLine={false} tickLine={false} />
                  <Tooltip content={<TooltipBox />} cursor={{ fill: C.cursor }} />
                  {statusBars([4, 4, 0, 0])}
                </BarChart>
              </ResponsiveContainer>
            </div>
            <StatusLegend />
            <div className="flex gap-1.5 mt-3 overflow-x-auto no-scrollbar">
              {evolution.map((b) => (
                <div key={b.label} className="flex-1 min-w-[56px] text-center rounded-xl bg-slate-50 py-1.5">
                  <p className="text-sm font-semibold text-slate-900">{b.rate === null ? '—' : `${b.rate}%`}</p>
                  <p className="text-[10px] text-slate-500 capitalize">{b.label}</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 mt-1 text-center">Taux d’achèvement par {granularity === 'week' ? 'semaine' : 'mois'}</p>
          </>
        )}
      </Card>
    </div>
  )
}
