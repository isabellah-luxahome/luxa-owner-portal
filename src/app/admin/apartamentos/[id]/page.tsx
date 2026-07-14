'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, FileText, Wrench, Image as ImageIcon, ClipboardList } from 'lucide-react'
import type { Apartment } from '@/types'

export default function AdminApartmentPage() {
  const params = useParams()
  const id = params.id as string
  const router = useRouter()
  const supabase = createClient()

  const [apt, setApt] = useState<Apartment | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [form, setForm] = useState({
    code: '', name: '', address: '', neighborhood: '',
    m2: '', capacity: '', bedrooms: '', bathrooms: '', beds: '',
    wifi_user: '', wifi_password: '', appliance_instructions: '', is_active: true,
  })

  useEffect(() => {
    supabase.from('apartments').select('*').eq('id', id).single().then(({ data }) => {
      if (data) {
        setApt(data)
        setForm({
          code: data.code || '',
          name: data.name || '',
          address: data.address || '',
          neighborhood: data.neighborhood || '',
          m2: data.m2 || '',
          capacity: data.capacity?.toString() || '',
          bedrooms: data.bedrooms?.toString() || '',
          bathrooms: data.bathrooms?.toString() || '',
          beds: data.beds || '',
          wifi_user: data.wifi_user || '',
          wifi_password: data.wifi_password || '',
          appliance_instructions: data.appliance_instructions || '',
          is_active: data.is_active,
        })
      }
    })
  }, [id])

  function set(key: string, value: string | boolean) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess(false)
    const { error } = await supabase.from('apartments').update({
      code: form.code,
      name: form.name,
      address: form.address || null,
      neighborhood: form.neighborhood || null,
      m2: form.m2 || null,
      capacity: form.capacity ? parseInt(form.capacity) : null,
      bedrooms: form.bedrooms ? parseFloat(form.bedrooms) : null,
      bathrooms: form.bathrooms ? parseFloat(form.bathrooms) : null,
      beds: form.beds || null,
      wifi_user: form.wifi_user || null,
      wifi_password: form.wifi_password || null,
      appliance_instructions: form.appliance_instructions || null,
      is_active: form.is_active,
    }).eq('id', id)
    setSaving(false)
    if (error) setError(error.message)
    else setSuccess(true)
  }

  if (!apt) return <div className="text-stone-400 text-sm">Cargando...</div>

  return (
    <div>
      <Link href="/admin/apartamentos" className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
        <ChevronLeft size={16} />Apartamentos
      </Link>

      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-stone-900">{apt.name}</h1>
        <div className="flex gap-2">
          <Link href={`/admin/apartamentos/${id}/fotos`} className="flex items-center gap-1.5 text-sm border border-stone-300 px-3 py-2 rounded-lg hover:bg-stone-50 transition-colors">
            <ImageIcon size={14} />Fotos
          </Link>
          <Link href={`/admin/apartamentos/${id}/facturacion`} className="flex items-center gap-1.5 text-sm border border-stone-300 px-3 py-2 rounded-lg hover:bg-stone-50 transition-colors">
            <FileText size={14} />Facturación
          </Link>
          <Link href={`/admin/apartamentos/${id}/mantenimiento`} className="flex items-center gap-1.5 text-sm border border-stone-300 px-3 py-2 rounded-lg hover:bg-stone-50 transition-colors">
            <Wrench size={14} />Mantenimiento
          </Link>
          <Link href={`/admin/apartamentos/${id}/inventario`} className="flex items-center gap-1.5 text-sm border border-stone-300 px-3 py-2 rounded-lg hover:bg-stone-50 transition-colors">
            <ClipboardList size={14} />Inventario
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
        <Section title="Identificación">
          <Row>
            <F label="Código *" value={form.code} onChange={v => set('code', v)} required />
            <F label="Nombre *" value={form.name} onChange={v => set('name', v)} required />
          </Row>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="active" checked={form.is_active} onChange={e => set('is_active', e.target.checked)} className="rounded" />
            <label htmlFor="active" className="text-sm text-stone-700">Apartamento activo</label>
          </div>
        </Section>

        <Section title="Ubicación">
          <F label="Dirección" value={form.address} onChange={v => set('address', v)} />
          <F label="Barrio" value={form.neighborhood} onChange={v => set('neighborhood', v)} />
        </Section>

        <Section title="Características">
          <Row>
            <F label="Superficie" value={form.m2} onChange={v => set('m2', v)} />
            <F label="Capacidad" value={form.capacity} onChange={v => set('capacity', v)} type="number" />
          </Row>
          <Row>
            <F label="Habitaciones" value={form.bedrooms} onChange={v => set('bedrooms', v)} type="number" step="0.5" />
            <F label="Baños" value={form.bathrooms} onChange={v => set('bathrooms', v)} type="number" step="0.5" />
          </Row>
          <F label="Descripción de camas" value={form.beds} onChange={v => set('beds', v)} />
        </Section>

        <Section title="WiFi">
          <Row>
            <F label="Usuario / Red" value={form.wifi_user} onChange={v => set('wifi_user', v)} />
            <F label="Contraseña" value={form.wifi_password} onChange={v => set('wifi_password', v)} />
          </Row>
        </Section>

        <Section title="Instrucciones electrodomésticos">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Instrucciones</label>
            <textarea
              value={form.appliance_instructions}
              onChange={e => set('appliance_instructions', e.target.value)}
              rows={12}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm font-mono"
            />
          </div>
        </Section>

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

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-stone-200 p-6">
      <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide mb-4">{title}</h2>
      <div className="space-y-4">{children}</div>
    </div>
  )
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="grid sm:grid-cols-2 gap-4">{children}</div>
}

function F({ label, value, onChange, required, type = 'text', step }: {
  label: string; value: string; onChange: (v: string) => void;
  required?: boolean; type?: string; step?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-stone-700 mb-1">{label}</label>
      <input type={type} step={step} value={value} onChange={e => onChange(e.target.value)} required={required}
        className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm" />
    </div>
  )
}
