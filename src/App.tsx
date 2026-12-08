import { useEffect, lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useStore } from './store'
import Layout from './components/Layout'
import Dashboard from './components/Dashboard'
import AuthPage from './components/AuthPage'
import { useAuth } from './contexts/AuthContext'
import { pullFromFirestore } from './utils/firestore'

// Lazy-load heavy pages
const Accounts = lazy(() => import('./components/Accounts'))
const Transactions = lazy(() => import('./components/Transactions'))
const Bills = lazy(() => import('./components/Bills'))
const Subscriptions = lazy(() => import('./components/Subscriptions'))
const Budgets = lazy(() => import('./components/Budgets'))
const Goals = lazy(() => import('./components/Goals'))
const Reports = lazy(() => import('./components/Reports'))
const Scanner = lazy(() => import('./components/Scanner'))
const Import = lazy(() => import('./components/Import'))
const Reconciliation = lazy(() => import('./components/Reconciliation'))
const Settings = lazy(() => import('./components/Settings'))
const DetailedAssets = lazy(() => import('./components/DetailedAssets'))
const AllMonthsIncome = lazy(() => import('./components/AllMonthsIncome'))
const DetailedLoans = lazy(() => import('./components/DetailedLoans'))

function PageLoader() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
    </div>
  )
}

export default function App() {
  const refresh = useStore(s => s.refresh)
  const transactions = useStore(s => s.transactions)
  const { user, loading } = useAuth()

  useEffect(() => {
    if (user) {
      pullFromFirestore().then(() => refresh()).catch(() => refresh())
    }
  }, [refresh, user])

  // Broadcast existing transaction keys so the browser extension knows which
  // bank transactions are already imported. The app is the source of truth.
  // Only broadcast once logged in and data has loaded, so we never wipe the
  // extension's memory with a transient empty set during startup.
  useEffect(() => {
    if (!user || loading || transactions.length === 0) return
    const broadcast = () => {
      const keys = transactions.map(t => `${t.date}|${t.description}|${t.amount}`)
      window.postMessage({ source: 'fintracker-app', type: 'SYNC_KEYS', keys }, '*')
    }
    broadcast()
    // Re-broadcast when the extension bridge signals it's ready
    const onMsg = (e: MessageEvent) => {
      if (e.source === window && e.data?.source === 'fintracker-extension' && e.data?.type === 'BRIDGE_READY') broadcast()
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [transactions, user, loading])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
        <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
      </div>
    )
  }

  if (!user) return <AuthPage />

  return (
    <Layout>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/bills" element={<Bills />} />
          <Route path="/subscriptions" element={<Subscriptions />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/import" element={<Import />} />
          <Route path="/scan" element={<Scanner />} />
          <Route path="/reconciliation" element={<Reconciliation />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/assets" element={<DetailedAssets />} />
          <Route path="/income-history" element={<AllMonthsIncome />} />
          <Route path="/loans" element={<DetailedLoans />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  )
}
