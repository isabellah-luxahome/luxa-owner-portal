'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Plus, Trash2, ExternalLink, Copy } from 'lucide-react'
import type { Booking, BookingPayment } from '@/types'

type PaymentRow = BookingPayment & { _new?: boolean }

const STATUS_OPTIONS = [
  { value: 'deposito', label: 'Depósito' },
  { value: 'al_checkin', label: 'Al check-in' },
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'pagado', label: 'Pagado' },
]

export default function EditReservaPage() {
  const { id } = useParams() as { id: string }
  const router = useRouter()
  const supabase = createClient()
  const [booking, setBooking] = useState<Booking | null>(null)
  const [aptName, setAptName] = useState('')
  const [payments, setPayments] = useState<PaymentRow[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    Promise.all([
      supabase.from('bookings').select('*, apartments(name)').eq('id', id).single(),
      supabase.from('booking_payments').select('*').eq('booking_id', id).order('display_order'),
    ]).then(([{ data: b }, { data: ps }]) => {
      if (b) {
        const { apartments, ...rest } = b as any
        setBooking(rest)
        setAptName(apartments?.name || '')
      }
      if (ps) setPayments(ps)
    })
  }, [id])

  function setField(k: string, v: string) {
    setBooking(b => b ? { ...b, [k]: v } : b)
  }

  function setPayment(i: number, k: string, v: string) {
    setPayments(ps => ps.map((p, idx) => idx === i ? { ...p, [k]: v } : p))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!booking) return
    setSaving(true); setError(''); setSuccess(false)

    await supabase.from('bookings').update({
      guest_name: booking.guest_name,
      guest_email: booking.guest_email,
      check_in: booking.check_in,
      check_out: booking.check_out,
      total_amount: booking.total_amount,
      deposit_amount: booking.deposit_amount,
      notes: booking.notes,
    }).eq('id', id)

    // Upsert payments
    for (const [i, p] of payments.entries()) {
      if (p._new) {
        await supabase.from('booking_payments').insert({
          booking_id: id, label: p.label, due_date: p.due_date || null,
          amount: p.amount, status: p.status, display_order: i,
        })
      } else {
        await supabase.from('booking_payments').update({
          label: p.label, due_date: p.due_date || null,
          amount: p.amount, status: p.status, display_order: i,
        }).eq('id', p.id)
      }
    }

    setSaving(false); setSuccess(true)
  }

  async function deletePayment(p: PaymentRow) {
    if (!p._new) await supabase.from('booking_payments').delete().eq('id', p.id)
    setPayments(ps => ps.filter(x => x.id !== p.id))
  }

  async function handleDelete() {
    if (!confirm('¿Eliminar esta reserva?')) return
    await supabase.from('bookings').delete().eq('id', id)
    router.push('/admin/reservas')
  }

  function copyLink() {
    if (!booking) return
    const url = `${window.location.origin}/reserva/${booking.access_token}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!booking) return <div className="text-stone-400 text-sm">Cargando...</div>

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900 text-sm'
  const guestUrl = `/reserva/${booking.access_token}`

  return (
    <div>
      <Link href="/admin/reservas" className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
        <ChevronLeft size={16} /> Reservas
      </Link>

      <div className="flex items-center justify-between mb-8 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">{booking.guest_name}</h1>
          <p className="text-sm text-stone-500 mt-0.5">{aptName}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={copyLink}
            className="flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 transition">
            <Copy size={14} /> {copied ? '¡Copiado!' : 'Copiar link cliente'}
          </button>
          <a href={guestUrl} target="_blank"
            className="flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 transition">
            <ExternalLink size={14} /> Ver página
          </a>
          <button onClick={handleDelete}
            className="text-sm text-red-500 hover:text-red-700 px-3 py-2 rounded-lg hover:bg-red-50 transition">
            Eliminar
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6 max-w-2xl">
        <div className="bg-white rounded-xl border border-stone-200 p-6 space-y-4">
          <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide">Datos de la reserva</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Nombre del cliente *</label>
              <input type="text" value={booking.guest_name} onChange={e => setField('guest_name', e.target.value)} required className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Email</label>
              <input type="email" value={booking.guest_email || ''} onChange={e => setField('guest_email', e.target.value)} className={inputCls} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Check-in</label>
              <input type="date" value={booking.check_in} onChange={e => setField('check_in', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Check-out</label>
              <input type="date" value={booking.check_out} onChange={e => setField('check_out', e.target.value)} className={inputCls} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Total (€)</label>
              <input type="number" step="0.01" value={booking.total_amount || ''} onChange={e => setField('total_amount', e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Depósito (€)</label>
              <input type="number" step="0.01" value={booking.deposit_amount || ''} onChange={e => setField('deposit_amount', e.target.value)} className={inputCls} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Notas internas</label>
            <textarea value={booking.notes || ''} onChange={e => setField('notes', e.target.value)} rows={2} className={inputCls} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-6">
          <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wide mb-4">Plan de pagos</h2>
          <div className="space-y-3">
            {payments.map((p, i) => (
              <div key={p.id} className="grid grid-cols-12 gap-2 items-start">
                <input value={p.label} onChange={e => setPayment(i, 'label', e.target.value)}
                  className={`col-span-2 ${inputCls}`} />
                <input type="date" value={p.due_date || ''} onChange={e => setPayment(i, 'due_date', e.target.value)}
                  className={`col-span-3 ${inputCls}`} />
                <input type="number" step="0.01" value={p.amount || ''} onChange={e => setPayment(i, 'amount', e.target.value)}
                  placeholder="€" className={`col-span-3 ${inputCls}`} />
                <select value={p.status} onChange={e => setPayment(i, 'status', e.target.value)}
                  className={`col-span-3 ${inputCls}`}>
                  {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
                <button type="button" onClick={() => deletePayment(p)}
                  className="col-span-1 flex items-center justify-center text-stone-300 hover:text-red-500 transition pt-2">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
          <button type="button"
            onClick={() => setPayments(ps => [...ps, { id: crypto.randomUUID(), booking_id: id, label: `Mes ${ps.length}`, due_date: null, amount: null, status: 'pendiente', display_order: ps.length, _new: true }])}
            className="mt-3 flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 transition">
            <Plus size={14} /> Añadir cuota
          </button>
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
