import { createAnonClient } from '@/lib/supabase-anon'
import { notFound } from 'next/navigation'
import ImageCarousel from '@/components/ImageCarousel'
import { BedDouble, Bath, Users } from 'lucide-react'

const ACCENT = '#B5703A'

function formatDateShort(d: string) {
  return new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}

export default async function PropuestaPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const supabase = createAnonClient()

  const { data: proposal } = await supabase
    .from('proposals')
    .select('*')
    .eq('access_token', token)
    .single()

  if (!proposal) notFound()

  const { data: items } = await supabase
    .from('proposal_apartments')
    .select('*, apartments(*, apartment_photos(url, display_order))')
    .eq('proposal_id', proposal.id)
    .order('display_order')

  const nights = proposal.check_in && proposal.check_out
    ? Math.round((new Date(proposal.check_out).getTime() - new Date(proposal.check_in).getTime()) / 86400000)
    : null

  const travelDates = proposal.check_in && proposal.check_out
    ? `${formatDateShort(proposal.check_in)} - ${formatDateShort(proposal.check_out)}`
    : null

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F7F4F0', fontFamily: 'Georgia, serif' }}>

      {/* HEADER */}
      <header className="pt-12 pb-8 text-center border-b border-stone-200" style={{ backgroundColor: '#F7F4F0' }}>
        <h1 className="text-3xl tracking-[0.3em] font-light text-stone-800" style={{ fontFamily: 'Georgia, serif' }}>
          PROPOSAL
        </h1>
      </header>

      {/* INFO BAR */}
      <div className="max-w-3xl mx-auto px-6 py-6">
        <div className="bg-white border border-stone-200 rounded-sm">
          <div className="grid grid-cols-2 sm:grid-cols-5 divide-x divide-stone-100">
            {[
              { label: 'Prepared for', value: proposal.client_name },
              { label: 'Travel dates', value: travelDates || '—' },
              { label: 'Adults', value: proposal.adults ? `${proposal.adults} Adults` : 'N/A' },
              { label: 'Children', value: proposal.children ? `${proposal.children} Children` : 'N/A' },
              { label: 'Total nights', value: nights ? `${nights} Nights` : '—' },
            ].map(({ label, value }) => (
              <div key={label} className="px-4 py-4">
                <p className="text-xs uppercase tracking-widest text-stone-400 mb-1" style={{ fontFamily: 'system-ui, sans-serif', fontSize: '10px' }}>{label}</p>
                <p className="text-sm font-medium" style={{ color: ACCENT, fontFamily: 'system-ui, sans-serif' }}>{value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RECOMMENDED */}
      <div className="max-w-3xl mx-auto px-6 py-6">
        <div className="flex items-center gap-4 mb-8">
          <div className="flex-1 h-px bg-stone-300" />
          <h2 className="text-sm tracking-[0.3em] text-stone-600 font-light">RECOMMENDED</h2>
          <div className="flex-1 h-px bg-stone-300" />
        </div>

        {/* APARTMENTS */}
        <div className="space-y-10">
          {items?.map((item: any) => {
            const apt = item.apartments
            if (!apt) return null
            const photos = [...(apt.apartment_photos || [])]
              .sort((a: any, b: any) => a.display_order - b.display_order)
              .map((p: any) => p.url)

            return (
              <div key={item.id} className="bg-white border border-stone-200 rounded-sm overflow-hidden shadow-sm">
                {/* Carousel */}
                <ImageCarousel photos={photos} name={apt.name} />

                {/* Content */}
                <div className="p-6">
                  {/* Name + price */}
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <h3 className="text-2xl font-light italic text-stone-900 tracking-wide">{apt.name}</h3>
                      {(apt.neighborhood || apt.address) && (
                        <p className="text-xs text-stone-400 mt-0.5" style={{ fontFamily: 'system-ui, sans-serif' }}>
                          {[apt.neighborhood, apt.address?.split(',')[0]].filter(Boolean).join(', ')}
                        </p>
                      )}
                    </div>
                    {item.price_per_month && (
                      <div className="text-right shrink-0">
                        <p className="text-xs text-stone-400 mb-0.5" style={{ fontFamily: 'system-ui, sans-serif' }}>Your Total Price</p>
                        <p className="text-2xl font-semibold text-stone-900" style={{ fontFamily: 'system-ui, sans-serif' }}>
                          €{item.price_per_month.toLocaleString('es-ES')}
                        </p>
                        <p className="text-xs text-stone-400" style={{ fontFamily: 'system-ui, sans-serif' }}>*IVA no incluido</p>
                      </div>
                    )}
                  </div>

                  {/* Characteristics */}
                  <div className="flex flex-wrap gap-4 text-sm py-3 border-y border-stone-100 mb-4" style={{ fontFamily: 'system-ui, sans-serif', color: ACCENT }}>
                    {apt.capacity && (
                      <span className="flex items-center gap-1.5"><Users size={14} />{apt.capacity} Guests</span>
                    )}
                    {apt.bedrooms != null && (
                      <span className="flex items-center gap-1.5"><BedDouble size={14} />{apt.bedrooms} Bedrooms</span>
                    )}
                    {apt.bathrooms != null && (
                      <span className="flex items-center gap-1.5"><Bath size={14} />{apt.bathrooms} Bathrooms</span>
                    )}
                    {apt.m2 && (
                      <span className="flex items-center gap-1.5">⬛ {apt.m2} m²</span>
                    )}
                  </div>

                  {/* Description */}
                  {(item.description || apt.appliance_instructions) && (
                    <div className="mb-4">
                      <p className="text-xs uppercase tracking-widest text-stone-500 mb-2 font-semibold" style={{ fontFamily: 'system-ui, sans-serif' }}>
                        Property Description
                      </p>
                      <p className="text-sm text-stone-600 leading-relaxed" style={{ fontFamily: 'system-ui, sans-serif' }}>
                        {item.description || ''}
                      </p>
                    </div>
                  )}

                  {/* Additional notes (beds, extra info) */}
                  {apt.beds && (
                    <div>
                      <p className="text-xs uppercase tracking-widest text-stone-500 mb-2 font-semibold" style={{ fontFamily: 'system-ui, sans-serif' }}>
                        Additional Notes
                      </p>
                      <p className="text-sm text-stone-600 leading-relaxed" style={{ fontFamily: 'system-ui, sans-serif' }}>
                        {apt.beds}
                      </p>
                    </div>
                  )}

                  {/* CTA */}
                  <div className="mt-5 pt-4 border-t border-stone-100">
                    <a
                      href={`https://wa.me/34626776390?text=${encodeURIComponent(`Hola, soy ${proposal.client_name}. Estoy interesado/a en ${apt.name}.`)}`}
                      target="_blank"
                      className="text-sm transition hover:underline"
                      style={{ color: ACCENT, fontFamily: 'system-ui, sans-serif' }}
                    >
                      → Me interesa este apartamento
                    </a>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* FOOTER */}
      <footer className="mt-12 py-10 border-t border-stone-200 text-center" style={{ backgroundColor: '#F7F4F0' }}>
        <p className="text-xs tracking-widest text-stone-400 uppercase mb-3" style={{ fontFamily: 'system-ui, sans-serif' }}>Luxa Home · Madrid</p>
        <div className="flex items-center justify-center gap-6 flex-wrap">
          <a href="https://wa.me/34626776390" target="_blank" className="text-xs text-stone-500 hover:text-stone-900 transition" style={{ fontFamily: 'system-ui, sans-serif' }}>
            +34 626 77 63 90
          </a>
          <a href="mailto:reservas@luxahome.com" className="text-xs text-stone-500 hover:text-stone-900 transition" style={{ fontFamily: 'system-ui, sans-serif' }}>
            reservas@luxahome.com
          </a>
        </div>
      </footer>

    </div>
  )
}
