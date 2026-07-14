'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Plus, Trash2 } from 'lucide-react'
import type { MaintenanceLog } from '@/types'
import { STATUS_LABELS, STATUS_COLORS } from '@/types'

const EMPTY_FORM = { date: new Date().toISOString().split('T')[0], title: '', description: '', status: 'completado' as const, cost: '' }

export default function AdminMaintenancePage() {
  const params = useParams()
  const id = params.id as string
  const supabase = createClient()

  const [logs, setLogs] = useState<MaintenanceLog[]>([])
  const [aptName, setAptName] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)

  async function load() {
    const [{ data: apt }, { data: logs }] = await Promise.all([
      supabase.from('apartments').select('name').eq('id', id).single(),
      supabase.from('maintenance_logs').select('*').eq('apartment_id', id).order('date', { ascending: false }),
    ])
    if (apt) setAptName(apt.name)
    if (logs) setLogs(logs)
  }

  useEffect(() => { load() }, [id])

  function set(key: string, value: string) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    const { error } = await supabase.from('maintenance_logs').insert({
      apartment_id: id,
      date: form.date,
      title: form.title,
      description: form.description || null,
      status: form.status,
      cost: form.cost ? parseFloat(form.cost) : null,
    })
    if (error) { setError(error.message); setSaving(false) }
    else {
      await load()
      setSaving(false)
      setShowForm(false)
      setForm(EMPTY_FORM)
    }
  }

  async function deleteLog(logId: string) {
    await supabase.from('maintenance_logs').delete().eq('id', logId)
    await load()
  }

  return (
    <div>
      <Link href={`/admin/apartamentos/${id}`} className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
        <ChevronLeft size={16} />{aptName}
      </Link>

      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-stone-900">Mantenimientos — {aptName}</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
        >
          <Plus size={16} />
          Nuevo registro
        </button>
      </div>

      {/* Formulario */}
      {showForm && (
        <div className="bg-white rounded-xl border border-stone-200 p-6 mb-6">
          <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide mb-4">Nuevo mantenimiento</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Fecha *</label>
                <input type="date" value={form.date} onChange={e => set('date', e.target.value)} required
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Estado</label>
                <select value={form.status} onChange={e => set('status', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm">
                  <option value="pendiente">Pendiente</option>
                  <option value="en_progreso">En progreso</option>
                  <option value="completado">Completado</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Título *</label>
              <input type="text" value={form.title} onChange={e => set('title', e.target.value)} required
                placeholder="Reparación caldera"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm" />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Descripción</label>
              <textarea value={form.description} onChange={e => set('description', e.target.value)} rows={3}
                placeholder="Detalles del trabajo realizado..."
                className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm" />
            </div>

            <div className="w-40">
              <label className="block text-sm font-medium text-stone-700 mb-1">Coste (€)</label>
              <input type="number" step="0.01" value={form.cost} onChange={e => set('cost', e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm" />
            </div>

            {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

            <div className="flex gap-3">
              <button type="submit" disabled={saving}
                className="bg-stone-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors disabled:opacity-50">
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="px-5 py-2 rounded-lg text-sm text-stone-600 hover:bg-stone-100 transition-colors">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lista */}
      {logs.length === 0 ? (
        <p className="text-stone-400 text-sm text-center py-10">No hay mantenimientos registrados.</p>
      ) : (
        <div className="space-y-2">
          {logs.map(log => (
            <div key={log.id} className="bg-white rounded-xl border border-stone-200 px-5 py-4 flex items-start gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-medium text-stone-900">{log.title}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[log.status]}`}>
                    {STATUS_LABELS[log.status]}
                  </span>
                </div>
                {log.description && <p className="text-sm text-stone-600">{log.description}</p>}
                <p className="text-xs text-stone-400 mt-1">
                  {new Date(log.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}
                  {log.cost != null && ` · ${log.cost.toFixed(2)} €`}
                </p>
              </div>
              <button onClick={() => deleteLog(log.id)}
                className="text-stone-300 hover:text-red-500 transition-colors mt-1">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
