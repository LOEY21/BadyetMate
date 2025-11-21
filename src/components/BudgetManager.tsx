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
import { Plus, Edit, Trash2, AlertTriangle, CheckCircle, TrendingUp, Calendar, Target, Heart, Film, GraduationCap, ShoppingCart, Utensils, Plane, Home, Gift, Music, Video, DollarSign, MoreVertical } from 'lucide-react'
import RecentTransactions from './RecentTransactions'
import DailyTransactionsView from './DailyTransactionsView'
import { IncomeBalanceSummary } from './IncomeBalanceSummary'
import { useTransactions } from '../context/TransactionsContext'
import { useIncome } from '../context/IncomeContext'
import { formatCurrency } from '../utils/currency'
import { toast } from 'sonner'
import apiClient from '../utils/api'
import AllBudgets from './AllBudgets'
import { useNotifications } from '../context/NotificationsContext'

interface Budget {
  id: number
  category_id: number
  category_name: string
  category_icon?: string
  category_color?: string
  amount: number
  spent: number
  period: 'weekly' | 'monthly' | 'yearly' | 'monthly'
  start_date: string
  end_date: string
  status?: string
  is_active?: boolean
  percentage?: number
  remaining?: number
}

export function BudgetManager({ onNavigateToTransactions }: { onNavigateToTransactions?: () => void }) {
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)
  const [formData, setFormData] = useState({ category_id: '', amount: '', period: 'monthly' as 'daily' | 'weekly' | 'monthly' | 'yearly', start_date: new Date().toISOString().slice(0,10), deduction_mode: 'manual' as 'manual' | 'automated', interval_count: '1' })
  const [customCategoryName, setCustomCategoryName] = useState('')
  const [recentlyReset, setRecentlyReset] = useState<Record<number, boolean>>({})
  const { addNotification } = useNotifications()

  // transaction-specific dialog
  const [txnDialogOpen, setTxnDialogOpen] = useState(false)
  const [txnBudget, setTxnBudget] = useState<Budget | null>(null)
  const [txnForm, setTxnForm] = useState({ amount: '', note: '', date: new Date().toISOString() })
  const [budgetWarning, setBudgetWarning] = useState<{ show: boolean; message: string; onConfirm?: () => void }>({ show: false, message: '' })
  const [budgetExceededWarning, setBudgetExceededWarning] = useState<{ show: boolean; budget: Budget | null }>({ show: false, budget: null })

  const [seeAllOpen, setSeeAllOpen] = useState(false)
  const [dailyOpen, setDailyOpen] = useState(false)
  const [dailyDate, setDailyDate] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const scrollYRef = useRef<number>(0)

  const { addTransaction, deleteTransaction, refreshTransactions, version, transactions } = useTransactions()
  const { monthlyIncome } = useIncome()
  const [autoDeductIds, setAutoDeductIds] = useState<number[]>([])

  const computeAllowedMax = (period: string | undefined, income: number) => {
    if (!income || income <= 0) return Infinity
    switch (period) {
      case 'daily':
        return Math.floor(income / 30)
      case 'weekly':
        return Math.floor(income / 4)
      case 'monthly':
        return income
      case 'yearly':
        return income * 12
      default:
        return Infinity
    }
  }

  const computeEndDate = (startDateStr: string | undefined, period: string | undefined) => {
    if (!startDateStr) return undefined
    try {
      // Ensure date-only value becomes a Date at midnight local timezone
      const start = new Date(startDateStr + 'T00:00:00')
      const end = new Date(start)
      const interval = Math.max(1, parseInt(formData.interval_count || '1'))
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
      // Return date-only string YYYY-MM-DD to match server DB DATE/DATETIME expectations
      return end.toISOString().slice(0, 10)
    } catch (err) {
      return undefined
    }
  }

  const createAutoTxnIfNeeded = async (budget: any, startStr?: string) => {
    try {
      const id = Number(budget.id)
      const period = (budget.period || formData.period || 'monthly').toString()
      const start = (startStr || (budget.start_date ? String(budget.start_date).slice(0,10) : formData.start_date || new Date().toISOString().slice(0,10)))
      const end = (budget.end_date ? String(budget.end_date).slice(0,10) : computeEndDate(start, period))
      let hasTxnInCycle = false
      try {
        const txRes = await apiClient.getTransactions({ start_date: start, end_date: end, limit: 100 })
        const items: any[] = (txRes as any).transactions || (txRes as any).data || []
        hasTxnInCycle = items.some((t: any) => Number((t as any).budget_id) === id)
      } catch {}
      if (!hasTxnInCycle) {
        const description = `Automated Budget: ${budget.category_name || 'Budget'}`
        const amt = Number(budget.amount || 0)
        if (amt > 0) {
          await addTransaction({ amount: amt, type: 'expense', description, category_id: Number(budget.category_id) || undefined, budget_id: id, date: new Date().toISOString() })
          await refreshTransactions()
        }
      }
    } catch {}
  }

  // budget details dialog
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [detailsBudget, setDetailsBudget] = useState<Budget | null>(null)

  const loadBudgets = async () => {
    setIsLoading(true)
    try {
      const res = await apiClient.getBudgets()
      if (res && (res as any).success) {
        const items = (res as any).budgets || (res as any).data || []
        setBudgets(items)
      }

      const catRes = await apiClient.getCategories()
      if (catRes && (catRes as any).success) {
        setCategories((catRes as any).data || (catRes as any).categories || [])
      }
    } catch (err) {
      console.error('Failed to load budgets/categories', err)
    } finally {
      setIsLoading(false)
    }
  }

  const getCategoryIcon = (categoryName: string | undefined) => {
    const name = (categoryName || '').toString().toLowerCase()
    if (name.includes('health') || name.includes('care') || name.includes('medical')) return Heart
    if (name.includes('entertain') || name.includes('film') || name.includes('movie')) return Film
    if (name.includes('education') || name.includes('school') || name.includes('grad')) return GraduationCap
    if (name.includes('shop') || name.includes('grocery') || name.includes('shopping')) return ShoppingCart
    if (name.includes('food') || name.includes('dining') || name.includes('restaurant')) return Utensils
    if (name.includes('travel') || name.includes('vacation') || name.includes('flight')) return Plane
    if (name.includes('home') || name.includes('rent') || name.includes('mortgage')) return Home
    if (name.includes('gift') || name.includes('present')) return Gift
    if (name.includes('music') || name.includes('concert')) return Music
    if (name.includes('video') || name.includes('movie') || name.includes('tv')) return Video
    return DollarSign
  }

  useEffect(() => {
    const init = async () => {
      await loadBudgets()
      try {
        const prefs = await apiClient.getPreferences()
        const data = (prefs as any)?.preferences || (prefs as any)?.data || {}
        const ids = Array.isArray((data as any).autoDeductBudgetIds) ? (data as any).autoDeductBudgetIds.map((x: any) => Number(x)).filter((x: number) => !Number.isNaN(x)) : []
        setAutoDeductIds(ids)
      } catch {}
    }
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Recompute budget totals when transactions change so UI reflects additions immediately
  useEffect(() => {
    if (!transactions || transactions.length === 0 || budgets.length === 0) return
    // Build a map of spent amounts per budget id
    const spentMap: Record<number, number> = {}
    for (const t of transactions) {
      const bid = typeof (t as any).budget_id !== 'undefined' && (t as any).budget_id !== null ? Number((t as any).budget_id) : undefined
      if (!bid) continue
      // Only consider expenses for spent totals
      if ((t as any).type === 'expense') {
        spentMap[bid] = (spentMap[bid] || 0) + (Number((t as any).amount) || 0)
      }
    }

    setBudgets((prev) => prev.map((b) => {
      const bid = Number(b.id)
      const newSpent = spentMap[bid] ?? (b.spent || 0)
      const newRemaining = (b.amount || 0) - newSpent
      const newPercentage = (b.amount || 0) > 0 ? (newSpent / b.amount) * 100 : 0
      const newStatus = newPercentage >= 100 ? 'exceeded' : newPercentage >= 85 ? 'warning' : 'on_track'
      return { ...b, spent: newSpent, remaining: newRemaining, percentage: newPercentage, status: newStatus }
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions])

  const totalBudgeted = budgets.reduce((s, b) => s + (b.amount || 0), 0)
  const totalSpent = budgets.reduce((s, b) => s + (b.spent || 0), 0)
  const totalRemaining = totalBudgeted - totalSpent

  const handleCloseDialog = () => {
    setIsAddDialogOpen(false)
    setEditingBudget(null)
    setFormData({ category_id: '', amount: '', period: 'monthly', start_date: new Date().toISOString().slice(0,10), deduction_mode: 'manual', interval_count: '1' })
  }

  const handleSubmit = async (e?: any) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    try {
      if (editingBudget) {
        const desiredAmount = parseFloat(formData.amount)
        const allowed = computeAllowedMax(formData.period, monthlyIncome)
        const adjusted = desiredAmount > allowed ? allowed : desiredAmount

        const startStr = formData.start_date || undefined
        const endStr = computeEndDate(formData.start_date, formData.period)
        const payload: any = { amount: adjusted, period: formData.period, start_date: startStr, end_date: endStr, interval_count: Math.max(1, parseInt(formData.interval_count || '1')) }
        if (formData.category_id === 'other') {
          payload.category_name = customCategoryName
        } else if (formData.category_id) {
          payload.category_id = parseInt(formData.category_id)
        }

        if (adjusted !== desiredAmount) {
          toast.warning(`Amount exceeds allowed range for ${formData.period}. It was reset to ₱${formatCurrency(adjusted)}.`)
          addNotification({ title: 'Budget amount adjusted', message: `${customCategoryName || found?.name || editingBudget.category_name} • ₱${formatCurrency(adjusted)}`, feature: 'budget', type: 'warning' })
          // show temporary reset marker
          setRecentlyReset((r) => ({ ...r, [editingBudget.id]: true }))
          setTimeout(() => setRecentlyReset((r) => { const c = { ...r }; delete c[editingBudget.id]; return c }), 6000)
        }

        // optimistic update
        const previous = budgets
        setBudgets((bs) => bs.map((b) => (b.id === editingBudget.id ? { ...b, ...payload, category_name: payload.category_name ?? b.category_name } : b)))
        const response = await apiClient.updateBudget(editingBudget.id, payload)
        if (response.success) {
          const updated = (response as any).budget || null
          if (updated) {
            setBudgets((bs) => bs.map((b) => (b.id === editingBudget.id ? { ...b, ...updated } : b)))
          }
          try {
            const prefs = await apiClient.getPreferences()
            const data = (prefs as any)?.preferences || (prefs as any)?.data || {}
            let ids: number[] = Array.isArray((data as any).autoDeductBudgetIds) ? (data as any).autoDeductBudgetIds.map((x: any) => Number(x)).filter((x: number) => !Number.isNaN(x)) : []
            const id = editingBudget.id
            if (formData.deduction_mode === 'automated') {
              if (!ids.includes(id)) ids.push(id)
            } else {
              ids = ids.filter((x) => x !== id)
            }
            const intervals = (data as any).customBudgetIntervals || {}
            intervals[String(id)] = Math.max(1, parseInt(formData.interval_count || '1'))
            await apiClient.savePreferences({ ...(data || {}), autoDeductBudgetIds: ids, customBudgetIntervals: intervals })
            setAutoDeductIds(ids)
          } catch {}
          if (formData.deduction_mode === 'automated' && updated) {
            await createAutoTxnIfNeeded(updated, startStr)
          }
          toast.success('Budget updated successfully!')
          addNotification({ title: 'Budget updated', message: `${editingBudget.category_name} • ₱${formatCurrency(payload.amount)}`, feature: 'budget', type: 'success' })
        } else {
          setBudgets(previous)
          toast.error(response.error || 'Failed to update budget')
        }
      } else {
        const desiredAmount = parseFloat(formData.amount)
        const allowed = computeAllowedMax(formData.period, monthlyIncome)
        const adjusted = desiredAmount > allowed ? allowed : desiredAmount

        const startStr = formData.start_date || undefined
        const endStr = computeEndDate(formData.start_date, formData.period)
        const createPayload: any = {
          amount: adjusted,
          period: formData.period,
          start_date: startStr,
          end_date: endStr,
          interval_count: Math.max(1, parseInt(formData.interval_count || '1'))
        }
        if (formData.category_id === 'other') {
          createPayload.category_name = customCategoryName
        } else if (formData.category_id) {
          createPayload.category_id = parseInt(formData.category_id)
        }

        if (adjusted !== desiredAmount) {
          toast.warning(`Amount exceeds allowed range for ${formData.period}. It was reset to ₱${formatCurrency(adjusted)}.`)
        }

        // optimistic insert at top with temp id
        const tempId = -Date.now()
        const optimistic: any = {
          id: tempId,
          category_id: createPayload.category_id,
          category_name: createPayload.category_name || '',
          amount: createPayload.amount,
          spent: 0,
          period: createPayload.period,
          start_date: createPayload.start_date,
          end_date: createPayload.end_date,
          status: 'on_track',
          is_active: true
        }
        setBudgets((bs) => [optimistic, ...bs])

        // mark temp as recently reset if adjusted
        if (adjusted !== desiredAmount) {
          setRecentlyReset((r) => ({ ...r, [tempId]: true }))
          addNotification({ title: 'Budget amount adjusted', message: `${createPayload.category_name || 'Budget'} • ₱${formatCurrency(adjusted)}`, feature: 'budget', type: 'warning' })
        }

        const response = await apiClient.createBudget(createPayload)
        if (response.success) {
          const created = (response as any).budget || null
          if (created) {
            setBudgets((bs) => bs.map((b) => (b.id === tempId ? { ...created } : b)))
            // move recentlyReset flag from tempId to real id
            if (recentlyReset[tempId]) {
              setRecentlyReset((r) => { const copy = { ...r }; delete copy[tempId]; copy[created.id] = true; return copy })
              setTimeout(() => setRecentlyReset((r) => { const c = { ...r }; delete c[created.id]; return c }), 6000)
            }
            try {
              const prefs = await apiClient.getPreferences()
              const data = (prefs as any)?.preferences || (prefs as any)?.data || {}
              let ids: number[] = Array.isArray((data as any).autoDeductBudgetIds) ? (data as any).autoDeductBudgetIds.map((x: any) => Number(x)).filter((x: number) => !Number.isNaN(x)) : []
              if (formData.deduction_mode === 'automated') {
                if (!ids.includes(created.id)) ids.push(created.id)
              }
              const intervals = (data as any).customBudgetIntervals || {}
              intervals[String(created.id)] = Math.max(1, parseInt(formData.interval_count || '1'))
              await apiClient.savePreferences({ ...(data || {}), autoDeductBudgetIds: ids, customBudgetIntervals: intervals })
              setAutoDeductIds(ids)
            } catch {}
            if (formData.deduction_mode === 'automated' && created) {
              await createAutoTxnIfNeeded(created, startStr)
            }
          }
          toast.success('Budget created successfully!')
          addNotification({ title: 'Budget created', message: `${createPayload.category_name || 'Budget'} • ₱${formatCurrency(createPayload.amount)}`, feature: 'budget', type: 'success' })
        } else {
          setBudgets((bs) => bs.filter((b) => b.id !== tempId))
          // clear temp flag
          setRecentlyReset((r) => { const c = { ...r }; delete c[tempId]; return c })
          toast.error(response.error || 'Failed to create budget')
        }
      }

      handleCloseDialog()
    } catch (error) {
      toast.error('An error occurred')
      console.error('Budget error:', error)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this budget?')) return
    try {
      // Preserve scroll and optimistically update UI
      const prevY = window.scrollY
      const previous = budgets
      setBudgets((xs) => xs.filter((b) => b.id !== id))
      const response = await apiClient.deleteBudget(id)
      if (response.success) {
        toast.success('Budget deleted successfully!')
        addNotification({ title: 'Budget deleted', message: `Budget removed`, feature: 'budget', type: 'warning' })
        // Refresh transactions to remove budget-related ones from recent transactions
        await refreshTransactions()
      } else {
        toast.error(response.error || 'Failed to delete budget')
        setBudgets(previous)
      }
      requestAnimationFrame(() => window.scrollTo(0, prevY))
    } catch (error) {
      toast.error('An error occurred')
      console.error('Delete error:', error)
      // rollback on error
      setBudgets((xs) => xs)
    }
  }

  const handleEdit = (budget: Budget) => {
    setEditingBudget(budget)
    const found = categories.find((c) => c.id === budget.category_id)
    if (found) {
      setFormData({ category_id: budget.category_id.toString(), amount: budget.amount.toString(), period: (budget.period as any) || 'monthly', start_date: budget.start_date ? (budget.start_date.slice ? budget.start_date.slice(0,10) : new Date(budget.start_date).toISOString().slice(0,10)) : new Date().toISOString().slice(0,10), deduction_mode: autoDeductIds.includes(budget.id) ? 'automated' : 'manual', interval_count: '1' })
      setCustomCategoryName('')
    } else {
      setFormData({ category_id: 'other', amount: budget.amount.toString(), period: (budget.period as any) || 'monthly', start_date: budget.start_date ? (budget.start_date.slice ? budget.start_date.slice(0,10) : new Date(budget.start_date).toISOString().slice(0,10)) : new Date().toISOString().slice(0,10), deduction_mode: autoDeductIds.includes(budget.id) ? 'automated' : 'manual', interval_count: '1' })
      setCustomCategoryName(budget.category_name || '')
    }
    setIsAddDialogOpen(true)
  }

  const openAddTransaction = (budget: Budget) => {
    if (autoDeductIds.includes(Number(budget.id))) {
      toast.warning('This is an automated budget. Transactions are disabled.')
      return
    }
    // Check if budget is already exceeded
    if (budget.status === 'exceeded') {
      setBudgetExceededWarning({
        show: true,
        budget: budget
      })
      addNotification({ title: 'Budget exceeded', message: `${budget.category_name}`, feature: 'budget', type: 'warning' })
      return
    }
    
    // If budget is not exceeded, show the transaction form
    setTxnBudget(budget)
    setTxnForm({ amount: '', note: '', date: '' })
    setTxnDialogOpen(true)
  }

  const handleAddTransaction = async (payload?: any) => {
    if (payload && typeof payload.preventDefault === 'function') {
      payload.preventDefault()
      payload = undefined
    }
    if (!txnBudget) return
    const raw = payload ? payload.amount : txnForm.amount
    const amount = Number(String(raw).replace(/[^0-9.\\-]+/g, ''))
    if (Number.isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid amount')
      return
    }

    // Check if budget is already exceeded
    if (txnBudget.status === 'exceeded') {
      toast.error('Cannot add transaction: Budget limit exceeded')
      return
    }

    // Check if adding this transaction would exceed the budget
    const newSpent = (txnBudget.spent || 0) + amount
    const newPercentage = (txnBudget.amount || 0) > 0 ? (newSpent / txnBudget.amount) * 100 : 0
    
    if (newPercentage > 100) {
      toast.error(`Cannot add transaction: This would exceed your budget by ₱${formatCurrency(newSpent - txnBudget.amount)}`)
      return
    }

    // Show warning if budget is close to being exceeded (90% or more)
    if (newPercentage >= 90) {
      const remaining = txnBudget.amount - newSpent
      const message = newPercentage >= 95 
        ? `Warning: This transaction will use ${Math.round(newPercentage)}% of your budget. Only ₱${formatCurrency(Math.abs(remaining))} will remain.`
        : `Caution: This transaction will use ${Math.round(newPercentage)}% of your budget.`
      
      setBudgetWarning({
        show: true,
        message,
        onConfirm: () => proceedWithTransaction(amount, payload)
      })
      addNotification({ title: 'Budget near limit', message: `${txnBudget.category_name} • ${Math.round(newPercentage)}% used`, feature: 'budget', type: 'warning' })
      return
    }
    
    // If no warning needed, proceed directly
    await proceedWithTransaction(amount, payload)
  }

  const proceedWithTransaction = async (amount: number, payload?: any) => {
    const previous = budgets.map(b => ({ ...b }))

    // optimistic update
    setBudgets((prev) => prev.map((b) => {
      if (b.id !== txnBudget!.id) return b
      const newSpent = (b.spent || 0) + amount
      const newRemaining = (b.amount || 0) - newSpent
      const newPercentage = (b.amount || 0) > 0 ? (newSpent / b.amount) * 100 : 0
      const newStatus = newPercentage >= 100 ? 'exceeded' : newPercentage >= 85 ? 'warning' : 'on_track'
      return { ...b, spent: newSpent, remaining: newRemaining, percentage: newPercentage, status: newStatus }
    }))

    try {
      const createPayload: any = {
        amount,
        type: 'expense',
        description: payload?.note || txnForm.note || `Expense for ${txnBudget!.category_name}`,
        category_id: txnBudget!.category_id,
        budget_id: txnBudget!.id,
        date: payload?.date || txnForm.date || new Date().toISOString()
      }

      const res = await addTransaction(createPayload)
      if (res.success && res.transaction) {
        const serverTx = res.transaction
        toast.success('Transaction added', {
          action: {
            label: 'Undo',
            onClick: async () => {
              try {
                if (serverTx && (serverTx as any).id) {
                  await deleteTransaction((serverTx as any).id)
                }
                // Locally revert optimistic totals for this budget
                setBudgets((prev) => prev.map((b) => {
                  if (b.id !== txnBudget!.id && b.category_id !== (serverTx as any).category_id) return b
                  const undoAmount = (serverTx as any).amount ?? amount
                  const newSpent = (b.spent || 0) - undoAmount
                  const safeSpent = Math.max(0, newSpent)
                  const newRemaining = (b.amount || 0) - safeSpent
                  const newPercentage = (b.amount || 0) > 0 ? (safeSpent / (b.amount || 1)) * 100 : 0
                  const newStatus = newPercentage >= 100 ? 'exceeded' : newPercentage >= 85 ? 'warning' : 'on_track'
                  return { ...b, spent: safeSpent, remaining: newRemaining, percentage: newPercentage, status: newStatus }
                }))
                toast('Transaction undone')
              } catch (err) {
                console.error('Undo failed', err)
                toast.error('Could not undo')
              }
            }
          }
        })
        addNotification({ title: 'Transaction added to budget', message: `${txnBudget!.category_name} • ₱${formatCurrency(amount)}`, feature: 'budget', type: 'success' })
        // No full reload here; optimistic totals already applied
      } else {
        toast.error((res as any).error || 'Failed to add transaction')
        setBudgets(previous)
      }
    } catch (err) {
      console.error('Add transaction error', err)
      toast.error('An error occurred while adding transaction')
      setBudgets(previous)
    } finally {
      setTxnDialogOpen(false)
      setTxnBudget(null)
    }
  }

  const getBudgetStatusBadge = (status: string) => {
    switch (status) {
      case 'on_track':
        return <Badge className="bg-green-100 text-green-700 border-green-200"><CheckCircle className="h-3 w-3 mr-1" />On Track</Badge>
      case 'warning':
        return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200"><AlertTriangle className="h-3 w-3 mr-1" />Warning</Badge>
      case 'exceeded':
        return <Badge variant="destructive"><AlertTriangle className="h-3 w-3 mr-1" />Exceeded</Badge>
      default:
        return null
    }
  }

  const getCompletedCount = () => budgets.filter(b => b.status === 'on_track').length
  // Compute period summaries (weekly, monthly, yearly)
  const getPeriodSummary = (periodKey: 'weekly' | 'monthly' | 'yearly') => {
    const items = budgets.filter((b) => (b.period || '').toString() === periodKey)
    const total = items.reduce((s, b) => s + (b.amount || 0), 0)
    const spent = items.reduce((s, b) => s + (b.spent || 0), 0)
    const percent = total > 0 ? Math.round((spent / total) * 100) : 0
    const exceededCount = items.filter((b) => b.status === 'exceeded').length
    // find next reset date: prefer end_date if available, else compute from start_date
    const todayTs = new Date().setHours(0,0,0,0)
    const resets = items.map((b) => {
      const ed = b.end_date || computeEndDate(b.start_date, b.period)
      return ed ? new Date(ed + 'T00:00:00').getTime() : undefined
    }).filter(Boolean) as number[]
    // pick the nearest upcoming reset (>= today) or the earliest available
    let nextReset: string | null = null
    if (resets.length > 0) {
      const upcoming = resets.filter((ts) => ts >= todayTs).sort((a,b) => a - b)
      const chosen = upcoming.length > 0 ? upcoming[0] : Math.min(...resets)
      nextReset = new Date(chosen).toISOString().slice(0,10)
    }
    return { items, total, spent, percent, exceededCount, nextReset }
  }

  const weeklySummary = getPeriodSummary('weekly')
  const monthlySummary = getPeriodSummary('monthly')
  const yearlySummary = getPeriodSummary('yearly')

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading budgets...</div>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold">Budget Manager</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Track your spending and stay within budget</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                onClick={() => setEditingBudget(null)}
                className="w-full sm:w-auto"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Budget
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingBudget ? 'Edit Budget' : 'Create New Budget'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={formData.category_id} onValueChange={(value: string) => setFormData({ ...formData, category_id: value })} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id.toString()}>
                          {category.name}
                        </SelectItem>
                      ))}
                      <SelectItem value="other">Other (create custom)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.category_id === 'other' && (
                  <div className="space-y-2">
                    <Label>Custom category name</Label>
                    <Input type="text" value={customCategoryName} onChange={(e) => setCustomCategoryName(e.target.value)} placeholder="e.g. Subscriptions" required />
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Budget Amount (₱)</Label>
                  <CurrencyInput 
                    value={formData.amount} 
                    onChange={(formatted, numericValue) => setFormData({ ...formData, amount: numericValue.toString() })} 
                    placeholder="0.00" 
                    required 
                  />
                </div>

                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Input type="date" value={formData.start_date} onChange={(e) => setFormData({ ...formData, start_date: e.target.value })} required />
                </div>

              <div className="space-y-2">
                <Label>Period</Label>
                <Select value={formData.period} onValueChange={(value: 'daily' | 'weekly' | 'monthly' | 'yearly') => setFormData({ ...formData, period: value })}>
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
                <Input type="number" value={formData.interval_count} onChange={(e) => setFormData({ ...formData, interval_count: e.target.value })} placeholder="e.g. 1" min={1} required />
                <div className="text-xs text-muted-foreground">
                  {formData.period === 'daily' && 'Every N days'}
                  {formData.period === 'weekly' && 'Every N weeks'}
                  {formData.period === 'monthly' && 'Every N months'}
                  {formData.period === 'yearly' && 'Every N years'}
                </div>
              </div>

                <div className="space-y-2">
                  <Label>Budget Type</Label>
                  <Select value={formData.deduction_mode} onValueChange={(value: 'manual' | 'automated') => setFormData({ ...formData, deduction_mode: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="automated">Automated (auto-deduct from income)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-2 justify-end pt-4">
                  <Button type="button" variant="outline" onClick={handleCloseDialog}>Cancel</Button>
                  <Button type="submit">{editingBudget ? 'Update' : 'Create'} Budget</Button>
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
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Target className="h-5 w-5 text-primary" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-muted-foreground">Total Budget</p>
                <p className="text-lg sm:text-xl font-semibold text-primary">{formatCurrency(totalBudgeted)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-md transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center group-hover:scale-105 transition-transform">
                <TrendingUp className="h-5 w-5 text-red-500" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-muted-foreground">Total Spent</p>
                <p className="text-lg sm:text-xl font-semibold text-red-600">{formatCurrency(totalSpent)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-md transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform ${totalRemaining >= 0 ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                <Calendar className={`h-5 w-5 ${totalRemaining >= 0 ? 'text-green-500' : 'text-red-500'}`} />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-muted-foreground">Remaining</p>
                <p className={`text-lg sm:text-xl font-semibold ${totalRemaining >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(Math.abs(totalRemaining))}
                </p>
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
                <p className="text-sm font-medium text-muted-foreground">On Track</p>
                <p className="text-lg sm:text-xl font-semibold text-green-600">{getCompletedCount()}/{budgets.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Preview Box - show up to 3 budgets */}
      <div className="space-y-4">
        <Card>
          <CardHeader className="flex items-center justify-between pb-2">
            <div>
              <CardTitle>Budgets</CardTitle>
              <p className="text-sm text-muted-foreground">Recent budgets (preview)</p>
            </div>
            <div className="flex items-center gap-2">
              
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3">
              {budgets.slice(0, 2).map((budget) => (
                <div key={budget.id} className="p-4 rounded-lg border border-border bg-card hover:border-primary/40 shadow-sm hover:shadow transition-all">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex gap-4">
                        <div
                          className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform hover:scale-105 ring-1 ring-border/70"
                          style={{ backgroundColor: budget.category_color ? `${budget.category_color}15` : '#10b98115' }}
                        >
                          {React.createElement(getCategoryIcon(budget.category_name), {
                            className: 'w-6 h-6 text-primary dark:text-white',
                            strokeWidth: 1.5,
                            'aria-hidden': true
                          })}
                        </div>
                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="font-medium text-lg truncate flex items-center gap-2">
                              <span className="truncate">{budget.category_name}</span>
                              {autoDeductIds.includes(budget.id) && (
                                <Badge className="bg-blue-100 text-blue-700 border-blue-200 flex items-center">Automated</Badge>
                              )}
                              {recentlyReset[budget.id] && (
                                <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 flex items-center">
                                  <AlertTriangle className="h-3 w-3 mr-1" />Reset
                                </Badge>
                              )}
                            </div>
                            <div className="sm:hidden">
                              {getBudgetStatusBadge(budget.status || '')}
                            </div>
                          </div>
                          <div className="text-sm text-muted-foreground">{formatCurrency(budget.spent)} of {formatCurrency(budget.amount)}</div>
                        </div>
                      </div>
                      <div className="mt-3 space-y-2">
                        {!autoDeductIds.includes(Number(budget.id)) && (
                          <>
                            <Progress 
                              value={Math.max(0, Math.min(100, budget.amount ? (budget.spent / budget.amount) * 100 : 0))} 
                              className="h-2 bg-muted" 
                              indicatorClassName={
                                budget.status === 'exceeded' ? 'bg-destructive' :
                                budget.status === 'warning' ? 'bg-yellow-500' :
                                'bg-green-500'
                              }
                            />
                            <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                              <span>{Math.round(budget.amount ? (budget.spent / budget.amount) * 100 : 0)}% used</span>
                              <span className="capitalize">{budget.period}</span>
                            </div>
                          </>
                        )}
                        {/* Recent transactions preview for this budget (max 2) */}
                        {(() => {
                          const recentForBudget = (transactions || [])
                            .filter((t: any) => {
                              // Prefer strict match by budget_id when available
                              if (t && typeof t.budget_id !== 'undefined' && t.budget_id !== null) {
                                return t.budget_id === budget.id
                              }
                              // Fallback: match by category, date range, and ensure txn was created after this budget
                              const sameCategory = t.category_id === budget.category_id
                              const tDate = new Date(t.date || t.created_at || 0).getTime()
                              const start = new Date(budget.start_date).getTime()
                              const end = new Date(budget.end_date).getTime()
                              const createdOk = new Date(t.created_at || t.date || 0).getTime() >= new Date((budget as any).created_at || budget.start_date).getTime()
                              return sameCategory && tDate >= start && tDate <= end && createdOk
                            })
                            .sort((a: any, b: any) => {
                              const da = new Date(a.date || a.created_at || 0).getTime()
                              const db = new Date(b.date || b.created_at || 0).getTime()
                              return db - da
                            })
                            .slice(0, 2)
                          if (recentForBudget.length === 0) return null
                          return (
                            <div className="mt-2 space-y-1">
                              {recentForBudget.map((t: any) => (
                                <div key={t.id} className="flex items-center justify-between gap-2 rounded border border-border/50 px-2 py-1">
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-medium truncate">{t.description || 'Transaction'}</div>
                                    <div className="text-[10px] text-muted-foreground">{new Date(t.date || t.created_at).toLocaleDateString()}</div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className={`text-xs ${t.type === 'expense' ? 'text-red-600' : 'text-green-600'}`}>
                                      {t.type === 'expense' ? '-' : '+'}{formatCurrency(t.amount)}
                                    </div>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 px-2 text-xs"
                                      onClick={async () => {
                                        try {
                                          if (t && t.id) {
                                            const proceed = confirm('This will delete the transaction and remove it from transaction history. Continue?')
                                            if (!proceed) return
                                            const ok = await deleteTransaction(t.id)
                                            if (ok) {
                                              // Locally revert totals for this budget
                                              setBudgets((prev) => prev.map((b) => {
                                                if (b.category_id !== t.category_id) return b
                                                const newSpent = (b.spent || 0) - (t.amount || 0)
                                                const safeSpent = Math.max(0, newSpent)
                                                const newRemaining = (b.amount || 0) - safeSpent
                                                const newPercentage = (b.amount || 0) > 0 ? (safeSpent / (b.amount || 1)) * 100 : 0
                                                const newStatus = newPercentage >= 100 ? 'exceeded' : newPercentage >= 85 ? 'warning' : 'on_track'
                                                return { ...b, spent: safeSpent, remaining: newRemaining, percentage: newPercentage, status: newStatus }
                                              }))
                                              toast('Transaction undone')
                                            } else {
                                              toast.error('Could not undo')
                                            }
                                          }
                                        } catch (err) {
                                          console.error('Undo failed', err)
                                          toast.error('Could not undo')
                                        }
                                      }}
                                    >
                                      Undo
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )
                        })()}
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 pt-4 sm:pt-0 border-t sm:border-t-0 mt-4 sm:mt-0 sm:items-end sm:justify-end w-full sm:w-auto">
                      <div className="hidden sm:block">
                        {getBudgetStatusBadge(budget.status || '')}
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2 w-full sm:w-auto">
                        {!autoDeductIds.includes(Number(budget.id)) && (
                          <Button
                            type="button"
                            variant="outline" 
                            size="sm"
                            className="h-9 w-full sm:w-auto px-3 hover:bg-primary/5 text-primary hover:text-primary justify-center sm:justify-start"
                            onClick={() => openAddTransaction(budget)}
                            title="Add transaction"
                          >
                            <Plus className="h-4 w-4" />
                            <span className="ml-2 sm:ml-2">Add</span>
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost" 
                          size="sm"
                          className="h-9 w-full sm:w-auto px-3 hover:bg-secondary/10 justify-center sm:justify-start"
                          onClick={() => handleEdit(budget)}
                          title="Edit budget"
                        >
                          <Edit className="h-4 w-4" />
                          <span className="ml-2 sm:ml-2">Edit</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost" 
                          size="sm"
                          className="h-9 w-full sm:w-auto px-3 hover:bg-destructive/5 justify-center sm:justify-start"
                          onClick={() => handleDelete(budget.id)}
                          title="Delete budget"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                          <span className="ml-2 sm:ml-2">Delete</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-9 w-full sm:w-auto px-3 hover:bg-secondary/10 justify-center sm:justify-start"
                          onClick={() => { setDetailsBudget(budget); setDetailsOpen(true) }}
                          aria-label="More options"
                          title="View budget details"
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

      {/* Add Transaction Dialog */}
      <Dialog open={txnDialogOpen} onOpenChange={setTxnDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Transaction to {txnBudget?.category_name}</DialogTitle>
            {txnBudget && (
              <div className="mt-2">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Budget status:</span>
                  {getBudgetStatusBadge(txnBudget.status || '')}
                </div>
                {txnBudget.status === 'warning' && (
                  <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                    <div className="flex items-center gap-2 text-yellow-800">
                      <AlertTriangle className="h-4 w-4" />
                      <span className="text-sm font-medium">Warning: Budget is almost exceeded!</span>
                    </div>
                    <p className="text-sm text-yellow-700 mt-1">
                      Current usage: {Math.round((txnBudget.spent / txnBudget.amount) * 100)}% of ₱{txnBudget.amount.toLocaleString()}
                    </p>
                  </div>
                )}
                {txnBudget.status === 'exceeded' && (
                  <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md">
                    <div className="flex items-center gap-2 text-red-800">
                      <AlertTriangle className="h-4 w-4" />
                      <span className="text-sm font-medium">Budget exceeded!</span>
                    </div>
                    <p className="text-sm text-red-700 mt-1">
                      This budget has been exceeded. You may not be able to add more transactions.
                    </p>
                  </div>
                )}
              </div>
            )}
          </DialogHeader>
          <form onSubmit={handleAddTransaction} className="space-y-4">
            <div className="space-y-2">
              <Label>Amount (₱)</Label>
              <div className="relative">
                <CurrencyInput 
                  value={txnForm.amount} 
                  onChange={(formatted, numericValue) => setTxnForm({ ...txnForm, amount: numericValue.toString() })} 
                  className={`pr-4 ${
                    txnBudget?.status === 'exceeded' ? 'border-red-500 focus:ring-red-500' :
                    txnBudget?.status === 'warning' ? 'border-yellow-500 focus:ring-yellow-500' : ''
                  }`}
                  placeholder="0.00"
                  required 
                />
                {txnBudget?.status === 'warning' && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                  </div>
                )}
                {txnBudget?.status === 'exceeded' && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                  </div>
                )}
              </div>
              {txnBudget && (
                <div className="text-xs text-muted-foreground">
                  Budget remaining: ₱{(txnBudget.amount - txnBudget.spent).toLocaleString()}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Note (optional)</Label>
              <Input 
                value={txnForm.note} 
                onChange={(e) => setTxnForm({ ...txnForm, note: e.target.value })} 
                placeholder="What's this expense for?"
              />
            </div>

            <div className="space-y-2">
              <Label>Date & Time</Label>
              <Input 
                type="datetime-local" 
                value={txnForm.date.slice(0,16)} 
                onChange={(e) => {
                  const dateObj = new Date(e.target.value)
                  const offset = dateObj.getTimezoneOffset()
                  const adjustedDate = new Date(dateObj.getTime() - offset * 60 * 1000).toISOString()
                  setTxnForm({ ...txnForm, date: adjustedDate })
                }}
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline"
                onClick={() => { setTxnDialogOpen(false); setTxnBudget(null) }}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                variant={txnBudget?.status === 'exceeded' ? 'destructive' : 'default'}
              >
                {txnBudget?.status === 'exceeded' ? 'Budget Exceeded' : 
                 txnBudget?.status === 'warning' ? 'Add Transaction (Warning)' : 
                 'Add Transaction'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Budget details dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Budget Details{detailsBudget?.category_name ? ` - ${detailsBudget.category_name}` : ''}</DialogTitle>
          </DialogHeader>
          {detailsBudget && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="text-sm text-muted-foreground">Category</div>
                <div className="text-sm font-medium">{detailsBudget.category_name || '-'}</div>

                <div className="text-sm text-muted-foreground">Amount</div>
                <div className="text-sm font-medium">{formatCurrency(detailsBudget.amount || 0)}</div>

                <div className="text-sm text-muted-foreground">Spent</div>
                <div className="text-sm font-medium">{formatCurrency(detailsBudget.spent || 0)}</div>

                <div className="text-sm text-muted-foreground">Remaining</div>
                <div className="text-sm font-medium">
                  {formatCurrency((detailsBudget.amount || 0) - (detailsBudget.spent || 0))}
                </div>

                <div className="text-sm text-muted-foreground">Used</div>
                <div className="text-sm font-medium">
                  {Math.round((detailsBudget.amount ? (detailsBudget.spent / detailsBudget.amount) * 100 : 0))}%
                </div>

                <div className="text-sm text-muted-foreground">Period</div>
                <div className="text-sm font-medium capitalize">{detailsBudget.period || '-'}</div>

                <div className="text-sm text-muted-foreground">Start date</div>
                <div className="text-sm font-medium">{detailsBudget.start_date ? new Date(detailsBudget.start_date).toLocaleString() : '-'}</div>

                <div className="text-sm text-muted-foreground">End date</div>
                <div className="text-sm font-medium">{detailsBudget.end_date ? new Date(detailsBudget.end_date).toLocaleString() : '-'}</div>

                <div className="text-sm text-muted-foreground">Status</div>
                <div className="text-sm">{getBudgetStatusBadge(detailsBudget.status || '')}</div>

                <div className="text-sm text-muted-foreground">Active</div>
                <div className="text-sm font-medium">{detailsBudget.is_active ? 'Yes' : 'No'}</div>

                <div className="text-sm text-muted-foreground">Budget ID</div>
                <div className="text-sm font-mono">{detailsBudget.id}</div>
              </div>
              <div className="pt-2">
                <Progress 
                  value={Math.max(0, Math.min(100, detailsBudget.amount ? (detailsBudget.spent / detailsBudget.amount) * 100 : 0))} 
                  className="h-2" 
                  indicatorClassName={
                    detailsBudget.status === 'exceeded' ? 'bg-destructive' :
                    detailsBudget.status === 'warning' ? 'bg-yellow-500' :
                    'bg-green-500'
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

      {/* Recent transactions for context */}
      <div className="pt-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg mb-2">Recent transactions</h3>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onNavigateToTransactions}>See all transactions</Button>
          </div>
        </div>
        <BudgetRecentTransactions onSeeAll={onNavigateToTransactions} remoteTransactions={transactions} />

        {/* Period summaries: Weekly / Monthly / Annually */}
        <div className="mt-6">
          <h3 className="text-lg mb-3">Budget summaries</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[{
              key: 'weekly',
              title: 'Weekly',
              data: weeklySummary
            }, {
              key: 'monthly',
              title: 'Monthly',
              data: monthlySummary
            }, {
              key: 'yearly',
              title: 'Annually',
              data: yearlySummary
            }].map((s) => (
              <Card key={s.key}>
                <CardContent className="p-4 sm:p-5 flex flex-col justify-between min-h-[120px]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">{s.title} budget</p>
                      <p className="text-lg font-semibold">{formatCurrency(s.data.total)}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-sm text-muted-foreground">Spent</p>
                      <p className="text-lg font-semibold text-red-600">{formatCurrency(s.data.spent)}</p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <Progress value={Math.max(0, Math.min(100, s.data.percent))} className="h-2 bg-muted" indicatorClassName={s.data.percent >= 100 ? 'bg-destructive' : s.data.percent >= 85 ? 'bg-yellow-500' : 'bg-green-500'} />
                    <div className="flex items-center justify-between text-sm text-muted-foreground mt-3">
                      <span>{s.data.percent}% used</span>
                      <span>{s.data.exceededCount > 0 ? `${s.data.exceededCount} exceeded` : 'No exceedances'}</span>
                    </div>
                    <div className="text-sm text-muted-foreground mt-2">
                      <span className="text-muted-foreground">Next reset: </span>
                      <span className="font-medium">{s.data.nextReset ?? '—'}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* See all modal */}
      <Dialog open={seeAllOpen} onOpenChange={setSeeAllOpen}>
        <DialogContent>
          <AllBudgets onClose={() => setSeeAllOpen(false)} />
        </DialogContent>
      </Dialog>

      {/* Budget Warning Dialog */}
  <AlertDialog open={budgetWarning.show} onOpenChange={(open: boolean) => { if (!open) setBudgetWarning({ show: false, message: '' }) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              Budget Warning
            </AlertDialogTitle>
            <AlertDialogDescription>
              {budgetWarning?.message}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setBudgetWarning({ show: false, message: '' })}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              if (budgetWarning?.onConfirm) {
                budgetWarning.onConfirm();
              }
              setBudgetWarning({ show: false, message: '' });
            }}>
              Proceed Anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Budget Exceeded Warning Dialog */}
  <AlertDialog open={budgetExceededWarning.show} onOpenChange={(open: boolean) => { if (!open) setBudgetExceededWarning({ show: false, budget: null }) }}>
        <AlertDialogContent className="dark:bg-slate-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-yellow-500 dark:text-yellow-400">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
              Budget Exceeded
            </AlertDialogTitle>
          </AlertDialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-dark dark:bg-slate-800 rounded-lg border border-border">
              <p className="text-sm text-red-600 dark:text-red-500 mb-3">
                This budget has already been exceeded. You cannot add more transactions to this budget.
              </p>
              
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogAction 
              onClick={() => setBudgetExceededWarning({ show: false, budget: null })}
              className="dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <DailyTransactionsView open={dailyOpen} onClose={() => setDailyOpen(false)} date={dailyDate} />
      
    </div>
  )
}

export default BudgetManager

// Recent transactions component - shows only 3 transactions from budget
// Accept remoteTransactions so the list updates when the global transactions change
export function BudgetRecentTransactions({ onSeeAll, remoteTransactions, filterByGoal = false, filterByDebt = false }: { onSeeAll?: () => void; remoteTransactions?: any[]; filterByGoal?: boolean; filterByDebt?: boolean }) {
  const [items, setItems] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const computeFromRemote = (txs: any[]) => {
      // Filter based on type (budget, goal, or debt)
      let filtered = txs || []
      if (filterByGoal) {
        filtered = filtered.filter((t: any) => t && typeof t.goal_id !== 'undefined' && t.goal_id !== null)
      } else if (filterByDebt) {
        filtered = filtered.filter((t: any) => t && typeof t.debt_id !== 'undefined' && t.debt_id !== null)
      } else {
        filtered = filtered.filter((t: any) => t && typeof t.budget_id !== 'undefined' && t.budget_id !== null)
      }
      const sorted = filtered
        .sort((a: any, b: any) => new Date((b.date || b.created_at || 0)).getTime() - new Date((a.date || a.created_at || 0)).getTime());
      setItems(sorted.slice(0, 3));
    };

    if (typeof remoteTransactions !== 'undefined') {
      computeFromRemote(remoteTransactions);
      setIsLoading(false);
      return;
    }

    const load = async () => {
      try {
        const res = await apiClient.getTransactions({ limit: 100 });
        const txs = res && (res as any).success ? ((res as any).transactions || (res as any).data || []) : [];
        const normalized = (txs || []).map((t: any) => ({
          ...t,
          id: t?.id ? Number(t.id) : undefined,
          amount: Number(t?.amount || 0),
          budget_id: typeof t?.budget_id !== 'undefined' && t?.budget_id !== null ? Number(t.budget_id) : undefined,
          goal_id: typeof t?.goal_id !== 'undefined' && t?.goal_id !== null ? Number(t.goal_id) : undefined,
          debt_id: typeof t?.debt_id !== 'undefined' && t?.debt_id !== null ? Number(t.debt_id) : undefined,
        }));
        computeFromRemote(normalized);
      } catch (err) {
        console.error('Failed to load transactions:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [remoteTransactions, filterByGoal, filterByDebt])

  if (isLoading) {
    return <div className="text-muted-foreground text-sm">Loading...</div>
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-sm text-muted-foreground">No transactions yet.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-2">
      {items.map((t) => (
        <div key={t.id || Math.random()} className="flex items-center justify-between rounded border p-3">
          <div>
            <div className="text-sm font-medium">{t.description || t.category_name || 'Transaction'}</div>
            <div className="text-xs text-muted-foreground">{new Date(t.date || t.created_at).toLocaleDateString()}</div>
          </div>
          <div className="text-right">
            <div className={`text-sm ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
              {t.type === 'income' ? '+' : '-' }{formatCurrency(Number(t.amount || 0))}
            </div>
            <div className="text-xs text-muted-foreground mt-1">{t.budget_id ? 'Budget' : (t.goal_id ? 'Goal' : 'Transaction')}</div>
          </div>
        </div>
      ))}

      <div className="flex justify-center pt-2">
        <Button type="button" variant="outline" size="sm" onClick={onSeeAll}>See all transactions</Button>
      </div>
    </div>
  )
}

