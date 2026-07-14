import { createClient } from '@/lib/supabase-server'
import Link from 'next/link'
import { Plus, ExternalLink, Copy } from 'lucide-react'

export default async function AdminPropuestasPage() {
  const supabase = await createClient()
  const { data: proposals } = await supabase
    .from('proposals')
    .select('*, proposal_apartments(count)')
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-stone-900">Propuestas</h1>
        <Link
          href="/admin/propuestas/nueva"
          className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors"
        >
          <Plus size={16} /> Nueva propuesta
        </Link>
      </div>

      {!proposals || proposals.length === 0 ? (
        <div className="text-center py-20 text-stone-400">
          <p>No hay propuestas. Crea la primera.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {proposals.map((p: any) => {
            const nights = p.check_in && p.check_out
              ? Math.round((new Date(p.check_out).getTime() - new Date(p.check_in).getTime()) / 86400000)
              : null
            const guestUrl = `/propuesta/${p.access_token}`
            const count = p.proposal_apartments?.[0]?.count ?? 0
            return (
              <div key={p.id} className="bg-white rounded-xl border border-stone-200 px-5 py-4 flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-stone-900">{p.client_name}</p>
                  <p className="text-sm text-stone-500 mt-0.5">
                    {p.check_in && new Date(p.check_in).toLocaleDateString('es-ES')}
                    {p.check_out && ` → ${new Date(p.check_out).toLocaleDateString('es-ES')}`}
                    {nights && ` · ${nights} noches`}
                    {` · ${count} apartamento${count !== 1 ? 's' : ''}`}
                  </p>
                  <p className="text-xs text-stone-400 font-mono mt-1">/propuesta/{p.access_token}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a href={guestUrl} target="_blank"
                    className="flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900 border border-stone-200 px-3 py-1.5 rounded-lg transition">
                    <ExternalLink size={12} /> Ver
                  </a>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
