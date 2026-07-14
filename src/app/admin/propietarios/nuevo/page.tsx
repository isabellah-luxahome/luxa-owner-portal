'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import type { Apartment } from '@/types'

export default function NewOwnerPage() {
  const router = useRouter()
  const supabase = createClient()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [apartments, setApartments] = useState<Apartment[]>([])
  const [selectedApts, setSelectedApts] = useState<string[]>([])
  const [form, setForm] = useState({ name: '', email: '', password: '' })

  useEffect(() => {
    supabase.from('apartments').select('*').eq('is_active', true).order('name').then(({ data }) => {
      if (data) setApartments(data)
    })
  }, [])

  function toggleApt(id: string) {
    setSelectedApts(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')

    // Crear usuario en Supabase Auth via Admin API no disponible en cliente
    // Usamos signUp y el propietario recibirá email de confirmación
    const { data: authData, error: signUpError } = await supabase.auth.admin?.createUser
      ? await (supabase.auth as any).admin.createUser({ email: form.email, password: form.password, email_confirm: true })
      : await supabase.auth.signUp({ email: form.email, password: form.password })

    const userId = authData?.user?.id
    if (signUpError || !userId) {
      setError(signUpError?.message || 'Error al crear el usuario')
      setSaving(false)
      return
    }

    // Crear registro en owners
    const { error: ownerError } = await supabase.from('owners').insert({
      id: userId,
      name: form.name,
      email: form.email,
      is_admin: false,
    })
    if (ownerError) { setError(ownerError.message); setSaving(false); return }

    // Asignar apartamentos
    if (selectedApts.length > 0) {
      await supabase.from('apartment_owners').insert(
        selectedApts.map(aptId => ({ apartment_id: aptId, owner_id: userId }))
      )
    }

    router.push('/admin/propietarios')
  }

  return (
    <div>
      <Link href="/admin/propietarios" className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
        <ChevronLeft size={16} />Propietarios
      </Link>
      <h1 className="text-2xl font-semibold text-stone-900 mb-8">Nuevo propietario</h1>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
        <div className="bg-white rounded-xl border border-stone-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide mb-4">Datos de acceso</h2>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Nombre completo *</label>
            <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required
              className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Email *</label>
            <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required
              className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Contraseña inicial *</label>
            <input type="text" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required
              placeholder="Mínimo 6 caracteres"
              className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm font-mono" />
            <p className="text-xs text-stone-400 mt-1">Comparte esta contraseña con el propietario. Podrá cambiarla después.</p>
          </div>
        </div>

        {apartments.length > 0 && (
          <div className="bg-white rounded-xl border border-stone-200 p-6">
            <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide mb-4">Apartamentos asignados</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {apartments.map(apt => (
                <label key={apt.id} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-stone-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedApts.includes(apt.id)}
                    onChange={() => toggleApt(apt.id)}
                    className="rounded"
                  />
                  <span className="text-sm font-medium text-stone-900">{apt.name}</span>
                  <span className="text-xs text-stone-400 font-mono">{apt.code}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

        <div className="flex gap-3">
          <button type="submit" disabled={saving}
            className="bg-stone-900 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors disabled:opacity-50">
            {saving ? 'Creando...' : 'Crear propietario'}
          </button>
          <Link href="/admin/propietarios" className="px-6 py-2.5 rounded-lg text-sm font-medium text-stone-600 hover:bg-stone-100 transition-colors">
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  )
}
