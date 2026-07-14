'use client'
import { useState } from 'react'
import { ChevronDown, MapPin, Wifi, Zap, Tv, Flame, Truck, Wind, Trash2, User, Thermometer, WashingMachine } from 'lucide-react'
import type { Apartment } from '@/types'

const ACCENT = '#C4633A'

function AccordionItem({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-stone-100 last:border-0">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-stone-50 transition"
      >
        <span className="flex items-center gap-3 text-sm font-medium text-stone-800">
          <span style={{ color: ACCENT }}>{icon}</span>
          {label}
        </span>
        <ChevronDown size={16} className={`text-stone-400 transition-transform shrink-0 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-5 pb-5 text-sm text-stone-600 leading-relaxed whitespace-pre-wrap">
          {children}
        </div>
      )}
    </div>
  )
}

type GuideData = {
  transporte?: string
  calefaccion?: string
  ac?: string
  tv?: string
  vitroceramica?: string
  horno?: string
  lavavajillas?: string
  lavadora?: string
  secadora?: string
  basura?: string
  portero?: string
  suministros?: string
  extra?: string
}

export default function GuestGuide({ apt }: { apt: Apartment & { guest_guide?: GuideData } }) {
  const g: GuideData = (apt as any).guest_guide || {}

  const sections = [
    g.transporte && { icon: <MapPin size={16} />, label: 'Cómo llegar', content: g.transporte },
    (apt.wifi_user || apt.wifi_password) && {
      icon: <Wifi size={16} />,
      label: 'WiFi',
      content: (
        <div className="flex flex-col gap-3 mt-1">
          {apt.wifi_user && (
            <div className="bg-stone-50 rounded-xl px-4 py-3">
              <p className="text-xs text-stone-400 mb-1">Red / Usuario</p>
              <p className="font-mono font-semibold text-stone-900">{apt.wifi_user}</p>
            </div>
          )}
          {apt.wifi_password && (
            <div className="bg-stone-50 rounded-xl px-4 py-3">
              <p className="text-xs text-stone-400 mb-1">Contraseña</p>
              <p className="font-mono font-semibold text-stone-900">{apt.wifi_password}</p>
            </div>
          )}
        </div>
      ),
    },
    g.suministros && { icon: <Zap size={16} />, label: 'Suministros', content: g.suministros },
    g.calefaccion && { icon: <Thermometer size={16} />, label: 'Calefacción', content: g.calefaccion },
    g.ac && { icon: <Wind size={16} />, label: 'Aire acondicionado', content: g.ac },
    g.tv && { icon: <Tv size={16} />, label: 'Cómo usar el televisor', content: g.tv },
    g.vitroceramica && { icon: <Flame size={16} />, label: 'Cómo usar la vitrocerámica', content: g.vitroceramica },
    g.horno && { icon: <Flame size={16} />, label: 'Cómo usar el horno', content: g.horno },
    g.lavavajillas && { icon: <Truck size={16} />, label: 'Cómo usar el lavavajillas', content: g.lavavajillas },
    g.lavadora && { icon: <WashingMachine size={16} />, label: 'Cómo usar la lavadora', content: g.lavadora },
    g.secadora && g.secadora !== 'no tiene' && { icon: <Wind size={16} />, label: 'Secadora', content: g.secadora },
    g.basura && { icon: <Trash2 size={16} />, label: 'Basura y reciclaje', content: g.basura },
    g.portero && { icon: <User size={16} />, label: 'Portero', content: g.portero },
    g.extra && { icon: <Zap size={16} />, label: 'Notas adicionales', content: g.extra },
    // Fallback: instrucciones antiguas si no hay guest_guide
    !Object.values(g).some(Boolean) && apt.appliance_instructions && {
      icon: <Zap size={16} />,
      label: 'Instrucciones del apartamento',
      content: apt.appliance_instructions,
    },
  ].filter(Boolean) as Array<{ icon: React.ReactNode; label: string; content: React.ReactNode }>

  if (sections.length === 0) return null

  return (
    <div className="bg-white rounded-2xl overflow-hidden">
      {sections.map(({ icon, label, content }) => (
        <AccordionItem key={label} icon={icon} label={label}>
          {content}
        </AccordionItem>
      ))}
    </div>
  )
}
