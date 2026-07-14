import { createAnonClient } from '@/lib/supabase-anon'
import { notFound } from 'next/navigation'
import GuestGuide from '@/components/GuestGuide'
import { MapPin, Zap } from 'lucide-react'
import type { Apartment, Booking, BookingPayment } from '@/types'
import { PAYMENT_STATUS_LABELS, PAYMENT_STATUS_COLORS } from '@/types'

const ACCENT = '#C4633A'
const ACCENT_LIGHT = '#F5C4A0'

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00')
  const day = d.getDate().toString().padStart(2, '0')
  const month = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][d.getMonth()]
  return `${day} ${month} ${d.getFullYear()}`
}

function formatWeekday(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00')
  return ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'][d.getDay()]
}

function whatsapp(msg: string) {
  return `https://wa.me/34626776390?text=${encodeURIComponent(msg)}`
}

export default async function ReservaPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const supabase = createAnonClient()

  const { data: booking } = await supabase
    .from('bookings')
    .select('*')
    .eq('access_token', token)
    .single() as { data: Booking | null }

  if (!booking) notFound()

  const [{ data: apt }, { data: photos }, { data: payments }] = await Promise.all([
    supabase.from('apartments').select('*, guest_guide').eq('id', booking.apartment_id).single() as unknown as Promise<{ data: Apartment | null }>,
    supabase.from('apartment_photos').select('*').eq('apartment_id', booking.apartment_id).order('display_order'),
    supabase.from('booking_payments').select('*').eq('booking_id', booking.id).order('display_order') as unknown as Promise<{ data: BookingPayment[] | null }>,
  ])

  if (!apt) notFound()

  const checkIn = new Date(booking.check_in + 'T12:00:00')
  const checkOut = new Date(booking.check_out + 'T12:00:00')
  const nights = Math.round((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24))
  const months = (nights / 30).toFixed(1)
  const heroPhoto = (photos as any[])?.[0]?.url

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F0EA' }}>

      {/* HERO */}
      <section className="relative h-[65vh] min-h-[500px] flex items-end overflow-hidden">
        {heroPhoto
          ? <img src={heroPhoto} alt={apt.name} className="absolute inset-0 w-full h-full object-cover" />
          : <div className="absolute inset-0 bg-stone-800" />
        }
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />

        <div className="relative z-10 p-8 md:p-14 w-full max-w-5xl mx-auto">
          <p className="text-white/70 text-xs uppercase tracking-[0.2em] mb-3 flex items-center gap-2">
            <span className="w-6 h-px bg-white/50 inline-block" />
            Confirmación de reserva
          </p>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">
            Bienvenido,{' '}
            <em className="font-light italic" style={{ color: ACCENT_LIGHT }}>{booking.guest_name}</em>
          </h1>
          <p className="text-white/80 text-lg mt-1">
            Tu estancia en {apt.name} está confirmada. Aquí tienes todos los detalles.
          </p>
          {(photos as any[])?.length > 1 && (
            <span className="mt-5 inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm border border-white/30 text-white text-sm px-4 py-2.5 rounded-full">
              🖼 Ver todas las fotos
            </span>
          )}
        </div>
      </section>

      {/* BOOKING CARDS */}
      <section className="max-w-5xl mx-auto px-6 -mt-6 relative z-10">
        <div className="bg-white rounded-2xl shadow-lg grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-stone-100">
          {[
            { label: 'Check-in', value: formatDate(booking.check_in), sub: formatWeekday(booking.check_in) },
            { label: 'Check-out', value: formatDate(booking.check_out), sub: formatWeekday(booking.check_out) },
            { label: 'Duración', value: `${nights} noches`, sub: nights > 30 ? `${months} meses aprox.` : '' },
            {
              label: 'Total de la reserva',
              value: booking.total_amount ? `${booking.total_amount.toLocaleString('es-ES')} €` : '—',
              sub: 'Total de la estancia',
              accent: true,
            },
          ].map(({ label, value, sub, accent }) => (
            <div key={label} className="px-6 py-5">
              <p className="text-xs uppercase tracking-widest text-stone-400 mb-1">{label}</p>
              <p className="text-xl font-semibold" style={accent ? { color: ACCENT } : { color: '#1c1917' }}>{value}</p>
              {sub && <p className="text-xs text-stone-400 mt-0.5">{sub}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* APARTMENT HEADER */}
      <section className="max-w-5xl mx-auto px-6 pt-10 pb-2">
        <p className="text-xs uppercase tracking-widest mb-2" style={{ color: ACCENT }}>El espacio</p>
        <h2 className="text-3xl font-bold text-stone-900">{apt.name}</h2>
        {(apt.neighborhood || apt.address) && (
          <p className="text-stone-500 mt-1 flex items-center gap-1.5">
            <MapPin size={14} />
            {[apt.neighborhood?.toUpperCase(), apt.address?.toUpperCase()].filter(Boolean).join(' · ')}
          </p>
        )}
      </section>

      {/* PHOTO GRID */}
      {(photos as any[])?.length > 0 && (
        <section className="max-w-5xl mx-auto px-6 mt-6">
          <div className="grid grid-cols-3 gap-2 rounded-2xl overflow-hidden" style={{ height: '320px' }}>
            <div className="col-span-2 overflow-hidden">
              <img src={(photos as any[])[0].url} alt="" className="w-full h-full object-cover" />
            </div>
            <div className="grid grid-rows-2 gap-2">
              {(photos as any[]).slice(1, 3).map((p: any) => (
                <div key={p.id} className="overflow-hidden">
                  <img src={p.url} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TODO LO QUE NECESITAS SABER */}
      <section className="max-w-5xl mx-auto px-6 mt-8">
        <p className="text-xs uppercase tracking-widest mb-2 text-stone-400">Información del apartamento</p>
        <h2 className="text-2xl font-bold text-stone-900 mb-5">Todo lo que necesitas saber</h2>
        <div className="bg-white rounded-2xl p-6">
          <div className="flex flex-wrap gap-4 text-sm text-stone-700 pb-5 border-b border-stone-100">
            {apt.capacity && <span><strong>{apt.capacity}</strong> huéspedes</span>}
            {apt.bedrooms != null && <span><strong>{apt.bedrooms}</strong> habitaciones</span>}
            {apt.bathrooms != null && <span><strong>{apt.bathrooms}</strong> baños</span>}
            {apt.m2 && <span><strong>{apt.m2}</strong> m²</span>}
          </div>
          {apt.beds && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4">
              {apt.beds.split('\n').filter(Boolean).map((line, i) => (
                <div key={i} className="flex items-start gap-2 text-sm text-stone-700">
                  <span style={{ color: ACCENT }} className="mt-0.5 shrink-0">✓</span>
                  {line.trim()}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* GUÍA DEL HOGAR */}
      <section className="max-w-5xl mx-auto px-6 mt-8">
        <h2 className="text-2xl font-bold text-stone-900 mb-5">Guía del hogar</h2>
        <GuestGuide apt={apt} />
      </section>

      {/* PAGOS */}
      <section className="max-w-5xl mx-auto px-6 mt-8">
        <p className="text-xs uppercase tracking-widest mb-2 text-stone-400">Pagos</p>
        <h2 className="text-2xl font-bold text-stone-900 mb-5">Modalidades de pago aceptadas</h2>

        <div className="grid md:grid-cols-2 gap-4 mb-8">
          <div className="bg-white rounded-2xl p-6">
            <div className="w-10 h-10 bg-stone-100 rounded-xl flex items-center justify-center mb-4">
              <Zap size={18} className="text-stone-600" />
            </div>
            <h3 className="font-semibold text-stone-900 mb-1">Link de pago</h3>
            <p className="text-sm text-stone-500 mb-4">
              Solicita un link de pago seguro con un solo clic. Te lo enviaremos por email o WhatsApp para completar el pago con tarjeta en segundos.
            </p>
            <a
              href={whatsapp(`Hola, soy ${booking.guest_name}. Me gustaría solicitar un link de pago para mi reserva en ${apt.name}.`)}
              target="_blank"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition hover:opacity-90"
              style={{ backgroundColor: ACCENT }}
            >
              <Zap size={14} /> Solicitar link de pago
            </a>
          </div>

          <div className="bg-white rounded-2xl p-6">
            <div className="w-10 h-10 bg-stone-100 rounded-xl flex items-center justify-center mb-4 text-lg">🏦</div>
            <h3 className="font-semibold text-stone-900 mb-1">Transferencia bancaria</h3>
            <p className="text-sm mb-4" style={{ color: ACCENT }}>
              Puedes realizar el pago directamente a la cuenta de Luxa Home:
            </p>
            <div className="bg-stone-50 rounded-xl p-4 text-xs space-y-1 font-mono text-stone-700">
              <p><span className="text-stone-400">Banco:</span> Santander</p>
              <p><span className="text-stone-400">Titular:</span> LUXAHOME S.L.</p>
              <p><span className="text-stone-400">CIF:</span> B87650362</p>
              <p><span className="text-stone-400">IBAN:</span> ES74 0049 2865 1923 1434 1601</p>
              <p><span className="text-stone-400">SWIFT/BIC:</span> BSCHESMM</p>
              <p><span className="text-stone-400">Dirección:</span> Calle Velázquez 14, 1º derecha, Madrid 28001</p>
            </div>
          </div>
        </div>

        {payments && payments.length > 0 && (
          <>
            <p className="text-xs uppercase tracking-widest mb-2 text-stone-400">Plan de pago</p>
            <h2 className="text-2xl font-bold text-stone-900 mb-4">Tu calendario de pagos mensuales</h2>

            {nights > 60 && (
              <div className="bg-stone-900 text-white rounded-2xl p-5 mb-4 flex items-start gap-4">
                <span className="text-2xl shrink-0">📅</span>
                <div>
                  <p className="font-semibold">Pago mensual — día 1 de cada mes</p>
                  <p className="text-sm text-stone-300 mt-1">
                    Como tu estancia supera los 2 meses, el pago se divide en cuotas mensuales.{' '}
                    <span style={{ color: ACCENT_LIGHT }}>Te recordaremos cada fecha con anticipación.</span>
                  </p>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-100">
                    {['Cuota','Fecha de pago','Monto','Estado'].map(h => (
                      <th key={h} className="text-left px-6 py-4 text-xs uppercase tracking-widest text-stone-400 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p, i) => (
                    <tr key={p.id} className={i < payments.length - 1 ? 'border-b border-stone-50' : ''}>
                      <td className="px-6 py-4 font-semibold text-stone-900">{p.label}</td>
                      <td className="px-6 py-4" style={p.status === 'al_checkin' ? { color: ACCENT } : { color: '#78716c' }}>
                        {p.due_date
                          ? new Date(p.due_date + 'T12:00:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })
                          : '—'}
                      </td>
                      <td className="px-6 py-4 text-stone-900">
                        {p.amount ? `${p.amount.toLocaleString('es-ES')} €` : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full font-medium ${PAYMENT_STATUS_COLORS[p.status] || 'bg-stone-100 text-stone-600'}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          {PAYMENT_STATUS_LABELS[p.status] || p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* BARRIO */}
      {apt.neighborhood && (
        <section className="max-w-5xl mx-auto px-6 mt-8">
          <div className="bg-white rounded-2xl p-6 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="font-semibold text-stone-900">Guía del barrio: {apt.neighborhood}</p>
              <p className="text-sm text-stone-500 mt-0.5">Descubre los mejores restaurantes, cafeterías y rincones de {apt.neighborhood}.</p>
            </div>
            <a
              href={`https://www.google.com/maps/search/${encodeURIComponent(apt.neighborhood + ' Madrid')}`}
              target="_blank"
              className="shrink-0 flex items-center gap-2 border border-stone-200 text-stone-700 px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-stone-50 transition"
            >
              🗺 Ver guía del barrio
            </a>
          </div>
        </section>
      )}

      {/* SERVICIOS */}
      <section className="max-w-5xl mx-auto px-6 mt-8">
        <p className="text-xs uppercase tracking-widest mb-2 text-stone-400">Servicios adicionales</p>
        <h2 className="text-2xl font-bold text-stone-900 mb-1">¿Necesitas algo más durante tu estancia?</h2>
        <p className="text-stone-500 text-sm mb-6">Solicita cualquiera de estos servicios con un clic y te contactaremos a la brevedad.</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { icon: '🧹', title: 'Limpieza', desc: 'Solicita un servicio de limpieza adicional durante tu estancia.', key: 'limpieza' },
            { icon: '🔧', title: 'Mantenimiento', desc: 'Reporta cualquier incidencia o solicita una reparación en el apartamento.', key: 'mantenimiento' },
            { icon: '🍽', title: 'Reservas a restaurantes', desc: 'Te ayudamos a reservar mesa en los mejores restaurantes de la zona.', key: 'restaurante' },
            { icon: '🛍', title: 'Personal shopper', desc: 'Un asistente personal para tus compras durante tu estancia en Madrid.', key: 'shopper' },
            { icon: '🚗', title: 'Chofer privado', desc: 'Solicita un servicio de chofer privado para tus traslados.', key: 'chofer' },
          ].map(({ icon, title, desc, key }) => (
            <div key={key} className="bg-white rounded-2xl p-5">
              <div className="w-10 h-10 bg-stone-100 rounded-xl flex items-center justify-center mb-3 text-xl">{icon}</div>
              <h3 className="font-semibold text-stone-900 mb-1 text-sm">{title}</h3>
              <p className="text-xs text-stone-500 mb-3 leading-relaxed">{desc}</p>
              <a
                href={whatsapp(`Hola, soy ${booking.guest_name}. Me gustaría solicitar: ${title.toLowerCase()} para mi estancia en ${apt.name}.`)}
                target="_blank"
                className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl font-medium text-white hover:opacity-90 transition"
                style={{ backgroundColor: ACCENT }}
              >
                <Zap size={11} /> Solicitar {title.toLowerCase()}
              </a>
            </div>
          ))}

          {/* Wellness Experience */}
          <div className="bg-white rounded-2xl p-5 border-2" style={{ borderColor: ACCENT }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 text-xl" style={{ backgroundColor: '#FDF0E8' }}>🧘</div>
            <h3 className="font-semibold text-stone-900 mb-1 text-sm">Wellness Experience</h3>
            <p className="text-xs text-stone-500 mb-3 leading-relaxed">
              Yoga privado, meditación, masajes en casa, nutrición personalizada y más. Diseñamos tu experiencia de bienestar a medida.
            </p>
            <a
              href={`mailto:reservas@luxahome.com?subject=${encodeURIComponent(`Wellness Experience — ${booking.guest_name} — ${apt.name}`)}&body=${encodeURIComponent(`Hola,\n\nMe llamo ${booking.guest_name} y estoy alojado/a en ${apt.name} del ${booking.check_in} al ${booking.check_out}.\n\nMe gustaría solicitar información sobre el servicio de Wellness Experience.\n\nGracias.`)}`}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl font-medium text-white hover:opacity-90 transition"
              style={{ backgroundColor: ACCENT }}
            >
              ✨ Solicitar wellness
            </a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="max-w-5xl mx-auto px-6 mt-12 mb-8">
        <div className="bg-stone-900 rounded-2xl p-8 text-center">
          <h3 className="text-xl font-semibold text-white mb-2">¿Tienes alguna pregunta?</h3>
          <p className="text-stone-400 text-sm mb-5">Estamos aquí para ayudarte antes, durante y después de tu estancia.</p>
          <div className="flex items-center justify-center gap-6 flex-wrap">
            <a href="https://wa.me/34626776390" target="_blank" className="flex items-center gap-2 text-sm text-stone-300 hover:text-white transition">
              💬 +34 626 77 63 90
            </a>
            <a href="mailto:reservas@luxahome.com" className="flex items-center gap-2 text-sm text-stone-300 hover:text-white transition">
              ✉ reservas@luxahome.com
            </a>
          </div>
        </div>
      </footer>

    </div>
  )
}
