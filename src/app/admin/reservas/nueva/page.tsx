'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Plus, Trash2 } from 'lucide-react'
import type { Apartment } from '@/types'

type PaymentRow = { label: string; due_date: string; amount: string; status: string }

const STATUS_OPTIONS = [
  { value: 'deposito', label: 'Depósito' },
  { value: 'al_checkin', label: 'Al check-in' },
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'pagado', label: 'Pagado' },
]

export default function NuevaReservaPage() {
  const router = useRouter()
  const supabase = createClient()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [apartments, setApartments] = useState<Apartment[]>([])
  const [payments, setPayments] = useState<PaymentRow[]>([
    { label: 'Fianza', due_date: '', amount: '800', status: 'deposito' },
    { label: 'Mes 1', due_date: '', amount: '', status: 'al_checkin' },
  ])
  const [form, setForm] = useState({
    apartment_id: '',
    guest_name: '',
    guest_email: '',
    check_in: '',
    check_out: '',
    total_amount: '',
    deposit_amount: '800',
    notes: '',
  })

  useEffect(() => {
    supabase.from('apartments').select('*').eq('is_active', true).order('name').then(({ data }) => {
      if (data) setApartments(data as Apartment[])
    })
  }, [])

  function setField(k: string, v: string) {
    setForm(f => ({ ...f, [k]: v }))
  }

  function setPayment(i: number, k: string, v: string) {
    setPayments(ps => ps.map((p, idx) => idx === i ? { ...p, [k]: v } : p))
  }

  function addPayment() {
    const n = payments.filter(p => p.label.startsWith('Mes')).length
    setPayments(ps => [...ps, { label: `Mes ${n + 1}`, due_date: '', amount: '', status: 'pendiente' }])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const { data: booking, error: bErr } = await supabase.from('bookings').insert({
      apartment_id: form.apartment_id,
      guest_name: form.guest_name,
      guest_email: form.guest_email || null,
      check_in: form.check_in,
      check_out: form.check_out,
      total_amount: form.total_amount ? parseFloat(form.total_amount) : null,
      deposit_amount: form.deposit_amount ? parseFloat(form.deposit_amount) : null,
      notes: form.notes || null,
    }).select().single()

    if (bErr || !booking) { setError(bErr?.message || 'Error'); setSaving(false); return }

    const pRows = payments
      .filter(p => p.label)
      .map((p, i) => ({
        booking_id: (booking as any).id,
        label: p.label,
        due_date: p.due_date || null,
        amount: p.amount ? parseFloat(p.amount) : null,
        status: p.status,
        display_order: i,
      }))

    if (pRows.length > 0) {
      await supabase.from('booking_payments').insert(pRows)
    }

    router.push('/admin/reservas')
  }

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm'

  return (
    <div>
      <Link href="/admin/reservas" className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
        <ChevronLeft size={16} /> Reservas
      </Link>
      <h1 className="text-2xl font-semibold text-stone-900 mb-8">Nueva reserva</h1>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
        {/* Datos reserva */}
        <div className="bg-white rounded-xl border border-stone-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">Datos de la reserva</h2>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Apartamento *</label>
            <select value={form.apartment_id} onChange={e => setField('apartment_id', e.target.value)} required className={inputCls}>
              <option value="">Selecciona un apartamento...</option>
              {apartments.map(a => (
                <option key={a.id} value={a.id}>{a.name} ({a.code})</option>
              ))}
            </select>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Nombre del cliente *</label>
              <input type="text" value={form.guest_name} onChange={e => setField('guest_name', e.target.value)} required placeholder="Familia García" className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Email del cliente</label>
              <input type="email" value={form.guest_email} onChange={e => setField('guest_email', e.target.value)} className={inputCls} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Check-in *</label>
              <input type="date" value={form.check_in} onChange={e => setField('check_in', e.target.value)} required className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Check-out *</label>
              <input type="date" value={form.check_out} onChange={e => setField('check_out', e.target.value)} required className={inputCls} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Total reserva (€)</label>
              <input type="number" step="0.01" value={form.total_amount} onChange={e => setField('total_amount', e.target.value)} placeholder="5400" className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Depósito / fianza (€)</label>
              <input type="number" step="0.01" value={form.deposit_amount} onChange={e => setField('deposit_amount', e.target.value)} className={inputCls} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Notas internas</label>
            <textarea value={form.notes} onChange={e => setField('notes', e.target.value)} rows={2} className={inputCls} />
          </div>
        </div>

        {/* Plan de pagos */}
        <div className="bg-white rounded-xl border border-stone-200 p-6">
          <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide mb-4">Plan de pagos</h2>
          <div className="space-y-3">
            {payments.map((p, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-start">
                <input
                  value={p.label}
                  onChange={e => setPayment(i, 'label', e.target.value)}
                  placeholder="Etiqueta"
                  className={`col-span-2 ${inputCls}`}
                />
                <input
                  type="date"
                  value={p.due_date}
                  onChange={e => setPayment(i, 'due_date', e.target.value)}
                  className={`col-span-3 ${inputCls}`}
                />
                <input
                  type="number"
                  step="0.01"
                  value={p.amount}
                  onChange={e => setPayment(i, 'amount', e.target.value)}
                  placeholder="€"
                  className={`col-span-3 ${inputCls}`}
                />
                <select
                  value={p.status}
                  onChange={e => setPayment(i, 'status', e.target.value)}
                  className={`col-span-3 ${inputCls}`}
                >
                  {STATUS_OPTIONS.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                <button type="button" onClick={() => setPayments(ps => ps.filter((_, idx) => idx !== i))}
                  className="col-span-1 flex items-center justify-center text-stone-300 hover:text-red-500 transition pt-2">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={addPayment}
            className="mt-3 flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 transition">
            <Plus size={14} /> Añadir cuota
          </button>
        </div>

        {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

        <div className="flex gap-3">
          <button type="submit" disabled={saving}
            className="bg-stone-900 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors disabled:opacity-50">
            {saving ? 'Guardando...' : 'Crear reserva'}
          </button>
          <Link href="/admin/reservas" className="px-6 py-2.5 rounded-lg text-sm font-medium text-stone-600 hover:bg-stone-100 transition-colors">
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  )
}
