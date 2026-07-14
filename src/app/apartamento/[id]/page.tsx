import { createClient } from '@/lib/supabase-server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import { MapPin, BedDouble, Bath, Maximize2, Users, Wifi, FileText, Wrench, ChevronLeft } from 'lucide-react'
import type { Apartment, Owner, ApartmentPhoto } from '@/types'

export default async function ApartmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: owner } = await supabase.from('owners').select('*').eq('id', user.id).single() as { data: Owner | null }
  if (!owner) redirect('/login')

  const { data: apt } = await supabase.from('apartments').select('*').eq('id', id).single() as { data: Apartment | null }
  if (!apt) notFound()

  const { data: photos } = await supabase
    .from('apartment_photos')
    .select('*')
    .eq('apartment_id', id)
    .order('display_order') as { data: ApartmentPhoto[] | null }

  return (
    <div className="min-h-screen">
      <Navbar ownerName={owner.name} isAdmin={owner.is_admin} />

      <main className="max-w-4xl mx-auto px-6 py-10">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 mb-6 transition-colors">
          <ChevronLeft size={16} />
          Mis apartamentos
        </Link>

        <div className="flex items-start justify-between mb-8">
          <div>
            <span className="text-xs font-mono text-stone-400">{apt.code}</span>
            <h1 className="text-2xl font-semibold text-stone-900 mt-1">{apt.name}</h1>
            {apt.address && (
              <p className="flex items-center gap-1.5 text-sm text-stone-500 mt-1">
                <MapPin size={14} />{apt.address}
              </p>
            )}
          </div>
        </div>

        {/* Navegación secundaria */}
        <div className="flex gap-2 mb-8 border-b border-stone-200 pb-0">
          {[
            { href: `/apartamento/${id}`, label: 'Apartamento' },
            { href: `/apartamento/${id}/facturacion`, label: 'Facturación', icon: FileText },
            { href: `/apartamento/${id}/mantenimiento`, label: 'Mantenimientos', icon: Wrench },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="px-4 py-2.5 text-sm font-medium border-b-2 border-stone-900 text-stone-900 -mb-px"
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Fotos */}
        {photos && photos.length > 0 && (
          <section className="mb-8">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {photos.map((photo, i) => (
                <div key={photo.id} className={`rounded-xl overflow-hidden ${i === 0 ? 'col-span-2 row-span-2' : ''}`}>
                  <img
                    src={photo.url}
                    alt={photo.caption || apt.name}
                    className="w-full h-full object-cover aspect-video"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Características */}
        <section className="bg-white rounded-xl border border-stone-200 p-6 mb-6">
          <h2 className="font-semibold text-stone-900 mb-4">Características</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {apt.m2 && (
              <div className="flex flex-col items-center bg-stone-50 rounded-lg p-4 text-center">
                <Maximize2 size={20} className="text-stone-400 mb-2" />
                <span className="text-lg font-semibold text-stone-900">{apt.m2}</span>
                <span className="text-xs text-stone-500">Superficie</span>
              </div>
            )}
            {apt.bedrooms != null && (
              <div className="flex flex-col items-center bg-stone-50 rounded-lg p-4 text-center">
                <BedDouble size={20} className="text-stone-400 mb-2" />
                <span className="text-lg font-semibold text-stone-900">{apt.bedrooms}</span>
                <span className="text-xs text-stone-500">Habitaciones</span>
              </div>
            )}
            {apt.bathrooms != null && (
              <div className="flex flex-col items-center bg-stone-50 rounded-lg p-4 text-center">
                <Bath size={20} className="text-stone-400 mb-2" />
                <span className="text-lg font-semibold text-stone-900">{apt.bathrooms}</span>
                <span className="text-xs text-stone-500">Baños</span>
              </div>
            )}
            {apt.capacity != null && (
              <div className="flex flex-col items-center bg-stone-50 rounded-lg p-4 text-center">
                <Users size={20} className="text-stone-400 mb-2" />
                <span className="text-lg font-semibold text-stone-900">{apt.capacity}</span>
                <span className="text-xs text-stone-500">Capacidad</span>
              </div>
            )}
          </div>
          {apt.beds && (
            <p className="text-sm text-stone-600 mt-4 bg-stone-50 rounded-lg px-4 py-3">
              <span className="font-medium">Camas:</span> {apt.beds}
            </p>
          )}
        </section>

        {/* WiFi */}
        {(apt.wifi_user || apt.wifi_password) && (
          <section className="bg-white rounded-xl border border-stone-200 p-6 mb-6">
            <h2 className="font-semibold text-stone-900 mb-4 flex items-center gap-2">
              <Wifi size={18} /> WiFi
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {apt.wifi_user && (
                <div className="bg-stone-50 rounded-lg px-4 py-3">
                  <p className="text-xs text-stone-400 mb-1">Usuario / Red</p>
                  <p className="font-mono font-medium text-stone-900">{apt.wifi_user}</p>
                </div>
              )}
              {apt.wifi_password && (
                <div className="bg-stone-50 rounded-lg px-4 py-3">
                  <p className="text-xs text-stone-400 mb-1">Contraseña</p>
                  <p className="font-mono font-medium text-stone-900">{apt.wifi_password}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Instrucciones electrodomésticos */}
        {apt.appliance_instructions && (
          <section className="bg-white rounded-xl border border-stone-200 p-6">
            <h2 className="font-semibold text-stone-900 mb-4">Instrucciones del apartamento</h2>
            <div className="prose prose-sm prose-stone max-w-none whitespace-pre-wrap text-stone-700 text-sm leading-relaxed">
              {apt.appliance_instructions}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
