import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import { MapPin, BedDouble, Bath, Maximize2, ChevronRight } from 'lucide-react'
import type { Apartment, Owner } from '@/types'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: owner } = await supabase
    .from('owners')
    .select('*')
    .eq('id', user.id)
    .single() as { data: Owner | null }

  if (!owner) redirect('/login')

  let apartments: Apartment[] = []

  if (owner.is_admin) {
    const { data } = await supabase.from('apartments').select('*').eq('is_active', true).order('name')
    apartments = data || []
  } else {
    const { data } = await supabase
      .from('apartment_owners')
      .select('apartments(*)')
      .eq('owner_id', user.id)
    apartments = (data?.map((r: any) => r.apartments).filter(Boolean) || []) as Apartment[]
  }

  return (
    <div className="min-h-screen">
      <Navbar ownerName={owner.name} isAdmin={owner.is_admin} />

      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-stone-900">
            Bienvenido{owner.is_admin ? '' : `, ${owner.name.split(' ')[0]}`}
          </h1>
          <p className="text-stone-500 mt-1">
            {apartments.length === 1
              ? '1 apartamento bajo gestión'
              : `${apartments.length} apartamentos bajo gestión`}
          </p>
        </div>

        {apartments.length === 0 ? (
          <div className="text-center py-20 text-stone-400">
            <p>No tienes apartamentos asignados. Contacta con Luxa Home.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {apartments.map(apt => (
              <Link
                key={apt.id}
                href={`/apartamento/${apt.id}`}
                className="bg-white rounded-xl border border-stone-200 p-6 hover:border-stone-400 hover:shadow-sm transition-all group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <span className="text-xs font-mono text-stone-400">{apt.code}</span>
                    <h2 className="font-semibold text-stone-900 mt-0.5">{apt.name}</h2>
                  </div>
                  <ChevronRight size={18} className="text-stone-300 group-hover:text-stone-600 transition-colors mt-1" />
                </div>

                {apt.address && (
                  <p className="flex items-center gap-1.5 text-xs text-stone-500 mb-4">
                    <MapPin size={12} />
                    {apt.address}
                  </p>
                )}

                <div className="flex gap-4 text-xs text-stone-500">
                  {apt.bedrooms != null && (
                    <span className="flex items-center gap-1"><BedDouble size={12} />{apt.bedrooms} hab.</span>
                  )}
                  {apt.bathrooms != null && (
                    <span className="flex items-center gap-1"><Bath size={12} />{apt.bathrooms} baños</span>
                  )}
                  {apt.m2 && (
                    <span className="flex items-center gap-1"><Maximize2 size={12} />{apt.m2} m²</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
