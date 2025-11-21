import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Progress } from './ui/progress'
import { Badge } from './ui/badge'
import { Alert, AlertDescription } from './ui/alert'
import { Edit, Trash2, AlertTriangle, CheckCircle, Heart, Film, GraduationCap, ShoppingCart, Utensils, Plane, Home, Gift, Music, Video, DollarSign, Plus } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { toast } from 'sonner'
import apiClient from '../utils/api'
import { formatCurrency } from '../utils/currency'

export default function AllBudgets({ onClose }: { onClose?: () => void }) {
  const [budgets, setBudgets] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [categories, setCategories] = useState<any[]>([])
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingBudget, setEditingBudget] = useState<any | null>(null)
  const [formData, setFormData] = useState({ category_id: '', amount: '', period: 'monthly' as 'monthly' | 'weekly' | 'yearly' })
  const [customCategoryName, setCustomCategoryName] = useState('')
  const [autoDeductIds, setAutoDeductIds] = useState<number[]>([])

  // transaction dialog
  const [txnDialogOpen, setTxnDialogOpen] = useState(false)
  const [txnBudget, setTxnBudget] = useState<any | null>(null)
  const [txnForm, setTxnForm] = useState({ amount: '', note: '', date: new Date().toISOString() })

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
    let mounted = true
    ;(async () => {
      try {
        const [res, prefs] = await Promise.all([apiClient.getBudgets(), apiClient.getPreferences()])
        if (!mounted) return
        if (res && (res as any).success) {
          const items = (res as any).budgets || (res as any).data || []
          setBudgets(items)
        }
        const data = (prefs as any)?.preferences || (prefs as any)?.data || {}
        const ids = Array.isArray((data as any).autoDeductBudgetIds) ? (data as any).autoDeductBudgetIds.map((x: any) => Number(x)).filter((x: number) => !Number.isNaN(x)) : []
        setAutoDeductIds(ids)
      } catch (err) {
        console.error('Failed to load budgets/preferences', err)
      } finally {
        setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [])

  const reloadBudgets = async () => {
    setLoading(true)
    try {
      const res = await apiClient.getBudgets()
      if (res && (res as any).success) {
        setBudgets((res as any).budgets || (res as any).data || [])
      }
    } catch (err) {
      console.error('Failed to reload budgets', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e?: any) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    try {
      if (editingBudget) {
        const payload: any = { amount: parseFloat(formData.amount), period: formData.period }
        if (formData.category_id === 'other') {
          payload.category_name = customCategoryName
        } else if (formData.category_id) {
          payload.category_id = parseInt(formData.category_id)
        }
        const response = await apiClient.updateBudget(editingBudget.id, payload)
        if (response && (response as any).success) {
          toast.success('Budget updated successfully!')
          await reloadBudgets()
        } else {
          toast.error((response as any).error || 'Failed to update budget')
        }
      } else {
        const createPayload: any = {
          amount: parseFloat(formData.amount),
          period: formData.period
        }
        if (formData.category_id === 'other') {
          createPayload.category_name = customCategoryName
        } else if (formData.category_id) {
          createPayload.category_id = parseInt(formData.category_id)
        }
        const response = await apiClient.createBudget(createPayload)
        if (response && (response as any).success) {
          toast.success('Budget created successfully!')
          await reloadBudgets()
        } else {
          toast.error((response as any).error || 'Failed to create budget')
        }
      }
      setIsAddDialogOpen(false)
      setEditingBudget(null)
      setFormData({ category_id: '', amount: '', period: 'monthly' })
    } catch (error) {
      console.error('Budget error:', error)
      toast.error('An error occurred')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this budget?')) return
    try {
      const response = await apiClient.deleteBudget(id)
      if (response && (response as any).success) {
        toast.success('Budget deleted successfully!')
        await reloadBudgets()
      } else {
        toast.error((response as any).error || 'Failed to delete budget')
      }
    } catch (error) {
      console.error('Delete error:', error)
      toast.error('An error occurred')
    }
  }

  const openEdit = (budget: any) => {
    setEditingBudget(budget)
    const found = categories.find((c) => c.id === budget.category_id)
    if (found) {
      setFormData({ category_id: budget.category_id?.toString() || '', amount: (budget.amount || '').toString(), period: budget.period || 'monthly' })
      setCustomCategoryName('')
    } else {
      setFormData({ category_id: 'other', amount: (budget.amount || '').toString(), period: budget.period || 'monthly' })
      setCustomCategoryName(budget.category_name || '')
    }
    setIsAddDialogOpen(true)
  }

  const openAddTransaction = (budget: any) => {
    if (autoDeductIds.includes(Number(budget.id))) {
      toast.warning('This is an automated budget. Transactions are disabled.')
      return
    }
    setTxnBudget(budget)
    setTxnForm({ amount: '', note: '', date: new Date().toISOString() })
    setTxnDialogOpen(true)
  }

  const handleAddTransaction = async (e?: any) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (!txnBudget) return
    const amount = Number(String(txnForm.amount).replace(/[^0-9.\-\.]+/g, ''))
    if (Number.isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid amount')
      return
    }
    try {
      const createPayload: any = {
        amount,
        type: 'expense',
        description: txnForm.note || `Expense for ${txnBudget.category_name}`,
        category_id: txnBudget.category_id,
        date: txnForm.date
      }
      const res = await apiClient.createTransaction(createPayload)
      if (res && (res as any).success) {
        toast.success('Transaction added')
        await reloadBudgets()
      } else {
        toast.error((res as any).error || 'Failed to add transaction')
      }
    } catch (err) {
      console.error('Add transaction error', err)
      toast.error('An error occurred while adding transaction')
    } finally {
      setTxnDialogOpen(false)
      setTxnBudget(null)
    }
  }

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const catRes = await apiClient.getCategories()
        if (!mounted) return
        if (catRes && (catRes as any).success) {
          setCategories((catRes as any).data || (catRes as any).categories || [])
        }
      } catch (err) {
        console.error('Failed to load categories', err)
      }
    })()
    return () => { mounted = false }
  }, [])

  const filtered = budgets.filter((b) => {
    if (!query) return true
    return (b.category_name || '').toString().toLowerCase().includes(query.toLowerCase())
  })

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

  if (loading) return <div className="p-4 dark:text-foreground">Loading budgets...</div>

  // Responsive container: size to content up to a max height so it doesn't feel too large
  return (
    <div className="flex justify-center items-start w-full">
      <div className="p-4 rounded-lg shadow max-w-2xl w-full bg-card dark:bg-card text-foreground dark:text-foreground" style={{ maxHeight: '70vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl">All Budgets</h2>
            <p className="text-sm text-muted-foreground">View and manage all your budgets</p>
          </div>
          <div className="w-64">
            <Label>Search</Label>
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search categories" />
          </div>
        </div>
        {/* Add / Edit Budget Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={(open: boolean) => { if (!open) { setIsAddDialogOpen(false); setEditingBudget(null); } else setIsAddDialogOpen(open) }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingBudget ? 'Edit Budget' : 'Add Budget'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div>
                <Label>Category</Label>
                <Select value={formData.category_id} onValueChange={(val: string) => setFormData({ ...formData, category_id: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                    ))}
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {formData.category_id === 'other' && (
                <div>
                  <Label>Category name</Label>
                  <Input value={customCategoryName} onChange={(e) => setCustomCategoryName(e.target.value)} placeholder="e.g., Gym" />
                </div>
              )}
              <div>
                <Label>Amount</Label>
                <Input value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} placeholder="0.00" />
              </div>
              <div>
                <Label>Period</Label>
                <Select value={formData.period} onValueChange={(val: any) => setFormData({ ...formData, period: val })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select period" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => { setIsAddDialogOpen(false); setEditingBudget(null); }}>Cancel</Button>
                <Button type="submit">{editingBudget ? 'Update' : 'Create'}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Add Transaction Dialog */}
        <Dialog open={txnDialogOpen} onOpenChange={setTxnDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Transaction</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddTransaction} className="space-y-4 mt-2">
              <div>
                <Label>Amount</Label>
                <Input value={txnForm.amount} onChange={(e) => setTxnForm({ ...txnForm, amount: e.target.value })} placeholder="0.00" />
              </div>
              <div>
                <Label>Note</Label>
                <Input value={txnForm.note} onChange={(e) => setTxnForm({ ...txnForm, note: e.target.value })} placeholder="Description" />
              </div>
              <div>
                <Label>Date</Label>
                <Input type="date" value={txnForm.date ? txnForm.date.split('T')[0] : ''} onChange={(e) => setTxnForm({ ...txnForm, date: new Date(e.target.value).toISOString() })} />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setTxnDialogOpen(false)}>Cancel</Button>
                <Button type="submit">Add</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
        {/* Scrollable budgets list */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 overflow-auto" style={{ flex: 1, minHeight: 0, paddingRight: 8 }}>
          {filtered.length === 0 ? (
            <div className="text-sm text-muted-foreground">No budgets found.</div>
          ) : (
            filtered.map((budget) => (
              <div key={budget.id} className="p-4 rounded-lg border border-border/60 hover:border-primary/30 hover:shadow-sm transition-all">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex gap-4">
                      <div
                        className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform hover:scale-105"
                        style={{ backgroundColor: budget.category_color ? `${budget.category_color}15` : '#10b98115' }}
                      >
                        {React.createElement(getCategoryIcon(budget.category_name), {
                          className: 'w-6 h-6',
                          strokeWidth: 1.5,
                          style: { color: '#ffffff' },
                          'aria-hidden': true
                        })}
                      </div>
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="font-medium text-lg truncate">{budget.category_name}</div>
                          {autoDeductIds.includes(Number(budget.id)) && (
                            <Badge className="bg-blue-100 text-blue-700 border-blue-200">Automated</Badge>
                          )}
                          <div className="sm:hidden">
                            {getBudgetStatusBadge(budget.status || '')}
                          </div>
                        </div>
                        {!autoDeductIds.includes(Number(budget.id)) && (
                          <div className="text-sm text-muted-foreground">{formatCurrency(budget.spent)} of {formatCurrency(budget.amount)}</div>
                        )}
                      </div>
                    </div>
                    {!autoDeductIds.includes(Number(budget.id)) && (
                      <div className="mt-3 space-y-2">
                        <Progress
                          value={(budget.spent / (budget.amount || 1)) * 100}
                          className="h-2"
                          indicatorClassName={
                            budget.status === 'exceeded' ? 'bg-destructive' :
                            budget.status === 'warning' ? 'bg-yellow-500' :
                            'bg-green-500'
                          }
                        />
                        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                          <span>{Math.round(((budget.spent || 0) / (budget.amount || 1)) * 100)}% used</span>
                          <span className="capitalize">{budget.period}</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 pt-4 sm:pt-0 border-t sm:border-t-0 mt-4 sm:mt-0 sm:items-end sm:justify-end w-full sm:w-auto">
                    <div className="hidden sm:block">
                      {getBudgetStatusBadge(budget.status || '')}
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2 w-full sm:w-auto">
                      {!autoDeductIds.includes(Number(budget.id)) && (
                        <Button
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
                        variant="ghost"
                        size="sm"
                        className="h-9 w-full sm:w-auto px-3 hover:bg-secondary/10 justify-center sm:justify-start"
                        onClick={() => openEdit(budget)}
                        title="Edit budget"
                      >

                          <Edit className="h-4 w-4" />
                          <span className="ml-2 sm:ml-2">Edit</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-9 w-full sm:w-auto px-3 hover:bg-destructive/5 justify-center sm:justify-start"
                          onClick={() => handleDelete(budget.id)}
                          title="Delete budget"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                          <span className="ml-2 sm:ml-2">Delete</span>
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
