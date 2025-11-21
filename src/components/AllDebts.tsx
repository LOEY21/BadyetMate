import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { CurrencyInput } from './ui/currency-input'
import { Label } from './ui/label'
import { Progress } from './ui/progress'
import { Badge } from './ui/badge'
import { Edit, Trash2, AlertTriangle, CheckCircle, DollarSign, Plus, MoreVertical } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion'
import { useTransactions } from '../context/TransactionsContext'
import { toast } from 'sonner'
import apiClient from '../utils/api'
import { formatCurrency } from '../utils/currency'

interface Debt {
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
}

export default function AllDebts({ onClose }: { onClose?: () => void }) {
  const [debts, setDebts] = useState<Debt[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null)
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [detailsDebt, setDetailsDebt] = useState<Debt | null>(null)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paymentDebt, setPaymentDebt] = useState<Debt | null>(null)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    creditor: '',
    total_amount: '',
    remaining_amount: '',
    interest_rate: '0',
    minimum_payment: '',
    due_date: '',
    payment_strategy: 'snowball' as 'snowball' | 'avalanche' | 'custom',
    payment_mode: 'manual' as 'manual' | 'automated',
    payment_period: 'monthly' as 'daily' | 'weekly' | 'monthly' | 'yearly',
    payment_start_date: new Date().toISOString().slice(0,10),
    payment_interval_count: '1'
  })
  const [autoPayIds, setAutoPayIds] = useState<number[]>([])
  const { addTransaction, refreshTransactions } = useTransactions()

  const computeEndDate = (startDateStr: string | undefined, period: string | undefined, intv: number = 1) => {
    if (!startDateStr) return undefined
    try {
      const start = new Date(startDateStr + 'T00:00:00')
      const end = new Date(start)
      const interval = Math.max(1, Number(intv || 1))
      if (period === 'daily') {
        end.setDate(end.getDate() + (interval - 1))
      } else if (period === 'weekly') {
        end.setDate(end.getDate() + (interval * 7 - 1))
      } else if (period === 'monthly') {
        end.setMonth(end.getMonth() + interval)
        end.setDate(end.getDate() - 1)
      } else if (period === 'yearly') {
        end.setFullYear(end.getFullYear() + interval)
        end.setDate(end.getDate() - 1)
      }
      return end.toISOString().slice(0, 10)
    } catch {
      return undefined
    }
  }

  const computePayoffDate = (
    startDateStr: string | undefined,
    period: string | undefined,
    intv: number = 1,
    remainingAmount: number,
    minimumPayment: number
  ) => {
    if (!startDateStr) return undefined
    const remaining = Number(remainingAmount || 0)
    const minPay = Number(minimumPayment || 0)
    if (!Number.isFinite(remaining) || !Number.isFinite(minPay) || minPay <= 0 || remaining <= 0) return undefined
    try {
      const occurrences = Math.max(1, Math.ceil(remaining / minPay))
      const interval = Math.max(1, Number(intv || 1))
      const cur = new Date(startDateStr + 'T00:00:00')
      if (period === 'daily') {
        cur.setDate(cur.getDate() + interval * occurrences - 1)
      } else if (period === 'weekly') {
        cur.setDate(cur.getDate() + interval * 7 * occurrences - 1)
      } else if (period === 'monthly') {
        cur.setMonth(cur.getMonth() + interval * occurrences)
        cur.setDate(cur.getDate() - 1)
      } else if (period === 'yearly') {
        cur.setFullYear(cur.getFullYear() + interval * occurrences)
        cur.setDate(cur.getDate() - 1)
      } else {
        return undefined
      }
      const y = cur.getFullYear()
      const m = String(cur.getMonth() + 1).padStart(2, '0')
      const d = String(cur.getDate()).padStart(2, '0')
      return `${y}-${m}-${d}`
    } catch {
      return undefined
    }
  }

  const createAutoPaymentIfNeeded = async (debt: any, startStr?: string, periodOverride?: string, intvOverride?: number) => {
    try {
      const id = Number(debt.id)
      const period = (periodOverride || formData.payment_period || 'monthly').toString()
      const intv = Number(intvOverride || formData.payment_interval_count || '1')
      const start = (startStr || formData.payment_start_date || new Date().toISOString().slice(0,10))
      const todayStr = new Date().toISOString().slice(0,10)
      const endBound = debt?.due_date ? (new Date(debt.due_date).toISOString().slice(0,10)) : todayStr
      const end = (new Date(todayStr) < new Date(endBound)) ? todayStr : endBound
      let hasTxnInCycle = false
      try {
        const txRes = await apiClient.getTransactions({ start_date: start, end_date: end, limit: 500 })
        const items: any[] = (txRes as any).transactions || (txRes as any).data || []
        const occDates = (function(){
          const dates: string[] = []
          try {
            const s = new Date(start + 'T00:00:00')
            const e = new Date(end + 'T00:00:00')
            const interval = Math.max(1, Number(intv || 1))
            const cur = new Date(s)
            while (cur.getTime() <= e.getTime()) {
              dates.push(cur.toISOString().slice(0,10))
              if (period === 'daily') cur.setDate(cur.getDate() + interval)
              else if (period === 'weekly') cur.setDate(cur.getDate() + interval * 7)
              else if (period === 'monthly') cur.setMonth(cur.getMonth() + interval)
              else if (period === 'yearly') cur.setFullYear(cur.getFullYear() + interval)
              else break
            }
          } catch {}
          return dates
        })()
        const existingDates = new Set(
          items
            .filter((t: any) => Number((t as any).debt_id) === id)
            .map((t: any) => String((t as any).date || (t as any).payment_date || '').slice(0,10))
        )
        let remaining = Number(debt.remaining_amount || 0)
        const minPay = Number(debt.minimum_payment || 0)
        for (const dStr of occDates) {
          if (remaining <= 0) break
          if (existingDates.has(dStr)) continue
          const amt = Math.min(minPay, remaining)
          if (amt <= 0) break
          let paymentRes: any = null
          try { paymentRes = await apiClient.addDebtPayment({ debt_id: id, amount: amt, payment_date: dStr }) } catch {}
          try { await addTransaction({ amount: amt, type: 'expense', description: `Automated Debt Payment: ${debt.name || 'Debt'}`, debt_id: id, date: new Date(dStr + 'T00:00:00').toISOString() } as any) } catch {}
          remaining = Math.max(0, remaining - amt)
          const apiNewRemaining = Number((paymentRes as any)?.new_remaining)
          const newRemaining = Number.isFinite(apiNewRemaining) ? apiNewRemaining : remaining
          const newPercentage = (debt.total_amount || 0) > 0 ? (((debt.total_amount || 0) - newRemaining) / (debt.total_amount || 1)) * 100 : (debt.percentage || 0)
          setDebts((prevDebts) => prevDebts.map((x) => x.id === id ? { ...x, remaining_amount: newRemaining, percentage: newPercentage } : x))
        }
        hasTxnInCycle = true
      } catch {}
      await refreshTransactions()
    } catch {}
  }
  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const res = await apiClient.getDebts()
        if (!mounted) return
        if (res && (res as any).success) {
          const items = (res as any).debts || (res as any).data || []
          setDebts(items)
        }
        try {
          const prefs = await apiClient.getPreferences()
          const data = (prefs as any)?.preferences || (prefs as any)?.data || {}
          const ids = Array.isArray((data as any).autoPayDebtIds) ? (data as any).autoPayDebtIds.map((x: any) => Number(x)).filter((x: number) => !Number.isNaN(x)) : []
          setAutoPayIds(ids)
        } catch {}
      } catch (err) {
        console.error('Failed to load debts', err)
      } finally {
        setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [])

  const reloadDebts = async () => {
    setLoading(true)
    try {
      const res = await apiClient.getDebts()
      if (res && (res as any).success) {
        setDebts((res as any).debts || (res as any).data || [])
      }
    } catch (err) {
      console.error('Failed to reload debts', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e?: any) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    try {
      const payload = {
        name: formData.name,
        creditor: formData.creditor || undefined,
        total_amount: parseFloat(formData.total_amount),
        remaining_amount: parseFloat(formData.remaining_amount || formData.total_amount),
        interest_rate: parseFloat(formData.interest_rate),
        minimum_payment: parseFloat(formData.minimum_payment),
        due_date: formData.due_date || undefined,
        payment_strategy: formData.payment_strategy
      }

      if (editingDebt) {
        const response = await apiClient.updateDebt(editingDebt.id, payload)
        if (response && (response as any).success) {
          try {
            const prefs = await apiClient.getPreferences()
            const data = (prefs as any)?.preferences || (prefs as any)?.data || {}
            let ids: number[] = Array.isArray((data as any).autoPayDebtIds) ? (data as any).autoPayDebtIds.map((x: any) => Number(x)).filter((x: number) => !Number.isNaN(x)) : []
            const id = editingDebt.id
            if (formData.payment_mode === 'automated') {
              if (!ids.includes(id)) ids.push(id)
            } else {
              ids = ids.filter((x) => x !== id)
            }
            const periods = (data as any).debtPeriods || {}
            const starts = (data as any).debtStartDates || {}
            const intervals = (data as any).customDebtIntervals || {}
            periods[String(id)] = formData.payment_period
            starts[String(id)] = formData.payment_start_date || new Date().toISOString().slice(0,10)
            intervals[String(id)] = Math.max(1, parseInt(formData.payment_interval_count || '1'))
            await apiClient.savePreferences({ ...(data || {}), autoPayDebtIds: ids, debtPeriods: periods, debtStartDates: starts, customDebtIntervals: intervals })
            setAutoPayIds(ids)
          } catch {}
          
          toast.success('Debt updated successfully!')
          await reloadDebts()
        } else {
          toast.error((response as any).error || 'Failed to update debt')
        }
      } else {
        const response = await apiClient.createDebt(payload)
        if (response && (response as any).success) {
          try {
            const created = (response as any).debt || null
            const prefs = await apiClient.getPreferences()
            const data = (prefs as any)?.preferences || (prefs as any)?.data || {}
            let ids: number[] = Array.isArray((data as any).autoPayDebtIds) ? (data as any).autoPayDebtIds.map((x: any) => Number(x)).filter((x: number) => !Number.isNaN(x)) : []
            const id = Number(created?.id)
            if (created && formData.payment_mode === 'automated') {
              if (!ids.includes(id)) ids.push(id)
            }
            const periods = (data as any).debtPeriods || {}
            const starts = (data as any).debtStartDates || {}
            const intervals = (data as any).customDebtIntervals || {}
            if (created) {
              periods[String(id)] = formData.payment_period
              starts[String(id)] = formData.payment_start_date || new Date().toISOString().slice(0,10)
              intervals[String(id)] = Math.max(1, parseInt(formData.payment_interval_count || '1'))
            }
            await apiClient.savePreferences({ ...(data || {}), autoPayDebtIds: ids, debtPeriods: periods, debtStartDates: starts, customDebtIntervals: intervals })
            setAutoPayIds(ids)
            if (created && formData.payment_mode === 'automated') {
              await createAutoPaymentIfNeeded(created, formData.payment_start_date, formData.payment_period, parseInt(formData.payment_interval_count || '1'))
            }
          } catch {}
          toast.success('Debt created successfully!')
          await reloadDebts()
        } else {
          toast.error((response as any).error || 'Failed to create debt')
        }
      }
      setIsAddDialogOpen(false)
      setEditingDebt(null)
      setFormData({
        name: '',
        creditor: '',
        total_amount: '',
        remaining_amount: '',
        interest_rate: '0',
        minimum_payment: '',
        due_date: '',
        payment_strategy: 'snowball',
        payment_mode: 'manual',
        payment_period: 'monthly',
        payment_start_date: new Date().toISOString().slice(0,10),
        payment_interval_count: '1'
      })
    } catch (error) {
      console.error('Debt error:', error)
      toast.error('An error occurred')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this debt?')) return
    try {
      const response = await apiClient.deleteDebt(id)
      if (response && (response as any).success) {
        toast.success('Debt deleted successfully!')
        await reloadDebts()
      } else {
        toast.error((response as any).error || 'Failed to delete debt')
      }
    } catch (error) {
      console.error('Delete error:', error)
      toast.error('An error occurred')
    }
  }

  const openEdit = async (debt: Debt) => {
    setEditingDebt(debt)
    const id = Number(debt.id)
    const isAutomated = autoPayIds.includes(id)
    
    // Load existing period settings from preferences
    let period = 'monthly'
    let startDate = new Date().toISOString().slice(0,10)
    let interval = '1'
    
    if (isAutomated) {
      try {
        const prefs = await apiClient.getPreferences()
        const data = (prefs as any)?.preferences || (prefs as any)?.data || {}
        const periods = (data as any).debtPeriods || {}
        const starts = (data as any).debtStartDates || {}
        const intervals = (data as any).customDebtIntervals || {}
        
        if (periods[String(id)]) period = periods[String(id)]
        if (starts[String(id)]) startDate = starts[String(id)]
        if (intervals[String(id)]) interval = String(intervals[String(id)])
      } catch (error) {
        console.error('Failed to load period settings:', error)
      }
    }
    
    setFormData({
      name: debt.name,
      creditor: debt.creditor || '',
      total_amount: debt.total_amount.toString(),
      remaining_amount: debt.remaining_amount.toString(),
      interest_rate: debt.interest_rate.toString(),
      minimum_payment: debt.minimum_payment.toString(),
      due_date: debt.due_date || '',
      payment_strategy: debt.payment_strategy,
      payment_mode: isAutomated ? 'automated' : 'manual',
      payment_period: period,
      payment_start_date: startDate,
      payment_interval_count: interval
    })
    setIsAddDialogOpen(true)
  }

  const handleMarkPaid = async (debt: Debt) => {
    if (!confirm('Mark this debt as paid off?')) return
    try {
      const previous = debts
      setDebts((ds) => ds.map((d) => (d.id === debt.id ? { ...d, status: 'paid_off' } : d)))
      const response = await apiClient.updateDebt(debt.id, { status: 'paid_off' })
      if (response && (response as any).success) {
        toast.success('Debt marked as paid off')
        await reloadDebts()
      } else {
        setDebts(previous)
        toast.error((response as any).error || 'Failed to update debt status')
      }
    } catch (err) {
      console.error('Mark paid error', err)
      toast.error('An error occurred')
    }
  }

  const handleAddPayment = (debt: Debt) => {
    setPaymentDebt(debt)
    setPaymentAmount('')
    setPaymentOpen(true)
  }

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!paymentDebt) return

    const amount = parseFloat(paymentAmount)
    if (isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid payment amount')
      return
    }

    if (amount > paymentDebt.remaining_amount) {
      toast.error('Payment cannot exceed remaining amount')
      return
    }

    try {
      const newRemaining = Math.max(0, paymentDebt.remaining_amount - amount)
      const previous = debts
      setDebts((ds) =>
        ds.map((d) => {
          if (d.id !== paymentDebt.id) return d
          const nextPercentage = d.total_amount > 0 ? ((d.total_amount - newRemaining) / d.total_amount) * 100 : d.percentage
          return { ...d, remaining_amount: newRemaining, percentage: nextPercentage }
        })
      )

      const response = await apiClient.updateDebt(paymentDebt.id, {
        remaining_amount: newRemaining
      })

      if (response && (response as any).success) {
        toast.success(`Payment of ${formatCurrency(amount)} recorded!`)
        await reloadDebts()
        setPaymentOpen(false)
        setPaymentDebt(null)
        setPaymentAmount('')
      } else {
        setDebts(previous)
        toast.error((response as any).error || 'Failed to record payment')
      }
    } catch (error) {
      console.error('Payment error:', error)
      toast.error('An error occurred while recording payment')
    }
  }

  const filtered = debts.filter((d) => {
    if (!query) return true
    return (
      d.name.toLowerCase().includes(query.toLowerCase()) ||
      (d.creditor && d.creditor.toLowerCase().includes(query.toLowerCase()))
    )
  })

  const getDebtStatusBadge = (status: string) => {
    switch (status) {
      case 'paid_off':
        return <Badge className="bg-green-100 text-green-700 border-green-200"><CheckCircle className="h-3 w-3 mr-1" />Paid Off</Badge>
      case 'active':
        return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200"><AlertTriangle className="h-3 w-3 mr-1" />Active</Badge>
      case 'consolidated':
        return <Badge variant="outline">Consolidated</Badge>
      default:
        return null
    }
  }
  

  if (loading) return <div className="p-4 dark:text-foreground">Loading debts...</div>

  // Responsive container: size to content up to a max height so it doesn't feel too large
  return (
    <div className="flex justify-center items-start w-full">
      <div className="p-4 rounded-lg shadow max-w-2xl w-full bg-card dark:bg-card text-foreground dark:text-foreground" style={{ maxHeight: '70vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl">All Debts</h2>
            <p className="text-sm text-muted-foreground">View and manage all your debts</p>
          </div>
          <div className="w-64">
            <Label>Search</Label>
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search debts" />
          </div>
        </div>

        {/* Add / Edit Debt Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={(open: boolean) => { if (!open) { setIsAddDialogOpen(false); setEditingDebt(null); } else setIsAddDialogOpen(open) }}>
          <DialogContent className="sm:max-w-[600px] w-full max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingDebt ? 'Edit Debt' : 'Add Debt'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div>
                <Label>Debt Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Credit Card"
                  required
                />
              </div>

              <div>
                <Label>Creditor (Optional)</Label>
                <Input
                  value={formData.creditor}
                  onChange={(e) => setFormData({ ...formData, creditor: e.target.value })}
                  placeholder="e.g., Bank Name"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Total Amount</Label>
                  <CurrencyInput
                    value={formData.total_amount}
                    onChange={(formatted, numericValue) => setFormData({ ...formData, total_amount: numericValue.toString() })}
                    placeholder="0.00"
                    required
                  />
                </div>
                <div>
                  <Label>Remaining</Label>
                  <CurrencyInput
                    value={formData.remaining_amount}
                    onChange={(formatted, numericValue) => setFormData({ ...formData, remaining_amount: numericValue.toString() })}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Interest Rate (%)</Label>
                  <CurrencyInput
                    value={formData.interest_rate}
                    onChange={(formatted, numericValue) => setFormData({ ...formData, interest_rate: numericValue.toString() })}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label>Minimum Payment</Label>
                  <CurrencyInput
                    value={formData.minimum_payment}
                    onChange={(formatted, numericValue) => setFormData({ ...formData, minimum_payment: numericValue.toString() })}
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              <div>
                <Label>Due Date (Optional)</Label>
                <Input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                />
              </div>

              <div>
                <Label>Payment Strategy</Label>
                <Select
                  value={formData.payment_strategy}
                  onValueChange={(val: any) =>
                    setFormData({ ...formData, payment_strategy: val })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select strategy" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="snowball">Snowball (Smallest First)</SelectItem>
                    <SelectItem value="avalanche">Avalanche (Highest Interest)</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Payment Mode</Label>
                <div className="flex gap-2">
                  <Select value={formData.payment_mode} onValueChange={(val: any) => setFormData({ ...formData, payment_mode: val })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select mode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="automated">Automated</SelectItem>
                    </SelectContent>
                  </Select>
                  {formData.payment_mode === 'automated' && (
                    <Button type="button" variant="outline" onClick={() => setIsScheduleDialogOpen(true)}>Schedule</Button>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 sticky bottom-0 bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/60 py-3">
                <Button type="button" variant="ghost" onClick={() => { setIsAddDialogOpen(false); setEditingDebt(null); }}>Cancel</Button>
                <Button type="submit">{editingDebt ? 'Update' : 'Create'}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Debt Details Dialog */}
        <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
          <DialogContent className="sm:max-w-[520px]">
            <DialogHeader>
              <DialogTitle>Debt Details{detailsDebt?.name ? ` - ${detailsDebt.name}` : ''}</DialogTitle>
            </DialogHeader>
            {detailsDebt && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-sm text-muted-foreground">Name</div>
                  <div className="text-sm font-medium">{detailsDebt.name || '-'}</div>

                  <div className="text-sm text-muted-foreground">Creditor</div>
                  <div className="text-sm font-medium">{detailsDebt.creditor || '-'}</div>

                  <div className="text-sm text-muted-foreground">Total Amount</div>
                  <div className="text-sm font-medium">{formatCurrency(detailsDebt.total_amount || 0)}</div>

                  <div className="text-sm text-muted-foreground">Remaining</div>
                  <div className="text-sm font-medium">{formatCurrency(detailsDebt.remaining_amount || 0)}</div>

                  <div className="text-sm text-muted-foreground">Paid</div>
                  <div className="text-sm font-medium">{formatCurrency((detailsDebt.total_amount || 0) - (detailsDebt.remaining_amount || 0))}</div>

                  <div className="text-sm text-muted-foreground">Progress</div>
                  <div className="text-sm font-medium">{Math.round(detailsDebt.percentage || 0)}%</div>

                  <div className="text-sm text-muted-foreground">Interest Rate</div>
                  <div className="text-sm font-medium">{detailsDebt.interest_rate || 0}%</div>

                  <div className="text-sm text-muted-foreground">Min. Payment</div>
                  <div className="text-sm font-medium">{formatCurrency(detailsDebt.minimum_payment || 0)}</div>

                  <div className="text-sm text-muted-foreground">Payment Strategy</div>
                  <div className="text-sm font-medium capitalize">{detailsDebt.payment_strategy || '-'}</div>

                  <div className="text-sm text-muted-foreground">Due Date</div>
                  <div className="text-sm font-medium">{detailsDebt.due_date ? new Date(detailsDebt.due_date).toLocaleDateString() : '-'}</div>

                  <div className="text-sm text-muted-foreground">Status</div>
                  <div className="text-sm">{getDebtStatusBadge(detailsDebt.status || '')}</div>

                  <div className="text-sm text-muted-foreground">Debt ID</div>
                  <div className="text-sm font-mono">{detailsDebt.id}</div>
                </div>
                <div className="pt-2">
                  <Progress
                    value={Math.max(0, Math.min(100, detailsDebt.percentage || 0))}
                    className="h-2"
                    indicatorClassName={
                      detailsDebt.status === 'paid_off' ? 'bg-green-500' :
                      detailsDebt.status === 'active' ? 'bg-yellow-500' :
                      'bg-blue-500'
                    }
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="button" variant="outline" onClick={() => setDetailsOpen(false)}>Close</Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Add Payment Dialog */}
        <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add Payment to {paymentDebt?.name}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div className="space-y-2">
                <Label>Payment Amount (₱)</Label>
                <CurrencyInput
                  value={paymentAmount}
                  onChange={(formatted, numericValue) => setPaymentAmount(numericValue.toString())}
                  placeholder="0.00"
                  required
                />
                {paymentDebt && (
                  <p className="text-xs text-muted-foreground">
                    Remaining: {formatCurrency(paymentDebt.remaining_amount)}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setPaymentOpen(false)
                    setPaymentDebt(null)
                    setPaymentAmount('')
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">Record Payment</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Schedule dialog */}
        <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
          <DialogContent className="sm:max-w-[520px]">
            <DialogHeader>
              <DialogTitle>Automated Payment Schedule</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full">
                <div className="space-y-2">
                  <Label>Period</Label>
                  <Select value={formData.payment_period} onValueChange={(val: any) => setFormData({ ...formData, payment_period: val })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Interval</Label>
                  <Input type="number" value={formData.payment_interval_count} onChange={(e) => setFormData({ ...formData, payment_interval_count: e.target.value })} placeholder="e.g. 1" min={1} required />
                  <div className="text-xs text-muted-foreground">
                    {formData.payment_period === 'daily' && 'Every N days'}
                    {formData.payment_period === 'weekly' && 'Every N weeks'}
                    {formData.payment_period === 'monthly' && 'Every N months'}
                    {formData.payment_period === 'yearly' && 'Every N years'}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Input type="date" value={formData.payment_start_date} onChange={(e) => setFormData({ ...formData, payment_start_date: e.target.value })} required />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Next period end</div>
                  <div className="text-sm font-medium">
                    {computeEndDate(formData.payment_start_date, formData.payment_period, parseInt(formData.payment_interval_count || '1')) || '-'}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Auto-pay amount</div>
                  <div className="text-sm font-medium">{formatCurrency(parseFloat(formData.minimum_payment || '0'))}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Estimated payoff date</div>
                  <div className="text-sm font-medium">
                    {computePayoffDate(
                      formData.payment_start_date,
                      formData.payment_period,
                      parseInt(formData.payment_interval_count || '1'),
                      parseFloat((formData.remaining_amount || formData.total_amount || '0') as string),
                      parseFloat(formData.minimum_payment || '0')
                    ) || '-'}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground">Status</div>
                  <div className="text-sm">Automated</div>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsScheduleDialogOpen(false)}>Close</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Scrollable debts list */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 overflow-auto" style={{ flex: 1, minHeight: 0, paddingRight: 8 }}>
          {filtered.length === 0 ? (
            <div className="text-sm text-muted-foreground">No debts found.</div>
          ) : (
            filtered.map((debt) => (
              <div key={debt.id} className="p-4 rounded-lg border border-border/60 hover:border-primary/30 hover:shadow-sm transition-all">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform hover:scale-105 bg-red-100/50">
                        <span className="text-xl">💳</span>
                      </div>
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="font-medium text-lg truncate">{debt.name}</div>
                          {autoPayIds.includes(Number(debt.id)) && (
                            <Badge variant="outline">Auto</Badge>
                          )}
                          <div className="sm:hidden">
                            {getDebtStatusBadge(debt.status || '')}
                          </div>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {debt.creditor && <span>{debt.creditor}</span>}
                          {debt.interest_rate > 0 && debt.creditor && <span> • </span>}
                          {debt.interest_rate > 0 && <span>{debt.interest_rate}% APR</span>}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 space-y-2">
                      <Progress
                        value={Math.max(0, Math.min(100, debt.percentage || 0))}
                        className="h-2"
                        indicatorClassName={
                          autoPayIds.includes(Number(debt.id)) ? 'bg-purple-500' :
                          debt.status === 'paid_off' ? 'bg-green-500' :
                          debt.status === 'active' ? 'bg-yellow-500' :
                          'bg-blue-500'
                        }
                      />
                      <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                        <span>{Math.round(debt.percentage || 0)}% paid</span>
                        <span className="capitalize">{debt.payment_strategy}</span>
                        {autoPayIds.includes(Number(debt.id)) && (
                          <span>Automated</span>
                        )}
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Remaining:</span>
                          <span className="font-medium text-red-600">{formatCurrency(debt.remaining_amount)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Min. Payment:</span>
                          <span className="font-medium">{formatCurrency(debt.minimum_payment)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 pt-4 sm:pt-0 border-t sm:border-t-0 mt-4 sm:mt-0 sm:items-end sm:justify-end w-full sm:w-auto">
                    <div className="hidden sm:flex flex-col gap-1 items-end">
                      <div>{getDebtStatusBadge(debt.status || '')}</div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2 w-full sm:w-auto sticky top-4 self-start">
                      {debt.status !== 'paid_off' && Math.round(debt.percentage || 0) >= 100 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-9 w-full sm:w-auto px-3 hover:bg-primary/5 text-green-700 bg-green-50 border-green-200 justify-center sm:justify-start"
                          onClick={() => handleMarkPaid(debt)}
                        >
                          <CheckCircle className="h-4 w-4" />
                          <span className="ml-2 sm:ml-2">Mark Paid</span>
                        </Button>
                      )}

                      {!autoPayIds.includes(Number(debt.id)) && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-9 w-full sm:w-auto px-3 hover:bg-primary/5 text-primary justify-center sm:justify-start"
                          onClick={() => handleAddPayment(debt)}
                        >
                          <DollarSign className="h-4 w-4" />
                          <span className="ml-2 sm:ml-2">Add Payment</span>
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 w-full sm:w-auto px-3 hover:bg-secondary/10 justify-center sm:justify-start"
                        onClick={() => openEdit(debt)}
                        title="Edit debt"
                      >
                        <Edit className="h-4 w-4" />
                        <span className="ml-2 sm:ml-2">Edit</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 w-full sm:w-auto px-3 hover:bg-destructive/5 justify-center sm:justify-start"
                        onClick={() => handleDelete(debt.id)}
                        title="Delete debt"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                        <span className="ml-2 sm:ml-2">Delete</span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 w-full sm:w-auto px-3 justify-center sm:justify-start"
                        onClick={() => { setDetailsDebt(debt); setDetailsOpen(true) }}
                        aria-label="View details"
                        title="View debt details"
                      >
                        <MoreVertical className="h-4 w-4" />
                        <span className="ml-2 sm:ml-2">Details</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
