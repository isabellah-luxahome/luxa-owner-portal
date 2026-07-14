import { createClient } from '@/lib/supabase-server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import { ChevronLeft, FileDown, Calendar } from 'lucide-react'
import type { Apartment, Owner, BillingReport } from '@/types'
import { MONTH_NAMES } from '@/types'

export default async function BillingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: owner } = await supabase.from('owners').select('*').eq('id', user.id).single() as { data: Owner | null }
  if (!owner) redirect('/login')

  const { data: apt } = await supabase.from('apartments').select('*').eq('id', id).single() as { data: Apartment | null }
  if (!apt) notFound()

  const { data: reports } = await supabase
    .from('billing_reports')
    .select('*')
    .eq('apartment_id', id)
    .order('year', { ascending: false })
    .order('month', { ascending: false }) as { data: BillingReport[] | null }

  const byYear = (reports || []).reduce((acc, r) => {
    if (!acc[r.year]) acc[r.year] = []
    acc[r.year].push(r)
    return acc
  }, {} as Record<number, BillingReport[]>)

  const years = Object.keys(byYear).map(Number).sort((a, b) => b - a)

  return (
    <div className="min-h-screen">
      <Navbar ownerName={owner.name} isAdmin={owner.is_admin} />

      <main className="max-w-4xl mx-auto px-6 py-10">
        <Link href={`/apartamento/${id}`} className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
          <ChevronLeft size={16} />
          {apt.name}
        </Link>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-stone-900">Facturación</h1>
            <p className="text-stone-500 text-sm mt-1">{apt.name}</p>
          </div>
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
                href.endsWith('facturacion')
                  ? 'border-stone-900 text-stone-900'
                  : 'border-transparent text-stone-500 hover:text-stone-700'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        {years.length === 0 ? (
          <div className="text-center py-20 text-stone-400">
            <Calendar size={32} className="mx-auto mb-3 opacity-40" />
            <p>No hay informes de facturación disponibles aún.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {years.map(year => (
              <div key={year}>
                <h2 className="text-sm font-semibold text-stone-400 uppercase tracking-wider mb-3">{year}</h2>
                <div className="space-y-2">
                  {byYear[year].map(report => (
                    <a
                      key={report.id}
                      href={report.pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between bg-white rounded-xl border border-stone-200 px-5 py-4 hover:border-stone-400 hover:shadow-sm transition-all group"
                    >
                      <div>
                        <p className="font-medium text-stone-900">
                          {report.title || `Informe ${MONTH_NAMES[report.month - 1]} ${report.year}`}
                        </p>
                        <p className="text-xs text-stone-400 mt-0.5">{MONTH_NAMES[report.month - 1]} {report.year}</p>
                      </div>
                      <div className="flex items-center gap-2 text-stone-400 group-hover:text-stone-700 transition-colors">
                        <FileDown size={18} />
                        <span className="text-xs hidden sm:block">Descargar PDF</span>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
