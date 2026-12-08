import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { TrendingUp, TrendingDown, Landmark, CreditCard, CalendarClock, ArrowRight, PiggyBank, AlertTriangle, CheckCircle2, Wallet, BarChart3, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { AreaChart, Area, PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { useStore } from '../store'
import { formatCurrency, formatDateShort, daysUntil, getWeekRange, todayFormatted, monthKeyToLabel, getMonthStartEnd } from '../utils/helpers'
import { api } from '../utils/api'
import { DashboardData, CATEGORIES } from '../types'
import MonthSelector from './MonthSelector'

const COLORS = ['#4f6ef7', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#f97316', '#14b8a6', '#64748b', '#a855f7', '#3b82f6']

export default function Dashboard() {
  const navigate = useNavigate()
  const bills = useStore(s => s.bills)
  const settings = useStore(s => s.settings)
  const transactions = useStore(s => s.transactions)
  const accounts = useStore(s => s.accounts)
  const goals = useStore(s => s.goals)
  const selectedMonth = useStore(s => s.selectedMonth)
  const loading = useStore(s => s.loading)
  const cur = settings.currency
  const [dash, setDash] = useState<DashboardData | null>(null)

  useEffect(() => {
    api.getDashboard(selectedMonth).then(setDash).catch(console.error)
  }, [accounts, transactions, bills, selectedMonth])

  const { start: mStart, end: mEnd } = getMonthStartEnd(selectedMonth)
  const weekRange = getWeekRange()

  const weeklyExpenses = useMemo(() =>
    transactions.filter(t => t.type === 'expense' && t.date >= weekRange.start && t.date <= weekRange.end).reduce((s, t) => s + t.amount, 0),
    [transactions, weekRange.start, weekRange.end])

  // For current month use today's date, for past months use total days in that month
  const now = new Date()
  const [selYear, selMonth] = selectedMonth.split('-').map(Number)
  const isCurrentMonth = selYear === now.getFullYear() && selMonth === now.getMonth() + 1
  const monthDays = isCurrentMonth ? now.getDate() : new Date(selYear, selMonth, 0).getDate()
  const dailyAvg = dash ? (dash.monthlyExpenses / Math.max(monthDays, 1)) : 0

  const upcomingBills = bills.filter(b => !b.paid && !b.noDueDate && daysUntil(b.dueDate) >= 0 && daysUntil(b.dueDate) <= 30)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5)

  const recentTx = transactions
    .filter(t => t.date >= mStart && t.date <= mEnd)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  const categoryData = dash ? CATEGORIES.map((cat, i) => ({
    name: cat, value: dash.categoryBreakdown[cat] || 0, color: COLORS[i % COLORS.length]
  })).filter(d => d.value > 0).sort((a, b) => b.value - a.value).slice(0, 6) : []

  // Build 6-month sparkline
  const sparkData = useMemo(() => {
    const months: { month: string; income: number; expense: number }[] = []
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const { start, end } = getMonthStartEnd(key)
      const inc = transactions.filter(t => t.type === 'income' && t.date >= start && t.date <= end).reduce((s, t) => s + t.amount, 0)
      const exp = transactions.filter(t => t.type === 'expense' && t.date >= start && t.date <= end).reduce((s, t) => s + t.amount, 0)
      months.push({ month: d.toLocaleString('default', { month: 'short' }), income: inc, expense: exp })
    }
    return months
  }, [transactions])

  const incomeVsExpense = dash ? dash.monthlyIncome - dash.monthlyExpenses : 0
  const isAhead = incomeVsExpense >= 0

  if (accounts.length === 0 && !loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-24 px-4 text-center">
        <div className="w-16 h-16 rounded-2xl grad-blue flex items-center justify-center mb-4">
          <TrendingUp size={28} className="text-white" />
        </div>
        <h2 className="text-xl font-bold t-primary">Welcome to FinTracker</h2>
        <p className="text-sm t-secondary mt-2 max-w-xs">Add your first account to start tracking your finances with clarity.</p>
        <button onClick={() => navigate('/accounts')} className="mt-6 btn-primary px-6">Add Account</button>
      </div>
    )
  }

  return (
    <div className="p-5 lg:p-6 space-y-5 pb-24 lg:pb-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs t-muted">{todayFormatted()}</p>
          <h1 className="text-2xl font-bold t-primary mt-0.5">
            {settings.name ? `Hello, ${settings.name.split(' ')[0]} 👋` : 'Dashboard'}
          </h1>
        </div>
        <div className="lg:hidden"><MonthSelector /></div>
      </div>

      {/* Hero balance + 3 stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Hero card */}
        <div className="sm:col-span-2 lg:col-span-1 rounded-2xl p-5 relative overflow-hidden text-white grad-dark">
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full opacity-10 bg-white" />
          <div className="absolute -right-2 bottom-2 w-16 h-16 rounded-full opacity-10 bg-white" />
          <p className="text-xs font-medium opacity-75 uppercase tracking-wider">Balance Amount</p>
          <p className="text-2xl font-bold mt-1">{dash ? formatCurrency(dash.netWorth, cur) : '—'}</p>
          <p className="text-[11px] opacity-60 mt-0.5">Net Worth</p>
          <div className="flex items-center gap-1 mt-3">
            <span className={`flex items-center gap-0.5 text-xs font-semibold px-2 py-0.5 rounded-full ${isAhead ? 'bg-white/20' : 'bg-red-500/30'}`}>
              {isAhead ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
              {isAhead ? '+' : ''}{formatCurrency(incomeVsExpense, cur)}
            </span>
            <span className="text-[10px] opacity-60">this month</span>
          </div>
        </div>

        <StatCard
          label="Total Income" value={dash ? formatCurrency(dash.monthlyIncome, cur) : '—'}
          icon={<TrendingUp size={16} />} iconBg="#dcfce7" iconColor="#16a34a" valueColor="#16a34a"
          sub={monthKeyToLabel(selectedMonth)} onClick={() => navigate('/income-history')} />

        <StatCard
          label="Total Expense" value={dash ? formatCurrency(dash.monthlyExpenses, cur) : '—'}
          icon={<TrendingDown size={16} />} iconBg="#fef0f0" iconColor="#e53935" valueColor="#e53935"
          sub={`Daily avg: ${formatCurrency(dailyAvg, cur)}`} />

        <StatCard
          label="Total Assets" value={dash ? formatCurrency(dash.totalAssets, cur) : '—'}
          icon={<Landmark size={16} />} iconBg="#dcfce7" iconColor="#15803d" valueColor="#15803d"
          sub={`Debt: ${dash ? formatCurrency(dash.totalDebt, cur) : '—'}`} onClick={() => navigate('/assets')} />
      </div>

      {/* Cashflow chart + right stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Cashflow — 2 cols */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold t-primary">Cashflow</h2>
              <p className="text-xs t-muted">Income vs Expenses — last 6 months</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] t-muted">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: '#10b981' }} />Income</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: '#ef4444' }} />Expense</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={sparkData} barGap={4} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="month" fontSize={11} stroke="var(--text-muted)" axisLine={false} tickLine={false} />
              <YAxis fontSize={10} stroke="var(--text-muted)" axisLine={false} tickLine={false} tickFormatter={v => `$${v >= 1000 ? (v/1000).toFixed(0)+'k' : v}`} />
              <Tooltip formatter={(v) => formatCurrency(Number(v), cur)} contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: 12 }} />
              <Bar dataKey="income" fill="#16a34a" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" fill="#e53935" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Quick stats — 1 col */}
        <div className="space-y-3">
          <QuickStat label="Weekly Spending" value={formatCurrency(weeklyExpenses, cur)} icon={<Wallet size={15} />} color="var(--accent)" bg="var(--accent-light)" />
          <QuickStat label="Net Cash Flow" value={dash ? formatCurrency(dash.remainingBudget, cur) : '—'} icon={<PiggyBank size={15} />} color="var(--success)" bg="var(--success-light)" />
          <QuickStat label="Due This Month" value={dash ? formatCurrency(dash.debtSummary.dueThisMonth, cur) : '—'} icon={<CalendarClock size={15} />} color="var(--warning)" bg="var(--warning-light)" />
          <QuickStat label="Total Debt" value={dash ? formatCurrency(dash.debtSummary.totalOutstanding, cur) : '—'} icon={<CreditCard size={15} />} color="var(--danger)" bg="var(--danger-light)" onClick={() => navigate('/loans')} />
        </div>
      </div>

      {/* Transactions + Category Breakdown + Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Recent Transactions — 2 cols */}
        <div className="lg:col-span-2 card !p-0 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid var(--border-card)' }}>
            <div>
              <h2 className="text-sm font-semibold t-primary">Recent Transactions</h2>
              <p className="text-xs t-muted">{monthKeyToLabel(selectedMonth)}</p>
            </div>
            <button onClick={() => navigate('/transactions')} className="text-xs t-accent font-medium flex items-center gap-1 hover:underline">
              View all <ArrowRight size={12} />
            </button>
          </div>
          {recentTx.length === 0 ? (
            <div className="py-12 text-center t-muted text-sm">No transactions this month</div>
          ) : (
            <div>
              {recentTx.map((tx, i) => {
                const account = accounts.find(a => a.id === tx.accountId)
                return (
                  <div key={tx.id} className="flex items-center gap-3 px-5 py-3 hover:bg-[var(--bg-hover)] transition-colors"
                    style={{ borderBottom: i < recentTx.length - 1 ? '1px solid var(--border-card)' : 'none' }}>
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tx.type === 'income' ? 'grad-green' : tx.type === 'refund' ? 'grad-amber' : tx.type === 'transfer' ? 'grad-blue' : 'grad-red'}`}>
                      {tx.type === 'income' ? <TrendingUp size={15} className="text-white" /> : tx.type === 'transfer' ? <ArrowRight size={15} className="text-white" /> : <TrendingDown size={15} className="text-white" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium t-primary truncate">{tx.description || tx.merchant || tx.category}</p>
                      <p className="text-[11px] t-muted">{account?.name || '—'} · {formatDateShort(tx.date)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-sm font-semibold ${tx.type === 'income' ? 'text-[var(--success)]' : tx.type === 'expense' ? 'text-[var(--danger)]' : 't-primary'}`}>
                        {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}{formatCurrency(tx.amount, cur)}
                      </p>
                      <span className={`badge text-[9px] ${tx.type === 'income' ? 'badge-success' : tx.type === 'expense' ? 'badge-danger' : 'badge-warning'}`}>{tx.category}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Right column — Pie chart + upcoming bills */}
        <div className="space-y-4">
          {/* Category breakdown */}
          {categoryData.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold t-primary">Spending by Category</h2>
                <button onClick={() => navigate('/reports')} className="text-[11px] t-accent flex items-center gap-0.5"><BarChart3 size={11} /> Details</button>
              </div>
              <ResponsiveContainer width="100%" height={130}>
                <PieChart>
                  <Pie data={categoryData} dataKey="value" cx="50%" cy="50%" innerRadius={35} outerRadius={58} paddingAngle={3}>
                    {categoryData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(Number(v), cur)} contentStyle={{ borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-card)', fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {categoryData.map((d, i) => {
                  const total = categoryData.reduce((s, c) => s + c.value, 0)
                  const pct = total > 0 ? Math.round(d.value / total * 100) : 0
                  return (
                    <div key={i} className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: d.color }} />
                      <span className="text-xs t-secondary flex-1 truncate">{d.name}</span>
                      <span className="text-xs font-semibold t-muted">{pct}%</span>
                      <span className="text-xs font-semibold t-primary">{formatCurrency(d.value, cur)}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Upcoming bills */}
          {upcomingBills.length > 0 && (
            <div className="card !p-0 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid var(--border-card)' }}>
                <h2 className="text-sm font-semibold t-primary">Upcoming Bills</h2>
                <button onClick={() => navigate('/bills')} className="text-[11px] t-accent flex items-center gap-0.5">View all <ArrowRight size={11} /></button>
              </div>
              {upcomingBills.map((bill, i) => {
                const days = daysUntil(bill.dueDate)
                const urgent = days <= 3
                return (
                  <div key={bill.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[var(--bg-hover)] transition-colors"
                    style={{ borderBottom: i < upcomingBills.length - 1 ? '1px solid var(--border-card)' : 'none' }}>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${urgent ? 'grad-red' : 'grad-amber'}`}>
                      <CalendarClock size={13} className="text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium t-primary truncate">{bill.name}</p>
                      <p className="text-[10px] t-muted">{days === 0 ? 'Due today' : `${days}d left`}</p>
                    </div>
                    <span className="text-xs font-semibold t-primary">{formatCurrency(bill.amount, cur)}</span>
                  </div>
                )
              })}
            </div>
          )}

          {/* Goals progress */}
          {goals.filter(g => !g.completed).slice(0, 2).map(goal => {
            const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
            return (
              <div key={goal.id} className="card">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-7 h-7 rounded-lg grad-teal flex items-center justify-center shrink-0">
                    <PiggyBank size={13} className="text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold t-primary truncate">{goal.name}</p>
                    <p className="text-[10px] t-muted">{formatCurrency(goal.currentAmount, cur)} of {formatCurrency(goal.targetAmount, cur)}</p>
                  </div>
                  <span className="text-xs font-bold" style={{ color: 'var(--teal)' }}>{pct}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-hover)' }}>
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: 'var(--teal)' }} />
                </div>
              </div>
            )
          })}

          {/* Alerts */}
          {dash && dash.overdueCount > 0 && (
            <div className="rounded-2xl p-3 flex items-center gap-2.5" style={{ background: 'var(--danger-light)', border: '1px solid var(--danger)' }}>
              <AlertTriangle size={15} style={{ color: 'var(--danger)' }} className="shrink-0" />
              <p className="text-xs" style={{ color: 'var(--danger)' }}><span className="font-semibold">{dash.overdueCount} overdue bill{dash.overdueCount > 1 ? 's' : ''}</span> need attention</p>
              <button onClick={() => navigate('/bills')} className="ml-auto text-[10px] font-semibold shrink-0" style={{ color: 'var(--danger)' }}>Fix →</button>
            </div>
          )}
          {dash && dash.dueSoonCount > 0 && (
            <div className="rounded-2xl p-3 flex items-center gap-2.5" style={{ background: 'var(--warning-light)', border: '1px solid var(--warning)' }}>
              <CheckCircle2 size={15} style={{ color: 'var(--warning)' }} className="shrink-0" />
              <p className="text-xs" style={{ color: 'var(--warning)' }}><span className="font-semibold">{dash.dueSoonCount} bill{dash.dueSoonCount > 1 ? 's' : ''}</span> due soon</p>
              <button onClick={() => navigate('/bills')} className="ml-auto text-[10px] font-semibold shrink-0" style={{ color: 'var(--warning)' }}>View →</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, icon, iconBg, iconColor, valueColor, sub, onClick }: {
  label: string; value: string; icon: React.ReactNode
  iconBg?: string; iconColor?: string; valueColor?: string; sub?: string; onClick?: () => void
}) {
  return (
    <button onClick={onClick} className={`card text-left w-full transition-all ${onClick ? 'hover:shadow-lg cursor-pointer' : ''}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: iconBg || 'var(--accent-light)' }}>
          <span style={{ color: iconColor || 'var(--accent)' }}>{icon}</span>
        </div>
        {onClick && <ArrowUpRight size={13} className="t-muted" />}
      </div>
      <p className="text-[11px] font-medium t-muted uppercase tracking-wider mb-1">{label}</p>
      <p className="text-xl font-bold truncate" style={{ color: valueColor || 'var(--text-primary)' }}>{value}</p>
      {sub && <p className="text-[10px] t-muted mt-0.5 truncate">{sub}</p>}
    </button>
  )
}

function QuickStat({ label, value, icon, color, bg, onClick }: { label: string; value: string; icon: React.ReactNode; color: string; bg: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`card !p-3.5 flex items-center gap-3 w-full text-left transition-all ${onClick ? 'hover:shadow-md cursor-pointer' : ''}`}>
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: bg }}>
        <span style={{ color }}>{icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-medium t-muted uppercase tracking-wide">{label}</p>
        <p className="text-sm font-bold t-primary truncate">{value}</p>
      </div>
      {onClick && <ArrowRight size={13} className="t-muted shrink-0" />}
    </button>
  )
}
