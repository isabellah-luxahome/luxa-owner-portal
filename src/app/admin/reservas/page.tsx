import { createClient } from '@/lib/supabase-server'
import Link from 'next/link'
import { Plus, ExternalLink, Copy } from 'lucide-react'
import type { Booking, Apartment } from '@/types'

type BookingWithApt = Booking & { apartments: Pick<Apartment, 'name' | 'code'> | null }

export default async function AdminReservasPage() {
  const supabase = await createClient()
  const { data: bookings } = await supabase
    .from('bookings')
    .select('*, apartments(name, code)')
    .order('check_in', { ascending: false }) as { data: BookingWithApt[] | null }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || ''

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-stone-900">Reservas</h1>
        <Link
          href="/admin/reservas/nueva"
          className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
        >
          <Plus size={16} /> Nueva reserva
        </Link>
      </div>

      {!bookings || bookings.length === 0 ? (
        <div className="text-center py-20 text-stone-400">
          <p>No hay reservas. Crea la primera.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map(b => {
            const nights = Math.round(
              (new Date(b.check_out).getTime() - new Date(b.check_in).getTime()) / (1000 * 60 * 60 * 24)
            )
            const guestUrl = `${baseUrl}/reserva/${b.access_token}`
            return (
              <div key={b.id} className="bg-white rounded-xl border border-stone-200 px-5 py-4 flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p className="font-semibold text-stone-900">{b.guest_name}</p>
                    {b.apartments && (
                      <span className="text-xs bg-stone-100 text-stone-600 px-2 py-0.5 rounded font-mono">{b.apartments.code}</span>
                    )}
                  </div>
                  <p className="text-sm text-stone-500">
                    {b.apartments?.name} · {new Date(b.check_in).toLocaleDateString('es-ES')} → {new Date(b.check_out).toLocaleDateString('es-ES')} · {nights} noches
                  </p>
                  {b.total_amount && (
                    <p className="text-sm font-medium text-stone-700 mt-0.5">{b.total_amount.toLocaleString('es-ES')} €</p>
                  )}
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className="text-xs text-stone-400 font-mono truncate max-w-xs">/reserva/{b.access_token}</span>
                    <a href={guestUrl} target="_blank" className="text-xs text-stone-500 hover:text-stone-900 flex items-center gap-1">
                      <ExternalLink size={12} /> Ver
                    </a>
                  </div>
                </div>
                <Link
                  href={`/admin/reservas/${b.id}`}
                  className="shrink-0 text-sm text-stone-400 hover:text-stone-900 transition-colors"
                >
                  Editar →
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
