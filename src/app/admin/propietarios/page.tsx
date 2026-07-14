import { createClient } from '@/lib/supabase-server'
import Link from 'next/link'
import { Plus, Building2 } from 'lucide-react'
import type { Owner } from '@/types'

export default async function AdminOwnersPage() {
  const supabase = await createClient()
  const { data: owners } = await supabase
    .from('owners')
    .select('*')
    .eq('is_admin', false)
    .order('name') as { data: Owner[] | null }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-stone-900">Propietarios</h1>
        <Link
          href="/admin/propietarios/nuevo"
          className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
        >
          <Plus size={16} />
          Nuevo propietario
        </Link>
      </div>

      {!owners || owners.length === 0 ? (
        <div className="text-center py-20 text-stone-400">
          <p>No hay propietarios. Invita al primero.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {owners.map(owner => (
            <Link
              key={owner.id}
              href={`/admin/propietarios/${owner.id}`}
              className="flex items-center gap-4 bg-white rounded-xl border border-stone-200 px-5 py-4 hover:border-stone-400 transition-all group"
            >
              <div className="w-9 h-9 rounded-full bg-stone-100 flex items-center justify-center text-sm font-semibold text-stone-600 shrink-0">
                {owner.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-stone-900 truncate">{owner.name}</p>
                <p className="text-sm text-stone-400 truncate">{owner.email}</p>
              </div>
              <span className="text-xs text-stone-400 group-hover:text-stone-600 transition-colors">Gestionar →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
