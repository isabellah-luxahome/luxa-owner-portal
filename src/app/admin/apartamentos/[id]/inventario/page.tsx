'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Plus, Trash2, Check, AlertTriangle, X, Camera, Loader2, History, Save } from 'lucide-react'

type Status = 'ok' | 'falta' | 'deteriorado'
type Item = {
  id: string; name: string; qty: number; status: Status
  falta_qty: number | null; notes: string | null; photo_url: string | null; display_order: number
}
type Zone = { id: string; name: string; display_order: number; items: Item[] }
type Revision = { id: string; revised_by: string; revised_at: string; summary: string | null; changes: any }

const STATUS_OPTS: { value: Status; label: string; color: string; icon: React.ReactNode }[] = [
  { value: 'ok', label: 'OK', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: <Check size={13} /> },
  { value: 'falta', label: 'Falta', color: 'bg-amber-50 text-amber-700 border-amber-200', icon: <AlertTriangle size={13} /> },
  { value: 'deteriorado', label: 'Deteriorado', color: 'bg-red-50 text-red-700 border-red-200', icon: <X size={13} /> },
]

export default function InventarioPage() {
  const params = useParams()
  const id = params.id as string
  const supabase = createClient()

  const [aptName, setAptName] = useState('')
  const [zones, setZones] = useState<Zone[]>([])
  const [revisions, setRevisions] = useState<Revision[]>([])
  const [loading, setLoading] = useState(true)
  const [showHistory, setShowHistory] = useState(false)

  // Revision form
  const [revisor, setRevisor] = useState('')
  const [revDate, setRevDate] = useState(new Date().toISOString().split('T')[0])
  const [savingRev, setSavingRev] = useState(false)
  const [revSaved, setRevSaved] = useState(false)

  // Inline state trackers
  const [newZoneName, setNewZoneName] = useState('')
  const [addingZone, setAddingZone] = useState(false)
  const [newItems, setNewItems] = useState<Record<string, string>>({})
  const [uploadingItem, setUploadingItem] = useState<string | null>(null)
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({})

  // Track changes for audit log
  const changesRef = useRef<{ type: string; item: string; from?: string; to?: string }[]>([])

  useEffect(() => { load() }, [id])

  async function load() {
    setLoading(true)
    const { data: apt } = await supabase.from('apartments').select('name').eq('id', id).single()
    if (apt) setAptName(apt.name)

    const [{ data: zs }, { data: revs }] = await Promise.all([
      supabase.from('inventory_zones').select('*, inventory_items(*)').eq('apartment_id', id).order('display_order'),
      supabase.from('inventory_revisions').select('*').eq('apartment_id', id).order('revised_at', { ascending: false }).limit(20),
    ])

    if (zs) {
      setZones(zs.map((z: any) => ({
        ...z,
        items: [...(z.inventory_items || [])].sort((a: any, b: any) => a.display_order - b.display_order)
      })))
    }
    if (revs) setRevisions(revs)
    setLoading(false)
  }

  function updateItemLocal(itemId: string, patch: Partial<Item>) {
    setZones(zs => zs.map(z => ({
      ...z, items: z.items.map(it => it.id === itemId ? { ...it, ...patch } : it)
    })))
  }

  async function updateStatus(itemId: string, status: Status) {
    const prev = zones.flatMap(z => z.items).find(it => it.id === itemId)
    if (prev && prev.status !== status) {
      changesRef.current.push({ type: 'status', item: prev.name, from: prev.status, to: status })
    }
    await supabase.from('inventory_items').update({ status, updated_at: new Date().toISOString() }).eq('id', itemId)
    updateItemLocal(itemId, { status })
  }

  async function updateFaltaQty(itemId: string, falta_qty: number | null) {
    await supabase.from('inventory_items').update({ falta_qty }).eq('id', itemId)
    updateItemLocal(itemId, { falta_qty })
  }

  async function updateNotes(itemId: string, notes: string) {
    await supabase.from('inventory_items').update({ notes: notes || null }).eq('id', itemId)
    updateItemLocal(itemId, { notes: notes || null })
  }

  async function uploadPhoto(itemId: string, file: File) {
    setUploadingItem(itemId)
    const ext = file.name.split('.').pop()
    const path = `${id}/${itemId}.${ext}`
    const { error: upErr } = await supabase.storage.from('inventory-photos').upload(path, file, { upsert: true })
    if (!upErr) {
      const { data: urlData } = supabase.storage.from('inventory-photos').getPublicUrl(path)
      await supabase.from('inventory_items').update({ photo_url: urlData.publicUrl }).eq('id', itemId)
      updateItemLocal(itemId, { photo_url: urlData.publicUrl + `?t=${Date.now()}` })
      const item = zones.flatMap(z => z.items).find(it => it.id === itemId)
      if (item) changesRef.current.push({ type: 'photo', item: item.name, to: 'foto añadida' })
    }
    setUploadingItem(null)
  }

  async function removePhoto(itemId: string, photo_url: string) {
    const match = photo_url.match(/inventory-photos\/(.+?)(\?|$)/)
    if (match) await supabase.storage.from('inventory-photos').remove([match[1]])
    await supabase.from('inventory_items').update({ photo_url: null }).eq('id', itemId)
    updateItemLocal(itemId, { photo_url: null })
  }

  async function saveRevision() {
    if (!revisor.trim()) return
    setSavingRev(true)
    const faltaItems = zones.flatMap(z => z.items).filter(it => it.status === 'falta')
    const detItems = zones.flatMap(z => z.items).filter(it => it.status === 'deteriorado')
    const summaryParts = []
    if (faltaItems.length) summaryParts.push(`${faltaItems.length} ítems faltan`)
    if (detItems.length) summaryParts.push(`${detItems.length} deteriorados`)
    if (!summaryParts.length) summaryParts.push('Todo en buen estado')

    const { data: rev } = await supabase.from('inventory_revisions').insert({
      apartment_id: id,
      revised_by: revisor.trim(),
      revised_at: revDate + 'T12:00:00',
      summary: summaryParts.join(' · '),
      changes: changesRef.current.length ? changesRef.current : null,
    }).select().single()

    if (rev) {
      setRevisions(rs => [rev, ...rs])
      changesRef.current = []
      setRevSaved(true)
      setTimeout(() => setRevSaved(false), 3000)
    }
    setSavingRev(false)
  }

  async function addZone() {
    if (!newZoneName.trim()) return
    const { data } = await supabase.from('inventory_zones')
      .insert({ apartment_id: id, name: newZoneName.trim(), display_order: zones.length })
      .select().single()
    if (data) {
      setZones(zs => [...zs, { ...data, items: [] }])
      setNewZoneName('')
      setAddingZone(false)
    }
  }

  async function deleteZone(zoneId: string) {
    if (!confirm('¿Eliminar esta zona y todos sus ítems?')) return
    await supabase.from('inventory_zones').delete().eq('id', zoneId)
    setZones(zs => zs.filter(z => z.id !== zoneId))
  }

  async function addItem(zoneId: string) {
    const name = (newItems[zoneId] || '').trim()
    if (!name) return
    const zone = zones.find(z => z.id === zoneId)!
    const { data } = await supabase.from('inventory_items')
      .insert({ zone_id: zoneId, name, qty: 1, status: 'ok', display_order: zone.items.length })
      .select().single()
    if (data) {
      setZones(zs => zs.map(z => z.id === zoneId ? { ...z, items: [...z.items, data] } : z))
      setNewItems(n => ({ ...n, [zoneId]: '' }))
    }
  }

  async function deleteItem(itemId: string, zoneId: string) {
    await supabase.from('inventory_items').delete().eq('id', itemId)
    setZones(zs => zs.map(z => z.id === zoneId ? { ...z, items: z.items.filter(it => it.id !== itemId) } : z))
  }

  const totalItems = zones.reduce((a, z) => a + z.items.length, 0)
  const okCount = zones.reduce((a, z) => a + z.items.filter(it => it.status === 'ok').length, 0)
  const faltaCount = zones.reduce((a, z) => a + z.items.filter(it => it.status === 'falta').length, 0)
  const detCount = zones.reduce((a, z) => a + z.items.filter(it => it.status === 'deteriorado').length, 0)

  if (loading) return <div className="text-stone-400 text-sm">Cargando...</div>

  return (
    <div>
      <Link href={`/admin/apartamentos/${id}`} className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
        <ChevronLeft size={16} />{aptName}
      </Link>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-stone-900">Inventario</h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-600">{totalItems} ítems</span>
            {faltaCount > 0 && <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">{faltaCount} faltan</span>}
            {detCount > 0 && <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">{detCount} deteriorados</span>}
            {okCount === totalItems && totalItems > 0 && <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Todo OK</span>}
          </div>
          <button
            onClick={() => setShowHistory(h => !h)}
            className="flex items-center gap-1.5 text-sm border border-stone-200 px-3 py-1.5 rounded-lg hover:bg-stone-50 transition"
          >
            <History size={14} />{revisions.length > 0 ? `${revisions.length} revisiones` : 'Historial'}
          </button>
        </div>
      </div>

      {/* HISTORIAL */}
      {showHistory && (
        <div className="bg-white rounded-xl border border-stone-200 p-5 mb-6">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-4">Historial de revisiones</p>
          {revisions.length === 0 ? (
            <p className="text-sm text-stone-400">Sin revisiones registradas todavía.</p>
          ) : (
            <div className="space-y-3">
              {revisions.map(rev => (
                <div key={rev.id} className="flex items-start gap-4 pb-3 border-b border-stone-100 last:border-0 last:pb-0">
                  <div className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center text-xs font-semibold text-stone-600 shrink-0">
                    {rev.revised_by.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-stone-900">{rev.revised_by}</span>
                      <span className="text-xs text-stone-400">
                        {new Date(rev.revised_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })}
                      </span>
                    </div>
                    {rev.summary && <p className="text-xs text-stone-500 mt-0.5">{rev.summary}</p>}
                    {rev.changes && rev.changes.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {rev.changes.map((c: any, i: number) => (
                          <p key={i} className="text-xs text-stone-400">
                            <span className="font-medium text-stone-600">{c.item}</span>
                            {c.from && c.to && <span> · {c.from} → {c.to}</span>}
                            {!c.from && c.to && <span> · {c.to}</span>}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* GUARDAR REVISIÓN */}
      <div className="bg-white rounded-xl border border-stone-200 p-5 mb-6">
        <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-4">Registrar revisión</p>
        <div className="flex items-end gap-3 flex-wrap">
          <div>
            <label className="block text-xs text-stone-500 mb-1">Revisado por</label>
            <input
              type="text"
              placeholder="Nombre del revisor"
              value={revisor}
              onChange={e => setRevisor(e.target.value)}
              className="px-3 py-2 border border-stone-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stone-900 w-52"
            />
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Fecha</label>
            <input
              type="date"
              value={revDate}
              onChange={e => setRevDate(e.target.value)}
              className="px-3 py-2 border border-stone-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stone-900"
            />
          </div>
          <button
            onClick={saveRevision}
            disabled={!revisor.trim() || savingRev}
            className="flex items-center gap-2 px-4 py-2 bg-stone-900 text-white text-sm rounded-lg hover:bg-stone-800 transition disabled:opacity-40"
          >
            <Save size={14} />{savingRev ? 'Guardando...' : 'Guardar revisión'}
          </button>
          {revSaved && <span className="text-xs text-emerald-600 font-medium">✓ Revisión guardada</span>}
        </div>
      </div>

      {/* ZONAS */}
      <div className="space-y-4">
        {zones.map(zone => (
          <div key={zone.id} className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-stone-50 border-b border-stone-200">
              <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">{zone.name}</h2>
              <button onClick={() => deleteZone(zone.id)} className="text-stone-300 hover:text-red-500 transition-colors">
                <Trash2 size={14} />
              </button>
            </div>

            <div className="divide-y divide-stone-100">
              {zone.items.map(item => {
                const isUploading = uploadingItem === item.id
                return (
                  <div key={item.id} className="px-5 py-3">
                    <div className="flex items-start gap-3">
                      {/* Photo */}
                      <div className="relative shrink-0 mt-0.5">
                        {item.photo_url ? (
                          <div className="relative group">
                            <img
                              src={item.photo_url}
                              alt={item.name}
                              className="w-14 h-14 object-cover rounded-lg border border-stone-200 cursor-pointer"
                              onClick={() => window.open(item.photo_url!, '_blank')}
                            />
                            <button
                              onClick={() => removePhoto(item.id, item.photo_url!)}
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full items-center justify-center hidden group-hover:flex"
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => fileRefs.current[item.id]?.click()}
                            disabled={isUploading}
                            className="w-14 h-14 rounded-lg border-2 border-dashed border-stone-200 hover:border-stone-400 flex items-center justify-center text-stone-300 hover:text-stone-500 transition-colors"
                          >
                            {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
                          </button>
                        )}
                        <input
                          ref={el => { fileRefs.current[item.id] = el }}
                          type="file" accept="image/*" capture="environment" className="hidden"
                          onChange={e => e.target.files?.[0] && uploadPhoto(item.id, e.target.files[0])}
                        />
                      </div>

                      {/* Name + controls */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap">
                          <div className="flex-1 min-w-0">
                            <span className="text-sm text-stone-800">{item.name}</span>
                            {item.qty > 1 && <span className="ml-1.5 text-xs text-stone-400">×{item.qty}</span>}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {STATUS_OPTS.map(o => (
                              <button
                                key={o.value}
                                onClick={() => updateStatus(item.id, o.value)}
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-medium transition-all ${
                                  item.status === o.value ? o.color : 'bg-white text-stone-400 border-stone-200 hover:border-stone-300'
                                }`}
                              >
                                {o.icon}{o.label}
                              </button>
                            ))}
                          </div>
                          <button onClick={() => deleteItem(item.id, zone.id)} className="text-stone-300 hover:text-red-500 transition-colors">
                            <Trash2 size={13} />
                          </button>
                        </div>

                        {item.status !== 'ok' && (
                          <div className="mt-2 flex items-center gap-3">
                            {item.status === 'falta' && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs text-stone-400">Faltan</span>
                                <input
                                  type="number" min="1"
                                  value={item.falta_qty ?? ''}
                                  onChange={e => updateFaltaQty(item.id, e.target.value ? parseInt(e.target.value) : null)}
                                  placeholder="?"
                                  className="w-14 px-2 py-0.5 text-xs border border-stone-200 rounded focus:outline-none focus:ring-1 focus:ring-stone-400"
                                />
                              </div>
                            )}
                            <input
                              type="text"
                              value={item.notes ?? ''}
                              onChange={e => updateNotes(item.id, e.target.value)}
                              placeholder="Notas..."
                              className="flex-1 px-2 py-0.5 text-xs border border-stone-200 rounded focus:outline-none focus:ring-1 focus:ring-stone-400"
                            />
                          </div>
                        )}

                        {item.photo_url && (
                          <button
                            onClick={() => fileRefs.current[item.id]?.click()}
                            className="mt-1 text-xs text-stone-400 hover:text-stone-600 transition"
                          >
                            Cambiar foto
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="px-5 py-3 border-t border-stone-100 flex items-center gap-2">
              <input
                type="text"
                placeholder="Añadir ítem..."
                value={newItems[zone.id] || ''}
                onChange={e => setNewItems(n => ({ ...n, [zone.id]: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && addItem(zone.id)}
                className="flex-1 text-sm px-3 py-1.5 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900"
              />
              <button onClick={() => addItem(zone.id)} className="text-xs px-3 py-1.5 bg-stone-900 text-white rounded-lg hover:bg-stone-800 transition">
                Añadir
              </button>
            </div>
          </div>
        ))}

        {addingZone ? (
          <div className="bg-white rounded-xl border border-stone-200 px-5 py-4 flex items-center gap-3">
            <input
              type="text"
              placeholder="Nombre de la zona (ej: Salón)"
              value={newZoneName}
              onChange={e => setNewZoneName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addZone()}
              autoFocus
              className="flex-1 text-sm px-3 py-1.5 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900"
            />
            <button onClick={addZone} className="text-xs px-3 py-1.5 bg-stone-900 text-white rounded-lg hover:bg-stone-800 transition">Crear</button>
            <button onClick={() => { setAddingZone(false); setNewZoneName('') }} className="text-xs px-3 py-1.5 border border-stone-200 rounded-lg hover:bg-stone-50 transition">Cancelar</button>
          </div>
        ) : (
          <button
            onClick={() => setAddingZone(true)}
            className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-stone-200 rounded-xl text-sm text-stone-400 hover:text-stone-600 hover:border-stone-300 transition"
          >
            <Plus size={15} />Nueva zona
          </button>
        )}
      </div>
    </div>
  )
}
