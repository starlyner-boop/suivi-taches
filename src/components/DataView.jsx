import { useRef, useState } from 'react'
import { Download, Upload, FileJson, FileSpreadsheet, RefreshCw, LogOut, CheckCircle2, AlertCircle, ExternalLink, Info } from 'lucide-react'
import { exportCSV, exportJSON, importFile } from '../lib/io'
import { sync, signOut } from '../lib/google'

function Section({ title, icon: Icon, children }) {
  return (
    <section className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
      <h3 className="flex items-center gap-2 font-semibold text-slate-800 mb-3"><Icon size={18} className="text-indigo-600" /> {title}</h3>
      {children}
    </section>
  )
}

export default function DataView({ store, notify }) {
  const { state, mergeTasks, setTasksRaw, setSettings, clearDeletedGoogleIds } = store
  const fileRef = useRef()
  const [replace, setReplace] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [clientId, setClientId] = useState(state.settings.googleClientId || import.meta.env.VITE_GOOGLE_CLIENT_ID || '')

  const onImport = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const { tasks } = await importFile(file)
      if (!tasks.length) throw new Error('Aucune tâche valide trouvée dans le fichier')
      if (replace && !confirm(`Remplacer vos ${state.tasks.length} tâche(s) actuelles par ${tasks.length} tâche(s) importée(s) ?`)) return
      mergeTasks(tasks, { replace })
      notify(`${tasks.length} tâche(s) importée(s)`, 'success')
    } catch (err) {
      notify(`Import impossible : ${err.message}`, 'error')
    }
  }

  const doSync = async () => {
    setSettings({ googleClientId: clientId.trim() })
    setSyncing(true)
    try {
      const deleted = [...state.deletedGoogleIds]
      const res = await sync({ clientId: clientId.trim(), tasks: state.tasks, deletedGoogleIds: deleted, importOthers: !!state.settings.importOthers })
      setTasksRaw(() => res.tasks)
      clearDeletedGoogleIds(deleted)
      setSettings({ lastSync: new Date().toISOString() })
      const s = res.stats
      notify(`Synchronisé : ${s.created} créée(s), ${s.updated} mise(s) à jour, ${s.pulled} reçue(s) de Google, ${s.removed} supprimée(s)${s.imported ? `, ${s.imported} importée(s)` : ''}`, 'success')
    } catch (err) {
      notify(`Synchronisation échouée : ${err.message}`, 'error')
    } finally {
      setSyncing(false)
    }
  }

  const linked = state.tasks.filter((t) => t.googleEventId).length
  const origin = window.location.origin

  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto w-full">
      <h2 className="text-xl font-semibold text-slate-900">Données & synchronisation</h2>

      <Section title="Exporter (sauvegarde)" icon={Download}>
        <p className="text-sm text-slate-500 mb-3">{state.tasks.length} tâche(s) enregistrée(s) sur cet appareil. Exportez régulièrement pour ne rien perdre.</p>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => exportJSON(state)} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-indigo-600 text-white font-medium hover:bg-indigo-700">
            <FileJson size={18} /> JSON
          </button>
          <button onClick={() => exportCSV(state.tasks)} className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-600 text-white font-medium hover:bg-emerald-700">
            <FileSpreadsheet size={18} /> CSV
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-2">JSON = sauvegarde complète. CSV = lisible dans Excel / Google Sheets.</p>
      </Section>

      <Section title="Importer" icon={Upload}>
        <input ref={fileRef} type="file" accept=".json,.csv,application/json,text/csv" onChange={onImport} className="hidden" />
        <button onClick={() => fileRef.current.click()} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-dashed border-slate-300 text-slate-700 font-medium hover:border-indigo-400 hover:bg-indigo-50">
          <Upload size={18} /> Choisir un fichier JSON ou CSV
        </button>
        <label className="flex items-center gap-2 mt-3 text-sm text-slate-600">
          <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} className="accent-indigo-600 h-4 w-4" />
          Remplacer toutes les tâches existantes (sinon : fusion, la version la plus récente l’emporte)
        </label>
      </Section>

      <Section title="Google Agenda" icon={RefreshCw}>
        <p className="text-sm text-slate-500 mb-3">
          Synchronisation dans les deux sens avec votre agenda principal : les tâches deviennent des événements
          (✅ traité, ⏳ en cours) et les modifications faites dans Google Agenda (date, titre, suppression) reviennent ici.
        </p>
        <label className="block text-xs font-medium text-slate-500 mb-1">Client ID OAuth Google</label>
        <input
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          placeholder="xxxxxxxx.apps.googleusercontent.com"
          className="w-full text-sm px-4 py-3 rounded-2xl bg-slate-100 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none mb-3 font-mono"
        />
        <label className="flex items-center gap-2 mb-4 text-sm text-slate-600">
          <input type="checkbox" checked={!!state.settings.importOthers} onChange={(e) => setSettings({ importOthers: e.target.checked })} className="accent-indigo-600 h-4 w-4" />
          Importer aussi mes autres événements Google (30 jours passés → 90 jours à venir)
        </label>
        <div className="flex gap-3">
          <button onClick={doSync} disabled={syncing || !clientId.trim()} className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
            <RefreshCw size={18} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'Synchronisation…' : 'Synchroniser maintenant'}
          </button>
          <button onClick={() => { signOut(); notify('Déconnecté de Google', 'success') }} className="p-3 rounded-2xl bg-slate-100 text-slate-600 hover:bg-slate-200" title="Se déconnecter de Google">
            <LogOut size={18} />
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-2">
          {linked} tâche(s) liée(s) à Google
          {state.settings.lastSync && ` · dernière synchro ${new Date(state.settings.lastSync).toLocaleString('fr-FR')}`}
        </p>

        <details className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          <summary className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer"><Info size={16} /> Comment obtenir le Client ID (une seule fois, ~5 min)</summary>
          <ol className="list-decimal pl-5 mt-3 space-y-1.5">
            <li>Ouvrez <a className="text-indigo-600 underline inline-flex items-center gap-0.5" href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noreferrer">Google Cloud Console <ExternalLink size={12} /></a> et créez un projet.</li>
            <li>Activez l’<a className="text-indigo-600 underline" href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" target="_blank" rel="noreferrer">API Google Calendar</a>.</li>
            <li>« Écran de consentement OAuth » : type <b>Externe</b>, puis ajoutez votre adresse Gmail dans <b>Utilisateurs test</b>.</li>
            <li>« Identifiants » → « Créer » → <b>ID client OAuth</b> → type <b>Application Web</b>.</li>
            <li>Dans « Origines JavaScript autorisées », ajoutez : <code className="bg-white px-1.5 py-0.5 rounded border text-xs break-all">{origin}</code></li>
            <li>Copiez l’ID client (se termine par <code>.apps.googleusercontent.com</code>) et collez-le ci-dessus.</li>
          </ol>
        </details>
      </Section>

      <p className="flex items-center gap-1.5 text-xs text-slate-400 justify-center">
        <CheckCircle2 size={14} /> Données stockées localement sur cet appareil, sans serveur.
      </p>
    </div>
  )
}

export function Toast({ toast }) {
  if (!toast) return null
  const ok = toast.type === 'success'
  return (
    <div className="fixed top-4 inset-x-4 sm:inset-x-auto sm:right-4 sm:max-w-sm z-[60] flex items-start gap-2 rounded-2xl px-4 py-3 shadow-xl text-sm bg-slate-900 text-white">
      {ok ? <CheckCircle2 size={18} className="text-emerald-400 shrink-0" /> : <AlertCircle size={18} className="text-red-400 shrink-0" />}
      <span>{toast.msg}</span>
    </div>
  )
}
