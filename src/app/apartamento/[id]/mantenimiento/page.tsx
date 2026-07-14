import { createClient } from '@/lib/supabase-server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import { ChevronLeft, Wrench } from 'lucide-react'
import type { Apartment, Owner, MaintenanceLog } from '@/types'
import { STATUS_LABELS, STATUS_COLORS } from '@/types'

export default async function MaintenancePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: owner } = await supabase.from('owners').select('*').eq('id', user.id).single() as { data: Owner | null }
  if (!owner) redirect('/login')

  const { data: apt } = await supabase.from('apartments').select('*').eq('id', id).single() as { data: Apartment | null }
  if (!apt) notFound()

  const { data: logs } = await supabase
    .from('maintenance_logs')
    .select('*')
    .eq('apartment_id', id)
    .order('date', { ascending: false }) as { data: MaintenanceLog[] | null }

  return (
    <div className="min-h-screen">
      <Navbar ownerName={owner.name} isAdmin={owner.is_admin} />

      <main className="max-w-4xl mx-auto px-6 py-10">
        <Link href={`/apartamento/${id}`} className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
          <ChevronLeft size={16} />
          {apt.name}
        </Link>

        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-stone-900">Mantenimientos</h1>
          <p className="text-stone-500 text-sm mt-1">{apt.name}</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 border-b border-stone-200">
          {[
            { href: `/apartamento/${id}`, label: 'Apartamento' },
            { href: `/apartamento/${id}/facturacion`, label: 'Facturación' },
            { href: `/apartamento/${id}/mantenimiento`, label: 'Mantenimientos' },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                href.endsWith('mantenimiento')
                  ? 'border-stone-900 text-stone-900'
                  : 'border-transparent text-stone-500 hover:text-stone-700'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        {!logs || logs.length === 0 ? (
          <div className="text-center py-20 text-stone-400">
            <Wrench size={32} className="mx-auto mb-3 opacity-40" />
            <p>No hay mantenimientos registrados.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map(log => (
              <div key={log.id} className="bg-white rounded-xl border border-stone-200 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-medium text-stone-900">{log.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[log.status]}`}>
                        {STATUS_LABELS[log.status]}
                      </span>
                    </div>
                    {log.description && (
                      <p className="text-sm text-stone-600 mt-1">{log.description}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm text-stone-500">
                      {new Date(log.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                    {log.cost != null && (
                      <p className="text-sm font-medium text-stone-900 mt-0.5">{log.cost.toFixed(2)} €</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
