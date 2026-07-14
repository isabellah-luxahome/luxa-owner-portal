'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Trash2 } from 'lucide-react'
import type { Owner, Apartment } from '@/types'

export default function EditOwnerPage() {
  const params = useParams()
  const id = params.id as string
  const router = useRouter()
  const supabase = createClient()

  const [owner, setOwner] = useState<Owner | null>(null)
  const [apartments, setApartments] = useState<Apartment[]>([])
  const [selectedApts, setSelectedApts] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [name, setName] = useState('')

  useEffect(() => {
    Promise.all([
      supabase.from('owners').select('*').eq('id', id).single(),
      supabase.from('apartments').select('*').eq('is_active', true).order('name'),
      supabase.from('apartment_owners').select('apartment_id').eq('owner_id', id),
    ]).then(([{ data: o }, { data: apts }, { data: owned }]) => {
      if (o) { setOwner(o); setName(o.name) }
      if (apts) setApartments(apts)
      if (owned) setSelectedApts(owned.map((r: any) => r.apartment_id))
    })
  }, [id])

  function toggleApt(aptId: string) {
    setSelectedApts(prev => prev.includes(aptId) ? prev.filter(x => x !== aptId) : [...prev, aptId])
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess(false)

    await supabase.from('owners').update({ name }).eq('id', id)
    await supabase.from('apartment_owners').delete().eq('owner_id', id)
    if (selectedApts.length > 0) {
      await supabase.from('apartment_owners').insert(selectedApts.map(aptId => ({ apartment_id: aptId, owner_id: id })))
    }

    setSaving(false)
    setSuccess(true)
  }

  async function handleDelete() {
    if (!confirm(`¿Eliminar al propietario ${owner?.name}? Esta acción no se puede deshacer.`)) return
    await supabase.from('owners').delete().eq('id', id)
    router.push('/admin/propietarios')
  }

  if (!owner) return <div className="text-stone-400 text-sm">Cargando...</div>

  return (
    <div>
      <Link href="/admin/propietarios" className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
        <ChevronLeft size={16} />Propietarios
      </Link>

      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-stone-900">{owner.name}</h1>
        <button onClick={handleDelete} className="flex items-center gap-1.5 text-sm text-red-500 hover:text-red-700 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors">
          <Trash2 size={14} />Eliminar propietario
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6 max-w-2xl">
        <div className="bg-white rounded-xl border border-stone-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide mb-4">Datos</h2>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Nombre *</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} required
              className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Email</label>
            <input type="email" value={owner.email} disabled
              className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-stone-50 text-stone-400 text-sm" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-6">
          <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide mb-4">Apartamentos asignados</h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {apartments.map(apt => (
              <label key={apt.id} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-stone-50 cursor-pointer">
                <input type="checkbox" checked={selectedApts.includes(apt.id)} onChange={() => toggleApt(apt.id)} className="rounded" />
                <span className="text-sm font-medium text-stone-900">{apt.name}</span>
                <span className="text-xs text-stone-400 font-mono">{apt.code}</span>
              </label>
            ))}
          </div>
        </div>

        {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
        {success && <p className="text-green-700 text-sm bg-green-50 px-3 py-2 rounded-lg">Guardado correctamente.</p>}

        <button type="submit" disabled={saving}
          className="bg-stone-900 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors disabled:opacity-50">
          {saving ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </form>
    </div>
  )
}
