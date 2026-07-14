'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'

export default function NewApartmentPage() {
  const router = useRouter()
  const supabase = createClient()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    code: '', name: '', address: '', neighborhood: '',
    m2: '', capacity: '', bedrooms: '', bathrooms: '', beds: '',
    wifi_user: '', wifi_password: '', appliance_instructions: '',
  })

  function set(key: string, value: string) {
    setForm(f => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    const { error } = await supabase.from('apartments').insert({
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
    })
    if (error) { setError(error.message); setSaving(false) }
    else router.push('/admin/apartamentos')
  }

  return (
    <div>
      <Link href="/admin/apartamentos" className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
        <ChevronLeft size={16} />Apartamentos
      </Link>
      <h1 className="text-2xl font-semibold text-stone-900 mb-8">Nuevo apartamento</h1>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
        <FormSection title="Identificación">
          <FormRow>
            <Field label="Código *" value={form.code} onChange={v => set('code', v)} placeholder="AA12" required />
            <Field label="Nombre *" value={form.name} onChange={v => set('name', v)} placeholder="Antonio Acuña I" required />
          </FormRow>
        </FormSection>

        <FormSection title="Ubicación">
          <Field label="Dirección" value={form.address} onChange={v => set('address', v)} placeholder="Calle Antonio Acuña 12, 2B" />
          <Field label="Barrio" value={form.neighborhood} onChange={v => set('neighborhood', v)} placeholder="Goya" />
        </FormSection>

        <FormSection title="Características">
          <FormRow>
            <Field label="Superficie" value={form.m2} onChange={v => set('m2', v)} placeholder="118m2" />
            <Field label="Capacidad (personas)" value={form.capacity} onChange={v => set('capacity', v)} type="number" />
          </FormRow>
          <FormRow>
            <Field label="Habitaciones" value={form.bedrooms} onChange={v => set('bedrooms', v)} type="number" step="0.5" />
            <Field label="Baños" value={form.bathrooms} onChange={v => set('bathrooms', v)} type="number" step="0.5" />
          </FormRow>
          <Field label="Descripción de camas" value={form.beds} onChange={v => set('beds', v)} placeholder="3 camas de 150x200" />
        </FormSection>

        <FormSection title="WiFi">
          <FormRow>
            <Field label="Usuario / Red" value={form.wifi_user} onChange={v => set('wifi_user', v)} />
            <Field label="Contraseña" value={form.wifi_password} onChange={v => set('wifi_password', v)} />
          </FormRow>
        </FormSection>

        <FormSection title="Instrucciones electrodomésticos">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Instrucciones</label>
            <textarea
              value={form.appliance_instructions}
              onChange={e => set('appliance_instructions', e.target.value)}
              rows={10}
              className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm font-mono"
              placeholder="CALEFACCIÓN&#10;Los radiadores se regulan girando la perilla...&#10;&#10;AIRE ACONDICIONADO&#10;..."
            />
          </div>
        </FormSection>

        {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-stone-900 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors disabled:opacity-50"
          >
            {saving ? 'Guardando...' : 'Crear apartamento'}
          </button>
          <Link href="/admin/apartamentos" className="px-6 py-2.5 rounded-lg text-sm font-medium text-stone-600 hover:bg-stone-100 transition-colors">
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  )
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-stone-200 p-6">
      <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide mb-4">{title}</h2>
      <div className="space-y-4">{children}</div>
    </div>
  )
}

function FormRow({ children }: { children: React.ReactNode }) {
  return <div className="grid sm:grid-cols-2 gap-4">{children}</div>
}

function Field({ label, value, onChange, placeholder, required, type = 'text', step }: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; required?: boolean; type?: string; step?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-stone-700 mb-1">{label}</label>
      <input
        type={type}
        step={step}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm"
      />
    </div>
  )
}
