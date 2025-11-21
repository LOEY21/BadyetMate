import { useState, useEffect } from 'react'
import { Card, CardContent } from './ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'
import { Calendar as CalendarIcon } from 'lucide-react'
import InteractiveCalendar from './InteractiveCalendar'
import DailyTransactionsView from './DailyTransactionsView'
import { formatCurrency } from '../utils/currency'
import apiClient from '../utils/api'
import { useTransactions } from '../context/TransactionsContext'

type TimelineItem = {
  id: string
  kind: 'budget' | 'goal' | 'transaction' | 'saving' | 'debt' | 'debt-payment'
  date: string
  title: string
  subtitle?: string
  amount?: number
  amountType?: 'income' | 'expense'
  raw?: any
  children?: {
    id: string
    date: string
    title: string
    amount?: number
    amountType?: 'income' | 'expense'
    raw?: any
  }[]
}

export function Transactions({ initialFilter }: { initialFilter?: 'all' | 'budget' | 'goal' | 'debt' } = {}) {
  const [items, setItems] = useState<TimelineItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedItem, setSelectedItem] = useState<TimelineItem | null>(null)
  const [activeFilter, setActiveFilter] = useState<'all' | 'budget' | 'goal' | 'debt'>(initialFilter || 'all')
  const { version } = useTransactions()
  const [budgetSubFilter, setBudgetSubFilter] = useState<'all' | 'budgets' | 'transactions'>('all')
  const [goalSubFilter, setGoalSubFilter] = useState<'all' | 'goals' | 'transactions'>('all')
  const [debtSubFilter, setDebtSubFilter] = useState<'all' | 'debts' | 'transactions'>('all')
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [dailyOpen, setDailyOpen] = useState(false)
  const [dailyDate, setDailyDate] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const [allTransactions, setAllTransactions] = useState<any[]>([])
  const [allBudgets, setAllBudgets] = useState<any[]>([])

  const formatDateTimeLabel = (value: string) => {
    const s = String(value || '')
    if (!s) return ''
    const hasTimeT = s.includes('T') && s.length > 10
    const hasSpaceTime = /\d{2}:\d{2}/.test(s)
    try {
      if (hasTimeT) {
        const dt = new Date(s)
        return `${dt.toLocaleDateString()} ${dt.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`
      }
      if (hasSpaceTime) {
        const dt = new Date(s.replace(' ', 'T'))
        return `${dt.toLocaleDateString()} ${dt.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`
      }
      const dOnly = new Date(s.slice(0, 10))
      return dOnly.toLocaleDateString()
    } catch {
      return s
    }
  }

  const hasTimePart = (s: string) => s.includes('T') || /\d{2}:\d{2}/.test(s)
  const pickBestDate = (primary?: string, fallback?: string) => {
    const p = String(primary || '')
    const f = String(fallback || '')
    if (p && hasTimePart(p)) return p
    if (f && hasTimePart(f)) return f
    return p || f || new Date().toISOString()
  }

  useEffect(() => {
    let mounted = true
    const load = async () => {
      setIsLoading(true)
      try {
        const [txRes, bdRes, goalsRes, debtsRes] = await Promise.all([
          apiClient.getTransactions({ limit: 100 }),
          apiClient.getBudgets(),
          apiClient.getGoals(),
          apiClient.getDebts()
        ])

        const txs = txRes && (txRes as any).success ? ((txRes as any).transactions || (txRes as any).data || []) : []
        // Normalize transaction fields to avoid string/number mismatches
        const normalizedTxs = (txs || []).map((t: any) => ({
          ...t,
          id: t?.id ? Number(t.id) : undefined,
          amount: Number(t?.amount || 0),
          budget_id: typeof t?.budget_id !== 'undefined' && t?.budget_id !== null ? Number(t.budget_id) : undefined,
          goal_id: typeof t?.goal_id !== 'undefined' && t?.goal_id !== null ? Number(t.goal_id) : undefined,
          debt_id: typeof t?.debt_id !== 'undefined' && t?.debt_id !== null ? Number(t.debt_id) : undefined,
          category_id: typeof t?.category_id !== 'undefined' && t?.category_id !== null ? Number(t.category_id) : undefined
        }))
        const bds = bdRes && (bdRes as any).success ? ((bdRes as any).budgets || (bdRes as any).data || []) : []
        const goals = goalsRes && (goalsRes as any).success ? ((goalsRes as any).goals || (goalsRes as any).data || []) : []
        const debts = debtsRes && (debtsRes as any).success ? ((debtsRes as any).debts || (debtsRes as any).data || []) : []

        setAllTransactions(normalizedTxs)
        setAllBudgets(bds)

        const timeline: TimelineItem[] = []
        const txByBudget: Record<number, {
          id: string
          date: string
          title: string
          amount?: number
          amountType?: 'income' | 'expense'
          raw?: any
        }[]> = {}
        const txByGoal: Record<number, {
          id: string
          date: string
          title: string
          amount?: number
          amountType?: 'income' | 'expense'
          raw?: any
        }[]> = {}
        const txByDebt: Record<number, {
          id: string
          date: string
          title: string
          amount?: number
          amountType?: 'income' | 'expense'
          raw?: any
        }[]> = {}

        for (const t of normalizedTxs || []) {
          const bId = typeof t?.budget_id === 'number' ? t.budget_id : undefined
          if (typeof bId === 'number') {
            const date = pickBestDate(t.date, t.created_at)
            const child = {
              id: `txn-${t.id || Math.random()}`,
              date,
              title: t.description || t.category_name || 'Transaction',
              amount: Number(t.amount) || undefined,
              amountType: (t.type || 'expense') as 'income' | 'expense',
              raw: t
            }
            if (!txByBudget[bId]) txByBudget[bId] = []
            txByBudget[bId].push(child)
          }
        }

        for (const t of normalizedTxs || []) {
          const gId = typeof t?.goal_id === 'number' ? t.goal_id : undefined
          if (typeof gId === 'number') {
            const date = pickBestDate(t.date, t.created_at)
            const child = {
              id: `txn-${t.id || Math.random()}`,
              date,
              title: t.description || t.category_name || 'Transaction',
              amount: Number(t.amount) || undefined,
              amountType: (t.type || 'expense') as 'income' | 'expense',
              raw: t
            }
            if (!txByGoal[gId]) txByGoal[gId] = []
            txByGoal[gId].push(child)
          }
        }

        for (const t of normalizedTxs || []) {
          const dId = typeof t?.debt_id === 'number' ? t.debt_id : undefined
          if (typeof dId === 'number') {
            const date = pickBestDate(t.date, t.created_at)
            const isDebtPayment = t.description && t.description.toLowerCase().includes('debt') && t.description.toLowerCase().includes('payment')
            const child = {
              id: `txn-${t.id || Math.random()}`,
              date,
              title: t.description || (isDebtPayment ? 'Debt Payment' : 'Transaction'),
              amount: Number(t.amount) || undefined,
              amountType: (t.type || 'expense') as 'income' | 'expense',
              raw: t
            }
            if (!txByDebt[dId]) txByDebt[dId] = []
            txByDebt[dId].push(child)
          }
        }

        for (const b of bds || []) {
          const date = (b.created_at || b.start_date || b.updated_at || '').toString() || new Date().toISOString()
          const children = txByBudget[Number(b.id)] ? txByBudget[Number(b.id)].sort((a, bb) => new Date(bb.date).getTime() - new Date(a.date).getTime()) : []
          timeline.push({ id: `budget-${b.id}`, kind: 'budget', date, title: b.category_name || b.name || 'Budget', subtitle: `Budget • ${b.period || ''}`.trim(), amount: Number(b.amount) || undefined, raw: b, children })
        }

        for (const g of goals || []) {
          const date = (g.created_at || g.start_date || g.updated_at || '').toString() || new Date().toISOString()
          const children = txByGoal[Number(g.id)] ? txByGoal[Number(g.id)].sort((a, bb) => new Date(bb.date).getTime() - new Date(a.date).getTime()) : []
          timeline.push({ id: `goal-${g.id}`, kind: 'goal', date, title: g.title || g.name || 'Goal', subtitle: `Savings Goal • ${g.target_amount ? '₱' + Number(g.target_amount) : ''}`.trim(), amount: Number(g.current_amount) || undefined, raw: g, children })
        }

        for (const d of debts || []) {
          const date = (d.created_at || d.start_date || d.updated_at || '').toString() || new Date().toISOString()
          const children = txByDebt[Number(d.id)] ? txByDebt[Number(d.id)].sort((a, bb) => new Date(bb.date).getTime() - new Date(a.date).getTime()) : []
          timeline.push({ id: `debt-${d.id}`, kind: 'debt', date, title: d.name || 'Debt', subtitle: `Debt • ${d.creditor ? d.creditor : ''}`.trim(), amount: Number(d.total_amount) || undefined, raw: d, children })
        }

        for (const t of normalizedTxs || []) {
          const date = pickBestDate(t.date, t.created_at)
          const hasBudget = typeof t?.budget_id === 'number'
          const hasGoal = typeof t?.goal_id === 'number'
          const hasDebt = typeof t?.debt_id === 'number'
          const isDebtPayment = (t.description && t.description.toLowerCase().includes('debt') && t.description.toLowerCase().includes('payment'))
          if (!hasBudget && !hasGoal && !hasDebt) {
            const item: TimelineItem = { id: `txn-${t.id || Math.random()}`, kind: isDebtPayment ? 'debt-payment' : 'transaction', date, title: t.description || t.category_name || (isDebtPayment ? 'Debt Payment' : 'Transaction'), subtitle: isDebtPayment ? 'Debt Payment' : undefined, amount: Number(t.amount) || undefined, amountType: (t.type || 'expense') as 'income' | 'expense', raw: t }
            timeline.push(item)
          }
        }

        const sorted = timeline
          .map((it) => ({
            ...it,
            date: (it.date && it.date.includes(' ') && !it.date.includes('T')) ? it.date.replace(' ', 'T') : (it.date || new Date().toISOString())
          }))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        if (!mounted) return
        setItems(sorted.slice(0, 100))
      } catch (err) {
        console.error('Failed to load transactions:', err)
        if (!mounted) return
        setItems([])
      } finally {
        if (!mounted) return
        setIsLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [version])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading transactions...</div>
      </div>
    )
  }

  

  const groupByDate = (items: TimelineItem[]) => {
    const grouped: Record<string, TimelineItem[]> = {}
    const today = new Date().toDateString()
    const yesterday = new Date(Date.now() - 86400000).toDateString()

    for (const item of items) {
      const itemDate = new Date(item.date).toDateString()
      let label: string

      if (itemDate === today) {
        label = 'Today'
      } else if (itemDate === yesterday) {
        label = 'Yesterday'
      } else {
        label = new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: new Date(item.date).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined })
      }

      if (!grouped[label]) grouped[label] = []
      grouped[label].push(item)
    }

    return Object.entries(grouped)
  }

  const groupedItems = groupByDate(items)

  // Filter items based on activeFilter
  const filteredGroupedItems = groupedItems.map(([dateLabel, group]: [string, TimelineItem[]]) => {
    if (activeFilter === 'all') return [dateLabel, group] as [string, TimelineItem[]]
    
    const filtered = group.filter(item => {
      if (activeFilter === 'budget') return item.kind === 'budget'
      if (activeFilter === 'goal') return item.kind === 'goal'
      if (activeFilter === 'debt') return item.kind === 'debt' || item.kind === 'debt-payment'
      return true
    })
    
    return [dateLabel, filtered] as [string, TimelineItem[]]
  }).filter(([, group]: [string, TimelineItem[]]) => group.length > 0) // Remove empty date groups

  return (
    <>
      {/* Filter Tabs */}
      <div className="p-4 border-b bg-background sticky top-0 z-10">
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <Button
            variant={activeFilter === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveFilter('all')}
            className="whitespace-nowrap"
          >
            All
          </Button>
          <Button
            variant={activeFilter === 'budget' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveFilter('budget')}
            className="whitespace-nowrap"
          >
            💼 Budgets
          </Button>
          <Button
            variant={activeFilter === 'goal' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveFilter('goal')}
            className="whitespace-nowrap"
          >
            🎯 Goals
          </Button>
          
          <Button
            variant={activeFilter === 'debt' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveFilter('debt')}
            className="whitespace-nowrap"
          >
            💳 Debts
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setCalendarOpen(true)} title="Calendar" className="ml-auto">
            <CalendarIcon className="h-4 w-4" />
          </Button>
        </div>
        {activeFilter === 'budget' && (
          <div className="flex items-center gap-2 mt-2">
            <Button
              variant={budgetSubFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setBudgetSubFilter('all')}
              className="whitespace-nowrap"
            >
              All
            </Button>
            <Button
              variant={budgetSubFilter === 'budgets' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setBudgetSubFilter('budgets')}
              className="whitespace-nowrap"
            >
              Budgets
            </Button>
            <Button
              variant={budgetSubFilter === 'transactions' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setBudgetSubFilter('transactions')}
              className="whitespace-nowrap"
            >
              Transactions
            </Button>
          </div>
        )}
        {activeFilter === 'goal' && (
          <div className="flex items-center gap-2 mt-2">
            <Button
              variant={goalSubFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setGoalSubFilter('all')}
              className="whitespace-nowrap"
            >
              All
            </Button>
            <Button
              variant={goalSubFilter === 'goals' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setGoalSubFilter('goals')}
              className="whitespace-nowrap"
            >
              Goals
            </Button>
            <Button
              variant={goalSubFilter === 'transactions' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setGoalSubFilter('transactions')}
              className="whitespace-nowrap"
            >
              Transactions
            </Button>
          </div>
        )}
        {activeFilter === 'debt' && (
          <div className="flex items-center gap-2 mt-2">
            <Button
              variant={debtSubFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDebtSubFilter('all')}
              className="whitespace-nowrap"
            >
              All
            </Button>
            <Button
              variant={debtSubFilter === 'debts' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDebtSubFilter('debts')}
              className="whitespace-nowrap"
            >
              Debts
            </Button>
            <Button
              variant={debtSubFilter === 'transactions' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDebtSubFilter('transactions')}
              className="whitespace-nowrap"
            >
              Transactions
            </Button>
          </div>
        )}
      </div>

      <div className="p-4 space-y-6">
        {filteredGroupedItems.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-sm text-muted-foreground">No items found in this category.</p>
            </CardContent>
          </Card>
        ) : (
          filteredGroupedItems.map(([dateLabel, group]: [string, TimelineItem[]]) => (
          <div key={dateLabel}>
            <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-2">{dateLabel}</h3>
            <div className="space-y-2">
              {(() => {
                const flat: any[] = []
                group.forEach((it) => {
                  const hideParent = (activeFilter === 'budget' && it.kind === 'budget' && budgetSubFilter === 'transactions') ||
                    (activeFilter === 'goal' && it.kind === 'goal' && goalSubFilter === 'transactions') ||
                    (activeFilter === 'debt' && it.kind === 'debt' && debtSubFilter === 'transactions')
                  if (!hideParent) flat.push({ ...it, __isChild: false })
                  const hideChildren = (activeFilter === 'budget' && it.kind === 'budget' && budgetSubFilter === 'budgets') ||
                    (activeFilter === 'goal' && it.kind === 'goal' && goalSubFilter === 'goals') ||
                    (activeFilter === 'debt' && it.kind === 'debt' && debtSubFilter === 'debts')
                  if (!hideChildren && Array.isArray(it.children)) {
                    it.children.forEach((child) => {
                      flat.push({ id: child.id, kind: 'transaction', date: child.date, title: child.title, amount: child.amount, amountType: child.amountType as any, raw: child.raw, __isChild: true })
                    })
                  }
                })
                const sortedFlat = flat
                  .map((c) => ({ ...c, date: (c.date && c.date.includes(' ') && !c.date.includes('T')) ? c.date.replace(' ', 'T') : (c.date || new Date().toISOString()) }))
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

                return sortedFlat.map((card) => (
                  card.__isChild ? (
                    <Card key={card.id} className="ml-12 overflow-hidden hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelectedItem({ id: card.id, kind: 'transaction', date: card.date, title: card.title, amount: card.amount, amountType: card.amountType as any, raw: card.raw })}>
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-base" style={{ backgroundColor: card.amountType === 'income' ? '#dcfce7' : '#fee2e2' }}>
                              {card.amountType === 'income' ? '💰' : '💸'}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="font-medium text-sm truncate">{card.title}</h4>
                              <div className="text-[11px] text-muted-foreground">{formatDateTimeLabel(card.date)}</div>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            {card.amount !== undefined && (
                              <div className={`text-sm font-semibold ${card.amountType === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                {card.amountType === 'income' ? '+' : '-'}{formatCurrency(card.amount!)}
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <Card key={card.id} className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelectedItem(card as any)}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div 
                              className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 text-lg"
                              style={{ backgroundColor: card.kind === 'budget' ? '#dbeafe' : card.kind === 'goal' ? '#fef3c7' : card.kind === 'debt' || card.kind === 'debt-payment' ? '#fecaca' : '#dbeafe' }}
                            >
                              {card.kind === 'budget' ? '💼' : card.kind === 'goal' ? '🎯' : card.kind === 'debt' || card.kind === 'debt-payment' ? '💳' : (card.amountType === 'income' ? '💰' : '💸')}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold text-sm truncate">{card.title}</h3>
                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground flex-shrink-0">
                                  {card.kind === 'budget' ? 'Budget' : card.kind === 'goal' ? 'Goal' : card.kind === 'debt' ? 'Debt' : card.kind === 'debt-payment' ? 'Debt Payment' : 'Item'}
                                </span>
                              </div>
                              {card.subtitle && <div className="text-xs text-muted-foreground mb-1 truncate">{card.subtitle}</div>}
                              <div className="text-[11px] text-muted-foreground">{formatDateTimeLabel(card.date)}</div>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            {card.amount !== undefined && (
                              <div className={`text-sm font-semibold ${card.amountType === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                {card.amountType === 'income' ? '+' : '-'}{formatCurrency(card.amount!)}
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                ))
              })()}
            </div>
          </div>
        ))
        )}
      </div>

      {/* Transaction Detail Modal */}
      <TransactionDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
      <DailyTransactionsView open={dailyOpen} onClose={() => setDailyOpen(false)} date={dailyDate} />
      <InteractiveCalendar
        open={calendarOpen}
        onOpenChange={setCalendarOpen}
        transactions={allTransactions}
        budgets={allBudgets}
        onSelectDate={(d: string) => { setDailyDate(d); setDailyOpen(true); setCalendarOpen(false) }}
      />
    </>
  )
}

// Detail Modal Component
function TransactionDetailModal({ item, onClose }: { item: TimelineItem | null, onClose: () => void }) {
  if (!item) return null

  const getDetailContent = () => {
    const raw = item.raw || {}
    
    switch (item.kind) {
      case 'budget':
        return {
          title: `Budget Details`,
          details: [
            { label: 'Category', value: raw.category_name || item.title },
            { label: 'Amount', value: `₱${Number(raw.amount || 0).toLocaleString()}` },
            { label: 'Period', value: raw.period || 'N/A' },
            { label: 'Status', value: raw.status || 'Active' },
            { label: 'Spent', value: `₱${Number(raw.spent || 0).toLocaleString()}` },
            { label: 'Remaining', value: `₱${(Number(raw.amount || 0) - Number(raw.spent || 0)).toLocaleString()}` },
            { label: 'Created', value: new Date(raw.created_at || item.date).toLocaleString() },
          ]
        }
      
      case 'goal':
        return {
          title: `Savings Goal Details`,
          details: [
            { label: 'Goal', value: raw.title || item.title },
            { label: 'Target Amount', value: `₱${Number(raw.target_amount || 0).toLocaleString()}` },
            { label: 'Current Amount', value: `₱${Number(raw.current_amount || 0).toLocaleString()}` },
            { label: 'Progress', value: `${Math.round((Number(raw.current_amount || 0) / Number(raw.target_amount || 1)) * 100)}%` },
            { label: 'Status', value: raw.status || 'In Progress' },
            { label: 'Description', value: raw.description || 'N/A' },
            { label: 'Created', value: new Date(raw.created_at || item.date).toLocaleString() },
          ]
        }
      
      case 'transaction':
        return {
          title: 'Transaction Details',
          details: [
            { label: 'Description', value: raw.description || item.title },
            { label: 'Amount', value: `₱${Number(raw.amount || 0).toLocaleString()}` },
            { label: 'Type', value: raw.type || 'Expense' },
            { label: 'Category', value: raw.category_name || 'N/A' },
            { label: 'Budget ID', value: raw.budget_id || 'N/A' },
            { label: 'Notes', value: raw.note || raw.notes || 'N/A' },
            { label: 'Date', value: new Date(raw.date || item.date).toLocaleString() },
          ]
        }
      
      case 'debt':
        return {
          title: 'Debt Details',
          details: [
            { label: 'Debt Name', value: raw.name || item.title },
            { label: 'Creditor', value: raw.creditor || 'N/A' },
            { label: 'Total Amount', value: `₱${Number(raw.total_amount || 0).toLocaleString()}` },
            { label: 'Amount Paid', value: `₱${Number(raw.amount_paid || 0).toLocaleString()}` },
            { label: 'Remaining', value: `₱${(Number(raw.total_amount || 0) - Number(raw.amount_paid || 0)).toLocaleString()}` },
            { label: 'Interest Rate', value: raw.interest_rate ? `${raw.interest_rate}%` : 'N/A' },
            { label: 'Status', value: raw.status || 'Active' },
            { label: 'Created', value: new Date(raw.created_at || item.date).toLocaleString() },
          ]
        }
      
      case 'debt-payment':
        return {
          title: 'Debt Payment Details',
          details: [
            { label: 'Description', value: raw.description || 'Debt Payment' },
            { label: 'Amount', value: `₱${Number(raw.amount || 0).toLocaleString()}` },
            { label: 'Type', value: 'Debt Payment' },
            { label: 'Category', value: raw.category_name || 'Debt Payment' },
            { label: 'Notes', value: raw.note || raw.notes || 'N/A' },
            { label: 'Date', value: new Date(raw.date || item.date).toLocaleString() },
          ]
        }
      
      default:
        return { title: 'Details', details: [] }
    }
  }

  const content = getDetailContent()

  return (
    <Dialog open={!!item} onOpenChange={() => onClose()}>
      <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{content.title}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* Header with icon and type badge */}
          <div className="flex items-center gap-3">
            <div 
              className="w-12 h-12 rounded-lg flex items-center justify-center text-2xl"
              style={{ backgroundColor: item.kind === 'budget' ? '#dbeafe' : item.kind === 'goal' ? '#fef3c7' : item.kind === 'debt' || item.kind === 'debt-payment' ? '#fecaca' : '#dbeafe' }}
            >
              {item.kind === 'budget' ? '💼' : item.kind === 'goal' ? '🎯' : item.kind === 'debt' || item.kind === 'debt-payment' ? '💳' : (item.amountType === 'income' ? '💰' : '💸')}
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-base">{item.title}</h3>
              <span className="text-xs px-2 py-1 rounded-full bg-secondary text-secondary-foreground inline-block mt-1">
                {item.kind === 'budget' ? 'Budget' : item.kind === 'goal' ? 'Goal' : item.kind === 'debt' ? 'Debt' : item.kind === 'debt-payment' ? 'Debt Payment' : 'Transaction'}
              </span>
            </div>
            {item.amount !== undefined && (
              <div className={`text-lg font-bold ${item.amountType === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                {item.amountType === 'income' ? '+' : '-'}{formatCurrency(item.amount!)}
              </div>
            )}
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t">
            {content.details.map((detail, idx) => (
              <div key={idx} className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground uppercase">{detail.label}</label>
                <p className="text-sm font-medium break-words">{detail.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button type="button" variant="outline" onClick={onClose}>Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
