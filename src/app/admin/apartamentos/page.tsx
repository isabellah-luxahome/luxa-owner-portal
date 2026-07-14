import { createClient } from '@/lib/supabase-server'
import Link from 'next/link'
import { MapPin, BedDouble, Bath, Plus, Settings } from 'lucide-react'
import type { Apartment } from '@/types'

export default async function AdminApartmentsPage() {
  const supabase = await createClient()
  const { data: apartments } = await supabase
    .from('apartments')
    .select('*')
    .order('name') as { data: Apartment[] | null }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-stone-900">Apartamentos</h1>
        <Link
          href="/admin/apartamentos/nuevo"
          className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
        >
          <Plus size={16} />
          Nuevo apartamento
        </Link>
      </div>

      {!apartments || apartments.length === 0 ? (
        <div className="text-center py-20 text-stone-400">
          <p>No hay apartamentos. Crea el primero.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {apartments.map(apt => (
            <div key={apt.id} className="bg-white rounded-xl border border-stone-200 px-5 py-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-xs font-mono text-stone-400">{apt.code}</span>
                  {!apt.is_active && (
                    <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Inactivo</span>
                  )}
                </div>
                <p className="font-medium text-stone-900 truncate">{apt.name}</p>
                {apt.address && (
                  <p className="text-xs text-stone-400 flex items-center gap-1 mt-0.5">
                    <MapPin size={11} />{apt.address}
                  </p>
                )}
              </div>
              <div className="hidden sm:flex items-center gap-4 text-xs text-stone-400">
                {apt.bedrooms != null && <span className="flex items-center gap-1"><BedDouble size={12} />{apt.bedrooms}</span>}
                {apt.bathrooms != null && <span className="flex items-center gap-1"><Bath size={12} />{apt.bathrooms}</span>}
              </div>
              <Link
                href={`/admin/apartamentos/${apt.id}`}
                className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 transition-colors px-3 py-1.5 rounded-lg hover:bg-stone-100"
              >
                <Settings size={14} />
                Gestionar
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
