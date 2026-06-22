import { NavLink, Outlet } from 'react-router-dom'
import { ThemeToggle } from './ThemeToggle'
import { ClipboardList, History, BarChart2, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/pendencias', label: 'Pendências', icon: ClipboardList },
  { to: '/lancamentos', label: 'Lançamentos', icon: History },
  { to: '/dashboard', label: 'Dashboard', icon: BarChart2 },
  { to: '/cadastros', label: 'Cadastros', icon: Settings },
]

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-cedisa-navy dark:bg-gray-900 text-white shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-title font-bold text-lg tracking-tight">Cedisa</span>
            <span className="text-cedisa-orange font-title text-sm font-semibold">Gerenciamento de Despesas</span>
          </div>
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  )
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>
            ))}
          </nav>
          <ThemeToggle />
        </div>
      </header>

      <nav className="md:hidden bg-white dark:bg-gray-900 border-b dark:border-gray-800 sticky top-0 z-10">
        <div className="flex overflow-x-auto">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex-1 flex flex-col items-center gap-0.5 py-2 text-xs font-medium whitespace-nowrap px-2',
                  isActive ? 'text-cedisa-navy dark:text-cedisa-dda' : 'text-gray-500'
                )
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
