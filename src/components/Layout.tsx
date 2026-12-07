import { ReactNode } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { LayoutDashboard, Wallet, ArrowLeftRight, CalendarClock, ScanLine, Settings, RefreshCw, TrendingUp, PiggyBank, Scale, BarChart3, FileUp, Search, Target, LucideIcon, ChevronRight, LogOut } from 'lucide-react'
import { useStore } from '../store'
import MonthSelector from './MonthSelector'
import QuickAdd from './QuickAdd'
import CommandPalette from './CommandPalette'
import { useAuth } from '../contexts/AuthContext'

interface NavItem { path: string; label: string; Icon: LucideIcon; group: string }

const navItems: NavItem[] = [
  { path: '/', label: 'Dashboard', Icon: LayoutDashboard, group: 'main' },
  { path: '/accounts', label: 'Accounts', Icon: Wallet, group: 'main' },
  { path: '/transactions', label: 'Transactions', Icon: ArrowLeftRight, group: 'main' },
  { path: '/bills', label: 'Bills & Payments', Icon: CalendarClock, group: 'main' },
  { path: '/subscriptions', label: 'Recurring Payments', Icon: RefreshCw, group: 'main' },
  { path: '/budgets', label: 'Budgets', Icon: PiggyBank, group: 'main' },
  { path: '/goals', label: 'Goals', Icon: Target, group: 'main' },
  { path: '/reports', label: 'Reports', Icon: BarChart3, group: 'main' },
  { path: '/scan', label: 'Scan Receipt', Icon: ScanLine, group: 'tools' },
  { path: '/import', label: 'Import Data', Icon: FileUp, group: 'tools' },
  { path: '/reconciliation', label: 'Reconcile', Icon: Scale, group: 'tools' },
  { path: '/settings', label: 'Settings', Icon: Settings, group: 'system' },
]

const mobileItems = ['/', '/accounts', '/transactions', '/bills', '/subscriptions', '/settings']

export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const settings = useStore(s => s.settings)
  const { user, signOut } = useAuth()

  const drillPaths = ['/assets', '/income-history', '/loans', '/reconciliation', '/import']
  const activePath = drillPaths.includes(pathname) ? '/' : pathname

  function openCommandPalette() {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
  }

  const displayName = user?.displayName || settings.name || 'My Account'
  const displayEmail = user?.email || ''
  const initials = displayName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) || 'FT'

  return (
    <div className="flex h-screen w-full" style={{ background: 'var(--bg-primary)' }}>
      {/* Desktop sidebar — dark */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 sidebar-scroll overflow-y-auto"
        style={{ background: 'var(--bg-nav)', boxShadow: 'var(--shadow-nav)' }}>

        {/* Logo */}
        <div className="px-5 py-5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center grad-blue shrink-0">
              <TrendingUp size={18} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-none">FinTracker</p>
              <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-nav)' }}>Personal Finance</p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="px-3 mb-4 shrink-0">
          <button onClick={openCommandPalette}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs transition-colors"
            style={{ background: 'var(--bg-nav-hover)', color: 'var(--text-nav)', border: '1px solid var(--border-nav)' }}>
            <Search size={13} />
            <span className="flex-1 text-left">Search...</span>
            <kbd className="text-[9px] px-1.5 py-0.5 rounded-lg" style={{ background: 'var(--bg-nav-active)', color: 'var(--text-muted)', border: '1px solid var(--border-nav)' }}>⌘K</kbd>
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 space-y-0.5">
          <NavGroup label="Main Menu" items={navItems.filter(n => n.group === 'main')} active={activePath} onNav={navigate} />
          <NavGroup label="Tools" items={navItems.filter(n => n.group === 'tools')} active={activePath} onNav={navigate} />
          <NavGroup label="System" items={navItems.filter(n => n.group === 'system')} active={activePath} onNav={navigate} />
        </nav>

        {/* User profile */}
        <div className="px-3 py-4 shrink-0" style={{ borderTop: '1px solid var(--border-nav)' }}>
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl" style={{ background: 'var(--bg-nav-hover)' }}>
            {user?.photoURL ? (
              <img src={user.photoURL} alt={displayName} className="w-8 h-8 rounded-xl shrink-0 object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0 grad-dark">
                {initials}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">{displayName}</p>
              <p className="text-[10px] truncate" style={{ color: 'var(--text-nav)' }}>{displayEmail}</p>
            </div>
            <button onClick={signOut} title="Sign out" className="p-1 rounded-lg hover:bg-white/10 transition-colors">
              <LogOut size={13} style={{ color: 'var(--text-nav)' }} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header */}
        <header className="hidden lg:flex items-center justify-between px-6 py-3 shrink-0"
          style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-card)' }}>
          <MonthSelector />
          <div className="flex items-center gap-2.5">
            <button onClick={openCommandPalette}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs transition-colors"
              style={{ background: 'var(--bg-hover)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
              <Search size={13} />
              <span>Quick search</span>
              <kbd className="text-[9px] px-1.5 py-0.5 rounded-lg ml-1" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>Ctrl+K</kbd>
            </button>
            <button onClick={() => navigate('/scan')} className="btn-primary text-xs !py-2 !px-4 flex items-center gap-1.5">
              <ScanLine size={13} />Scan Receipt
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 pb-safe z-40"
        style={{ background: 'var(--bg-nav)', borderTop: '1px solid var(--border-nav)' }}>
        <div className="flex">
          {mobileItems.map(path => {
            const item = navItems.find(n => n.path === path)!
            const Icon = item.Icon
            const isActive = activePath === path
            return (
              <button key={path} onClick={() => navigate(path)}
                className="flex-1 flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors"
                style={{ color: isActive ? 'var(--accent)' : 'var(--text-nav)' }}>
                <Icon size={19} />
                {item.label.split(' ')[0]}
              </button>
            )
          })}
        </div>
      </nav>

      {/* Global overlays */}
      <QuickAdd />
      <CommandPalette />
    </div>
  )
}

function NavGroup({ label, items, active, onNav }: { label: string; items: NavItem[]; active: string; onNav: (path: string) => void }) {
  return (
    <div className="pt-4 first:pt-0">
      <p className="text-[9px] font-bold uppercase tracking-widest px-3 mb-1.5" style={{ color: 'var(--text-muted)' }}>{label}</p>
      {items.map(({ path, label, Icon }) => (
        <button key={path} onClick={() => onNav(path)}
          className={`nav-item ${active === path ? 'active' : ''}`}>
          <Icon size={16} />
          <span className="flex-1 text-left">{label}</span>
          {active === path && <div className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--accent)' }} />}
        </button>
      ))}
    </div>
  )
}
