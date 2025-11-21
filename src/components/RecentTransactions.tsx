import React, { useEffect, useState, useMemo } from 'react'
import apiClient from '../utils/api'
import { useTransactions } from '../context/TransactionsContext'

type TimelineItem = {
  id: string
  kind: 'budget' | 'goal' | 'transaction' | 'saving'
  date: string
  title: string
  subtitle?: string
  amount?: number
  amountType?: 'income' | 'expense'
  raw?: any
}

export default function RecentTransactions() {
  const [items, setItems] = useState<TimelineItem[]>([])
  const [loading, setLoading] = useState(false)
  const { transactions, version } = useTransactions()

  const [bds, setBds] = useState<any[]>([])
  const [goals, setGoals] = useState<any[]>([])

  // Reload static items (budgets & goals) on mount and whenever transactions change
  // so that deletions (for example deleting a goal and its related saving txns)
  // are reflected in the recent activity list immediately.
  useEffect(() => {
    let mounted = true
    const loadStatic = async () => {
      if (!mounted) return
      setLoading(true)
      try {
        const [bdRes, goalsRes] = await Promise.all([
          apiClient.getBudgets(),
          apiClient.getGoals()
        ])
        const b = bdRes && (bdRes as any).success ? ((bdRes as any).budgets || (bdRes as any).data || []) : []
        const g = goalsRes && (goalsRes as any).success ? ((goalsRes as any).goals || (goalsRes as any).data || []) : []
        setBds(b)
        setGoals(g)
      } catch {
        setBds([])
        setGoals([])
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadStatic()

    return () => { mounted = false }
  }, [version])

  const derived = useMemo(() => {
    const timeline: TimelineItem[] = []
    for (const b of bds || []) {
      const date = (b.created_at || b.start_date || b.updated_at || '').toString()
      timeline.push({ id: `budget-${b.id}`, kind: 'budget', date: date || new Date().toISOString(), title: b.category_name || b.name || 'Budget', subtitle: `Budget • ${b.period || ''}`.trim(), amount: Number(b.amount) || undefined, raw: b })
    }
    for (const g of goals || []) {
      const date = (g.created_at || g.start_date || g.updated_at || '').toString()
      timeline.push({ id: `goal-${g.id}`, kind: 'goal', date: date || new Date().toISOString(), title: g.title || g.name || 'Goal', subtitle: `Savings Goal • ${g.target_amount ? '₱' + Number(g.target_amount) : ''}`.trim(), amount: Number(g.current_amount) || undefined, raw: g })
    }
    for (const t of transactions || []) {
      const isSaving = !!(t as any).goal_id
      const date = (((t as any).date || (t as any).created_at || '').toString())
      // if this is a saving tied to a goal, try to resolve the goal name; fall back to a friendly '(deleted)' label
      let subtitle: string | undefined = undefined
      if (isSaving) {
        const goal = (goals || []).find(g => Number(g.id) === Number((t as any).goal_id))
        const goalLabel = goal ? (goal.title || goal.name || `#${goal.id}`) : '(deleted)'
        subtitle = `Saved to goal ${goalLabel}`
      } else {
        subtitle = (t as any).budget_id ? `Budget ${(t as any).budget_id}` : undefined
      }

      timeline.push({ id: `txn-${(t as any).id || Math.random()}`, kind: isSaving ? 'saving' : 'transaction', date: date || new Date().toISOString(), title: (t as any).description || (t as any).category_name || (isSaving ? 'Saved to goal' : 'Transaction'), subtitle, amount: Number((t as any).amount) || undefined, amountType: (((t as any).type || 'expense') as 'income' | 'expense'), raw: t })
    }
    const sorted = timeline.map((it) => ({ ...it, date: it.date || new Date().toISOString() })).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    return sorted.slice(0, 30)
  }, [bds, goals, transactions])

  useEffect(() => { setItems(derived) }, [derived])

  if (loading) return <div className="text-sm text-muted-foreground">Loading recent activity...</div>
  if (items.length === 0) return <div className="text-sm text-muted-foreground">No recent budgets, goals, or related transactions</div>

  const fmtCurrency = (n?: number) => n == null ? '' : new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(n)

  return (
    <div className="space-y-2">
      {items.map((it) => (
        <div key={it.id} className="flex items-center justify-between rounded border p-3">
          <div>
            <div className="text-sm font-medium">{it.title}</div>
            {it.subtitle && <div className="text-xs text-muted-foreground">{it.subtitle}</div>}
            <div className="text-[11px] text-muted-foreground mt-1">{new Date(it.date).toLocaleString()}</div>
          </div>
          <div className="text-right">
            {it.amount !== undefined && (
              <div className={`text-sm ${it.amountType === 'expense' ? 'text-red-600' : 'text-green-600'}`}>{it.amountType === 'expense' ? '-' : '+'}{fmtCurrency(it.amount)}</div>
            )}
            <div className="text-xs text-muted-foreground mt-1">
              {it.kind === 'budget' ? 'Added Budget' : it.kind === 'goal' ? 'Added Goal' : it.kind === 'saving' ? (it.subtitle || 'Saved to Goal') : 'Transaction'}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
