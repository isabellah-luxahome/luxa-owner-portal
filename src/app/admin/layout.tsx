import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import type { Owner } from '@/types'
import { Building2, Users, LayoutDashboard, CalendarDays, FileText } from 'lucide-react'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: owner } = await supabase.from('owners').select('*').eq('id', user.id).single() as { data: Owner | null }
  if (!owner?.is_admin) redirect('/dashboard')

  const navItems = [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/apartamentos', label: 'Apartamentos', icon: Building2 },
    { href: '/admin/propietarios', label: 'Propietarios', icon: Users },
    { href: '/admin/reservas', label: 'Reservas', icon: CalendarDays },
    { href: '/admin/propuestas', label: 'Propuestas', icon: FileText },
  ]

  return (
    <div className="min-h-screen">
      <Navbar ownerName={owner.name} isAdmin={true} />
      <div className="border-b border-stone-200 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <nav className="flex gap-1">
            {navItems.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-2 px-4 py-3 text-sm text-stone-500 hover:text-stone-900 transition-colors"
              >
                <Icon size={15} />
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <main className="max-w-6xl mx-auto px-6 py-10">{children}</main>
    </div>
  )
}
