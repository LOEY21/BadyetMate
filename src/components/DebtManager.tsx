import React, { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { CurrencyInput } from './ui/currency-input'
import { Label } from './ui/label'
import { Progress } from './ui/progress'
import { Badge } from './ui/badge'
import { Alert, AlertDescription } from './ui/alert'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog'
import { Plus, Edit, Trash2, AlertTriangle, CheckCircle, TrendingUp, Calendar, Target, DollarSign, MoreVertical } from 'lucide-react'
import { formatCurrency } from '../utils/currency'
import { toast } from 'sonner'
import apiClient from '../utils/api'
import { useNotifications } from '../context/NotificationsContext'
import AllDebts from './AllDebts'
import { IncomeBalanceSummary } from './IncomeBalanceSummary'
import { BudgetRecentTransactions } from './BudgetManager'
import { useTransactions } from '../context/TransactionsContext'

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
  start_date?: string
  end_date?: string
  is_active?: boolean
  recent_payments?: { id: number; amount: number; payment_date: string }[]
}

export function DebtManager({ onNavigateToTransactions }: { onNavigateToTransactions?: () => void }) {
  const [debts, setDebts] = useState<Debt[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null)
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false)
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

  useEffect(() => {
    const computed = computePayoffDate(
      formData.payment_start_date,
      formData.payment_period,
      parseInt(formData.payment_interval_count || '1'),
      parseFloat((formData.remaining_amount || formData.total_amount || '0') as string),
      parseFloat(formData.minimum_payment || '0')
    )
    if (!editingDebt) {
      setFormData((prev) => ({ ...prev, due_date: computed || '' }))
    }
  }, [formData.payment_start_date, formData.payment_period, formData.payment_interval_count, formData.remaining_amount, formData.total_amount, formData.minimum_payment, editingDebt])
  
  const [debtWarning, setDebtWarning] = useState<{ show: boolean; message: string; onConfirm?: () => void }>({ show: false, message: '' })
  const [debtExceededWarning, setDebtExceededWarning] = useState<{ show: boolean; debt: Debt | null }>({ show: false, debt: null })
  
  const [seeAllOpen, setSeeAllOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [detailsDebt, setDetailsDebt] = useState<Debt | null>(null)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paymentDebt, setPaymentDebt] = useState<Debt | null>(null)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [proceedSave, setProceedSave] = useState(false)
  const { addNotification } = useNotifications()
  const scrollYRef = useRef<number>(0)
  
  const { transactions, refreshTransactions, addTransaction } = useTransactions()
  const [autoPayIds, setAutoPayIds] = useState<number[]>([])
  const isEditingAutomated = !!(editingDebt && autoPayIds.includes(Number(editingDebt.id)))

  useEffect(() => {
    const init = async () => {
      await loadDebts()
      try {
        const prefs = await apiClient.getPreferences()
        const data = (prefs as any)?.preferences || (prefs as any)?.data || {}
        const ids = Array.isArray((data as any).autoPayDebtIds) ? (data as any).autoPayDebtIds.map((x: any) => Number(x)).filter((x: number) => !Number.isNaN(x)) : []
        setAutoPayIds(ids)
      } catch {}
    }
    init()
  }, [])

  const loadDebts = async () => {
    setIsLoading(true)
    try {
      const response = await apiClient.getDebts()
      if (response && (response as any).success) {
        const items = (response as any).debts || (response as any).data || []
        setDebts(items)
      }
    } catch (error) {
      console.error('Failed to load debts:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    const now = new Date()
    debts.forEach((d) => {
      if (d.status !== 'active') return
      if (!d.due_date) return
      const due = new Date(d.due_date)
      const diffDays = Math.ceil((due.getTime() - now.getTime()) / 86400000)
      if (diffDays <= 7 && diffDays >= 0) {
        const key = `debt_warn_${d.id}_${due.toISOString().slice(0,10)}`
        try {
          const flagged = localStorage.getItem(key)
          if (!flagged) {
            addNotification({ title: 'Upcoming debt due', message: `${d.name} • due in ${diffDays} day(s)`, feature: 'debt', type: 'warning' })
            localStorage.setItem(key, '1')
          }
        } catch {}
      }
      if (diffDays < 0 && d.remaining_amount > 0) {
        const key = `debt_overdue_${d.id}_${now.toISOString().slice(0,10)}`
        try {
          const flagged = localStorage.getItem(key)
          if (!flagged) {
            addNotification({ title: 'Debt overdue', message: `${d.name}`, feature: 'debt', type: 'warning' })
            localStorage.setItem(key, '1')
          }
        } catch {}
      }
    })
  }, [debts])

  const handleCloseDialog = () => {
    setIsAddDialogOpen(false)
    setEditingDebt(null)
    setIsScheduleDialogOpen(false)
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
  }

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

  const computeOccurrenceDates = (startDateStr: string | undefined, endDateStr: string | undefined, period: string | undefined, intv: number = 1) => {
    if (!startDateStr || !endDateStr) return []
    try {
      const start = new Date(startDateStr + 'T00:00:00')
      const end = new Date(endDateStr + 'T00:00:00')
      const dates: string[] = []
      const interval = Math.max(1, Number(intv || 1))
      const cur = new Date(start)
      while (cur.getTime() <= end.getTime()) {
        dates.push(cur.toISOString().slice(0, 10))
        if (period === 'daily') {
          cur.setDate(cur.getDate() + interval)
        } else if (period === 'weekly') {
          cur.setDate(cur.getDate() + interval * 7)
        } else if (period === 'monthly') {
          cur.setMonth(cur.getMonth() + interval)
        } else if (period === 'yearly') {
          cur.setFullYear(cur.getFullYear() + interval)
        } else {
          break
        }
      }
      return dates
    } catch {
      return []
    }
  }

  const reconcilePaymentsForScheduleChange = async (debtId: number, newStart: string, newEnd: string, period: string, intv: number) => {
    try {
      const res = await apiClient.getDebts()
      const items: any[] = (res as any)?.debts || (res as any)?.data || []
      const debt = items.find((d: any) => Number(d?.id) === Number(debtId))
      if (!debt) return
      const occ = computeOccurrenceDates(newStart, newEnd, period, intv)
      const occSet = new Set(occ)
      const payments: any[] = Array.isArray(debt?.recent_payments) ? debt.recent_payments : []
      const toDelete = payments.filter((p: any) => {
        const pd = String((p?.payment_date || '')).slice(0,10)
        return pd && !occSet.has(pd)
      })
      for (const p of toDelete) {
        const pid = Number(p?.id)
        const amt = Number(p?.amount || 0)
        if (!Number.isFinite(pid) || pid <= 0) continue
        try { await apiClient.deleteDebtPayment(pid) } catch {}
        setDebts((prev) => prev.map((d) => {
          if (Number(d.id) !== Number(debtId)) return d
          const newRemaining = (d.remaining_amount || 0) + amt
          const newPercentage = (d.total_amount || 0) > 0 ? (((d.total_amount || 0) - newRemaining) / (d.total_amount || 1)) * 100 : (d.percentage || 0)
          const updatedPayments = (Array.isArray(d.recent_payments) ? d.recent_payments : []).filter((x: any) => Number(x?.id) !== pid)
          return { ...d, remaining_amount: newRemaining, percentage: newPercentage, recent_payments: updatedPayments }
        }))
      }
      try { await refreshTransactions() } catch {}
    } catch {}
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
        const occDates = computeOccurrenceDates(start, end, period, intv)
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
          setDebts((prevDebts) => prevDebts.map((x) => x.id === id ? { ...x, remaining_amount: newRemaining, percentage: newPercentage, recent_payments: Array.isArray(x.recent_payments) ? [((paymentRes as any)?.payment || null), ...x.recent_payments] : [((paymentRes as any)?.payment || null)].filter(Boolean) } : x))
        }
        hasTxnInCycle = true
      } catch {}
      await refreshTransactions()
    } catch {}
  }

  const handleSubmit = async (e?: any) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    try {
      const autoDue = computePayoffDate(
        formData.payment_start_date,
        formData.payment_period,
        Math.max(1, parseInt(formData.payment_interval_count || '1')),
        parseFloat(formData.remaining_amount || formData.total_amount),
        parseFloat(formData.minimum_payment || '0')
      )
      const finalDue = formData.due_date || autoDue || ''
      if (!finalDue) {
        toast.error('Due date is required')
        return
      }
      if (formData.payment_mode === 'automated') {
        const period = String(formData.payment_period)
        const intv = Math.max(1, parseInt(formData.payment_interval_count || '1'))
        const startStr = formData.payment_start_date || ''
        const dueStr = finalDue
        const minPay = parseFloat(formData.minimum_payment || '0')
        const remaining = parseFloat(formData.remaining_amount || formData.total_amount)
        if (period === 'daily' && startStr && dueStr && !proceedSave) {
          const occ = computeOccurrenceDates(startStr, dueStr, period, intv).length
          const expected = occ * minPay
          if (Number.isFinite(expected) && Number.isFinite(remaining) && expected !== remaining) {
            setDebtWarning({ show: true, message: `The selected schedule will total ${formatCurrency(expected)}, which differs from the remaining ${formatCurrency(remaining)}. Proceed?`, onConfirm: () => { setProceedSave(true); setDebtWarning({ show: false, message: '' }) ; handleSubmit() } })
            return
          }
        }
        if (period === 'monthly' && startStr && dueStr && !proceedSave) {
          const occDates = computeOccurrenceDates(startStr, dueStr, 'monthly', intv)
          const expected = occDates.length * minPay
          if (Number.isFinite(expected) && Number.isFinite(remaining) && expected !== remaining) {
            setDebtWarning({ show: true, message: `Monthly schedule total is ${formatCurrency(expected)}, which differs from remaining ${formatCurrency(remaining)}. Proceed?`, onConfirm: () => { setProceedSave(true); setDebtWarning({ show: false, message: '' }); handleSubmit() } })
            return
          }
          const start = new Date(startStr + 'T00:00:00')
          const due = new Date(dueStr + 'T00:00:00')
          const noOccurrences = occDates.length === 0
          const startAfterDue = start.getTime() > due.getTime()
          const dayConflict = start.getDate() > due.getDate() && intv === 1
          if (noOccurrences || startAfterDue || dayConflict) {
            const reason = startAfterDue ? 'start date is after due date' : dayConflict ? 'start day-of-month is after due day' : 'no payment occurrences are generated'
            setDebtWarning({ show: true, message: `Monthly schedule conflict: ${reason}. Adjust the start/due dates or interval.` })
            return
          }
        }
      }
      if (editingDebt) {
        const payload: any = {
          name: formData.name,
          creditor: formData.creditor || undefined,
          total_amount: parseFloat(formData.total_amount),
          remaining_amount: parseFloat(formData.remaining_amount || formData.total_amount),
          interest_rate: parseFloat(formData.interest_rate),
          minimum_payment: parseFloat(formData.minimum_payment),
          due_date: finalDue,
          payment_strategy: formData.payment_strategy
        }
        
        const previous = debts
        setDebts((ds) => ds.map((d) => (d.id === editingDebt.id ? { ...d, ...payload } : d)))
        
        const response = await apiClient.updateDebt(editingDebt.id, payload)
        if (response.success) {
          const updated = (response as any).debt || null
          if (updated) {
            setDebts((ds) => ds.map((d) => (d.id === editingDebt.id ? { ...d, ...updated } : d)))
          }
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
            if (!(autoPayIds.includes(id))) {
              periods[String(id)] = formData.payment_period
            }
            starts[String(id)] = formData.payment_start_date || new Date().toISOString().slice(0,10)
            intervals[String(id)] = Math.max(1, parseInt(formData.payment_interval_count || '1'))
            await apiClient.savePreferences({ ...(data || {}), autoPayDebtIds: ids, debtPeriods: periods, debtStartDates: starts, customDebtIntervals: intervals })
            setAutoPayIds(ids)
          } catch {}
          if (formData.payment_mode === 'automated' && updated) {
            const todayStr = new Date().toISOString().slice(0,10)
            const endBound = updated?.due_date ? (new Date(updated.due_date).toISOString().slice(0,10)) : todayStr
            const end = (new Date(todayStr) < new Date(endBound)) ? todayStr : endBound
            await reconcilePaymentsForScheduleChange(updated.id, (formData.payment_start_date || todayStr), end, formData.payment_period, Math.max(1, parseInt(formData.payment_interval_count || '1')))
          }
          toast.success('Debt updated successfully!')
          addNotification({ title: 'Debt updated', message: `${editingDebt.name} • Min ₱${formatCurrency(parseFloat(formData.minimum_payment))}`, feature: 'debt', type: 'success' })
          setProceedSave(false)
          try { await loadDebts() } catch {}
          try { await refreshTransactions() } catch {}
        } else {
          setDebts(previous)
          toast.error((response as any).error || 'Failed to update debt')
        }
      } else {
        const createPayload: any = {
          name: formData.name,
          creditor: formData.creditor || undefined,
          total_amount: parseFloat(formData.total_amount),
          remaining_amount: parseFloat(formData.remaining_amount || formData.total_amount),
          interest_rate: parseFloat(formData.interest_rate),
          minimum_payment: parseFloat(formData.minimum_payment),
          due_date: finalDue,
          payment_strategy: formData.payment_strategy
        }

        

        const tempId = -Date.now()
        const optimistic: any = {
          id: tempId,
          name: createPayload.name,
          creditor: createPayload.creditor,
          total_amount: createPayload.total_amount,
          remaining_amount: createPayload.remaining_amount,
          interest_rate: createPayload.interest_rate,
          minimum_payment: createPayload.minimum_payment,
          due_date: createPayload.due_date,
          payment_strategy: createPayload.payment_strategy,
          status: 'active',
          percentage: 0,
          is_active: true
        }
        setDebts((ds) => [optimistic, ...ds])
        
        const response = await apiClient.createDebt(createPayload)
        if (response.success) {
          const created = (response as any).debt || null
          if (created) {
            setDebts((ds) => ds.map((d) => (d.id === tempId ? { ...created } : d)))
            try {
              const prefs = await apiClient.getPreferences()
              const data = (prefs as any)?.preferences || (prefs as any)?.data || {}
              let ids: number[] = Array.isArray((data as any).autoPayDebtIds) ? (data as any).autoPayDebtIds.map((x: any) => Number(x)).filter((x: number) => !Number.isNaN(x)) : []
              const id = Number((created as any).id)
              if (formData.payment_mode === 'automated') {
                if (!ids.includes(id)) ids.push(id)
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
            if (formData.payment_mode === 'automated') {
              const todayStr = new Date().toISOString().slice(0,10)
              const endBound = created?.due_date ? (new Date(created.due_date).toISOString().slice(0,10)) : todayStr
              const end = (new Date(todayStr) < new Date(endBound)) ? todayStr : endBound
              await reconcilePaymentsForScheduleChange(Number((created as any).id), (formData.payment_start_date || todayStr), end, formData.payment_period, Math.max(1, parseInt(formData.payment_interval_count || '1')))
              await createAutoPaymentIfNeeded(created, formData.payment_start_date, formData.payment_period, parseInt(formData.payment_interval_count || '1'))
            }
          }
          toast.success('Debt created successfully!')
          addNotification({ title: 'Debt created', message: `${createPayload.name} • Total ₱${formatCurrency(createPayload.total_amount)}`, feature: 'debt', type: 'success' })
          setProceedSave(false)
          try { await loadDebts() } catch {}
          try { await refreshTransactions() } catch {}
        } else {
          setDebts((ds) => ds.filter((d) => d.id !== tempId))
          toast.error((response as any).error || 'Failed to create debt')
        }
      }

      handleCloseDialog()
    } catch (error) {
      toast.error('An error occurred')
      console.error('Debt error:', error)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this debt?')) return
    try {
      const prevY = window.scrollY
      const previous = debts
      setDebts((xs) => xs.filter((d) => d.id !== id))
      
      const response = await apiClient.deleteDebt(id)
      if (response.success) {
        toast.success('Debt deleted successfully!')
        addNotification({ title: 'Debt deleted', message: `Debt removed`, feature: 'debt', type: 'warning' })
        // Refresh transactions to remove any transactions tied to the deleted debt
        await refreshTransactions()
      } else {
        toast.error((response as any).error || 'Failed to delete debt')
        setDebts(previous)
      }
      requestAnimationFrame(() => window.scrollTo(0, prevY))
    } catch (error) {
      toast.error('An error occurred')
      console.error('Delete error:', error)
      setDebts((xs) => xs)
    }
  }

  const handleEdit = async (debt: Debt) => {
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
        const updated = (response as any).debt || null
        if (updated) setDebts((ds) => ds.map((d) => (d.id === debt.id ? { ...d, ...updated } : d)))
        toast.success('Debt marked as paid off')
        addNotification({ title: 'Debt paid off', message: `${debt.name}`, feature: 'debt', type: 'success' })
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
      const previous = debts
      const response = await apiClient.addDebtPayment({ debt_id: paymentDebt.id, amount, payment_date: new Date().toISOString().slice(0,10) })
      if (response && (response as any).success) {
        const payment = (response as any).payment || null
        const newRemaining = Number((response as any).new_remaining || Math.max(0, paymentDebt.remaining_amount - amount))
        setDebts((ds) => ds.map((d) => {
          if (d.id !== paymentDebt.id) return d
          const nextPercentage = d.total_amount > 0 ? ((d.total_amount - newRemaining) / d.total_amount) * 100 : d.percentage
          const recent = Array.isArray(d.recent_payments) ? [payment, ...d.recent_payments] : [payment]
          return { ...d, remaining_amount: newRemaining, percentage: nextPercentage, recent_payments: recent }
        }))
        
        // Create a transaction record for the debt payment
        try {
          await addTransaction({
            amount,
            type: 'expense',
            description: `Debt payment to ${paymentDebt.name}`,
            date: new Date().toISOString(),
            // @ts-ignore
            debt_id: paymentDebt.id
          } as any)
        } catch (err) {
          console.error('Failed to create transaction record', err)
          // Don't fail the payment if transaction creation fails
        }
        
        toast.success(`Payment of ${formatCurrency(amount)} recorded!`)
        addNotification({ title: 'Debt payment recorded', message: `${paymentDebt.name} • ₱${formatCurrency(amount)}`, feature: 'debt', type: 'success' })
        setPaymentOpen(false)
        setPaymentDebt(null)
        setPaymentAmount('')
      } else {
        setDebts(previous)
        toast.error((response as any).error || 'Failed to record payment')
      }
    } catch (error) {
      toast.error('An error occurred while recording payment')
    }
  }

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

  const totalDebt = debts.reduce((sum, d) => sum + d.remaining_amount, 0)
  const totalPaid = debts.reduce((sum, d) => sum + (d.total_amount - d.remaining_amount), 0)
  const activeCount = debts.filter(d => d.status === 'active').length
  const paidOffCount = debts.filter(d => d.status === 'paid_off').length

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading debts...</div>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold">Debt Manager</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Track and manage your debts</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                onClick={() => setEditingDebt(null)}
                className="w-full sm:w-auto"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Debt
              </Button>
            </DialogTrigger>
              <DialogContent className="sm:max-w-[600px] w-full max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingDebt ? 'Edit Debt' : 'Create New Debt'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Debt Name</Label>
                  <Input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Credit Card"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Creditor (Optional)</Label>
                  <Input
                    type="text"
                    value={formData.creditor}
                    onChange={(e) => setFormData({ ...formData, creditor: e.target.value })}
                    placeholder="e.g., Bank Name"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Total Amount (₱)</Label>
                  <CurrencyInput
                    value={formData.total_amount}
                    onChange={(formatted, numericValue) => setFormData({ ...formData, total_amount: numericValue.toString() })}
                    placeholder="0.00"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Remaining Amount (₱)</Label>
                  <CurrencyInput
                    value={formData.remaining_amount}
                    onChange={(formatted, numericValue) => setFormData({ ...formData, remaining_amount: numericValue.toString() })}
                    placeholder="0.00"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Interest Rate (%)</Label>
                  <CurrencyInput
                    value={formData.interest_rate}
                    onChange={(formatted, numericValue) => setFormData({ ...formData, interest_rate: numericValue.toString() })}
                    placeholder="0.00"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Minimum Payment (₱)</Label>
                  <CurrencyInput
                    value={formData.minimum_payment}
                    onChange={(formatted, numericValue) => setFormData({ ...formData, minimum_payment: numericValue.toString() })}
                    placeholder="0.00"
                    required
                  />
                </div>

                {formData.payment_mode === 'manual' && (
                  <div className="space-y-2">
                    <Label>Due Date</Label>
                    <Input
                      type="date"
                      value={formData.due_date}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                      required
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Payment Strategy</Label>
                  <Select
                    value={formData.payment_strategy}
                    onValueChange={(value: 'snowball' | 'avalanche' | 'custom') =>
                      setFormData({ ...formData, payment_strategy: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="snowball">Snowball (Smallest First)</SelectItem>
                      <SelectItem value="avalanche">Avalanche (Highest Interest)</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Payment Mode</Label>
                  <div className="flex gap-2">
                    <Select value={formData.payment_mode} onValueChange={(value: 'manual' | 'automated') => setFormData({ ...formData, payment_mode: value })}>
                      <SelectTrigger>
                        <SelectValue />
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

                <div className="flex gap-2 justify-end pt-4 sticky bottom-0 bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/60 py-3">
                  <Button type="button" variant="outline" onClick={handleCloseDialog}>Cancel</Button>
                  <Button type="submit">{editingDebt ? 'Update' : 'Create'} Debt</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Button variant="outline" onClick={() => setSeeAllOpen(true)}>See all</Button>
        </div>
      </div>

      {/* Income & Balance Summary */}
      <IncomeBalanceSummary />

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <Card className="group hover:shadow-md transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Target className="h-5 w-5 text-red-500" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-muted-foreground">Total Debt</p>
                <p className="text-lg sm:text-xl font-semibold text-red-600">{formatCurrency(totalDebt)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-md transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center group-hover:scale-105 transition-transform">
                <TrendingUp className="h-5 w-5 text-green-500" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-muted-foreground">Total Paid</p>
                <p className="text-lg sm:text-xl font-semibold text-green-600">{formatCurrency(totalPaid)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-md transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center group-hover:scale-105 transition-transform">
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-muted-foreground">Active Debts</p>
                <p className="text-lg sm:text-xl font-semibold text-yellow-600">{activeCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-md transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center group-hover:scale-105 transition-transform">
                <CheckCircle className="h-5 w-5 text-green-500" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-muted-foreground">Paid Off</p>
                <p className="text-lg sm:text-xl font-semibold text-green-600">{paidOffCount}/{debts.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Preview Box - show up to 3 debts */}
      <div className="space-y-4">
        <Card>
          <CardHeader className="flex items-center justify-between pb-2">
            <div>
              <CardTitle>Debts</CardTitle>
              <p className="text-sm text-muted-foreground">Recent debts (preview)</p>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3">
              {debts.slice(0, 2).map((debt) => (
                <div key={debt.id} className="p-4 rounded-lg border border-border bg-card hover:border-primary/40 shadow-sm hover:shadow transition-all">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex gap-4">
                        <div
                          className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform hover:scale-105 ring-1 ring-border/70 bg-red-100/50"
                        >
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
                          className="h-2 bg-muted" 
                          indicatorClassName={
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
                        {Array.isArray(debt.recent_payments) && debt.recent_payments.length > 0 && (
                          (() => {
                            // Filter out any falsy entries to avoid runtime errors when API returns nulls
                            const recent = (debt.recent_payments || []).filter(Boolean).slice(0, 2)
                            return (
                              <div className="mt-2 space-y-1">
                                {recent.map((p: any, idx: number) => (
                                  <div key={p?.id ?? `p-${idx}`} className="flex items-center justify-between gap-2 rounded border border-border/50 px-2 py-1">
                                    <div className="min-w-0 flex-1">
                                      <div className="text-xs font-medium truncate">Debt Payment</div>
                                      <div className="text-[10px] text-muted-foreground">{p?.payment_date ? new Date(p.payment_date).toLocaleDateString() : '-'}</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <div className={`text-xs text-red-600`}>-{formatCurrency(Number(p?.amount || 0))}</div>
                                      {!autoPayIds.includes(Number(debt.id)) && (
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          className="h-7 px-2 text-xs"
                                          onClick={async () => {
                                            try {
                                              const proceed = confirm('This will delete the payment and remove it from transaction history. Continue?')
                                              if (!proceed) return
                                              const res = await apiClient.deleteDebtPayment(Number(p?.id))
                                              if (res && (res as any).success) {
                                                setDebts((prev) => prev.map((d) => {
                                                  if (d.id !== debt.id) return d
                                                  const amt = Number(p?.amount || 0)
                                                  const newRemaining = (d.remaining_amount || 0) + amt
                                                  const newPercentage = (d.total_amount || 0) > 0 ? (((d.total_amount || 0) - newRemaining) / (d.total_amount || 1)) * 100 : d.percentage
                                                  const updatedPayments = (d.recent_payments || []).filter((x: any) => Number(x?.id) !== Number(p?.id))
                                                  return { ...d, remaining_amount: newRemaining, percentage: newPercentage, status: 'active', recent_payments: updatedPayments }
                                                }))
                                                toast('Payment undone')
                                              } else {
                                                toast.error('Could not undo')
                                              }
                                            } catch (err) {
                                              toast.error('Could not undo')
                                            }
                                          }}
                                        >
                                          Undo
                                        </Button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )
                          })()
                        )}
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
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-9 w-full sm:w-auto px-3 hover:bg-secondary/10 justify-center sm:justify-start"
                          onClick={() => handleEdit(debt)}
                          title="Edit debt"
                        >
                          <Edit className="h-4 w-4" />
                          <span className="ml-2 sm:ml-2">Edit</span>
                        </Button>

                        <Button
                          type="button"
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
                          aria-label="More options"
                          title="View debt details"
                        >
                          <MoreVertical className="h-4 w-4" />
                          <span className="ml-2 sm:ml-2">Details</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end pt-3">
              <Button type="button" variant="ghost" size="sm" onClick={() => setSeeAllOpen(true)}>See all</Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Debt details dialog */}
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
                <div className="text-sm font-medium">
                  {formatCurrency((detailsDebt.total_amount || 0) - (detailsDebt.remaining_amount || 0))}
                </div>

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
                <Select value={formData.payment_period} onValueChange={(value: 'daily' | 'weekly' | 'monthly' | 'yearly') => setFormData({ ...formData, payment_period: value })} disabled={isEditingAutomated}>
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
                {isEditingAutomated && (
                  <div className="text-xs text-muted-foreground">Period is locked for automated debts.</div>
                )}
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
              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  required
                />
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

      {/* See all modal */}
      <Dialog open={seeAllOpen} onOpenChange={setSeeAllOpen}>
        <DialogContent>
          <AllDebts onClose={() => setSeeAllOpen(false)} />
        </DialogContent>
      </Dialog>

      {/* Debt Warning Dialog */}
  <AlertDialog open={debtWarning.show} onOpenChange={(open: boolean) => { if (!open) setDebtWarning({ show: false, message: '' }) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              Debt Warning
            </AlertDialogTitle>
            <AlertDialogDescription>
              {debtWarning?.message}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDebtWarning({ show: false, message: '' })}>
              Close
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Debt Exceeded Warning Dialog */}
  <AlertDialog open={debtExceededWarning.show} onOpenChange={(open: boolean) => { if (!open) setDebtExceededWarning({ show: false, debt: null }) }}>
        <AlertDialogContent className="dark:bg-slate-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-yellow-500 dark:text-yellow-400">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              Debt Alert
            </AlertDialogTitle>
          </AlertDialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-dark dark:bg-slate-800 rounded-lg border border-border">
              <p className="text-sm text-red-600 dark:text-red-500 mb-3">
                This debt requires immediate attention.
              </p>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogAction 
              onClick={() => setDebtExceededWarning({ show: false, debt: null })}
              className="dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Recent transactions for Debt Manager */}
      <div className="pt-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg mb-2">Recent transactions</h3>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onNavigateToTransactions}>See all transactions</Button>
          </div>
        </div>
        <BudgetRecentTransactions
          onSeeAll={onNavigateToTransactions}
          remoteTransactions={transactions}
          filterByGoal={false}
          filterByDebt={true}
        />
      </div>
    </div>
  )
}

export default DebtManager
