import { createClient } from '@/lib/supabase-server'
import Link from 'next/link'
import { Building2, Users, FileText, Wrench } from 'lucide-react'

export default async function AdminDashboard() {
  const supabase = await createClient()

  const [
    { count: aptCount },
    { count: ownerCount },
    { count: reportCount },
    { count: maintCount },
  ] = await Promise.all([
    supabase.from('apartments').select('*', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('owners').select('*', { count: 'exact', head: true }).eq('is_admin', false),
    supabase.from('billing_reports').select('*', { count: 'exact', head: true }),
    supabase.from('maintenance_logs').select('*', { count: 'exact', head: true }),
  ])

  const stats = [
    { label: 'Apartamentos activos', value: aptCount ?? 0, icon: Building2, href: '/admin/apartamentos' },
    { label: 'Propietarios', value: ownerCount ?? 0, icon: Users, href: '/admin/propietarios' },
    { label: 'Informes subidos', value: reportCount ?? 0, icon: FileText, href: '/admin/apartamentos' },
    { label: 'Mantenimientos', value: maintCount ?? 0, icon: Wrench, href: '/admin/apartamentos' },
  ]

  return (
    <div>
      <h1 className="text-2xl font-semibold text-stone-900 mb-8">Administración</h1>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link
            key={label}
            href={href}
            className="bg-white rounded-xl border border-stone-200 p-6 hover:border-stone-400 transition-all"
          >
            <Icon size={20} className="text-stone-400 mb-3" />
            <p className="text-3xl font-semibold text-stone-900">{value}</p>
            <p className="text-sm text-stone-500 mt-1">{label}</p>
          </Link>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Link
          href="/admin/apartamentos/nuevo"
          className="bg-stone-900 text-white rounded-xl p-6 hover:bg-stone-800 transition-colors"
        >
          <Building2 size={20} className="mb-3" />
          <p className="font-semibold">Añadir apartamento</p>
          <p className="text-sm text-stone-400 mt-1">Crear un nuevo apartamento en el portal</p>
        </Link>
        <Link
          href="/admin/propietarios/nuevo"
          className="bg-white border border-stone-200 rounded-xl p-6 hover:border-stone-400 transition-all"
        >
          <Users size={20} className="text-stone-400 mb-3" />
          <p className="font-semibold text-stone-900">Añadir propietario</p>
          <p className="text-sm text-stone-500 mt-1">Invitar a un propietario al portal</p>
        </Link>
      </div>
    </div>
  )
}
