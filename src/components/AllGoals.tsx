import React, { useEffect, useState } from 'react'
import { Card, CardContent } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { CurrencyInput } from './ui/currency-input'
import { Label } from './ui/label'
import { Progress } from './ui/progress'
import { Badge } from './ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Edit, Trash2, CheckCircle, Play, Pause, Plus, Target, Calendar, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import apiClient from '../utils/api'
import { useTransactions } from '../context/TransactionsContext'
import { formatCurrency } from '../utils/currency'

interface Goal {
  id: number
  name: string
  target_amount: number
  current_amount: number
  target_date?: string
  description?: string
  icon?: string
  color?: string
  priority?: 'low' | 'medium' | 'high'
  status?: 'in_progress' | 'completed' | 'paused'
  completed_at?: string
  percentage?: number
  remaining?: number
  days_remaining?: number
}

export default function AllGoals({ onClose }: { onClose?: () => void }) {
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [formData, setFormData] = useState({ name: '', target_amount: '', current_amount: '0', target_date: '', description: '', priority: 'medium' as 'low'|'medium'|'high', color: '#10b981', icon: 'Target' })
  const [savingsDialogOpen, setSavingsDialogOpen] = useState(false)
  const [savingsGoal, setSavingsGoal] = useState<Goal | null>(null)
  const [savingsForm, setSavingsForm] = useState({ amount: '' })
  const { transactions, deleteTransaction } = useTransactions()
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deletingGoal, setDeletingGoal] = useState<Goal | null>(null)
  const [relatedTxnCount, setRelatedTxnCount] = useState<number>(0)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const res = await apiClient.getGoals()
        if (!mounted) return
        if (res && (res as any).success) {
          setGoals((res as any).goals || [])
        }
      } catch (err) {
        console.error('Failed to load goals', err)
      } finally {
        setLoading(false)
      }
    })()
    return () => { mounted = false }
  }, [])

  const reloadGoals = async () => {
    setLoading(true)
    try {
      const res = await apiClient.getGoals()
      if (res && (res as any).success) {
        setGoals((res as any).goals || [])
      }
    } catch (err) {
      console.error('Failed to reload goals', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e?: any) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    try {
      const payload: any = {
        name: formData.name,
        target_amount: parseFloat(formData.target_amount),
        current_amount: parseFloat(formData.current_amount),
        target_date: formData.target_date || undefined,
        description: formData.description || undefined,
        priority: formData.priority,
        color: formData.color,
        icon: formData.icon
      }
      if (editingGoal) {
        const res = await apiClient.updateGoal(editingGoal.id, payload)
        if (res && (res as any).success) {
          toast.success('Goal updated')
          await reloadGoals()
        } else {
          toast.error((res as any).error || 'Failed to update goal')
        }
      } else {
        const res = await apiClient.createGoal(payload)
        if (res && (res as any).success) {
          toast.success('Goal created')
          await reloadGoals()
        } else {
          toast.error((res as any).error || 'Failed to create goal')
        }
      }
      setIsAddDialogOpen(false)
      setEditingGoal(null)
      setFormData({ name: '', target_amount: '', current_amount: '0', target_date: '', description: '', priority: 'medium', color: '#10b981', icon: 'Target' })
    } catch (err) {
      console.error('Goal submit error', err)
      toast.error('An error occurred')
    }
  }

  const handleDelete = async (id: number) => {
    setIsDeleting(true)
    try {
      const res = await apiClient.deleteGoal(id)
      if (res && (res as any).success) {
        toast.success('Goal deleted')
        // After deleting the goal, also remove any transactions linked to this goal
        try {
          const related = (transactions || []).filter((t: any) => Number((t as any).goal_id) === Number(id))
          for (const t of related) {
            if (t && t.id) {
              await deleteTransaction(Number(t.id))
            }
          }
        } catch (err) {
          // ignore errors deleting related transactions
          console.error('Failed to delete related transactions for goal', id, err)
        }
        await reloadGoals()
      } else {
        toast.error((res as any).error || 'Failed to delete goal')
      }
    } catch (err) {
      console.error('Delete error', err)
      toast.error('An error occurred')
    } finally {
      setIsDeleting(false)
      setDeleteConfirmOpen(false)
      setDeletingGoal(null)
    }
  }

  const openDeleteConfirm = (goal: Goal) => {
    const related = (transactions || []).filter((t: any) => Number((t as any).goal_id) === Number(goal.id))
    setRelatedTxnCount(related.length)
    setDeletingGoal(goal)
    setDeleteConfirmOpen(true)
  }

  const openEdit = (goal: Goal) => {
    setEditingGoal(goal)
    setFormData({ name: goal.name || '', target_amount: (goal.target_amount||0).toString(), current_amount: (goal.current_amount||0).toString(), target_date: goal.target_date || '', description: goal.description || '', priority: goal.priority || 'medium', color: goal.color || '#10b981', icon: goal.icon || 'Target' })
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

  const handleAddSavings = async (e?: any) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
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
    try {
      const res = await apiClient.updateGoal(savingsGoal.id, { current_amount: (savingsGoal.current_amount||0) + amount })
      if (res && (res as any).success) {
        toast.success('Savings added')
        await reloadGoals()
      } else {
        toast.error((res as any).error || 'Failed to add savings')
      }
    } catch (err) {
      console.error('Add savings error', err)
      toast.error('An error occurred')
    } finally {
      setSavingsDialogOpen(false)
      setSavingsGoal(null)
    }
  }

  const handleStatusChange = async (goal: Goal, newStatus: 'in_progress'|'completed'|'paused') => {
    try {
      const res = await apiClient.updateGoal(goal.id, { status: newStatus })
      if (res && (res as any).success) {
        toast.success('Status updated')
        await reloadGoals()
      } else {
        toast.error((res as any).error || 'Failed to update status')
      }
    } catch (err) {
      console.error('Status change error', err)
      toast.error('An error occurred')
    }
  }

  const filtered = goals.filter(g => {
    if (!query) return true
    return (g.name || '').toString().toLowerCase().includes(query.toLowerCase())
  })

  if (loading) return <div className="p-4 dark:text-foreground">Loading goals...</div>

  return (
    <div className="flex justify-center items-start w-full">
      <div className="p-4 rounded-lg shadow max-w-2xl w-full bg-card dark:bg-card text-foreground dark:text-foreground" style={{ maxHeight: '70vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl">All Goals</h2>
            <p className="text-sm text-muted-foreground">View and manage all your goals</p>
          </div>
          <div className="w-64">
            <Label>Search</Label>
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search goals" />
          </div>
        </div>


        <Dialog open={isAddDialogOpen} onOpenChange={(open: boolean) => { if (!open) { setIsAddDialogOpen(false); setEditingGoal(null) } else setIsAddDialogOpen(open) }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingGoal ? 'Edit Goal' : 'Add Goal'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div>
                <Label>Name</Label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Goal name" />
              </div>
              <div>
                <Label>Target Amount</Label>
                <CurrencyInput value={formData.target_amount} onChange={(formatted, numericValue) => setFormData({ ...formData, target_amount: numericValue.toString() })} placeholder="0.00" />
              </div>
              <div>
                <Label>Priority</Label>
                <Select value={formData.priority} onValueChange={(val: any) => setFormData({ ...formData, priority: val })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => { setIsAddDialogOpen(false); setEditingGoal(null) }}>Cancel</Button>
                <Button type="submit">{editingGoal ? 'Update' : 'Create'}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={savingsDialogOpen} onOpenChange={setSavingsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Savings to {savingsGoal?.name}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddSavings} className="space-y-4 mt-2">
              <div>
                <Label>Amount</Label>
                <CurrencyInput value={savingsForm.amount} onChange={(formatted, numericValue) => setSavingsForm({ ...savingsForm, amount: numericValue.toString() })} placeholder="0.00" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setSavingsDialogOpen(false)}>Cancel</Button>
                <Button type="submit">Add</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 overflow-auto" style={{ flex: 1, minHeight: 0, paddingRight: 8 }}>
          {filtered.length === 0 ? (
            <div className="text-sm text-muted-foreground">No goals found.</div>
          ) : (
            filtered.map((goal) => (
              <div key={goal.id} className="p-4 rounded-lg border border-border/60 hover:border-primary/30 hover:shadow-sm transition-all">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform hover:scale-105" style={{ backgroundColor: goal.color ? `${goal.color}15` : '#10b98115' }}>
                        {goal.icon === 'Target' ? '🎯' : '💰'}
                      </div>
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="font-medium text-lg truncate">{goal.name}</div>
                          <div className="sm:hidden">
                            {goal.status === 'completed' ? <Badge className="bg-green-100 text-green-700 border-green-200"><CheckCircle className="h-3 w-3 mr-1" />Completed</Badge> : goal.status === 'paused' ? <Badge variant="outline">Paused</Badge> : <Badge className="bg-blue-100">In Progress</Badge>}
                          </div>
                        </div>
                        <div className="text-sm text-muted-foreground">{formatCurrency(goal.current_amount)} of {formatCurrency(goal.target_amount)}</div>
                      </div>
                    </div>
                    <div className="mt-3 space-y-2">
                      <Progress value={Math.min(goal.percentage || 0, 100)} className="h-2" />
                      <div className="flex items-start justify-between gap-2 text-xs text-muted-foreground">
                        <div>
                          <div className="flex items-center gap-2">
                            <span>{Math.round(goal.percentage || 0)}% saved</span>
                            {(goal.percentage || 0) >= 90 && (goal.percentage || 0) < 100 && (
                              <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200"><AlertTriangle className="h-3 w-3 mr-1" />Warning</Badge>
                            )}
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
                        </div>
                        <div>
                          {goal.status !== 'completed' && (
                            goal.status === 'paused' ? (
                              <Button variant="outline" size="xs" className="mt-1 h-7 px-2" onClick={() => handleStatusChange(goal, 'in_progress')}>
                                <Play className="h-3 w-3" />
                              </Button>
                            ) : (
                              <Button variant="outline" size="xs" className="mt-1 h-7 px-2" onClick={() => handleStatusChange(goal, 'paused')}>
                                <Pause className="h-3 w-3" />
                              </Button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 pt-4 sm:pt-0 border-t sm:border-t-0 mt-4 sm:mt-0 sm:items-end sm:justify-end w-full sm:w-auto">
                    <div className="hidden sm:flex flex-col gap-1 items-end">
                      {goal.status === 'completed' ? <Badge className="bg-green-100 text-green-700 border-green-200"><CheckCircle className="h-3 w-3 mr-1" />Completed</Badge> : goal.status === 'paused' ? <Badge variant="outline">Paused</Badge> : <Badge className="bg-blue-100">In Progress</Badge>}
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2 w-full sm:w-auto sticky top-4 self-start">
                      {/* Status control moved next to target date (right-aligned) */}

                      {goal.status === 'completed' ? (
                        <Button variant="outline" size="sm" className="h-9 w-full sm:w-auto px-3 bg-green-50 border-green-200 text-green-700 cursor-default" disabled>
                          <CheckCircle className="h-4 w-4" />
                          <span className="ml-2 sm:ml-2">Completed</span>
                        </Button>
                      ) : (goal.percentage || 0) >= 100 ? (
                        <Button variant="outline" size="sm" className="h-9 w-full sm:w-auto px-3 hover:bg-primary/5 text-green-700 bg-green-50 border-green-200 justify-center sm:justify-start" onClick={() => handleStatusChange(goal, 'completed')}>
                          <CheckCircle className="h-4 w-4" />
                          <span className="ml-2 sm:ml-2">Complete</span>
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm" className="h-9 w-full sm:w-auto px-3 hover:bg-primary/5 text-primary justify-center sm:justify-start" onClick={() => openAddSavings(goal)}>
                          <Plus className="h-4 w-4" />
                          <span className="ml-2 sm:ml-2">Add</span>
                        </Button>
                      )}

                      <Button variant="ghost" size="sm" className="h-9 w-full sm:w-auto px-3 hover:bg-secondary/10 justify-center sm:justify-start" onClick={() => openEdit(goal)}>
                        <Edit className="h-4 w-4" />
                        <span className="ml-2 sm:ml-2">Edit</span>
                      </Button>

                      <Button variant="ghost" size="sm" className="h-9 w-full sm:w-auto px-3 hover:bg-destructive/5 justify-center sm:justify-start" onClick={() => openDeleteConfirm(goal)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                        <span className="ml-2 sm:ml-2">Delete</span>
                      </Button>

                      <Button variant="outline" size="sm" className="h-9 w-full sm:w-auto px-3 justify-center sm:justify-start" onClick={() => { /* open detail dialog inline if needed */ }}>
                        <Target className="h-4 w-4" />
                        <span className="ml-2 sm:ml-2">Details</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        {/* Delete confirmation dialog */}
        <Dialog open={deleteConfirmOpen} onOpenChange={(open: boolean) => { if (!open) { setDeleteConfirmOpen(false); setDeletingGoal(null) } else setDeleteConfirmOpen(open) }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Goal</DialogTitle>
            </DialogHeader>
            <div className="py-2">
              <p className="mb-2">Are you sure you want to delete the goal <strong>{deletingGoal?.name}</strong>?</p>
              <p className="text-sm text-muted-foreground">This will also delete <strong>{relatedTxnCount}</strong> related transaction{relatedTxnCount !== 1 ? 's' : ''} from your transaction history. This action cannot be undone.</p>
            </div>
            <div className="flex justify-end pt-4 border-t">
              <Button type="button" variant="ghost" onClick={() => { setDeleteConfirmOpen(false); setDeletingGoal(null) }}>Cancel</Button>
              <Button type="button" variant="destructive" className="ml-2" onClick={() => deletingGoal && handleDelete(deletingGoal.id)} disabled={isDeleting}>{isDeleting ? 'Deleting...' : 'Delete'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
