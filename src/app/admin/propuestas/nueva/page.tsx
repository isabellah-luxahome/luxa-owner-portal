'use client'
import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { Search, ChevronDown, ChevronUp, Check } from 'lucide-react'
import type { Apartment } from '@/types'

type AptWithPhoto = Apartment & { firstPhoto?: string }
type Selection = { price: string; description: string; showDesc: boolean }

export default function NuevaPropuestaPage() {
  const router = useRouter()
  const supabase = createClient()
  const [apartments, setApartments] = useState<AptWithPhoto[]>([])
  const [selected, setSelected] = useState<Record<string, Selection>>({})
  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ client_name: '', check_in: '', check_out: '', adults: '', children: '' })

  useEffect(() => {
    async function load() {
      const { data: apts } = await supabase
        .from('apartments')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (!apts) return

      const { data: photos } = await supabase
        .from('apartment_photos')
        .select('apartment_id, url')
        .order('display_order')

      const photoMap: Record<string, string> = {}
      photos?.forEach((p: any) => {
        if (!photoMap[p.apartment_id]) photoMap[p.apartment_id] = p.url
      })

      setApartments((apts as Apartment[]).map(a => ({ ...a, firstPhoto: photoMap[a.id] })))
    }
    load()
  }, [])

  const nights = useMemo(() => {
    if (!form.check_in || !form.check_out) return null
    const d = Math.round((new Date(form.check_out).getTime() - new Date(form.check_in).getTime()) / 86400000)
    return d > 0 ? d : null
  }, [form.check_in, form.check_out])

  const filtered = useMemo(() => {
    if (!search) return apartments
    const q = search.toLowerCase()
    return apartments.filter(a =>
      a.name.toLowerCase().includes(q) ||
      (a.neighborhood || '').toLowerCase().includes(q) ||
      (a.code || '').toLowerCase().includes(q)
    )
  }, [apartments, search])

  function toggle(id: string) {
    setSelected(s => {
      if (s[id]) { const n = { ...s }; delete n[id]; return n }
      return { ...s, [id]: { price: '', description: '', showDesc: false } }
    })
  }

  function setSel(id: string, k: keyof Selection, v: any) {
    setSelected(s => ({ ...s, [id]: { ...s[id], [k]: v } }))
  }

  const selectedCount = Object.keys(selected).length
  const canSubmit = form.client_name && form.check_in && form.check_out && selectedCount > 0

  async function handleGenerate() {
    if (!canSubmit) return
    setSaving(true)

    const { data: proposal, error } = await supabase
      .from('proposals')
      .insert({
        client_name: form.client_name,
        check_in: form.check_in,
        check_out: form.check_out,
        adults: form.adults ? parseInt(form.adults) : null,
        children: form.children ? parseInt(form.children) : null,
      })
      .select()
      .single()

    if (error || !proposal) { setSaving(false); return }

    const rows = Object.entries(selected).map(([aptId, sel], i) => ({
      proposal_id: (proposal as any).id,
      apartment_id: aptId,
      price_per_month: sel.price ? parseFloat(sel.price) : null,
      description: sel.description || null,
      display_order: i,
    }))

    await supabase.from('proposal_apartments').insert(rows)
    router.push(`/admin/propuestas`)
  }

  const inputCls = 'px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 bg-white'

  return (
    <div className="pb-24">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-stone-900">Crear propuesta para un cliente</h1>
        <p className="text-stone-500 text-sm mt-1">Completa los datos del cliente, elige los apartamentos y genera un enlace para compartir.</p>
      </div>

      {/* Datos cliente */}
      <div className="bg-white rounded-xl border border-stone-200 p-6 mb-6">
        <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-4">Datos del cliente</p>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <div>
            <label className="block text-xs text-stone-500 mb-1">Nombre del cliente</label>
            <input
              type="text"
              placeholder="Ej. Rocío Gayo"
              value={form.client_name}
              onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))}
              className={`w-full ${inputCls}`}
            />
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Check-in</label>
            <input type="date" value={form.check_in} onChange={e => setForm(f => ({ ...f, check_in: e.target.value }))} className={`w-full ${inputCls}`} />
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Check-out</label>
            <input type="date" value={form.check_out} onChange={e => setForm(f => ({ ...f, check_out: e.target.value }))} className={`w-full ${inputCls}`} />
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Adultos</label>
            <input type="number" min="1" value={form.adults} onChange={e => setForm(f => ({ ...f, adults: e.target.value }))} placeholder="2" className={`w-full ${inputCls}`} />
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Niños</label>
            <input type="number" min="0" value={form.children} onChange={e => setForm(f => ({ ...f, children: e.target.value }))} placeholder="0" className={`w-full ${inputCls}`} />
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Duración</label>
            <div className={`w-full ${inputCls} text-stone-400`}>
              {nights ? `${nights} noches` : '— Selecciona fechas'}
            </div>
          </div>
        </div>
      </div>

      {/* Selector de apartamentos */}
      <div className="bg-white rounded-xl border border-stone-200 p-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest">Selecciona los apartamentos</p>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Buscar por nombre o barrio..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 pr-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
              />
            </div>
            {selectedCount > 0 && (
              <span className="text-sm text-stone-500">{selectedCount} apartamento{selectedCount > 1 ? 's' : ''} seleccionado{selectedCount > 1 ? 's' : ''}</span>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(apt => {
            const sel = selected[apt.id]
            const isSelected = !!sel
            return (
              <div
                key={apt.id}
                className={`rounded-xl border-2 overflow-hidden transition-all cursor-pointer ${isSelected ? 'border-stone-900' : 'border-stone-200 hover:border-stone-400'}`}
              >
                {/* Photo */}
                <div className="relative h-44 bg-stone-100" onClick={() => toggle(apt.id)}>
                  {apt.firstPhoto
                    ? <img src={apt.firstPhoto} alt={apt.name} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-stone-300 text-xs">Sin foto</div>
                  }
                  {isSelected && (
                    <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-stone-900 flex items-center justify-center">
                      <Check size={13} className="text-white" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="p-4" onClick={() => toggle(apt.id)}>
                  {apt.neighborhood && (
                    <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">{apt.neighborhood}</p>
                  )}
                  <h3 className="font-semibold text-stone-900 text-sm mb-1">{apt.name}</h3>
                  <p className="text-xs text-stone-500 flex flex-wrap gap-2">
                    {apt.capacity && <span>{apt.capacity} huéspedes</span>}
                    {apt.bedrooms != null && <span>{apt.bedrooms} hab.</span>}
                    {apt.bathrooms != null && <span>{apt.bathrooms} baños</span>}
                    {apt.m2 && <span>{apt.m2} m²</span>}
                  </p>
                </div>

                {/* Price + description (solo si seleccionado) */}
                {isSelected && (
                  <div className="px-4 pb-4 border-t border-stone-100 pt-3 space-y-3" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center gap-2">
                      <span className="text-stone-400 text-sm">€</span>
                      <input
                        type="number"
                        placeholder="Precio / mes"
                        value={sel.price}
                        onChange={e => setSel(apt.id, 'price', e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
                      />
                      <span className="text-stone-400 text-xs">/ mes</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSel(apt.id, 'showDesc', !sel.showDesc)}
                      className="flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900 transition"
                    >
                      {sel.showDesc ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      Editar descripción y notas
                    </button>
                    {sel.showDesc && (
                      <textarea
                        placeholder="Descripción personalizada para este apartamento..."
                        value={sel.description}
                        onChange={e => setSel(apt.id, 'description', e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 resize-none"
                      />
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Sticky bottom bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-stone-900 text-white px-6 py-4 flex items-center justify-between z-50">
        <p className="text-sm">
          <span className="font-semibold">{selectedCount} apartamentos</span>
          {' · '}cliente: <span className="font-semibold">{form.client_name || 'sin nombre'}</span>
          {nights && <span> · {nights} noches</span>}
          {!canSubmit && (
            <span className="text-stone-400 ml-2 text-xs">
              Falta: {[
                !form.client_name && 'nombre del cliente',
                !form.check_in && 'check-in',
                !form.check_out && 'check-out',
                selectedCount === 0 && 'al menos 1 apartamento',
              ].filter(Boolean).join(', ')}
            </span>
          )}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => { setSelected({}); setForm({ client_name: '', check_in: '', check_out: '', adults: '', children: '' }) }}
            className="px-4 py-2 rounded-lg border border-stone-700 text-sm hover:bg-stone-800 transition"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={!canSubmit || saving}
            className="px-5 py-2 rounded-lg bg-white text-stone-900 text-sm font-semibold hover:bg-stone-100 transition disabled:opacity-40"
          >
            {saving ? 'Generando...' : 'Generar propuesta'}
          </button>
        </div>
      </div>
    </div>
  )
}
