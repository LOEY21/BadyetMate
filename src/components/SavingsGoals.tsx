import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { CurrencyInput } from './ui/currency-input'
import { Label } from './ui/label'
import { Progress } from './ui/progress'
import { Badge } from './ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Textarea } from './ui/textarea'
import { Plus, Target, Calendar, Edit, Trash2, CheckCircle, Play, Pause, TrendingUp, AlertTriangle } from 'lucide-react'
import { formatCurrency } from '../utils/currency'
import { toast } from 'sonner'
import apiClient from '../utils/api'
import { useNotifications } from '../context/NotificationsContext'
import AllGoals from './AllGoals'
import { useTransactions } from '../context/TransactionsContext'
import { IncomeBalanceSummary } from './IncomeBalanceSummary'
import { BudgetRecentTransactions } from './BudgetManager'

interface Goal {
  id: number
  name: string
  target_amount: number
  current_amount: number
  target_date?: string
  description?: string
  icon: string
  color: string
  priority: 'low' | 'medium' | 'high'
  status: 'in_progress' | 'completed' | 'paused'
  completed_at?: string
  percentage: number
  remaining: number
  days_remaining?: number
}

export function SavingsGoals({ onNavigateToTransactions }: { onNavigateToTransactions?: () => void }) {
  const [goals, setGoals] = useState<Goal[]>([])
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [seeAllOpen, setSeeAllOpen] = useState(false)
  const [savingsDialogOpen, setSavingsDialogOpen] = useState(false)
  const [savingsGoal, setSavingsGoal] = useState<Goal | null>(null)
  const [savingsForm, setSavingsForm] = useState({ amount: '' })
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const { addNotification } = useNotifications()
  const [detailGoal, setDetailGoal] = useState<Goal | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    target_amount: '',
    current_amount: '0',
    target_date: '',
    description: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
    icon: 'Target',
    color: '#10b981'
  })
  const { addTransaction, deleteTransaction, transactions, refreshTransactions } = useTransactions()

  useEffect(() => {
    loadGoals()
  }, [])

  const loadGoals = async () => {
    try {
      const response = await apiClient.getGoals()
      const goalsFromResponse = (response as any)?.goals ?? []
      if ((response as any)?.success) {
        setGoals(goalsFromResponse)
      }
    } catch (error) {
      console.error('Failed to load goals:', error)
      toast.error('Failed to load goals')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    const now = new Date()
    goals.forEach((g) => {
      if (!g.target_date) return
      if (g.percentage >= 100) return
      const due = new Date(g.target_date)
      const diffDays = Math.ceil((due.getTime() - now.getTime()) / 86400000)
      if (diffDays <= 7 && diffDays >= 0) {
        const key = `goal_warn_${g.id}_${due.toISOString().slice(0,10)}`
        try {
          const flagged = localStorage.getItem(key)
          if (!flagged) {
            addNotification({ title: 'Goal deadline approaching', message: `${g.name} • due in ${diffDays} day(s)`, feature: 'savings', type: 'warning' })
            localStorage.setItem(key, '1')
          }
        } catch {}
      }
      if (diffDays < 0) {
        const key = `goal_overdue_${g.id}_${now.toISOString().slice(0,10)}`
        try {
          const flagged = localStorage.getItem(key)
          if (!flagged) {
            addNotification({ title: 'Goal overdue', message: `${g.name}`, feature: 'savings', type: 'warning' })
            localStorage.setItem(key, '1')
          }
        } catch {}
      }
    })
  }, [goals])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const goalData = {
        name: formData.name,
        target_amount: parseFloat(formData.target_amount),
        current_amount: parseFloat(formData.current_amount),
        target_date: formData.target_date || undefined,
        description: formData.description || undefined,
        priority: formData.priority,
        icon: formData.icon,
        color: formData.color
      }

      if (editingGoal) {
        const response = await apiClient.updateGoal(editingGoal.id, goalData)
        
        if (response.success) {
          toast.success('Goal updated successfully!')
          addNotification({ title: 'Goal updated', message: `${formData.name} • Target ₱${formatCurrency(parseFloat(formData.target_amount))}`, feature: 'savings', type: 'success' })
          loadGoals()
        } else {
          toast.error(response.error || 'Failed to update goal')
        }
      } else {
        const response = await apiClient.createGoal(goalData)
        
        if (response.success) {
          toast.success('Goal created successfully!')
          addNotification({ title: 'Goal created', message: `${formData.name} • Target ₱${formatCurrency(parseFloat(formData.target_amount))}`, feature: 'savings', type: 'success' })
          loadGoals()
        } else {
          toast.error(response.error || 'Failed to create goal')
        }
      }
      
      handleCloseDialog()
    } catch (error) {
      toast.error('An error occurred')
      console.error('Goal error:', error)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this goal?')) return
    
    try {
      const response = await apiClient.deleteGoal(id)
      if (response.success) {
        toast.success('Goal deleted successfully!')
        addNotification({ title: 'Goal deleted', message: `Goal removed`, feature: 'savings', type: 'warning' })
        loadGoals()
        // Refresh transactions to remove any transactions tied to the deleted goal
        await refreshTransactions()
      } else {
        toast.error(response.error || 'Failed to delete goal')
      }
    } catch (error) {
      toast.error('An error occurred')
      console.error('Delete error:', error)
    }
  }

  const handleStatusChange = async (goal: Goal, newStatus: 'in_progress' | 'completed' | 'paused') => {
    try {
      const response = await apiClient.updateGoal(goal.id, { status: newStatus })
      
      if (response.success) {
        toast.success(`Goal ${newStatus === 'completed' ? 'completed' : newStatus === 'paused' ? 'paused' : 'resumed'}!`)
        addNotification({ title: `Goal ${newStatus === 'completed' ? 'completed' : newStatus === 'paused' ? 'paused' : 'resumed'}`, message: `${goal.name}`, feature: 'savings', type: 'success' })
        loadGoals()
      } else {
        toast.error(response.error || 'Failed to update goal status')
      }
    } catch (error) {
      toast.error('An error occurred')
      console.error('Status update error:', error)
    }
  }

  const handleEdit = (goal: Goal) => {
    setEditingGoal(goal)
    setFormData({
      name: goal.name,
      target_amount: goal.target_amount.toString(),
      current_amount: goal.current_amount.toString(),
      target_date: goal.target_date || '',
      description: goal.description || '',
      priority: goal.priority,
      icon: goal.icon,
      color: goal.color
    })
    setIsAddDialogOpen(true)
  }

  const openAddSavings = (goal: Goal) => {
    if (goal.status === 'completed' || (goal.percentage !== undefined && goal.percentage >= 100)) {
      toast.error('This goal is already completed')
      return
    }
    setSavingsGoal(goal)
    setSavingsForm({ amount: '' })
    setSavingsDialogOpen(true)
  }

  const openGoalDetails = (goal: Goal) => {
    setDetailGoal(goal)
    setDetailDialogOpen(true)
  }

  const handleAddSavings = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!savingsGoal) return

    if (savingsGoal.status === 'completed' || (savingsGoal.percentage !== undefined && savingsGoal.percentage >= 100)) {
      toast.error('This goal is already completed')
      setSavingsDialogOpen(false)
      setSavingsGoal(null)
      return
    }

    const amount = parseFloat(savingsForm.amount)
    if (isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid amount')
      return
    }

    const previous = goals.map((g) => ({ ...g }))
    const prevPct = savingsGoal.percentage || 0
    const nextPctCalc = savingsGoal.target_amount > 0 ? (((savingsGoal.current_amount || 0) + amount) / savingsGoal.target_amount) * 100 : prevPct
    if (prevPct < 90 && nextPctCalc >= 90 && nextPctCalc < 100) {
      toast.warning(`Almost 90% saved for ${savingsGoal.name}`)
      addNotification({ title: 'Goal nearing 90% saved', message: `${savingsGoal.name} • ${Math.round(nextPctCalc)}%`, feature: 'savings', type: 'warning' })
    }
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== savingsGoal.id) return g
        const nextCurrent = (g.current_amount || 0) + amount
        const nextPercentage = g.target_amount > 0 ? (nextCurrent / g.target_amount) * 100 : g.percentage
        const nextRemaining = Math.max(0, (g.target_amount || 0) - nextCurrent)
        return { ...g, current_amount: nextCurrent, percentage: nextPercentage, remaining: nextRemaining }
      })
    )

    try {
      const response = await apiClient.updateGoal(savingsGoal.id, {
        current_amount: (savingsGoal.current_amount || 0) + amount
      })
      if (response.success) {
        const updated = (response as any).goal
        if (updated) {
          setGoals((prev) => prev.map((g) => (g.id === savingsGoal.id ? { ...g, ...updated } : g)))
        }
        try {
          const txRes = await addTransaction({
            amount,
            type: 'expense',
            description: `Savings added to ${savingsGoal.name}`,
            date: new Date().toISOString(),
            // @ts-ignore
            goal_id: savingsGoal.id
          } as any)
          if (txRes.success && (txRes as any).transaction) {
            const serverTx = (txRes as any).transaction
            toast.success('Savings added', {
              action: {
                label: 'Undo',
                onClick: async () => {
                  try {
                    const proceed = confirm('This will delete the savings transaction and remove it from transaction history. Continue?')
                    if (!proceed) return
                    if (serverTx && (serverTx as any).id) {
                      await deleteTransaction((serverTx as any).id)
                    }
                    setGoals((prev) => prev.map((g) => {
                      if (g.id !== savingsGoal.id) return g
                      const newCurrent = Math.max(0, (g.current_amount || 0) - amount)
                      const newPercentage = g.target_amount > 0 ? (newCurrent / g.target_amount) * 100 : 0
                      const newRemaining = Math.max(0, (g.target_amount || 0) - newCurrent)
                      return { ...g, current_amount: newCurrent, percentage: newPercentage, remaining: newRemaining, status: 'in_progress', completed_at: undefined }
                    }))
                    await apiClient.updateGoal(savingsGoal.id, { current_amount: Math.max(0, (savingsGoal.current_amount || 0) - amount), status: 'in_progress' })
                    try { await loadGoals() } catch {}
                    toast('Savings removed')
                  } catch (err) {
                    console.error('Undo failed', err)
                    toast.error('Could not undo')
                  }
                }
              }
            })
            addNotification({ title: 'Savings added to goal', message: `${savingsGoal.name} • ₱${formatCurrency(amount)}`, feature: 'savings', type: 'success' })
          } else {
            toast.success('Savings added')
            addNotification({ title: 'Savings added to goal', message: `${savingsGoal.name} • ₱${formatCurrency(amount)}`, feature: 'savings', type: 'success' })
          }
        } catch (err) {
          console.error('Transaction create failed', err)
          toast.success('Savings added')
        }
      } else {
        setGoals(previous)
        toast.error((response as any).error || 'Failed to add savings')
      }
    } catch (err) {
      console.error('Add savings error', err)
      setGoals(previous)
      toast.error('An error occurred while adding savings')
    } finally {
      setSavingsDialogOpen(false)
      setSavingsGoal(null)
    }
  }

  const handleCloseDialog = () => {
    setIsAddDialogOpen(false)
    setEditingGoal(null)
    setFormData({
      name: '',
      target_amount: '',
      current_amount: '0',
      target_date: '',
      description: '',
      priority: 'medium',
      icon: 'Target',
      color: '#10b981'
    })
  }

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return <Badge variant="destructive">High Priority</Badge>
      case 'medium':
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Medium Priority</Badge>
      case 'low':
        return <Badge variant="outline">Low Priority</Badge>
      default:
        return null
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-700 border-green-200"><CheckCircle className="h-3 w-3 mr-1" />Completed</Badge>
      case 'paused':
        return <Badge variant="outline" className="bg-gray-100 text-gray-700"><Pause className="h-3 w-3 mr-1" />Paused</Badge>
      case 'in_progress':
        return <Badge className="bg-blue-100 text-blue-700 border-blue-200"><Play className="h-3 w-3 mr-1" />In Progress</Badge>
      default:
        return null
    }
  }

  const getCompletedCount = () => {
    return goals.filter(g => g.status === 'completed').length
  }

  const getTotalSaved = () => {
    return goals.reduce((sum, g) => sum + g.current_amount, 0)
  }

  const getTotalTarget = () => {
    return goals.reduce((sum, g) => sum + g.target_amount, 0)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-muted-foreground">Loading goals...</div>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold">Savings Goals</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Track your progress towards financial goals</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                onClick={() => setEditingGoal(null)}
                className="w-full sm:w-auto"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Goal
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{editingGoal ? 'Edit Goal' : 'Create New Goal'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Goal Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Emergency Fund"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Target Amount (₱)</Label>
                    <CurrencyInput
                      value={formData.target_amount}
                      onChange={(formatted, numericValue) => setFormData({ ...formData, target_amount: numericValue.toString() })}
                      placeholder="0.00"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Current Amount (₱)</Label>
                    <CurrencyInput
                      value={formData.current_amount}
                      onChange={(formatted, numericValue) => setFormData({ ...formData, current_amount: numericValue.toString() })}
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Target Date (Optional)</Label>
                  <Input
                    type="date"
                    value={formData.target_date}
                    onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value: 'low' | 'medium' | 'high') => 
                      setFormData({ ...formData, priority: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Description (Optional)</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Add notes about this goal..."
                    rows={3}
                  />
                </div>

                <div className="flex gap-2 justify-end pt-4">
                  <Button type="button" variant="outline" onClick={handleCloseDialog}>Cancel</Button>
                  <Button type="submit">{editingGoal ? 'Update' : 'Create'} Goal</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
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
                <p className="text-sm font-medium text-muted-foreground">Total Goals</p>
                <p className="text-lg sm:text-xl font-semibold">{goals.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-md transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center group-hover:scale-105 transition-transform">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-muted-foreground">Completed</p>
                <p className="text-lg sm:text-xl font-semibold text-green-600">{getCompletedCount()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-md transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:scale-105 transition-transform">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-muted-foreground">Total Saved</p>
                <p className="text-lg sm:text-xl font-semibold text-primary">{formatCurrency(getTotalSaved())}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group hover:shadow-md transition-all">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Target className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-muted-foreground">Total Target</p>
                <p className="text-lg sm:text-xl font-semibold">{formatCurrency(getTotalTarget())}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Goals Preview (mirrors BudgetManager preview list) */}
      <div className="space-y-4">
        <Card>
          <CardHeader className="flex items-center justify-between pb-2">
            <div>
              <CardTitle>Goals</CardTitle>
              <p className="text-sm text-muted-foreground">Recent goals (preview)</p>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {goals.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No savings goals yet. Create your first goal to get started.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {goals.slice(0, 2).map((goal) => (
                  <div key={goal.id} className="p-4 rounded-lg border border-border/60 hover:border-primary/30 hover:shadow-sm transition-all">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex gap-4">
                          <div
                            className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform hover:scale-105 text-2xl"
                            style={{ backgroundColor: goal.color ? `${goal.color}20` : '#10b98115' }}
                          >
                            {goal.icon === 'Target' ? '🎯' : '💰'}
                          </div>
                          <div className="space-y-2 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="font-medium text-lg truncate">{goal.name}</div>
                              <div className="sm:hidden">
                                {getStatusBadge(goal.status)}
                              </div>
                              <div className="sm:hidden">
                                {getPriorityBadge(goal.priority)}
                              </div>
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {formatCurrency(goal.current_amount)} of {formatCurrency(goal.target_amount)}
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 space-y-2">
                          <Progress 
                            value={Math.min(goal.percentage, 100)} 
                            className="h-2" 
                          />
                          <div className="flex items-start justify-between gap-2 text-xs text-muted-foreground">
                            <div className="flex items-center gap-2">
                              <span>{goal.percentage.toFixed(0)}% saved</span>
                              {goal.percentage >= 90 && goal.percentage < 100 && (
                                <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200"><AlertTriangle className="h-3 w-3 mr-1" />Warning</Badge>
                              )}
                            </div>
                            <div>
                              {goal.status !== 'completed' && (
                                goal.status === 'paused' ? (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    className="mt-1 h-7 px-2"
                                    onClick={() => handleStatusChange(goal, 'in_progress')}
                                  >
                                    <Play className="h-3 w-3" />
                                  </Button>
                                ) : (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    className="mt-1 h-7 px-2"
                                    onClick={() => handleStatusChange(goal, 'paused')}
                                  >
                                    <Pause className="h-3 w-3" />
                                  </Button>
                                )
                              )}
                            </div>
                          </div>
                          {goal.target_date && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {new Date(goal.target_date).toLocaleDateString()}
                              {goal.days_remaining !== null && goal.days_remaining !== undefined && (
                                <span className="ml-1">({goal.days_remaining > 0 ? `${goal.days_remaining} days left` : 'Overdue'})</span>
                              )}
                            </div>
                          )}
                          {(() => {
                            const recentForGoal = (transactions || [])
                              .filter((t: any) => {
                                if (t && typeof t.goal_id !== 'undefined' && t.goal_id !== null) {
                                  return t.goal_id === goal.id
                                }
                                const desc = (t?.description || '').toLowerCase()
                                return desc.includes('savings added to') && desc.includes(goal.name.toLowerCase())
                              })
                              .sort((a: any, b: any) => {
                                const da = new Date(a.date || a.created_at || 0).getTime()
                                const db = new Date(b.date || b.created_at || 0).getTime()
                                return db - da
                              })
                              .slice(0, 2)
                            if (recentForGoal.length === 0) return null
                            return (
                              <div className="mt-2 space-y-1">
                                {recentForGoal.map((t: any) => (
                                  <div key={t.id} className="flex items-center justify-between gap-2 rounded border border-border/50 px-2 py-1">
                                    <div className="min-w-0 flex-1">
                                      <div className="text-xs font-medium truncate">{t.description || 'Transaction'}</div>
                                      <div className="text-[10px] text-muted-foreground">{new Date(t.date || t.created_at).toLocaleDateString()}</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <div className={`text-xs ${'text-red-600'}`}>
                                        -{formatCurrency(t.amount)}
                                      </div>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 px-2 text-xs"
                                        onClick={async () => {
                                          try {
                                            if (t && t.id) {
                                              const proceed = confirm('This will delete the savings transaction and remove it from transaction history. Continue?')
                                              if (!proceed) return
                                              const ok = await deleteTransaction(t.id)
                                              if (ok) {
                                                setGoals((prev) => prev.map((g) => {
                                                  if (g.id !== goal.id) return g
                                                  const newCurrent = Math.max(0, (g.current_amount || 0) - (t.amount || 0))
                                                  const newPercentage = g.target_amount > 0 ? (newCurrent / (g.target_amount || 1)) * 100 : 0
                                                  const newRemaining = Math.max(0, (g.target_amount || 0) - newCurrent)
                                                  const wasCompleted = g.status === 'completed'
                                                  return { ...g, current_amount: newCurrent, percentage: newPercentage, remaining: newRemaining, status: wasCompleted ? 'in_progress' : g.status, completed_at: wasCompleted ? undefined : g.completed_at }
                                                }))
                                                try {
                                                  await apiClient.updateGoal(goal.id, { current_amount: Math.max(0, (goal.current_amount || 0) - (t.amount || 0)), status: 'in_progress' })
                                                  await loadGoals()
                                                } catch {}
                                                toast('Savings undone')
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
                        <div className="hidden sm:flex flex-col gap-1 items-end">
                          <div>{getStatusBadge(goal.status)}</div>
                          <div>{getPriorityBadge(goal.priority)}</div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2 w-full sm:w-auto sticky top-4 self-start">
                          {/* Status control moved below the target date (right-aligned) */}

                          {goal.status === 'completed' ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-9 w-full sm:w-auto px-3 bg-green-50 border-green-200 text-green-700 cursor-default"
                              disabled
                            >
                              <CheckCircle className="h-4 w-4" />
                              <span className="ml-2 sm:ml-2">Completed</span>
                            </Button>
                          ) : goal.percentage >= 100 ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-9 w-full sm:w-auto px-3 hover:bg-primary/5 text-green-700 bg-green-50 border-green-200 justify-center sm:justify-start"
                              onClick={() => handleStatusChange(goal, 'completed')}
                            >
                              <CheckCircle className="h-4 w-4" />
                              <span className="ml-2 sm:ml-2">Complete</span>
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-9 w-full sm:w-auto px-3 hover:bg-primary/5 text-primary justify-center sm:justify-start"
                              onClick={() => openAddSavings(goal)}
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
                            onClick={() => handleEdit(goal)}
                          >
                            <Edit className="h-4 w-4" />
                            <span className="ml-2 sm:ml-2">Edit</span>
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-9 w-full sm:w-auto px-3 hover:bg-destructive/5 justify-center sm:justify-start"
                            onClick={() => handleDelete(goal.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                            <span className="ml-2 sm:ml-2">Delete</span>
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-9 w-full sm:w-auto px-3 justify-center sm:justify-start"
                            onClick={() => openGoalDetails(goal)}
                          >
                            <Target className="h-4 w-4" />
                            <span className="ml-2 sm:ml-2">Details</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end pt-3">
              <Button type="button" variant="ghost" size="sm" onClick={() => setSeeAllOpen(true)}>See all</Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* See all modal with full goals list (uses AllGoals) */}
      <Dialog open={seeAllOpen} onOpenChange={setSeeAllOpen}>
        <DialogContent>
          <AllGoals onClose={() => setSeeAllOpen(false)} />
        </DialogContent>
      </Dialog>

  {/* Add Savings Dialog */}
      <Dialog open={savingsDialogOpen} onOpenChange={setSavingsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Savings to {savingsGoal?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddSavings} className="space-y-4">
            <div className="space-y-2">
              <Label>Amount (₱)</Label>
              <CurrencyInput
                value={savingsForm.amount}
                onChange={(formatted, numericValue) => setSavingsForm({ ...savingsForm, amount: numericValue.toString() })}
                placeholder="0.00"
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline"
                onClick={() => { setSavingsDialogOpen(false); setSavingsGoal(null) }}
              >
                Cancel
              </Button>
              <Button type="submit">
                Add
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Goal Details Dialog */}
      <Dialog
        open={detailDialogOpen}
        onOpenChange={(open: boolean) => {
          setDetailDialogOpen(open)
          if (!open) setDetailGoal(null)
        }}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{detailGoal?.name}</DialogTitle>
          </DialogHeader>
          {detailGoal && (
            <div className="space-y-4">
              {detailGoal.description && (
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Description</h4>
                  <p className="text-sm">{detailGoal.description}</p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Target Amount</p>
                  <p className="font-medium">{formatCurrency(detailGoal.target_amount)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Current Savings</p>
                  <p className="font-medium">{formatCurrency(detailGoal.current_amount)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Remaining</p>
                  <p className="font-medium">{formatCurrency(detailGoal.remaining)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Progress</p>
                  <p className="font-medium">{detailGoal.percentage.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Priority</p>
                  <p className="font-medium capitalize">{detailGoal.priority}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <p className="font-medium capitalize">{detailGoal.status.replace('_', ' ')}</p>
                </div>
                {detailGoal.target_date && (
                  <div>
                    <p className="text-muted-foreground">Target Date</p>
                    <p className="font-medium">
                      {new Date(detailGoal.target_date).toLocaleDateString()}
                      {detailGoal.days_remaining !== null && detailGoal.days_remaining !== undefined && (
                        <span className="text-xs text-muted-foreground ml-1">
                          ({detailGoal.days_remaining > 0 ? `${detailGoal.days_remaining} days left` : 'Overdue'})
                        </span>
                      )}
                    </p>
                  </div>
                )}
                {detailGoal.completed_at && (
                  <div>
                    <p className="text-muted-foreground">Completed At</p>
                    <p className="font-medium">{new Date(detailGoal.completed_at).toLocaleDateString()}</p>
                  </div>
                )}
              </div>

              <div>
                <Progress 
                  value={Math.min(detailGoal.percentage, 100)} 
                  className="h-3"
                  style={{ ['--progress-background' as any]: detailGoal.color }}
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Recent transactions for Goal Manager */}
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
          filterByGoal={true}
        />
      </div>
    </div>
  )
}

