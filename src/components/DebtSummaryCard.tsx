import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Progress } from './ui/progress'
import { Alert, AlertDescription } from './ui/alert'
import { Plus, DollarSign, Calendar, Target, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react'
import { formatCurrency } from '../utils/currency'
import apiClient from '../utils/api'

export interface Debt {
  id: number
  name: string
  creditor?: string
  total_amount: number
  remaining_amount: number
  interest_rate: number
  minimum_payment: number
  due_date?: string
  payment_strategy: 'snowball' | 'avalanche' | 'custom'
  status: 'active' | 'paid_off' | 'consolidated'
  paid_off_at?: string
  percentage: number
  months_to_payoff?: number
  start_date?: string
  end_date?: string
  is_active?: boolean
  recent_payments?: { id: number; amount: number; payment_date: string }[]
}

type DebtSummaryCardProps = {
  onAddPayment?: (debt: any) => void
  onNavigateToDebtTab?: () => void
}

export function DebtSummaryCard({ onAddPayment, onReconcile, onNavigateToDebtTab }: { onAddPayment?: (debt: Debt) => void; onReconcile?: () => void; onNavigateToDebtTab?: () => void }) {
  const [debts, setDebts] = useState<Debt[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [nextDue, setNextDue] = useState<Debt | null>(null)
  const [daysUntilDue, setDaysUntilDue] = useState<number | null>(null)
  const [showReconcileAlert, setShowReconcileAlert] = useState(false)

  const loadDebts = async () => {
    setIsLoading(true)
    try {
      const response = await apiClient.getDebts()
      if (response && (response as any).success) {
        const items = (response as any).debts || (response as any).data || []
        setDebts(items)
        const active = items.filter((d: Debt) => d.status === 'active')
        const now = new Date()
        let closest: Debt | null = null
        let closestDays = Infinity
        active.forEach((d: Debt) => {
          if (!d.due_date) return
          const due = new Date(d.due_date)
          if (due < now) return
          const diff = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
          if (diff < closestDays) {
            closestDays = diff
            closest = d
          }
        })
        setNextDue(closest)
        setDaysUntilDue(closest ? closestDays : null)
      }
    } catch (error) {
      console.error('Failed to load debts for summary:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadDebts()
  }, [])

  const totalDebt = debts.reduce((sum, d) => sum + d.remaining_amount, 0)
  const totalPaid = debts.reduce((sum, d) => sum + (d.total_amount - d.remaining_amount), 0)
  const activeCount = debts.filter(d => d.status === 'active').length
  const paidOffCount = debts.filter(d => d.status === 'paid_off').length

  const weightedAPR = debts.length > 0
    ? debts.reduce((sum, d) => sum + d.interest_rate * d.remaining_amount, 0) / (totalDebt || 1)
    : 0

  const totalMinPayment = debts
    .filter(d => d.status === 'active')
    .reduce((sum, d) => sum + d.minimum_payment, 0)

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Debt Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-muted-foreground">Loading debt summary...</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card onClick={onNavigateToDebtTab} className="cursor-pointer">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Debt Summary
        </CardTitle>
        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); loadDebts() }}>Refresh</Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {showReconcileAlert && (
          <Alert className="border-l-4 border-l-yellow-500">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <div className="flex items-center justify-between">
                <span>Payment schedule changed. Reconcile payments?</span>
                <Button size="sm" variant="outline" onClick={onReconcile}>Reconcile</Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {nextDue && daysUntilDue !== null && (
          <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-card">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-100/50 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <div className="font-medium">{nextDue.name}</div>
                <div className="text-sm text-muted-foreground">
                  {daysUntilDue === 0 ? 'Due today' : daysUntilDue === 1 ? 'Due tomorrow' : `Due in ${daysUntilDue} days`}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="font-semibold text-red-600">{formatCurrency(nextDue.minimum_payment)}</div>
              <div className="text-xs text-muted-foreground">Min Payment</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg border border-border bg-card">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-red-500" />
              <span className="text-sm text-muted-foreground">Total Debt</span>
            </div>
            <div className="text-lg font-semibold text-red-600 mt-1">{formatCurrency(totalDebt)}</div>
          </div>
          <div className="p-3 rounded-lg border border-border bg-card">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm text-muted-foreground">Paid Off</span>
            </div>
            <div className="text-lg font-semibold text-green-600 mt-1">{paidOffCount}/{debts.length}</div>
          </div>
          <div className="p-3 rounded-lg border border-border bg-card">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-blue-500" />
              <span className="text-sm text-muted-foreground">Min Payment</span>
            </div>
            <div className="text-lg font-semibold text-blue-600 mt-1">{formatCurrency(totalMinPayment)}</div>
          </div>
          <div className="p-3 rounded-lg border border-border bg-card">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-purple-500" />
              <span className="text-sm text-muted-foreground">Weighted APR</span>
            </div>
            <div className="text-lg font-semibold text-purple-600 mt-1">{weightedAPR.toFixed(1)}%</div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            size="sm"
            className="flex-1"
            onClick={(e) => { e.stopPropagation(); if (nextDue && onAddPayment) onAddPayment(nextDue) }}
            disabled={!nextDue}
          >
            <DollarSign className="h-4 w-4 mr-1" />
            Pay Next Due
          </Button>
          <Button size="sm" variant="outline" className="flex-1" onClick={(e) => { e.stopPropagation(); onNavigateToDebtTab && onNavigateToDebtTab() }}>
            <Plus className="h-4 w-4 mr-1" />
            Add Debt
          </Button>
        </div>

        {debts.length > 0 && (
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Overall Progress</span>
              <span className="text-sm font-medium">{((totalPaid / (totalPaid + totalDebt)) * 100).toFixed(0)}%</span>
            </div>
            <Progress
              value={(totalPaid / (totalPaid + totalDebt)) * 100}
              className="h-2"
              indicatorClassName={activeCount === 0 ? 'bg-green-500' : 'bg-yellow-500'}
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}