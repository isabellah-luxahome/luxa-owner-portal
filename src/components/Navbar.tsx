'use client'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { LogOut, Settings } from 'lucide-react'

interface NavbarProps {
  ownerName: string
  isAdmin: boolean
}

export default function Navbar({ ownerName, isAdmin }: NavbarProps) {
  const router = useRouter()
  const supabase = createClient()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <nav className="bg-white border-b border-stone-200">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="bg-stone-900 text-white text-xs font-semibold tracking-widest px-2.5 py-1 rounded-full">
            LUXA HOME
          </span>
          <span className="text-stone-400 text-sm hidden sm:block">Portal Propietarios</span>
        </Link>

        <div className="flex items-center gap-4">
          {isAdmin && (
            <Link
              href="/admin"
              className="flex items-center gap-1.5 text-sm text-stone-600 hover:text-stone-900 transition-colors"
            >
              <Settings size={15} />
              <span className="hidden sm:block">Administración</span>
            </Link>
          )}
          <span className="text-sm text-stone-500 hidden md:block">{ownerName}</span>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 transition-colors"
          >
            <LogOut size={15} />
            <span className="hidden sm:block">Salir</span>
          </button>
        </div>
      </div>
    </nav>
  )
}
